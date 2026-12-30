// Runtime-автотест флагмана (перевірка без зовнішніх залежностей, Playwright або Chrome CDP).
// Запуск: node scripts/check-flagship-runtime.mjs [шлях-до-флагмана]
// За замовчуванням: demo/detailing/kontur/
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const rawArg = process.argv[2] || "demo/detailing/kontur/";
const relDir = rawArg.replace(/^\/+|\/+$/g, "").replace(/\\/g, "/");
const flagshipDir = path.resolve(root, relDir);

if (!fs.existsSync(path.join(flagshipDir, "index.html"))) {
  console.error(`✗ Не знайдено ${relDir}/index.html`);
  process.exit(1);
}

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".mjs": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".webmanifest": "application/manifest+json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".webp": "image/webp",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".woff2": "font/woff2",
  ".ico": "image/x-icon",
  ".txt": "text/plain; charset=utf-8"
};

let bad = 0;
const fail = (msg) => {
  console.log(`✗ ${msg}`);
  bad++;
};
const ok = (msg) => {
  console.log(`✓ ${msg}`);
};

function startServer(preferredPort = 8795) {
  const notFound = [];
  const server = http.createServer((req, res) => {
    const reqUrl = new URL(req.url || "/", "http://127.0.0.1");
    let pathname = decodeURIComponent(reqUrl.pathname);
    if (pathname.endsWith("/")) pathname += "index.html";
    const filePath = path.resolve(root, pathname.replace(/^\/+/, ""));
    if (!filePath.startsWith(root + path.sep) && filePath !== root) {
      res.writeHead(403);
      res.end("Forbidden");
      return;
    }
    fs.stat(filePath, (err, st) => {
      let target = filePath;
      if (!err && st.isDirectory()) target = path.join(filePath, "index.html");
      fs.readFile(target, (readErr, buf) => {
        if (readErr) {
          notFound.push(reqUrl.pathname);
          res.writeHead(404);
          res.end("Not found");
          return;
        }
        const ext = path.extname(target).toLowerCase();
        res.writeHead(200, { "Content-Type": MIME[ext] || "application/octet-stream" });
        res.end(buf);
      });
    });
  });

  return new Promise((resolve, reject) => {
    server.once("error", (err) => {
      if (err.code === "EADDRINUSE" && preferredPort !== 0) {
        server.listen(0, "127.0.0.1", () => resolve({ server, port: server.address().port, notFound }));
      } else {
        reject(err);
      }
    });
    server.listen(preferredPort, "127.0.0.1", () => resolve({ server, port: server.address().port, notFound }));
  });
}

function findBrowserBin() {
  const candidates = process.platform === "win32"
    ? [
        "C:/Program Files/Google/Chrome/Application/chrome.exe",
        "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe",
        "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
        "C:/Program Files/Microsoft/Edge/Application/msedge.exe"
      ]
    : ["google-chrome", "chromium", "chromium-browser", "/usr/bin/chromium"];
  for (const c of candidates) {
    if (!c.includes("/") || fs.existsSync(c)) return c;
  }
  return candidates[0];
}

function parseSwShell() {
  const swPath = path.join(flagshipDir, "sw.js");
  if (!fs.existsSync(swPath)) return null;
  const swSrc = fs.readFileSync(swPath, "utf8");
  const m = swSrc.match(/var\s+SHELL\s*=\s*\[([\s\S]*?)\];/);
  if (!m) return [];
  const entries = [];
  for (const sm of m[1].matchAll(/["']([^"']+)["']/g)) {
    const raw = sm[1];
    const resolved = path.posix.normalize(`/${relDir}/${raw}`);
    entries.push(resolved);
  }
  return entries;
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function runWithPlaywright(url) {
  const { chromium } = await import("playwright");
  const browser = await chromium.launch({ headless: true });
  const consoleErrors = [];
  const pageErrors = [];
  const httpErrors = [];
  const externalReqs = [];

  try {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await ctx.newPage();
    page.on("console", (msg) => { if (msg.type() === "error") consoleErrors.push(msg.text()); });
    page.on("pageerror", (err) => pageErrors.push(err.message));
    page.on("request", (req) => {
      const u = req.url();
      if (/^https?:\/\//i.test(u)) {
        const host = new URL(u).hostname;
        if (host !== "127.0.0.1" && host !== "localhost") externalReqs.push(u);
      }
    });
    page.on("response", (res) => {
      if (res.status() >= 400) httpErrors.push(`${res.status()} ${res.url()}`);
    });

    await page.goto(url, { waitUntil: "networkidle" });
    await page.waitForTimeout(2400);

    const desktopProbe = await page.evaluate(collectRuntimeProbeSource());
    await page.setViewportSize({ width: 375, height: 812 });
    await page.waitForTimeout(500);
    const mobileProbe = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth
    }));
    return { consoleErrors, pageErrors, httpErrors, externalReqs, desktopProbe, mobileProbe };
  } finally {
    await browser.close();
  }
}

