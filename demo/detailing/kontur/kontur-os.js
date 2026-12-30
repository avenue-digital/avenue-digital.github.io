/* КОНТУР · Універсальне ядро Avenue OS (Слой 1 під автодетейлінг)
   5 модулів: #qbPanel, #heroVisitBar + #hdrGarageBtn + #mvDock, #mvPanel («Мій гараж»), PWA-встановлення, #certDialog.
   Тільки безпечний DOM API, 0 CDN, 0 blur, 0 тире U+2013/U+2014, чиста українська лексика детейлінгу. */
(function () {
  "use strict";

  var Core = window.DetailingCore;
  var App = window.__KONTUR__;
  if (!Core || !App) return;

  function $(id) { return document.getElementById(id); }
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

  var STORAGE_VISITS = "kontur_visits_v1";
  var STORAGE_CERTS = "kontur_certs_v1";
  var STORAGE_PWA_DISMISS = "kontur_pwa_dismissed_v1";
  var STORAGE_DOCK_COLLAPSED = "kontur_dock_collapsed_v1";
  var STORAGE_PUSH_PREF = "kontur_push_pref_v1";
  var STORAGE_VISIT_COUNT = "kontur_visit_count";
  var PWA_COOLDOWN_MS = 7 * 24 * 60 * 60 * 1000;
  var CODE_ALPHABET = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";

  var QB_SERVICES = [
    { id: "inspect", label: "Огляд під світлом", sub: "Замір ЛФП і план захисту", priceText: "0 грн", basePrice: 0 },
    { id: "wash2", label: "Двофазна мийка", sub: "Без щіток + тепла сушка", priceText: "950 грн", basePrice: 950 },
    { id: "ppf_front", label: "PPF Передня частина", sub: "Бампер, капот, крила, фари", priceText: "41 500 грн", basePrice: 41500 },
    { id: "ceramic", label: "Кераміка SiO2", sub: "Гідрофоб 110° і глибокий блиск", priceText: "16 500 грн", basePrice: 16500 }
  ];

  var QB_ADDONS = [
    { id: "antirain", label: "Антидощ +1 600", price: 1600 },
    { id: "piano", label: "Консоль Piano Black +2 400", price: 2400 },
    { id: "highway", label: "Після траси +450", price: 450 }
  ];

  var QB_BOXES = [
    { id: "box1", label: "Бокс 1 · PPF та оптика", short: "Бокс 1" },
    { id: "box2", label: "Бокс 2 · Кераміка та полірування", short: "Бокс 2" },
    { id: "post3", label: "Пост 3 · Двофазна мийка", short: "Пост 3" }
  ];

  var QB_DAYS = [
    { offset: 0, label: "Сьогодні" },
    { offset: 1, label: "Завтра" },
    { offset: 3, label: "Четвер" }
  ];

  var QB_SLOTS = ["09:30", "12:00", "15:30", "18:00"];

  var DEFAULT_HISTORY = [
    {
      id: "demo-hist-wash",
      serviceId: "wash2",
      serviceLabel: "Двофазна мийка + пар",
      boxId: "post3",
      boxShort: "Пост 3",
      priceText: "950 грн",
      dateNote: "12 днів тому",
      isSample: true
    },
    {
      id: "demo-hist-edge",
      serviceId: "inspect",
      serviceLabel: "Контроль країв PPF (14 дн.)",
      boxId: "box1",
      boxShort: "Бокс 1",
      priceText: "0 грн",
      dateNote: "Минулого місяця",
      isSample: true
    }
  ];

  var GIFT_SETS = {
    family_duo: {
      id: "family_duo",
      label: "Сет для двох авто сім'ї (−12%)",
      price: 18500,
      desc: "Кераміка + захист салону Nappa і антидощ"
    },
    new_car: {
      id: "new_car",
      label: "Нове авто з салону",
      price: 41500,
      desc: "PPF передня частина прозорою бронеплівкою"
    },
    wash_4: {
      id: "wash_4",
      label: "4 двофазні мийки",
      price: 2100,
      desc: "Клубний абонемент без щіток і розводів"
    },
    free: {
      id: "free",
      label: "Вільний номінал",
      price: 15000,
      desc: "Діє на PPF, кераміку або двофазну мийку"
    }
  };

  function readJson(key, fallback) {
    try {
      var raw = localStorage.getItem(key);
      if (!raw) return fallback;
      var parsed = JSON.parse(raw);
      return parsed == null ? fallback : parsed;
    } catch (e) {
      return fallback;
    }
  }
  function writeJson(key, val) {
    try {
      localStorage.setItem(key, JSON.stringify(val));
      return true;
    } catch (e) {
      return false;
    }
  }
  function genCertCode() {
    var out = "KN-";
    for (var i = 0; i < 4; i++) {
      var idx = Math.floor(Math.random() * CODE_ALPHABET.length);
      out += CODE_ALPHABET.charAt(idx);
    }
    return out;
  }
  function dayLabelByOffset(offset) {
    for (var i = 0; i < QB_DAYS.length; i++) {
      if (QB_DAYS[i].offset === Number(offset)) return QB_DAYS[i].label;
    }
    return "Сьогодні";
  }
  function boxById(id) {
    for (var i = 0; i < QB_BOXES.length; i++) {
      if (QB_BOXES[i].id === id) return QB_BOXES[i];
    }
    return QB_BOXES[0];
  }
  function svcById(id) {
    for (var i = 0; i < QB_SERVICES.length; i++) {
      if (QB_SERVICES[i].id === id) return QB_SERVICES[i];
    }
    return QB_SERVICES[0];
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
  function buildVisitIcs(v) {
    var ctx = App.getBookingContext();
    var box = boxById(v.boxId);
    return Core.buildBookingIcs({
      title: v.serviceLabel + " · " + ctx.studioName,
      startDate: buildStartDate(v.dayOffset, v.time),
      durationMin: 45,
      location: ctx.studioName + (ctx.studioCity ? " (" + ctx.studioCity + ")" : "") + " · " + box.label,
      description: "Авто: " + (v.model || ctx.model) + (v.plate ? " (" + v.plate + ")" : "") + "\nБокс: " + box.label + "\nНе мийте авто за 12 год до огляду."
    });
  }

  var visits = readJson(STORAGE_VISITS, []);
  if (!Array.isArray(visits)) visits = [];
  var certs = readJson(STORAGE_CERTS, []);
  if (!Array.isArray(certs)) certs = [];
  var lastIcsText = "";
  var activeReschedId = "";
  var reschedDraft = { dayOffset: 0, time: "15:30" };
  var dockCollapsed = false;
  try { dockCollapsed = localStorage.getItem(STORAGE_DOCK_COLLAPSED) === "1"; } catch (e) {}

  var qbState = {
    step: 1,
    useCalc: false,
    serviceId: "inspect",
    addons: {},
    boxId: "box1",
    dayOffset: 0,
    time: "15:30",
    opts: { morning830: true, fast12: true, carrier: false },
    lastCreated: null,
    trigger: null
  };
  var mvState = { tab: "active", trigger: null };
  var certState = { setId: "family_duo", amount: 18500, code: genCertCode(), trigger: null };
  var deferredInstallPrompt = null;
  var pwaLastTrigger = null;
  var pwaTimer = 0;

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

  function getActiveVisits() {
    return visits.filter(function (v) { return v && v.status === "active"; });
  }
  function getHistoryVisits() {
    return visits.filter(function (v) { return v && v.status !== "active"; });
  }
  function anyOverlayOpen() {
    var b2b = $("b2bDialog");
    return (qbPanel && qbPanel.classList.contains("is-open")) ||
      (mvPanel && mvPanel.classList.contains("is-open")) ||
      (certDialog && certDialog.classList.contains("is-open")) ||
      (b2b && b2b.open) ||
      (pwaGuideBackdrop && !pwaGuideBackdrop.hidden);
  }
  function syncOverlayChrome() {
    var open = anyOverlayOpen();
    document.body.style.overflow = open ? "hidden" : "";
    document.body.classList.toggle("has-drawer-open", open);
    App.setMobNavHidden(open);
    syncPwaVisibility();
    syncDock();
  }
  function downloadIcs(v, filename) {
    lastIcsText = buildVisitIcs(v);
    var blob = new Blob([lastIcsText], { type: "text/calendar;charset=utf-8" });
    var url = URL.createObjectURL(blob);
    App.triggerDownload(url, filename || "kontur-vizyt.ics");
    setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
    App.track("visit_ics_download", v.boxId || "box1");
  }

  /* ================= PERSISTENCE & SHARED STATUS SYNC ================= */
  function saveVisits() {
    writeJson(STORAGE_VISITS, visits);
    renderHeaderAndHeroVisit();
    renderMyGarage();
  }
  function saveCerts() {
    writeJson(STORAGE_CERTS, certs);
    renderMyGarage();
  }
  function syncDock() {
    var active = getActiveVisits();
    var show = active.length > 0 && !dockCollapsed && !anyOverlayOpen();
    if (mvDock) {
      mvDock.classList.toggle("is-empty", !show);
      if (active[0]) {
        var box = boxById(active[0].boxId);
        if (mvDockTxt) mvDockTxt.textContent = dayLabelByOffset(active[0].dayOffset) + " " + active[0].time + " · " + box.short;
      }
      var hero = $("s-hero");
      if (hero) {
        var hr = hero.getBoundingClientRect();
        var dockY = window.innerHeight - 40;
        mvDock.classList.toggle("is-on-dark", hr.top < dockY && hr.bottom > dockY);
      }
    }
    document.body.classList.toggle("has-active-dock", show);
  }
  function renderHeaderAndHeroVisit() {
    var active = getActiveVisits();
    if (hdrGarageBadge) {
      hdrGarageBadge.textContent = String(active.length);
      hdrGarageBadge.hidden = active.length === 0;
    }
    if (active.length > 0 && heroVisitBar && hvbText) {
      var first = active[0];
      var box = boxById(first.boxId);
      heroVisitBar.hidden = false;
      hvbText.textContent = "Ваш візит: " + dayLabelByOffset(first.dayOffset) + " " + first.time + " · " + box.short;
    } else if (heroVisitBar) {
      heroVisitBar.hidden = true;
      if (hvbStatus) hvbStatus.hidden = true;
    }
    syncDock();
  }
  function shiftVisitBy10(id, fromHero) {
    var target = null;
    for (var i = 0; i < visits.length; i++) {
      if (visits[i].id === id && visits[i].status === "active") { target = visits[i]; break; }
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
    App.playUiSound("click");
    App.track("visit_shift_10", target.time);
  }

  /* ================= 1. QUICK-BOOK DRAWER (#qbPanel) ================= */
  function qbCurrentServiceLabel() {
    var ctx = App.getBookingContext();
    if (qbState.useCalc && ctx.calc) return ctx.calc.pkgLabel;
    return svcById(qbState.serviceId).label;
  }
  function qbCurrentPriceText() {
    var ctx = App.getBookingContext();
    var addSum = 0;
    QB_ADDONS.forEach(function (a) { if (qbState.addons[a.id]) addSum += a.price; });
    if (qbState.useCalc && ctx.calc) {
      return Core.fmtNum(ctx.calc.low + addSum) + " - " + Core.fmtNum(ctx.calc.high + addSum) + " грн";
    }
    var base = svcById(qbState.serviceId).basePrice + addSum;
    return base === 0 ? "0 грн" : Core.fmtNum(base) + " грн";
  }

  function renderQbStep1() {
    var ctx = App.getBookingContext();
    var preBox = $("qbPrefillBox");
    if (preBox && ctx.calc) {
      preBox.hidden = false;
      $("qbPrefillLabel").textContent = ctx.calc.pkgLabel;
      $("qbPrefillPrice").textContent = Core.fmtNum(ctx.calc.low) + " - " + Core.fmtNum(ctx.calc.high) + " грн";
      var useBtn = $("qbUseCalcBtn");
      useBtn.setAttribute("aria-pressed", String(qbState.useCalc));
      useBtn.textContent = qbState.useCalc ? "Обрано" : "Взяти";
    }
    var svcWrap = $("qbSvcList");
    clearEl(svcWrap);
    QB_SERVICES.forEach(function (s) {
      var b = mk("button", "qb-choice-btn");
      b.type = "button";
      b.setAttribute("data-qb-svc", s.id);
      b.setAttribute("aria-pressed", String(!qbState.useCalc && qbState.serviceId === s.id));
      var main = mk("span", "qb-choice-main");
      main.appendChild(mk("strong", "", s.label));
      main.appendChild(mk("span", "", s.sub));
      var pr = mk("span", "qb-choice-price num", s.priceText);
      b.appendChild(main);
      b.appendChild(pr);
      b.addEventListener("click", function () {
        qbState.useCalc = false;
        qbState.serviceId = s.id;
        if (s.id === "wash2") qbState.boxId = "post3";
        else if (s.id === "ceramic") qbState.boxId = "box2";
        else qbState.boxId = "box1";
        renderQb();
        App.playUiSound("click");
      });
      svcWrap.appendChild(b);
    });

    var addWrap = $("qbAddonsList");
    clearEl(addWrap);
    QB_ADDONS.forEach(function (a) {
      var b = mk("button", "chip-btn num", a.label);
      b.type = "button";
      b.setAttribute("data-qb-addon", a.id);
      b.setAttribute("aria-pressed", String(Boolean(qbState.addons[a.id])));
      b.addEventListener("click", function () {
        qbState.addons[a.id] = !qbState.addons[a.id];
        renderQbStep1();
        App.playUiSound("click");
      });
      addWrap.appendChild(b);
    });
    $("qbStep1Total").textContent = qbCurrentPriceText();
  }

  function renderQbStep2() {
    var boxWrap = $("qbBoxList");
    clearEl(boxWrap);
    QB_BOXES.forEach(function (bx) {
      var b = mk("button", "qb-choice-btn");
      b.type = "button";
      b.setAttribute("data-qb-box", bx.id);
      b.setAttribute("aria-pressed", String(qbState.boxId === bx.id));
      var main = mk("span", "qb-choice-main");
      main.appendChild(mk("strong", "", bx.label));
      b.appendChild(main);
      b.addEventListener("click", function () {
        qbState.boxId = bx.id;
        renderQbStep2();
        App.playUiSound("click");
      });
      boxWrap.appendChild(b);
    });
    document.querySelectorAll("#qbDaySeg .seg-btn").forEach(function (btn) {
      btn.setAttribute("aria-pressed", String(Number(btn.getAttribute("data-qb-day")) === qbState.dayOffset));
    });
    var slotWrap = $("qbSlotsGrid");
    clearEl(slotWrap);
    QB_SLOTS.forEach(function (sl) {
      var b = mk("button", "qb-slot-btn num", sl);
      b.type = "button";
      b.setAttribute("data-qb-slot", sl);
      b.setAttribute("aria-pressed", String(qbState.time === sl));
      b.addEventListener("click", function () {
        qbState.time = sl;
        renderQbStep2();
        App.playUiSound("click");
      });
      slotWrap.appendChild(b);
    });
    App.syncSpringSegs(false);
  }

  function renderQbStep3() {
    var box = boxById(qbState.boxId);
    $("qbSummarySvc").textContent = qbCurrentServiceLabel();
    $("qbSummaryMeta").textContent = dayLabelByOffset(qbState.dayOffset) + " " + qbState.time + " · " + box.short;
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
    var o = opts || {};
    closeMyGarage(true);
    closeCertModal(true);
    var ctx = App.getBookingContext();
    qbState.trigger = o.trigger || document.activeElement;
    qbState.step = o.step === 2 ? 2 : (o.step === 3 ? 3 : 1);
    qbState.useCalc = Boolean(o.useCalc);
    if (o.serviceId) { qbState.serviceId = o.serviceId; qbState.useCalc = false; }
    if (o.boxId) qbState.boxId = o.boxId;
    if (typeof o.dayOffset === "number") qbState.dayOffset = o.dayOffset;
    if (o.time) qbState.time = o.time;
    if ($("qbModelInput")) $("qbModelInput").value = o.model || ctx.model || "";
    if ($("qbPlateInput")) $("qbPlateInput").value = o.plate || ctx.plate || "";
    if ($("qbError")) { $("qbError").hidden = true; $("qbError").textContent = ""; }
    renderQb();
    qbBackdrop.classList.add("is-open");
    qbPanel.classList.add("is-open");
    qbPanel.setAttribute("aria-hidden", "false");
    syncOverlayChrome();
    App.syncSpringSegs(true);
    if (qbHeading) qbHeading.focus({ preventScroll: true });
    App.track("quick_book_open", o.serviceId || (qbState.useCalc ? "from_calc" : "hero"));
  }
  function closeQuickBook(skipFocus) {
    if (!qbPanel.classList.contains("is-open")) return;
    qbBackdrop.classList.remove("is-open");
    qbPanel.classList.remove("is-open");
    qbPanel.setAttribute("aria-hidden", "true");
    syncOverlayChrome();
    if (!skipFocus && qbState.trigger && typeof qbState.trigger.focus === "function") {
      qbState.trigger.focus({ preventScroll: true });
    }
  }

  if ($("qbUseCalcBtn")) {
    $("qbUseCalcBtn").addEventListener("click", function () {
      qbState.useCalc = !qbState.useCalc;
      renderQbStep1();
      App.playUiSound("click");
    });
  }
  document.querySelectorAll("#qbStepper .qb-step-pill").forEach(function (pill) {
    pill.addEventListener("click", function () {
      var targetStep = Number(pill.getAttribute("data-qb-jump"));
      if (targetStep >= 1 && targetStep <= 3) {
        qbState.step = targetStep;
        renderQb();
      }
    });
  });
  $("qbNext1").addEventListener("click", function () { qbState.step = 2; renderQb(); });
  $("qbBack2").addEventListener("click", function () { qbState.step = 1; renderQb(); });
  $("qbNext2").addEventListener("click", function () { qbState.step = 3; renderQb(); });
  $("qbBack3").addEventListener("click", function () { qbState.step = 2; renderQb(); });
  document.querySelectorAll("#qbDaySeg .seg-btn").forEach(function (btn) {
    btn.addEventListener("click", function () {
      qbState.dayOffset = Number(btn.getAttribute("data-qb-day"));
      renderQbStep2();
      App.playUiSound("click");
    });
  });
  document.querySelectorAll("#qbLogOpts [data-qb-opt]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var k = btn.getAttribute("data-qb-opt");
      qbState.opts[k] = !qbState.opts[k];
      renderQbStep3();
      App.playUiSound("click");
    });
  });
  $("qbSubmitBtn").addEventListener("click", function () {
    var errEl = $("qbError");
    var model = ($("qbModelInput").value || "").trim() || App.getBookingContext().model;
    var plate = ($("qbPlateInput").value || "").trim().toUpperCase();
    var contact = ($("qbContactInput").value || "").trim();
    if (contact.length < 4) {
      errEl.textContent = "Введіть телефон або @telegram для демо-підтвердження.";
      errEl.hidden = false;
      $("qbContactInput").focus();
      return;
    }
    errEl.hidden = true;
    var box = boxById(qbState.boxId);
    var addonsPicked = QB_ADDONS.filter(function (a) { return Boolean(qbState.addons[a.id]); }).map(function (a) { return a.label; });
    var entry = {
      id: "kv-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 6),
      status: "active",
      serviceId: qbState.useCalc ? "calc" : qbState.serviceId,
      serviceLabel: qbCurrentServiceLabel(),
      addons: addonsPicked,
      priceText: qbCurrentPriceText(),
      boxId: box.id,
      boxShort: box.short,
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
    try { localStorage.removeItem(STORAGE_DOCK_COLLAPSED); } catch (e) {}
    qbState.lastCreated = entry;
    saveVisits();
    lastIcsText = buildVisitIcs(entry);
    App.syncBookForm(model + " · " + entry.serviceLabel + " (" + entry.priceText + ")", dayLabelByOffset(entry.dayOffset) + " " + entry.time);

    $("qbDoneSvc").textContent = entry.serviceLabel;
    $("qbDoneSlot").textContent = dayLabelByOffset(entry.dayOffset) + " " + entry.time + " · " + box.short;
    $("qbDoneCar").textContent = model + (plate ? " · " + plate : "");
    qbState.step = 4;
    renderQb();
    schedulePwaBanner(1400);
    App.playUiSound("click");
    App.track("quick_book_submit", entry.serviceId + "_" + box.id);
  });
  $("qbDoneIcsBtn").addEventListener("click", function () {
    if (qbState.lastCreated) downloadIcs(qbState.lastCreated, "kontur-oglyad.ics");
  });
  $("qbDoneGarageBtn").addEventListener("click", function () {
    closeQuickBook(true);
    openMyGarage("active", hdrGarageBtn);
  });
  qbClose.addEventListener("click", function () { closeQuickBook(false); });
  qbBackdrop.addEventListener("click", function () { closeQuickBook(false); });

  /* ================= 2. MY GARAGE CABINET (#mvPanel) ================= */
  function showMvFeedback(msg, isWarn) {
    var el = $("mvFeedback");
    if (!el) return;
    el.textContent = msg;
    el.classList.toggle("is-warn", Boolean(isWarn));
    el.hidden = !msg;
  }

  function setMvTab(tab) {
    mvState.tab = (tab === "history" || tab === "garage") ? tab : "active";
    document.querySelectorAll("#mvTabs .seg-btn").forEach(function (b) {
      b.setAttribute("aria-selected", String(b.getAttribute("data-mv-tab") === mvState.tab));
    });
    $("mvPaneActive").hidden = mvState.tab !== "active";
    $("mvPaneHistory").hidden = mvState.tab !== "history";
    $("mvPaneGarage").hidden = mvState.tab !== "garage";
    App.syncSpringSegs(false);
  }

  function renderActivePane(wrap) {
    clearEl(wrap);
    var active = getActiveVisits();
    if (!active.length) {
      var empty = mk("div", "mv-empty");
      empty.appendChild(mk("strong", "", "Поки немає активних записів"));
      empty.appendChild(mk("p", "", "Оберіть послугу, бокс і зручне сухе вікно у 3 швидких кроки без дзвінків."));
      var cta = mk("button", "btn btn-primary", "Записатися за 20 сек");
      cta.type = "button";
      cta.addEventListener("click", function () {
        closeMyGarage(true);
        openQuickBook({ step: 1, trigger: hdrGarageBtn });
      });
      empty.appendChild(cta);
      wrap.appendChild(empty);
      return;
    }

    active.forEach(function (v) {
      var box = boxById(v.boxId);
      var card = mk("article", "mv-card");
      card.setAttribute("data-visit-id", v.id);

      var top = mk("div", "mv-card-top");
      var info = mk("div");
      info.appendChild(mk("div", "mv-card-title", v.serviceLabel));
      info.appendChild(mk("div", "mv-card-meta num", (v.model || "Авто") + (v.plate ? " · " + v.plate : "") + (v.priceText ? " · " + v.priceText : "")));
      top.appendChild(info);
      top.appendChild(mk("span", "mv-tag is-demo", "Демо-запис"));
      card.appendChild(top);

      card.appendChild(mk("div", "mv-card-time num", dayLabelByOffset(v.dayOffset) + " " + v.time + " · " + box.short));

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
        renderMyGarage();
      });

      var bIcs = mk("button", "mv-act-btn", "Календар .ics");
      bIcs.type = "button";
      bIcs.addEventListener("click", function () {
        downloadIcs(v, "kontur-vizyt.ics");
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
        App.track("visit_cancel", v.boxId);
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
        QB_DAYS.forEach(function (d) {
          var db = mk("button", "mv-act-btn", d.label);
          db.type = "button";
          db.setAttribute("aria-pressed", String(reschedDraft.dayOffset === d.offset));
          db.addEventListener("click", function () {
            reschedDraft.dayOffset = d.offset;
            renderMyGarage();
          });
          dRow.appendChild(db);
        });
        var sRow = mk("div", "mv-resched-slots");
        QB_SLOTS.forEach(function (sl) {
          var sb = mk("button", "mv-act-btn num", sl);
          sb.type = "button";
          sb.setAttribute("aria-pressed", String(reschedDraft.time === sl));
          sb.addEventListener("click", function () {
            reschedDraft.time = sl;
            renderMyGarage();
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
          App.track("visit_reschedule", dayLabelByOffset(v.dayOffset) + "_" + v.time);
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
    clearEl(wrap);
    var userHist = getHistoryVisits();
    userHist.forEach(function (v) {
      var box = boxById(v.boxId);
      var card = mk("article", "mv-card");
      var top = mk("div", "mv-card-top");
      var info = mk("div");
      info.appendChild(mk("div", "mv-card-title", v.serviceLabel));
      info.appendChild(mk("div", "mv-card-meta num", box.short + " · " + dayLabelByOffset(v.dayOffset) + " " + v.time + (v.priceText ? " · " + v.priceText : "")));
      top.appendChild(info);
      top.appendChild(mk("span", "mv-tag is-cancelled", v.status === "cancelled" ? "Скасовано" : "Завершено"));
      card.appendChild(top);
      var acts = mk("div", "mv-acts");
      var rep = mk("button", "mv-act-btn is-primary", "Повторити у 2 тапи");
      rep.type = "button";
      rep.addEventListener("click", function () {
        closeMyGarage(true);
        openQuickBook({ step: 2, serviceId: v.serviceId !== "calc" ? v.serviceId : "ppf_front", boxId: v.boxId, model: v.model, plate: v.plate, trigger: hdrGarageBtn });
        App.track("visit_repeat_2tap", v.serviceId);
      });
      acts.appendChild(rep);
      card.appendChild(acts);
      wrap.appendChild(card);
    });

    DEFAULT_HISTORY.forEach(function (item) {
      var card = mk("article", "mv-card");
      var top = mk("div", "mv-card-top");
      var info = mk("div");
      info.appendChild(mk("div", "mv-card-title", item.serviceLabel));
      info.appendChild(mk("div", "mv-card-meta num", item.boxShort + " · " + item.priceText + " · " + item.dateNote));
      top.appendChild(info);
      top.appendChild(mk("span", "mv-tag", "приклад історії"));
      card.appendChild(top);
      var acts = mk("div", "mv-acts");
      var rep = mk("button", "mv-act-btn is-primary", "Повторити у 2 тапи");
      rep.type = "button";
      rep.addEventListener("click", function () {
        closeMyGarage(true);
        openQuickBook({ step: 2, serviceId: item.serviceId, boxId: item.boxId, trigger: hdrGarageBtn });
        App.track("visit_repeat_2tap", item.serviceId);
      });
      acts.appendChild(rep);
      card.appendChild(acts);
      wrap.appendChild(card);
    });
  }

  function renderGaragePane(wrap) {
    clearEl(wrap);
    var ctx = App.getBookingContext();

    // Auto Passport card
    var pCard = mk("article", "mv-card");
    var pTop = mk("div", "mv-card-top");
    var pInfo = mk("div");
    pInfo.appendChild(mk("span", "os-label", "Паспорт авто"));
    pInfo.appendChild(mk("div", "mv-card-title", ctx.model));
    pInfo.appendChild(mk("div", "mv-card-meta num", ctx.plate + " · " + ctx.lfpSummary));
    pTop.appendChild(pInfo);
    pCard.appendChild(pTop);
    var pBtn = mk("button", "mv-act-btn is-primary", "Перейти до QR-паспорта");
    pBtn.type = "button";
    pBtn.addEventListener("click", function () {
      closeMyGarage(true);
      var target = $("s-passport");
      if (target) target.scrollIntoView({ behavior: "smooth" });
    });
    pCard.appendChild(pBtn);
    wrap.appendChild(pCard);

    // Referral Code card
    var rCard = mk("article", "mv-card");
    rCard.appendChild(mk("span", "os-label", "Приведи друга · двофазна мийка обом"));
    var refRow = mk("div", "mv-ref-row");
    refRow.appendChild(mk("span", "mv-ref-code num", ctx.refCode));
    var copyBtn = mk("button", "mv-act-btn", "Копіювати");
    copyBtn.type = "button";
    copyBtn.addEventListener("click", function () {
      App.copyText(ctx.refCode, $("mvFeedback"), "Реферальний код " + ctx.refCode + " скопійовано.");
      $("mvFeedback").hidden = false;
      App.track("ref_code_copy", ctx.refCode);
    });
    refRow.appendChild(copyBtn);
    rCard.appendChild(refRow);
    wrap.appendChild(rCard);

    // Saved Certificates card
    var cCard = mk("article", "mv-card");
    var cHead = mk("div", "mv-card-top");
    cHead.appendChild(mk("span", "os-label", "Збережені сертифікати (" + certs.length + ")"));
    var addCertBtn = mk("button", "mv-act-btn is-primary", "Подарувати сет");
    addCertBtn.type = "button";
    addCertBtn.addEventListener("click", function () {
      closeMyGarage(true);
      openCertModal(hdrGarageBtn);
    });
    cHead.appendChild(addCertBtn);
    cCard.appendChild(cHead);
    if (!certs.length) {
      cCard.appendChild(mk("p", "mv-card-meta", "Ще немає збережених сертифікатів. Оформіть подарунковий сет або вільний номінал."));
    } else {
      certs.forEach(function (c) {
        var row = mk("div", "mv-ref-row");
        var left = mk("div");
        left.appendChild(mk("div", "mv-card-title", c.boxLabel || "Сертифікат"));
        left.appendChild(mk("div", "mv-card-meta num", (c.recipient || "Гість") + " · " + Core.fmtNum(c.amount) + " грн"));
        row.appendChild(left);
        row.appendChild(mk("span", "mv-tag is-demo num", c.code));
        cCard.appendChild(row);
      });
    }
    wrap.appendChild(cCard);

    // Honest Web Push reminder toggle
    var pushCard = mk("article", "mv-card");
    var pushTop = mk("div", "mv-push-row");
    var pushTxt = mk("div");
    pushTxt.appendChild(mk("div", "mv-card-title", "Нагадування про огляд і сухе вікно"));
    var hasNotif = typeof window.Notification !== "undefined";
    var perm = hasNotif ? Notification.permission : "unsupported";
    var prefOn = false;
    try { prefOn = localStorage.getItem(STORAGE_PUSH_PREF) === "1"; } catch (e) {}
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
      try { localStorage.setItem(STORAGE_PUSH_PREF, next ? "1" : "0"); } catch (e) {}
      if (next && hasNotif && Notification.permission === "default" && typeof Notification.requestPermission === "function") {
        Notification.requestPermission().then(function () { renderGaragePane(wrap); }).catch(function () { renderGaragePane(wrap); });
      } else {
        renderGaragePane(wrap);
      }
      App.track("push_pref_toggle", String(next));
    });
    pushTop.appendChild(pushBtn);
    pushCard.appendChild(pushTop);
    wrap.appendChild(pushCard);

    // PWA install card button inside cabinet
    var pwaCard = mk("button", "mv-card mv-act-btn", "Додати КОНТУР на екран");
    pwaCard.type = "button";
    pwaCard.id = "pwaGarageBtn";
    pwaCard.style.width = "100%";
    pwaCard.addEventListener("click", function () {
      closeMyGarage(true);
      triggerPwaInstall(hdrGarageBtn);
    });
    wrap.appendChild(pwaCard);
  }

  function renderMyGarage() {
    var active = getActiveVisits();
    var histCount = getHistoryVisits().length + DEFAULT_HISTORY.length;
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

  function openMyGarage(tab, trigger) {
    closeQuickBook(true);
    closeCertModal(true);
    mvState.trigger = trigger || document.activeElement;
    renderMyGarage();
    setMvTab(tab || "active");
    mvBackdrop.classList.add("is-open");
    mvPanel.classList.add("is-open");
    mvPanel.setAttribute("aria-hidden", "false");
    syncOverlayChrome();
    App.syncSpringSegs(true);
    if (mvHeading) mvHeading.focus({ preventScroll: true });
    App.track("my_garage_open", tab || "active");
  }
  function closeMyGarage(skipFocus) {
    if (!mvPanel.classList.contains("is-open")) return;
    mvBackdrop.classList.remove("is-open");
    mvPanel.classList.remove("is-open");
    mvPanel.setAttribute("aria-hidden", "true");
    syncOverlayChrome();
    if (!skipFocus && mvState.trigger && typeof mvState.trigger.focus === "function") {
      mvState.trigger.focus({ preventScroll: true });
    }
  }

  if (hdrGarageBtn) hdrGarageBtn.addEventListener("click", function () { openMyGarage("active", hdrGarageBtn); });
  if (hvbShiftBtn) hvbShiftBtn.addEventListener("click", function () {
    var active = getActiveVisits();
    if (active[0]) shiftVisitBy10(active[0].id, true);
  });
  if (hvbGarageBtn) hvbGarageBtn.addEventListener("click", function () { openMyGarage("active", hvbGarageBtn); });
  if (mvDockOpen) mvDockOpen.addEventListener("click", function () { openMyGarage("active", mvDockOpen); });
  if (mvDockClose) mvDockClose.addEventListener("click", function () {
    dockCollapsed = true;
    try { localStorage.setItem(STORAGE_DOCK_COLLAPSED, "1"); } catch (e) {}
    syncDock();
    mvDockClose.blur();
  });
  mvClose.addEventListener("click", function () { closeMyGarage(false); });
  mvBackdrop.addEventListener("click", function () { closeMyGarage(false); });
  document.querySelectorAll("#mvTabs .seg-btn").forEach(function (b) {
    b.addEventListener("click", function () { setMvTab(b.getAttribute("data-mv-tab")); });
  });
  if ($("mvRecoverBtn")) {
    $("mvRecoverBtn").addEventListener("click", function () {
      var phone = ($("mvRecoverPhone").value || "").trim();
      var msg = $("mvRecoverMsg");
      if (phone.length < 7) {
        msg.textContent = "Введіть коректний номер телефону.";
        msg.classList.add("is-warn");
        msg.hidden = false;
        return;
      }
      msg.classList.remove("is-warn");
      msg.textContent = "Демо-режим: запит зафіксовано локально. На робочій точці посилання прийде власнику номера у Telegram.";
      msg.hidden = false;
      App.track("mv_recover_demo", "phone");
    });
  }

  /* ================= 3. GIFT SETS & CERTIFICATES (#certDialog) ================= */
  function syncCertPreview() {
    var ctx = App.getBookingContext();
    var setObj = GIFT_SETS[certState.setId] || GIFT_SETS.family_duo;
    var rec = ($("certNameIn").value || "").trim() || "Для вашого гостя";
    $("certPrevBrand").textContent = ctx.studioName;
    $("certPrevSet").textContent = setObj.label;
    $("certPrevAmt").textContent = Core.fmtNum(certState.amount);
    $("certPrevDesc").textContent = setObj.desc;
    $("certPrevName").textContent = rec;
    $("certPrevCode").textContent = certState.code;

    document.querySelectorAll("[data-cert-set]").forEach(function (b) {
      b.setAttribute("aria-pressed", String(b.getAttribute("data-cert-set") === certState.setId));
    });
    var denomsSeg = $("certDenomsSeg");
    if (denomsSeg) {
      denomsSeg.hidden = certState.setId !== "free";
      denomsSeg.querySelectorAll("[data-cert-amt]").forEach(function (b) {
        b.setAttribute("aria-pressed", String(Number(b.getAttribute("data-cert-amt")) === certState.amount));
      });
      if (!denomsSeg.hidden) App.syncSpringSegs(true);
    }
  }

  function persistCurrentCert() {
    var setObj = GIFT_SETS[certState.setId] || GIFT_SETS.family_duo;
    var rec = ($("certNameIn").value || "").trim() || "Для вашого гостя";
    var existing = null;
    for (var i = 0; i < certs.length; i++) {
      if (certs[i].code === certState.code) { existing = certs[i]; break; }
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
    closeQuickBook(true);
    closeMyGarage(true);
    var ctx = App.getBookingContext();
    certState.trigger = trigger || document.activeElement;
    certState.code = genCertCode();
    if ($("certNameIn") && !$("certNameIn").value.trim()) {
      $("certNameIn").value = ctx.model;
    }
    if ($("certMsg")) { $("certMsg").hidden = true; $("certMsg").textContent = ""; }
    syncCertPreview();
    certBackdrop.classList.add("is-open");
    certDialog.classList.add("is-open");
    certDialog.setAttribute("aria-hidden", "false");
    syncOverlayChrome();
    void certDialog.offsetWidth;
    if (certHeading) certHeading.focus({ preventScroll: true });
    App.track("cert_dialog_open", certState.setId);
  }
  function closeCertModal(skipFocus) {
    if (!certDialog.classList.contains("is-open")) return;
    certBackdrop.classList.remove("is-open");
    certDialog.classList.remove("is-open");
    certDialog.setAttribute("aria-hidden", "true");
    syncOverlayChrome();
    if (!skipFocus && certState.trigger && typeof certState.trigger.focus === "function") {
      certState.trigger.focus({ preventScroll: true });
    }
  }

  document.querySelectorAll("[data-cert-set]").forEach(function (b) {
    b.addEventListener("click", function () {
      var id = b.getAttribute("data-cert-set");
      var s = GIFT_SETS[id];
      if (!s) return;
      certState.setId = id;
      certState.amount = s.price;
      syncCertPreview();
      App.playUiSound("click");
    });
  });
  document.querySelectorAll("[data-cert-amt]").forEach(function (b) {
    b.addEventListener("click", function () {
      certState.amount = Number(b.getAttribute("data-cert-amt")) || 15000;
      syncCertPreview();
      App.playUiSound("click");
    });
  });
  if ($("certNameIn")) $("certNameIn").addEventListener("input", syncCertPreview);

  $("certSaveBtn").addEventListener("click", function () {
    persistCurrentCert();
    var msg = $("certMsg");
    msg.textContent = "Збережено у «Мій гараж» · код " + certState.code + ".";
    msg.hidden = false;
    App.playUiSound("click");
    App.track("cert_save_garage", certState.setId);
  });

  $("certShareBtn").addEventListener("click", function () {
    persistCurrentCert();
    var setObj = GIFT_SETS[certState.setId] || GIFT_SETS.family_duo;
    var ctx = App.getBookingContext();
    var txt = ctx.studioName + ": подарунковий сертифікат «" + setObj.label + "» (" + Core.fmtNum(certState.amount) + " грн), код " + certState.code + ". " + ctx.passportUrl;
    var msg = $("certMsg");
    if (navigator.share) {
      navigator.share({ title: ctx.studioName + " · Сертифікат", text: txt, url: ctx.passportUrl })
        .then(function () { msg.textContent = "Посилання передано у меню поділитися."; msg.hidden = false; })
        .catch(function () { App.copyText(txt, msg, "Текст сертифіката скопійовано."); msg.hidden = false; });
    } else {
      App.copyText(txt, msg, "Текст сертифіката скопійовано у буфер обміну.");
      msg.hidden = false;
    }
    App.track("cert_share", certState.setId);
  });

  $("certPngBtn").addEventListener("click", function () {
    persistCurrentCert();
    var msg = $("certMsg");
    msg.textContent = "Готуємо листівку 9:16 PNG...";
    msg.hidden = false;
    var setObj = GIFT_SETS[certState.setId] || GIFT_SETS.family_duo;
    var ctx = App.getBookingContext();
    var rec = ($("certNameIn").value || "").trim() || "Для вашого гостя";
    App.ensureImageReady(App.getHeroImgRef(), "assets/hero-1440.webp").then(function (img) {
      var url = Core.exportStoryPng({
        kind: "cert",
        paintId: ctx.paint,
        amount: certState.amount,
        boxLabel: setObj.label,
        recipient: rec,
        note: setObj.desc + ". Діє 12 місяців на послуги студії.",
        certCode: certState.code,
        refCode: ctx.refCode,
        studioName: ctx.studioName,
        studioCity: ctx.studioCity,
        photoImg: img,
        qrUrl: ctx.passportUrl
      });
      App.setLastCertPng(url);
      App.triggerDownload(url, "kontur-sertyfikat-" + certState.code.toLowerCase() + "-9x16.png");
      msg.textContent = "Листівка 9:16 PNG готова (" + Math.round(url.length * 0.75 / 1024) + " KB).";
      msg.hidden = false;
      App.track("export_cert_9x16", certState.setId);
    });
  });

  if ($("openCertFootBtn")) $("openCertFootBtn").addEventListener("click", function () { openCertModal(this); });
  certClose.addEventListener("click", function () { closeCertModal(false); });
  certBackdrop.addEventListener("click", function () { closeCertModal(false); });

  /* ================= 4. PWA INSTALL BANNER & PLATFORM GUIDE ================= */
  function detectPlatform() {
    var ua = navigator.userAgent || "";
    if (/iPhone|iPad|iPod/i.test(ua)) return "ios";
    if (/Android/i.test(ua)) return "android";
    return "desktop";
  }
  function isStandalonePwa() {
    return (window.matchMedia && window.matchMedia("(display-mode: standalone)").matches) || window.navigator.standalone === true;
  }
  function isPwaDismissed() {
    try {
      var ts = parseInt(localStorage.getItem(STORAGE_PWA_DISMISS) || "0", 10);
      return ts > 0 && (Date.now() - ts) < PWA_COOLDOWN_MS;
    } catch (e) { return false; }
  }
  function renderPwaGuide() {
    var plat = detectPlatform();
    var steps = $("pwaGuideSteps");
    var intro = $("pwaGuideIntro");
    clearEl(steps);
    var lines;
    if (plat === "ios") {
      intro.textContent = "iOS Safari · додайте КОНТУР як додаток за 2 тапи:";
      lines = ["Натисніть «Поділитися» у нижній панелі Safari", "Оберіть «На екран Додому» та підтвердіть «Додати»"];
    } else if (plat === "android") {
      intro.textContent = "Android Chrome · миттєвий доступ з робочого столу:";
      lines = ["Відкрийте меню браузера (три крапки ⋮)", "Натисніть «Додати на головний екран» або «Встановити додаток»"];
    } else {
      intro.textContent = "Комп'ютер · додайте КОНТУР окремим вікном:";
      lines = ["Натисніть значок встановлення у правому боці адресного рядка", "Або відкрийте сайт зі смартфона і додайте на екран Додому"];
    }
    lines.forEach(function (t) { steps.appendChild(mk("li", "", t)); });
    pwaGuideBackdrop.setAttribute("data-platform", plat);
  }
  function hidePwaBanner() {
    if (pwaTimer) { clearTimeout(pwaTimer); pwaTimer = 0; }
    pwaBanner.classList.remove("is-open");
    setTimeout(function () { if (!pwaBanner.classList.contains("is-open")) pwaBanner.hidden = true; }, 260);
  }
  function showPwaBanner() {
    if (!pwaBanner || isStandalonePwa() || isPwaDismissed()) return;
    pwaBanner.hidden = false;
    syncPwaVisibility();
    requestAnimationFrame(function () {
      pwaBanner.classList.add("is-open");
      syncPwaVisibility();
    });
  }
  function syncPwaVisibility() {
    if (!pwaBanner || pwaBanner.hidden) return;
    var suppress = anyOverlayOpen();
    pwaBanner.classList.toggle("is-suppressed", suppress);
    syncPwaFooterClearance();
  }
  function schedulePwaBanner(delayMs) {
    if (isStandalonePwa() || isPwaDismissed()) return;
    if (pwaTimer) clearTimeout(pwaTimer);
    pwaTimer = setTimeout(showPwaBanner, delayMs);
  }
  function openPwaGuide(trigger) {
    pwaLastTrigger = trigger || document.activeElement;
    renderPwaGuide();
    pwaGuideBackdrop.hidden = false;
    syncOverlayChrome();
    if (pwaGuideTitle) pwaGuideTitle.focus({ preventScroll: true });
    App.track("pwa_guide_open", detectPlatform());
  }
  function closePwaGuide() {
    if (pwaGuideBackdrop.hidden) return;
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
        p.userChoice.then(function (res) { if (res && res.outcome === "accepted") hidePwaBanner(); }).catch(function () {});
      }
    } else {
      openPwaGuide(trigger);
    }
  }
  window.addEventListener("beforeinstallprompt", function (e) {
    e.preventDefault();
    deferredInstallPrompt = e;
    schedulePwaBanner(1200);
  });
  window.addEventListener("appinstalled", function () {
    deferredInstallPrompt = null;
    hidePwaBanner();
    var hBtn = $("hdrInstallBtn");
    if (hBtn) hBtn.hidden = true;
  });
  var scrollBannerArmed = true;
  function syncPwaFooterClearance() {
    if (!pwaBanner || pwaBanner.hidden) return;
    var footer = document.querySelector(".site-footer");
    if (!footer) return;
    var fr = footer.getBoundingClientRect();
    var nearFooter = fr.top < window.innerHeight - 140 && window.innerWidth < 760;
    pwaBanner.classList.toggle("is-near-footer", nearFooter);
  }
  window.addEventListener("scroll", function () {
    if (scrollBannerArmed && !isPwaDismissed() && !isStandalonePwa()) {
      var maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      if (window.scrollY / maxScroll > 0.55 && window.scrollY / maxScroll < 0.88) {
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
    hdrInstallBtn.addEventListener("click", function () { triggerPwaInstall(this); });
  }
  if ($("pwaFootBtn")) $("pwaFootBtn").addEventListener("click", function () { triggerPwaInstall(this); });
  if ($("pwaInstallBtn")) $("pwaInstallBtn").addEventListener("click", function () { triggerPwaInstall(this); });
  if ($("pwaDismissBtn")) {
    $("pwaDismissBtn").addEventListener("click", function () {
      try { localStorage.setItem(STORAGE_PWA_DISMISS, String(Date.now())); } catch (e) {}
      hidePwaBanner();
    });
  }
  $("pwaGuideClose").addEventListener("click", closePwaGuide);
  $("pwaGuideOk").addEventListener("click", closePwaGuide);
  pwaGuideBackdrop.addEventListener("click", function (e) {
    if (e.target === pwaGuideBackdrop) closePwaGuide();
  });

  // Reload / repeat-visit auto-prompt (matching classic/index.html proven behavior!)
  var visitCount = 1;
  try {
    var prevVisits = parseInt(localStorage.getItem(STORAGE_VISIT_COUNT) || "0", 10);
    visitCount = (isNaN(prevVisits) ? 0 : prevVisits) + 1;
    localStorage.setItem(STORAGE_VISIT_COUNT, String(visitCount));
  } catch (e) {}
  if (!isStandalonePwa() && !isPwaDismissed() && visitCount >= 2) {
    schedulePwaBanner(1800);
  }

  /* ================= KEYBOARD ESCAPE & INIT ================= */
  document.addEventListener("keydown", function (e) {
    if (e.key !== "Escape") return;
    if (!pwaGuideBackdrop.hidden) closePwaGuide();
    else if (certDialog.classList.contains("is-open")) closeCertModal(false);
    else if (mvPanel.classList.contains("is-open")) closeMyGarage(false);
    else if (qbPanel.classList.contains("is-open")) closeQuickBook(false);
  });

  // Register dynamic spring segmented controls inside drawers
  ["qbDaySeg", "mvTabs", "certDenomsSeg"].forEach(function (id) {
    var seg = $(id);
    if (seg && typeof App.registerSpringSeg === "function") App.registerSpringSeg(seg);
  });

  renderHeaderAndHeroVisit();
  renderMyGarage();
  syncCertPreview();

  window.KonturOS = {
    openQuickBook: openQuickBook,
    closeQuickBook: closeQuickBook,
    openMyGarage: openMyGarage,
    closeMyGarage: closeMyGarage,
    openCertModal: openCertModal,
    closeCertModal: closeCertModal,
    openPwaGuide: openPwaGuide,
    closePwaGuide: closePwaGuide,
    syncOverlayChrome: syncOverlayChrome,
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
    recordExternalBooking: function (data) {
      if (!data) return;
      var slotStr = String(data.slotLabel || "");
      var tm = slotStr.match(/(\d{1,2}:\d{2})/);
      var boxId = slotStr.indexOf("Бокс 2") >= 0 ? "box2" : (slotStr.indexOf("Бокс 3") >= 0 ? "post3" : "box1");
      var entry = {
        id: "kv-ext-" + Date.now().toString(36),
        status: "active",
        serviceId: "calc",
        serviceLabel: String(data.carLabel || "Огляд авто"),
        addons: [],
        priceText: "",
        boxId: boxId,
        boxShort: boxById(boxId).short,
        dayOffset: Number(data.dayOffset) || 0,
        time: tm ? tm[1] : "15:30",
        model: App.getBookingContext().model,
        plate: App.getBookingContext().plate,
        contact: String(data.contact || ""),
        opts: { morning830: true, fast12: true, carrier: false },
        demo: true,
        createdAt: new Date().toISOString()
      };
      visits.unshift(entry);
      dockCollapsed = false;
      try { localStorage.removeItem(STORAGE_DOCK_COLLAPSED); } catch (e) {}
      saveVisits();
      lastIcsText = buildVisitIcs(entry);
      schedulePwaBanner(1400);
    },
    getLastIcs: function () { return lastIcsText; },
    getCounts: function () { return { active: getActiveVisits().length, history: getHistoryVisits().length, certs: certs.length }; }
  };
})();
