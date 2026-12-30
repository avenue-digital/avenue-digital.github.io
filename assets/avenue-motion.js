/* Avenue Studio · Reusable 200k+ Awwwards Motion Engine (window.AvenueMotion)
   IIFE, ES5/ES6 browser-safe, 0 external dependencies, 0 DOM HTML sinks,
   strict prefers-reduced-motion & idle-sleep (all rAF channels return to false when idle). */
(function (global) {
  "use strict";

  var docEl = typeof document !== "undefined" ? document.documentElement : null;

  var rafState = {
    smoothScroll: false,
    ambientBg: false,
    curtain: false,
    odometer: false,
    manifesto: false
  };

  function isReducedMotion() {
    if (!docEl) return true;
    if (docEl.classList.contains("is-reduced")) return true;
    if (docEl.getAttribute("data-nowebgl") === "1") return true;
    if (global.matchMedia && global.matchMedia("(prefers-reduced-motion: reduce)").matches) return true;
    return false;
  }

  function hasFinePointer() {
    return Boolean(global.matchMedia && global.matchMedia("(pointer: fine)").matches);
  }

  function clamp(v, lo, hi) {
    return v < lo ? lo : (v > hi ? hi : v);
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function getRafState() {
    return {
      smoothScroll: Boolean(rafState.smoothScroll),
      ambientBg: Boolean(rafState.ambientBg),
      curtain: Boolean(rafState.curtain),
      odometer: Boolean(rafState.odometer),
      manifesto: Boolean(rafState.manifesto)
    };
  }

  /* ================= 1. INERTIAL WHEEL SMOOTH-SCROLL ================= */
  function isInputLikeTarget(node) {
    var cur = node;
    while (cur && cur !== document.body && cur !== docEl) {
      var tag = cur.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || tag === "OPTION") return true;
      if (cur.isContentEditable) return true;
      cur = cur.parentElement;
    }
    return false;
  }

  function canInnerScroll(el, deltaY) {
    var node = el;
    while (node && node !== document.body && node !== docEl) {
      if (node.tagName === "TEXTAREA" || node.tagName === "SELECT" || (node.hasAttribute && node.hasAttribute("data-lenis-prevent"))) {
        return true;
      }
      var cs = global.getComputedStyle ? global.getComputedStyle(node) : null;
      if (cs && (cs.overflowY === "auto" || cs.overflowY === "scroll") && node.scrollHeight > node.clientHeight + 2) {
        if ((deltaY < 0 && node.scrollTop > 0) || (deltaY > 0 && node.scrollTop + node.clientHeight < node.scrollHeight - 1)) {
          return true;
        }
      }
      node = node.parentElement;
    }
    return false;
  }

  function hasOpenDialog() {
    if (document.body && document.body.classList.contains("has-drawer-open")) return true;
    var dialogs = document.querySelectorAll ? document.querySelectorAll("dialog[open]") : [];
    return dialogs.length > 0;
  }

  function initSmoothScroll(opts) {
    opts = opts || {};
    var lerpFactor = clamp(Number(opts.lerp) || 0.09, 0.02, 0.45);
    var headerSel = opts.headerSelector || "#siteHdr";
    var heroId = opts.heroId || "s-hero";
    var interceptAnchors = opts.interceptAnchors !== false;
    var enabled = !isReducedMotion() && hasFinePointer();

    var currentY = global.scrollY || 0;
    var targetY = currentY;
    var lastEmitted = currentY;
    var rafId = 0;
    var syncing = false;
    var destroyed = false;

    function stop() {
      if (rafId) {
        global.cancelAnimationFrame(rafId);
        rafId = 0;
      }
      rafState.smoothScroll = false;
    }

    function tick() {
      rafId = 0;
      if (destroyed) {
        rafState.smoothScroll = false;
        return;
      }
      var actualY = global.scrollY || 0;
      if (Math.abs(actualY - lastEmitted) > 8) {
        currentY = actualY;
        targetY = actualY;
        lastEmitted = actualY;
        rafState.smoothScroll = false;
        if (typeof opts.onScroll === "function") opts.onScroll(currentY);
        return;
      }
      var diff = targetY - currentY;
      if (Math.abs(diff) < 0.35) {
        currentY = targetY;
        syncing = true;
        var finalY = Math.round(currentY);
        global.scrollTo(0, finalY);
        lastEmitted = finalY;
        syncing = false;
        rafState.smoothScroll = false;
        if (typeof opts.onScroll === "function") opts.onScroll(finalY);
        return;
      }
      currentY += diff * lerpFactor;
      syncing = true;
      var nextY = Math.round(currentY);
      global.scrollTo(0, nextY);
      lastEmitted = nextY;
      syncing = false;
      if (typeof opts.onScroll === "function") opts.onScroll(nextY);
      rafState.smoothScroll = true;
      rafId = global.requestAnimationFrame(tick);
    }

    function scrollTo(y) {
      var maxScroll = Math.max(0, (docEl ? docEl.scrollHeight : 0) - (global.innerHeight || 0));
      currentY = global.scrollY || 0;
      lastEmitted = currentY;
      targetY = clamp(Number(y) || 0, 0, maxScroll);
      if (!enabled) {
        try { global.scrollTo({ top: targetY, behavior: isReducedMotion() ? "auto" : "smooth" }); }
        catch (e) { global.scrollTo(0, targetY); }
        return;
      }
      if (!rafId) {
        rafState.smoothScroll = true;
        rafId = global.requestAnimationFrame(tick);
      }
    }

    function onWheel(e) {
      if (destroyed || !enabled) return;
      if (e.ctrlKey || e.metaKey || e.shiftKey) return;
      if (hasOpenDialog()) return;
      if (typeof opts.isModalOpen === "function" && opts.isModalOpen()) return;
      if (typeof opts.shouldSkip === "function" && opts.shouldSkip(e)) return;
      if (isInputLikeTarget(e.target)) return;
      if (canInnerScroll(e.target, e.deltaY)) return;
      e.preventDefault();
      var maxScroll = Math.max(0, (docEl ? docEl.scrollHeight : 0) - (global.innerHeight || 0));
      if (!rafId) {
        currentY = global.scrollY || 0;
        lastEmitted = currentY;
        targetY = currentY;
      }
      targetY = clamp(targetY + e.deltaY, 0, maxScroll);
      if (!rafId) {
        rafState.smoothScroll = true;
        rafId = global.requestAnimationFrame(tick);
      }
    }

    function onScroll() {
      var curY = global.scrollY || 0;
      if (!syncing && Math.abs(curY - lastEmitted) > 8) {
        stop();
        currentY = curY;
        targetY = curY;
        lastEmitted = curY;
      }
    }

    function onKeyDown(e) {
      if (/ArrowDown|ArrowUp|PageDown|PageUp|Home|End| /.test(e.key) && rafId) {
        stop();
        currentY = global.scrollY || 0;
        targetY = currentY;
      }
    }

    function onAnchorClick(e) {
      if (!interceptAnchors || e.defaultPrevented) return;
      var a = e.target && e.target.closest ? e.target.closest('a[href^="#"]') : null;
      if (!a) return;
      var href = a.getAttribute("href");
      if (!href || href === "#" || href.length < 2) return;
      var target = document.getElementById(href.slice(1));
      if (!target) return;
      e.preventDefault();
      var hdrOffset = 62;
      if (typeof opts.getHeaderOffset === "function") {
        hdrOffset = Number(opts.getHeaderOffset()) || 0;
      } else {
        var hdrEl = document.querySelector(headerSel);
        if (hdrEl) hdrOffset = hdrEl.offsetHeight || 62;
      }
      var offset = target.id === heroId
        ? 0
        : Math.max(0, target.getBoundingClientRect().top + (global.scrollY || 0) - hdrOffset);
      scrollTo(offset);
    }

    if (enabled && typeof document !== "undefined") {
      global.addEventListener("wheel", onWheel, { passive: false });
      global.addEventListener("scroll", onScroll, { passive: true });
      global.addEventListener("keydown", onKeyDown, { passive: true });
      if (interceptAnchors) document.addEventListener("click", onAnchorClick);
    }

    return {
      scrollTo: scrollTo,
      stop: stop,
      isActive: function () { return rafId !== 0; },
      destroy: function () {
        destroyed = true;
        stop();
        if (enabled && typeof document !== "undefined") {
          global.removeEventListener("wheel", onWheel);
          global.removeEventListener("scroll", onScroll);
          global.removeEventListener("keydown", onKeyDown);
          if (interceptAnchors) document.removeEventListener("click", onAnchorClick);
        }
      }
    };
  }

  /* ================= 2. MORPHING AMBIENT BACKGROUND CANVAS ================= */
  var AMBIENT_MODES = ["hero", "lab", "config", "leather", "act", "wash", "water", "book"];
  var AMBIENT_IDLE_MS = 1600;
  var AMBIENT_FADE_MS = 460;

  var DEFAULT_PALETTES = {
    graphite: {
      isLight: false,
      primary: [201, 178, 139],
      secondary: [232, 224, 210],
      glow: [223, 201, 163],
      irA: [238, 128, 66],
      irB: [188, 68, 44],
      mist: [198, 212, 224],
      leatherA: [212, 164, 108],
      leatherB: [152, 98, 56],
      waterA: [148, 204, 232],
      waterB: [216, 238, 248],
      alpha: 1.0
    },
    racing: {
      isLight: false,
      primary: [212, 189, 148],
      secondary: [130, 176, 152],
      glow: [229, 209, 172],
      irA: [232, 124, 62],
      irB: [174, 66, 40],
      mist: [182, 208, 198],
      leatherA: [210, 172, 114],
      leatherB: [136, 94, 52],
      waterA: [144, 206, 212],
      waterB: [214, 240, 236],
      alpha: 1.0
    },
    espresso: {
      isLight: false,
      primary: [207, 175, 121],
      secondary: [228, 206, 176],
      glow: [226, 197, 146],
      irA: [240, 122, 58],
      irB: [182, 62, 38],
      mist: [214, 204, 190],
      leatherA: [222, 170, 112],
      leatherB: [148, 86, 48],
      waterA: [172, 206, 224],
      waterB: [228, 238, 244],
      alpha: 1.0
    },
    daybox: {
      isLight: true,
      primary: [168, 128, 64],
      secondary: [208, 178, 124],
      glow: [255, 248, 232],
      irA: [212, 114, 52],
      irB: [178, 86, 46],
      mist: [206, 192, 168],
      leatherA: [186, 128, 68],
      leatherB: [142, 88, 44],
      waterA: [96, 152, 186],
      waterB: [184, 214, 232],
      alpha: 0.85
    },
    porcelain: {
      isLight: true,
      primary: [158, 122, 64],
      secondary: [212, 190, 150],
      glow: [255, 252, 244],
      irA: [206, 112, 52],
      irB: [174, 82, 42],
      mist: [198, 192, 178],
      leatherA: [176, 124, 68],
      leatherB: [134, 84, 46],
      waterA: [92, 148, 184],
      waterB: [188, 216, 236],
      alpha: 0.80
    }
  };

  var KELVIN_DARK = {
    3000: [255, 188, 96],
    4500: [242, 232, 212],
    6500: [196, 220, 246]
  };
  var KELVIN_LIGHT = {
    3000: [214, 134, 46],
    4500: [170, 144, 104],
    6500: [108, 142, 182]
  };

  var DEFAULT_SECTION_MAP = [
    { id: "s-hero", mode: "hero" },
    { id: "s-manifesto", mode: "hero" },
    { id: "s-lab", mode: "lab" },
    { id: "s-config", mode: "config" },
    { id: "s-leather", mode: "leather" },
    { id: "s-act", mode: "act" },
    { id: "s-wash", mode: "wash" },
    { id: "s-water", mode: "water" },
    { id: "s-passport", mode: "wash" },
    { id: "s-book", mode: "book" }
  ];

  function rgba(rgb, a) {
    return "rgba(" + Math.round(rgb[0]) + "," + Math.round(rgb[1]) + "," + Math.round(rgb[2]) + "," + clamp(a, 0, 1).toFixed(3) + ")";
  }

  function mixRgb(a, b, t) {
    return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
  }

  function copyRgb(a) {
    return [a[0], a[1], a[2]];
  }

  function hashRand(seed) {
    var x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
    return x - Math.floor(x);
  }

  function getKelvinTarget(k, isLight) {
    var tbl = isLight ? KELVIN_LIGHT : KELVIN_DARK;
    if (k <= 3500) return tbl[3000];
    if (k >= 5500) return tbl[6500];
    return tbl[4500];
  }

  function makeZeroWeights() {
    var out = {};
    for (var i = 0; i < AMBIENT_MODES.length; i++) out[AMBIENT_MODES[i]] = 0;
    return out;
  }

  function normalizePalette(p, fallback) {
    var base = fallback || DEFAULT_PALETTES.graphite;
    p = p || {};
    return {
      isLight: Boolean(p.isLight),
      primary: copyRgb(p.primary || base.primary),
      secondary: copyRgb(p.secondary || base.secondary),
      glow: copyRgb(p.glow || base.glow),
      irA: copyRgb(p.irA || base.irA),
      irB: copyRgb(p.irB || base.irB),
      mist: copyRgb(p.mist || base.mist),
      leatherA: copyRgb(p.leatherA || base.leatherA),
      leatherB: copyRgb(p.leatherB || base.leatherB),
      waterA: copyRgb(p.waterA || base.waterA),
      waterB: copyRgb(p.waterB || base.waterB),
      alpha: typeof p.alpha === "number" ? p.alpha : base.alpha
    };
  }

  var activeAmbientInstances = new Set();

  function syncAmbientRafFlag() {
    var any = false;
    activeAmbientInstances.forEach(function (inst) {
      if (inst && inst.isActive && inst.isActive()) any = true;
    });
    rafState.ambientBg = any;
  }

  function initAmbientCanvas(opts) {
    opts = opts || {};
    var canvas = opts.canvas || (typeof document !== "undefined" ? document.getElementById("ambientBgCanvas") : null);
    if (!canvas && typeof document !== "undefined" && document.body) {
      canvas = document.createElement("canvas");
      canvas.id = "ambientBgCanvas";
      canvas.className = "ambient-bg-canvas";
      canvas.setAttribute("aria-hidden", "true");
      document.body.insertBefore(canvas, document.body.firstChild);
    }

    var ctx = null;
    try { ctx = canvas ? canvas.getContext("2d", { alpha: true }) : null; } catch (e) {}

    var defaultMode = AMBIENT_MODES.indexOf(opts.defaultMode) >= 0 ? opts.defaultMode : "hero";

    if (!ctx) {
      return {
        setTheme: function () {},
        setKelvin: function () {},
        setMode: function () {},
        wake: function () {},
        resize: function () {},
        destroy: function () {},
        isActive: function () { return false; },
        getStats: function () {
          return { mode: defaultMode, kelvin: 4500, theme: "graphite", frames: 0, active: false, weights: makeZeroWeights() };
        }
      };
    }

    var palettes = {};
    var baseKeys = Object.keys(DEFAULT_PALETTES);
    for (var bi = 0; bi < baseKeys.length; bi++) {
      var bk = baseKeys[bi];
      palettes[bk] = normalizePalette(DEFAULT_PALETTES[bk], DEFAULT_PALETTES.graphite);
    }
    if (opts.palettes && typeof opts.palettes === "object") {
      Object.keys(opts.palettes).forEach(function (pk) {
        palettes[pk] = normalizePalette(opts.palettes[pk], palettes[pk] || DEFAULT_PALETTES.graphite);
      });
    }

    var reduced = Boolean(opts.reducedMotion || isReducedMotion());
    var initialTheme = opts.theme || (docEl && docEl.getAttribute("data-theme")) || "graphite";
    var themeId = palettes[initialTheme] ? initialTheme : "graphite";
    var curPal = normalizePalette(palettes[themeId]);
    var tgtPal = palettes[themeId];

    var kelvin = Number(opts.kelvin) || 4500;
    var curKelvinRgb = copyRgb(getKelvinTarget(kelvin, tgtPal.isLight));
    var tgtKelvinRgb = getKelvinTarget(kelvin, tgtPal.isLight);

    var forcedMode = opts.mode && AMBIENT_MODES.indexOf(opts.mode) >= 0 ? opts.mode : "";
    var weights = makeZeroWeights();
    var tWeights = makeZeroWeights();
    weights[forcedMode || defaultMode] = 1;
    tWeights[forcedMode || defaultMode] = 1;
    var activeMode = forcedMode || defaultMode;

    var vw = 1;
    var vh = 1;
    var dpr = 1;
    var isMobile = false;
    var rafId = 0;
    var lastTs = 0;
    var lastActivityTs = performance.now();
    var simTime = 0;
    var frames = 0;
    var scrollY = global.scrollY || 0;
    var scrollVel = 0;
    var prevScrollY = scrollY;
    var mx = 0.56;
    var my = 0.42;
    var tmx = mx;
    var tmy = my;
    var destroyed = false;

    var sections = [];
    if (Array.isArray(opts.sections) && opts.sections.length) {
      for (var si = 0; si < opts.sections.length; si++) {
        var item = opts.sections[si];
        var el = item.el || (item.id ? document.getElementById(item.id) : null);
        var mode = AMBIENT_MODES.indexOf(item.mode) >= 0 ? item.mode : defaultMode;
        if (el) sections.push({ el: el, mode: mode });
      }
    } else {
      var tagged = document.querySelectorAll ? document.querySelectorAll("[data-ambient-mode]") : [];
      if (tagged.length) {
        for (var ti = 0; ti < tagged.length; ti++) {
          var tMode = tagged[ti].getAttribute("data-ambient-mode");
          if (AMBIENT_MODES.indexOf(tMode) >= 0) sections.push({ el: tagged[ti], mode: tMode });
        }
      } else {
        for (var di = 0; di < DEFAULT_SECTION_MAP.length; di++) {
          var dEl = document.getElementById(DEFAULT_SECTION_MAP[di].id);
          if (dEl) sections.push({ el: dEl, mode: DEFAULT_SECTION_MAP[di].mode });
        }
      }
    }

    var particles = [];
    var bokeh = [];
    var embers = [];

    function initPools() {
      var count = isMobile ? 18 : 36;
      particles = [];
      for (var i = 0; i < count; i++) {
        var seed = i + 1;
        var layer = hashRand(seed * 3.1) > 0.48 ? 1 : 0;
        particles.push({
          x: hashRand(seed * 7.3),
          y: hashRand(seed * 11.7),
          r: layer ? (1.35 + hashRand(seed * 2.9) * 1.9) : (0.75 + hashRand(seed * 4.3) * 0.95),
          depth: layer ? (0.72 + hashRand(seed * 5.7) * 0.55) : (0.28 + hashRand(seed * 6.1) * 0.30),
          vx: (hashRand(seed * 13.1) - 0.5) * 0.012,
          vy: -(0.006 + hashRand(seed * 17.9) * 0.016),
          ph: hashRand(seed * 19.3) * Math.PI * 2,
          tw: 0.9 + hashRand(seed * 23.7) * 1.5,
          kind: layer ? "near" : "far"
        });
      }

      var bCount = isMobile ? 10 : 18;
      bokeh = [];
      for (var j = 0; j < bCount; j++) {
        var bs = j + 101;
        var fg = j < Math.round(bCount * 0.42);
        bokeh.push({
          x: hashRand(bs * 5.1),
          y: hashRand(bs * 8.9),
          r: fg ? (0.024 + hashRand(bs * 3.7) * 0.032) : (0.048 + hashRand(bs * 4.1) * 0.068),
          sp: fg ? (0.010 + hashRand(bs * 6.7) * 0.012) : (0.004 + hashRand(bs * 7.1) * 0.007),
          ph: hashRand(bs * 12.3) * Math.PI * 2,
          fg: fg,
          drift: (hashRand(bs * 15.7) - 0.5) * 0.018
        });
      }

      var eCount = isMobile ? 12 : 24;
      embers = [];
      for (var k = 0; k < eCount; k++) {
        var es = k + 211;
        embers.push({
          x: hashRand(es * 9.3),
          ph: hashRand(es * 14.9),
          r: 1.0 + hashRand(es * 3.3) * 2.1,
          sp: 0.065 + hashRand(es * 5.9) * 0.085,
          sway: 0.012 + hashRand(es * 8.3) * 0.024,
          freq: 2.0 + hashRand(es * 11.1) * 2.8,
          bias: k % 3 === 0 ? "edge" : "spread"
        });
      }
    }

    function sizeCanvas() {
      vw = Math.max(1, global.innerWidth || 1);
      vh = Math.max(1, global.innerHeight || 1);
      dpr = Math.min(global.devicePixelRatio || 1, 1.5);
      var mobileNow = vw <= 759;
      var poolChanged = particles.length === 0 || mobileNow !== isMobile;
      isMobile = mobileNow;
      var w = Math.round(vw * dpr);
      var h = Math.round(vh * dpr);
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (poolChanged) initPools();
    }

    function computeTargetWeights() {
      var next = makeZeroWeights();
      if (forcedMode) {
        next[forcedMode] = 1;
        tWeights = next;
        activeMode = forcedMode;
        return;
      }

      var bandTop = 0;
      var bandBot = vh;
      var anyHit = false;

      for (var i = 0; i < sections.length; i++) {
        var item = sections[i];
        var rect = item.el.getBoundingClientRect();
        var overlap = Math.min(rect.bottom, bandBot) - Math.max(rect.top, bandTop);
        if (overlap > 0) {
          var mid = (rect.top + rect.bottom) * 0.5;
          var dist = Math.abs(mid - vh * 0.46) / Math.max(1, vh * 0.85);
          var centerBoost = Math.max(0.55, 1.45 - dist * 0.65);
          next[item.mode] += overlap * centerBoost;
          anyHit = true;
        }
      }

      if (!anyHit) {
        next[defaultMode] = 1;
      } else {
        var total = 0;
        for (var m = 0; m < AMBIENT_MODES.length; m++) total += next[AMBIENT_MODES[m]];
        if (total > 0) {
          for (var n = 0; n < AMBIENT_MODES.length; n++) next[AMBIENT_MODES[n]] /= total;
        }
      }

      var probeY = vh * 0.42;
      var bestMode = defaultMode;
      var bestVal = -1;
      for (var p = 0; p < sections.length; p++) {
        var pr = sections[p].el.getBoundingClientRect();
        if (pr.top <= probeY && pr.bottom >= probeY) {
          bestMode = sections[p].mode;
          bestVal = 999;
          break;
        }
      }
      if (bestVal < 0) {
        for (var q = 0; q < AMBIENT_MODES.length; q++) {
          var mk = AMBIENT_MODES[q];
          if (next[mk] > bestVal) {
            bestVal = next[mk];
            bestMode = mk;
          }
        }
      }
      tWeights = next;
      activeMode = bestMode;
    }

    function snapStateToTarget() {
      for (var i = 0; i < AMBIENT_MODES.length; i++) {
        var k = AMBIENT_MODES[i];
        weights[k] = tWeights[k];
      }
      curPal = normalizePalette(tgtPal);
      curKelvinRgb = copyRgb(tgtKelvinRgb);
      mx = tmx;
      my = tmy;
    }

    function stepLerp(rate) {
      var settled = true;
      for (var i = 0; i < AMBIENT_MODES.length; i++) {
        var k = AMBIENT_MODES[i];
        var dw = tWeights[k] - weights[k];
        if (Math.abs(dw) > 0.0025) {
          weights[k] += dw * rate;
          settled = false;
        } else {
          weights[k] = tWeights[k];
        }
      }

      var cRate = rate * 1.15;
      var dk = Math.abs(tgtKelvinRgb[0] - curKelvinRgb[0]) + Math.abs(tgtKelvinRgb[1] - curKelvinRgb[1]) + Math.abs(tgtKelvinRgb[2] - curKelvinRgb[2]);
      if (dk > 1.2) {
        curKelvinRgb = mixRgb(curKelvinRgb, tgtKelvinRgb, cRate);
        settled = false;
      } else {
        curKelvinRgb = copyRgb(tgtKelvinRgb);
      }

      curPal.isLight = tgtPal.isLight;
      var dp = Math.abs(tgtPal.primary[0] - curPal.primary[0]) +
        Math.abs(tgtPal.mist[0] - curPal.mist[0]) +
        Math.abs(tgtPal.leatherA[0] - curPal.leatherA[0]) +
        Math.abs(tgtPal.waterA[0] - curPal.waterA[0]) +
        Math.abs(tgtPal.alpha - curPal.alpha);
      if (dp > 1.0) {
        curPal.primary = mixRgb(curPal.primary, tgtPal.primary, cRate);
        curPal.secondary = mixRgb(curPal.secondary, tgtPal.secondary, cRate);
        curPal.glow = mixRgb(curPal.glow, tgtPal.glow, cRate);
        curPal.irA = mixRgb(curPal.irA, tgtPal.irA, cRate);
        curPal.irB = mixRgb(curPal.irB, tgtPal.irB, cRate);
        curPal.mist = mixRgb(curPal.mist, tgtPal.mist, cRate);
        curPal.leatherA = mixRgb(curPal.leatherA, tgtPal.leatherA, cRate);
        curPal.leatherB = mixRgb(curPal.leatherB, tgtPal.leatherB, cRate);
        curPal.waterA = mixRgb(curPal.waterA, tgtPal.waterA, cRate);
        curPal.waterB = mixRgb(curPal.waterB, tgtPal.waterB, cRate);
        curPal.alpha = lerp(curPal.alpha, tgtPal.alpha, cRate);
        settled = false;
      } else {
        curPal = normalizePalette(tgtPal);
      }

      var dmx = tmx - mx;
      var dmy = tmy - my;
      if (Math.abs(dmx) > 0.0015 || Math.abs(dmy) > 0.0015) {
        mx += dmx * 0.09;
        my += dmy * 0.09;
        settled = false;
      } else {
        mx = tmx;
        my = tmy;
      }

      return settled;
    }

    function drawHeroAtmosphere(w, pal, t) {
      var light = pal.isLight;
      var a = w * pal.alpha;

      ctx.save();
      ctx.globalCompositeOperation = light ? "source-over" : "screen";

      var bx = vw * (0.68 + Math.sin(t * 0.18) * 0.04 + (mx - 0.5) * 0.06);
      ctx.save();
      ctx.translate(bx, vh * 0.42);
      ctx.rotate(0.46);
      ctx.scale(0.56, 1.45);
      var beamR = Math.max(vw, vh) * 0.72;
      var grad = ctx.createRadialGradient(0, -beamR * 0.12, 0, 0, 0, beamR);
      if (light) {
        grad.addColorStop(0, rgba(pal.glow, 0.28 * a));
        grad.addColorStop(0.36, rgba(pal.secondary, 0.13 * a));
        grad.addColorStop(0.72, rgba(pal.primary, 0.04 * a));
        grad.addColorStop(1, rgba(pal.primary, 0));
      } else {
        grad.addColorStop(0, rgba(pal.glow, 0.18 * a));
        grad.addColorStop(0.38, rgba(pal.primary, 0.08 * a));
        grad.addColorStop(0.74, rgba(pal.secondary, 0.025 * a));
        grad.addColorStop(1, rgba(pal.primary, 0));
      }
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, 0, beamR, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      var pool = ctx.createRadialGradient(vw * 0.24, vh * 0.62, 0, vw * 0.24, vh * 0.62, Math.max(vw, vh) * 0.46);
      pool.addColorStop(0, rgba(light ? pal.secondary : pal.primary, (light ? 0.12 : 0.11) * a));
      pool.addColorStop(1, rgba(pal.primary, 0));
      ctx.fillStyle = pool;
      ctx.fillRect(0, 0, vw, vh);

      for (var i = 0; i < particles.length; i++) {
        var p = particles[i];
        var px = ((p.x + p.vx * t + (mx - 0.5) * 0.024 * p.depth) % 1 + 1) % 1 * vw;
        var py = ((p.y + p.vy * t * 0.45) % 1 + 1) % 1 * vh;
        var twinkle = 0.45 + 0.55 * Math.sin(t * p.tw + p.ph);
        var rad = p.r * (light ? 1.55 : 2.1);
        var pAlpha = (p.kind === "near" ? (light ? 0.24 : 0.34) : (light ? 0.14 : 0.18)) * twinkle * a;

        var mg = ctx.createRadialGradient(px, py, 0, px, py, rad * 3.2);
        mg.addColorStop(0, rgba(light ? pal.primary : pal.glow, pAlpha));
        mg.addColorStop(0.45, rgba(pal.primary, pAlpha * 0.35));
        mg.addColorStop(1, rgba(pal.primary, 0));
        ctx.fillStyle = mg;
        ctx.beginPath();
        ctx.arc(px, py, rad * 3.2, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = rgba(light ? pal.primary : pal.secondary, pAlpha * 0.9);
        ctx.beginPath();
        ctx.arc(px, py, Math.max(0.6, p.r * 0.65), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    function drawLabCaustics(w, pal, t) {
      var light = pal.isLight;
      var a = w * pal.alpha;
      var kCol = curKelvinRgb;

      ctx.save();
      ctx.globalCompositeOperation = light ? "source-over" : "screen";

      var cx = vw * (0.50 + (mx - 0.5) * 0.14);
      var cy = vh * (0.48 + (my - 0.5) * 0.08);
      var bigR = Math.max(vw, vh) * 0.64;
      var wash = ctx.createRadialGradient(cx, cy, bigR * 0.04, cx, cy, bigR);
      wash.addColorStop(0, rgba(kCol, (light ? 0.14 : 0.20) * a));
      wash.addColorStop(0.48, rgba(kCol, (light ? 0.065 : 0.085) * a));
      wash.addColorStop(1, rgba(kCol, 0));
      ctx.fillStyle = wash;
      ctx.fillRect(0, 0, vw, vh);

      var leftLobe = ctx.createRadialGradient(vw * 0.06, vh * 0.36 + Math.sin(t * 0.5) * 28, 0, vw * 0.06, vh * 0.36, vw * 0.30);
      leftLobe.addColorStop(0, rgba(kCol, (light ? 0.16 : 0.22) * a));
      leftLobe.addColorStop(1, rgba(kCol, 0));
      ctx.fillStyle = leftLobe;
      ctx.fillRect(0, 0, vw * 0.42, vh);

      var rightLobe = ctx.createRadialGradient(vw * 0.94, vh * 0.62 + Math.cos(t * 0.42) * 32, 0, vw * 0.94, vh * 0.62, vw * 0.32);
      rightLobe.addColorStop(0, rgba(kCol, (light ? 0.15 : 0.20) * a));
      rightLobe.addColorStop(1, rgba(kCol, 0));
      ctx.fillStyle = rightLobe;
      ctx.fillRect(vw * 0.58, 0, vw * 0.42, vh);

      var ribbons = isMobile ? 4 : 6;
      for (var r = 0; r < ribbons; r++) {
        var frac = r / Math.max(1, ribbons - 1);
        var baseY = vh * (0.14 + frac * 0.72);
        var amp = (20 + r * 7) * (isMobile ? 0.65 : 1);
        var phase = t * (0.34 + r * 0.06) + r * 1.1;

        var rg = ctx.createLinearGradient(0, baseY - amp, vw, baseY + amp);
        rg.addColorStop(0, rgba(kCol, 0));
        rg.addColorStop(0.18, rgba(kCol, (light ? 0.13 : 0.17) * a));
        rg.addColorStop(0.5, rgba(kCol, (light ? 0.06 : 0.10) * a));
        rg.addColorStop(0.82, rgba(kCol, (light ? 0.14 : 0.19) * a));
        rg.addColorStop(1, rgba(kCol, 0));

        ctx.strokeStyle = rg;
        ctx.lineWidth = (r % 2 === 0 ? 2.2 : 1.15);
        ctx.beginPath();
        for (var x = 0; x <= vw; x += isMobile ? 36 : 48) {
          var nx = x / vw;
          var y = baseY + Math.sin(nx * 5.2 + phase) * amp + Math.cos(nx * 2.8 - phase * 0.7) * (amp * 0.45);
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();

        if (r % 2 === 0) {
          ctx.strokeStyle = rgba(kCol, (light ? 0.05 : 0.065) * a);
          ctx.lineWidth = 10;
          ctx.stroke();
        }
      }

      var lines = isMobile ? 2 : 4;
      for (var li = 0; li < lines; li++) {
        var lx = vw * (0.04 + (li / (lines - 1 || 1)) * 0.92 + Math.sin(t * 0.22 + li * 1.9) * 0.018);
        if (lx > vw * 0.18 && lx < vw * 0.82 && !isMobile) continue;
        var lg = ctx.createLinearGradient(0, 0, 0, vh);
        lg.addColorStop(0, rgba(kCol, 0));
        lg.addColorStop(0.5, rgba(kCol, (light ? 0.16 : 0.22) * a));
        lg.addColorStop(1, rgba(kCol, 0));
        ctx.strokeStyle = lg;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(lx, 0);
        ctx.lineTo(lx, vh);
        ctx.stroke();
      }

      ctx.restore();
    }

    function drawConfigParallax(w, pal, t) {
      var light = pal.isLight;
      var a = w * pal.alpha;

      ctx.save();
      ctx.globalCompositeOperation = light ? "source-over" : "screen";

      var bandX = (mx * 0.68 + 0.16) * vw;
      var bandY = (my * 0.38 + 0.28) * vh;
      ctx.save();
      ctx.translate(bandX, bandY);
      ctx.rotate(-0.52);
      ctx.scale(0.55, 1.55);
      var sheenR = Math.max(vw, vh) * 0.56;
      var bg = ctx.createRadialGradient(0, 0, 0, 0, 0, sheenR);
      if (light) {
        bg.addColorStop(0, rgba(pal.glow, 0.44 * a));
        bg.addColorStop(0.34, rgba(pal.secondary, 0.20 * a));
        bg.addColorStop(0.68, rgba(pal.primary, 0.06 * a));
        bg.addColorStop(1, rgba(pal.primary, 0));
      } else {
        bg.addColorStop(0, rgba(pal.glow, 0.19 * a));
        bg.addColorStop(0.38, rgba(pal.primary, 0.095 * a));
        bg.addColorStop(0.72, rgba(pal.primary, 0.028 * a));
        bg.addColorStop(1, rgba(pal.primary, 0));
      }
      ctx.fillStyle = bg;
      ctx.beginPath();
      ctx.arc(0, 0, sheenR, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      var corner = ctx.createRadialGradient(vw * 0.88, vh * 0.22, 0, vw * 0.88, vh * 0.22, vw * 0.42);
      corner.addColorStop(0, rgba(pal.primary, (light ? 0.14 : 0.16) * a));
      corner.addColorStop(1, rgba(pal.primary, 0));
      ctx.fillStyle = corner;
      ctx.fillRect(0, 0, vw, vh);

      var sShift = scrollY * 0.00042;
      for (var i = 0; i < particles.length; i++) {
        var p = particles[i];
        var ox = (mx - 0.5) * 0.036 * p.depth;
        var oy = (my - 0.5) * 0.024 * p.depth - sShift * p.depth;
        var px = ((p.x + ox + Math.sin(t * 0.28 + p.ph) * 0.012) % 1 + 1) % 1 * vw;
        var py = ((p.y + oy + p.vy * t * 0.22) % 1 + 1) % 1 * vh;
        var tw = 0.55 + 0.45 * Math.sin(t * p.tw + p.ph);
        var pa = (p.kind === "near" ? (light ? 0.46 : 0.62) : (light ? 0.24 : 0.30)) * tw * a;

        if (p.kind === "near") {
          ctx.save();
          ctx.translate(px, py);
          ctx.rotate(-0.42);
          ctx.fillStyle = rgba(light ? pal.primary : pal.glow, pa);
          ctx.fillRect(-p.r * 2.1, -0.75, p.r * 4.2, 1.5);
          ctx.restore();
        } else {
          ctx.fillStyle = rgba(light ? pal.primary : pal.secondary, pa);
          ctx.beginPath();
          ctx.arc(px, py, p.r * 1.15, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      ctx.restore();
    }

    /* Warm silky satin/leather sheen for craftsman/atelier flagship ("Remisnyk") */
    function drawLeatherSilk(w, pal, t) {
      var light = pal.isLight;
      var a = w * pal.alpha;
      var breathe = 0.90 + 0.10 * Math.sin(t * 0.62);

      ctx.save();
      ctx.globalCompositeOperation = light ? "source-over" : "screen";

      // Primary supple silk-grain ellipse rolling across surface with cursor
      var sx = vw * (0.48 + Math.sin(t * 0.22) * 0.06 + (mx - 0.5) * 0.20);
      var sy = vh * (0.46 + Math.cos(t * 0.19) * 0.04 + (my - 0.5) * 0.14);
      ctx.save();
      ctx.translate(sx, sy);
      ctx.rotate(-0.34 + (mx - 0.5) * 0.08);
      ctx.scale(1.38, 0.52);
      var silkR = Math.max(vw, vh) * 0.58;
      var sg = ctx.createRadialGradient(0, 0, 0, 0, 0, silkR);
      if (light) {
        sg.addColorStop(0, rgba(pal.glow, 0.34 * breathe * a));
        sg.addColorStop(0.36, rgba(pal.leatherA, 0.16 * a));
        sg.addColorStop(0.72, rgba(pal.leatherB, 0.05 * a));
        sg.addColorStop(1, rgba(pal.leatherB, 0));
      } else {
        sg.addColorStop(0, rgba(pal.leatherA, 0.22 * breathe * a));
        sg.addColorStop(0.38, rgba(pal.primary, 0.11 * a));
        sg.addColorStop(0.74, rgba(pal.leatherB, 0.035 * a));
        sg.addColorStop(1, rgba(pal.leatherB, 0));
      }
      ctx.fillStyle = sg;
      ctx.beginPath();
      ctx.arc(0, 0, silkR, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Secondary warm corner counter-fold pool
      var foldR = Math.max(vw, vh) * 0.48;
      var fold = ctx.createRadialGradient(vw * 0.16, vh * 0.78, 0, vw * 0.16, vh * 0.78, foldR);
      fold.addColorStop(0, rgba(pal.leatherA, (light ? 0.12 : 0.15) * a));
      fold.addColorStop(0.55, rgba(pal.leatherB, (light ? 0.045 : 0.06) * a));
      fold.addColorStop(1, rgba(pal.leatherB, 0));
      ctx.fillStyle = fold;
      ctx.fillRect(0, 0, vw, vh);

      // Gentle warm velvet motes drifting along leather grain
      var grainCount = isMobile ? 10 : 18;
      for (var i = 0; i < grainCount; i++) {
        var p = particles[i];
        var gx = ((p.x + Math.sin(t * 0.20 + p.ph) * 0.015 + (mx - 0.5) * 0.018 * p.depth) % 1 + 1) % 1 * vw;
        var gy = ((p.y + Math.cos(t * 0.16 + p.ph) * 0.012) % 1 + 1) % 1 * vh;
        var ga = (0.4 + 0.6 * Math.sin(t * 0.8 + p.ph)) * (light ? 0.18 : 0.24) * a;
        var mr = p.r * 2.4;
        var mg = ctx.createRadialGradient(gx, gy, 0, gx, gy, mr);
        mg.addColorStop(0, rgba(light ? pal.leatherB : pal.glow, ga));
        mg.addColorStop(1, rgba(pal.leatherA, 0));
        ctx.fillStyle = mg;
        ctx.beginPath();
        ctx.arc(gx, gy, mr, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    }

    function drawActInfrared(w, pal, t) {
      var light = pal.isLight;
      var a = w * pal.alpha;
      var breathe = 0.86 + 0.14 * Math.sin(t * 1.15);

      ctx.save();
      ctx.globalCompositeOperation = light ? "source-over" : "screen";

      var haloA = ctx.createRadialGradient(vw * 0.14, vh * 0.78, 0, vw * 0.14, vh * 0.78, Math.max(vw, vh) * 0.56);
      haloA.addColorStop(0, rgba(pal.irA, (light ? 0.14 : 0.24) * breathe * a));
      haloA.addColorStop(0.45, rgba(pal.irB, (light ? 0.065 : 0.11) * breathe * a));
      haloA.addColorStop(1, rgba(pal.irB, 0));
      ctx.fillStyle = haloA;
      ctx.fillRect(0, 0, vw, vh);

      var haloB = ctx.createRadialGradient(vw * 0.88, vh * 0.24, 0, vw * 0.88, vh * 0.24, Math.max(vw, vh) * 0.48);
      haloB.addColorStop(0, rgba(pal.irA, (light ? 0.11 : 0.18) * (1.06 - (breathe - 0.86) * 0.5) * a));
      haloB.addColorStop(0.5, rgba(pal.irB, (light ? 0.045 : 0.08) * a));
      haloB.addColorStop(1, rgba(pal.irB, 0));
      ctx.fillStyle = haloB;
      ctx.fillRect(0, 0, vw, vh);

      var cols = isMobile ? 3 : 5;
      for (var c = 0; c < cols; c++) {
        var cx = vw * (0.06 + (c / (cols - 1 || 1)) * 0.88);
        if (cx > vw * 0.20 && cx < vw * 0.80 && !isMobile) continue;
        var cg = ctx.createLinearGradient(0, vh, 0, vh * 0.12);
        cg.addColorStop(0, rgba(pal.irA, 0));
        cg.addColorStop(0.35, rgba(pal.irA, (light ? 0.07 : 0.12) * a));
        cg.addColorStop(0.75, rgba(pal.irB, (light ? 0.03 : 0.05) * a));
        cg.addColorStop(1, rgba(pal.irB, 0));
        ctx.strokeStyle = cg;
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        for (var y = vh; y >= 0; y -= 44) {
          var ny = 1 - y / vh;
          var x = cx + Math.sin(ny * 5.6 - t * 1.4 + c * 2.1) * 14;
          if (y === vh) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }

      for (var i = 0; i < embers.length; i++) {
        var e = embers[i];
        var ph = (e.ph + t * e.sp) % 1;
        var life = Math.sin(ph * Math.PI);
        var baseX = e.bias === "edge"
          ? (i % 2 === 0 ? 0.02 + e.x * 0.16 : 0.82 + e.x * 0.16)
          : e.x;
        var ex = (baseX + Math.sin(ph * Math.PI * e.freq + i) * e.sway) * vw;
        var ey = (1.04 - ph * 1.08) * vh;
        var ea = life * (light ? 0.34 : 0.56) * a;
        var er = e.r * 3.4;

        var eg = ctx.createRadialGradient(ex, ey, 0, ex, ey, er);
        eg.addColorStop(0, rgba(light ? pal.irA : [255, 224, 178], ea));
        eg.addColorStop(0.38, rgba(pal.irA, ea * 0.45));
        eg.addColorStop(1, rgba(pal.irB, 0));
        ctx.fillStyle = eg;
        ctx.beginPath();
        ctx.arc(ex, ey, er, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = rgba(light ? pal.irB : [255, 236, 204], ea * 0.92);
        ctx.beginPath();
        ctx.arc(ex, ey, Math.max(0.7, e.r * 0.55), 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    }

    function drawWashBokeh(w, pal, t) {
      var light = pal.isLight;
      var a = w * pal.alpha;

      ctx.save();
      ctx.globalCompositeOperation = light ? "source-over" : "screen";

      var mistShift = Math.sin(t * 0.24) * vw * 0.06;
      var mg1 = ctx.createRadialGradient(vw * 0.24 + mistShift, vh * 0.24, 0, vw * 0.24 + mistShift, vh * 0.24, Math.max(vw, vh) * 0.54);
      mg1.addColorStop(0, rgba(pal.mist, (light ? 0.20 : 0.24) * a));
      mg1.addColorStop(0.55, rgba(pal.mist, (light ? 0.08 : 0.09) * a));
      mg1.addColorStop(1, rgba(pal.mist, 0));
      ctx.fillStyle = mg1;
      ctx.fillRect(0, 0, vw, vh);

      var mg2 = ctx.createRadialGradient(vw * 0.80 - mistShift, vh * 0.68, 0, vw * 0.80 - mistShift, vh * 0.68, Math.max(vw, vh) * 0.50);
      mg2.addColorStop(0, rgba(pal.mist, (light ? 0.16 : 0.20) * a));
      mg2.addColorStop(0.55, rgba(pal.mist, (light ? 0.06 : 0.075) * a));
      mg2.addColorStop(1, rgba(pal.mist, 0));
      ctx.fillStyle = mg2;
      ctx.fillRect(0, 0, vw, vh);

      var minDim = Math.min(vw, vh);
      for (var i = 0; i < bokeh.length; i++) {
        var b = bokeh[i];
        var bx = ((b.x + Math.sin(t * 0.32 + b.ph) * b.drift + (mx - 0.5) * (b.fg ? 0.025 : 0.010)) % 1 + 1) % 1 * vw;
        var by = ((b.y + t * b.sp * (b.fg ? 1.0 : 0.55)) % 1 + 1) % 1 * vh;
        var br = b.r * minDim * 1.12;
        var pulse = 0.76 + 0.24 * Math.sin(t * 0.7 + b.ph);

        if (b.fg) {
          var ringA = (light ? 0.30 : 0.38) * pulse * a;
          var fillG = ctx.createRadialGradient(bx - br * 0.25, by - br * 0.25, br * 0.08, bx, by, br);
          fillG.addColorStop(0, rgba(light ? pal.glow : pal.mist, ringA * 0.38));
          fillG.addColorStop(0.74, rgba(pal.mist, ringA * 0.08));
          fillG.addColorStop(0.94, rgba(light ? pal.primary : pal.mist, ringA * 0.68));
          fillG.addColorStop(1, rgba(pal.mist, 0));
          ctx.fillStyle = fillG;
          ctx.beginPath();
          ctx.arc(bx, by, br, 0, Math.PI * 2);
          ctx.fill();

          ctx.strokeStyle = rgba(light ? pal.primary : [238, 244, 250], ringA * 0.78);
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.arc(bx, by, br * 0.94, Math.PI * 1.06, Math.PI * 1.62);
          ctx.stroke();

          ctx.fillStyle = rgba(light ? pal.glow : [255, 255, 255], ringA * 1.0);
          ctx.beginPath();
          ctx.arc(bx - br * 0.42, by - br * 0.38, Math.max(1.5, br * 0.085), 0, Math.PI * 2);
          ctx.fill();
        } else {
          var bgA = (light ? 0.14 : 0.18) * pulse * a;
          var disk = ctx.createRadialGradient(bx, by, 0, bx, by, br);
          disk.addColorStop(0, rgba(light ? pal.glow : pal.mist, bgA * 0.68));
          disk.addColorStop(0.70, rgba(pal.mist, bgA * 0.36));
          disk.addColorStop(1, rgba(pal.mist, 0));
          ctx.fillStyle = disk;
          ctx.beginPath();
          ctx.arc(bx, by, br, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      ctx.restore();
    }

    /* Flowing water stream ribbons + aqueous bokeh for wash-bay flagship ("Post 35") */
    function drawWaterFlow(w, pal, t) {
      var light = pal.isLight;
      var a = w * pal.alpha;

      ctx.save();
      ctx.globalCompositeOperation = light ? "source-over" : "screen";

      // Soft ambient aqueous mist pools
      var p1 = ctx.createRadialGradient(vw * (0.28 + (mx - 0.5) * 0.08), vh * 0.32, 0, vw * 0.28, vh * 0.32, Math.max(vw, vh) * 0.54);
      p1.addColorStop(0, rgba(pal.waterA, (light ? 0.16 : 0.22) * a));
      p1.addColorStop(0.55, rgba(pal.waterB, (light ? 0.06 : 0.08) * a));
      p1.addColorStop(1, rgba(pal.waterA, 0));
      ctx.fillStyle = p1;
      ctx.fillRect(0, 0, vw, vh);

      var p2 = ctx.createRadialGradient(vw * 0.78, vh * 0.72, 0, vw * 0.78, vh * 0.72, Math.max(vw, vh) * 0.48);
      p2.addColorStop(0, rgba(pal.waterB, (light ? 0.12 : 0.16) * a));
      p2.addColorStop(1, rgba(pal.waterA, 0));
      ctx.fillStyle = p2;
      ctx.fillRect(0, 0, vw, vh);

      // Smooth flowing water stream ribbons
      var streams = isMobile ? 3 : 5;
      for (var s = 0; s < streams; s++) {
        var frac = s / Math.max(1, streams - 1);
        var sy = vh * (0.18 + frac * 0.64);
        var amp = (16 + s * 6) * (isMobile ? 0.65 : 1);
        var ph = t * (0.55 + s * 0.09) + s * 1.3;
        var lg = ctx.createLinearGradient(0, sy - amp, vw, sy + amp);
        lg.addColorStop(0, rgba(pal.waterA, 0));
        lg.addColorStop(0.25, rgba(pal.waterB, (light ? 0.14 : 0.18) * a));
        lg.addColorStop(0.60, rgba(pal.waterA, (light ? 0.12 : 0.16) * a));
        lg.addColorStop(1, rgba(pal.waterA, 0));
        ctx.strokeStyle = lg;
        ctx.lineWidth = s % 2 === 0 ? 2.4 : 1.3;
        ctx.beginPath();
        for (var x = 0; x <= vw; x += isMobile ? 34 : 44) {
          var nx = x / vw;
          var y = sy + Math.sin(nx * 4.8 - ph) * amp + Math.cos(nx * 2.4 + ph * 0.6) * (amp * 0.35);
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }

      // Drifting water droplets / bokeh rings along current
      var minDim = Math.min(vw, vh);
      for (var i = 0; i < bokeh.length; i++) {
        var b = bokeh[i];
        var bx = ((b.x + t * b.sp * 1.25 + (mx - 0.5) * 0.024) % 1 + 1) % 1 * vw;
        var by = ((b.y + Math.sin(t * 0.45 + b.ph) * 0.028 + t * b.sp * 0.5) % 1 + 1) % 1 * vh;
        var br = b.r * minDim * 1.05;
        var pulse = 0.78 + 0.22 * Math.sin(t * 0.85 + b.ph);
        var ringA = (b.fg ? (light ? 0.28 : 0.36) : (light ? 0.14 : 0.18)) * pulse * a;
        var dg = ctx.createRadialGradient(bx - br * 0.22, by - br * 0.22, br * 0.06, bx, by, br);
        dg.addColorStop(0, rgba(pal.waterB, ringA * 0.45));
        dg.addColorStop(0.76, rgba(pal.waterA, ringA * 0.12));
        dg.addColorStop(0.95, rgba(pal.waterB, ringA * 0.65));
        dg.addColorStop(1, rgba(pal.waterA, 0));
        ctx.fillStyle = dg;
        ctx.beginPath();
        ctx.arc(bx, by, br, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    }

    function drawBookSpotlight(w, pal, t) {
      var light = pal.isLight;
      var a = w * pal.alpha;
      var breathe = 0.88 + 0.12 * Math.sin(t * 0.72);

      ctx.save();
      ctx.globalCompositeOperation = light ? "source-over" : "screen";

      var topX = vw * 0.56;
      ctx.save();
      ctx.translate(topX, vh * 0.08);
      ctx.scale(1.18, 0.95);
      var coneR = Math.max(vw * 0.52, vh * 0.88);
      var cone = ctx.createRadialGradient(0, 0, 0, 0, 0, coneR);
      cone.addColorStop(0, rgba(pal.glow, (light ? 0.28 : 0.20) * breathe * a));
      cone.addColorStop(0.28, rgba(pal.primary, (light ? 0.14 : 0.115) * breathe * a));
      cone.addColorStop(0.64, rgba(pal.primary, (light ? 0.045 : 0.038) * breathe * a));
      cone.addColorStop(1, rgba(pal.primary, 0));
      ctx.fillStyle = cone;
      ctx.beginPath();
      ctx.arc(0, 0, coneR, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      var spot = ctx.createRadialGradient(topX, vh * 0.24, 0, topX, vh * 0.24, Math.max(vw, vh) * 0.34);
      spot.addColorStop(0, rgba(light ? pal.glow : pal.primary, (light ? 0.18 : 0.10) * breathe * a));
      spot.addColorStop(1, rgba(pal.primary, 0));
      ctx.fillStyle = spot;
      ctx.fillRect(0, 0, vw, vh);

      var specks = isMobile ? 6 : 12;
      for (var i = 0; i < specks; i++) {
        var p = particles[i];
        var sx = topX + (p.x - 0.5) * vw * 0.58 + Math.sin(t * 0.35 + p.ph) * 14;
        var sy = ((p.y + t * 0.008) % 1) * vh * 0.78;
        var sa = (0.35 + 0.65 * Math.sin(t * 0.8 + p.ph)) * (light ? 0.22 : 0.28) * a;
        ctx.fillStyle = rgba(light ? pal.primary : pal.glow, sa);
        ctx.beginPath();
        ctx.arc(sx, sy, Math.max(0.8, p.r * 0.9), 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    }

    function renderFrame() {
      ctx.clearRect(0, 0, vw, vh);
      if (weights.hero > 0.015) drawHeroAtmosphere(weights.hero, curPal, simTime);
      if (weights.lab > 0.015) drawLabCaustics(weights.lab, curPal, simTime);
      if (weights.config > 0.015) drawConfigParallax(weights.config, curPal, simTime);
      if (weights.leather > 0.015) drawLeatherSilk(weights.leather, curPal, simTime);
      if (weights.act > 0.015) drawActInfrared(weights.act, curPal, simTime);
      if (weights.wash > 0.015) drawWashBokeh(weights.wash, curPal, simTime);
      if (weights.water > 0.015) drawWaterFlow(weights.water, curPal, simTime);
      if (weights.book > 0.015) drawBookSpotlight(weights.book, curPal, simTime);
      frames++;
    }

    function tick(now) {
      rafId = 0;
      if (destroyed || document.hidden || reduced) {
        syncAmbientRafFlag();
        return;
      }

      var dt = lastTs ? Math.min(0.05, (now - lastTs) / 1000) : 0.016;
      lastTs = now;

      var idleElapsed = now - lastActivityTs;
      var timeScale = 1.0;
      if (idleElapsed > AMBIENT_IDLE_MS - AMBIENT_FADE_MS) {
        var fadeT = clamp((idleElapsed - (AMBIENT_IDLE_MS - AMBIENT_FADE_MS)) / AMBIENT_FADE_MS, 0, 1);
        timeScale = 1 - fadeT * fadeT;
      }

      scrollVel *= 0.88;
      simTime += dt * (timeScale + Math.min(0.65, Math.abs(scrollVel) * 0.004));

      var settled = stepLerp(0.11);
      renderFrame();

      if (idleElapsed >= AMBIENT_IDLE_MS && settled) {
        lastTs = 0;
        syncAmbientRafFlag();
        return;
      }
      rafId = global.requestAnimationFrame(tick);
      syncAmbientRafFlag();
    }

    function wake() {
      if (destroyed) return;
      lastActivityTs = performance.now();
      computeTargetWeights();
      if (reduced || document.hidden) {
        snapStateToTarget();
        renderFrame();
        syncAmbientRafFlag();
        return;
      }
      if (!rafId) {
        lastTs = 0;
        rafId = global.requestAnimationFrame(tick);
        syncAmbientRafFlag();
      }
    }

    function onScroll() {
      var ny = global.scrollY || 0;
      scrollVel = ny - prevScrollY;
      prevScrollY = ny;
      scrollY = ny;
      wake();
    }

    function onPointerMove(e) {
      var nx = clamp(e.clientX / Math.max(1, vw), 0, 1);
      var ny = clamp(e.clientY / Math.max(1, vh), 0, 1);
      if (Math.abs(nx - tmx) < 0.002 && Math.abs(ny - tmy) < 0.002) return;
      tmx = nx;
      tmy = ny;
      wake();
    }

    function onResize() {
      sizeCanvas();
      computeTargetWeights();
      if (reduced) {
        snapStateToTarget();
        renderFrame();
      } else {
        wake();
      }
    }

    function onVisibilityChange() {
      if (document.hidden) {
        if (rafId) {
          global.cancelAnimationFrame(rafId);
          rafId = 0;
          lastTs = 0;
          syncAmbientRafFlag();
        }
      } else {
        wake();
      }
    }

    var io = null;
    if ("IntersectionObserver" in global && sections.length) {
      var ioInitialized = false;
      io = new IntersectionObserver(function () {
        computeTargetWeights();
        if (!ioInitialized) {
          ioInitialized = true;
          return;
        }
        if (!reduced && !document.hidden) wake();
      }, { threshold: [0, 0.15, 0.45, 0.75] });
      for (var j = 0; j < sections.length; j++) io.observe(sections[j].el);
    }

    global.addEventListener("scroll", onScroll, { passive: true });
    global.addEventListener("pointermove", onPointerMove, { passive: true });
    global.addEventListener("resize", onResize, { passive: true });
    document.addEventListener("visibilitychange", onVisibilityChange);

    var api = {
      setTheme: function (idOrPalette) {
        if (idOrPalette && typeof idOrPalette === "object") {
          tgtPal = normalizePalette(idOrPalette, tgtPal);
          tgtKelvinRgb = getKelvinTarget(kelvin, tgtPal.isLight);
          wake();
          return;
        }
        var next = palettes[idOrPalette] ? idOrPalette : "graphite";
        if (next === themeId) return;
        themeId = next;
        tgtPal = palettes[themeId];
        tgtKelvinRgb = getKelvinTarget(kelvin, tgtPal.isLight);
        wake();
      },
      setKelvin: function (k) {
        var nextK = Number(k) || 4500;
        if (nextK === kelvin) return;
        kelvin = nextK;
        tgtKelvinRgb = getKelvinTarget(kelvin, tgtPal.isLight);
        wake();
      },
      setMode: function (mode) {
        forcedMode = AMBIENT_MODES.indexOf(mode) >= 0 ? mode : "";
        wake();
      },
      wake: wake,
      resize: onResize,
      destroy: function () {
        destroyed = true;
        if (rafId) global.cancelAnimationFrame(rafId);
        rafId = 0;
        activeAmbientInstances.delete(api);
        syncAmbientRafFlag();
        if (io) io.disconnect();
        global.removeEventListener("scroll", onScroll);
        global.removeEventListener("pointermove", onPointerMove);
        global.removeEventListener("resize", onResize);
        document.removeEventListener("visibilitychange", onVisibilityChange);
      },
      isActive: function () {
        return rafId !== 0;
      },
      getStats: function () {
        var wOut = {};
        for (var i = 0; i < AMBIENT_MODES.length; i++) {
          var m = AMBIENT_MODES[i];
          wOut[m] = Number(weights[m].toFixed(3));
        }
        return {
          mode: activeMode,
          kelvin: kelvin,
          theme: themeId,
          frames: frames,
          active: rafId !== 0,
          weights: wOut
        };
      }
    };

    activeAmbientInstances.add(api);
    sizeCanvas();
    computeTargetWeights();
    snapStateToTarget();
    renderFrame();
    if (!reduced && !document.hidden) {
      wake();
    }

    return api;
  }

  /* ================= 3. CURTAIN REVEALS & STAGGER .RV ================= */
  function initCurtainReveals(opts) {
    opts = opts || {};
    var root = opts.root || document;
    var desktopOnly = opts.desktopOnly !== false;
    var bp = Number(opts.desktopBreakpoint) || 760;
    var curtainSel = opts.curtainSelector || "[data-curtain]";
    var revealSel = opts.revealSelector || "[data-cinema-reveal]";
    var parallaxSel = opts.parallaxSelector || ".cinema-stage";
    var rvSel = opts.rvSelector || ".rv";
    var reduced = isReducedMotion();

    var curtains = Array.prototype.slice.call(root.querySelectorAll(curtainSel));
    var reveals = Array.prototype.slice.call(root.querySelectorAll(revealSel));
    var parallaxes = Array.prototype.slice.call(root.querySelectorAll(parallaxSel));
    var rvNodes = Array.prototype.slice.call(root.querySelectorAll(rvSel));
    var rafId = 0;
    var destroyed = false;

    if (opts.autoStagger !== false) {
      var staggerCounters = new WeakMap();
      rvNodes.forEach(function (el) {
        var par = el.parentElement;
        if (par && (el.classList.contains("tech-step") || el.classList.contains("trust-item") || el.classList.contains("step-row") || el.hasAttribute("data-rv-stagger"))) {
          var idx = staggerCounters.get(par) || 0;
          el.style.setProperty("--d", Math.min(idx * 65, 360) + "ms");
          staggerCounters.set(par, idx + 1);
        }
      });
    }

    var rvIo = null;
    if (reduced || !("IntersectionObserver" in global)) {
      rvNodes.forEach(function (el) { el.classList.add("is-in"); });
    } else if (rvNodes.length) {
      rvIo = new IntersectionObserver(function (entries) {
        entries.forEach(function (ent) {
          if (ent.isIntersecting) {
            ent.target.classList.add("is-in");
            rvIo.unobserve(ent.target);
          }
        });
      }, { threshold: 0.06, rootMargin: "0px 0px -24px 0px" });
      var vh0 = global.innerHeight || 900;
      rvNodes.forEach(function (el) {
        var r = el.getBoundingClientRect();
        if (r.top < vh0 * 0.96) el.classList.add("is-in");
        else rvIo.observe(el);
      });
    }

    function update() {
      rafId = 0;
      rafState.curtain = false;
      if (destroyed) return;
      var vh = global.innerHeight || 900;
      var isDesk = !desktopOnly || (global.innerWidth || 1024) >= bp;

      if (reduced || !isDesk) {
        for (var c0 = 0; c0 < curtains.length; c0++) curtains[c0].style.setProperty("--curtain-p", "1");
        for (var r0 = 0; r0 < reveals.length; r0++) reveals[r0].style.setProperty("--reveal", "1");
        for (var p0 = 0; p0 < parallaxes.length; p0++) parallaxes[p0].style.setProperty("--stage-py", "0px");
        return;
      }

      for (var rs = 0; rs < reveals.length; rs++) {
        var stEl = reveals[rs];
        var sr = stEl.getBoundingClientRect();
        if (sr.bottom < -120 || sr.top > vh + 120) continue;
        var enter = (vh * 1.02 - sr.top) / (vh * 0.62);
        var rv = clamp(enter, 0, 1);
        var eased = 1 - Math.pow(1 - rv, 3);
        stEl.style.setProperty("--reveal", eased.toFixed(3));
      }

      for (var ci = 0; ci < curtains.length; ci++) {
        var cEl = curtains[ci];
        var cr = cEl.getBoundingClientRect();
        if (cr.bottom < -100 || cr.top > vh + 100) continue;
        var cp = clamp((vh * 0.96 - cr.top) / (vh * 0.56), 0, 1);
        var cEase = 1 - Math.pow(1 - cp, 3);
        cEl.style.setProperty("--curtain-p", cEase.toFixed(3));
      }

      for (var ps = 0; ps < parallaxes.length; ps++) {
        var pEl = parallaxes[ps];
        var pr = pEl.getBoundingClientRect();
        if (pr.bottom < -80 || pr.top > vh + 80) continue;
        var mid = (pr.top + pr.height * 0.5 - vh * 0.5) / Math.max(1, vh);
        var py = clamp(-mid * 28, -18, 18);
        pEl.style.setProperty("--stage-py", py.toFixed(1) + "px");
      }
    }

    function schedule() {
      if (destroyed || rafId) return;
      rafState.curtain = true;
      rafId = global.requestAnimationFrame(update);
    }

    if (!reduced) {
      global.addEventListener("scroll", schedule, { passive: true });
      global.addEventListener("resize", schedule, { passive: true });
    }
    update();

    return {
      update: update,
      refresh: function () {
        curtains = Array.prototype.slice.call(root.querySelectorAll(curtainSel));
        reveals = Array.prototype.slice.call(root.querySelectorAll(revealSel));
        parallaxes = Array.prototype.slice.call(root.querySelectorAll(parallaxSel));
        update();
      },
      destroy: function () {
        destroyed = true;
        if (rafId) {
          global.cancelAnimationFrame(rafId);
          rafId = 0;
        }
        rafState.curtain = false;
        if (rvIo) rvIo.disconnect();
        global.removeEventListener("scroll", schedule);
        global.removeEventListener("resize", schedule);
      }
    };
  }

  /* ================= 4. 2D SPRING SEGMENTED CONTROLS ================= */
  function initSpringSegments(root) {
    var scope = root || (typeof document !== "undefined" ? document : null);
    if (!scope) return { sync: function () {}, register: function () {}, destroy: function () {} };

    var segs = [];
    var reduced = isReducedMotion();
    var destroyed = false;

    function syncSeg(seg, instant) {
      if (!seg || !seg._avenueThumb) return;
      var thumb = seg._avenueThumb;
      var active = seg.querySelector('.seg-btn[aria-selected="true"], .seg-btn[aria-pressed="true"]');
      if (!active || active.offsetWidth === 0 || active.offsetHeight === 0) {
        thumb.style.opacity = "0";
        seg._avenueWasHidden = true;
        return;
      }
      var snapNow = Boolean(instant || reduced || seg._avenueWasHidden);
      if (snapNow) thumb.classList.add("is-instant");
      thumb.style.opacity = "1";
      thumb.style.width = active.offsetWidth + "px";
      thumb.style.height = active.offsetHeight + "px";
      thumb.style.transform = "translate3d(" + active.offsetLeft + "px," + active.offsetTop + "px,0)";
      seg._avenueWasHidden = false;
      if (snapNow) {
        void thumb.offsetWidth;
        thumb.classList.remove("is-instant");
      }
    }

    function syncAll(instant) {
      for (var i = 0; i < segs.length; i++) syncSeg(segs[i], instant);
    }

    var ro = ("ResizeObserver" in global) ? new ResizeObserver(function (entries) {
      for (var i = 0; i < entries.length; i++) {
        syncSeg(entries[i].target, true);
      }
    }) : null;

    var mo = ("MutationObserver" in global) ? new MutationObserver(function (mutations) {
      var seen = new Set();
      for (var i = 0; i < mutations.length; i++) {
        var m = mutations[i];
        var t = m.target;
        if (!t || !t.closest) continue;
        var seg = t.closest(".seg");
        if (seg && seg._avenueThumb && !seen.has(seg)) {
          seen.add(seg);
          syncSeg(seg, false);
        }
      }
    }) : null;

    function register(seg) {
      if (!seg || seg._avenueThumb) return;
      var existing = seg.querySelector(".seg-thumb");
      var thumb = existing || document.createElement("span");
      if (!existing) {
        thumb.className = "seg-thumb";
        thumb.setAttribute("aria-hidden", "true");
        seg.insertBefore(thumb, seg.firstChild);
      }
      seg._avenueThumb = thumb;
      seg._avenueWasHidden = true;
      seg.classList.add("has-thumb");
      segs.push(seg);
      if (ro) ro.observe(seg);
      if (mo) {
        mo.observe(seg, {
          subtree: true,
          attributes: true,
          attributeFilter: ["aria-selected", "aria-pressed", "hidden", "class", "style"]
        });
      }
      syncSeg(seg, true);
    }

    var found = scope.querySelectorAll ? scope.querySelectorAll(".seg") : [];
    for (var i = 0; i < found.length; i++) register(found[i]);

    function onResize() {
      syncAll(true);
    }
    global.addEventListener("resize", onResize, { passive: true });
    if (typeof document !== "undefined" && document.fonts && document.fonts.ready) {
      document.fonts.ready.then(function () {
        if (!destroyed) syncAll(true);
      });
    }

    return {
      sync: syncAll,
      register: register,
      destroy: function () {
        destroyed = true;
        if (ro) ro.disconnect();
        if (mo) mo.disconnect();
        global.removeEventListener("resize", onResize);
      }
    };
  }

  /* ================= 5. ROLLING NUMERIC ODOMETER ================= */
  var odoActive = new Map();
  var odoRafId = 0;

  function odoTick(now) {
    odoRafId = 0;
    var anyActive = false;
    odoActive.forEach(function (job, el) {
      var t = clamp((now - job.start) / job.duration, 0, 1);
      var ease = t === 1 ? 1 : (1 - Math.pow(2, -10 * t));
      var vals = [];
      for (var i = 0; i < job.to.length; i++) {
        vals.push(Math.round(job.from[i] + (job.to[i] - job.from[i]) * ease));
      }
      el.textContent = job.fmt(job.isArray ? vals : vals[0]);
      if (t >= 1) {
        odoActive.delete(el);
      } else {
        anyActive = true;
      }
    });
    if (anyActive) {
      rafState.odometer = true;
      odoRafId = global.requestAnimationFrame(odoTick);
    } else {
      rafState.odometer = false;
    }
  }

  function animateOdometer(el, fromVal, toVal, formatter, durationMs) {
    if (!el) return { cancel: function () {} };
    var isArray = Array.isArray(toVal);
    var toArr = isArray ? toVal.map(Number) : [Number(toVal) || 0];
    var fromArr = Array.isArray(fromVal)
      ? fromVal.map(Number)
      : (isArray ? toArr.slice() : [Number(fromVal) || 0]);
    if (fromArr.length !== toArr.length) fromArr = toArr.slice();

    var fmt = typeof formatter === "function"
      ? formatter
      : function (v) { return String(Array.isArray(v) ? v.join(" - ") : Math.round(v)); };

    try { el.style.fontVariantNumeric = "tabular-nums"; } catch (e) {}

    var dur = durationMs == null ? 380 : Number(durationMs);
    var unchanged = toArr.every(function (v, idx) { return Math.round(v) === Math.round(fromArr[idx]); });
    if (isReducedMotion() || dur <= 0 || unchanged) {
      odoActive.delete(el);
      el.textContent = fmt(isArray ? toArr.map(Math.round) : Math.round(toArr[0]));
      if (odoActive.size === 0) rafState.odometer = false;
      return { cancel: function () {} };
    }

    odoActive.set(el, {
      from: fromArr,
      to: toArr,
      isArray: isArray,
      fmt: fmt,
      duration: Math.max(16, dur),
      start: performance.now()
    });
    rafState.odometer = true;
    if (!odoRafId) odoRafId = global.requestAnimationFrame(odoTick);

    return {
      cancel: function () {
        odoActive.delete(el);
        if (odoActive.size === 0) {
          if (odoRafId) {
            global.cancelAnimationFrame(odoRafId);
            odoRafId = 0;
          }
          rafState.odometer = false;
        }
      }
    };
  }

  /* ================= 6. 3D PERSPECTIVE TILT & SPECULAR SHEEN ================= */
  function initTiltAndSheen(selector, opts) {
    opts = opts || {};
    var maxDeg = Number(opts.maxDeg) || 5.5;
    var perspective = Number(opts.perspective) || 1100;
    var enableSheen = opts.sheen !== false;
    var directTransform = Boolean(opts.directTransform);
    var root = opts.root || (typeof document !== "undefined" ? document : null);

    var els = [];
    if (typeof selector === "string" && root && root.querySelectorAll) {
      els = Array.prototype.slice.call(root.querySelectorAll(selector));
    } else if (selector && selector.nodeType === 1) {
      els = [selector];
    } else if (selector && typeof selector.length === "number") {
      els = Array.prototype.slice.call(selector);
    }

    var cleanups = [];
    var fine = !isReducedMotion() && hasFinePointer();

    els.forEach(function (el) {
      if (!el || !el.addEventListener) return;
      if (enableSheen) el.classList.add("sheen-surface");
      if (!fine) return;

      function onMove(e) {
        if (e.pointerType !== "mouse") return;
        var r = el.getBoundingClientRect();
        var nx = clamp((e.clientX - r.left) / Math.max(1, r.width), 0, 1);
        var ny = clamp((e.clientY - r.top) / Math.max(1, r.height), 0, 1);
        var ry = (nx - 0.5) * maxDeg * 2;
        var rx = (0.5 - ny) * maxDeg * 2;
        el.style.setProperty("--tilt-x", rx.toFixed(2) + "deg");
        el.style.setProperty("--tilt-y", ry.toFixed(2) + "deg");
        el.style.setProperty("--glint-x", (nx * 100).toFixed(1) + "%");
        el.style.setProperty("--glint-y", (ny * 100).toFixed(1) + "%");
        el.style.setProperty("--px", (e.clientX - r.left).toFixed(0) + "px");
        el.style.setProperty("--py", (e.clientY - r.top).toFixed(0) + "px");
        el.classList.add("is-tilting");
        if (directTransform) {
          el.style.transform = "perspective(" + perspective + "px) rotateX(" + rx.toFixed(2) + "deg) rotateY(" + ry.toFixed(2) + "deg)";
        }
      }

      function onLeave() {
        el.style.setProperty("--tilt-x", "0deg");
        el.style.setProperty("--tilt-y", "0deg");
        el.classList.remove("is-tilting");
        if (directTransform) {
          el.style.transform = "perspective(" + perspective + "px) rotateX(0deg) rotateY(0deg)";
        }
      }

      el.addEventListener("pointermove", onMove, { passive: true });
      el.addEventListener("pointerleave", onLeave);
      cleanups.push(function () {
        el.removeEventListener("pointermove", onMove);
        el.removeEventListener("pointerleave", onLeave);
      });
    });

    return {
      destroy: function () {
        for (var i = 0; i < cleanups.length; i++) cleanups[i]();
      }
    };
  }

  /* ================= 7. IRIS VIEW-TRANSITION THEME SWITCH ================= */
  function initIrisThemeSwitch(opts) {
    opts = opts || {};
    var duration = Number(opts.durationMs) || 540;
    var easing = opts.easing || "cubic-bezier(0.22, 1, 0.36, 1)";
    var onApply = typeof opts.onApply === "function" ? opts.onApply : function () {};
    var getTheme = typeof opts.getTheme === "function"
      ? opts.getTheme
      : function () { return docEl ? docEl.getAttribute("data-theme") : ""; };

    function switchTheme(nextId, ev) {
      var curId = getTheme();
      var canIris = !isReducedMotion() &&
        typeof document !== "undefined" &&
        typeof document.startViewTransition === "function" &&
        ev && typeof ev.clientX === "number" &&
        nextId !== curId;

      if (!canIris) {
        onApply(nextId, ev);
        return;
      }

      var cx = ev.clientX;
      var cy = ev.clientY;
      var maxR = Math.hypot(
        Math.max(cx, (global.innerWidth || 1000) - cx),
        Math.max(cy, (global.innerHeight || 800) - cy)
      );
      var vt = document.startViewTransition(function () {
        onApply(nextId, ev);
      });
      if (vt && vt.ready && typeof vt.ready.then === "function" && docEl && typeof docEl.animate === "function") {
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
                duration: duration,
                easing: easing,
                pseudoElement: "::view-transition-new(root)"
              }
            );
          } catch (e) {}
        }).catch(function () {});
      }
    }

    var container = opts.container || null;
    var swatchSel = opts.swatchSelector || "[data-theme-id]";
    function onContainerClick(ev) {
      var btn = ev.target && ev.target.closest ? ev.target.closest(swatchSel) : null;
      if (!btn) return;
      var id = btn.getAttribute("data-theme-id") || btn.getAttribute("data-theme");
      if (id) switchTheme(id, ev);
    }
    if (container && container.addEventListener) {
      container.addEventListener("click", onContainerClick);
    }

    return {
      switchTheme: switchTheme,
      destroy: function () {
        if (container && container.removeEventListener) {
          container.removeEventListener("click", onContainerClick);
        }
      }
    };
  }

  /* ================= 8. SCROLL-SCRUBBED MANIFESTO WORDS ================= */
  function splitElementWords(root, wordClass) {
    var nodes = [];
    var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null, false);
    var n;
    while ((n = walker.nextNode())) {
      if (n.nodeValue && n.nodeValue.trim()) nodes.push(n);
    }
    nodes.forEach(function (txtNode) {
      var parts = txtNode.nodeValue.split(/(\s+)/);
      var frag = document.createDocumentFragment();
      for (var i = 0; i < parts.length; i++) {
        var part = parts[i];
        if (!part) continue;
        if (/^\s+$/.test(part)) {
          frag.appendChild(document.createTextNode(part));
        } else {
          var sp = document.createElement("span");
          sp.className = wordClass;
          sp.textContent = part;
          frag.appendChild(sp);
        }
      }
      if (txtNode.parentNode) txtNode.parentNode.replaceChild(frag, txtNode);
    });
  }

  function initManifestoScrub(sectionEl, opts) {
    opts = opts || {};
    var el = typeof sectionEl === "string"
      ? (typeof document !== "undefined" ? document.querySelector(sectionEl) : null)
      : sectionEl;
    if (!el) {
      return { update: function () {}, getProgress: function () { return 0; }, destroy: function () {} };
    }

    var wordSelector = opts.wordSelector || ".mf-word";
    var words = Array.prototype.slice.call(el.querySelectorAll(wordSelector));
    if (!words.length && opts.splitText) {
      splitElementWords(el, "mf-word");
      words = Array.prototype.slice.call(el.querySelectorAll(wordSelector));
    }

    var progress = 0;
    var rafId = 0;
    var destroyed = false;
    var reduced = isReducedMotion();

    function applyProgress() {
      rafId = 0;
      rafState.manifesto = false;
      if (destroyed || !words.length) return;
      if (reduced) {
        progress = 1;
        for (var r = 0; r < words.length; r++) {
          words[r].style.opacity = "1";
          words[r].style.transform = "translate3d(0,0,0)";
        }
        return;
      }

      var vh = global.innerHeight || 900;
      var mr = el.getBoundingClientRect();
      var mp = clamp((vh * 0.86 - mr.top) / Math.max(1, vh * 0.62 + mr.height * 0.25), 0, 1);
      progress = mp;
      var count = words.length;
      for (var wi = 0; wi < count; wi++) {
        var start = (wi / count) * 0.78;
        var end = start + 0.26;
        var local = clamp((mp - start) / (end - start), 0, 1);
        var op = 0.16 + local * 0.84;
        var lift = (1 - local) * 7;
        words[wi].style.opacity = op.toFixed(3);
        words[wi].style.transform = "translate3d(0," + lift.toFixed(1) + "px,0)";
      }
    }

    function schedule() {
      if (destroyed || rafId) return;
      rafState.manifesto = true;
      rafId = global.requestAnimationFrame(applyProgress);
    }

    if (!reduced) {
      global.addEventListener("scroll", schedule, { passive: true });
      global.addEventListener("resize", schedule, { passive: true });
    }
    applyProgress();

    return {
      update: applyProgress,
      getProgress: function () { return Number(progress.toFixed(3)); },
      destroy: function () {
        destroyed = true;
        if (rafId) {
          global.cancelAnimationFrame(rafId);
          rafId = 0;
        }
        rafState.manifesto = false;
        global.removeEventListener("scroll", schedule);
        global.removeEventListener("resize", schedule);
      }
    };
  }

  global.AvenueMotion = {
    initSmoothScroll: initSmoothScroll,
    initAmbientCanvas: initAmbientCanvas,
    initCurtainReveals: initCurtainReveals,
    initSpringSegments: initSpringSegments,
    animateOdometer: animateOdometer,
    initTiltAndSheen: initTiltAndSheen,
    initIrisThemeSwitch: initIrisThemeSwitch,
    initManifestoScrub: initManifestoScrub,
    getRafState: getRafState
  };
})(window);