function collectRuntimeProbeSource() {
  return `(() => {
    const imgs = Array.from(document.querySelectorAll("img"));
    const srcs = imgs.map((im) => {
      const d = im.getAttribute("data-defer-src");
      const s = im.getAttribute("src");
      if (d && (!s || s.startsWith("data:"))) return d;
      return s && !s.startsWith("data:") ? s : "";
    }).filter(Boolean);
    const preloads = Array.from(document.querySelectorAll('link[rel="preload"]'))
      .map((l) => new URL(l.getAttribute("href"), location.href).pathname);
    let utm = {};
    try {
      utm = typeof window.avGetUtm === "function"
        ? window.avGetUtm()
        : JSON.parse(sessionStorage.getItem("av_utm_v1") || "{}");
    } catch (e) {}
    let st = null;
    try {
      if (window.__KONTUR__ && typeof window.__KONTUR__.getState === "function") st = window.__KONTUR__.getState();
    } catch (e) {}
    const rafObj = st ? st.rafActive : false;
    const anyRaf = typeof rafObj === "boolean"
      ? rafObj
      : Boolean(rafObj && Object.values(rafObj).some(Boolean));
    return {
      zp_p: localStorage.getItem("zp_p"),
      utm_source: utm && utm.utm_source ? utm.utm_source : "",
      srcs,
      preloads,
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
      rafActive: rafObj,
      anyRaf
    };
  })()`;
}

