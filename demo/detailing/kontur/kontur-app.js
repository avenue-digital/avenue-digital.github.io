/* КОНТУР · Головний контролер UI (6 щільних екранів, реальний PWA + URL-QR + avTrack + Пульт у модалці)
   0 зовнішніх CDN, лише безпечний DOM API, 0 тире U+2013/U+2014 у видимих текстах. */
(function () {
  "use strict";

  var Core = window.DetailingCore;
  var docEl = document.documentElement;
  var qs = new URLSearchParams(location.search);

  function safeParam(raw, maxLen) {
    if (typeof window.avSafeParam === "function") return window.avSafeParam(raw, maxLen);
    return String(raw == null ? "" : raw).replace(/[\u0000-\u001F\u007F]/g, " ").replace(/\s+/g, " ").trim().slice(0, maxLen || 40);
  }
  function track(ev, val) {
    if (typeof window.avTrack === "function") window.avTrack(ev, val);
  }

  var STUDIO_NAME = safeParam(qs.get("studio") || qs.get("brand") || qs.get("b") || "", 40) || "КОНТУР";
  var STUDIO_CITY = safeParam(qs.get("city") || "", 32);
  var HAS_CUSTOM_BRAND = Boolean(qs.get("studio") || qs.get("brand") || qs.get("b") || STUDIO_CITY);
  var INIT_PLATE = safeParam(qs.get("plate") || "", 12).toUpperCase();
  var INIT_MODEL = safeParam(qs.get("m") || "", 36);

  var THEMES = [
    { id: "graphite", label: "Obsidian Carbon", dot: "linear-gradient(145deg,#28241E 0%,#050506 72%)" },
    { id: "daybox", label: "Atelier Stone", dot: "linear-gradient(145deg,#FAF8F4 0%,#DDD4C5 100%)" },
    { id: "racing", label: "British Racing Deep", dot: "linear-gradient(145deg,#18362B 0%,#060E0B 100%)" },
    { id: "porcelain", label: "Porcelain Gallery", dot: "linear-gradient(145deg,#FFFFFF 0%,#DBD7CE 100%)" },
    { id: "espresso", label: "Saddle Espresso", dot: "linear-gradient(145deg,#CFAF79 0%,#261C17 55%,#0B0807 100%)" }
  ];

  var state = {
    theme: docEl.getAttribute("data-theme") || "graphite",
    paint: docEl.getAttribute("data-paint") || "obsidian",
    labTab: "lamp",
    lampPos: 0.52,
    lampKelvin: 4500,
    hydroMode: 1.0,
    hydroAimX: 0.5,
    hydroAimY: 0.5,
    soundOn: false,
    nowebgl: docEl.getAttribute("data-nowebgl") === "1" ||
      (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) ||
      (navigator.connection && navigator.connection.saveData === true),
    lastPng: { estimate: "", story: "", cert: "" }
  };
  if (state.nowebgl) docEl.classList.add("is-nowebgl");

  var cfg = {
    car: "",
    cls: "sedan",
    finish: "gloss",
    preset: "front",
    selected: new Set(Core.PRESETS.front.zones),
    addons: {},
    scenarioAddons: [],
    activeScenario: "",
    removeOld: false,
    lastCalc: null
  };

  var wState = { cars: 2, visits: 4, highway: false, pmode: "fresh" };
  var irDryOn = true;
  var ambient = null;

  // Defer below-the-fold media hydration until window load (keeps Slow 4G LCP < 1.5s while guaranteeing natW > 0 on click/scroll!)
  var heroImgRef = new Image();
  var hydroImgRef = new Image();
  var deferredHydrated = false;
  function warmSecondaryAssets() {
    if (deferredHydrated) return;
    deferredHydrated = true;
    document.querySelectorAll("img[data-defer-src]").forEach(function (im) {
      var target = im.getAttribute("data-defer-src");
      if (target && im.getAttribute("src") !== target) im.setAttribute("src", target);
    });
    if (!heroImgRef.getAttribute("src")) heroImgRef.src = "assets/hero-1440.webp";
    if (!hydroImgRef.getAttribute("src")) hydroImgRef.src = "assets/hydro-macro-1200.webp";
    var passCard = $("passPreviewCard");
    if (passCard) passCard.classList.add("is-hydrated");
  }
  function ensureImageReady(img, src) {
    warmSecondaryAssets();
    if (!img) return Promise.resolve(null);
    if (!img.getAttribute("src")) img.src = src;
    var ready = (img.complete && img.naturalWidth > 0)
      ? Promise.resolve(img)
      : new Promise(function (resolve) {
          var finish = function () { resolve(img); };
          img.addEventListener("load", finish, { once: true });
          img.addEventListener("error", finish, { once: true });
        });
    return ready.then(function (el) {
      if (el && el.naturalWidth > 0 && typeof el.decode === "function") {
        return el.decode().then(function () { return el; }, function () { return el; });
      }
      return el;
    });
  }
  if (document.readyState === "complete") setTimeout(warmSecondaryAssets, 1200);
  else window.addEventListener("load", function () { setTimeout(warmSecondaryAssets, 1200); }, { once: true });
  document.addEventListener("pointerdown", warmSecondaryAssets, { once: true, passive: true });
  window.addEventListener("scroll", warmSecondaryAssets, { once: true, passive: true });

  // Optional zero-KB Web Audio synthesizer (strictly OFF by default)
  var audioCtx = null;
  function playUiSound(kind) {
    if (!state.soundOn) return;
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      if (!audioCtx) audioCtx = new AC();
      if (audioCtx.state === "suspended") audioCtx.resume();
      var now = audioCtx.currentTime;
      if (kind === "heat") {
        var len = Math.floor(audioCtx.sampleRate * 0.55);
        var buf = audioCtx.createBuffer(1, len, audioCtx.sampleRate);
        var data = buf.getChannelData(0);
        for (var i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * Math.sin((i / len) * Math.PI) * 0.08;
        var src = audioCtx.createBufferSource();
        src.buffer = buf;
        var filt = audioCtx.createBiquadFilter();
        filt.type = "bandpass";
        filt.frequency.value = 1100;
        src.connect(filt); filt.connect(audioCtx.destination);
        src.start(now);
      } else {
        var osc = audioCtx.createOscillator();
        var gain = audioCtx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(520, now);
        osc.frequency.exponentialRampToValueAtTime(220, now + 0.045);
        gain.gain.setValueAtTime(0.05, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.048);
        osc.connect(gain); gain.connect(audioCtx.destination);
        osc.start(now); osc.stop(now + 0.05);
      }
    } catch (e) {}
  }

  function $(id) { return document.getElementById(id); }

  function renderQr(containerId, text) {
    var box = $(containerId);
    if (!box || !window.QRMini) return;
    var svgMarkup = window.QRMini.toSVG(text, { fg: "#0B0D10", bg: "#FFFFFF" });
    var parsed = new DOMParser().parseFromString(svgMarkup, "image/svg+xml");
    var svg = parsed && parsed.documentElement;
    if (svg && svg.nodeName.toLowerCase() === "svg") {
      while (box.firstChild) box.removeChild(box.firstChild);
      box.appendChild(document.importNode(svg, true));
    }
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
        if (statusEl) statusEl.textContent = okMsg;
      } catch (e) {
        if (statusEl) statusEl.textContent = txt;
      }
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(txt).then(function () {
        if (statusEl) statusEl.textContent = okMsg;
      }, fallback);
    } else fallback();
  }

  // Apply custom branding (?studio=, ?city=)
  if (HAS_CUSTOM_BRAND) {
    $("hdrBrandName").textContent = STUDIO_NAME;
    $("heroStampText").textContent = STUDIO_NAME + " · Ательє захисту кузова" + (STUDIO_CITY ? " · " + STUDIO_CITY : "");
    $("passStudioLabel").textContent = STUDIO_NAME + (STUDIO_CITY ? " · " + STUDIO_CITY : "") + " · Паспорт авто";
    $("footerCopy").textContent = STUDIO_NAME + (STUDIO_CITY ? " (" + STUDIO_CITY + ")" : "") + " · Демо-сайт детейлінг-студії · 0 зовнішніх CDN";
    document.title = STUDIO_NAME + " · Захист ЛФП і PPF";
  }

  // Dynamic --bench-h via ResizeObserver so bench-bar NEVER overlaps .hdr at 360/375/768/1440
  var benchEl = $("benchBar");
  function syncBenchHeight() {
    if (!docEl.classList.contains("has-bench") || !benchEl) {
      docEl.style.setProperty("--bench-h", "0px");
      return;
    }
    var h = Math.ceil(benchEl.getBoundingClientRect().height);
    if (h > 0) docEl.style.setProperty("--bench-h", h + "px");
  }
  syncBenchHeight();
  if ("ResizeObserver" in window && benchEl) {
    new ResizeObserver(syncBenchHeight).observe(benchEl);
  }

  /* ================= 1. Themes (desktop inline + mobile drawer) ================= */
  var swatchesEl = $("themeSwatches");
  var palDrawer = $("paletteDrawer");
  var palPopBtn = $("palettePopBtn");
  var palPopDot = $("palettePopDot");

  function makeSwatchBtn(t) {
    var b = document.createElement("button");
    b.type = "button";
    b.className = "swatch-btn";
    b.title = t.label;
    b.setAttribute("aria-label", "Тема: " + t.label);
    b.setAttribute("aria-pressed", String(t.id === state.theme));
    var dot = document.createElement("span");
    dot.className = "swatch-dot";
    dot.style.background = t.dot;
    b.appendChild(dot);
    b.addEventListener("click", function (ev) {
      setTheme(t.id, ev);
      closePaletteDrawer();
    });
    return b;
  }
  function renderThemeSwatches() {
    while (swatchesEl.firstChild) swatchesEl.removeChild(swatchesEl.firstChild);
    while (palDrawer.firstChild) palDrawer.removeChild(palDrawer.firstChild);
    THEMES.forEach(function (t) {
      swatchesEl.appendChild(makeSwatchBtn(t));
      palDrawer.appendChild(makeSwatchBtn(t));
    });
    syncPaletteDot();
  }
  function syncPaletteDot() {
    var cur = THEMES.filter(function (x) { return x.id === state.theme; })[0] || THEMES[0];
    if (palPopDot) palPopDot.style.background = cur.dot;
    [swatchesEl, palDrawer].forEach(function (wrap) {
      wrap.querySelectorAll(".swatch-btn").forEach(function (b, i) {
        b.setAttribute("aria-pressed", String(THEMES[i].id === state.theme));
      });
    });
  }
  function closePaletteDrawer() {
    palDrawer.classList.remove("is-open");
    palPopBtn.setAttribute("aria-expanded", "false");
  }
  palPopBtn.addEventListener("click", function (e) {
    e.stopPropagation();
    var open = palDrawer.classList.toggle("is-open");
    palPopBtn.setAttribute("aria-expanded", String(open));
  });
  document.addEventListener("click", function (e) {
    if (palDrawer.classList.contains("is-open") && !palDrawer.contains(e.target) && e.target !== palPopBtn && !palPopBtn.contains(e.target)) {
      closePaletteDrawer();
    }
  });
  function applyThemeImmediate(themeId) {
    state.theme = themeId;
    docEl.setAttribute("data-theme", state.theme);
    try { localStorage.setItem("kontur_theme", state.theme); } catch (e) {}
    var metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      var bgMap = { graphite: "#050506", daybox: "#F4F0E8", racing: "#060E0B", porcelain: "#F7F6F2", espresso: "#0B0807" };
      metaTheme.setAttribute("content", bgMap[themeId] || "#050506");
    }
    syncPaletteDot();
    if (ambient) ambient.setTheme(themeId);
    updateAdaptiveChrome();
  }
  function setTheme(id, ev) {
    var ok = THEMES.some(function (t) { return t.id === id; });
    var nextId = ok ? id : "graphite";
    var useIris = !reducedMotion && typeof document.startViewTransition === "function" && ev && typeof ev.clientX === "number";
    if (useIris && nextId !== state.theme) {
      var cx = ev.clientX;
      var cy = ev.clientY;
      var maxR = Math.hypot(Math.max(cx, window.innerWidth - cx), Math.max(cy, window.innerHeight - cy));
      var vt = document.startViewTransition(function () { applyThemeImmediate(nextId); });
      if (vt && vt.ready && typeof vt.ready.then === "function") {
        vt.ready.then(function () {
          try {
            docEl.animate(
              {
                clipPath: [
                  "circle(0px at " + cx + "px " + cy + "px)",
                  "circle(" + Math.ceil(maxR) + "px at " + cx + "px " + cy + "px)"
                ]
              },
              {
                duration: 540,
                easing: "cubic-bezier(0.22, 1, 0.36, 1)",
                pseudoElement: "::view-transition-new(root)"
              }
            );
          } catch (e) {}
        }).catch(function () {});
      }
    } else {
      applyThemeImmediate(nextId);
    }
    playUiSound("click");
    track("theme_toggle", nextId);
  }

  /* ================= 2. Paint Swatches ================= */
  var paintWrap = $("paintSwatches");
  function renderPaintSwatches() {
    while (paintWrap.firstChild) paintWrap.removeChild(paintWrap.firstChild);
    Core.PAINTS.forEach(function (p) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "paint-btn";
      b.title = p.name;
      b.setAttribute("aria-label", "Колір авто: " + p.name);
      b.setAttribute("aria-pressed", String(p.id === state.paint));
      var dot = document.createElement("span");
      dot.className = "paint-dot";
      dot.style.background = p.dot;
      b.appendChild(dot);
      b.addEventListener("click", function () { setPaint(p.id); });
      paintWrap.appendChild(b);
    });
  }
  function hexLum(hex) {
    var h = String(hex || "#111418").replace("#", "");
    if (h.length !== 6) return 0.1;
    var r = parseInt(h.slice(0, 2), 16) / 255;
    var g = parseInt(h.slice(2, 4), 16) / 255;
    var b = parseInt(h.slice(4, 6), 16) / 255;
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  }
  function setPaint(id) {
    var ok = Core.PAINTS.some(function (p) { return p.id === id; });
    state.paint = ok ? id : "obsidian";
    docEl.setAttribute("data-paint", state.paint);
    var p = Core.getPaint(state.paint);
    $("paintNameOut").textContent = p.name;
    $("bookPaintOut").textContent = p.name;
    docEl.style.setProperty("--car-base", p.hex);
    var isLightCar = hexLum(p.hex) > 0.48;
    docEl.style.setProperty("--car-lbl", isLightCar ? "#0B0B0C" : "#F4EFE6");
    docEl.style.setProperty("--car-lbl-halo", isLightCar ? "rgba(255,255,255,0.72)" : "rgba(5,5,6,0.82)");
    var fbBg = $("fbHydroBg");
    if (fbBg) fbBg.setAttribute("fill", p.hex);
    paintWrap.querySelectorAll(".paint-btn").forEach(function (b, i) {
      b.setAttribute("aria-pressed", String(Core.PAINTS[i].id === state.paint));
    });
    if (scenes) {
      scenes.drawSelfHeal();
      scenes.wake();
    }
  }

  /* ================= 3. Adaptive Chrome + Smooth-Scroll + Pinned Hero + Manifesto + Curtains ================= */
  var hdrEl = $("siteHdr");
  var heroEl = $("s-hero");
  var heroTrackEl = $("heroTrack");
  var mobNavEl = $("mobNav");
  var mobIndEl = $("mobIndicator");
  var mobLinks = Array.prototype.slice.call(mobNavEl.querySelectorAll(".mob-item"));
  var revealStages = Array.prototype.slice.call(document.querySelectorAll("[data-cinema-reveal]"));
  var curtainStages = Array.prototype.slice.call(document.querySelectorAll("[data-curtain]"));
  var parallaxStages = Array.prototype.slice.call(document.querySelectorAll(".cinema-stage"));
  var manifestoSec = $("s-manifesto");
  var manifestoWords = manifestoSec ? Array.prototype.slice.call(manifestoSec.querySelectorAll(".mf-word")) : [];
  var manifestoProgress = 0;
  var reducedMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var scrollRaf = 0;
  var spySections = [
    { id: "s-hero", idx: 0 },
    { id: "s-manifesto", idx: 0 },
    { id: "s-lab", idx: 0 },
    { id: "s-config", idx: 1 },
    { id: "s-act", idx: 2 },
    { id: "s-wash", idx: 3 },
    { id: "s-passport", idx: 3 },
    { id: "s-book", idx: 4 }
  ];

  // Lenis-style inertial wheel smooth-scroll (desktop pointer: fine only, strict idle-sleep!)
  var smoothCurrent = window.scrollY || 0;
  var smoothTarget = smoothCurrent;
  var smoothLastEmitted = smoothCurrent;
  var smoothRaf = 0;
  var smoothEnabled = !reducedMotion && Boolean(window.matchMedia && window.matchMedia("(pointer: fine)").matches);
  var smoothSyncing = false;

  function canInnerScroll(el, deltaY) {
    var node = el;
    while (node && node !== document.body && node !== document.documentElement) {
      if (node.tagName === "TEXTAREA" || node.tagName === "SELECT" || node.hasAttribute("data-lenis-prevent")) return true;
      var cs = window.getComputedStyle(node);
      if ((cs.overflowY === "auto" || cs.overflowY === "scroll") && node.scrollHeight > node.clientHeight + 2) {
        if ((deltaY < 0 && node.scrollTop > 0) || (deltaY > 0 && node.scrollTop + node.clientHeight < node.scrollHeight - 1)) {
          return true;
        }
      }
      node = node.parentElement;
    }
    return false;
  }

  function smoothTick() {
    smoothRaf = 0;
    var actualY = window.scrollY || 0;
    if (Math.abs(actualY - smoothLastEmitted) > 8) {
      smoothCurrent = actualY;
      smoothTarget = actualY;
      smoothLastEmitted = actualY;
      updateAdaptiveChrome();
      return;
    }
    var diff = smoothTarget - smoothCurrent;
    if (Math.abs(diff) < 0.35) {
      smoothCurrent = smoothTarget;
      smoothSyncing = true;
      window.scrollTo(0, Math.round(smoothCurrent));
      smoothLastEmitted = Math.round(smoothCurrent);
      smoothSyncing = false;
      updateAdaptiveChrome();
      return;
    }
    smoothCurrent += diff * 0.11;
    smoothSyncing = true;
    var nextY = Math.round(smoothCurrent);
    window.scrollTo(0, nextY);
    smoothLastEmitted = nextY;
    smoothSyncing = false;
    updateAdaptiveChrome();
    smoothRaf = requestAnimationFrame(smoothTick);
  }

  function smoothScrollTo(y) {
    var maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
    smoothCurrent = window.scrollY || 0;
    smoothLastEmitted = smoothCurrent;
    smoothTarget = Math.max(0, Math.min(maxScroll, y));
    if (!smoothEnabled) {
      try { window.scrollTo({ top: smoothTarget, behavior: "smooth" }); } catch (e) { window.scrollTo(0, smoothTarget); }
      return;
    }
    if (!smoothRaf) smoothRaf = requestAnimationFrame(smoothTick);
  }

  if (smoothEnabled) {
    window.addEventListener("wheel", function (e) {
      if (e.ctrlKey || e.metaKey || e.shiftKey) return;
      if (document.body.classList.contains("has-drawer-open")) return;
      var b2b = $("b2bDialog");
      if (b2b && b2b.open) return;
      if (canInnerScroll(e.target, e.deltaY)) return;
      e.preventDefault();
      var maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
      if (!smoothRaf) {
        smoothCurrent = window.scrollY || 0;
        smoothLastEmitted = smoothCurrent;
        smoothTarget = smoothCurrent;
      }
      smoothTarget = Math.max(0, Math.min(maxScroll, smoothTarget + e.deltaY));
      if (!smoothRaf) smoothRaf = requestAnimationFrame(smoothTick);
    }, { passive: false });

    window.addEventListener("scroll", function () {
      var curY = window.scrollY || 0;
      if (!smoothSyncing && Math.abs(curY - smoothLastEmitted) > 8) {
        if (smoothRaf) { cancelAnimationFrame(smoothRaf); smoothRaf = 0; }
        smoothCurrent = curY;
        smoothTarget = curY;
        smoothLastEmitted = curY;
      }
    }, { passive: true });

    window.addEventListener("keydown", function (e) {
      if (/ArrowDown|ArrowUp|PageDown|PageUp|Home|End| /.test(e.key) && smoothRaf) {
        cancelAnimationFrame(smoothRaf);
        smoothRaf = 0;
        smoothCurrent = window.scrollY || 0;
        smoothTarget = smoothCurrent;
      }
    }, { passive: true });

    document.addEventListener("click", function (e) {
      var a = e.target && e.target.closest ? e.target.closest('a[href^="#"]') : null;
      if (!a || e.defaultPrevented) return;
      var href = a.getAttribute("href");
      if (!href || href === "#" || href.length < 2) return;
      var target = document.getElementById(href.slice(1));
      if (!target) return;
      e.preventDefault();
      var offset = target.id === "s-hero" ? 0 : Math.max(0, target.getBoundingClientRect().top + (window.scrollY || 0) - (hdrEl ? hdrEl.offsetHeight : 62));
      smoothScrollTo(offset);
    });
  }

  function setMobActive(idx) {
    mobLinks.forEach(function (a, i) { a.classList.toggle("is-active", i === idx); });
    mobIndEl.style.transform = "translateX(" + (idx * 100) + "%)";
  }

  function updateCinemaScroll() {
    scrollRaf = 0;
    var sy = window.scrollY || 0;
    var vh = window.innerHeight || 900;
    var docH = document.documentElement.scrollHeight;
    var maxScroll = Math.max(1, docH - vh);
    docEl.style.setProperty("--scroll-p", Math.max(0, Math.min(1, sy / maxScroll)).toFixed(4));

    if (!reducedMotion) {
      var heroP = 0;
      if (heroTrackEl && window.innerWidth >= 760) {
        var tr = heroTrackEl.getBoundingClientRect();
        var span = Math.max(1, tr.height - vh);
        heroP = Math.max(0, Math.min(1, -tr.top / span));
      } else {
        var hr0 = heroEl.getBoundingClientRect();
        heroP = Math.max(0, Math.min(1, -hr0.top / Math.max(1, hr0.height)));
      }
      heroEl.style.setProperty("--hero-p", heroP.toFixed(4));
      if (scenes && typeof scenes.setHeroScroll === "function") scenes.setHeroScroll(heroP);

      // Scroll-scrubbed Manifesto words lighting up 0.16 -> 1.0
      if (manifestoSec && manifestoWords.length) {
        var mr = manifestoSec.getBoundingClientRect();
        var mp = Math.max(0, Math.min(1, (vh * 0.86 - mr.top) / Math.max(1, vh * 0.62 + mr.height * 0.25)));
        manifestoProgress = mp;
        var count = manifestoWords.length;
        for (var wi = 0; wi < count; wi++) {
          var start = (wi / count) * 0.78;
          var end = start + 0.26;
          var local = Math.max(0, Math.min(1, (mp - start) / (end - start)));
          var op = 0.16 + local * 0.84;
          var lift = (1 - local) * 7;
          manifestoWords[wi].style.opacity = op.toFixed(3);
          manifestoWords[wi].style.transform = "translate3d(0," + lift.toFixed(1) + "px,0)";
        }
      }

      var isDesk = window.innerWidth >= 760;
      if (isDesk) {
        for (var rs = 0; rs < revealStages.length; rs++) {
          var stEl = revealStages[rs];
          var sr = stEl.getBoundingClientRect();
          if (sr.bottom < -120 || sr.top > vh + 120) continue;
          var enter = (vh * 1.02 - sr.top) / (vh * 0.62);
          var rv = Math.max(0, Math.min(1, enter));
          var eased = 1 - Math.pow(1 - rv, 3);
          stEl.style.setProperty("--reveal", eased.toFixed(3));
        }
        // Clip-path curtain reveals on big photo scenes (inset 6% 4% -> 0%)
        for (var ci = 0; ci < curtainStages.length; ci++) {
          var cEl = curtainStages[ci];
          var cr = cEl.getBoundingClientRect();
          if (cr.bottom < -100 || cr.top > vh + 100) continue;
          var cp = Math.max(0, Math.min(1, (vh * 0.96 - cr.top) / (vh * 0.56)));
          var cEase = 1 - Math.pow(1 - cp, 3);
          cEl.style.setProperty("--curtain-p", cEase.toFixed(3));
        }
      }
      for (var ps = 0; ps < parallaxStages.length; ps++) {
        var pEl = parallaxStages[ps];
        var pr = pEl.getBoundingClientRect();
        if (pr.bottom < -80 || pr.top > vh + 80) continue;
        var mid = (pr.top + pr.height * 0.5 - vh * 0.5) / vh;
        var py = Math.max(-18, Math.min(18, -mid * 28));
        pEl.style.setProperty("--stage-py", py.toFixed(1) + "px");
      }
    }
  }

  function scheduleCinemaScroll() {
    if (!scrollRaf) scrollRaf = requestAnimationFrame(updateCinemaScroll);
  }

  function updateAdaptiveChrome() {
    var sy = window.scrollY || 0;
    var r = (heroTrackEl && window.innerWidth >= 760 ? heroTrackEl : heroEl).getBoundingClientRect();
    var overHero = r.bottom > hdrEl.offsetHeight + 10;
    hdrEl.classList.toggle("is-over-hero", overHero && sy <= 40);
    hdrEl.classList.toggle("is-on-dark", overHero && sy > 40);

    var botY = window.innerHeight - 28;
    mobNavEl.classList.toggle("is-on-dark", r.top < botY && r.bottom > botY);

    if (sy < 40) { setMobActive(0); scheduleCinemaScroll(); return; }
    var docH = document.documentElement.scrollHeight;
    if (sy + window.innerHeight >= docH - 60) { setMobActive(4); scheduleCinemaScroll(); return; }
    var probe = window.innerHeight * 0.36;
    var bestIdx = 0;
    for (var i = 0; i < spySections.length; i++) {
      var el = $(spySections[i].id);
      if (!el) continue;
      if (el.getBoundingClientRect().top <= probe) bestIdx = spySections[i].idx;
    }
    setMobActive(bestIdx);
    scheduleCinemaScroll();
  }
  window.addEventListener("scroll", updateAdaptiveChrome, { passive: true });
  window.addEventListener("resize", function () {
    syncBenchHeight();
    updateAdaptiveChrome();
    syncAllSpringSegs(true);
    if (scenes) scenes.resize();
  });

  heroEl.addEventListener("pointermove", function (e) {
    if (e.pointerType !== "mouse") return;
    var r = heroEl.getBoundingClientRect();
    var nx = Math.max(0, Math.min(1, (e.clientX - r.left) / Math.max(1, r.width)));
    var ny = Math.max(0, Math.min(1, (e.clientY - r.top) / Math.max(1, r.height)));
    heroEl.style.setProperty("--mx", (nx * 100).toFixed(1) + "%");
    heroEl.style.setProperty("--my", (ny * 100).toFixed(1) + "%");
    if (scenes && typeof scenes.setHeroPointer === "function") scenes.setHeroPointer(nx, ny);
  }, { passive: true });

  // 3D Perspective Tilt + Specular Lacquer Glint on Configurator Cards & 3D Titanium Passport Card
  if (!reducedMotion && window.matchMedia && window.matchMedia("(pointer: fine)").matches) {
    function bindTiltCard(el, maxDeg) {
      if (!el) return;
      el.addEventListener("pointermove", function (e) {
        if (e.pointerType !== "mouse") return;
        var r = el.getBoundingClientRect();
        var nx = (e.clientX - r.left) / Math.max(1, r.width);
        var ny = (e.clientY - r.top) / Math.max(1, r.height);
        var ry = (nx - 0.5) * maxDeg * 2;
        var rx = (0.5 - ny) * maxDeg * 2;
        el.style.setProperty("--tilt-x", rx.toFixed(2) + "deg");
        el.style.setProperty("--tilt-y", ry.toFixed(2) + "deg");
        el.style.setProperty("--glint-x", (nx * 100).toFixed(1) + "%");
        el.style.setProperty("--glint-y", (ny * 100).toFixed(1) + "%");
        el.classList.add("is-tilting");
      }, { passive: true });
      el.addEventListener("pointerleave", function () {
        el.style.setProperty("--tilt-x", "0deg");
        el.style.setProperty("--tilt-y", "0deg");
        el.classList.remove("is-tilting");
      });
    }
    document.querySelectorAll(".cfg-media-card").forEach(function (card) { bindTiltCard(card, 5.5); });
    bindTiltCard($("passPreviewCard"), 7.0);
  }

  // Magnetic pull (+-5px) on Hero primary CTA (desktop fine pointer only)
  var heroPrimaryCta = document.querySelector(".btn-hero-primary");
  if (heroPrimaryCta && !reducedMotion && window.matchMedia && window.matchMedia("(pointer: fine)").matches) {
    heroPrimaryCta.addEventListener("pointermove", function (e) {
      var r = heroPrimaryCta.getBoundingClientRect();
      var dx = ((e.clientX - (r.left + r.width / 2)) / Math.max(1, r.width / 2)) * 5;
      var dy = ((e.clientY - (r.top + r.height / 2)) / Math.max(1, r.height / 2)) * 5;
      heroPrimaryCta.style.setProperty("--mag-x", dx.toFixed(1) + "px");
      heroPrimaryCta.style.setProperty("--mag-y", dy.toFixed(1) + "px");
    }, { passive: true });
    heroPrimaryCta.addEventListener("pointerleave", function () {
      heroPrimaryCta.style.setProperty("--mag-x", "0px");
      heroPrimaryCta.style.setProperty("--mag-y", "0px");
    });
  }

  // Specular lacquer sheen (--px, --py) on premium surfaces
  document.querySelectorAll(".cfg-media-card, .trust-item, .summary-panel, .btn-primary, .btn-hero-primary, .addon-btn, .router-btn").forEach(function (el) {
    el.classList.add("sheen-surface");
  });
  document.addEventListener("pointermove", function (e) {
    if (e.pointerType !== "mouse") return;
    var t = e.target && e.target.closest ? e.target.closest(".sheen-surface") : null;
    if (!t) return;
    var r = t.getBoundingClientRect();
    t.style.setProperty("--px", (e.clientX - r.left).toFixed(0) + "px");
    t.style.setProperty("--py", (e.clientY - r.top).toFixed(0) + "px");
  }, { passive: true });

  // Spring Sliding Thumb for ALL .seg controls (2D translate3d for wrapped rows!)
  var springSegs = [];
  function syncSpringSeg(seg, instant) {
    if (!seg) return;
    var thumb = seg._thumb;
    if (!thumb) return;
    var active = seg.querySelector('.seg-btn[aria-selected="true"], .seg-btn[aria-pressed="true"]');
    if (!active || active.offsetWidth === 0 || active.offsetHeight === 0) {
      thumb.style.opacity = "0";
      return;
    }
    if (instant || reducedMotion) thumb.classList.add("is-instant");
    thumb.style.opacity = "1";
    thumb.style.width = active.offsetWidth + "px";
    thumb.style.height = active.offsetHeight + "px";
    thumb.style.transform = "translate3d(" + active.offsetLeft + "px," + active.offsetTop + "px,0)";
    if (instant || reducedMotion) {
      void thumb.offsetWidth;
      thumb.classList.remove("is-instant");
    }
  }
  function syncAllSpringSegs(instant) {
    springSegs.forEach(function (s) { syncSpringSeg(s, instant); });
  }
  function initSpringSegs() {
    var segRo = ("ResizeObserver" in window) ? new ResizeObserver(function (entries) {
      entries.forEach(function (ent) { syncSpringSeg(ent.target, true); });
    }) : null;
    document.querySelectorAll(".seg").forEach(function (seg) {
      if (seg._thumb) return;
      var thumb = document.createElement("span");
      thumb.className = "seg-thumb";
      thumb.setAttribute("aria-hidden", "true");
      seg.insertBefore(thumb, seg.firstChild);
      seg._thumb = thumb;
      seg.classList.add("has-thumb");
      springSegs.push(seg);
      if (segRo) segRo.observe(seg);
      syncSpringSeg(seg, true);
    });
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(function () { syncAllSpringSegs(true); });
    }
  }

  // Rolling Numeric Odometer (380ms easeOutExpo, auto-stops -> odoRaf = 0!)
  var odoState = {};
  var odoRaf = 0;
  function odoSet(id, vals, formatFn, instant) {
    var el = $(id);
    if (!el) return;
    var prev = odoState[id];
    if (instant || reducedMotion || !prev || prev.target.length !== vals.length) {
      odoState[id] = { el: el, from: vals.slice(), cur: vals.slice(), target: vals.slice(), start: 0, fmt: formatFn, done: true };
      el.textContent = formatFn(vals);
      return;
    }
    var changed = vals.some(function (v, i) { return Math.round(v) !== Math.round(prev.cur[i]); });
    if (!changed) return;
    prev.from = prev.cur.slice();
    prev.target = vals.slice();
    prev.start = performance.now();
    prev.fmt = formatFn;
    prev.done = false;
    if (!odoRaf) odoRaf = requestAnimationFrame(odoTick);
  }
  function odoTick(now) {
    odoRaf = 0;
    var anyActive = false;
    Object.keys(odoState).forEach(function (k) {
      var o = odoState[k];
      if (o.done) return;
      var t = Math.min(1, (now - o.start) / 380);
      var ease = t === 1 ? 1 : (1 - Math.pow(2, -10 * t));
      o.cur = o.target.map(function (tv, i) { return o.from[i] + (tv - o.from[i]) * ease; });
      o.el.textContent = o.fmt(o.cur.map(Math.round));
      if (t >= 1) {
        o.cur = o.target.slice();
        o.done = true;
      } else {
        anyActive = true;
      }
    });
    if (anyActive) odoRaf = requestAnimationFrame(odoTick);
  }

  // One-shot Section & Card Scroll-Reveal (IO, instant fallback if reduced motion)
  function initScrollReveal() {
    var targets = document.querySelectorAll(
      ".section-head, .step-row, .tech-step, .trust-item, .summary-panel, .act-diagram, .cmp-table-wrap, .sub-card, .pass-preview"
    );
    var staggerCounters = new WeakMap();
    targets.forEach(function (el) {
      el.classList.add("rv");
      var par = el.parentElement;
      if (par && (el.classList.contains("tech-step") || el.classList.contains("trust-item") || el.classList.contains("step-row"))) {
        var idx = staggerCounters.get(par) || 0;
        el.style.setProperty("--d", Math.min(idx * 65, 360) + "ms");
        staggerCounters.set(par, idx + 1);
      }
    });
    if (reducedMotion || !("IntersectionObserver" in window)) {
      targets.forEach(function (el) { el.classList.add("is-in"); });
      return;
    }
    var rIo = new IntersectionObserver(function (entries) {
      entries.forEach(function (ent) {
        if (ent.isIntersecting) {
          ent.target.classList.add("is-in");
          rIo.unobserve(ent.target);
        }
      });
    }, { threshold: 0.06, rootMargin: "0px 0px -24px 0px" });
    targets.forEach(function (el) {
      var r = el.getBoundingClientRect();
      if (r.top < window.innerHeight * 0.96) el.classList.add("is-in");
      else rIo.observe(el);
    });
  }

  document.addEventListener("focusin", function (e) {
    if (e.target && /^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName) && e.target.type !== "range") {
      mobNavEl.classList.add("is-hidden");
    }
  });
  document.addEventListener("focusout", function () { mobNavEl.classList.remove("is-hidden"); });

  /* ================= 4. Scenes Engine ================= */
  var lampDivider = $("lampDivider");
  var lampHandle = $("lampHandle");
  var lampFbAfterImg = $("lampFbAfterImg");
  var lampRange = $("lampRange");
  var lampPct = $("lampPct");
  var scenes = window.KonturScenes.create(function () { return state; }, playUiSound, function (splitPos) {
    var pct = splitPos * 100;
    if (lampDivider) lampDivider.style.left = pct.toFixed(2) + "%";
    if (lampHandle) lampHandle.style.left = pct.toFixed(2) + "%";
    if (lampFbAfterImg) lampFbAfterImg.style.clipPath = "inset(0 0 0 " + pct.toFixed(2) + "%)";
    if (lampPct) lampPct.textContent = "Щілина " + Math.round(pct) + "%";
  });
  ambient = window.KonturAmbient ? window.KonturAmbient.create({
    theme: state.theme,
    kelvin: state.lampKelvin,
    reducedMotion: reducedMotion
  }) : null;

  /* ================= 5. Optical Lab (3-Tab Hub) ================= */
  var KELVIN_INFO = {
    3000: "Тепле світло (3000K): добре видно дрібні сліди від ганчірки та межі плівки.",
    4500: "Нейтральне світло (4500K): чесний відтінок фарби, без спотворень.",
    6500: "Холодне денне світло (6500K): одразу проявляє дрібну павутинку після щіток."
  };
  var lampStage = $("lampStage");
  var lampFbTint = $("lampFbTint");
  var lampHint = $("lampHint");
  var hydroHint = $("hydroHint");
  var healHint = $("healHint");

  function applyLampUI(syncVisualNow) {
    var pct = Math.round(state.lampPos * 100);
    lampRange.value = String(pct);
    if (syncVisualNow || state.nowebgl) {
      lampDivider.style.left = pct + "%";
      lampHandle.style.left = pct + "%";
      lampPct.textContent = "Щілина " + pct + "%";
      lampFbAfterImg.style.clipPath = "inset(0 0 0 " + pct + "%)";
    }
    var glow = state.lampKelvin === 3000
      ? "rgba(255, 190, 108, 0.72)"
      : state.lampKelvin === 6500 ? "rgba(210, 228, 248, 0.74)" : "rgba(244, 239, 230, 0.62)";
    var core = state.lampKelvin === 3000 ? "#FFD7A3" : (state.lampKelvin === 6500 ? "#E4EFFA" : "#FAF7F2");
    lampStage.style.setProperty("--lamp-glow", glow);
    lampStage.style.setProperty("--lamp-core", core);
    lampFbTint.style.background = state.lampKelvin === 3000
      ? "rgba(235, 185, 120, 0.25)"
      : state.lampKelvin === 6500 ? "rgba(206, 222, 240, 0.22)" : "rgba(226, 220, 208, 0.14)";
    $("kelvinDesc").textContent = KELVIN_INFO[state.lampKelvin];
    document.querySelectorAll("[data-kelvin]").forEach(function (b) {
      b.setAttribute("aria-pressed", String(Number(b.getAttribute("data-kelvin")) === state.lampKelvin));
    });
    if (ambient) ambient.setKelvin(state.lampKelvin);
    syncAllSpringSegs(false);
  }
  document.querySelectorAll("[data-kelvin]").forEach(function (b) {
    b.addEventListener("click", function () {
      state.lampKelvin = Number(b.getAttribute("data-kelvin"));
      applyLampUI(false);
      scenes.wake();
      playUiSound("click");
    });
  });
  lampRange.addEventListener("input", function () {
    state.lampPos = Math.max(0.08, Math.min(0.92, Number(lampRange.value) / 100));
    if (lampHint) lampHint.classList.add("is-dismissed");
    applyLampUI(true);
    scenes.wake();
  });
  var lampDrag = false;
  function moveLamp(e) {
    var r = lampStage.getBoundingClientRect();
    state.lampPos = Math.max(0.06, Math.min(0.94, (e.clientX - r.left) / Math.max(1, r.width)));
    if (lampHint) lampHint.classList.add("is-dismissed");
    applyLampUI(false);
    scenes.wake();
  }
  lampStage.addEventListener("pointerdown", function (e) { lampDrag = true; lampStage.setPointerCapture(e.pointerId); moveLamp(e); });
  lampStage.addEventListener("pointermove", function (e) {
    // Follow cursor smoothly on hover even without holding button (desktop cinema feel!)
    if (lampDrag || e.pointerType === "mouse") moveLamp(e);
  });
  lampStage.addEventListener("pointerup", function () { lampDrag = false; });
  lampStage.addEventListener("pointercancel", function () { lampDrag = false; });

  function applyHydroUI() {
    var cer = state.hydroMode >= 0.5;
    $("hydroAngleBadge").textContent = cer ? "110°" : "35°";
    $("hydroModeBadge").textContent = cer ? "Кераміка · краплі 110°" : "Без захисту · плівка 35°";
    $("hydroDesc").textContent = cer
      ? "Проведіть по панелі: краплі згортаються в кульки, розлітаються від повітря і залишають кузов сухішим."
      : "Без покриття вода липне розводами й утримує дорожній бруд і сіль.";
    var d35 = $("fbDrop35"), d110 = $("fbDrop110");
    if (d35 && d110) { d35.setAttribute("opacity", cer ? "0.3" : "1"); d110.setAttribute("opacity", cer ? "1" : "0.3"); }
    document.querySelectorAll("[data-hydro]").forEach(function (b) {
      b.setAttribute("aria-pressed", String((b.getAttribute("data-hydro") === "ceramic") === cer));
    });
    syncAllSpringSegs(false);
  }
  document.querySelectorAll("[data-hydro]").forEach(function (b) {
    b.addEventListener("click", function () {
      state.hydroMode = b.getAttribute("data-hydro") === "ceramic" ? 1.0 : 0.0;
      applyHydroUI();
      scenes.wake(true);
      playUiSound("click");
    });
  });
  var hydroStage = $("hydroStage");
  hydroStage.addEventListener("pointermove", function (e) {
    var r = hydroStage.getBoundingClientRect();
    state.hydroAimX = Math.max(0, Math.min(1, (e.clientX - r.left) / Math.max(1, r.width)));
    state.hydroAimY = Math.max(0, Math.min(1, (e.clientY - r.top) / Math.max(1, r.height)));
    if (hydroHint) hydroHint.classList.add("is-dismissed");
    scenes.wake(true);
  });

  function setLabTab(tab) {
    var t = (tab === "hydro" || tab === "heal") ? tab : "lamp";
    state.labTab = t;
    $("labLampPanel").classList.toggle("is-active", t === "lamp");
    $("labHydroPanel").classList.toggle("is-active", t === "hydro");
    $("labHealPanel").classList.toggle("is-active", t === "heal");
    document.querySelectorAll("#labTabs [data-lab]").forEach(function (b) {
      b.setAttribute("aria-selected", String(b.getAttribute("data-lab") === t));
    });
    syncAllSpringSegs(false);
    scenes.resize();
    if (t === "heal") scenes.drawSelfHeal();
    else scenes.wake(t === "hydro");
    scheduleCinemaScroll();
    track("lab_tab", t);
  }
  document.querySelectorAll("#labTabs [data-lab]").forEach(function (b) {
    b.addEventListener("click", function () { setLabTab(b.getAttribute("data-lab")); });
  });
  $("heatBtn").addEventListener("click", function () {
    if (healHint) healHint.classList.add("is-dismissed");
    scenes.triggerHeal();
    track("self_heal_run", "heat");
  });
  $("addScratchBtn").addEventListener("click", function () {
    if (healHint) healHint.classList.add("is-dismissed");
    scenes.addScratch();
  });
  if ($("irBeamToggle")) {
    $("irBeamToggle").addEventListener("click", function () {
      var next = this.getAttribute("aria-pressed") !== "true";
      this.setAttribute("aria-pressed", String(next));
      this.textContent = next ? "ІК-промінь: увімк." : "ІК-промінь під курсором";
      if (healHint) healHint.classList.add("is-dismissed");
      scenes.setIrTorch(next);
      playUiSound("click");
      track("self_heal_ir_torch", String(next));
    });
  }
  if ($("selfHealCanvas")) {
    $("selfHealCanvas").addEventListener("pointerdown", function () {
      if (healHint) healHint.classList.add("is-dismissed");
    }, { once: true });
  }

  /* ================= 6. 3-Step Configurator ================= */
  var quickCarsEl = $("quickCars");
  Core.QUICK_CARS.forEach(function (qc) {
    var b = document.createElement("button");
    b.type = "button";
    b.className = "chip-btn";
    b.setAttribute("data-qcar", qc.id);
    b.textContent = qc.short;
    b.addEventListener("click", function () {
      cfg.car = qc.id;
      cfg.cls = qc.cls;
      $("passModelInput").value = qc.model;
      $("plate1Input").value = qc.plate;
      quickCarsEl.querySelectorAll(".chip-btn").forEach(function (x) { x.setAttribute("aria-pressed", String(x === b)); });
      renderConfig();
      renderPassport();
      playUiSound("click");
      track("quick_car", qc.id);
    });
    quickCarsEl.appendChild(b);
  });

  var zoneChipsEl = $("ppfZoneChips");
  Core.ZONES.forEach(function (z) {
    var b = document.createElement("button");
    b.type = "button";
    b.className = "chip-btn";
    b.setAttribute("data-zchip", z.id);
    b.textContent = z.label;
    b.addEventListener("click", function () {
      toggleZone(z.id);
    });
    zoneChipsEl.appendChild(b);
  });
  function toggleZone(id) {
    if (cfg.selected.has(id)) {
      if (cfg.selected.size > 1) cfg.selected.delete(id);
    } else cfg.selected.add(id);
    if (cfg.preset !== "newcar") cfg.preset = "custom";
    renderConfig();
    playUiSound("click");
  }
  document.querySelectorAll(".car-zone").forEach(function (el) {
    el.addEventListener("click", function () { toggleZone(el.getAttribute("data-zone")); });
  });

  var addonsWrap = $("ppfAddons");
  Core.ADDONS.forEach(function (ad) {
    var b = document.createElement("button");
    b.type = "button";
    b.className = "addon-btn";
    b.setAttribute("data-addon", ad.id);
    b.setAttribute("aria-pressed", "false");
    var nm = document.createElement("strong");
    nm.textContent = ad.label;
    var badge = document.createElement("em");
    badge.className = "addon-scen-tag";
    badge.style.display = "none";
    badge.style.fontStyle = "normal";
    badge.textContent = "підібрано";
    nm.appendChild(badge);
    var pr = document.createElement("span");
    pr.className = "num";
    pr.textContent = "+" + Core.fmtNum(ad.price) + " грн";
    b.appendChild(nm);
    b.appendChild(pr);
    b.addEventListener("click", function () {
      cfg.addons[ad.id] = !cfg.addons[ad.id];
      var sIdx = cfg.scenarioAddons.indexOf(ad.id);
      if (sIdx >= 0 && !cfg.addons[ad.id]) cfg.scenarioAddons.splice(sIdx, 1);
      renderConfig();
      playUiSound("click");
    });
    addonsWrap.appendChild(b);
  });

  document.querySelectorAll("#ppfClassSeg .seg-btn").forEach(function (b) {
    b.addEventListener("click", function () { cfg.cls = b.getAttribute("data-cls"); renderConfig(); playUiSound("click"); });
  });
  document.querySelectorAll("#ppfFinishSeg .seg-btn").forEach(function (b) {
    b.addEventListener("click", function () { cfg.finish = b.getAttribute("data-fin"); renderConfig(); playUiSound("click"); track("ppf_finish", cfg.finish); });
  });
  document.querySelectorAll("#ppfPresetSeg .seg-btn").forEach(function (b) {
    b.addEventListener("click", function () {
      var pr = b.getAttribute("data-preset");
      var meta = Core.PRESETS[pr];
      if (!meta) return;
      cfg.preset = pr;
      cfg.selected = new Set(meta.zones);
      if (pr === "styling") {
        meta.addons.forEach(function (k) { cfg.addons[k] = true; });
      }
      renderConfig();
      playUiSound("click");
      track("ppf_preset", pr);
    });
  });
  $("removeOldChk").addEventListener("change", function () {
    cfg.removeOld = this.checked;
    renderConfig();
  });
  $("nappaPianoCard").addEventListener("click", function () {
    cfg.addons.piano = !cfg.addons.piano;
    renderConfig();
    playUiSound("click");
  });

  document.querySelectorAll("#scenarioSeg .seg-btn").forEach(function (b) {
    b.addEventListener("click", function () {
      var key = b.getAttribute("data-scen");
      var sc = Core.SCENARIOS[key];
      if (!sc) return;
      // Clear auto-selected addons from the previous scenario before applying the new one
      cfg.scenarioAddons.forEach(function (prevKey) {
        delete cfg.addons[prevKey];
      });
      cfg.scenarioAddons = [];
      cfg.activeScenario = key;
      document.querySelectorAll("#scenarioSeg .seg-btn").forEach(function (x) { x.setAttribute("aria-pressed", String(x === b)); });
      $("scenarioHint").textContent = sc.hint;
      if (sc.preset && Core.PRESETS[sc.preset]) {
        cfg.preset = sc.preset;
        cfg.selected = new Set(Core.PRESETS[sc.preset].zones);
      }
      sc.addons.forEach(function (adKey) {
        cfg.addons[adKey] = true;
        cfg.scenarioAddons.push(adKey);
      });
      renderConfig();
      playUiSound("click");
      track("ppf_scenario", key);
    });
  });

  var lastRenderedFinish = cfg.finish;
  function renderConfig() {
    var calc = Core.calcConfig(cfg);
    cfg.lastCalc = calc;

    document.querySelectorAll("#ppfClassSeg .seg-btn").forEach(function (b) { b.setAttribute("aria-pressed", String(b.getAttribute("data-cls") === cfg.cls)); });
    document.querySelectorAll("#ppfFinishSeg .seg-btn").forEach(function (b) { b.setAttribute("aria-pressed", String(b.getAttribute("data-fin") === cfg.finish)); });
    document.querySelectorAll("#ppfPresetSeg .seg-btn").forEach(function (b) { b.setAttribute("aria-pressed", String(b.getAttribute("data-preset") === cfg.preset)); });
    syncAllSpringSegs(false);

    document.querySelectorAll(".car-zone").forEach(function (p) {
      var zid = p.getAttribute("data-zone");
      var isSel = cfg.selected.has(zid);
      p.classList.toggle("is-selected", isSel);
      p.classList.toggle("is-satin", cfg.finish === "satin");
      var lbl = document.querySelector('[data-zone-lbl="' + zid + '"]');
      if (lbl) lbl.classList.toggle("is-selected", isSel);
    });
    document.querySelectorAll("[data-zchip]").forEach(function (c) { c.setAttribute("aria-pressed", String(cfg.selected.has(c.getAttribute("data-zchip")))); });
    document.querySelectorAll("#ppfAddons .addon-btn").forEach(function (b) {
      var aid = b.getAttribute("data-addon");
      b.setAttribute("aria-pressed", String(Boolean(cfg.addons[aid])));
      var tag = b.querySelector(".addon-scen-tag");
      if (tag) tag.style.display = (cfg.addons[aid] && cfg.scenarioAddons.indexOf(aid) >= 0) ? "inline-flex" : "none";
    });

    var sheen = $("ppfSheenOverlay");
    if (sheen) sheen.setAttribute("fill", cfg.finish === "satin" ? "url(#satinSheen)" : "url(#glossSheen)");

    var isSatin = cfg.finish === "satin";
    $("cfgFinishCard").classList.toggle("is-satin-on", isSatin);
    if (lastRenderedFinish !== cfg.finish) {
      lastRenderedFinish = cfg.finish;
      var scanBeam = $("finishScanBeam");
      if (scanBeam) {
        scanBeam.classList.remove("is-scanning");
        void scanBeam.offsetWidth;
        scanBeam.classList.add("is-scanning");
      }
    }
    $("cfgFinishPhotoLabel").textContent = isSatin ? "Сатин · матова плівка" : "Глянець · дзеркальна";
    $("cfgFinishPhotoSub").textContent = isSatin ? "+12% до бази" : "рідний блиск";

    $("nappaPianoCard").classList.toggle("is-on", Boolean(cfg.addons.piano));
    $("nappaPianoBadge").textContent = cfg.addons.piano ? "Додано" : "+2 400 грн";

    $("newCarBadge").style.display = cfg.preset === "newcar" ? "inline-flex" : "none";
    odoSet("ppfPriceUah", [calc.low, calc.high], function (v) {
      return Core.fmtNum(v[0]) + " - " + Core.fmtNum(v[1]) + " грн";
    }, !initialBootDone);
    odoSet("ppfPriceUsd", [calc.usdLow, calc.usdHigh], function (v) {
      return "Орієнтир: $" + Core.fmtNum(v[0]) + " - $" + Core.fmtNum(v[1]) + " · точний розрахунок при огляді";
    }, !initialBootDone);
    $("ppfCount").textContent = calc.zoneCount + " із 8";
    $("ppfPkgSummary").textContent = calc.pkgLabel;
    $("ppfDays").textContent = calc.daysLabel;
    $("splitV1").textContent = Core.fmtNum(calc.splitV1Low) + " - " + Core.fmtNum(calc.splitV1High) + " грн";
    $("splitV1Note").textContent = calc.visit1Label || "Обрані зони кузова";
    $("splitV2").textContent = Core.fmtNum(calc.splitV2Low) + " - " + Core.fmtNum(calc.splitV2High) + " грн";
    $("splitV2Note").textContent = calc.visit2Label;
    $("passPkgOut").textContent = calc.pkgLabel;

    var model = ($("passModelInput").value || "Авто").trim();
    var tgMsg = STUDIO_NAME + ": кошторис для " + model + " (" + calc.pkgLabel + ", " + calc.zoneCount + " із 8 зон): " + Core.fmtNum(calc.low) + "-" + Core.fmtNum(calc.high) + " грн. Хочу огляд.";
    $("tgEstimateLink").href = "https://t.me/avenue_digital?text=" + encodeURIComponent(tgMsg);

    updateBookingTimeline();
  }

  // Hero 1-tap router (below hero frame so Porsche breathes!)
  document.querySelectorAll("#heroRouter .router-btn").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var rt = btn.getAttribute("data-route");
      document.querySelectorAll("#heroRouter .router-btn").forEach(function (x) { x.setAttribute("aria-pressed", String(x === btn)); });
      var note = $("configRouteNote");
      if (rt === "new") {
        cfg.preset = "newcar"; cfg.selected = new Set(Core.PRESETS.newcar.zones); renderConfig();
        note.textContent = "Нове авто < 500 км: радимо передню частину у прозору плівку зі знижкою −10%.";
        note.classList.add("is-show");
        $("s-config").scrollIntoView({ behavior: "smooth" });
      } else if (rt === "swirl") {
        setLabTab("lamp");
        $("s-lab").scrollIntoView({ behavior: "smooth" });
      } else if (rt === "sale") {
        cfg.preset = "risk"; cfg.selected = new Set(Core.PRESETS.risk.zones); renderConfig();
        note.textContent = "Підготовка до продажу: легке полірування, фото-акт ЛФП і захист зони ризику.";
        note.classList.add("is-show");
        $("s-config").scrollIntoView({ behavior: "smooth" });
      } else {
        $("s-wash").scrollIntoView({ behavior: "smooth" });
      }
      track("hero_router", rt);
    });
  });

  $("transferToBookBtn").addEventListener("click", function (e) {
    var model = ($("passModelInput").value || "Авто").trim();
    $("bookCarInput").value = model + " · " + cfg.lastCalc.pkgLabel + " (" + Core.fmtNum(cfg.lastCalc.low) + " грн)";
    updateBookingTimeline();
    if (window.KonturOS && typeof window.KonturOS.openQuickBook === "function") {
      e.preventDefault();
      window.KonturOS.openQuickBook({ step: 1, useCalc: true, trigger: this });
    }
  });
  var heroBookCta = $("heroBookCta");
  if (heroBookCta) {
    heroBookCta.addEventListener("click", function (e) {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      if (window.KonturOS && typeof window.KonturOS.openQuickBook === "function") {
        e.preventDefault();
        window.KonturOS.openQuickBook({ step: 1, useCalc: false, trigger: heroBookCta });
      }
    });
  }

  if ($("shareConfigBtn")) {
    $("shareConfigBtn").addEventListener("click", function () {
      var base = /^https?:/.test(location.protocol)
        ? (location.origin + location.pathname)
        : "https://avenue-digital.github.io/demo/detailing/kontur/";
      var q = Core.encodeConfigToQuery({
        car: cfg.car,
        cls: cfg.cls,
        pkg: cfg.preset,
        zones: cfg.selected,
        finish: cfg.finish,
        addons: cfg.addons,
        removeOld: cfg.removeOld
      });
      var shareUrl = base + (q ? "?" + q : "") + "#s-config";
      copyText(shareUrl, $("estimateExportStatus"), "Посилання скопійовано");
      playUiSound("click");
      track("share_config", cfg.preset + "_" + cfg.finish);
    });
  }

  /* ================= 7. Screen 4: LFP Photo-Act, Edge & Night Drive ================= */
  var LFP_POINTS = [
    { x: 146, y: 118, short: "Капот", name: "Капот (центр)", mkm: "118 мкм", state: "factory", pill: "Заводський шар", note: "Рівний заводський шар: безпечне двоетапне полірування без ризику пробити лак." },
    { x: 334, y: 74, short: "Дах", name: "Дах (передня зона)", mkm: "124 мкм", state: "factory", pill: "Заводський шар", note: "Чистий заводський шар. Сліди смол і птахів знімаються фінішною пастою." },
    { x: 196, y: 148, short: "Крило перед.", name: "Переднє крило (ліве)", mkm: "112 мкм", state: "factory", pill: "Заводський шар", note: "Дрібна павутинка від щіткової мийки на арці. Радимо плівку та кераміку." },
    { x: 394, y: 148, short: "Двері задні", name: "Задні двері", mkm: "196 мкм", state: "repaint", pill: "Підфарбовано", note: "Локальне косметичне перефарбування. Працюємо м'яким кругом під контролем температури." },
    { x: 492, y: 120, short: "Крило заднє", name: "Заднє крило", mkm: "109 мкм", state: "factory", pill: "Заводський шар", note: "Без ремонтних слідів: готове до захисного шару." },
    { x: 64, y: 158, short: "Бампер", name: "Передній бампер (пластик)", mkm: "Скол 0.8 мм", state: "chip", pill: "Візуальний скол (пластик)", note: "Пластиковий бампер не міряється магнітним товщиноміром. Зафіксовано візуальний скол 0.8 мм на фото-акті до початку робіт." }
  ];
  var activeLfp = 0;
  var gaugeLayer = $("gaugePinsLayer");
  var lfpButtons = $("lfpButtons");
  var SVG_NS = "http://www.w3.org/2000/svg";
  LFP_POINTS.forEach(function (pt, idx) {
    var g = document.createElementNS(SVG_NS, "g");
    g.setAttribute("class", "gauge-pin" + (pt.state === "repaint" ? " is-repaint" : pt.state === "chip" ? " is-chip" : ""));
    var hit = document.createElementNS(SVG_NS, "circle");
    hit.setAttribute("class", "hit"); hit.setAttribute("cx", pt.x); hit.setAttribute("cy", pt.y); hit.setAttribute("r", "22");
    var ring = document.createElementNS(SVG_NS, "circle");
    ring.setAttribute("class", "ring"); ring.setAttribute("cx", pt.x); ring.setAttribute("cy", pt.y); ring.setAttribute("r", "14"); ring.setAttribute("opacity", "0");
    var dot = document.createElementNS(SVG_NS, "circle");
    dot.setAttribute("class", "dot"); dot.setAttribute("cx", pt.x); dot.setAttribute("cy", pt.y); dot.setAttribute("r", "7.5");
    g.appendChild(hit); g.appendChild(ring); g.appendChild(dot);
    g.addEventListener("click", function () { activeLfp = idx; renderLfp(); playUiSound("click"); });
    gaugeLayer.appendChild(g);

    var b = document.createElement("button");
    b.type = "button";
    b.className = "pin-btn";
    var st = document.createElement("strong");
    st.textContent = pt.short;
    var sp = document.createElement("span");
    sp.className = "num";
    sp.style.color = "var(--ink-2)";
    sp.textContent = pt.state === "chip" ? "0.8 мм" : pt.mkm;
    b.appendChild(st); b.appendChild(sp);
    b.addEventListener("click", function () { activeLfp = idx; renderLfp(); playUiSound("click"); });
    lfpButtons.appendChild(b);
  });
  function renderLfp() {
    var pt = LFP_POINTS[activeLfp];
    $("lfpPointName").textContent = pt.name;
    $("lfpPointMkm").textContent = pt.mkm;
    $("lfpPointNote").textContent = pt.note;
    var pill = $("lfpPointStatus");
    pill.textContent = pt.pill;
    pill.className = "status-pill" + (pt.state === "repaint" ? " is-warn" : pt.state === "chip" ? " is-bad" : "");
    document.querySelectorAll(".gauge-pin").forEach(function (g, i) {
      g.classList.toggle("is-active", i === activeLfp);
      g.querySelector(".ring").setAttribute("opacity", i === activeLfp ? "1" : "0");
    });
    lfpButtons.querySelectorAll(".pin-btn").forEach(function (b, i) { b.setAttribute("aria-pressed", String(i === activeLfp)); });
  }

  document.querySelectorAll("#driveSpeedSeg .seg-btn").forEach(function (b) {
    b.addEventListener("click", function () {
      var spd = Number(b.getAttribute("data-drive-speed")) || 0;
      document.querySelectorAll("#driveSpeedSeg .seg-btn").forEach(function (x) { x.setAttribute("aria-pressed", String(x === b)); });
      syncAllSpringSegs(false);
      $("nightSpeedHud").textContent = spd === 0 ? "0 км/год · Спокійні краплі" : spd === 60 ? "60 км/год · Потік антидощу" : "120 км/год · Трасовий зрив";
      $("nightWiperHud").textContent = spd === 0 ? "Двірники: пауза" : spd === 60 ? "Двірники: майже не потрібні" : "Двірники: вимкнено";
      $("nightDriveHeadline").textContent = spd === 0 ? "Дощ без потоку повітря" : spd === 60 ? "Краплі зриваються вгору" : "Чистий огляд на нічній трасі";
      scenes.setDriveSpeed(spd);
    });
  });

  document.querySelectorAll("[data-edge]").forEach(function (b) {
    b.addEventListener("click", function () {
      var cut = b.getAttribute("data-edge") === "cut";
      $("edgePhotoBox").classList.toggle("is-exposed", cut);
      $("edgeCaptionTag").textContent = cut ? "Обрізка по краю: шов збирає пил" : "Підворот всередину: край не видно";
      $("edgeDesc").textContent = cut
        ? "Відкритий край плівки за один сезон темніє від пилу й може підриватися струменем мийки високого тиску."
        : "Плівка заводиться за ребро панелі без ножа по фарбі: край захищений від води й пилу.";
      document.querySelectorAll("[data-edge]").forEach(function (x) { x.setAttribute("aria-pressed", String(x === b)); });
      syncAllSpringSegs(false);
      playUiSound("click");
    });
  });

  /* ================= 8. Screen 5: Wash Subscription (Single Source!) & Passport ================= */
  function renderWash() {
    var r = Core.calcWashSub(wState.cars, wState.visits, wState.highway);
    odoSet("washPerVisit", [r.perVisit], function (v) { return Core.fmtNum(v[0]) + " грн"; }, !initialBootDone);
    odoSet("washSubTotal", [r.monthly], function (v) { return Core.fmtNum(v[0]) + " грн/міс."; }, !initialBootDone);
    odoSet("washBrushDiff", [r.yearlyDiff], function (v) { return "+" + Core.fmtNum(v[0]) + " грн/рік"; }, !initialBootDone);
    odoSet("washPolishSave", [r.polishSave], function (v) { return "-" + Core.fmtNum(v[0]) + " грн"; }, !initialBootDone);
    $("washRoiSummary").textContent = r.netYear >= 0
      ? "Чиста вигода: +" + Core.fmtNum(r.netYear) + " грн/рік (без витрат на полірування після щіток)."
      : "Береже рідну фарбу від щіток і зберігає гарантію на кераміку.";
    $("washHighwayNote").textContent = wState.highway
      ? "Додано мийку «Після траси» (+450 грн): безпечне зняття комах і бітуму."
      : "Депозит після PPF: −15% на перші 4 візити. Можна ставити на паузу в дощ.";
    renderQr("washSubQr", "https://avenue-digital.github.io/demo/detailing/kontur/?sub=" + r.visits + "x" + r.cars + "#s-wash");
    document.querySelectorAll("#washCarsSeg .seg-btn").forEach(function (b) { b.setAttribute("aria-pressed", String(Number(b.getAttribute("data-cars")) === wState.cars)); });
    document.querySelectorAll("#washVisitsSeg .seg-btn").forEach(function (b) { b.setAttribute("aria-pressed", String(Number(b.getAttribute("data-visits")) === wState.visits)); });
    $("afterHighwayBtn").setAttribute("aria-pressed", String(wState.highway));
    syncAllSpringSegs(false);
  }
  document.querySelectorAll("#washCarsSeg .seg-btn").forEach(function (b) { b.addEventListener("click", function () { wState.cars = Number(b.getAttribute("data-cars")); renderWash(); playUiSound("click"); }); });
  document.querySelectorAll("#washVisitsSeg .seg-btn").forEach(function (b) { b.addEventListener("click", function () { wState.visits = Number(b.getAttribute("data-visits")); renderWash(); playUiSound("click"); }); });
  $("afterHighwayBtn").addEventListener("click", function () { wState.highway = !wState.highway; renderWash(); playUiSound("click"); });

  var cerDateEl = $("ceramicDateInput");
  var defD = new Date(); defD.setDate(defD.getDate() - 5);
  cerDateEl.value = defD.toISOString().slice(0, 10);
  function renderWashCheck() {
    var picked = new Date(cerDateEl.value + "T12:00:00");
    var diffDays = Math.floor((Date.now() - picked.getTime()) / 86400000);
    var safeDay = irDryOn ? 7 : 14;
    var box = $("washVerdictBox");
    if (isNaN(diffDays) || diffDays < 0) {
      box.className = "wash-verdict is-amber";
      box.textContent = "Оберіть дату нанесення у минулому для розрахунку.";
    } else if (diffDays < 1) {
      box.className = "wash-verdict is-red";
      box.textContent = "Не можна: минуло менше 24 год. Потрібна повна сушка без води й хімії.";
    } else if (diffDays < safeDay) {
      box.className = "wash-verdict is-amber";
      box.textContent = "Обережно (минуло " + diffDays + " дн.): лише змити пил чистою водою без хімії. Повна двофазна через " + (safeDay - diffDays) + " дн.";
    } else {
      box.className = "wash-verdict";
      box.textContent = "Можна (минуло " + diffDays + " дн.): покриття закріпилось, безпечна м'яка двофазна мийка.";
    }
  }
  cerDateEl.addEventListener("input", renderWashCheck);
  $("irDryToggle").addEventListener("click", function () {
    irDryOn = !irDryOn;
    this.setAttribute("aria-pressed", String(irDryOn));
    this.textContent = irDryOn ? "Із теплою сушкою (7 дн.)" : "Без теплої сушки (14 дн.)";
    renderWashCheck();
    updateBookingTimeline();
  });

  var PMODES = {
    fresh: { status: "Без активної хімії та щіток", color: "var(--warn)", chem: "Очищена вода, нейтральна піна", dist: "Не ближче 60 см", dry: "Потоком повітря без тертя" },
    ppf: { status: "Режим для бронеплівки", color: "var(--ok)", chem: "М'який шампунь без лугу", dist: "Не ближче 50 см до країв", dry: "Повітря + м'яка фібра" },
    std: { status: "Звичайна двофазна", color: "var(--ink)", chem: "М'яка піна + ручний шампунь", dist: "35-40 см", dry: "Повітря + фібра" }
  };
  document.querySelectorAll("#protModeSeg .seg-btn").forEach(function (b) {
    b.addEventListener("click", function () {
      var m = PMODES[b.getAttribute("data-pmode")];
      $("pmodeStatus").textContent = m.status;
      $("pmodeStatus").style.color = m.color;
      $("pmodeChem").textContent = m.chem;
      $("pmodeDist").textContent = m.dist;
      $("pmodeDry").textContent = m.dry;
      document.querySelectorAll("#protModeSeg .seg-btn").forEach(function (x) { x.setAttribute("aria-pressed", String(x === b)); });
      syncAllSpringSegs(false);
      playUiSound("click");
    });
  });

  // Passport (real URL QR + transfer + extra plates toggle)
  if (INIT_PLATE) $("plate1Input").value = INIT_PLATE;
  if (INIT_MODEL) $("passModelInput").value = INIT_MODEL;

  $("toggleExtraPlatesBtn").addEventListener("click", function () {
    var open = $("extraPlatesRow").classList.toggle("is-open");
    this.setAttribute("aria-expanded", String(open));
    this.textContent = open ? "Сховати авто" : "+ ще авто";
  });

  function getActivePlates() {
    var list = [$("plate1Input").value, $("plate2Input").value, $("plate3Input").value]
      .map(function (v) { return (v || "").trim().toUpperCase(); }).filter(Boolean);
    return list.length ? list : ["AE 9110 KA"];
  }
  function currentPassportUrl() {
    var plates = getActivePlates();
    var ref = Core.makeRefCode(plates[0]);
    var model = ($("passModelInput").value || "Porsche 911 Carrera").trim();
    var base = /^https?:/.test(location.protocol)
      ? (location.origin + location.pathname)
      : "https://avenue-digital.github.io/demo/detailing/kontur/";
    return Core.buildPassportUrl({ baseUrl: base, plates: plates, model: model, refCode: ref });
  }
  function renderPassport() {
    var model = ($("passModelInput").value || "Porsche 911 Carrera").trim();
    var plates = getActivePlates();
    $("passModelOut").textContent = model;
    var pWrap = $("passPlatesOut");
    while (pWrap.firstChild) pWrap.removeChild(pWrap.firstChild);
    plates.forEach(function (pl) {
      var s = document.createElement("span");
      s.className = "plate-tag num";
      s.textContent = pl;
      pWrap.appendChild(s);
    });
    var code = Core.makeRefCode(plates[0]);
    $("refCodeOut").textContent = code;
    renderQr("passQrBox", currentPassportUrl());
  }
  ["passModelInput", "plate1Input", "plate2Input", "plate3Input"].forEach(function (id) {
    $(id).addEventListener("input", renderPassport);
  });

  $("transferOwnerBtn").addEventListener("click", function () {
    var url = currentPassportUrl();
    copyText(url, $("passExportStatus"), "Посилання для нового власника скопійовано (демо-паспорт).");
    track("passport_transfer", "copy");
  });

  $("exportEstimateBtn").addEventListener("click", function () {
    var st = $("estimateExportStatus");
    if (st) st.textContent = "Готуємо PNG з фото...";
    ensureImageReady(heroImgRef, "assets/hero-1440.webp").then(function (img) {
      var url = Core.exportEstimatePng({
        paintId: state.paint,
        calc: cfg.lastCalc || Core.calcConfig(cfg),
        selected: cfg.selected,
        model: ($("passModelInput").value || "Porsche 911").trim(),
        studioName: STUDIO_NAME,
        studioCity: STUDIO_CITY,
        photoImg: img,
        qrUrl: currentPassportUrl()
      });
      state.lastPng.estimate = url;
      triggerDownload(url, "kontur-koshtorys-4x5.png");
      if (st) st.textContent = "PNG 1080×1350 готовий (" + Math.round(url.length * 0.75 / 1024) + " KB).";
      track("export_estimate_png", cfg.cls);
    });
  });
  $("exportStoryBtn").addEventListener("click", function () {
    var st = $("passExportStatus");
    if (st) st.textContent = "Готуємо паспорт 9:16...";
    ensureImageReady(heroImgRef, "assets/hero-1440.webp").then(function (img) {
      var plates = getActivePlates();
      var url = Core.exportStoryPng({
        kind: "story",
        paintId: state.paint,
        model: ($("passModelInput").value || "Porsche 911 Carrera").trim(),
        plates: plates,
        pkgLabel: cfg.lastCalc ? cfg.lastCalc.pkgLabel : "PPF Передня частина",
        refCode: Core.makeRefCode(plates[0]),
        studioName: STUDIO_NAME,
        studioCity: STUDIO_CITY,
        photoImg: img,
        qrUrl: currentPassportUrl()
      });
      state.lastPng.story = url;
      triggerDownload(url, "kontur-pasport-9x16.png");
      if (st) st.textContent = "Паспорт 9:16 із живим фото готовий (" + Math.round(url.length * 0.75 / 1024) + " KB).";
      track("export_passport_9x16", "story");
    });
  });
  $("exportCertBtn").addEventListener("click", function () {
    if (window.KonturOS && typeof window.KonturOS.openCertModal === "function") {
      window.KonturOS.openCertModal(this);
      return;
    }
    var st = $("passExportStatus");
    if (st) st.textContent = "Готуємо сертифікат 9:16...";
    ensureImageReady(hydroImgRef, "assets/hydro-macro-1200.webp").then(function (img) {
      var plates = getActivePlates();
      var url = Core.exportStoryPng({
        kind: "cert",
        paintId: state.paint,
        amount: cfg.lastCalc ? cfg.lastCalc.low : 38000,
        refCode: Core.makeRefCode(plates[0]),
        studioName: STUDIO_NAME,
        studioCity: STUDIO_CITY,
        photoImg: img,
        qrUrl: currentPassportUrl()
      });
      state.lastPng.cert = url;
      triggerDownload(url, "kontur-sertyfikat-9x16.png");
      if (st) st.textContent = "Сертифікат 9:16 готовий (" + Math.round(url.length * 0.75 / 1024) + " KB).";
      track("export_cert_9x16", "cert");
    });
  });

  /* ================= 9. Screen 6: 3-Tap Booking + Timeline + Waitlist + Audio ================= */
  function updateBookingTimeline() {
    var sel = $("bookSlotSel");
    var opt = sel.options[sel.selectedIndex];
    var offset = opt ? Number(opt.getAttribute("data-day-offset") || 0) : 0;
    var workDays = cfg.lastCalc ? cfg.lastCalc.daysNum : 2;
    var tl = Core.computeTimeline(offset, workDays, irDryOn);
    $("tlConfigDays").textContent = cfg.lastCalc ? cfg.lastCalc.daysLabel : "2 дні";
    $("tlStartDate").textContent = tl.startLabel;
    $("tlHandoverDate").textContent = tl.handoverLabel;
    $("tlFirstWashDate").textContent = tl.firstWashLabel + " (" + tl.safeGapDays + " дн.)";
  }
  $("bookSlotSel").addEventListener("change", updateBookingTimeline);

  document.querySelectorAll("#logisticsOpts .opt-toggle").forEach(function (b) {
    b.addEventListener("click", function () {
      var on = b.getAttribute("aria-pressed") === "true";
      b.setAttribute("aria-pressed", String(!on));
      b.querySelector("span:last-child").textContent = !on ? "так" : "опція";
      playUiSound("click");
    });
  });
  var lastBookingIcsData = null;
  function parseBookingSlotStart() {
    var sel = $("bookSlotSel");
    var opt = sel.options[sel.selectedIndex];
    var offset = opt ? Number(opt.getAttribute("data-day-offset") || 0) : 0;
    var label = opt ? opt.textContent : "";
    var m = label.match(/(\d{1,2}):(\d{2})/);
    var hh = m ? Number(m[1]) : 10;
    var mm = m ? Number(m[2]) : 0;
    var now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), now.getDate() + offset, hh, mm, 0, 0);
  }

  $("bookForm").addEventListener("submit", function (e) {
    e.preventDefault();
    var car = $("bookCarInput").value.trim();
    var slot = $("bookSlotSel").value;
    var box = $("bookConfirm");
    var txtEl = $("bookConfirmText");
    var icsBtn = $("bookIcsBtn");
    if (txtEl) txtEl.textContent = "Демо-запис збережено: " + car + " (" + slot + "). Передоплата 0 грн, контакти нікуди не відправляються.";
    lastBookingIcsData = {
      title: "Огляд авто: " + car + " · " + STUDIO_NAME,
      startDate: parseBookingSlotStart(),
      durationMin: 45,
      location: STUDIO_NAME + (STUDIO_CITY ? " (" + STUDIO_CITY + ")" : "") + " · " + slot,
      description: "Авто і захист: " + car + "\nВікно: " + slot + "\nНе мийте авто за 12 год до огляду."
    };
    if (icsBtn) icsBtn.hidden = false;
    box.classList.add("is-open");
    if (window.KonturOS && typeof window.KonturOS.recordExternalBooking === "function") {
      window.KonturOS.recordExternalBooking({
        carLabel: car,
        slotLabel: slot,
        contact: $("bookPhoneInput").value.trim(),
        dayOffset: Number($("bookSlotSel").options[$("bookSlotSel").selectedIndex]?.getAttribute("data-day-offset") || 0)
      });
    }
    playUiSound("click");
    track("booking_demo_submit", cfg.preset);
  });

  if ($("bookIcsBtn")) {
    $("bookIcsBtn").addEventListener("click", function () {
      if (!lastBookingIcsData) return;
      var icsContent = Core.buildBookingIcs(lastBookingIcsData);
      var blob = new Blob([icsContent], { type: "text/calendar;charset=utf-8" });
      var url = URL.createObjectURL(blob);
      triggerDownload(url, "kontur-oglyad.ics");
      setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
      playUiSound("click");
      track("booking_ics_download", cfg.preset);
    });
  }

  $("waitlistToggleBtn").addEventListener("click", function () {
    var open = $("waitlistPanel").classList.toggle("is-open");
    this.setAttribute("aria-expanded", String(open));
  });
  $("waitlistSubmitBtn").addEventListener("click", function () {
    var phone = ($("waitlistPhoneInput").value || "").trim();
    var status = $("waitlistStatus");
    if (!phone) {
      status.textContent = "Введіть телефон або @telegram для сповіщення.";
      status.style.color = "var(--warn)";
      return;
    }
    status.textContent = "Додано у демо-лист очікування: повідомимо, щойно звільниться сухе вікно.";
    status.style.color = "var(--ok)";
    track("waitlist_join", "dry_window");
  });

  $("soundToggleBtn").addEventListener("click", function () {
    state.soundOn = !state.soundOn;
    this.setAttribute("aria-pressed", String(state.soundOn));
    this.textContent = state.soundOn ? "Звук: увімк." : "Звук: вимк.";
    if (state.soundOn) playUiSound("click");
  });

  /* ================= 10. Owner Pult Modal (#b2bDialog, 0 focus ring on close!) ================= */
  var b2bDlg = $("b2bDialog");
  var b2bTitle = $("b2bTitle");

  function setModalTab(tab) {
    var isSalons = tab === "salons";
    $("modalPultPane").classList.toggle("is-active", !isSalons);
    $("modalSalonsPane").classList.toggle("is-active", isSalons);
    $("tabModalPult").setAttribute("aria-selected", String(!isSalons));
    $("tabModalSalons").setAttribute("aria-selected", String(isSalons));
    syncAllSpringSegs(false);
  }
  $("tabModalPult").addEventListener("click", function () { setModalTab("pult"); });
  $("tabModalSalons").addEventListener("click", function () { setModalTab("salons"); });

  function openOwnerModal(tab) {
    setModalTab(tab || "pult");
    renderPult();
    if (b2bDlg && b2bDlg.showModal) {
      b2bDlg.showModal();
      document.body.classList.add("has-drawer-open");
      syncAllSpringSegs(true);
      mobNavEl.classList.add("is-hidden");
      if (window.KonturOS && typeof window.KonturOS.syncOverlayChrome === "function") window.KonturOS.syncOverlayChrome();
      if (b2bTitle) b2bTitle.focus({ preventScroll: true });
      track("owner_pult_open", tab || "pult");
    }
  }
  function closeOwnerModal() {
    if (b2bDlg && b2bDlg.close) b2bDlg.close();
    if (window.KonturOS && typeof window.KonturOS.syncOverlayChrome === "function") window.KonturOS.syncOverlayChrome();
    else document.body.classList.remove("has-drawer-open");
    mobNavEl.classList.remove("is-hidden");
  }
  $("hdrOwnerBtn").addEventListener("click", function () { openOwnerModal("pult"); });
  $("openB2bBtn").addEventListener("click", function () { openOwnerModal("salons"); });
  $("closeB2bBtn").addEventListener("click", closeOwnerModal);
  $("b2bConfirmClose").addEventListener("click", function () {
    closeOwnerModal();
    $("s-book").scrollIntoView({ behavior: "smooth" });
  });
  b2bDlg.addEventListener("close", function () {
    if (window.KonturOS && typeof window.KonturOS.syncOverlayChrome === "function") window.KonturOS.syncOverlayChrome();
    else document.body.classList.remove("has-drawer-open");
    mobNavEl.classList.remove("is-hidden");
  });

  var roiScope = "single";
  if ($("roiScopeSeg")) {
    $("roiScopeSeg").addEventListener("click", function (e) {
      var b = e.target.closest("[data-roi-scope]");
      if (!b) return;
      roiScope = b.getAttribute("data-roi-scope") === "chain" ? "chain" : "single";
      $("roiScopeSeg").querySelectorAll("[data-roi-scope]").forEach(function (x) {
        x.setAttribute("aria-pressed", String(x === b));
      });
      syncAllSpringSegs(false);
      renderPult();
      playUiSound("click");
      track("pult_roi_scope", roiScope);
    });
  }

  function renderPult() {
    var bays = Number($("pultBaysRange").value);
    var avg = Number($("pultCheckRange").value);
    var rain = Number($("pultRainRange").value);
    var subs = Number($("pultSubsRange").value);
    $("pultBaysVal").textContent = bays + (bays === 1 ? " бокс" : (bays <= 4 ? " бокси" : " боксів"));
    $("pultCheckVal").textContent = Core.fmtNum(avg) + " грн";
    $("pultRainVal").textContent = rain + " дн.";
    $("pultSubsVal").textContent = subs + " авто";

    // STRICTLY uses DetailingCore.calcWashSub() - ZERO hardcoded 2270 mismatch!
    var baseSub = Core.calcWashSub(wState.cars, wState.visits, false);
    var rainLoss = rain * 2000 * bays;
    var subRev = subs * baseSub.monthly;
    var uplift = Math.round((bays * avg * 0.22 * 5.3) / 500) * 500;
    var hoursSaved = Math.round(subs * 0.4 + bays * 3.5);
    $("pultSubNote").textContent = "Тариф абонемента з екрана догляду: " + baseSub.cars + " авто × " + baseSub.visits + " мийки = " + Core.fmtNum(baseSub.monthly) + " грн/міс.";
    odoSet("pultRainLoss", [rainLoss], function (v) { return Core.fmtNum(v[0]) + " грн"; }, !initialBootDone);
    odoSet("pultSubRev", [subRev], function (v) { return Core.fmtNum(v[0]) + " грн"; }, !initialBootDone);
    odoSet("pultUplift", [uplift], function (v) { return "+" + Core.fmtNum(v[0]) + " грн"; }, !initialBootDone);
    odoSet("pultHoursSaved", [hoursSaved], function (v) { return v[0] + " год/міс."; }, !initialBootDone);

    var isChain = roiScope === "chain";
    var planName = isChain ? "Преміум" : "Бізнес";
    var planLaunch = isChain ? 6450 : 2950;
    var planMonth = isChain ? 1490 : 790;
    var roiMonths = Math.max(1, Math.floor((avg - planLaunch) / planMonth));
    var roiPeriodTxt;
    if (roiMonths >= 24) {
      var yrs = Math.floor(roiMonths / 12);
      roiPeriodTxt = yrs + "+ " + (yrs >= 5 ? "років" : "роки");
    } else if (roiMonths >= 12) {
      roiPeriodTxt = roiMonths + " міс. (1+ рік)";
    } else {
      roiPeriodTxt = roiMonths + " міс.";
    }
    if ($("pultRoiHeadline")) {
      $("pultRoiHeadline").textContent = "1 замовлення (" + Core.fmtNum(avg) + " грн) = " + roiPeriodTxt + (isChain ? " для мережі 2-3 філій" : " сайту й системи запису");
    }
    if ($("pultRoiSub")) {
      $("pultRoiSub").textContent = "Тариф «" + planName + "»: запуск " + Core.fmtNum(planLaunch) + " грн + " + Core.fmtNum(planMonth) + " грн/міс. · 0% передоплати";
    }
  }
  ["pultBaysRange", "pultCheckRange", "pultRainRange", "pultSubsRange"].forEach(function (id) {
    $(id).addEventListener("input", renderPult);
  });

  /* ================= 11. Real PWA Service Worker Registration ================= */
  if ("serviceWorker" in navigator && /^https?:/.test(location.protocol)) {
    window.addEventListener("load", function () {
      navigator.serviceWorker.register("./sw.js", { scope: "./" })
        .then(function () {
          var badge = $("pwaHonestBadge");
          if (badge) badge.textContent = "Працює офлайн (PWA)";
        })
        .catch(function () {});
    });
  }

  /* ================= 12. Initial Render & QA API ================= */
  var shouldScrollToConfig = false;
  (function applySharedConfigFromUrl() {
    var decoded = Core.decodeConfigFromQuery(location.search);
    if (!decoded) return;
    if (decoded.car) {
      for (var i = 0; i < Core.QUICK_CARS.length; i++) {
        if (Core.QUICK_CARS[i].id === decoded.car) {
          var qc = Core.QUICK_CARS[i];
          cfg.car = qc.id;
          cfg.cls = qc.cls;
          $("passModelInput").value = qc.model;
          $("plate1Input").value = qc.plate;
          quickCarsEl.querySelectorAll(".chip-btn").forEach(function (x) {
            x.setAttribute("aria-pressed", String(x.getAttribute("data-qcar") === qc.id));
          });
          break;
        }
      }
    }
    if (decoded.cls) cfg.cls = decoded.cls;
    if (decoded.pkg) cfg.preset = decoded.pkg;
    if (decoded.zones && decoded.zones.length) cfg.selected = new Set(decoded.zones);
    if (decoded.finish) cfg.finish = decoded.finish;
    if (decoded.addons) {
      Object.keys(decoded.addons).forEach(function (k) {
        if (decoded.addons[k]) cfg.addons[k] = true;
      });
    }
    if (decoded.removeOld) {
      cfg.removeOld = true;
      $("removeOldChk").checked = true;
    }
    if (qs.has("pkg") && !location.hash) shouldScrollToConfig = true;
  })();

  var initialBootDone = false;
  renderThemeSwatches();
  renderPaintSwatches();
  setPaint(state.paint);
  applyLampUI(true);
  applyHydroUI();
  renderConfig();
  renderLfp();
  renderWashCheck();
  renderWash();
  renderPassport();
  renderPult();
  initSpringSegs();
  initScrollReveal();
  updateAdaptiveChrome();
  updateCinemaScroll();
  initialBootDone = true;

  function scrollToConfigSection() {
    var cfgSec = $("s-config");
    if (!cfgSec) return;
    var hdrH = (hdrEl ? hdrEl.offsetHeight : 62) + (benchEl && docEl.classList.contains("has-bench") ? benchEl.offsetHeight : 0);
    var y = Math.max(0, Math.round(cfgSec.getBoundingClientRect().top + window.scrollY - hdrH));
    try { window.scrollTo({ top: y, behavior: "instant" }); }
    catch (e) { window.scrollTo(0, y); }
    updateAdaptiveChrome();
  }

  window.addEventListener("DOMContentLoaded", function () {
    renderWash();
    renderPassport();
    scenes.resize();
    scenes.wake();
    if (shouldScrollToConfig) scrollToConfigSection();
  });

  if (shouldScrollToConfig) {
    if (document.readyState === "complete") scrollToConfigSection();
    else window.addEventListener("load", scrollToConfigSection, { once: true });
  }

  window.__KONTUR__ = {
    setTheme: setTheme,
    setPaint: setPaint,
    setLabTab: setLabTab,
    setLamp: function (pos, k) {
      if (typeof pos === "number") state.lampPos = Math.max(0.06, Math.min(0.94, pos));
      if (k) state.lampKelvin = Number(k);
      applyLampUI();
      scenes.snap();
    },
    setHydro: function (mode) {
      state.hydroMode = mode === "bare" ? 0.0 : 1.0;
      applyHydroUI();
      scenes.snap();
    },
    setFinish: function (fin) { cfg.finish = fin === "satin" ? "satin" : "gloss"; renderConfig(); },
    setPreset: function (pr) {
      if (Core.PRESETS[pr]) { cfg.preset = pr; cfg.selected = new Set(Core.PRESETS[pr].zones); renderConfig(); }
    },
    scrollTo: smoothScrollTo,
    openOwnerModal: openOwnerModal,
    closeOwnerModal: closeOwnerModal,
    syncSpringSegs: function (instant) { syncAllSpringSegs(Boolean(instant)); },
    registerSpringSeg: function (seg) {
      if (!seg || seg._thumb) return;
      var thumb = document.createElement("span");
      thumb.className = "seg-thumb";
      thumb.setAttribute("aria-hidden", "true");
      seg.insertBefore(thumb, seg.firstChild);
      seg._thumb = thumb;
      seg.classList.add("has-thumb");
      springSegs.push(seg);
      syncSpringSeg(seg, true);
    },
    setMobNavHidden: function (hidden) {
      if (mobNavEl) mobNavEl.classList.toggle("is-hidden", Boolean(hidden));
    },
    playUiSound: playUiSound,
    track: track,
    copyText: copyText,
    triggerDownload: triggerDownload,
    ensureImageReady: ensureImageReady,
    getHeroImgRef: function () { return heroImgRef; },
    getHydroImgRef: function () { return hydroImgRef; },
    setLastCertPng: function (url) { state.lastPng.cert = String(url || ""); },
    syncBookForm: function (carText, slotText) {
      if (carText && $("bookCarInput")) $("bookCarInput").value = carText;
      if (slotText && $("bookSlotSel")) {
        var opts = $("bookSlotSel").options;
        for (var oi = 0; oi < opts.length; oi++) {
          if (opts[oi].textContent.indexOf(slotText) >= 0) {
            $("bookSlotSel").selectedIndex = oi;
            break;
          }
        }
      }
      updateBookingTimeline();
    },
    getBookingContext: function () {
      var plates = getActivePlates();
      var calc = cfg.lastCalc || Core.calcConfig(cfg);
      return {
        studioName: STUDIO_NAME,
        studioCity: STUDIO_CITY,
        paint: state.paint,
        model: ($("passModelInput").value || "Porsche 911 Carrera").trim(),
        plate: plates[0] || "AE 9110 KA",
        plates: plates,
        refCode: Core.makeRefCode(plates[0]),
        pkgLabel: calc.pkgLabel,
        calc: calc,
        passportUrl: currentPassportUrl(),
        lfpSummary: "109-124 мкм · рідна фарба"
      };
    },
    getState: function () {
      var stats = scenes.getStats();
      var baseSub = Core.calcWashSub(wState.cars, wState.visits, false);
      return {
        studio: STUDIO_NAME,
        city: STUDIO_CITY,
        theme: state.theme,
        paint: state.paint,
        labTab: state.labTab,
        car: cfg.car,
        cls: cfg.cls,
        finish: cfg.finish,
        preset: cfg.preset,
        selectedZones: Array.from(cfg.selected),
        pkgLabel: cfg.lastCalc ? cfg.lastCalc.pkgLabel : "",
        washMonthly: baseSub.monthly,
        pultSubRev: Number($("pultSubsRange").value) * baseSub.monthly,
        passportUrl: currentPassportUrl(),
        nowebgl: state.nowebgl,
        soundOn: state.soundOn,
        lampTexReady: stats.lampTexReady,
        shImgReady: stats.shImgReady,
        glFrames: stats.glFrames,
        heroGlActive: stats.heroGlActive,
        heroFrames: stats.heroFrames,
        manifestoProgress: Number(manifestoProgress.toFixed(3)),
        driveSpeed: stats.driveSpeed,
        irTorchMode: stats.irTorchMode,
        ambientMode: ambient ? ambient.getStats().mode : "hero",
        ambientKelvin: ambient ? ambient.getStats().kelvin : state.lampKelvin,
        ambientTheme: ambient ? ambient.getStats().theme : state.theme,
        ambientFrames: ambient ? ambient.getStats().frames : 0,
        ambientWeights: ambient ? ambient.getStats().weights : null,
        rafActive: {
          heroGl: stats.rafActive.heroGl,
          smoothScroll: smoothRaf !== 0,
          gl: stats.rafActive.gl,
          selfHeal: stats.rafActive.selfHeal,
          nightDrive: stats.rafActive.nightDrive,
          irSteam: stats.rafActive.irSteam,
          washSteam: stats.rafActive.washSteam,
          ambientBg: ambient ? ambient.isActive() : false,
          odometer: odoRaf !== 0,
          scroll: scrollRaf !== 0
        },
        visible: stats.visible,
        lastPngLengths: {
          estimate: state.lastPng.estimate.length,
          story: state.lastPng.story.length,
          cert: state.lastPng.cert.length
        }
      };
    }
  };
  window.__konturDebug = {
    get rafActive() { return window.__KONTUR__.getState().rafActive; },
    get ambientMode() { return window.__KONTUR__.getState().ambientMode; },
    get ambientStats() { return ambient ? ambient.getStats() : null; }
  };
})();
