/* Ремісник · Stage 4 Layer 1 (AvenueOS.mount) + 9:16 PNG certificate + Demo Owner Pult
   Reuses ../../../assets/avenue-os-core.js without duplication.
   Safe DOM API only, zero glass effects, zero dashes U+2013/U+2014, 100% native Ukrainian atelier lexicon. */
(function () {
  "use strict";

  if (!window.AvenueOS || typeof window.AvenueOS.mount !== "function") return;

  function $(id) { return document.getElementById(id); }

  function mk(tag, cls, text) {
    var el = document.createElement(tag);
    if (cls) el.className = cls;
    if (text != null) el.textContent = text;
    return el;
  }

  function clearEl(el) {
    if (!el) return;
    while (el.firstChild) el.removeChild(el.firstChild);
  }

  function fmtNum(n) {
    return window.AvenueOS.fmtNum(n);
  }

  function loadImage(src) {
    return new Promise(function (resolve) {
      var img = new Image();
      img.onload = function () { resolve(img); };
      img.onerror = function () { resolve(null); };
      img.src = src;
    });
  }

  function wrapLines(ctx, text, maxWidth, maxLines) {
    var words = String(text || "").split(/\s+/).filter(Boolean);
    var lines = [];
    var cur = "";
    for (var i = 0; i < words.length; i++) {
      var next = cur ? (cur + " " + words[i]) : words[i];
      if (ctx.measureText(next).width <= maxWidth || !cur) {
        cur = next;
      } else {
        lines.push(cur);
        cur = words[i];
        if (lines.length >= maxLines - 1) break;
      }
    }
    if (cur && lines.length < maxLines) lines.push(cur);
    return lines;
  }

  function drawCoverImage(ctx, img, w, h) {
    var iw = img.naturalWidth || img.width || 1;
    var ih = img.naturalHeight || img.height || 1;
    var scale = Math.max(w / iw, h / ih);
    var dw = iw * scale;
    var dh = ih * scale;
    var dx = (w - dw) / 2;
    var dy = (h - dh) / 2;
    ctx.drawImage(img, dx, dy, dw, dh);
  }

  function exportAtelierCertPng(payload) {
    var p = payload || {};
    var setObj = p.set || { label: "Сімейний дует -12%", desc: "Догляд за лаком і шкірою Nappa" };
    var amount = Number(p.amount) || 31680;
    var recipient = String(p.recipient || "Для вашого гостя").trim();
    var code = String(p.code || "RM-4820").trim();
    var pass = p.passport || {};
    var url = pass.passportUrl || (location.origin + location.pathname);

    return loadImage("assets/hero-1440.webp").then(function (heroImg) {
      var W = 1080;
      var H = 1920;
      var cv = document.createElement("canvas");
      cv.width = W;
      cv.height = H;
      var ctx = cv.getContext("2d");

      // Warm espresso background
      var bgGrad = ctx.createLinearGradient(0, 0, W, H);
      bgGrad.addColorStop(0, "#1A120D");
      bgGrad.addColorStop(0.55, "#120D0A");
      bgGrad.addColorStop(1, "#0C0806");
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, W, H);

      // Subtle atmospheric tunnel photograph on top half
      if (heroImg) {
        ctx.save();
        ctx.globalAlpha = 0.28;
        drawCoverImage(ctx, heroImg, W, H);
        ctx.restore();
      }

      // Warm dark scrim for strong legibility
      var scrim = ctx.createLinearGradient(0, 0, 0, H);
      scrim.addColorStop(0, "rgba(18,13,10,0.68)");
      scrim.addColorStop(0.35, "rgba(18,13,10,0.86)");
      scrim.addColorStop(0.75, "rgba(18,13,10,0.95)");
      scrim.addColorStop(1, "rgba(12,8,6,0.98)");
      ctx.fillStyle = scrim;
      ctx.fillRect(0, 0, W, H);

      // Subtle cognac radial glow behind the nominal
      var rad = ctx.createRadialGradient(W * 0.5, 760, 40, W * 0.5, 760, 560);
      rad.addColorStop(0, "rgba(214,150,92,0.22)");
      rad.addColorStop(1, "rgba(214,150,92,0)");
      ctx.fillStyle = rad;
      ctx.fillRect(0, 200, W, 1120);

      // Architectural hairline double border
      ctx.strokeStyle = "rgba(214,150,92,0.44)";
      ctx.lineWidth = 2;
      ctx.strokeRect(56, 56, W - 112, H - 112);
      ctx.strokeStyle = "rgba(245,239,230,0.14)";
      ctx.lineWidth = 1;
      ctx.strokeRect(76, 76, W - 152, H - 152);

      // Atelier geometric mark (centered at y=200)
      ctx.save();
      ctx.translate(W / 2 - 42, 162);
      ctx.strokeStyle = "#D6965C";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(12, 62);
      ctx.lineTo(24, 22);
      ctx.lineTo(60, 22);
      ctx.lineTo(72, 62);
      ctx.stroke();
      ctx.strokeStyle = "#F5EFE6";
      ctx.lineWidth = 3;
      ctx.setLineDash([7, 7]);
      ctx.beginPath();
      ctx.moveTo(28, 42);
      ctx.lineTo(56, 42);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.strokeStyle = "#D6965C";
      ctx.beginPath();
      ctx.moveTo(20, 72);
      ctx.lineTo(64, 72);
      ctx.stroke();
      ctx.fillStyle = "#D6965C";
      ctx.beginPath();
      ctx.arc(42, 11, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Brand header
      ctx.textAlign = "center";
      ctx.fillStyle = "#F5EFE6";
      ctx.font = '600 44px "Manrope", "Segoe UI", sans-serif';
      ctx.fillText("Р Е М І С Н И К", W / 2, 310);

      ctx.fillStyle = "#D6965C";
      ctx.font = '500 24px "Manrope", "Segoe UI", sans-serif';
      ctx.fillText("БУТИК-АТЕЛЬЄ ГЛЯНЦЮ ТА ШКІРИ · ДНІПРО", W / 2, 360);

      // Divider
      ctx.strokeStyle = "rgba(214,150,92,0.4)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(310, 412);
      ctx.lineTo(W - 310, 412);
      ctx.stroke();

      // Kicker
      ctx.fillStyle = "#C2B3A3";
      ctx.font = '500 24px "Manrope", "Segoe UI", sans-serif';
      ctx.fillText("ПОДАРУНКОВИЙ СЕРТИФІКАТ · 12 МІСЯЦІВ", W / 2, 510);

      // Package label
      ctx.fillStyle = "#F5EFE6";
      ctx.font = 'italic 400 54px "Cormorant Garamond", Georgia, serif';
      var titleLines = wrapLines(ctx, setObj.label, W - 220, 2);
      var ty = 594;
      titleLines.forEach(function (ln) {
        ctx.fillText(ln, W / 2, ty);
        ty += 64;
      });

      // Nominal amount
      ctx.fillStyle = "#D6965C";
      ctx.font = '600 112px "Manrope", "Segoe UI", sans-serif';
      ctx.fillText(fmtNum(amount) + " грн", W / 2, 818);

      // Description
      ctx.fillStyle = "#C2B3A3";
      ctx.font = '400 30px "Manrope", "Segoe UI", sans-serif';
      var descLines = wrapLines(ctx, setObj.desc || "Огляд під світлом 3200K, захист глянцю і шкіри Nappa.", W - 240, 2);
      var dy = 896;
      descLines.forEach(function (ln) {
        ctx.fillText(ln, W / 2, dy);
        dy += 44;
      });

      // Recipient card strip (no phone number!)
      ctx.fillStyle = "rgba(37,26,19,0.92)";
      ctx.fillRect(136, 1020, W - 272, 236);
      ctx.strokeStyle = "rgba(214,150,92,0.34)";
      ctx.lineWidth = 1.5;
      ctx.strokeRect(136, 1020, W - 272, 236);

      ctx.textAlign = "left";
      ctx.fillStyle = "#C2B3A3";
      ctx.font = '500 22px "Manrope", "Segoe UI", sans-serif';
      ctx.fillText("ДЛЯ КОГО", 190, 1084);
      ctx.fillStyle = "#F5EFE6";
      ctx.font = '600 40px "Manrope", "Segoe UI", sans-serif';
      var recText = wrapLines(ctx, recipient, W - 380, 1)[0] || "Для вашого гостя";
      ctx.fillText(recText, 190, 1146);

      ctx.fillStyle = "#D6965C";
      ctx.font = '600 28px "Manrope", "Segoe UI", sans-serif';
      ctx.fillText("КОД: " + code + " · ДЕМО-БЛАНК", 190, 1208);

      // QR block (no phone number anywhere on the image)
      if (window.QRMini && typeof window.QRMini.drawCanvas === "function") {
        var qrSize = 264;
        var qrX = (W - qrSize) / 2;
        var qrY = 1354;
        ctx.fillStyle = "#FAF7F1";
        ctx.fillRect(qrX - 18, qrY - 18, qrSize + 36, qrSize + 36);
        window.QRMini.drawCanvas(ctx, url, qrX, qrY, qrSize, { fg: "#120D0A", bg: "#FAF7F1", margin: 2 });
      }

      ctx.textAlign = "center";
      ctx.fillStyle = "#C2B3A3";
      ctx.font = '400 24px "Manrope", "Segoe UI", sans-serif';
      ctx.fillText("Відскануйте QR, щоб відкрити паспорт ательє", W / 2, 1700);
      ctx.fillStyle = "rgba(245,239,230,0.56)";
      ctx.font = '400 22px "Manrope", "Segoe UI", sans-serif';
      ctx.fillText("0 грн передоплата · вул. Механізаторів, 14 (демо)", W / 2, 1762);
      ctx.fillStyle = "#D6965C";
      ctx.font = '500 21px "Manrope", "Segoe UI", sans-serif';
      ctx.fillText("Дійсний 12 місяців із дати оформлення", W / 2, 1812);

      return cv.toDataURL("image/png");
    });
  }

  function getActiveCarLabel() {
    var carIn = $("bookCarInput");
    var val = carIn ? carIn.value.trim() : "";
    if (!val) return { model: "Porsche Cayenne", plate: "AE 4820 KT" };
    var parts = val.split(/\s*[·|,]\s*/);
    return {
      model: parts[0] || "Porsche Cayenne",
      plate: parts[1] || "AE 4820 KT"
    };
  }

  function getDraftTransfer() {
    var d = window.__remisnykDraftConfig;
    if (!d) return null;
    var label = d.mode === "duo"
      ? ("Сімейний дует: " + d.pairLabel + " · " + d.programLabel)
      : ((d.bodyLabel || "Седан") + " · " + (d.paintLabel || "Полірування глянцю"));
    var car = getActiveCarLabel();
    return {
      label: label,
      price: Number(d.totalPrice) || 20100,
      postId: d.recommendedBox || (d.mode === "duo" ? "box12" : "box1"),
      model: car.model,
      plate: car.plate
    };
  }

  function syncDraftIntoBookForm(summaryLabel, slotLabel) {
    var carIn = $("bookCarInput");
    if (carIn && !carIn.value.trim()) carIn.value = summaryLabel;
    var bcNote = $("bookConfirm");
    if (bcNote && bcNote.hidden === false && $("bcSlotOut")) {
      $("bcSlotOut").textContent = slotLabel;
    }
  }

  /* ================= MOUNT REUSABLE AVENUE OS ================= */
  var os = window.AvenueOS.mount({
    storagePrefix: "remisnyk",
    brandName: "Ремісник",
    cabinetTitle: "Мій гараж",
    unitLabel: "Бокс",
    demoBadgeText: "Демо-запис",
    currency: "грн",
    heroSectionId: "s-hero",
    passportSectionId: "s-passport",
    icsFilename: "remisnyk-vizyt.ics",
    icsDurationMin: 60,
    icsProdId: "-//Remisnyk Atelier//AvenueOS//UK",
    icsReminder: "Огляд під світлом тунелю 3200K. Без передоплати.",
    refCodePrefix: "RM-",
    defaultModel: "Porsche Cayenne",
    defaultPlate: "AE 4820 KT",
    passportCardLabel: "Паспорт авто й мікронів",
    referralLabel: "Приведи друга · догляд для двох",
    pushTitle: "Нагадування через 6 міс про огляд лаку і Nappa",
    emptyHistoryNote: "Оберіть процедуру, бокс і сухе вікно у 3 кроки без передоплати.",
    pwaTitle: "Встановити Ремісник як додаток",
    pwaSubtitle: "Мій гараж, карта мікронів і запис офлайн",
    overlaySelectors: ["#ownerDialog"],
    services: [
      { id: "inspect", label: "Огляд під світлом 3200K", sub: "Замір блискоміром 60° і план робіт", priceText: "0 грн", basePrice: 0, defaultPostId: "box1" },
      { id: "polish", label: "Полірування глянцю 2-3 етапи", sub: "Глибоке дзеркало без голограм у тунелі", priceText: "15 000 грн", basePrice: 15000, defaultPostId: "box1" },
      { id: "nappa", label: "Реставрація та бар'єр Nappa", sub: "Матова шкіра без сліду деніму й блиску", priceText: "9 500 грн", basePrice: 9500, defaultPostId: "box2" },
      { id: "console", label: "Консоль шпон і Piano Black", sub: "Мікрополірування і плівка 150 мкм", priceText: "4 200 грн", basePrice: 4200, defaultPostId: "box2" },
      { id: "duo", label: "Сімейний дует -12%", sub: "Два авто одночасно у Бокс 1+2", priceText: "31 680 грн", basePrice: 31680, defaultPostId: "box12" }
    ],
    addons: [
      { id: "steam", label: "Озонація й пар +2 600", price: 2600 },
      { id: "alcantara", label: "Кермо алькантара +1 900", price: 1900 },
      { id: "veneer", label: "Догляд шпону +1 500", price: 1500 }
    ],
    posts: [
      { id: "box1", label: "Бокс 1 · Світловий тунель", short: "Бокс 1" },
      { id: "box2", label: "Бокс 2 · Інтер'єр та Nappa", short: "Бокс 2" },
      { id: "box12", label: "Бокс 1+2 · Сімейний дует", short: "Бокс 1+2" }
    ],
    days: [
      { offset: 0, label: "Сьогодні" },
      { offset: 1, label: "Завтра" },
      { offset: 3, label: "П'ятниця" }
    ],
    slots: ["10:30", "14:00", "16:00", "18:00"],
    demoHistory: [
      {
        id: "rm-hist-nappa",
        serviceId: "nappa",
        serviceLabel: "Оновлення бар'єра Nappa",
        postId: "box2",
        postShort: "Бокс 2",
        priceText: "3 800 грн",
        dateNote: "3 місяці тому",
        isSample: true
      },
      {
        id: "rm-hist-inspect",
        serviceId: "inspect",
        serviceLabel: "Контроль блиску 60° у тунелі",
        postId: "box1",
        postShort: "Бокс 1",
        priceText: "0 грн",
        dateNote: "6 місяців тому",
        isSample: true
      }
    ],
    giftSets: [
      { id: "duo_gift", label: "Сімейний дует -12%", price: 31680, desc: "Глянець або Nappa для двох авто в одному вікні" },
      { id: "nappa_spa", label: "Реставрація та бар'єр Nappa", price: 9500, desc: "Чищення, матовий фініш і захист від джинсів" },
      { id: "console_set", label: "Консоль шпон і Piano Black", price: 4200, desc: "Мікрополірування і тонка прозора плівка" },
      { id: "free", label: "Вільний номінал", price: 15000, desc: "Діє 12 місяців на будь-які послуги ательє" }
    ],
    giftDenoms: [5000, 15000, 35000],
    getTransferPayload: getDraftTransfer,
    getPassportSummary: function () {
      var car = getActiveCarLabel();
      var codeEl = $("ppCodeOut");
      var code = codeEl ? codeEl.textContent.trim() : "RM-24-L118";
      return {
        studioName: "Ремісник",
        studioCity: "Дніпро",
        title: car.model + " · Карта мікронів",
        model: car.model,
        plate: car.plate,
        meta: car.plate + " · 118 мкм · 98 GU · Nappa",
        summary: "118 мкм · 98 GU · Nappa",
        refCode: code,
        passportUrl: location.href,
        sectionId: "s-passport"
      };
    },
    onSyncBookForm: syncDraftIntoBookForm,
    onExportCertPng: exportAtelierCertPng,
    onBookingSubmit: function () {
      refreshOwnerPanel();
    }
  });

  /* ================= SYNC #s-book FORM WITH AVENUE OS ================= */
  var bookForm = $("bookForm");
  if (bookForm) {
    bookForm.addEventListener("submit", function () {
      // remisnyk-app.js runs its listener first on the same element; check confirmation state
      var confirmEl = $("bookConfirm");
      if (!confirmEl || confirmEl.hidden) return;
      var saved = null;
      try {
        saved = JSON.parse(localStorage.getItem("remisnyk_demo_booking") || "null");
      } catch (e) {}
      if (!saved) return;
      var appSt = window.RemisnykApp && window.RemisnykApp.getState ? window.RemisnykApp.getState().stage3 : null;
      var dayId = saved.dayId || (appSt && appSt.dayId) || "today";
      var dayOffset = dayId === "tomorrow" ? 1 : (dayId === "friday" ? 3 : 0);
      var postId = (appSt && appSt.boxId) || "box1";
      var carText = String(saved.car || "Porsche Cayenne");
      var parts = carText.split(/\s*[·|,]\s*/);
      var draft = window.__remisnykDraftConfig || {};
      os.recordExternalBooking({
        serviceId: draft.mode === "duo" ? "duo" : "polish",
        carLabel: saved.program || "Огляд під світлом 3200K",
        priceText: saved.totalLabel || "",
        boxId: postId,
        dayOffset: dayOffset,
        slotLabel: (saved.dayLabel || "Сьогодні") + " " + (saved.timeId || "16:00"),
        model: parts[0] || "Porsche Cayenne",
        plate: parts[1] || "",
        contact: saved.phone || ""
      });
      refreshOwnerPanel();
    });
  }

  /* Quick triggers to open overlays from Hero / Footer / Confirmation */
  var heroQuickBookBtn = $("heroQuickBookBtn");
  if (heroQuickBookBtn) {
    heroQuickBookBtn.addEventListener("click", function () {
      os.openQuickBook({ step: 1, useCalc: Boolean(window.__remisnykDraftConfig), trigger: heroQuickBookBtn });
    });
  }
  var footQuickBookBtn = $("footQuickBookBtn");
  if (footQuickBookBtn) {
    footQuickBookBtn.addEventListener("click", function () {
      os.openQuickBook({ step: 1, useCalc: Boolean(window.__remisnykDraftConfig), trigger: footQuickBookBtn });
    });
  }
  var bcOpenGarageBtn = $("bcOpenGarageBtn");
  if (bcOpenGarageBtn) {
    bcOpenGarageBtn.addEventListener("click", function () {
      os.openCabinet("active", bcOpenGarageBtn);
    });
  }
  var openCertFootBtn = $("openCertFootBtn");
  if (openCertFootBtn) {
    // Already wired by AvenueOS.mount, keep focus smooth
  }

  /* ================= DEMO OWNER PULT (#hdrOwnerBtn -> #ownerDialog) ================= */
  var hdrOwnerBtn = $("hdrOwnerBtn");
  var ownerBackdrop = $("ownerBackdrop");
  var ownerDialog = $("ownerDialog");
  var ownerHeading = $("ownerHeading");
  var ownerClose = $("ownerClose");
  var ownerOkBtn = $("ownerOkBtn");
  var ownerTrigger = null;

  function readStoredVisits() {
    try {
      var list = JSON.parse(localStorage.getItem("remisnyk_visits_v1") || "[]");
      return Array.isArray(list) ? list : [];
    } catch (e) {
      return [];
    }
  }

  function refreshOwnerPanel() {
    var board = $("ownerBoxBoard");
    var visits = readStoredVisits().filter(function (v) { return v && v.status === "active"; });
    var box1Active = 0;
    var box2Active = 0;
    var duoActive = 0;
    visits.forEach(function (v) {
      var pid = v.postId || v.boxId || "box1";
      if (pid === "box12") duoActive++;
      else if (pid === "box2") box2Active++;
      else box1Active++;
    });

    var tunnelPct = Math.min(98, 76 + (box1Active + duoActive) * 8);
    var cabinPct = Math.min(98, 62 + (box2Active + duoActive) * 9);
    var repeatCnt = 18 + visits.length;

    if ($("ownerTunnelPct")) $("ownerTunnelPct").textContent = tunnelPct + "%";
    if ($("ownerTunnelBar")) $("ownerTunnelBar").style.transform = "scaleX(" + (tunnelPct / 100).toFixed(2) + ")";
    if ($("ownerCabinPct")) $("ownerCabinPct").textContent = cabinPct + "%";
    if ($("ownerCabinBar")) $("ownerCabinBar").style.transform = "scaleX(" + (cabinPct / 100).toFixed(2) + ")";
    if ($("ownerRepeatCnt")) $("ownerRepeatCnt").textContent = repeatCnt + " авто";
    if ($("ownerActiveTotal")) $("ownerActiveTotal").textContent = (5 + visits.length) + " записів";

    if (board) {
      clearEl(board);
      var rows = [
        {
          name: "Бокс 1 · Світловий тунель",
          status: (box1Active + duoActive) > 0 ? "Бронь у роботі · 16:00" : "Огляд · Porsche Cayenne",
          tag: (box1Active + duoActive) > 0 ? ("+" + (box1Active + duoActive) + " демо") : "Вільний 18:00"
        },
        {
          name: "Бокс 2 · Інтер'єр та Nappa",
          status: (box2Active + duoActive) > 0 ? "Бар'єр Nappa · запис онлайн" : "Фіксація швів · BMW X5",
          tag: (box2Active + duoActive) > 0 ? ("+" + (box2Active + duoActive) + " демо") : "Вільний 14:00"
        },
        {
          name: "Бокс 1+2 · Сімейний дует",
          status: duoActive > 0 ? ("Підтверджено дует (" + duoActive + ")") : "Резерв на п'ятницю -12%",
          tag: duoActive > 0 ? "Активно" : "10:30 вільно"
        }
      ];
      rows.forEach(function (r) {
        var card = mk("div", "owner-box-row");
        var left = mk("div", "owner-box-main");
        left.appendChild(mk("strong", "", r.name));
        left.appendChild(mk("span", "", r.status));
        card.appendChild(left);
        card.appendChild(mk("span", "mv-tag is-demo num", r.tag));
        board.appendChild(card);
      });
    }
  }

  function openOwnerPanel() {
    if (!ownerDialog) return;
    os.closeQuickBook(true);
    os.closeCabinet(true);
    os.closeCertModal(true);
    ownerTrigger = document.activeElement;
    refreshOwnerPanel();
    if (ownerBackdrop) ownerBackdrop.classList.add("is-open");
    ownerDialog.classList.add("is-open");
    ownerDialog.setAttribute("aria-hidden", "false");
    os.syncOverlayChrome();
    if (ownerHeading) ownerHeading.focus({ preventScroll: true });
    if (typeof window.avTrack === "function") window.avTrack("owner_pult_open", "remisnyk");
  }

  function closeOwnerPanel() {
    if (!ownerDialog || !ownerDialog.classList.contains("is-open")) return;
    if (ownerBackdrop) ownerBackdrop.classList.remove("is-open");
    ownerDialog.classList.remove("is-open");
    ownerDialog.setAttribute("aria-hidden", "true");
    os.syncOverlayChrome();
    if (ownerTrigger && typeof ownerTrigger.focus === "function") {
      ownerTrigger.focus({ preventScroll: true });
    }
  }

  if (hdrOwnerBtn) hdrOwnerBtn.addEventListener("click", openOwnerPanel);
  if (ownerClose) ownerClose.addEventListener("click", closeOwnerPanel);
  if (ownerOkBtn) ownerOkBtn.addEventListener("click", closeOwnerPanel);
  if (ownerBackdrop) ownerBackdrop.addEventListener("click", closeOwnerPanel);
  document.addEventListener("keydown", function (ev) {
    if (ev.key === "Escape" && ownerDialog && ownerDialog.classList.contains("is-open")) {
      closeOwnerPanel();
    }
  });

  /* Hide #pwaBanner immediately when scrolled past Hero (scrollY > 120) so it never overlaps H2/CTA/footer */
  var pwaBannerEl = $("pwaBanner");
  var heroSectionEl = $("s-hero");
  var heroOutOfView = false;

  function syncPwaHeroVisibility() {
    var sy = window.scrollY || window.pageYOffset || 0;
    var pastHero = sy > 120 || heroOutOfView;
    if (document.body) document.body.classList.toggle("is-scrolled-past-hero", pastHero);
    if (pwaBannerEl) pwaBannerEl.classList.toggle("is-scrolled-past-hero", pastHero);
  }

  window.addEventListener("scroll", syncPwaHeroVisibility, { passive: true });
  window.addEventListener("resize", syncPwaHeroVisibility, { passive: true });
  window.addEventListener("hashchange", syncPwaHeroVisibility);
  window.addEventListener("load", syncPwaHeroVisibility);

  if ("IntersectionObserver" in window && heroSectionEl) {
    var pwaHeroIo = new IntersectionObserver(function (entries) {
      for (var i = 0; i < entries.length; i++) {
        heroOutOfView = !entries[i].isIntersecting;
      }
      syncPwaHeroVisibility();
    }, { threshold: 0 });
    pwaHeroIo.observe(heroSectionEl);
  }
  syncPwaHeroVisibility();

  /* Register minimal network-first Service Worker */
  if ("serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "127.0.0.1" || location.hostname === "localhost")) {
    window.addEventListener("load", function () {
      navigator.serviceWorker.register("sw.js").catch(function () {});
    });
  }

  refreshOwnerPanel();

  window.RemisnykOS = {
    os: os,
    openOwnerPanel: openOwnerPanel,
    closeOwnerPanel: closeOwnerPanel,
    refreshOwnerPanel: refreshOwnerPanel
  };
})();
