/* Shared pure core for Avenue Digital detailing flagships (Kontur, Remisnyk, Post 35).
   Single source of truth for configurator math, wash subscriptions, scenarios, QR URLs and PNG exports.
   Zero external dependencies, safe DOM APIs only, zero dashes U+2013/U+2014 in visible copy. */
(function (global) {
  "use strict";

  var ALPHABET = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";
  var USD_RATE = 41.5;
  var WASH_SINGLE = 700;
  var PORTAL_WASH_COST = 420;
  var ANNUAL_POLISH_COST = 9500;

  var PAINTS = [
    { id: "obsidian", name: "Чорний обсидіан", hex: "#111418", dot: "linear-gradient(145deg,#3A414A 0%,#0B0D10 70%)", gl: [0.06, 0.068, 0.08], tint: [1.0, 1.0, 1.0], sheen: 1.0, satin: false },
    { id: "silver", name: "Срібний металік", hex: "#9CA5AF", dot: "linear-gradient(145deg,#E6EBF0 0%,#7D8793 100%)", gl: [0.38, 0.42, 0.47], tint: [1.34, 1.38, 1.44], sheen: 1.05, satin: false },
    { id: "emerald", name: "Британський смарагд", hex: "#0F3D2F", dot: "linear-gradient(145deg,#1F6B52 0%,#081C15 100%)", gl: [0.04, 0.22, 0.16], tint: [0.76, 1.32, 1.12], sheen: 1.0, satin: false },
    { id: "pearl", name: "Білий перламутр", hex: "#DBD9D1", dot: "linear-gradient(145deg,#FFFFFF 0%,#C9C5B9 100%)", gl: [0.58, 0.56, 0.52], tint: [1.52, 1.48, 1.42], sheen: 0.92, satin: false },
    { id: "matte", name: "Графіт мат", hex: "#2E343B", dot: "linear-gradient(145deg,#4E565F 0%,#23272C 100%)", gl: [0.16, 0.18, 0.21], tint: [1.08, 1.10, 1.14], sheen: 0.42, satin: true }
  ];

  var ZONES = [
    { id: "bumper", label: "Передній бампер", short: "Бампер", base: 10500 },
    { id: "hood", label: "Капот", short: "Капот", base: 12000 },
    { id: "lights", label: "Передні фари", short: "Фари", base: 3600 },
    { id: "fenders", label: "Передні крила", short: "Крила", base: 11000 },
    { id: "pillars", label: "Стійки лобового", short: "Стійки", base: 4200 },
    { id: "roof", label: "Дах", short: "Дах", base: 15500 },
    { id: "doors", label: "Двері та пороги", short: "Двері", base: 36000 },
    { id: "trunk", label: "Кришка багажника", short: "Багажник", base: 18500 }
  ];

  var ADDONS = [
    { id: "antiRain", label: "Антидощ на скло", price: 1600, group: "exterior" },
    { id: "doorEdges", label: "Торці дверей", price: 1200, group: "exterior" },
    { id: "trunkEdge", label: "Зона завантаження багажника", price: 1800, group: "exterior" },
    { id: "piano", label: "Консоль Piano Black", price: 2400, group: "interior" },
    { id: "screen", label: "Екран мультимедіа", price: 1500, group: "interior" },
    { id: "nappaBarrier", label: "Бар'єр для шкіри Nappa", price: 3900, group: "interior" }
  ];

  var PRESETS = {
    risk: { label: "PPF Зони ризику", zones: ["bumper", "lights", "fenders"], addons: [] },
    front: { label: "PPF Передня частина", zones: ["bumper", "hood", "lights", "fenders", "pillars"], addons: [] },
    full: { label: "PPF Весь кузов", zones: ["bumper", "hood", "lights", "fenders", "pillars", "roof", "doors", "trunk"], addons: [] },
    newcar: { label: "PPF Нове авто", zones: ["bumper", "hood", "lights", "fenders", "pillars"], addons: [], discount: 0.10 },
    styling: { label: "Стайлінг за 1 день", zones: ["lights", "pillars"], addons: ["piano", "screen"], satinRecommended: true }
  };

  var CLS_MULT = { sedan: 1.0, cross: 1.14, suv: 1.28 };
  var CLS_LABEL = { sedan: "Седан", cross: "Кросовер", suv: "SUV" };

  var QUICK_CARS = [
    { id: "cayenne", short: "Cayenne", model: "Porsche Cayenne", cls: "suv", plate: "AE 9110 KA" },
    { id: "x5", short: "X5", model: "BMW X5", cls: "suv", plate: "AA 7075 XH" },
    { id: "q8", short: "Q8", model: "Audi Q8", cls: "suv", plate: "KA 8808 QM" },
    { id: "camry", short: "Camry", model: "Toyota Camry", cls: "sedan", plate: "AE 2410 KM" },
    { id: "modely", short: "Model Y", model: "Tesla Model Y", cls: "cross", plate: "AE 0042 YI" }
  ];

  var SCENARIOS = {
    highway: {
      label: "Траса вночі",
      preset: "front",
      addons: ["antiRain"],
      hint: "Для нічної траси: бронеплівка на передню частину + антидощ на лобове і бокове скло. Краще видно в дощ і менше сколів від гравію."
    },
    nappa: {
      label: "Світла шкіра Nappa",
      preset: null,
      addons: ["nappaBarrier", "piano"],
      hint: "Світла шкіра Nappa: додали захисний бар'єр від фарби джинсів і плівку на глянцеву консоль Piano Black."
    },
    family: {
      label: "Діти чи собака",
      preset: null,
      addons: ["doorEdges", "trunkEdge"],
      hint: "Із дітьми чи собакою найшвидше зношуються торці дверей та зона завантаження багажника."
    }
  };

  var LFP_BENCHMARKS = [
    { brand: "Porsche", range: "95-135 мкм" },
    { brand: "BMW", range: "105-145 мкм" },
    { brand: "Audi", range: "100-140 мкм" },
    { brand: "Toyota", range: "85-125 мкм" },
    { brand: "Tesla", range: "90-130 мкм" }
  ];

  function fmtNum(n) {
    return String(Math.round(Number(n) || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, " ");
  }

  function round500(v) {
    return Math.round(v / 500) * 500;
  }

  function getPaint(id) {
    for (var i = 0; i < PAINTS.length; i++) if (PAINTS[i].id === id) return PAINTS[i];
    return PAINTS[0];
  }

  function getZone(id) {
    for (var i = 0; i < ZONES.length; i++) if (ZONES[i].id === id) return ZONES[i];
    return null;
  }

  function getAddon(id) {
    for (var i = 0; i < ADDONS.length; i++) if (ADDONS[i].id === id) return ADDONS[i];
    return null;
  }

  function sameZoneSet(arrA, setB) {
    if (arrA.length !== setB.size) return false;
    for (var i = 0; i < arrA.length; i++) if (!setB.has(arrA[i])) return false;
    return true;
  }

  function resolvePkgLabel(preset, selectedSet, finish) {
    var finLabel = finish === "satin" ? "Сатин" : "Глянець";
    var baseName;
    if (preset === "full" && sameZoneSet(PRESETS.full.zones, selectedSet)) baseName = PRESETS.full.label;
    else if (preset === "risk" && sameZoneSet(PRESETS.risk.zones, selectedSet)) baseName = PRESETS.risk.label;
    else if (preset === "front" && sameZoneSet(PRESETS.front.zones, selectedSet)) baseName = PRESETS.front.label;
    else if (preset === "styling" && sameZoneSet(PRESETS.styling.zones, selectedSet)) baseName = PRESETS.styling.label;
    else if (preset === "newcar") {
      baseName = sameZoneSet(PRESETS.newcar.zones, selectedSet)
        ? "PPF Нове авто (−10%)"
        : "PPF Нове авто (" + selectedSet.size + " із 8, −10%)";
    } else {
      baseName = "PPF Свій набір (" + selectedSet.size + " із 8)";
    }
    return baseName + " · " + finLabel;
  }

  function calcConfig(input) {
    var cls = CLS_MULT[input.cls] ? input.cls : "sedan";
    var finish = input.finish === "satin" ? "satin" : "gloss";
    var preset = input.preset || "front";
    var selected = input.selected instanceof Set ? input.selected : new Set(input.selected || []);
    var addons = input.addons || {};
    var removeOld = Boolean(input.removeOld);

    var zoneBase = 0;
    var extZones = [];
    ZONES.forEach(function (z) {
      if (selected.has(z.id)) {
        zoneBase += z.base;
        extZones.push(z);
      }
    });

    var scaledBase = zoneBase * CLS_MULT[cls];
    var satinExtra = finish === "satin" ? scaledBase * 0.12 : 0;
    var workBase = scaledBase + satinExtra;
    var discount = preset === "newcar" ? workBase * 0.10 : 0;
    var afterDisc = workBase - discount;

    var addSum = 0;
    var chosenExteriorAddons = [];
    var chosenInteriorAddons = [];
    ADDONS.forEach(function (ad) {
      if (addons[ad.id]) {
        addSum += ad.price;
        if (ad.group === "interior") chosenInteriorAddons.push(ad);
        else chosenExteriorAddons.push(ad);
      }
    });

    var removeSum = removeOld ? Math.round(4500 * CLS_MULT[cls] * Math.max(0.6, selected.size / 5)) : 0;
    var total = afterDisc + addSum + removeSum;
    var low = Math.max(500, round500(total));
    var high = Math.max(low + 1000, round500(total * 1.16));
    var usdLow = Math.round((low / USD_RATE) / 10) * 10;
    var usdHigh = Math.round((high / USD_RATE) / 10) * 10;

    var daysNum = selected.size >= 7 ? 5 : (selected.size >= 4 ? 2 : 1);
    if (removeOld && daysNum < 5) daysNum += 1;
    var daysLabel = selected.size >= 7 ? "4-6 днів" : (daysNum === 1 ? "1 день" : daysNum + " дні");

    // Honest 2-visit split built from the user's real selection
    var visit1Items = [];
    var visit2Items = [];
    var frontIds = { bumper: 1, lights: 1, hood: 1, fenders: 1, pillars: 1 };
    var v1Cost = 0;
    var v2Cost = 0;
    var factor = CLS_MULT[cls] * (finish === "satin" ? 1.12 : 1.0) * (preset === "newcar" ? 0.90 : 1.0);
    extZones.forEach(function (z) {
      if (frontIds[z.id] || extZones.length <= 2) {
        visit1Items.push(z.short);
        v1Cost += z.base * factor;
      } else {
        visit2Items.push(z.short);
        v2Cost += z.base * factor;
      }
    });
    v1Cost += removeSum;
    chosenExteriorAddons.forEach(function (a) {
      visit1Items.push(a.label);
      v1Cost += a.price;
    });
    chosenInteriorAddons.forEach(function (a) {
      visit2Items.push(a.label);
      v2Cost += a.price;
    });
    if (!visit2Items.length) {
      // Fallback: clean 65/35 payment split for selected zones
      v1Cost = total * 0.65;
      v2Cost = total * 0.35;
      visit1Items = ["65% на старті (" + extZones.length + " зон)"];
      visit2Items = ["35% при видачі"];
    }

    var v1Low = round500(v1Cost);
    var v1High = round500(v1Cost * 1.16);
    var v2Low = Math.max(0, low - v1Low);
    var v2High = Math.max(v2Low, high - v1High);

    return {
      cls: cls,
      clsLabel: CLS_LABEL[cls],
      finish: finish,
      finishLabel: finish === "satin" ? "Сатин (мат)" : "Глянець",
      preset: preset,
      zoneCount: selected.size,
      low: low,
      high: high,
      usdLow: usdLow,
      usdHigh: usdHigh,
      daysNum: daysNum,
      daysLabel: daysLabel,
      pkgLabel: resolvePkgLabel(preset, selected, finish),
      removeSum: removeSum,
      satinExtra: Math.round(satinExtra),
      discount: Math.round(discount),
      addSum: addSum,
      splitV1Low: v1Low,
      splitV1High: v1High,
      splitV2Low: v2Low,
      splitV2High: v2High,
      visit1Label: visit1Items.slice(0, 4).join(", ") + (visit1Items.length > 4 ? " + ще " + (visit1Items.length - 4) : ""),
      visit2Label: visit2Items.slice(0, 3).join(", ") + (visit2Items.length > 3 ? " + ще " + (visit2Items.length - 3) : "")
    };
  }

  /* Single source of truth for two-phase wash subscription math (Screen 5 + Owner Pult!). */
  function calcWashSub(cars, visits, highway) {
    var cCount = Number(cars) === 2 ? 2 : 1;
    var vCount = [2, 4, 6].indexOf(Number(visits)) >= 0 ? Number(visits) : 4;
    var disc = vCount === 2 ? 0.08 : (vCount === 4 ? 0.15 : 0.22);
    if (cCount === 2) disc += 0.10;
    var perVisit = Math.round((WASH_SINGLE * (1 - disc)) / 5) * 5;
    var extra = highway ? 450 : 0;
    var monthly = (perVisit * vCount) + extra;
    var yearlyDiff = (perVisit - PORTAL_WASH_COST) * vCount * 12;
    var polishSave = cCount * ANNUAL_POLISH_COST;
    return {
      cars: cCount,
      visits: vCount,
      highway: Boolean(highway),
      single: WASH_SINGLE,
      discountPct: Math.round(disc * 100),
      perVisit: perVisit,
      extra: extra,
      monthly: monthly,
      yearlyDiff: Math.max(0, yearlyDiff),
      polishSave: polishSave,
      netYear: polishSave - Math.max(0, yearlyDiff)
    };
  }

  /* Unambiguous 8-char referral code XXXX-XXXX (no 0/O/1/I). */
  function makeRefCode(plate) {
    var seed = String(plate || "AE9110KA").toUpperCase().replace(/[^A-Z0-9\u0400-\u04FF]/g, "") || "KONTUR";
    var h = 2166136261;
    for (var i = 0; i < seed.length; i++) {
      h ^= seed.charCodeAt(i);
      h = Math.imul ? Math.imul(h, 16777619) : ((h * 16777619) | 0);
      h = h >>> 0;
    }
    var out = "";
    for (var j = 0; j < 8; j++) {
      h = (h ^ ((h >>> 7) + j * 1315423911)) >>> 0;
      out += ALPHABET.charAt(h & 31);
      if (j === 3) out += "-";
    }
    return out;
  }

  /* Real openable passport URL encoded in QR (auto-restored when opened). */
  function buildPassportUrl(opts) {
    var base = (opts && opts.baseUrl) || "https://avenue-digital.github.io/demo/detailing/kontur/";
    var primary = String((opts && opts.plates && opts.plates[0]) || "AE 9110 KA").replace(/\s+/g, "").slice(0, 12);
    var ref = String((opts && opts.refCode) || makeRefCode(primary)).slice(0, 12);
    var params = new URLSearchParams();
    params.set("plate", primary);
    if (opts && opts.model) params.set("m", String(opts.model).trim().slice(0, 28));
    params.set("ref", ref);
    return base.replace(/#.*$/, "").replace(/\?.*$/, "") + "?" + params.toString() + "#s-passport";
  }

  /* Pure URL share-config encoder/decoder with strict whitelist validation (0 XSS). */
  function encodeConfigToQuery(input) {
    var src = input || {};
    var params = new URLSearchParams();
    var car = String(src.car || "").trim();
    for (var i = 0; i < QUICK_CARS.length; i++) {
      if (QUICK_CARS[i].id === car) { params.set("car", car); break; }
    }
    if (src.cls && CLS_MULT[src.cls]) params.set("cls", src.cls);

    var pkg = String(src.pkg || src.preset || "").trim();
    if (PRESETS[pkg] || pkg === "custom") params.set("pkg", pkg);

    var selList = [];
    if (src.selected instanceof Set) src.selected.forEach(function (z) { selList.push(z); });
    else if (Array.isArray(src.zones)) selList = src.zones.slice();
    else if (Array.isArray(src.selected)) selList = src.selected.slice();
    var validZones = [];
    selList.forEach(function (z) {
      if (getZone(z) && validZones.indexOf(z) < 0) validZones.push(z);
    });
    if (validZones.length && (pkg === "custom" || (PRESETS[pkg] && !sameZoneSet(PRESETS[pkg].zones, new Set(validZones))))) {
      params.set("zones", validZones.join(","));
    }

    var finish = src.finish === "satin" ? "satin" : "gloss";
    params.set("finish", finish);

    var addonIds = [];
    if (Array.isArray(src.addons)) {
      src.addons.forEach(function (a) { if (getAddon(a) && addonIds.indexOf(a) < 0) addonIds.push(a); });
    } else if (src.addons && typeof src.addons === "object") {
      ADDONS.forEach(function (ad) { if (src.addons[ad.id]) addonIds.push(ad.id); });
    }
    if (addonIds.length) params.set("addons", addonIds.join(","));

    if (src.oldFilm || src.removeOld) params.set("oldFilm", "1");
    return params.toString();
  }

  function decodeConfigFromQuery(search) {
    var raw = String(search == null ? "" : search).replace(/^\?/, "");
    if (!raw) return null;
    var params;
    try { params = new URLSearchParams(raw); } catch (e) { return null; }
    var keys = ["car", "cls", "pkg", "finish", "addons", "oldFilm", "zones"];
    var hasAny = false;
    for (var i = 0; i < keys.length; i++) {
      if (params.has(keys[i])) { hasAny = true; break; }
    }
    if (!hasAny) return null;

    var car = "";
    var carCls = "";
    var rawCar = String(params.get("car") || "").trim();
    for (var j = 0; j < QUICK_CARS.length; j++) {
      if (QUICK_CARS[j].id === rawCar) {
        car = QUICK_CARS[j].id;
        carCls = QUICK_CARS[j].cls;
        break;
      }
    }

    var rawCls = String(params.get("cls") || "").trim();
    var cls = CLS_MULT[rawCls] ? rawCls : (carCls || "");

    var rawPkg = String(params.get("pkg") || "").trim();
    var pkg = (PRESETS[rawPkg] || rawPkg === "custom") ? rawPkg : "";

    var zones = [];
    var rawZones = String(params.get("zones") || "").trim();
    if (rawZones) {
      rawZones.split(",").forEach(function (z) {
        var id = z.trim();
        if (getZone(id) && zones.indexOf(id) < 0) zones.push(id);
      });
    }
    if (!zones.length && pkg && PRESETS[pkg]) {
      zones = PRESETS[pkg].zones.slice();
    }

    var rawFin = String(params.get("finish") || "").trim();
    var finish = (rawFin === "satin" || rawFin === "gloss") ? rawFin : "";

    var addons = {};
    var rawAddons = String(params.get("addons") || "").trim();
    if (rawAddons) {
      rawAddons.split(",").forEach(function (a) {
        var id = a.trim();
        if (getAddon(id)) addons[id] = true;
      });
    } else if (pkg === "styling" && PRESETS.styling.addons) {
      PRESETS.styling.addons.forEach(function (id) { addons[id] = true; });
    }

    var removeOld = params.get("oldFilm") === "1";

    return {
      car: car,
      cls: cls,
      pkg: pkg,
      zones: zones,
      finish: finish,
      addons: addons,
      removeOld: removeOld
    };
  }

  function icsEscape(str) {
    return String(str == null ? "" : str)
      .replace(/[\u2013\u2014]/g, "-")
      .replace(/\\/g, "\\\\")
      .replace(/\r?\n/g, "\\n")
      .replace(/;/g, "\\;")
      .replace(/,/g, "\\,");
  }

  function toIcsUtc(d) {
    var iso = d.toISOString();
    return iso.replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");
  }

  /* RFC 5545 .ics calendar event builder for inspection booking. */
  function buildBookingIcs(opts) {
    var o = opts || {};
    var start = o.startDate instanceof Date && !isNaN(o.startDate.getTime()) ? o.startDate : new Date(Date.now() + 86400000);
    var dur = Math.max(15, Number(o.durationMin) || 45);
    var end = new Date(start.getTime() + dur * 60000);
    var now = new Date();
    var title = String(o.title || "Огляд авто під світлом · КОНТУР").trim();
    var location = String(o.location || "Детейлінг-студія КОНТУР").trim();
    var reminder = "Не мийте авто за 12 год до огляду.";
    var descRaw = String(o.description || "").trim();
    var desc = descRaw ? (descRaw.indexOf("12 год") >= 0 ? descRaw : descRaw + "\n" + reminder) : reminder;
    var uid = "kontur-" + start.getTime() + "-" + Math.abs(Math.floor(dur)) + "@avenue-digital.local";

    return [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//Avenue Digital//KONTUR//UK",
      "CALSCALE:GREGORIAN",
      "METHOD:PUBLISH",
      "BEGIN:VEVENT",
      "UID:" + uid,
      "DTSTAMP:" + toIcsUtc(now),
      "DTSTART:" + toIcsUtc(start),
      "DTEND:" + toIcsUtc(end),
      "SUMMARY:" + icsEscape(title),
      "LOCATION:" + icsEscape(location),
      "DESCRIPTION:" + icsEscape(desc),
      "END:VEVENT",
      "END:VCALENDAR",
      ""
    ].join("\r\n");
  }

  /* Date helpers for End-to-End booking timeline: Config -> Handover -> First Safe Wash */
  function computeTimeline(slotOffsetDays, workDays, irDryOn) {
    var now = new Date();
    var start = new Date(now.getFullYear(), now.getMonth(), now.getDate() + (Number(slotOffsetDays) || 0));
    var handover = new Date(start.getTime() + Math.max(1, Number(workDays) || 1) * 86400000);
    var safeGap = irDryOn ? 7 : 14;
    var firstWash = new Date(handover.getTime() + safeGap * 86400000);
    var months = ["січ", "лют", "бер", "кві", "тра", "чер", "лип", "сер", "вер", "жов", "лис", "гру"];
    function fmtDate(d) { return d.getDate() + " " + months[d.getMonth()]; }
    return {
      startLabel: fmtDate(start),
      handoverLabel: fmtDate(handover),
      firstWashLabel: fmtDate(firstWash),
      safeGapDays: safeGap
    };
  }

  /* Draw cover-cropped photo inside canvas rect */
  function drawCover(ctx, img, x, y, w, h, posX, posY) {
    if (!img || !(img.naturalWidth || img.width)) return false;
    var iw = img.naturalWidth || img.width;
    var ih = img.naturalHeight || img.height;
    var scale = Math.max(w / iw, h / ih);
    var dw = iw * scale;
    var dh = ih * scale;
    var dx = x + (w - dw) * (posX == null ? 0.5 : posX);
    var dy = y + (h - dh) * (posY == null ? 0.5 : posY);
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, w, h);
    ctx.clip();
    ctx.drawImage(img, dx, dy, dw, dh);
    ctx.restore();
    return true;
  }

  function exportEstimatePng(opts) {
    var cv = document.createElement("canvas");
    cv.width = 1080;
    cv.height = 1350;
    var c = cv.getContext("2d");
    var p = getPaint(opts.paintId);
    var calc = opts.calc;
    var studioName = opts.studioName || "КОНТУР";
    var studioCity = opts.studioCity || "";

    c.fillStyle = "#0B0D10";
    c.fillRect(0, 0, 1080, 1350);

    // Top live car photo header
    var drew = drawCover(c, opts.photoImg, 0, 0, 1080, 460, 0.62, 0.54);
    if (!drew) {
      c.fillStyle = "#141920";
      c.fillRect(0, 0, 1080, 460);
    }
    var tg = c.createLinearGradient(0, 0, 0, 460);
    tg.addColorStop(0, "rgba(11,13,16,0.42)");
    tg.addColorStop(0.55, "rgba(11,13,16,0.22)");
    tg.addColorStop(1, "rgba(11,13,16,1.0)");
    c.fillStyle = tg;
    c.fillRect(0, 0, 1080, 460);

    c.strokeStyle = "rgba(238,237,232,0.18)";
    c.lineWidth = 2;
    c.strokeRect(48, 48, 984, 1254);

    c.fillStyle = "#A5D6E8";
    c.fillRect(92, 94, 180, 4);
    c.font = "700 26px Manrope, Segoe UI, system-ui, sans-serif";
    c.fillText(studioName.toUpperCase() + (studioCity ? " · " + studioCity.toUpperCase() : ""), 92, 144);

    c.fillStyle = "#EEEDE8";
    c.font = "600 54px Unbounded, Manrope, Segoe UI, sans-serif";
    c.fillText("КОШТОРИС", 92, 344);
    c.fillText("ЗАХИСТУ PPF", 92, 412);

    c.fillStyle = p.hex;
    c.beginPath();
    c.arc(114, 492, 18, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = "rgba(255,255,255,0.48)";
    c.lineWidth = 2;
    c.stroke();
    c.fillStyle = "#C8D0D8";
    c.font = "500 27px Manrope, Segoe UI, system-ui, sans-serif";
    c.fillText((opts.model || calc.clsLabel) + " · " + p.name + " · " + calc.finishLabel, 148, 502);

    c.fillStyle = "#A5D6E8";
    c.font = "600 22px Manrope, Segoe UI, system-ui, sans-serif";
    c.fillText("ОБРАНІ ЗОНИ (" + calc.zoneCount + " ІЗ 8) · " + calc.daysLabel.toUpperCase(), 92, 578);

    var zy = 626;
    c.fillStyle = "#EEEDE8";
    c.font = "500 28px Manrope, Segoe UI, system-ui, sans-serif";
    ZONES.forEach(function (z) {
      if (opts.selected.has(z.id)) {
        c.fillText("+  " + z.label, 92, zy);
        zy += 42;
      }
    });

    c.strokeStyle = "rgba(238,237,232,0.20)";
    c.beginPath();
    c.moveTo(92, 996);
    c.lineTo(988, 996);
    c.stroke();

    c.fillStyle = "#A6B0BC";
    c.font = "500 23px Manrope, Segoe UI, system-ui, sans-serif";
    c.fillText("ОРІЄНТОВНА ВИЛКА ДО ОГЛЯДУ", 92, 1052);
    c.fillStyle = "#EEEDE8";
    c.font = "600 50px Manrope, Segoe UI, system-ui, sans-serif";
    c.fillText(fmtNum(calc.low) + " - " + fmtNum(calc.high) + " грн", 92, 1122);
    c.fillStyle = "#A5D6E8";
    c.font = "500 24px Manrope, Segoe UI, system-ui, sans-serif";
    c.fillText("Огляд під світлом безкоштовно · Контроль кромок 14 дн.", 92, 1180);
    c.fillStyle = "#D9B682";
    c.font = "500 22px Manrope, Segoe UI, system-ui, sans-serif";
    c.fillText("Демо-кошторис · передоплата 0 грн", 92, 1222);

    if (global.QRMini && opts.qrUrl) {
      c.fillStyle = "#FFFFFF";
      c.fillRect(808, 1022, 180, 180);
      global.QRMini.drawCanvas(cv, opts.qrUrl, 818, 1032, 160, { fg: "#0B0D10", bg: "#FFFFFF" });
    }
    return cv.toDataURL("image/png");
  }

  function exportStoryPng(opts) {
    var cv = document.createElement("canvas");
    cv.width = 1080;
    cv.height = 1920;
    var c = cv.getContext("2d");
    var isCert = opts.kind === "cert";
    var p = getPaint(opts.paintId);
    var studioName = opts.studioName || "КОНТУР";
    var studioCity = opts.studioCity || "";
    var plates = opts.plates || ["AE 9110 KA"];

    c.fillStyle = isCert ? "#14100B" : "#0A0D10";
    c.fillRect(0, 0, 1080, 1920);

    // Real full-bleed car photograph backing (no flat dark gradient-only card!)
    var drew = drawCover(c, opts.photoImg, 0, 0, 1080, 1120, isCert ? 0.56 : 0.62, 0.50);
    var og = c.createLinearGradient(0, 0, 0, 1920);
    if (drew) {
      og.addColorStop(0, isCert ? "rgba(20,16,11,0.74)" : "rgba(10,13,16,0.72)");
      og.addColorStop(0.32, isCert ? "rgba(20,16,11,0.44)" : "rgba(10,13,16,0.38)");
      og.addColorStop(0.56, isCert ? "rgba(20,16,11,0.92)" : "rgba(10,13,16,0.94)");
      og.addColorStop(1, isCert ? "rgba(14,11,8,0.99)" : "rgba(8,10,13,0.99)");
    } else {
      og.addColorStop(0, isCert ? "#221A11" : "#121820");
      og.addColorStop(1, "#080A0D");
    }
    c.fillStyle = og;
    c.fillRect(0, 0, 1080, 1920);

    c.strokeStyle = isCert ? "rgba(217,182,130,0.45)" : "rgba(165,214,232,0.34)";
    c.lineWidth = 3;
    c.strokeRect(52, 52, 976, 1816);

    c.fillStyle = isCert ? "#D9B682" : "#A5D6E8";
    c.fillRect(108, 128, 280, 5);
    c.font = "700 30px Manrope, Segoe UI, system-ui, sans-serif";
    c.fillText(studioName.toUpperCase() + (studioCity ? " · " + studioCity.toUpperCase() : ""), 108, 186);

    c.fillStyle = "#EEEDE8";
    c.font = "600 58px Unbounded, Manrope, Segoe UI, sans-serif";
    if (isCert) {
      c.fillText("ПОДАРУНКОВИЙ", 108, 304);
      c.fillText("СЕРТИФІКАТ", 108, 382);
      var certTitle = opts.boxLabel ? String(opts.boxLabel) : "Догляд та захист кузова";
      var certRecipient = opts.recipient ? String(opts.recipient).trim() : "";
      var certNote = opts.note ? String(opts.note).trim() : "Діє 12 місяців на бронеплівку PPF, кераміку або сервісний абонемент двофазної мийки.";
      c.fillStyle = "#D9B682";
      c.font = "600 32px Manrope, Segoe UI, system-ui, sans-serif";
      c.fillText(certTitle, 108, 886);
      c.fillStyle = "#EEEDE8";
      c.font = "600 72px Manrope, Segoe UI, system-ui, sans-serif";
      c.fillText(fmtNum(opts.amount || 38000) + " грн", 108, 968);
      if (certRecipient) {
        c.fillStyle = "#D2CCC2";
        c.font = "500 34px Manrope, Segoe UI, system-ui, sans-serif";
        c.fillText("Для кого: " + certRecipient.slice(0, 32), 108, 1030);
      }
      c.fillStyle = "#B9B2A7";
      c.font = "500 28px Manrope, Segoe UI, system-ui, sans-serif";
      var noteWords = certNote.split(/\s+/);
      var nLine = "";
      var nY = certRecipient ? 1090 : 1044;
      for (var nw = 0; nw < noteWords.length; nw++) {
        var tryLine = nLine ? nLine + " " + noteWords[nw] : noteWords[nw];
        if (c.measureText(tryLine).width > 860 && nLine) {
          c.fillText(nLine, 108, nY);
          nLine = noteWords[nw];
          nY += 40;
          if (nY > 1168) break;
        } else {
          nLine = tryLine;
        }
      }
      if (nLine && nY <= 1168) c.fillText(nLine, 108, nY);
      if (opts.certCode) {
        c.fillStyle = "#E7CFA4";
        c.font = "700 28px Manrope, Segoe UI, system-ui, sans-serif";
        c.fillText("Код сертифіката: " + String(opts.certCode), 108, 1184);
      }
    } else {
      c.fillText("ПАСПОРТ ЛФП", 108, 304);
      c.fillText("AUTO.RIA", 108, 382);
      c.fillStyle = "#EEEDE8";
      c.font = "600 46px Manrope, Segoe UI, system-ui, sans-serif";
      c.fillText(opts.model || "Porsche 911 Carrera", 108, 956);
      c.fillStyle = "#A5D6E8";
      c.font = "600 34px Manrope, Segoe UI, system-ui, sans-serif";
      c.fillText(plates.join("  ·  "), 108, 1018);
      c.fillStyle = "#C6CFD8";
      c.font = "500 29px Manrope, Segoe UI, system-ui, sans-serif";
      c.fillText("Рідна фарба: 109-124 мкм (демо-протокол)", 108, 1086);
      c.fillText("Колір: " + p.name + "  ·  " + (opts.pkgLabel || "PPF Передня частина"), 108, 1134);
    }

    c.fillStyle = "#FFFFFF";
    c.fillRect(300, 1218, 480, 480);
    if (global.QRMini && opts.qrUrl) {
      global.QRMini.drawCanvas(cv, opts.qrUrl, 322, 1240, 436, { fg: "#0B0D10", bg: "#FFFFFF" });
    }

    c.fillStyle = "#C6CFD8";
    c.font = "500 26px Manrope, Segoe UI, system-ui, sans-serif";
    c.textAlign = "center";
    c.fillText("Код друга: " + (opts.refCode || "KNTR-7429") + " · відкривається за QR-посиланням", 540, 1756);
    c.fillStyle = isCert ? "#D9B682" : "#A5D6E8";
    c.font = "500 23px Manrope, Segoe UI, system-ui, sans-serif";
    c.fillText("демо-картка · " + studioName, 540, 1804);

    return cv.toDataURL("image/png");
  }

  global.DetailingCore = {
    USD_RATE: USD_RATE,
    WASH_SINGLE: WASH_SINGLE,
    PAINTS: PAINTS,
    ZONES: ZONES,
    ADDONS: ADDONS,
    PRESETS: PRESETS,
    CLS_MULT: CLS_MULT,
    QUICK_CARS: QUICK_CARS,
    SCENARIOS: SCENARIOS,
    LFP_BENCHMARKS: LFP_BENCHMARKS,
    fmtNum: fmtNum,
    getPaint: getPaint,
    getZone: getZone,
    getAddon: getAddon,
    calcConfig: calcConfig,
    calcWashSub: calcWashSub,
    makeRefCode: makeRefCode,
    buildPassportUrl: buildPassportUrl,
    encodeConfigToQuery: encodeConfigToQuery,
    decodeConfigFromQuery: decodeConfigFromQuery,
    buildBookingIcs: buildBookingIcs,
    computeTimeline: computeTimeline,
    exportEstimatePng: exportEstimatePng,
    exportStoryPng: exportStoryPng
  };
})(window);
