/* Avenue Studio · Reusable Layer 1 Core (window.AvenueOS)
   Configurable across niches via AvenueOS.mount(config):
   1. 3-step quick-book drawer (#qbPanel) + localStorage + .ics export
   2. Hero active visit bar (#heroVisitBar), header badge (#hdrGarageBtn), floating dock (#mvDock)
   3. Personal cabinet (#mvPanel): active visits, history + 2-tap repeat, passport/bonuses, phone recovery
   4. Explicit PWA install banner (#pwaBanner) & platform guide (#pwaGuideBackdrop)
   5. Digital gift sets & certificates (#certDialog) with 9:16 PNG export & sharing
   6. Background shift body.has-drawer-open on any open overlay
   0 external dependencies, 0 HTML string sinks, 0 blur, 0 dashes U+2013/U+2014. */
(function (global) {
  "use strict";

  var CODE_ALPHABET = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";
  var PWA_COOLDOWN_MS = 7 * 24 * 60 * 60 * 1000;

  function $(id) {
    return typeof document !== "undefined" ? document.getElementById(id) : null;
  }

  function clearEl(el) {
    if (!el) return;
    while (el.firstChild) el.removeChild(el.firstChild);
  }

  function mk(tag, cls, text) {
    var el = document.createElement(tag);
    if (cls) el.className = cls;
    if (text != null) el.textContent = text;
    return el;
  }

  function fmtNum(n) {
    return String(Math.round(Number(n) || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, " ");
  }

  function makeRefCode(seedInput) {
    var seed = String(seedInput || "AVENUE").toUpperCase().replace(/[^A-Z0-9\u0400-\u04FF]/g, "") || "AVENUE";
    var h = 2166136261;
    for (var i = 0; i < seed.length; i++) {
      h ^= seed.charCodeAt(i);
      h = Math.imul ? Math.imul(h, 16777619) : ((h * 16777619) | 0);
      h = h >>> 0;
    }
    var out = "";
    for (var j = 0; j < 8; j++) {
      h = (h ^ ((h >>> 7) + j * 1315423911)) >>> 0;
      out += CODE_ALPHABET.charAt(h & 31);
      if (j === 3) out += "-";
    }
    return out;
  }

  function genShortCode(prefix) {
    var p = String(prefix || "AV-").trim();
    if (p && p.charAt(p.length - 1) !== "-") p += "-";
    var out = p;
    for (var i = 0; i < 4; i++) {
      out += CODE_ALPHABET.charAt(Math.floor(Math.random() * CODE_ALPHABET.length));
    }
    return out;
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
    return d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");
  }

  function buildIcs(opts) {
    var o = opts || {};
    var start = o.startDate instanceof Date && !isNaN(o.startDate.getTime())
      ? o.startDate
      : new Date(Date.now() + 86400000);
    var dur = Math.max(15, Number(o.durationMin) || 45);
    var end = new Date(start.getTime() + dur * 60000);
    var now = new Date();
    var title = String(o.title || "Візит · Avenue OS").trim();
    var location = String(o.location || "Студія").trim();
    var reminder = String(o.reminder || "").trim();
    var descRaw = String(o.description || "").trim();
    var desc = descRaw && reminder && descRaw.indexOf(reminder) < 0
      ? (descRaw + "\n" + reminder)
      : (descRaw || reminder || "Збережено у локальному календарі.");
    var prodId = String(o.prodId || "-//Avenue Digital//AvenueOS//UK").trim();
    var uidPrefix = String(o.uidPrefix || "avenue").toLowerCase().replace(/[^a-z0-9-]/g, "") || "avenue";
    var uid = uidPrefix + "-" + start.getTime() + "-" + Math.abs(Math.floor(dur)) + "@avenue-digital.local";

    return [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:" + prodId,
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

  function readJson(storageName, fallback) {
    try {
      var raw = global.localStorage ? global.localStorage.getItem(storageName) : null;
      if (!raw) return fallback;
      var parsed = JSON.parse(raw);
      return parsed == null ? fallback : parsed;
    } catch (e) {
      return fallback;
    }
  }

  function writeJson(storageName, val) {
    try {
      if (!global.localStorage) return false;
      global.localStorage.setItem(storageName, JSON.stringify(val));
      return true;
    } catch (e) {
      return false;
    }
  }

  function readStr(storageName, fallback) {
    try {
      if (!global.localStorage) return fallback;
      var v = global.localStorage.getItem(storageName);
      return v == null ? fallback : v;
    } catch (e) {
      return fallback;
    }
  }

  function writeStr(storageName, val) {
    try {
      if (!global.localStorage) return false;
      global.localStorage.setItem(storageName, String(val));
      return true;
    } catch (e) {
      return false;
    }
  }

  function removeStr(storageName) {
    try {
      if (global.localStorage) global.localStorage.removeItem(storageName);
    } catch (e) {}
  }

  function triggerDownload(dataUrl, filename) {
    try {
      var a = document.createElement("a");
      a.href = dataUrl;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    } catch (e) {}
  }

  function copyText(txt, statusEl, okMsg) {
    function done(msg) {
      if (statusEl) {
        statusEl.textContent = msg;
        statusEl.hidden = false;
      }
    }
    function fallback() {
      try {
        var ta = document.createElement("textarea");
        ta.value = txt;
        ta.setAttribute("readonly", "");
        ta.style.position = "fixed";
        ta.style.left = "-9999px";
        document.body.appendChild(ta);
        ta.select();
        document.execCommand("copy");
        document.body.removeChild(ta);
        done(okMsg);
      } catch (e) {
        done(txt);
      }
    }
    if (global.navigator && global.navigator.clipboard && global.navigator.clipboard.writeText) {
      global.navigator.clipboard.writeText(txt).then(function () { done(okMsg); }, fallback);
    } else {
      fallback();
    }
  }

  function shiftTimePlus10(timeStr) {
    var m = String(timeStr || "15:30").match(/(\d{1,2}):(\d{2})/);
    var hh = m ? Number(m[1]) : 15;
    var mm = m ? Number(m[2]) : 30;
    var total = (hh * 60 + mm + 10) % (24 * 60);
    var nh = String(Math.floor(total / 60)).padStart(2, "0");
    var nm = String(total % 60).padStart(2, "0");
    return nh + ":" + nm;
  }

  function buildStartDate(dayOffset, timeStr) {
    var m = String(timeStr || "15:30").match(/(\d{1,2}):(\d{2})/);
    var hh = m ? Number(m[1]) : 15;
    var mm = m ? Number(m[2]) : 30;
    var now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), now.getDate() + (Number(dayOffset) || 0), hh, mm, 0, 0);
  }

  function normalizeGiftSets(rawSets) {
    var list = [];
    var map = {};
    if (Array.isArray(rawSets)) {
      rawSets.forEach(function (item) {
        if (!item || !item.id) return;
        map[item.id] = item;
        list.push(item);
      });
    } else if (rawSets && typeof rawSets === "object") {
      Object.keys(rawSets).forEach(function (k) {
        var item = rawSets[k];
        if (!item) return;
        var norm = {
          id: item.id || k,
          label: item.label || k,
          price: Number(item.price) || 0,
          desc: item.desc || "",
          sub: item.sub || ""
        };
        map[norm.id] = norm;
        list.push(norm);
      });
    }
    if (!list.length) {
      var def = { id: "free", label: "Вільний номінал", price: 5000, desc: "Діє 12 місяців на послуги студії" };
      map.free = def;
      list.push(def);
    }
    return { list: list, map: map };
  }

  function mount(userConfig) {
    var cfg = userConfig || {};
    var prefix = String(cfg.storagePrefix || "avenue_os").replace(/[^a-zA-Z0-9_-]/g, "") || "avenue_os";
    var brandName = String(cfg.brandName || "AVENUE");
    var cabinetTitle = String(cfg.cabinetTitle || "Мій кабінет");
    var unitLabel = String(cfg.unitLabel || "Пост");
    var demoBadgeText = String(cfg.demoBadgeText || "Демо-запис");
    var currency = String(cfg.currency || "грн");
    var heroSectionId = String(cfg.heroSectionId || "s-hero");
    var passportSectionId = String(cfg.passportSectionId || "s-passport");
    var icsFilename = String(cfg.icsFilename || (prefix + "-vizyt.ics"));
    var icsDurationMin = Number(cfg.icsDurationMin) || 45;
    var refCodePrefix = String(cfg.refCodePrefix || "AV-");
    if (refCodePrefix && refCodePrefix.charAt(refCodePrefix.length - 1) !== "-") refCodePrefix += "-";

    var STORAGE_VISITS = prefix + "_visits_v1";
    var STORAGE_CERTS = prefix + "_certs_v1";
    var STORAGE_PWA_DISMISS = prefix + "_pwa_dismissed_v1";
    var STORAGE_DOCK_COLLAPSED = prefix + "_dock_collapsed_v1";
    var STORAGE_PUSH_PREF = prefix + "_push_pref_v1";
    var STORAGE_VISIT_COUNT = prefix + "_visit_count";

    var services = Array.isArray(cfg.services) && cfg.services.length ? cfg.services : [
      { id: "consult", label: "Первинний огляд", sub: "Діагностика і план робіт", priceText: "0 " + currency, basePrice: 0 }
    ];
    var addons = Array.isArray(cfg.addons) ? cfg.addons : [];
    var posts = Array.isArray(cfg.posts) && cfg.posts.length ? cfg.posts : [
      { id: "post1", label: unitLabel + " 1 · Основний", short: unitLabel + " 1" }
    ];
    var days = Array.isArray(cfg.days) && cfg.days.length ? cfg.days : [
      { offset: 0, label: "Сьогодні" },
      { offset: 1, label: "Завтра" },
      { offset: 3, label: "Четвер" }
    ];
    var slots = Array.isArray(cfg.slots) && cfg.slots.length ? cfg.slots : ["09:30", "12:00", "15:30", "18:00"];
    var demoHistory = Array.isArray(cfg.demoHistory) ? cfg.demoHistory : [];
    var giftData = normalizeGiftSets(cfg.giftSets);
    var giftDenoms = Array.isArray(cfg.giftDenoms) && cfg.giftDenoms.length ? cfg.giftDenoms : [5000, 15000, 45000];

    var pwaTitle = String(cfg.pwaTitle || ("Встановити " + brandName + " як додаток"));
    var pwaSubtitle = String(cfg.pwaSubtitle || "Записи, історія і кабінет офлайн");
    var icsReminder = String(cfg.icsReminder || "Збережено у локальному календарі.");

    function track(ev, val) {
      if (typeof cfg.onTrack === "function") cfg.onTrack(ev, val);
      else if (typeof global.avTrack === "function") global.avTrack(ev, val);
    }

    function playSound(kind) {
      if (typeof cfg.onSound === "function") cfg.onSound(kind);
    }

    function syncSpringSegs(instant) {
      if (typeof cfg.onSyncSpringSegs === "function") {
        cfg.onSyncSpringSegs(Boolean(instant));
      } else if (global.AvenueMotion && typeof global.AvenueMotion.initSpringSegments === "function") {
        if (!internalSpringMgr) internalSpringMgr = global.AvenueMotion.initSpringSegments(document);
        internalSpringMgr.sync(Boolean(instant));
      }
    }

    function getTransfer() {
      var payload = typeof cfg.getTransferPayload === "function" ? (cfg.getTransferPayload() || {}) : {};
      return payload;
    }

    function getPassport() {
      var p = typeof cfg.getPassportSummary === "function" ? (cfg.getPassportSummary() || {}) : {};
      var model = p.model || p.title || cfg.defaultModel || "";
      var plate = p.plate || p.meta || cfg.defaultPlate || "";
      var refSeed = p.refCode || plate || model || brandName;
      return {
        studioName: p.studioName || brandName,
        studioCity: p.studioCity || "",
        title: p.title || model || brandName,
        model: model,
        plate: plate,
        meta: p.meta || (plate && p.summary ? (plate + " · " + p.summary) : (p.summary || plate || "")),
        summary: p.summary || "",
        refCode: p.refCode || makeRefCode(refSeed),
        passportUrl: p.passportUrl || (global.location ? global.location.href : ""),
        sectionId: p.sectionId || passportSectionId,
        paint: p.paint || "",
        heroImgSrc: p.heroImgSrc || ""
      };
    }

    function dayLabelByOffset(offset) {
      for (var i = 0; i < days.length; i++) {
        if (Number(days[i].offset) === Number(offset)) return days[i].label;
      }
      return days[0].label;
    }

    function postById(id) {
      for (var i = 0; i < posts.length; i++) {
        if (posts[i].id === id) return posts[i];
      }
      return posts[0];
    }

    function svcById(id) {
      for (var i = 0; i < services.length; i++) {
        if (services[i].id === id) return services[i];
      }
      return services[0];
    }

    function buildVisitIcs(v) {
      var pass = getPassport();
      var post = postById(v.postId || v.boxId);
      var loc = typeof cfg.icsLocation === "function"
        ? cfg.icsLocation(v, post)
        : (cfg.icsLocation || (pass.studioName + (pass.studioCity ? " (" + pass.studioCity + ")" : "") + " · " + post.label));
      var subject = v.model || pass.model || "";
      var platePart = v.plate ? (" (" + v.plate + ")") : "";
      var descLines = [];
      if (subject) descLines.push(subject + platePart);
      descLines.push(unitLabel + ": " + post.label);
      return buildIcs({
        title: v.serviceLabel + " · " + pass.studioName,
        startDate: buildStartDate(v.dayOffset, v.time),
        durationMin: icsDurationMin,
        location: loc,
        description: descLines.join("\n"),
        reminder: icsReminder,
        prodId: cfg.icsProdId || ("-//Avenue Digital//" + prefix.toUpperCase() + "//UK"),
        uidPrefix: prefix
      });
    }

    var visits = readJson(STORAGE_VISITS, []);
    if (!Array.isArray(visits)) visits = [];
    var certs = readJson(STORAGE_CERTS, []);
    if (!Array.isArray(certs)) certs = [];
    var lastIcsText = "";
    var activeReschedId = "";
    var reschedDraft = { dayOffset: Number(days[0].offset) || 0, time: slots[0] };
    var dockCollapsed = readStr(STORAGE_DOCK_COLLAPSED, "0") === "1";
    var internalSpringMgr = null;

    var qbState = {
      step: 1,
      useCalc: false,
      serviceId: services[0].id,
      addons: {},
      postId: services[0].defaultPostId || posts[0].id,
      dayOffset: Number(days[0].offset) || 0,
      time: slots[Math.min(2, slots.length - 1)] || slots[0],
      opts: { morning830: true, fast12: true, carrier: false },
      lastCreated: null,
      trigger: null
    };
    var mvState = { tab: "active", trigger: null };
    var firstGift = giftData.list[0];
    var certState = {
      setId: firstGift.id,
      amount: firstGift.price || giftDenoms[0] || 5000,
      code: genShortCode(refCodePrefix),
      trigger: null
    };
    var deferredInstallPrompt = null;
    var pwaLastTrigger = null;
    var pwaTimer = 0;
    var destroyed = false;
    var cleanups = [];

    function on(el, ev, fn, opts) {
      if (!el || !el.addEventListener) return;
      el.addEventListener(ev, fn, opts);
      cleanups.push(function () {
        el.removeEventListener(ev, fn, opts);
      });
    }

    /* DOM references (all null-guarded so partial mounts work cleanly) */
    var hdrGarageBtn = $("hdrGarageBtn");
    var hdrGarageBadge = $("hdrGarageBadge");
    var heroVisitBar = $("heroVisitBar");
    var hvbText = $("hvbText");
    var hvbStatus = $("hvbStatus");
    var hvbShiftBtn = $("hvbShiftBtn");
    var hvbGarageBtn = $("hvbGarageBtn");
    var mvDock = $("mvDock");
    var mvDockTxt = $("mvDockTxt");
    var mvDockOpen = $("mvDockOpen");
    var mvDockClose = $("mvDockClose");

    var qbBackdrop = $("qbBackdrop");
    var qbPanel = $("qbPanel");
    var qbHeading = $("qbHeading");
    var qbClose = $("qbClose");
    var mvBackdrop = $("mvBackdrop");
    var mvPanel = $("mvPanel");
    var mvHeading = $("mvHeading");
    var mvClose = $("mvClose");
    var certBackdrop = $("certBackdrop");
    var certDialog = $("certDialog");
    var certHeading = $("certHeading");
    var certClose = $("certClose");
    var pwaBanner = $("pwaBanner");
    var pwaGuideBackdrop = $("pwaGuideBackdrop");
    var pwaGuideTitle = $("pwaGuideTitle");
    var mobNavEl = $("mobNav");

    /* Apply optional niche text customization to existing shell elements */
    if (cfg.cabinetTitle && mvHeading) mvHeading.textContent = cabinetTitle;
    if (cfg.cabinetTitle && $("qbDoneGarageBtn")) $("qbDoneGarageBtn").textContent = "Відкрити «" + cabinetTitle + "»";
    if (pwaBanner) {
      if (cfg.pwaTitle) pwaBanner.setAttribute("aria-label", pwaTitle);
      if ($("pwaBannerTitle") && cfg.pwaTitle) $("pwaBannerTitle").textContent = pwaTitle;
      var pwaCopySub = pwaBanner.querySelector(".pwa-banner-copy span");
      if (pwaCopySub && cfg.pwaSubtitle) pwaCopySub.textContent = pwaSubtitle;
    }
    if (pwaGuideTitle && cfg.brandName) pwaGuideTitle.textContent = "Додати " + brandName + " на екран";

    function getActiveVisits() {
      return visits.filter(function (v) { return v && v.status === "active"; });
    }
    function getHistoryVisits() {
      return visits.filter(function (v) { return v && v.status !== "active"; });
    }

    function anyOverlayOpen() {
      if ((qbPanel && qbPanel.classList.contains("is-open")) ||
          (mvPanel && mvPanel.classList.contains("is-open")) ||
          (certDialog && certDialog.classList.contains("is-open")) ||
          (pwaGuideBackdrop && !pwaGuideBackdrop.hidden)) {
        return true;
      }
      var b2b = $("b2bDialog");
      if (b2b && b2b.open) return true;
      if (Array.isArray(cfg.overlaySelectors)) {
        for (var i = 0; i < cfg.overlaySelectors.length; i++) {
          var ov = document.querySelector(cfg.overlaySelectors[i]);
          if (ov && (ov.open || ov.classList.contains("is-open") || !ov.hidden && ov.getAttribute("aria-hidden") === "false")) {
            return true;
          }
        }
      }
      return false;
    }

    function setMobNavHidden(hidden) {
      if (typeof cfg.onMobNavHidden === "function") {
        cfg.onMobNavHidden(Boolean(hidden));
      } else if (mobNavEl) {
        mobNavEl.classList.toggle("is-hidden", Boolean(hidden));
      }
    }

    function syncDock() {
      var active = getActiveVisits();
      var show = active.length > 0 && !dockCollapsed && !anyOverlayOpen();
      if (mvDock) {
        mvDock.classList.toggle("is-empty", !show);
        if (active[0]) {
          var post = postById(active[0].postId || active[0].boxId);
          if (mvDockTxt) mvDockTxt.textContent = dayLabelByOffset(active[0].dayOffset) + " " + active[0].time + " · " + post.short;
        }
        var hero = $(heroSectionId);
        if (hero) {
          var hr = hero.getBoundingClientRect();
          var dockY = (global.innerHeight || 800) - 40;
          mvDock.classList.toggle("is-on-dark", hr.top < dockY && hr.bottom > dockY);
        }
      }
      if (document.body) document.body.classList.toggle("has-active-dock", show);
    }

    function syncPwaFooterClearance() {
      if (!pwaBanner || pwaBanner.hidden) return;
      var footer = document.querySelector(cfg.footerSelector || ".site-footer");
      if (!footer) return;
      var fr = footer.getBoundingClientRect();
      var nearFooter = fr.top < (global.innerHeight || 800) - 140 && (global.innerWidth || 1024) < 760;
      pwaBanner.classList.toggle("is-near-footer", nearFooter);
    }

    function syncPwaVisibility() {
      if (!pwaBanner || pwaBanner.hidden) return;
      pwaBanner.classList.toggle("is-suppressed", anyOverlayOpen());
      syncPwaFooterClearance();
    }

    function syncOverlayChrome() {
      var open = anyOverlayOpen();
      if (document.body) {
        document.body.style.overflow = open ? "hidden" : "";
        document.body.classList.toggle("has-drawer-open", open);
      }
      setMobNavHidden(open);
      syncPwaVisibility();
      syncDock();
    }

    function downloadIcs(v, filename) {
      lastIcsText = buildVisitIcs(v);
      if (typeof Blob === "undefined" || !global.URL || typeof global.URL.createObjectURL !== "function") return;
      var blob = new Blob([lastIcsText], { type: "text/calendar;charset=utf-8" });
      var url = global.URL.createObjectURL(blob);
      triggerDownload(url, filename || icsFilename);
      setTimeout(function () {
        try { global.URL.revokeObjectURL(url); } catch (e) {}
      }, 4000);
      track("visit_ics_download", v.postId || v.boxId || posts[0].id);
    }

    function renderHeaderAndHeroVisit() {
      var active = getActiveVisits();
      if (hdrGarageBadge) {
        hdrGarageBadge.textContent = String(active.length);
        hdrGarageBadge.hidden = active.length === 0;
      }
      if (active.length > 0 && heroVisitBar && hvbText) {
        var first = active[0];
        var post = postById(first.postId || first.boxId);
        heroVisitBar.hidden = false;
        hvbText.textContent = "Ваш візит: " + dayLabelByOffset(first.dayOffset) + " " + first.time + " · " + post.short;
      } else if (heroVisitBar) {
        heroVisitBar.hidden = true;
        if (hvbStatus) hvbStatus.hidden = true;
      }
      syncDock();
    }

    function saveVisits() {
      writeJson(STORAGE_VISITS, visits);
      renderHeaderAndHeroVisit();
      renderCabinet();
    }

    function saveCerts() {
      writeJson(STORAGE_CERTS, certs);
      renderCabinet();
    }

    function showMvFeedback(msg, isWarn) {
      var el = $("mvFeedback");
      if (!el) return;
      el.textContent = msg;
      el.classList.toggle("is-warn", Boolean(isWarn));
      el.hidden = !msg;
    }

    function shiftVisitBy10(id, fromHero) {
      var target = null;
      for (var i = 0; i < visits.length; i++) {
        if (visits[i].id === id && visits[i].status === "active") {
          target = visits[i];
          break;
        }
      }
      if (!target) return;
      target.time = shiftTimePlus10(target.time);
      saveVisits();
      var msg = "Час зміщено на +10 хв: " + dayLabelByOffset(target.dayOffset) + " " + target.time + ".";
      if (fromHero && hvbStatus) {
        hvbStatus.textContent = msg;
        hvbStatus.hidden = false;
      }
      showMvFeedback(msg, false);
      playSound("click");
      track("visit_shift_10", target.time);
    }

    /* ================= 1. QUICK-BOOK DRAWER (#qbPanel) ================= */
    function qbCurrentServiceLabel() {
      var tr = getTransfer();
      if (qbState.useCalc && tr.label) return tr.label;
      return svcById(qbState.serviceId).label;
    }

    function qbCurrentPriceText() {
      var tr = getTransfer();
      var addSum = 0;
      addons.forEach(function (a) {
        if (qbState.addons[a.id]) addSum += Number(a.price) || 0;
      });
      if (qbState.useCalc && tr) {
        if (typeof tr.low === "number" && typeof tr.high === "number") {
          return fmtNum(tr.low + addSum) + " - " + fmtNum(tr.high + addSum) + " " + currency;
        }
        if (typeof tr.price === "number") {
          return fmtNum(tr.price + addSum) + " " + currency;
        }
        if (tr.priceText) return tr.priceText;
      }
      var base = (Number(svcById(qbState.serviceId).basePrice) || 0) + addSum;
      return base === 0 ? ("0 " + currency) : (fmtNum(base) + " " + currency);
    }

    function renderQbStep1() {
      var tr = getTransfer();
      var preBox = $("qbPrefillBox");
      if (preBox && tr && tr.label) {
        preBox.hidden = false;
        if ($("qbPrefillLabel")) $("qbPrefillLabel").textContent = tr.label;
        if ($("qbPrefillPrice")) {
          if (typeof tr.low === "number" && typeof tr.high === "number") {
            $("qbPrefillPrice").textContent = fmtNum(tr.low) + " - " + fmtNum(tr.high) + " " + currency;
          } else {
            $("qbPrefillPrice").textContent = tr.priceText || (typeof tr.price === "number" ? fmtNum(tr.price) + " " + currency : "");
          }
        }
        var useBtn = $("qbUseCalcBtn");
        if (useBtn) {
          useBtn.setAttribute("aria-pressed", String(qbState.useCalc));
          useBtn.textContent = qbState.useCalc ? "Обрано" : "Взяти";
        }
      } else if (preBox) {
        preBox.hidden = true;
      }

      var svcWrap = $("qbSvcList");
      if (svcWrap) {
        clearEl(svcWrap);
        services.forEach(function (s) {
          var b = mk("button", "qb-choice-btn");
          b.type = "button";
          b.setAttribute("data-qb-svc", s.id);
          b.setAttribute("aria-pressed", String(!qbState.useCalc && qbState.serviceId === s.id));
          var main = mk("span", "qb-choice-main");
          main.appendChild(mk("strong", "", s.label));
          if (s.sub) main.appendChild(mk("span", "", s.sub));
          var pTxt = s.priceText || ((Number(s.basePrice) || 0) === 0 ? ("0 " + currency) : (fmtNum(s.basePrice) + " " + currency));
          var pr = mk("span", "qb-choice-price num", pTxt);
          b.appendChild(main);
          b.appendChild(pr);
          b.addEventListener("click", function () {
            qbState.useCalc = false;
            qbState.serviceId = s.id;
            if (s.defaultPostId) qbState.postId = s.defaultPostId;
            renderQb();
            playSound("click");
          });
          svcWrap.appendChild(b);
        });
      }

      var addWrap = $("qbAddonsList");
      if (addWrap) {
        clearEl(addWrap);
        addons.forEach(function (a) {
          var b = mk("button", "chip-btn num", a.label);
          b.type = "button";
          b.setAttribute("data-qb-addon", a.id);
          b.setAttribute("aria-pressed", String(Boolean(qbState.addons[a.id])));
          b.addEventListener("click", function () {
            qbState.addons[a.id] = !qbState.addons[a.id];
            renderQbStep1();
            playSound("click");
          });
          addWrap.appendChild(b);
        });
      }

      if ($("qbStep1Total")) $("qbStep1Total").textContent = qbCurrentPriceText();
    }

    function renderQbDays() {
      var daySeg = $("qbDaySeg");
      if (!daySeg) return;
      if (Array.isArray(cfg.days) && cfg.days.length) {
        var existingBtns = daySeg.querySelectorAll(".seg-btn");
        if (existingBtns.length !== days.length) {
          clearEl(daySeg);
          days.forEach(function (d) {
            var db = mk("button", "seg-btn", d.label);
            db.type = "button";
            db.setAttribute("data-qb-day", String(d.offset));
            db.setAttribute("aria-pressed", String(Number(d.offset) === qbState.dayOffset));
            db.addEventListener("click", function () {
              qbState.dayOffset = Number(d.offset);
              renderQbStep2();
              playSound("click");
            });
            daySeg.appendChild(db);
          });
          return;
        }
      }
      daySeg.querySelectorAll(".seg-btn").forEach(function (btn, idx) {
        if (days[idx]) {
          btn.setAttribute("data-qb-day", String(days[idx].offset));
          btn.textContent = days[idx].label;
        }
        btn.setAttribute("aria-pressed", String(Number(btn.getAttribute("data-qb-day")) === qbState.dayOffset));
      });
    }

    function renderQbStep2() {
      var boxWrap = $("qbBoxList");
      if (boxWrap) {
        clearEl(boxWrap);
        posts.forEach(function (px) {
          var b = mk("button", "qb-choice-btn");
          b.type = "button";
          b.setAttribute("data-qb-box", px.id);
          b.setAttribute("aria-pressed", String(qbState.postId === px.id));
          var main = mk("span", "qb-choice-main");
          main.appendChild(mk("strong", "", px.label));
          b.appendChild(main);
          b.addEventListener("click", function () {
            qbState.postId = px.id;
            renderQbStep2();
            playSound("click");
          });
          boxWrap.appendChild(b);
        });
      }
      renderQbDays();
      var slotWrap = $("qbSlotsGrid");
      if (slotWrap) {
        clearEl(slotWrap);
        slots.forEach(function (sl) {
          var b = mk("button", "qb-slot-btn num", sl);
          b.type = "button";
          b.setAttribute("data-qb-slot", sl);
          b.setAttribute("aria-pressed", String(qbState.time === sl));
          b.addEventListener("click", function () {
            qbState.time = sl;
            renderQbStep2();
            playSound("click");
          });
          slotWrap.appendChild(b);
        });
      }
      syncSpringSegs(false);
    }

    function renderQbStep3() {
      var post = postById(qbState.postId);
      if ($("qbSummarySvc")) $("qbSummarySvc").textContent = qbCurrentServiceLabel();
      if ($("qbSummaryMeta")) $("qbSummaryMeta").textContent = dayLabelByOffset(qbState.dayOffset) + " " + qbState.time + " · " + post.short;
      document.querySelectorAll("#qbLogOpts [data-qb-opt]").forEach(function (btn) {
        var key = btn.getAttribute("data-qb-opt");
        var on = Boolean(qbState.opts[key]);
        btn.setAttribute("aria-pressed", String(on));
        var tag = btn.querySelector("span:last-child");
        if (tag) tag.textContent = on ? "так" : "опція";
      });
    }

    function renderQb() {
      var panes = { 1: $("qbStep1"), 2: $("qbStep2"), 3: $("qbStep3"), 4: $("qbDonePane") };
      Object.keys(panes).forEach(function (k) {
        if (panes[k]) panes[k].classList.toggle("is-active", Number(k) === qbState.step);
      });
      document.querySelectorAll("#qbStepper .qb-step-pill").forEach(function (pill) {
        var st = Number(pill.getAttribute("data-qb-jump"));
        pill.classList.toggle("is-active", st === qbState.step);
        pill.classList.toggle("is-done", qbState.step > st && qbState.step <= 4);
        if (st === qbState.step) pill.setAttribute("aria-current", "step");
        else pill.removeAttribute("aria-current");
      });
      renderQbStep1();
      renderQbStep2();
      renderQbStep3();
    }

    function openQuickBook(opts) {
      if (!qbPanel) return;
      var o = opts || {};
      closeCabinet(true);
      closeCertModal(true);
      var tr = getTransfer();
      var pass = getPassport();
      qbState.trigger = o.trigger || document.activeElement;
      qbState.step = o.step === 2 ? 2 : (o.step === 3 ? 3 : 1);
      qbState.useCalc = Boolean(o.useCalc);
      if (o.serviceId) {
        qbState.serviceId = o.serviceId;
        qbState.useCalc = false;
      }
      if (o.postId || o.boxId) qbState.postId = o.postId || o.boxId;
      else if (qbState.useCalc && tr.postId) qbState.postId = tr.postId;
      if (typeof o.dayOffset === "number") qbState.dayOffset = o.dayOffset;
      if (o.time) qbState.time = o.time;
      if ($("qbModelInput")) $("qbModelInput").value = o.model || tr.model || pass.model || "";
      if ($("qbPlateInput")) $("qbPlateInput").value = o.plate || tr.plate || pass.plate || "";
      if ($("qbError")) {
        $("qbError").hidden = true;
        $("qbError").textContent = "";
      }
      renderQb();
      if (qbBackdrop) qbBackdrop.classList.add("is-open");
      qbPanel.classList.add("is-open");
      qbPanel.setAttribute("aria-hidden", "false");
      syncOverlayChrome();
      syncSpringSegs(true);
      if (qbHeading) qbHeading.focus({ preventScroll: true });
      track("quick_book_open", o.serviceId || (qbState.useCalc ? "from_calc" : "hero"));
    }

    function closeQuickBook(skipFocus) {
      if (!qbPanel || !qbPanel.classList.contains("is-open")) return;
      if (qbBackdrop) qbBackdrop.classList.remove("is-open");
      qbPanel.classList.remove("is-open");
      qbPanel.setAttribute("aria-hidden", "true");
      syncOverlayChrome();
      if (!skipFocus && qbState.trigger && typeof qbState.trigger.focus === "function") {
        qbState.trigger.focus({ preventScroll: true });
      }
    }

    on($("qbUseCalcBtn"), "click", function () {
      qbState.useCalc = !qbState.useCalc;
      renderQbStep1();
      playSound("click");
    });
    document.querySelectorAll("#qbStepper .qb-step-pill").forEach(function (pill) {
      on(pill, "click", function () {
        var targetStep = Number(pill.getAttribute("data-qb-jump"));
        if (targetStep >= 1 && targetStep <= 3) {
          qbState.step = targetStep;
          renderQb();
        }
      });
    });
    on($("qbNext1"), "click", function () { qbState.step = 2; renderQb(); });
    on($("qbBack2"), "click", function () { qbState.step = 1; renderQb(); });
    on($("qbNext2"), "click", function () { qbState.step = 3; renderQb(); });
    on($("qbBack3"), "click", function () { qbState.step = 2; renderQb(); });
    document.querySelectorAll("#qbDaySeg .seg-btn").forEach(function (btn) {
      on(btn, "click", function () {
        qbState.dayOffset = Number(btn.getAttribute("data-qb-day"));
        renderQbStep2();
        playSound("click");
      });
    });
    document.querySelectorAll("#qbLogOpts [data-qb-opt]").forEach(function (btn) {
      on(btn, "click", function () {
        var k = btn.getAttribute("data-qb-opt");
        qbState.opts[k] = !qbState.opts[k];
        renderQbStep3();
        playSound("click");
      });
    });
    on($("qbSubmitBtn"), "click", function () {
      var errEl = $("qbError");
      var pass = getPassport();
      var model = ($("qbModelInput") && $("qbModelInput").value.trim()) || pass.model || brandName;
      var plate = ($("qbPlateInput") && $("qbPlateInput").value.trim().toUpperCase()) || "";
      var contact = ($("qbContactInput") && $("qbContactInput").value.trim()) || "";
      if (contact.length < 4) {
        if (errEl) {
          errEl.textContent = cfg.contactPlaceholderError || "Введіть телефон або @telegram для демо-підтвердження.";
          errEl.hidden = false;
        }
        if ($("qbContactInput")) $("qbContactInput").focus();
        return;
      }
      if (errEl) errEl.hidden = true;
      var post = postById(qbState.postId);
      var addonsPicked = addons.filter(function (a) { return Boolean(qbState.addons[a.id]); }).map(function (a) { return a.label; });
      var entry = {
        id: prefix + "-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 6),
        status: "active",
        serviceId: qbState.useCalc ? "calc" : qbState.serviceId,
        serviceLabel: qbCurrentServiceLabel(),
        addons: addonsPicked,
        priceText: qbCurrentPriceText(),
        postId: post.id,
        boxId: post.id,
        boxShort: post.short,
        dayOffset: qbState.dayOffset,
        time: qbState.time,
        model: model,
        plate: plate,
        contact: contact,
        opts: { morning830: qbState.opts.morning830, fast12: qbState.opts.fast12, carrier: qbState.opts.carrier },
        demo: true,
        createdAt: new Date().toISOString()
      };
      visits.unshift(entry);
      dockCollapsed = false;
      removeStr(STORAGE_DOCK_COLLAPSED);
      qbState.lastCreated = entry;
      saveVisits();
      lastIcsText = buildVisitIcs(entry);
      if (typeof cfg.onSyncBookForm === "function") {
        cfg.onSyncBookForm(model + " · " + entry.serviceLabel + " (" + entry.priceText + ")", dayLabelByOffset(entry.dayOffset) + " " + entry.time);
      }
      if (typeof cfg.onBookingSubmit === "function") cfg.onBookingSubmit(entry);

      if ($("qbDoneSvc")) $("qbDoneSvc").textContent = entry.serviceLabel;
      if ($("qbDoneSlot")) $("qbDoneSlot").textContent = dayLabelByOffset(entry.dayOffset) + " " + entry.time + " · " + post.short;
      if ($("qbDoneCar")) $("qbDoneCar").textContent = model + (plate ? " · " + plate : "");
      qbState.step = 4;
      renderQb();
      schedulePwaBanner(1400);
      playSound("click");
      track("quick_book_submit", entry.serviceId + "_" + post.id);
    });
    on($("qbDoneIcsBtn"), "click", function () {
      if (qbState.lastCreated) downloadIcs(qbState.lastCreated, icsFilename);
    });
    on($("qbDoneGarageBtn"), "click", function () {
      closeQuickBook(true);
      openCabinet("active", hdrGarageBtn);
    });
    on(qbClose, "click", function () { closeQuickBook(false); });
    on(qbBackdrop, "click", function () { closeQuickBook(false); });

    /* ================= 2. PERSONAL CABINET (#mvPanel) ================= */
    function setMvTab(tab) {
      mvState.tab = (tab === "history" || tab === "garage") ? tab : "active";
      document.querySelectorAll("#mvTabs .seg-btn").forEach(function (b) {
        b.setAttribute("aria-selected", String(b.getAttribute("data-mv-tab") === mvState.tab));
      });
      if ($("mvPaneActive")) $("mvPaneActive").hidden = mvState.tab !== "active";
      if ($("mvPaneHistory")) $("mvPaneHistory").hidden = mvState.tab !== "history";
      if ($("mvPaneGarage")) $("mvPaneGarage").hidden = mvState.tab !== "garage";
      syncSpringSegs(false);
    }

    function renderActivePane(wrap) {
      if (!wrap) return;
      clearEl(wrap);
      var active = getActiveVisits();
      if (!active.length) {
        var empty = mk("div", "mv-empty");
        empty.appendChild(mk("strong", "", "Поки немає активних записів"));
        empty.appendChild(mk("p", "", cfg.emptyHistoryNote || "Оберіть послугу і зручне вікно у 3 швидких кроки без дзвінків."));
        var cta = mk("button", "btn btn-primary", "Записатися за 20 сек");
        cta.type = "button";
        cta.addEventListener("click", function () {
          closeCabinet(true);
          openQuickBook({ step: 1, trigger: hdrGarageBtn });
        });
        empty.appendChild(cta);
        wrap.appendChild(empty);
        return;
      }

      active.forEach(function (v) {
        var post = postById(v.postId || v.boxId);
        var card = mk("article", "mv-card");
        card.setAttribute("data-visit-id", v.id);

        var top = mk("div", "mv-card-top");
        var info = mk("div");
        info.appendChild(mk("div", "mv-card-title", v.serviceLabel));
        var metaParts = [];
        if (v.model) metaParts.push(v.model);
        if (v.plate) metaParts.push(v.plate);
        if (v.priceText) metaParts.push(v.priceText);
        info.appendChild(mk("div", "mv-card-meta num", metaParts.join(" · ")));
        top.appendChild(info);
        top.appendChild(mk("span", "mv-tag is-demo", demoBadgeText));
        card.appendChild(top);

        card.appendChild(mk("div", "mv-card-time num", dayLabelByOffset(v.dayOffset) + " " + v.time + " · " + post.short));

        var acts = mk("div", "mv-acts");
        var bShift = mk("button", "mv-act-btn num", "+10 хв");
        bShift.type = "button";
        bShift.addEventListener("click", function () { shiftVisitBy10(v.id, false); });

        var bMove = mk("button", "mv-act-btn", activeReschedId === v.id ? "Згорнути" : "Перенести");
        bMove.type = "button";
        bMove.addEventListener("click", function () {
          if (activeReschedId === v.id) activeReschedId = "";
          else {
            activeReschedId = v.id;
            reschedDraft = { dayOffset: v.dayOffset, time: v.time };
          }
          renderCabinet();
        });

        var bIcs = mk("button", "mv-act-btn", "Календар .ics");
        bIcs.type = "button";
        bIcs.addEventListener("click", function () {
          downloadIcs(v, icsFilename);
          showMvFeedback("Файл календаря .ics завантажено.", false);
        });

        var bCancel = mk("button", "mv-act-btn is-danger", "Скасувати");
        bCancel.type = "button";
        bCancel.addEventListener("click", function () {
          v.status = "cancelled";
          v.cancelledAt = new Date().toISOString();
          if (activeReschedId === v.id) activeReschedId = "";
          saveVisits();
          showMvFeedback("Демо-запис скасовано і перенесено в історію.", true);
          track("visit_cancel", post.id);
        });

        acts.appendChild(bShift);
        acts.appendChild(bMove);
        acts.appendChild(bIcs);
        acts.appendChild(bCancel);
        card.appendChild(acts);

        if (activeReschedId === v.id) {
          var rBox = mk("div", "mv-resched-box");
          rBox.appendChild(mk("span", "os-label", "Новий день і час"));
          var dRow = mk("div", "mv-resched-days");
          days.forEach(function (d) {
            var db = mk("button", "mv-act-btn", d.label);
            db.type = "button";
            db.setAttribute("aria-pressed", String(Number(reschedDraft.dayOffset) === Number(d.offset)));
            db.addEventListener("click", function () {
              reschedDraft.dayOffset = d.offset;
              renderCabinet();
            });
            dRow.appendChild(db);
          });
          var sRow = mk("div", "mv-resched-slots");
          slots.forEach(function (sl) {
            var sb = mk("button", "mv-act-btn num", sl);
            sb.type = "button";
            sb.setAttribute("aria-pressed", String(reschedDraft.time === sl));
            sb.addEventListener("click", function () {
              reschedDraft.time = sl;
              renderCabinet();
            });
            sRow.appendChild(sb);
          });
          var saveBtn = mk("button", "btn btn-primary", "Зберегти новий час");
          saveBtn.type = "button";
          saveBtn.addEventListener("click", function () {
            v.dayOffset = reschedDraft.dayOffset;
            v.time = reschedDraft.time;
            activeReschedId = "";
            saveVisits();
            showMvFeedback("Візит перенесено на " + dayLabelByOffset(v.dayOffset) + " " + v.time + ".", false);
            track("visit_reschedule", dayLabelByOffset(v.dayOffset) + "_" + v.time);
          });
          rBox.appendChild(dRow);
          rBox.appendChild(sRow);
          rBox.appendChild(saveBtn);
          card.appendChild(rBox);
        }

        wrap.appendChild(card);
      });
    }

    function renderHistoryPane(wrap) {
      if (!wrap) return;
      clearEl(wrap);
      var userHist = getHistoryVisits();
      userHist.forEach(function (v) {
        var post = postById(v.postId || v.boxId);
        var card = mk("article", "mv-card");
        var top = mk("div", "mv-card-top");
        var info = mk("div");
        info.appendChild(mk("div", "mv-card-title", v.serviceLabel));
        info.appendChild(mk("div", "mv-card-meta num", post.short + " · " + dayLabelByOffset(v.dayOffset) + " " + v.time + (v.priceText ? " · " + v.priceText : "")));
        top.appendChild(info);
        top.appendChild(mk("span", "mv-tag is-cancelled", v.status === "cancelled" ? "Скасовано" : "Завершено"));
        card.appendChild(top);
        var acts = mk("div", "mv-acts");
        var rep = mk("button", "mv-act-btn is-primary", "Повторити у 2 тапи");
        rep.type = "button";
        rep.addEventListener("click", function () {
          closeCabinet(true);
          openQuickBook({
            step: 2,
            serviceId: v.serviceId !== "calc" ? v.serviceId : services[0].id,
            postId: v.postId || v.boxId,
            model: v.model,
            plate: v.plate,
            trigger: hdrGarageBtn
          });
          track("visit_repeat_2tap", v.serviceId);
        });
        acts.appendChild(rep);
        card.appendChild(acts);
        wrap.appendChild(card);
      });

      demoHistory.forEach(function (item) {
        var card = mk("article", "mv-card");
        var top = mk("div", "mv-card-top");
        var info = mk("div");
        info.appendChild(mk("div", "mv-card-title", item.serviceLabel));
        var postLabel = item.postShort || item.boxShort || postById(item.postId || item.boxId).short;
        info.appendChild(mk("div", "mv-card-meta num", [postLabel, item.priceText, item.dateNote].filter(Boolean).join(" · ")));
        top.appendChild(info);
        top.appendChild(mk("span", "mv-tag", "приклад історії"));
        card.appendChild(top);
        var acts = mk("div", "mv-acts");
        var rep = mk("button", "mv-act-btn is-primary", "Повторити у 2 тапи");
        rep.type = "button";
        rep.addEventListener("click", function () {
          closeCabinet(true);
          openQuickBook({
            step: 2,
            serviceId: item.serviceId,
            postId: item.postId || item.boxId,
            trigger: hdrGarageBtn
          });
          track("visit_repeat_2tap", item.serviceId);
        });
        acts.appendChild(rep);
        card.appendChild(acts);
        wrap.appendChild(card);
      });
    }

    function renderGaragePane(wrap) {
      if (!wrap) return;
      clearEl(wrap);
      var pass = getPassport();

      var pCard = mk("article", "mv-card");
      var pTop = mk("div", "mv-card-top");
      var pInfo = mk("div");
      pInfo.appendChild(mk("span", "os-label", cfg.passportCardLabel || "Паспорт і гарантія"));
      pInfo.appendChild(mk("div", "mv-card-title", pass.title));
      if (pass.meta) pInfo.appendChild(mk("div", "mv-card-meta num", pass.meta));
      pTop.appendChild(pInfo);
      pCard.appendChild(pTop);
      var pBtn = mk("button", "mv-act-btn is-primary", "Перейти до QR-паспорта");
      pBtn.type = "button";
      pBtn.addEventListener("click", function () {
        closeCabinet(true);
        var target = $(pass.sectionId);
        if (target && target.scrollIntoView) target.scrollIntoView({ behavior: "smooth" });
      });
      pCard.appendChild(pBtn);
      wrap.appendChild(pCard);

      var rCard = mk("article", "mv-card");
      rCard.appendChild(mk("span", "os-label", cfg.referralLabel || "Приведи друга · бонус обом"));
      var refRow = mk("div", "mv-ref-row");
      refRow.appendChild(mk("span", "mv-ref-code num", pass.refCode));
      var copyBtn = mk("button", "mv-act-btn", "Копіювати");
      copyBtn.type = "button";
      copyBtn.addEventListener("click", function () {
        copyText(pass.refCode, $("mvFeedback"), "Реферальний код " + pass.refCode + " скопійовано.");
        track("ref_code_copy", pass.refCode);
      });
      refRow.appendChild(copyBtn);
      rCard.appendChild(refRow);
      wrap.appendChild(rCard);

      var cCard = mk("article", "mv-card");
      var cHead = mk("div", "mv-card-top");
      cHead.appendChild(mk("span", "os-label", "Збережені сертифікати (" + certs.length + ")"));
      if (certDialog) {
        var addCertBtn = mk("button", "mv-act-btn is-primary", "Подарувати сет");
        addCertBtn.type = "button";
        addCertBtn.addEventListener("click", function () {
          closeCabinet(true);
          openCertModal(hdrGarageBtn);
        });
        cHead.appendChild(addCertBtn);
      }
      cCard.appendChild(cHead);
      if (!certs.length) {
        cCard.appendChild(mk("p", "mv-card-meta", "Ще немає збережених сертифікатів. Оформіть подарунковий сет або вільний номінал."));
      } else {
        certs.forEach(function (c) {
          var row = mk("div", "mv-ref-row");
          var left = mk("div");
          left.appendChild(mk("div", "mv-card-title", c.boxLabel || "Сертифікат"));
          left.appendChild(mk("div", "mv-card-meta num", (c.recipient || "Гість") + " · " + fmtNum(c.amount) + " " + currency));
          row.appendChild(left);
          row.appendChild(mk("span", "mv-tag is-demo num", c.code));
          cCard.appendChild(row);
        });
      }
      wrap.appendChild(cCard);

      var pushCard = mk("article", "mv-card");
      var pushTop = mk("div", "mv-push-row");
      var pushTxt = mk("div");
      pushTxt.appendChild(mk("div", "mv-card-title", cfg.pushTitle || "Нагадування про візит і догляд"));
      var hasNotif = typeof global.Notification !== "undefined";
      var perm = hasNotif ? global.Notification.permission : "unsupported";
      var prefOn = readStr(STORAGE_PUSH_PREF, "0") === "1";
      var statusLabel = "Web Push: підключається на точці";
      if (!hasNotif) statusLabel = "Браузер без Notification API · підключається на точці";
      else if (perm === "denied") statusLabel = "Сповіщення вимкнені у браузері · підключається на точці";
      else if (prefOn && perm === "granted") statusLabel = "Дозволено локально · підключається на точці";
      else if (prefOn) statusLabel = "Нагадування обрано (демо) · підключається на точці";
      pushTxt.appendChild(mk("div", "mv-card-meta", statusLabel));
      pushTop.appendChild(pushTxt);

      var pushBtn = mk("button", "chip-btn", prefOn ? "Увімкнено" : "Увімкнути");
      pushBtn.type = "button";
      pushBtn.setAttribute("aria-pressed", String(prefOn));
      pushBtn.addEventListener("click", function () {
        var next = !prefOn;
        writeStr(STORAGE_PUSH_PREF, next ? "1" : "0");
        if (next && hasNotif && global.Notification.permission === "default" && typeof global.Notification.requestPermission === "function") {
          global.Notification.requestPermission().then(function () { renderGaragePane(wrap); }).catch(function () { renderGaragePane(wrap); });
        } else {
          renderGaragePane(wrap);
        }
        track("push_pref_toggle", String(next));
      });
      pushTop.appendChild(pushBtn);
      pushCard.appendChild(pushTop);
      wrap.appendChild(pushCard);

      var pwaCard = mk("button", "mv-card mv-act-btn", "Додати " + brandName + " на екран");
      pwaCard.type = "button";
      pwaCard.id = "pwaGarageBtn";
      pwaCard.style.width = "100%";
      pwaCard.addEventListener("click", function () {
        closeCabinet(true);
        triggerPwaInstall(hdrGarageBtn);
      });
      wrap.appendChild(pwaCard);
    }

    function renderCabinet() {
      var active = getActiveVisits();
      var histCount = getHistoryVisits().length + demoHistory.length;
      if ($("mvActiveCnt")) {
        $("mvActiveCnt").textContent = String(active.length);
        $("mvActiveCnt").hidden = active.length === 0;
      }
      if ($("mvHistCnt")) {
        $("mvHistCnt").textContent = String(histCount);
        $("mvHistCnt").hidden = histCount === 0;
      }
      if ($("mvCertCnt")) {
        $("mvCertCnt").textContent = String(certs.length);
        $("mvCertCnt").hidden = certs.length === 0;
      }
      renderActivePane($("mvPaneActive"));
      renderHistoryPane($("mvPaneHistory"));
      renderGaragePane($("mvPaneGarage"));
    }

    function openCabinet(tab, trigger) {
      if (!mvPanel) return;
      closeQuickBook(true);
      closeCertModal(true);
      mvState.trigger = trigger || document.activeElement;
      renderCabinet();
      setMvTab(tab || "active");
      if (mvBackdrop) mvBackdrop.classList.add("is-open");
      mvPanel.classList.add("is-open");
      mvPanel.setAttribute("aria-hidden", "false");
      syncOverlayChrome();
      syncSpringSegs(true);
      if (mvHeading) mvHeading.focus({ preventScroll: true });
      track("my_garage_open", tab || "active");
    }

    function closeCabinet(skipFocus) {
      if (!mvPanel || !mvPanel.classList.contains("is-open")) return;
      if (mvBackdrop) mvBackdrop.classList.remove("is-open");
      mvPanel.classList.remove("is-open");
      mvPanel.setAttribute("aria-hidden", "true");
      syncOverlayChrome();
      if (!skipFocus && mvState.trigger && typeof mvState.trigger.focus === "function") {
        mvState.trigger.focus({ preventScroll: true });
      }
    }

    on(hdrGarageBtn, "click", function () { openCabinet("active", hdrGarageBtn); });
    on(hvbShiftBtn, "click", function () {
      var active = getActiveVisits();
      if (active[0]) shiftVisitBy10(active[0].id, true);
    });
    on(hvbGarageBtn, "click", function () { openCabinet("active", hvbGarageBtn); });
    on(mvDockOpen, "click", function () { openCabinet("active", mvDockOpen); });
    on(mvDockClose, "click", function () {
      dockCollapsed = true;
      writeStr(STORAGE_DOCK_COLLAPSED, "1");
      syncDock();
      if (document.activeElement === mvDockClose && hdrGarageBtn && hdrGarageBtn.focus) {
        hdrGarageBtn.focus({ preventScroll: true });
      }
    });
    on(mvClose, "click", function () { closeCabinet(false); });
    on(mvBackdrop, "click", function () { closeCabinet(false); });
    document.querySelectorAll("#mvTabs .seg-btn").forEach(function (b) {
      on(b, "click", function () { setMvTab(b.getAttribute("data-mv-tab")); });
    });
    on($("mvRecoverBtn"), "click", function () {
      var phone = ($("mvRecoverPhone") && $("mvRecoverPhone").value.trim()) || "";
      var msg = $("mvRecoverMsg");
      if (!msg) return;
      if (phone.length < 7) {
        msg.textContent = "Введіть коректний номер телефону.";
        msg.classList.add("is-warn");
        msg.hidden = false;
        return;
      }
      msg.classList.remove("is-warn");
      msg.textContent = "Демо-режим: запит зафіксовано локально. На робочій точці посилання прийде власнику номера у Telegram.";
      msg.hidden = false;
      track("mv_recover_demo", "phone");
    });

    /* ================= 3. GIFT SETS & CERTIFICATES (#certDialog) ================= */
    function renderCertSetsIfNeeded() {
      var grid = $("certSetsGrid");
      if (!grid || !cfg.giftSets) return;
      clearEl(grid);
      giftData.list.forEach(function (s) {
        var b = mk("button", "cert-set-btn");
        b.type = "button";
        b.setAttribute("data-cert-set", s.id);
        b.setAttribute("aria-pressed", String(s.id === certState.setId));
        b.appendChild(mk("strong", "", s.label));
        var subText = s.sub || (s.id === "free"
          ? giftDenoms.map(fmtNum).join(" / ") + " " + currency
          : (fmtNum(s.price) + " " + currency + (s.desc ? " · " + s.desc : "")));
        b.appendChild(mk("span", "num", subText));
        b.addEventListener("click", function () {
          certState.setId = s.id;
          if (s.price > 0) certState.amount = s.price;
          syncCertPreview();
          playSound("click");
        });
        grid.appendChild(b);
      });

      var denomsSeg = $("certDenomsSeg");
      if (denomsSeg && Array.isArray(cfg.giftDenoms) && cfg.giftDenoms.length) {
        clearEl(denomsSeg);
        giftDenoms.forEach(function (amt) {
          var db = mk("button", "seg-btn num", fmtNum(amt) + " " + currency);
          db.type = "button";
          db.setAttribute("data-cert-amt", String(amt));
          db.setAttribute("aria-pressed", String(Number(amt) === certState.amount));
          db.addEventListener("click", function () {
            certState.amount = Number(amt) || giftDenoms[0];
            syncCertPreview();
            playSound("click");
          });
          denomsSeg.appendChild(db);
        });
      }
    }

    function syncCertPreview() {
      var pass = getPassport();
      var setObj = giftData.map[certState.setId] || giftData.list[0];
      var rec = ($("certNameIn") && $("certNameIn").value.trim()) || "Для вашого гостя";
      if ($("certPrevBrand")) $("certPrevBrand").textContent = pass.studioName;
      if ($("certPrevSet")) $("certPrevSet").textContent = setObj.label;
      if ($("certPrevAmt")) $("certPrevAmt").textContent = fmtNum(certState.amount);
      if ($("certPrevDesc")) $("certPrevDesc").textContent = setObj.desc || "";
      if ($("certPrevName")) $("certPrevName").textContent = rec;
      if ($("certPrevCode")) $("certPrevCode").textContent = certState.code;

      document.querySelectorAll("[data-cert-set]").forEach(function (b) {
        b.setAttribute("aria-pressed", String(b.getAttribute("data-cert-set") === certState.setId));
      });
      var denomsSeg = $("certDenomsSeg");
      if (denomsSeg) {
        denomsSeg.hidden = certState.setId !== "free";
        denomsSeg.querySelectorAll("[data-cert-amt]").forEach(function (b) {
          b.setAttribute("aria-pressed", String(Number(b.getAttribute("data-cert-amt")) === certState.amount));
        });
        if (!denomsSeg.hidden) syncSpringSegs(true);
      }
    }

    function persistCurrentCert() {
      var setObj = giftData.map[certState.setId] || giftData.list[0];
      var rec = ($("certNameIn") && $("certNameIn").value.trim()) || "Для вашого гостя";
      var existing = null;
      for (var i = 0; i < certs.length; i++) {
        if (certs[i].code === certState.code) {
          existing = certs[i];
          break;
        }
      }
      if (existing) {
        existing.boxLabel = setObj.label;
        existing.amount = certState.amount;
        existing.recipient = rec;
      } else {
        certs.unshift({
          id: "cert-" + certState.code,
          code: certState.code,
          boxId: setObj.id,
          boxLabel: setObj.label,
          amount: certState.amount,
          recipient: rec,
          createdAt: new Date().toISOString(),
          demo: true
        });
      }
      saveCerts();
    }

    function openCertModal(trigger) {
      if (!certDialog) return;
      closeQuickBook(true);
      closeCabinet(true);
      var pass = getPassport();
      certState.trigger = trigger || document.activeElement;
      certState.code = genShortCode(refCodePrefix);
      if ($("certNameIn") && !$("certNameIn").value.trim() && pass.model) {
        $("certNameIn").value = pass.model;
      }
      if ($("certMsg")) {
        $("certMsg").hidden = true;
        $("certMsg").textContent = "";
      }
      syncCertPreview();
      if (certBackdrop) certBackdrop.classList.add("is-open");
      certDialog.classList.add("is-open");
      certDialog.setAttribute("aria-hidden", "false");
      syncOverlayChrome();
      void certDialog.offsetWidth;
      if (certHeading) certHeading.focus({ preventScroll: true });
      track("cert_dialog_open", certState.setId);
    }

    function closeCertModal(skipFocus) {
      if (!certDialog || !certDialog.classList.contains("is-open")) return;
      if (certBackdrop) certBackdrop.classList.remove("is-open");
      certDialog.classList.remove("is-open");
      certDialog.setAttribute("aria-hidden", "true");
      syncOverlayChrome();
      if (!skipFocus && certState.trigger && typeof certState.trigger.focus === "function") {
        certState.trigger.focus({ preventScroll: true });
      }
    }

    renderCertSetsIfNeeded();
    if (!cfg.giftSets) {
      document.querySelectorAll("[data-cert-set]").forEach(function (b) {
        on(b, "click", function () {
          var id = b.getAttribute("data-cert-set");
          var s = giftData.map[id];
          if (!s) return;
          certState.setId = id;
          if (s.price > 0) certState.amount = s.price;
          syncCertPreview();
          playSound("click");
        });
      });
      document.querySelectorAll("[data-cert-amt]").forEach(function (b) {
        on(b, "click", function () {
          certState.amount = Number(b.getAttribute("data-cert-amt")) || giftDenoms[0];
          syncCertPreview();
          playSound("click");
        });
      });
    }
    on($("certNameIn"), "input", syncCertPreview);

    on($("certSaveBtn"), "click", function () {
      persistCurrentCert();
      var msg = $("certMsg");
      if (msg) {
        msg.textContent = "Збережено у «" + cabinetTitle + "» · код " + certState.code + ".";
        msg.hidden = false;
      }
      playSound("click");
      track("cert_save_garage", certState.setId);
    });

    on($("certShareBtn"), "click", function () {
      persistCurrentCert();
      var setObj = giftData.map[certState.setId] || giftData.list[0];
      var pass = getPassport();
      var txt = pass.studioName + ": подарунковий сертифікат «" + setObj.label + "» (" + fmtNum(certState.amount) + " " + currency + "), код " + certState.code + ". " + pass.passportUrl;
      var msg = $("certMsg");
      if (global.navigator && global.navigator.share) {
        global.navigator.share({ title: pass.studioName + " · Сертифікат", text: txt, url: pass.passportUrl })
          .then(function () {
            if (msg) { msg.textContent = "Посилання передано у меню поділитися."; msg.hidden = false; }
          })
          .catch(function () {
            copyText(txt, msg, "Текст сертифіката скопійовано.");
          });
      } else {
        copyText(txt, msg, "Текст сертифіката скопійовано у буфер обміну.");
      }
      track("cert_share", certState.setId);
    });

    on($("certPngBtn"), "click", function () {
      persistCurrentCert();
      var msg = $("certMsg");
      if (msg) {
        msg.textContent = "Готуємо листівку 9:16 PNG...";
        msg.hidden = false;
      }
      var setObj = giftData.map[certState.setId] || giftData.list[0];
      var pass = getPassport();
      var rec = ($("certNameIn") && $("certNameIn").value.trim()) || "Для вашого гостя";
      if (typeof cfg.onExportCertPng === "function") {
        Promise.resolve(cfg.onExportCertPng({
          set: setObj,
          amount: certState.amount,
          recipient: rec,
          code: certState.code,
          passport: pass
        })).then(function (res) {
          if (!msg) return;
          if (typeof res === "string" && res.indexOf("data:image/") === 0) {
            triggerDownload(res, prefix + "-sertyfikat-" + certState.code.toLowerCase() + "-9x16.png");
            msg.textContent = "Листівка 9:16 PNG готова (" + Math.round(res.length * 0.75 / 1024) + " KB).";
          } else if (res && res.message) {
            msg.textContent = res.message;
          } else {
            msg.textContent = "Листівка 9:16 PNG готова.";
          }
          msg.hidden = false;
        }).catch(function () {
          if (msg) { msg.textContent = "Не вдалося сформувати листівку."; msg.hidden = false; }
        });
      } else if (msg) {
        msg.textContent = "Експорт 9:16 PNG не налаштовано.";
        msg.hidden = false;
      }
      track("export_cert_9x16", certState.setId);
    });

    on($("openCertFootBtn"), "click", function () { openCertModal(this); });
    on(certClose, "click", function () { closeCertModal(false); });
    on(certBackdrop, "click", function () { closeCertModal(false); });

    /* ================= 4. PWA INSTALL BANNER & PLATFORM GUIDE ================= */
    function detectPlatform() {
      var ua = (global.navigator && global.navigator.userAgent) || "";
      if (/iPhone|iPad|iPod/i.test(ua)) return "ios";
      if (/Android/i.test(ua)) return "android";
      return "desktop";
    }

    function isStandalonePwa() {
      return Boolean(
        (global.matchMedia && global.matchMedia("(display-mode: standalone)").matches) ||
        (global.navigator && global.navigator.standalone === true)
      );
    }

    function isPwaDismissed() {
      var ts = parseInt(readStr(STORAGE_PWA_DISMISS, "0"), 10);
      return ts > 0 && (Date.now() - ts) < PWA_COOLDOWN_MS;
    }

    function renderPwaGuide() {
      var plat = detectPlatform();
      var steps = $("pwaGuideSteps");
      var intro = $("pwaGuideIntro");
      clearEl(steps);
      var lines;
      if (plat === "ios") {
        if (intro) intro.textContent = "iOS Safari · додайте " + brandName + " як додаток за 2 тапи:";
        lines = ["Натисніть «Поділитися» у нижній панелі Safari", "Оберіть «На екран Додому» та підтвердіть «Додати»"];
      } else if (plat === "android") {
        if (intro) intro.textContent = "Android Chrome · миттєвий доступ з робочого столу:";
        lines = ["Відкрийте меню браузера (три крапки)", "Натисніть «Додати на головний екран» або «Встановити додаток»"];
      } else {
        if (intro) intro.textContent = "Комп'ютер · додайте " + brandName + " окремим вікном:";
        lines = ["Натисніть значок встановлення у правому боці адресного рядка", "Або відкрийте сайт зі смартфона і додайте на екран Додому"];
      }
      if (steps) lines.forEach(function (t) { steps.appendChild(mk("li", "", t)); });
      if (pwaGuideBackdrop) pwaGuideBackdrop.setAttribute("data-platform", plat);
    }

    function hidePwaBanner() {
      if (pwaTimer) { clearTimeout(pwaTimer); pwaTimer = 0; }
      if (!pwaBanner) return;
      pwaBanner.classList.remove("is-open");
      setTimeout(function () {
        if (pwaBanner && !pwaBanner.classList.contains("is-open")) pwaBanner.hidden = true;
      }, 260);
    }

    function showPwaBanner() {
      if (destroyed || !pwaBanner || isStandalonePwa() || isPwaDismissed()) return;
      pwaBanner.hidden = false;
      syncPwaVisibility();
      global.requestAnimationFrame(function () {
        if (!pwaBanner) return;
        pwaBanner.classList.add("is-open");
        syncPwaVisibility();
      });
    }

    function schedulePwaBanner(delayMs) {
      if (destroyed || !pwaBanner || isStandalonePwa() || isPwaDismissed()) return;
      if (pwaTimer) clearTimeout(pwaTimer);
      pwaTimer = setTimeout(showPwaBanner, delayMs);
    }

    function openPwaGuide(trigger) {
      if (!pwaGuideBackdrop) return;
      pwaLastTrigger = trigger || document.activeElement;
      renderPwaGuide();
      pwaGuideBackdrop.hidden = false;
      syncOverlayChrome();
      if (pwaGuideTitle) pwaGuideTitle.focus({ preventScroll: true });
      track("pwa_guide_open", detectPlatform());
    }

    function closePwaGuide() {
      if (!pwaGuideBackdrop || pwaGuideBackdrop.hidden) return;
      pwaGuideBackdrop.hidden = true;
      syncOverlayChrome();
      if (pwaLastTrigger && typeof pwaLastTrigger.focus === "function") pwaLastTrigger.focus({ preventScroll: true });
    }

    function triggerPwaInstall(trigger) {
      if (deferredInstallPrompt && typeof deferredInstallPrompt.prompt === "function") {
        var p = deferredInstallPrompt;
        deferredInstallPrompt = null;
        p.prompt();
        if (p.userChoice && typeof p.userChoice.then === "function") {
          p.userChoice.then(function (res) {
            if (res && res.outcome === "accepted") hidePwaBanner();
          }).catch(function () {});
        }
      } else {
        openPwaGuide(trigger);
      }
    }

    on(global, "beforeinstallprompt", function (e) {
      e.preventDefault();
      deferredInstallPrompt = e;
      schedulePwaBanner(1200);
    });
    on(global, "appinstalled", function () {
      deferredInstallPrompt = null;
      hidePwaBanner();
      var hBtn = $("hdrInstallBtn");
      if (hBtn) hBtn.hidden = true;
    });

    var scrollBannerArmed = true;
    on(global, "scroll", function () {
      if (scrollBannerArmed && !isPwaDismissed() && !isStandalonePwa()) {
        var docH = document.documentElement ? document.documentElement.scrollHeight : 1000;
        var maxScroll = Math.max(1, docH - (global.innerHeight || 800));
        var ratio = (global.scrollY || 0) / maxScroll;
        if (ratio > 0.55 && ratio < 0.88) {
          scrollBannerArmed = false;
          schedulePwaBanner(1200);
        }
      }
      syncPwaVisibility();
      syncDock();
    }, { passive: true });

    var hdrInstallBtn = $("hdrInstallBtn");
    if (hdrInstallBtn) {
      if (isStandalonePwa()) hdrInstallBtn.hidden = true;
      on(hdrInstallBtn, "click", function () { triggerPwaInstall(this); });
    }
    on($("pwaFootBtn"), "click", function () { triggerPwaInstall(this); });
    on($("pwaInstallBtn"), "click", function () { triggerPwaInstall(this); });
    on($("pwaDismissBtn"), "click", function () {
      writeStr(STORAGE_PWA_DISMISS, String(Date.now()));
      hidePwaBanner();
    });
    on($("pwaGuideClose"), "click", closePwaGuide);
    on($("pwaGuideOk"), "click", closePwaGuide);
    on(pwaGuideBackdrop, "click", function (e) {
      if (e.target === pwaGuideBackdrop) closePwaGuide();
    });

    var prevVisits = parseInt(readStr(STORAGE_VISIT_COUNT, "0"), 10);
    var visitCount = (isNaN(prevVisits) ? 0 : prevVisits) + 1;
    writeStr(STORAGE_VISIT_COUNT, String(visitCount));
    if (!isStandalonePwa() && !isPwaDismissed() && visitCount >= 2) {
      schedulePwaBanner(1800);
    }

    /* ================= KEYBOARD ESCAPE & INIT ================= */
    on(document, "keydown", function (e) {
      if (e.key !== "Escape") return;
      if (pwaGuideBackdrop && !pwaGuideBackdrop.hidden) closePwaGuide();
      else if (certDialog && certDialog.classList.contains("is-open")) closeCertModal(false);
      else if (mvPanel && mvPanel.classList.contains("is-open")) closeCabinet(false);
      else if (qbPanel && qbPanel.classList.contains("is-open")) closeQuickBook(false);
    });

    renderHeaderAndHeroVisit();
    renderCabinet();
    syncCertPreview();

    return {
      openQuickBook: openQuickBook,
      closeQuickBook: closeQuickBook,
      openMyGarage: openCabinet,
      closeMyGarage: closeCabinet,
      openCabinet: openCabinet,
      closeCabinet: closeCabinet,
      openCertModal: openCertModal,
      closeCertModal: closeCertModal,
      openPwaGuide: openPwaGuide,
      closePwaGuide: closePwaGuide,
      syncOverlayChrome: syncOverlayChrome,
      buildIcs: function (visitOrOpts) {
        if (visitOrOpts && (visitOrOpts.serviceLabel || typeof visitOrOpts.dayOffset === "number" || visitOrOpts.time)) {
          return buildVisitIcs(visitOrOpts);
        }
        return buildIcs(visitOrOpts);
      },
      recordExternalBooking: function (data) {
        if (!data) return;
        var slotStr = String(data.slotLabel || "");
        var tm = slotStr.match(/(\d{1,2}:\d{2})/);
        var postId = data.postId || data.boxId || posts[0].id;
        if (!data.postId && !data.boxId) {
          for (var pi = 0; pi < posts.length; pi++) {
            if (slotStr.indexOf(posts[pi].short) >= 0) {
              postId = posts[pi].id;
              break;
            }
          }
        }
        var post = postById(postId);
        var pass = getPassport();
        var entry = {
          id: prefix + "-ext-" + Date.now().toString(36),
          status: "active",
          serviceId: data.serviceId || "calc",
          serviceLabel: String(data.carLabel || data.serviceLabel || services[0].label),
          addons: [],
          priceText: String(data.priceText || ""),
          postId: post.id,
          boxId: post.id,
          boxShort: post.short,
          dayOffset: Number(data.dayOffset) || 0,
          time: tm ? tm[1] : slots[0],
          model: data.model || pass.model,
          plate: data.plate || pass.plate,
          contact: String(data.contact || ""),
          opts: { morning830: true, fast12: true, carrier: false },
          demo: true,
          createdAt: new Date().toISOString()
        };
        visits.unshift(entry);
        dockCollapsed = false;
        removeStr(STORAGE_DOCK_COLLAPSED);
        saveVisits();
        lastIcsText = buildVisitIcs(entry);
        schedulePwaBanner(1400);
        return entry;
      },
      getPwaState: function () {
        return {
          visitCount: visitCount,
          standalone: isStandalonePwa(),
          dismissed: isPwaDismissed(),
          hidden: pwaBanner ? pwaBanner.hidden : true,
          isOpen: pwaBanner ? pwaBanner.classList.contains("is-open") : false,
          isSuppressed: pwaBanner ? pwaBanner.classList.contains("is-suppressed") : false
        };
      },
      getLastIcs: function () { return lastIcsText; },
      getCounts: function () {
        return { active: getActiveVisits().length, history: getHistoryVisits().length, certs: certs.length };
      },
      destroy: function () {
        destroyed = true;
        if (pwaTimer) { clearTimeout(pwaTimer); pwaTimer = 0; }
        for (var i = 0; i < cleanups.length; i++) cleanups[i]();
        cleanups = [];
        if (internalSpringMgr && typeof internalSpringMgr.destroy === "function") {
          internalSpringMgr.destroy();
        }
      }
    };
  }

  global.AvenueOS = {
    mount: mount,
    buildIcs: buildIcs,
    fmtNum: fmtNum,
    makeRefCode: makeRefCode
  };
})(window);
