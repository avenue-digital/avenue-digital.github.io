// Перевіряє синхронізацію data/flagships.json, FALLBACK_DATA в assets/v5-app.js,
// статичного фолбека в index.html та вітрини demo/barbershop/index.html.
// Запуск: node scripts/check-flagships-sync.mjs (код виходу 1 при розбіжності).
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (p) => fs.readFileSync(path.join(root, p), "utf8");
const norm = (s) => String(s || "").replace(/&nbsp;|\u00a0|\u202f/g, " ").replace(/\s+/g, " ").trim();

let bad = 0;
const fail = (msg) => {
  console.log(`✗ ${msg}`);
  bad++;
};
const ok = (msg) => {
  console.log(`✓ ${msg}`);
};

// 1. Валідність JSON і відсутність довгих/середніх тире (U+2014 / U+2013) у data/flagships.json
const rawJson = read("data/flagships.json");
if (/[\u2013\u2014]/.test(rawJson)) {
  fail("data/flagships.json містить заборонене тире U+2013 або U+2014");
} else {
  ok("data/flagships.json: без тире U+2013/U+2014");
}

let data;
try {
  data = JSON.parse(rawJson);
  ok(`data/flagships.json: валідний JSON (ніш: ${data.niches?.length || 0})`);
} catch (err) {
  fail(`data/flagships.json: невалідний JSON (${err.message})`);
  process.exit(1);
}

// 2. Перевірка існування локальних img і url/index.html для всіх live-флагманів
let liveCount = 0;
for (const niche of data.niches || []) {
  for (const f of niche.flagships || []) {
    if (f.status !== "live") continue;
    liveCount++;
    const imgPath = path.join(root, f.img || "");
    const urlPath = path.join(root, f.url || "", "index.html");
    if (!f.img || !fs.existsSync(imgPath)) {
      fail(`live ${niche.id}/${f.slug}: відсутній файл img (${f.img || "порожньо"})`);
    }
    if (!f.url || !fs.existsSync(urlPath)) {
      fail(`live ${niche.id}/${f.slug}: відсутній файл ${f.url || ""}index.html`);
    }
  }
}
if (!bad) ok(`live-флагмани (${liveCount}): усі img та index.html існують локально`);

// 3. Звірка FALLBACK_DATA.niches[0] у assets/v5-app.js та статичного фолбека в index.html
const v5 = read("assets/v5-app.js");
const fbMatch = v5.match(/var FALLBACK_DATA\s*=\s*(\{[\s\S]*?\n\s*\});/);
if (!fbMatch) {
  fail("assets/v5-app.js: не знайдено var FALLBACK_DATA");
} else {
  let fallback;
  try {
    fallback = vm.runInNewContext(`(${fbMatch[1]})`);
  } catch (err) {
    fail(`assets/v5-app.js: помилка розбору FALLBACK_DATA (${err.message})`);
  }
  const j0 = data.niches?.[0];
  const f0 = fallback?.niches?.[0];
  if (!j0 || !f0) {
    fail("FALLBACK_DATA.niches[0] або data.niches[0] відсутній");
  } else {
    const jPrices = (j0.sim?.svcs || []).map((s) => s.price);
    const fPrices = (f0.sim?.svcs || []).map((s) => s.price);
    if (JSON.stringify(jPrices) !== JSON.stringify([600, 950, 500]) || JSON.stringify(fPrices) !== JSON.stringify(jPrices) || f0.check !== j0.check) {
      fail(`ціни barber у FALLBACK_DATA (${f0.check}; ${fPrices.join("/")}) не збігаються з flagships.json (${j0.check}; ${jPrices.join("/")})`);
    } else {
      ok(`FALLBACK_DATA.niches[0] ціни: ${f0.check} / ${fPrices.join("/")}`);
    }

    const jTrio = (j0.flagships || []).map((x) => `${x.slug}:${x.name}:${x.url}:${x.img}:${x.status}`);
    const fTrio = (f0.flagships || []).map((x) => `${x.slug}:${x.name}:${x.url}:${x.img}:${x.status}`);
    if (JSON.stringify(jTrio) !== JSON.stringify(fTrio) || jTrio.map((x) => x.split(":")[0]).join(",") !== "classic,stal,svoi") {
      fail("трійка флагманів barber у FALLBACK_DATA не збігається з data/flagships.json");
    } else {
      ok("FALLBACK_DATA.niches[0] трійка classic/stal/svoi збігається 1:1");
    }
  }
}

