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

// 5. Хвиля C: єдина цифра живих демо, 3 характери, /audit/, av-track.js, 0 blur, 0 XSS-патернів
const stale13Re = /13\s*(?:&nbsp;|\u00a0|\s)*(?:жив|готов|сайт)/i;
if (stale13Re.test(home) || stale13Re.test(v5)) {
  fail("index.html або assets/v5-app.js містить застаріле «13 живих/готових сайтів»");
} else {
  ok("єдина цифра живих сайтів: застарілого «13 живих» немає");
}

const catalogBarberCount = [...catalog.matchAll(/<a class="it" href="[^"]+">/g)].length;
const totalUniqueDemos = liveCount + Math.max(0, catalogBarberCount - 3);
if (!norm(home).includes(`${totalUniqueDemos} живих демо`)) {
  fail(`index.html: очікується чесна сума «${totalUniqueDemos} живих демо» (${liveCount} флагманів + ${catalogBarberCount - 3} дод. барбершопів)`);
} else {
  ok(`index.html: чесна сума ${totalUniqueDemos} живих демо (${liveCount} флагманів у 3×8)`);
}

if (/backdrop-filter|blur\(/i.test(home) || /backdrop-filter|blur\(/i.test(read("assets/nav.css"))) {
  fail("index.html або assets/nav.css містить заборонений backdrop-filter / blur()");
} else {
  ok("index.html та assets/nav.css: 0 backdrop-filter / blur()");
}

const avTrackPath = path.join(root, "assets/av-track.js");
if (!fs.existsSync(avTrackPath)) {
  fail("assets/av-track.js відсутній");
} else {
  const avTrackSrc = read("assets/av-track.js");
  if (!avTrackSrc.includes("window.avTrack") || !avTrackSrc.includes("window.avBuildUrl") || !avTrackSrc.includes("av:track")) {
    fail("assets/av-track.js: бракує avTrack, avBuildUrl або CustomEvent av:track");
  } else {
    ok("assets/av-track.js: privacy-safe буфер, avBuildUrl та av:track присутні");
  }
}

const auditPath = path.join(root, "audit/index.html");
if (!fs.existsSync(auditPath)) {
  fail("audit/index.html відсутній");
} else {
  const auditHtml = read("audit/index.html");
  const auditErrors = [];
  if (/[\u2013\u2014]/.test(auditHtml)) auditErrors.push("містить тире U+2013/U+2014");
  if (/backdrop-filter|blur\(/i.test(auditHtml)) auditErrors.push("містить backdrop-filter/blur()");
  if (/innerHTML|outerHTML|insertAdjacentHTML|document\.write/i.test(auditHtml)) auditErrors.push("використовує небезпечний HTML-sink");
  if (stale13Re.test(auditHtml)) auditErrors.push("містить застаріле «13 живих»");
  for (const slug of ["classic/", "stal/", "svoi/"]) {
    if (!auditHtml.includes(`../demo/barbershop/${slug}`)) auditErrors.push(`відсутнє посилання ../demo/barbershop/${slug}`);
  }
  if (!auditHtml.includes("../assets/av-track.js")) auditErrors.push("не підключено ../assets/av-track.js");
  if (auditErrors.length) {
    fail(`audit/index.html: ${auditErrors.join("; ")}`);
  } else {
    ok("audit/index.html: присутній, 0 innerHTML, 0 blur, 0 тире, 3 лінки на флагмани");
  }
}

const barberChars = (data.niches?.[0]?.flagships || []).map((f) => f.character || "");
const expectedChars = ["Тихий люкс", "Кіно-ритуал", "Сусідський клуб"];
if (JSON.stringify(barberChars) !== JSON.stringify(expectedChars)) {
  fail(`data/flagships.json: характери barber (${barberChars.join(" / ")}) не збігаються з «${expectedChars.join(" / ")}»`);
} else if (!expectedChars.every((c) => home.includes(c) && v5.includes(c))) {
  fail("index.html або assets/v5-app.js: не всі 3 характери барбершопу синхронізовані");
} else {
  ok(`3 характери барбершопу синхронізовані: ${expectedChars.join(" · ")}`);
}

for (const slug of ["classic", "stal", "svoi"]) {
  const html = read(`demo/barbershop/${slug}/index.html`);
  const fitBlock = html.match(/function applyBrandFit\(\)[\s\S]*?<\/script>/)?.[0] || "";
  if (!fitBlock) {
    fail(`demo/barbershop/${slug}/index.html: відсутній безпечний блок applyBrandFit`);
  } else if (/innerHTML|outerHTML|insertAdjacentHTML|document\.write/i.test(fitBlock)) {
    fail(`demo/barbershop/${slug}/index.html: applyBrandFit містить небезпечний HTML-sink`);
  } else if (!html.includes("../../../assets/av-track.js")) {
    fail(`demo/barbershop/${slug}/index.html: не підключено av-track.js`);
  } else {
    ok(`demo/barbershop/${slug}: applyBrandFit без innerHTML + av-track.js підключено`);
  }
}

const bfBrandBlock = home.match(/id="brandFitter"[\s\S]*?<\/div>\s*<\/div>/)?.[0] || "";
if (!bfBrandBlock || !home.includes('id="bfBrand"') || !home.includes('id="bfCity"') || !home.includes('id="bfCopy"')) {
  fail("index.html #spotlight: відсутній UI приміряльника бренду (bfBrand/bfCity/bfCopy)");
} else if (!/id="c-chairs"/.test(home) || !/id="c-morning"/.test(home) || !/id="vs"/.test(home)) {
  fail("index.html: відсутній split-екран #vs або розширений калькулятор (#c-chairs/#c-morning)");
} else {
  ok("index.html: #brandFitter, split-екран #vs та розширений калькулятор присутні");
}

// 6. Хвиля D: #pwa-push на головній, assets/pass-share.js, #mvPanel у 3 флагманах, SW v13/v9/v9 та нерозривна «·» у #spotlight
if (!home.includes('id="pwa-push"') || !home.includes('id="pwaPushStatus"') || !home.includes('pwa_push_demo_classic') || !home.includes('pwa_push_demo_stal') || !home.includes('pwa_push_demo_svoi')) {
  fail("index.html: відсутній чесний блок #pwa-push або CTA-трекери на 3 флагмани");
} else if (home.includes("Web Push у наступній хвилі") || /id="vs"[\s\S]*?у&nbsp;наступній хвилі/.test(home.match(/<section[^>]*id="vs"[\s\S]*?<\/section>/)?.[0] || "")) {
  fail("index.html #vs: знайдено застарілу фразу «у наступній хвилі»");
} else {
  ok("index.html: чесний блок #pwa-push та оновлений #vs присутні");
}

if (!v5.includes("join('\\u00A0·\\u00A0')") || !v5.includes("probeWebPushStatus")) {
  fail("assets/v5-app.js: бракує нерозривної «·» у #spotlight або probeWebPushStatus");
} else {
  ok("assets/v5-app.js: нерозривна «·» у #spotlight та probeWebPushStatus присутні");
}

const psPath = path.join(root, "assets/pass-share.js");
if (!fs.existsSync(psPath)) {
  fail("assets/pass-share.js відсутній");
} else {
  const psSrc = read("assets/pass-share.js");
  const psCode = psSrc.replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, "");
  const psErrors = [];
  if (/innerHTML|outerHTML|insertAdjacentHTML|document\.write|\beval\(/i.test(psCode)) psErrors.push("містить небезпечний HTML/eval sink");
  if (/[\u2013\u2014]/.test(psSrc)) psErrors.push("містить буквальне тире U+2013/U+2014");
  if (!psSrc.includes("ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ'")) psErrors.push("алфавіт не збігається з 32-символьним без 0/O/1/I");
  for (const ev of ["pass_share_create", "pass_share_copy", "pass_share_preview", "pass_share_redeem", "pass_share_revoke"]) {
    if (!psSrc.includes(ev)) psErrors.push(`відсутня подія ${ev}`);
  }
  if (psErrors.length) fail(`assets/pass-share.js: ${psErrors.join("; ")}`);
  else ok("assets/pass-share.js: 0 innerHTML, 0 тире, 32-симв. алфавіт і 5 подій avTrack");
}

const expectedSw = { classic: "kanon-pwa-v13", stal: "stal-pwa-v9", svoi: "svoi-pwa-v9" };
for (const slug of ["classic", "stal", "svoi"]) {
  const html = read(`demo/barbershop/${slug}/index.html`);
  const sw = read(`demo/barbershop/${slug}/sw.js`);
  const errs = [];
  if (!html.includes("../../../assets/pass-share.js")) errs.push("не підключено pass-share.js");
  if (!html.includes(`data-pass-share-mount="${slug}"`)) errs.push("відсутній data-pass-share-mount");
  if (!html.includes("avPassShare.mount")) errs.push("відсутній виклик avPassShare.mount");
  if (!sw.includes(`var CACHE = "${expectedSw[slug]}";`)) errs.push(`SW має бути ${expectedSw[slug]}`);
  if (errs.length) fail(`demo/barbershop/${slug}: ${errs.join("; ")}`);
  else ok(`demo/barbershop/${slug}: pass-share змонтовано + SW ${expectedSw[slug]}`);
}

// 7. Хвиля 2C-2: перевірка флагмана дітейлінгу КОНТУР (PWA, вага hydro-macro, 0 CDN, 0 тире, 0 blur)
const konturDir = "demo/detailing/kontur";
const konturHtmlPath = path.join(root, konturDir, "index.html");
if (!fs.existsSync(konturHtmlPath)) {
  fail(`${konturDir}/index.html відсутній`);
} else {
  const kErrors = [];
  const kHtml = read(`${konturDir}/index.html`);
  const kCss = read(`${konturDir}/kontur.css`);
  const kApp = read(`${konturDir}/kontur-app.js`);
  const kScenes = read(`${konturDir}/kontur-scenes.js`);
  const kAmbPath = path.join(root, konturDir, "kontur-ambient.js");
  const kAmb = fs.existsSync(kAmbPath) ? read(`${konturDir}/kontur-ambient.js`) : "";
  const kOsPath = path.join(root, konturDir, "kontur-os.js");
  const kOs = fs.existsSync(kOsPath) ? read(`${konturDir}/kontur-os.js`) : "";
  const kCore = read("assets/detailing-core.js");
  const kSwPath = path.join(root, konturDir, "sw.js");
  const kManifestPath = path.join(root, konturDir, "manifest.webmanifest");
  const kHydroPath = path.join(root, konturDir, "assets/hydro-macro-1200.webp");
  const kGlossPath = path.join(root, konturDir, "assets/ppf-gloss-card-1200.webp");
  if (!kAmb) kErrors.push("відсутній kontur-ambient.js");
  if (!kOs) kErrors.push("відсутній kontur-os.js");
  if (!fs.existsSync(kSwPath)) kErrors.push("відсутній sw.js");
  else {
    const kSw = read(`${konturDir}/sw.js`);
    if (!kSw.includes('var CACHE = "kontur-pwa-v5";')) kErrors.push("sw.js має містити kontur-pwa-v5");
    if (!kSw.includes('"./kontur-ambient.js"')) kErrors.push("sw.js має кешувати kontur-ambient.js");
    if (!kSw.includes('"./kontur-os.js"')) kErrors.push("sw.js має кешувати kontur-os.js");
    if (!kSw.includes("cormorant-italic-cyrillic.woff2")) kErrors.push("sw.js має кешувати cormorant-italic-cyrillic.woff2");
    if (!kSw.includes("cormorant-italic-latin.woff2")) kErrors.push("sw.js має кешувати cormorant-italic-latin.woff2");
    if (!kSw.includes("ppf-gloss-card-1200.webp")) kErrors.push("sw.js має кешувати ppf-gloss-card-1200.webp");
  }
  if (!fs.existsSync(kManifestPath)) kErrors.push("відсутній manifest.webmanifest");
  if (!fs.existsSync(kHydroPath)) kErrors.push("відсутній hydro-macro-1200.webp");
  else {
    const hSz = fs.statSync(kHydroPath).size;
    if (hSz > 70 * 1024) kErrors.push(`hydro-macro-1200.webp перевищує 70 KB (${hSz} B)`);
  }
  if (!fs.existsSync(kGlossPath)) kErrors.push("відсутній ppf-gloss-card-1200.webp");
  else {
    const gSz = fs.statSync(kGlossPath).size;
    if (gSz > 65 * 1024) kErrors.push(`ppf-gloss-card-1200.webp перевищує 65 KB (${gSz} B)`);
  }
  if (!kHtml.includes("assets/ppf-gloss-card-1200.webp")) kErrors.push("index.html не використовує ppf-gloss-card-1200.webp");
  // Check 0 duplicate visible <img> sources (src or data-defer-src) in kontur/index.html
  const imgSrcs = [];
  for (const m of kHtml.matchAll(/<img\b[^>]*>/gi)) {
    const tag = m[0];
    const dm = tag.match(/data-defer-src=["']([^"']+)["']/i);
    const sm = tag.match(/\bsrc=["']([^"']+)["']/i);
    const val = dm ? dm[1] : (sm && !sm[1].startsWith("data:") ? sm[1] : "");
    if (val) imgSrcs.push(val);
  }
  const seenSrc = new Set();
  const dupSrc = [];
  for (const s of imgSrcs) {
    if (seenSrc.has(s)) dupSrc.push(s);
    else seenSrc.add(s);
  }
  if (dupSrc.length) kErrors.push(`дублі img src у kontur/index.html: ${dupSrc.join(", ")}`);
  if (/backdrop-filter|blur\(/i.test(kCss)) kErrors.push("kontur.css містить backdrop-filter / blur()");
  if (/[\u2013\u2014]/.test(kHtml + kApp + kAmb + kOs + kCore)) kErrors.push("знайдено тире U+2013/U+2014 у kontur або detailing-core.js");
  if (/(?:src|href)=["']https?:\/\/(?:fonts\.|cdn\.|unpkg\.|cdnjs\.)/i.test(kHtml)) kErrors.push("знайдено зовнішній CDN у kontur/index.html");
  if (!kHtml.includes("../../../assets/av-track.js")) kErrors.push("не підключено av-track.js");
  if (!kHtml.includes("../../../assets/detailing-core.js")) kErrors.push("не підключено detailing-core.js");
  if (!kHtml.includes('src="kontur-ambient.js"')) kErrors.push("не підключено kontur-ambient.js");
  if (!kHtml.includes('src="kontur-os.js"')) kErrors.push("не підключено kontur-os.js");
  if (!kHtml.includes('property="og:image"')) kErrors.push("відсутній og:image");
  if (/innerHTML|outerHTML|insertAdjacentHTML|document\.write/i.test(kApp + kScenes + kAmb + kOs)) kErrors.push("небезпечний HTML-sink у kontur JS");
  for (const fn of ["manrope-cyrillic.woff2", "manrope-latin.woff2", "cormorant-italic-cyrillic.woff2", "cormorant-italic-latin.woff2"]) {
    if (!fs.existsSync(path.join(root, "assets/fonts", fn))) kErrors.push(`відсутній шрифт assets/fonts/${fn}`);
  }
  const fontDir = path.join(root, "assets/fonts");
  const woff2Files = fs.readdirSync(fontDir).filter((f) => f.endsWith(".woff2"));
  const totalFontBytes = woff2Files.reduce((acc, f) => acc + fs.statSync(path.join(fontDir, f)).size, 0);
  if (totalFontBytes > 65 * 1024) {
    kErrors.push(`сумарна вага assets/fonts/*.woff2 перевищує 65 KB (${(totalFontBytes / 1024).toFixed(1)} KB)`);
  }
  const konturAssetsDir = path.join(root, konturDir, "assets");
  const konturWebps = fs.readdirSync(konturAssetsDir).filter((f) => f.endsWith(".webp"));
  for (const wf of konturWebps) {
    const sz = fs.statSync(path.join(konturAssetsDir, wf)).size;
    if (sz > 95 * 1024) kErrors.push(`${wf} перевищує ліміт 95 KB (${(sz / 1024).toFixed(1)} KB)`);
  }
  if (kErrors.length) fail(`${konturDir}: ${kErrors.join("; ")}`);
  else ok(`${konturDir}: PWA kontur-pwa-v5 + kontur-ambient.js + kontur-os.js, шрифти ${(totalFontBytes / 1024).toFixed(1)} KB <= 65 KB, ${konturWebps.length} WebP <= 95 KB, 0 дублів src, 0 CDN, 0 blur, 0 тире, 0 innerHTML`);
}

// 8. Перевірка data/niches.json: валідний JSON, 0 тире, calcUnits для кожної ніші
const rawNiches = read("data/niches.json");
if (/[\u2013\u2014]/.test(rawNiches)) {
  fail("data/niches.json містить заборонене тире U+2013 або U+2014");
} else {
  try {
    const nichesData = JSON.parse(rawNiches);
    const missingUnits = (nichesData.niches || []).filter((n) => {
      const u = n.calcUnits;
      return !u || !u.unitSg || !u.unitGen || !u.unitPl || !u.bizGen || !u.placeholder;
    }).map((n) => n.id);
    if (missingUnits.length) {
      fail(`data/niches.json: бракує calcUnits для ніш ${missingUnits.join(", ")}`);
    } else {
      ok(`data/niches.json: calcUnits заповнено для всіх ${nichesData.niches.length} ніш`);
    }
  } catch (err) {
    fail(`data/niches.json: невалідний JSON (${err.message})`);
  }
}

process.exit(bad ? 1 : 0);
