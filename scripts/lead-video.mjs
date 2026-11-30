// Ролик 9:16 на ліда з його назвою: сайт → запис у 3 тапи → нагадування → фінал, 25 с.
// node scripts/lead-video.mjs --v barber --name "Razor Barbershop" --city Дніпро [--out video/out]
// Піднімає локальний сервер репозиторію, записує video/index.html через record-video.mjs,
// перекодовує ffmpeg у H.264 (yuv420p, faststart), щоб Instagram і Telegram приймали файл.
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { spawn, spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const arg = (k, d) => { const i = process.argv.indexOf("--" + k); return i > 0 ? process.argv[i + 1] : d; };
const v = arg("v", "barber"), name = arg("name", ""), city = arg("city", "");
const outDir = path.resolve(arg("out", path.join(root, "video", "out")));
if (!/^[a-z]+$/.test(v) || !fs.existsSync(path.join(root, "demo", v))) throw new Error(`немає демо demo/${v}`);
if (!name) throw new Error("потрібен --name");

export const slug = (s) => s.toLowerCase().normalize("NFKD").replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-|-$/g, "").slice(0, 40) || "lead";

const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg", ".webp": "image/webp", ".json": "application/json", ".woff2": "font/woff2" };
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, "http://x").pathname);
  let f = path.join(root, p);
  if (!f.startsWith(root)) { res.writeHead(403).end(); return; } // за межі репозиторію не віддаємо
  if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, "index.html");
  if (!fs.existsSync(f)) { res.writeHead(404).end(); return; }
  res.writeHead(200, { "content-type": TYPES[path.extname(f)] || "application/octet-stream" });
  fs.createReadStream(f).pipe(res);
});
await new Promise((r) => server.listen(0, "127.0.0.1", r));
const port = server.address().port;

fs.mkdirSync(outDir, { recursive: true });
const base = path.join(outDir, `${v}-${slug(name)}`);
const frames = fs.mkdtempSync(path.join(outDir, "frames-"));
const url = `http://127.0.0.1:${port}/video/?rec=1&v=${v}&name=${encodeURIComponent(name)}${city ? "&city=" + encodeURIComponent(city) : ""}`;
console.log("запис", url);
// Запис в окремому процесі, щоб цей процес вільно віддавав сторінки.
const rec = await new Promise((resolve) => {
  const c = spawn(process.execPath, [path.join(root, "scripts", "record-video.mjs"), url, "720", "1280", "25", base + "-raw"], { stdio: ["ignore", "pipe", "inherit"], env: { ...process.env, REC_FRAMES_DIR: frames } });
  let o = ""; c.stdout.on("data", (d) => { o += d; process.stdout.write(d); });
  c.on("close", (code) => resolve({ code, o }));
});
server.close();
if (rec.code !== 0) throw new Error("record-video.mjs впав");
const n = fs.readdirSync(frames).length;
if (n !== 750) throw new Error(`кадрів ${n}, чекали 750`);
const ff = spawnSync("ffmpeg", ["-y", "-loglevel", "error", "-framerate", "30", "-i", path.join(frames, "%05d.jpg"), "-c:v", "libx264", "-pix_fmt", "yuv420p", "-profile:v", "high", "-crf", "20", "-movflags", "+faststart", "-an", base + ".mp4"], { stdio: "inherit" });
if (ff.status !== 0) throw new Error("ffmpeg впав");
fs.rmSync(frames, { recursive: true });
console.log("готово", base + ".mp4", Math.round(fs.statSync(base + ".mp4").size / 1024), "КБ");