if (!v5.includes("sites-h") || !v5.includes("pluralSites")) {
  fail("assets/v5-app.js: не знайдено динамічний рендер лічильника у #sites-h");
} else {
  ok("assets/v5-app.js: динамічний лічильник #sites-h присутній");
}

const home = read("index.html");
const sitesHeading = home.match(/<h2[^>]*id="sites-h"[^>]*>([\s\S]*?)<\/h2>/)?.[1] || "";
const sitesNumMatch = norm(sitesHeading).match(/^(\d+)\s+готов/);
if (!sitesNumMatch || Number(sitesNumMatch[1]) !== liveCount) {
  fail(`index.html #sites-h («${norm(sitesHeading)}»): число живих сайтів має бути ${liveCount}`);
} else {
  ok(`index.html #sites-h: ${liveCount} готових сайтів збігається з flagships.json`);
}

const gridBlock = home.match(/<div[^>]*id="flagshipGrid"[^>]*>([\s\S]*?)<\/div>/)?.[1] || "";
const j0 = data.niches[0];
const expectedSlugs = j0.flagships.map((f) => f.slug);
const expectedImgs = j0.flagships.map((f) => f.img);
const expectedNames = j0.flagships.map((f) => f.name);
const gridHasAll = expectedSlugs.every((s, idx) =>
  gridBlock.includes(`data-slug="${s}"`) &&
  gridBlock.includes(`src="${expectedImgs[idx]}"`) &&
  norm(gridBlock).includes(expectedNames[idx])
);
if (!gridHasAll) {
  fail("index.html #flagshipGrid: статичний фолбек не збігається з classic/stal/svoi");
} else {
  ok("index.html #flagshipGrid: статична трійка classic/stal/svoi збігається");
}

const homeSvcsMatch = home.match(/svcs:\s*\[([\s\S]*?)\]/);
const homePrices = [...(homeSvcsMatch?.[1] || "").matchAll(/price:\s*(\d+)/g)].map((m) => Number(m[1]));
const cCheckMatch = home.match(/id="c-check"[^>]*value="(\d+)"/);
if (JSON.stringify(homePrices) !== JSON.stringify([600, 950, 500]) || Number(cCheckMatch?.[1]) !== 600) {
  fail(`index.html інлайн-фолбек ціни (${cCheckMatch?.[1]}; ${homePrices.join("/")}) не збігаються з 600/950/500`);
} else {
  ok("index.html інлайн-фолбек ціни: 600/950/500 збігаються");
}

// 4. Перевірка вітрини demo/barbershop/index.html
const catalog = read("demo/barbershop/index.html");
for (const slug of ["classic/", "stal/", "svoi/"]) {
  if (!catalog.includes(`href="${slug}"`)) {
    fail(`demo/barbershop/index.html: відсутнє посилання href="${slug}"`);
  }
}
if (catalog.includes("П'ять різних сайтів")) {
  fail("demo/barbershop/index.html: знайдено застарілу фразу «П'ять різних сайтів»");
}
if (/[\u2013\u2014]/.test(catalog)) {
  fail("demo/barbershop/index.html: містить заборонене тире U+2013 або U+2014");
}
if (!bad) {
  ok("demo/barbershop/index.html: classic/, stal/, svoi/ присутні, без застарілих фраз і тире");
}

process.exit(bad ? 1 : 0);
