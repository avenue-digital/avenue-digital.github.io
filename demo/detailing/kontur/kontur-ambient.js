/* КОНТУР · Per-Screen Morphing Ambient Background Canvas (isolated reusable layer)
   Ready for promotion to assets/avenue-motion.js.
   Modes: hero | lab (Kelvin-reactive caustics) | config (parallax metallic motes + softbox band)
          | act (IR convection embers + ruby-amber halo) | wash (dual-layer aqueous bokeh + mist)
          | book (calm breathing overhead spotlight).
   0 external deps, 0 DOM HTML injection, strict 1.6s idle-sleep, DPR <= 1.5, reduced-motion safe. */
(function (global) {
  "use strict";

  var MODES = ["hero", "lab", "config", "act", "wash", "book"];
  var IDLE_MS = 1600;
  var FADE_MS = 460;

  var THEME_PALETTES = {
    graphite: {
      isLight: false,
      primary: [201, 178, 139],
      secondary: [232, 224, 210],
      glow: [223, 201, 163],
      irA: [238, 128, 66],
      irB: [188, 68, 44],
      mist: [198, 212, 224],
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

  var SECTION_MAP = [
    { id: "s-hero", mode: "hero" },
    { id: "s-manifesto", mode: "hero" },
    { id: "s-lab", mode: "lab" },
    { id: "s-config", mode: "config" },
    { id: "s-act", mode: "act" },
    { id: "s-wash", mode: "wash" },
    { id: "s-passport", mode: "wash" },
    { id: "s-book", mode: "book" }
  ];

  function clamp(v, lo, hi) {
    return v < lo ? lo : (v > hi ? hi : v);
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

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
    return { hero: 0, lab: 0, config: 0, act: 0, wash: 0, book: 0 };
  }

  function createAmbient(opts) {
    opts = opts || {};
    var canvas = opts.canvas || document.getElementById("ambientBgCanvas");
    if (!canvas) {
      canvas = document.createElement("canvas");
      canvas.id = "ambientBgCanvas";
      canvas.className = "ambient-bg-canvas";
      canvas.setAttribute("aria-hidden", "true");
      document.body.insertBefore(canvas, document.body.firstChild);
    }

    var ctx = null;
    try { ctx = canvas.getContext("2d", { alpha: true }); } catch (e) {}
    if (!ctx) {
      return {
        setTheme: function () {},
        setKelvin: function () {},
        wake: function () {},
        resize: function () {},
        destroy: function () {},
        isActive: function () { return false; },
        getStats: function () {
          return { mode: "hero", kelvin: 4500, theme: "graphite", frames: 0, active: false, weights: makeZeroWeights() };
        }
      };
    }

    var docEl = document.documentElement;
    var reduced = Boolean(
      opts.reducedMotion ||
      docEl.classList.contains("is-reduced") ||
      docEl.getAttribute("data-nowebgl") === "1" ||
      (global.matchMedia && global.matchMedia("(prefers-reduced-motion: reduce)").matches)
    );

    var themeId = THEME_PALETTES[opts.theme] ? opts.theme : (docEl.getAttribute("data-theme") || "graphite");
    if (!THEME_PALETTES[themeId]) themeId = "graphite";
    var curPal = clonePalette(THEME_PALETTES[themeId]);
    var tgtPal = THEME_PALETTES[themeId];

    var kelvin = Number(opts.kelvin) || 4500;
    var curKelvinRgb = copyRgb(getKelvinTarget(kelvin, tgtPal.isLight));
    var tgtKelvinRgb = getKelvinTarget(kelvin, tgtPal.isLight);

    var weights = makeZeroWeights();
    var tWeights = makeZeroWeights();
    weights.hero = 1;
    tWeights.hero = 1;
    var activeMode = "hero";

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
    for (var si = 0; si < SECTION_MAP.length; si++) {
      var el = document.getElementById(SECTION_MAP[si].id);
      if (el) sections.push({ el: el, mode: SECTION_MAP[si].mode });
    }

    var particles = [];
    var bokeh = [];
    var embers = [];

    function clonePalette(p) {
      return {
        isLight: p.isLight,
        primary: copyRgb(p.primary),
        secondary: copyRgb(p.secondary),
        glow: copyRgb(p.glow),
        irA: copyRgb(p.irA),
        irB: copyRgb(p.irB),
        mist: copyRgb(p.mist),
        alpha: p.alpha
      };
    }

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
      var bandTop = 0;
      var bandBot = vh;
      var anyHit = false;

      for (var i = 0; i < sections.length; i++) {
        var item = sections[i];
        var rect = item.el.getBoundingClientRect();
        var overlap = Math.min(rect.bottom, bandBot) - Math.max(rect.top, bandTop);
        if (overlap > 0) {
          var centerBoost = 1;
          var mid = (rect.top + rect.bottom) * 0.5;
          var dist = Math.abs(mid - vh * 0.46) / Math.max(1, vh * 0.85);
          centerBoost = Math.max(0.55, 1.45 - dist * 0.65);
          next[item.mode] += overlap * centerBoost;
          anyHit = true;
        }
      }

      if (!anyHit) {
        next.hero = 1;
      } else {
        var total = 0;
        for (var m = 0; m < MODES.length; m++) total += next[MODES[m]];
        if (total > 0) {
          for (var n = 0; n < MODES.length; n++) next[MODES[n]] /= total;
        }
      }

      // Bias active mode sharply to whatever occupies the focal band (y = 0.42vh)
      var probeY = vh * 0.42;
      var bestMode = "hero";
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
        for (var q = 0; q < MODES.length; q++) {
          var mk = MODES[q];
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
      for (var i = 0; i < MODES.length; i++) {
        var k = MODES[i];
        weights[k] = tWeights[k];
      }
      curPal = clonePalette(tgtPal);
      curKelvinRgb = copyRgb(tgtKelvinRgb);
      mx = tmx;
      my = tmy;
    }

    function stepLerp(rate) {
      var settled = true;
      for (var i = 0; i < MODES.length; i++) {
        var k = MODES[i];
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
      var dp = Math.abs(tgtPal.primary[0] - curPal.primary[0]) + Math.abs(tgtPal.mist[0] - curPal.mist[0]) + Math.abs(tgtPal.alpha - curPal.alpha);
      if (dp > 1.0) {
        curPal.primary = mixRgb(curPal.primary, tgtPal.primary, cRate);
        curPal.secondary = mixRgb(curPal.secondary, tgtPal.secondary, cRate);
        curPal.glow = mixRgb(curPal.glow, tgtPal.glow, cRate);
        curPal.irA = mixRgb(curPal.irA, tgtPal.irA, cRate);
        curPal.irB = mixRgb(curPal.irB, tgtPal.irB, cRate);
        curPal.mist = mixRgb(curPal.mist, tgtPal.mist, cRate);
        curPal.alpha = lerp(curPal.alpha, tgtPal.alpha, cRate);
        settled = false;
      } else {
        curPal = clonePalette(tgtPal);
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

      // Soft feathered diagonal architectural studio light shaft (0 hard polygon edges!)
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

      // Secondary warm ambient pool behind editorial manifesto words
      var pool = ctx.createRadialGradient(vw * 0.24, vh * 0.62, 0, vw * 0.24, vh * 0.62, Math.max(vw, vh) * 0.46);
      pool.addColorStop(0, rgba(light ? pal.secondary : pal.primary, (light ? 0.12 : 0.11) * a));
      pool.addColorStop(1, rgba(pal.primary, 0));
      ctx.fillStyle = pool;
      ctx.fillRect(0, 0, vw, vh);

      // Champagne volumetric dust motes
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

      // Wide Kelvin-reactive optical wash radiating around the inspection stage
      var cx = vw * (0.50 + (mx - 0.5) * 0.14);
      var cy = vh * (0.48 + (my - 0.5) * 0.08);
      var bigR = Math.max(vw, vh) * 0.64;
      var wash = ctx.createRadialGradient(cx, cy, bigR * 0.04, cx, cy, bigR);
      wash.addColorStop(0, rgba(kCol, (light ? 0.14 : 0.20) * a));
      wash.addColorStop(0.48, rgba(kCol, (light ? 0.065 : 0.085) * a));
      wash.addColorStop(1, rgba(kCol, 0));
      ctx.fillStyle = wash;
      ctx.fillRect(0, 0, vw, vh);

      // Side optical caustic lobes (clearly visible in margins beside the lab canvas!)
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

      // Curved refracted caustic light ribbons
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

        // Soft diffused secondary reflection right beneath key ribbons
        if (r % 2 === 0) {
          ctx.strokeStyle = rgba(kCol, (light ? 0.05 : 0.065) * a);
          ctx.lineWidth = 10;
          ctx.stroke();
        }
      }

      // Fine vertical optical inspection datum lines drifting smoothly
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

      // Soft feathered matte champagne sheen ellipse tracking cursor via lerp (0 hard edges!)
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

      // Secondary corner architectural rim glow
      var corner = ctx.createRadialGradient(vw * 0.88, vh * 0.22, 0, vw * 0.88, vh * 0.22, vw * 0.42);
      corner.addColorStop(0, rgba(pal.primary, (light ? 0.14 : 0.16) * a));
      corner.addColorStop(1, rgba(pal.primary, 0));
      ctx.fillStyle = corner;
      ctx.fillRect(0, 0, vw, vh);

      // Dual-layer slow parallax metallic micro-particles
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

    function drawActInfrared(w, pal, t) {
      var light = pal.isLight;
      var a = w * pal.alpha;
      var breathe = 0.86 + 0.14 * Math.sin(t * 1.15);

      ctx.save();
      ctx.globalCompositeOperation = light ? "source-over" : "screen";

      // Warm ruby-amber infrared convection halo in depth of section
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

      // Subtle vertical convection shimmer filaments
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

      // Rising warm IR micro-embers / convection sparks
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

      // Calm cool studio mist drift (clearly visible through translucent wash band)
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

      // Dual-layer defocused aqueous bokeh droplet rings
      var minDim = Math.min(vw, vh);
      for (var i = 0; i < bokeh.length; i++) {
        var b = bokeh[i];
        var bx = ((b.x + Math.sin(t * 0.32 + b.ph) * b.drift + (mx - 0.5) * (b.fg ? 0.025 : 0.010)) % 1 + 1) % 1 * vw;
        var by = ((b.y + t * b.sp * (b.fg ? 1.0 : 0.55)) % 1 + 1) % 1 * vh;
        var br = b.r * minDim * 1.12;
        var pulse = 0.76 + 0.24 * Math.sin(t * 0.7 + b.ph);

        if (b.fg) {
          // Foreground optical droplet ring with crisp specular crescent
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

          // Crisp droplet glint at 10 o'clock
          ctx.fillStyle = rgba(light ? pal.glow : [255, 255, 255], ringA * 1.0);
          ctx.beginPath();
          ctx.arc(bx - br * 0.42, by - br * 0.38, Math.max(1.5, br * 0.085), 0, Math.PI * 2);
          ctx.fill();
        } else {
          // Deep background defocused bokeh disk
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

    function drawBookSpotlight(w, pal, t) {
      var light = pal.isLight;
      var a = w * pal.alpha;
      var breathe = 0.88 + 0.12 * Math.sin(t * 0.72);

      ctx.save();
      ctx.globalCompositeOperation = light ? "source-over" : "screen";

      // Calm breathing overhead architectural studio spotlight (silky elliptical falloff, 0 hard edges!)
      var topX = vw * 0.56;
      ctx.save();
      ctx.translate(topX, vh * 0.08);
      ctx.scale(1.18, 0.95);
      var coneR = Math.max(vw * 0.52, vh * 0.88);
      var cone = ctx.createRadialGradient(0, 0, 0, 0, 0, coneR);
      cone.addColorStop(0, rgba(light ? pal.glow : pal.glow, (light ? 0.28 : 0.20) * breathe * a));
      cone.addColorStop(0.28, rgba(pal.primary, (light ? 0.14 : 0.115) * breathe * a));
      cone.addColorStop(0.64, rgba(pal.primary, (light ? 0.045 : 0.038) * breathe * a));
      cone.addColorStop(1, rgba(pal.primary, 0));
      ctx.fillStyle = cone;
      ctx.beginPath();
      ctx.arc(0, 0, coneR, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Secondary gentle vertical drop light centering behind heading
      var spot = ctx.createRadialGradient(topX, vh * 0.24, 0, topX, vh * 0.24, Math.max(vw, vh) * 0.34);
      spot.addColorStop(0, rgba(light ? pal.glow : pal.primary, (light ? 0.18 : 0.10) * breathe * a));
      spot.addColorStop(1, rgba(pal.primary, 0));
      ctx.fillStyle = spot;
      ctx.fillRect(0, 0, vw, vh);

      // Sparse tranquil dust specks drifting inside the beam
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
      if (weights.act > 0.015) drawActInfrared(weights.act, curPal, simTime);
      if (weights.wash > 0.015) drawWashBokeh(weights.wash, curPal, simTime);
      if (weights.book > 0.015) drawBookSpotlight(weights.book, curPal, simTime);
      frames++;
    }

    function tick(now) {
      rafId = 0;
      if (destroyed || document.hidden || reduced) return;

      var dt = lastTs ? Math.min(0.05, (now - lastTs) / 1000) : 0.016;
      lastTs = now;

      var idleElapsed = now - lastActivityTs;
      var timeScale = 1.0;
      if (idleElapsed > IDLE_MS - FADE_MS) {
        var fadeT = clamp((idleElapsed - (IDLE_MS - FADE_MS)) / FADE_MS, 0, 1);
        timeScale = 1 - fadeT * fadeT;
      }

      scrollVel *= 0.88;
      simTime += dt * (timeScale + Math.min(0.65, Math.abs(scrollVel) * 0.004));

      var settled = stepLerp(0.11);
      renderFrame();

      if (idleElapsed >= IDLE_MS && settled) {
        lastTs = 0;
        return;
      }
      rafId = global.requestAnimationFrame(tick);
    }

    function wake() {
      if (destroyed) return;
      lastActivityTs = performance.now();
      computeTargetWeights();
      if (reduced || document.hidden) {
        snapStateToTarget();
        renderFrame();
        return;
      }
      if (!rafId) {
        lastTs = 0;
        rafId = global.requestAnimationFrame(tick);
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

    sizeCanvas();
    computeTargetWeights();
    snapStateToTarget();
    renderFrame();
    if (!reduced && !document.hidden) {
      wake();
    }

    return {
      setTheme: function (id) {
        var next = THEME_PALETTES[id] ? id : "graphite";
        if (next === themeId) return;
        themeId = next;
        tgtPal = THEME_PALETTES[themeId];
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
      wake: wake,
      resize: onResize,
      destroy: function () {
        destroyed = true;
        if (rafId) global.cancelAnimationFrame(rafId);
        rafId = 0;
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
        return {
          mode: activeMode,
          kelvin: kelvin,
          theme: themeId,
          frames: frames,
          active: rafId !== 0,
          weights: {
            hero: Number(weights.hero.toFixed(3)),
            lab: Number(weights.lab.toFixed(3)),
            config: Number(weights.config.toFixed(3)),
            act: Number(weights.act.toFixed(3)),
            wash: Number(weights.wash.toFixed(3)),
            book: Number(weights.book.toFixed(3))
          }
        };
      }
    };
  }

  global.KonturAmbient = { create: createAmbient };
})(window);