async function runWithCdp(url) {
  const bin = findBrowserBin();
  const cdpPort = 9400 + Math.floor(Math.random() * 400);
  const prof = fs.mkdtempSync(path.join(os.tmpdir(), "rt-"));
  const proc = spawn(
    bin,
    [
      "--headless=new",
      "--disable-gpu",
      "--no-sandbox",
      "--hide-scrollbars",
      `--remote-debugging-port=${cdpPort}`,
      `--user-data-dir=${prof}`,
      "about:blank"
    ],
    { stdio: "ignore" }
  );

  let ws;
  const consoleErrors = [];
  const pageErrors = [];
  const httpErrors = [];
  const externalReqs = [];

  try {
    let target;
    for (let i = 0; i < 60 && !target; i++) {
      await sleep(200);
      try {
        const list = await (await fetch(`http://127.0.0.1:${cdpPort}/json`)).json();
        target = list.find((t) => t.type === "page");
      } catch {}
    }
    if (!target) throw new Error("Не вдалося підключитися до Chrome CDP");

    ws = new WebSocket(target.webSocketDebuggerUrl);
    await new Promise((r, rej) => {
      ws.addEventListener("open", r);
      ws.addEventListener("error", rej);
    });

    let id = 0;
    const pending = new Map();
    ws.addEventListener("message", (e) => {
      const m = JSON.parse(e.data);
      if (m.id && pending.has(m.id)) {
        pending.get(m.id)(m);
        pending.delete(m.id);
      } else if (m.method === "Runtime.exceptionThrown") {
        const d = m.params?.exceptionDetails;
        pageErrors.push(d?.exception?.description || d?.text || "Runtime exception");
      } else if (m.method === "Runtime.consoleAPICalled" && m.params?.type === "error") {
        consoleErrors.push((m.params.args || []).map((a) => a.value || a.description || "").join(" "));
      } else if (m.method === "Log.entryAdded" && m.params?.entry?.level === "error") {
        consoleErrors.push(m.params.entry.text || "Log error");
      } else if (m.method === "Network.requestWillBeSent") {
        const u = m.params?.request?.url || "";
        if (/^https?:\/\//i.test(u)) {
          const host = new URL(u).hostname;
          if (host !== "127.0.0.1" && host !== "localhost") externalReqs.push(u);
        }
      } else if (m.method === "Network.responseReceived") {
        const resp = m.params?.response;
        if (resp && resp.status >= 400) httpErrors.push(`${resp.status} ${resp.url}`);
      }
    });

    const send = (method, params = {}) =>
      new Promise((resolve) => {
        const i = ++id;
        pending.set(i, (res) => resolve(res.result || {}));
        ws.send(JSON.stringify({ id: i, method, params }));
      });

    await send("Page.enable");
    await send("Runtime.enable");
    await send("Network.enable");
    await send("Log.enable");
    await send("Emulation.setDeviceMetricsOverride", { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
    await send("Page.navigate", { url });

    for (let i = 0; i < 40; i++) {
      await sleep(150);
      const r = await send("Runtime.evaluate", { expression: "document.readyState", returnByValue: true });
      if (r.result?.value === "complete") break;
    }
    // Wait for deferred hydration (1200ms) + GL idle-sleep (600ms after 1500ms)
    await sleep(2600);

    const desktopEval = await send("Runtime.evaluate", {
      expression: collectRuntimeProbeSource(),
      returnByValue: true
    });
    const desktopProbe = desktopEval.result?.value;

    await send("Emulation.setDeviceMetricsOverride", { width: 375, height: 812, deviceScaleFactor: 1, mobile: true });
    await sleep(500);
    const mobileEval = await send("Runtime.evaluate", {
      expression: "({ scrollWidth: document.documentElement.scrollWidth, innerWidth: window.innerWidth })",
      returnByValue: true
    });
    const mobileProbe = mobileEval.result?.value;

    return { consoleErrors, pageErrors, httpErrors, externalReqs, desktopProbe, mobileProbe };
  } finally {
    try { if (ws) ws.close(); } catch {}
    try { proc.kill(); } catch {}
    await sleep(250);
    try { fs.rmSync(prof, { recursive: true, force: true }); } catch {}
  }
}

const srv = await startServer(8795);
try {
  const url = `http://127.0.0.1:${srv.port}/${relDir}/?p=TESTPARTNER&utm_source=ig`;
  let res;
  try {
    res = await runWithPlaywright(url);
  } catch (err) {
    if (err && (err.code === "ERR_MODULE_NOT_FOUND" || /Cannot find package 'playwright'/.test(err.message))) {
      res = await runWithCdp(url);
    } else {
      throw err;
    }
  }

  const allHttpErrors = [...res.httpErrors, ...srv.notFound.map((p) => `404 ${p}`)];
  if (res.consoleErrors.length || res.pageErrors.length || allHttpErrors.length || res.externalReqs.length) {
    fail(
      `runtime errors: console(${res.consoleErrors.length}) page(${res.pageErrors.length}) http(${allHttpErrors.length}) external/CDN(${res.externalReqs.length}) -> ${[...res.consoleErrors, ...res.pageErrors, ...allHttpErrors, ...res.externalReqs].slice(0, 4).join(" | ")}`
    );
  } else {
    ok(`${relDir}: 0 console/page/404/CDN помилок`);
  }

  const p = res.desktopProbe;
  if (!p) {
    fail("не вдалося зібрати runtime-дані зі сторінки");
  } else {
    if (p.zp_p === "TESTPARTNER" && p.utm_source === "ig") {
      ok(`партнерка та UTM: zp_p=${p.zp_p}, utm_source=${p.utm_source}`);
    } else {
      fail(`партнерка/UTM: очікувалось zp_p=TESTPARTNER та utm_source=ig, отримано zp_p=${p.zp_p}, utm_source=${p.utm_source}`);
    }

    const seen = new Set();
    const dups = [];
    for (const s of p.srcs) {
      if (seen.has(s)) dups.push(s);
      else seen.add(s);
    }
    if (dups.length) fail(`дублі img src у runtime: ${dups.join(", ")}`);
    else ok(`0 дублів img src (${p.srcs.length} унікальних зображень)`);

    const swEntries = parseSwShell();
    if (!swEntries) {
      fail(`${relDir}/sw.js відсутній`);
    } else {
      const missingPreloads = p.preloads.filter((href) => !swEntries.includes(href));
      if (missingPreloads.length) {
        fail(`sw.js SHELL не містить preload-ресурси: ${missingPreloads.join(", ")}`);
      } else {
        ok(`sw.js SHELL покриває всі ${p.preloads.length} <link rel="preload"> ресурсів`);
      }
    }

    if (p.scrollWidth > p.innerWidth) {
      fail(`horizontal overflow на 1440px: scrollWidth=${p.scrollWidth} > innerWidth=${p.innerWidth}`);
    } else {
      ok(`1440px: 0 horizontal overflow (${p.scrollWidth}/${p.innerWidth})`);
    }

    if (res.mobileProbe.scrollWidth > res.mobileProbe.innerWidth) {
      fail(`horizontal overflow на 375px: scrollWidth=${res.mobileProbe.scrollWidth} > innerWidth=${res.mobileProbe.innerWidth}`);
    } else {
      ok(`375px: 0 horizontal overflow (${res.mobileProbe.scrollWidth}/${res.mobileProbe.innerWidth})`);
    }

    if (p.anyRaf) {
      fail(`idle-sleep порушено: rafActive=${JSON.stringify(p.rafActive)}`);
    } else {
      ok(`idle-sleep: rafActive=false (${JSON.stringify(p.rafActive)})`);
    }
  }
} finally {
  srv.server.close();
}

process.exit(bad ? 1 : 0);
