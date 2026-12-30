/* Ремісник · Stage 1 Application & Warm Light-Tunnel WebGL Shader
   Pure DOM node creation, strict idle-sleep & prefers-reduced-motion, integrates AvenueMotion. */
(function () {
  "use strict";

  var docEl = document.documentElement;
  var body = document.body;

  var THEMES = [
    {
      id: "tabac",
      label: "Тютюн",
      swatch: "#251A13",
      meta: "#120D0A",
      isDark: true,
      ambient: {
        isLight: false,
        primary: [214, 150, 92],
        secondary: [245, 239, 230],
        glow: [232, 180, 124],
        irA: [236, 134, 68],
        irB: [174, 76, 46],
        mist: [214, 200, 186],
        leatherA: [214, 150, 92],
        leatherB: [122, 74, 42],
        waterA: [164, 198, 214],
        waterB: [224, 236, 240],
        alpha: 0.92
      }
    },
    {
      id: "ivoire",
      label: "Слонова кістка",
      swatch: "#EAE1D3",
      meta: "#F3EDE3",
      isDark: false,
      ambient: {
        isLight: true,
        primary: [140, 74, 34],
        secondary: [204, 168, 128],
        glow: [255, 248, 236],
        irA: [188, 102, 50],
        irB: [148, 72, 38],
        mist: [214, 202, 184],
        leatherA: [168, 104, 58],
        leatherB: [122, 70, 38],
        waterA: [112, 148, 174],
        waterB: [200, 220, 230],
        alpha: 0.78
      }
    },
    {
      id: "oxblood",
      label: "Оксблад",
      swatch: "#4A1C22",
      meta: "#170B0D",
      isDark: true,
      ambient: {
        isLight: false,
        primary: [216, 169, 114],
        secondary: [198, 130, 136],
        glow: [234, 188, 132],
        irA: [228, 112, 86],
        irB: [152, 46, 56],
        mist: [210, 188, 186],
        leatherA: [202, 138, 92],
        leatherB: [126, 48, 52],
        waterA: [162, 188, 204],
        waterB: [222, 230, 236],
        alpha: 0.90
      }
    },
    {
      id: "emeraude",
      label: "Смарагд",
      swatch: "#173026",
      meta: "#091712",
      isDark: true,
      ambient: {
        isLight: false,
        primary: [213, 175, 116],
        secondary: [122, 174, 148],
        glow: [230, 198, 142],
        irA: [224, 128, 72],
        irB: [148, 74, 48],
        mist: [184, 210, 198],
        leatherA: [208, 168, 110],
        leatherB: [98, 128, 108],
        waterA: [132, 194, 188],
        waterB: [208, 234, 228],
        alpha: 0.90
      }
    },
    {
      id: "parchemin",
      label: "Пергамент",
      swatch: "#D8C8B8",
      meta: "#EFE9DF",
      isDark: false,
      ambient: {
        isLight: true,
        primary: [110, 34, 38],
        secondary: [186, 158, 136],
        glow: [252, 246, 238],
        irA: [148, 56, 56],
        irB: [110, 34, 38],
        mist: [206, 196, 184],
        leatherA: [138, 66, 58],
        leatherB: [98, 42, 40],
        waterA: [116, 142, 164],
        waterB: [204, 216, 226],
        alpha: 0.72
      }
    }
  ];

  var TONES = [
    { id: "cognac", label: "Конячна Nappa", swatch: "#C9874C", rgb: [214, 150, 92] },
    { id: "espresso", label: "Еспресо-лак", swatch: "#5E402E", rgb: [198, 144, 98] },
    { id: "emerald", label: "Британський смарагд", swatch: "#245944", rgb: [112, 186, 148] },
    { id: "ivory", label: "Слонова кістка", swatch: "#E6DAC6", rgb: [242, 228, 202] },
    { id: "alcantara", label: "Алькантара", swatch: "#4A4643", rgb: [192, 182, 172] }
  ];

  function findById(list, id) {
    for (var i = 0; i < list.length; i++) {
      if (list[i].id === id) return list[i];
    }
    return list[0];
  }

  function isReduced() {
    if (docEl.classList.contains("is-reduced")) return true;
    if (docEl.getAttribute("data-nowebgl") === "1") return true;
    if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return true;
    return false;
  }

  function makeEl(tag, cls, text) {
    var el = document.createElement(tag);
    if (cls) el.className = cls;
    if (text != null) el.textContent = text;
    return el;
  }

  function clamp(v, lo, hi) {
    return v < lo ? lo : (v > hi ? hi : v);
  }

  function trackEvent(name, val) {
    if (typeof window.avTrack === "function") {
      try { window.avTrack(name, val); } catch (e) {}
    }
  }

  var state = {
    theme: findById(THEMES, docEl.getAttribute("data-theme") || "tabac").id,
    tone: findById(TONES, docEl.getAttribute("data-tone") || "cognac").id
  };

  /* ================= DOM REFERENCES ================= */
  var hdr = document.getElementById("siteHdr");
  var heroTrack = document.getElementById("heroTrack");
  var heroSection = document.getElementById("s-hero");
  var heroPicture = document.getElementById("heroPicture");
  var heroGlCanvas = document.getElementById("heroGlCanvas");
  var scrollBar = document.getElementById("scrollProgressBar");
  var themeSwatches = document.getElementById("themeSwatches");
  var footerThemeSwatches = document.getElementById("footerThemeSwatches");
  var palettePopBtn = document.getElementById("palettePopBtn");
  var palettePopDot = document.getElementById("palettePopDot");
  var paletteDrawer = document.getElementById("paletteDrawer");
  var toneSwatches = document.getElementById("toneSwatches");
  var toneNameOut = document.getElementById("toneNameOut");
  var mobNav = document.getElementById("mobNav");
  var mobIndicator = document.getElementById("mobIndicator");

  /* ================= THEME SWATCHES & DRAWER ================= */
  function buildThemeControls() {
    if (themeSwatches) {
      THEMES.forEach(function (t) {
        var btn = makeEl("button", "swatch-btn");
        btn.type = "button";
        btn.setAttribute("data-theme-id", t.id);
        btn.setAttribute("aria-label", "Палітра " + t.label);
        btn.setAttribute("title", t.label);
        btn.setAttribute("aria-pressed", String(t.id === state.theme));
        var dot = makeEl("span", "swatch-dot");
        dot.style.background = t.swatch;
        btn.appendChild(dot);
        themeSwatches.appendChild(btn);
      });
    }
    if (paletteDrawer) {
      THEMES.forEach(function (t) {
        var btn = makeEl("button", "palette-drawer-btn");
        btn.type = "button";
        btn.setAttribute("data-theme-id", t.id);
        btn.setAttribute("aria-pressed", String(t.id === state.theme));
        var dot = makeEl("span", "swatch-dot");
        dot.style.background = t.swatch;
        btn.appendChild(dot);
        btn.appendChild(makeEl("span", "", t.label));
        paletteDrawer.appendChild(btn);
      });
    }
    if (footerThemeSwatches) {
      THEMES.forEach(function (t) {
        var btn = makeEl("button", "swatch-btn");
        btn.type = "button";
        btn.setAttribute("data-theme-id", t.id);
        btn.setAttribute("aria-label", "Палітра " + t.label);
        btn.setAttribute("title", t.label);
        btn.setAttribute("aria-pressed", String(t.id === state.theme));
        var dot = makeEl("span", "swatch-dot");
        dot.style.background = t.swatch;
        btn.appendChild(dot);
        footerThemeSwatches.appendChild(btn);
      });
    }
    syncThemeUI();
  }

  function syncThemeUI() {
    var active = findById(THEMES, state.theme);
    if (palettePopDot) palettePopDot.style.background = active.swatch;
    var metaEl = document.querySelector('meta[name="theme-color"]');
    if (metaEl) metaEl.setAttribute("content", active.meta);
    var btns = document.querySelectorAll("[data-theme-id]");
    for (var i = 0; i < btns.length; i++) {
      var id = btns[i].getAttribute("data-theme-id");
      btns[i].setAttribute("aria-pressed", String(id === state.theme));
    }
  }

  function closePaletteDrawer() {
    if (!paletteDrawer || !palettePopBtn) return;
    paletteDrawer.hidden = true;
    palettePopBtn.setAttribute("aria-expanded", "false");
  }

  if (palettePopBtn && paletteDrawer) {
    palettePopBtn.addEventListener("click", function () {
      var isOpen = palettePopBtn.getAttribute("aria-expanded") === "true";
      paletteDrawer.hidden = isOpen;
      palettePopBtn.setAttribute("aria-expanded", String(!isOpen));
    });
    document.addEventListener("click", function (ev) {
      if (paletteDrawer.hidden) return;
      if (paletteDrawer.contains(ev.target) || palettePopBtn.contains(ev.target)) return;
      closePaletteDrawer();
    });
    document.addEventListener("keydown", function (ev) {
      if (ev.key === "Escape" && !paletteDrawer.hidden) {
        closePaletteDrawer();
        palettePopBtn.focus();
      }
    });
  }

  /* ================= TONE PICKER (LIGHT TUNNEL SHADE) ================= */
  var heroShaderApi = null;

  function buildToneControls() {
    if (!toneSwatches) return;
    TONES.forEach(function (tone) {
      var btn = makeEl("button", "leather-tab");
      btn.type = "button";
      btn.setAttribute("data-tone-id", tone.id);
      btn.setAttribute("aria-label", "Тон " + tone.label);
      btn.setAttribute("title", tone.label);
      btn.setAttribute("aria-pressed", String(tone.id === state.tone));
      var chip = makeEl("span", "leather-chip");
      chip.style.background = tone.swatch;
      btn.appendChild(chip);
      btn.appendChild(makeEl("span", "", tone.label));
      btn.addEventListener("click", function () {
        applyTone(tone.id);
      });
      toneSwatches.appendChild(btn);
    });
    applyTone(state.tone, true);
  }

  function applyTone(toneId, silent) {
    var tone = findById(TONES, toneId);
    state.tone = tone.id;
    docEl.setAttribute("data-tone", tone.id);
    docEl.style.setProperty("--tone-rgb", tone.rgb.join(","));
    docEl.style.setProperty("--tone-hex", tone.swatch);
    if (toneNameOut) toneNameOut.textContent = tone.label;
    var btns = document.querySelectorAll("[data-tone-id]");
    for (var i = 0; i < btns.length; i++) {
      btns[i].setAttribute("aria-pressed", String(btns[i].getAttribute("data-tone-id") === tone.id));
    }
    if (heroShaderApi) heroShaderApi.setTone(tone.rgb, Boolean(silent));
    if (!silent) trackEvent("tone_switch", tone.id);
  }

  /* ================= ADAPTIVE HDR & MOB-NAV ================= */
  function updateAdaptiveChrome() {
    var sy = window.scrollY || 0;
    var vh = window.innerHeight || 800;
    var docH = Math.max(1, docEl.scrollHeight - vh);
    if (scrollBar) {
      scrollBar.style.setProperty("--scroll-p", clamp(sy / docH, 0, 1).toFixed(4));
    }

    var activeTheme = findById(THEMES, state.theme);
    if (hdr && heroSection) {
      var hr = (heroTrack || heroSection).getBoundingClientRect();
      var hdrH = hdr.offsetHeight || 66;
      var overHero = sy < 40 && hr.bottom > hdrH;
      var insideHero = hr.bottom > hdrH;
      hdr.classList.toggle("is-over-hero", overHero);
      hdr.classList.toggle("is-on-dark", activeTheme.isDark || insideHero);
    }

    if (mobNav && heroSection) {
      var navTop = vh - (mobNav.offsetHeight || 60);
      var heroRect = (heroTrack || heroSection).getBoundingClientRect();
      var navOnHero = heroRect.bottom > navTop + 4 && heroRect.top < vh;
      mobNav.classList.toggle("is-on-dark", activeTheme.isDark || navOnHero);
    }
  }

  /* ================= MOBILE SCROLL-SPY ================= */
  function initMobileSpy() {
    if (!mobNav || !mobIndicator) return;
    var items = Array.prototype.slice.call(mobNav.querySelectorAll(".mob-item[data-spy]"));
    var map = [];
    items.forEach(function (it, idx) {
      var sec = document.getElementById(it.getAttribute("data-spy"));
      if (sec) map.push({ el: sec, item: it, idx: idx });
    });
    if (!map.length) return;

    function setActive(idx) {
      items.forEach(function (it, i) {
        it.classList.toggle("is-active", i === idx);
      });
      mobIndicator.style.transform = "translateX(" + (idx * 100) + "%)";
    }

    if ("IntersectionObserver" in window) {
      var io = new IntersectionObserver(function (entries) {
        var best = null;
        for (var i = 0; i < entries.length; i++) {
          if (entries[i].isIntersecting) {
            if (!best || entries[i].intersectionRatio > best.intersectionRatio) best = entries[i];
          }
        }
        if (best) {
          for (var j = 0; j < map.length; j++) {
            if (map[j].el === best.target) {
              setActive(map[j].idx);
              break;
            }
          }
        }
      }, { rootMargin: "-25% 0px -35% 0px", threshold: [0.05, 0.25, 0.6] });
      map.forEach(function (m) { io.observe(m.el); });
    }

    items.forEach(function (it, idx) {
      it.addEventListener("click", function () { setActive(idx); });
    });

    document.addEventListener("focusin", function (ev) {
      var t = ev.target;
      if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.tagName === "SELECT")) {
        body.classList.add("is-typing");
      }
    });
    document.addEventListener("focusout", function () {
      body.classList.remove("is-typing");
    });
  }

  /* ================= 2.5D WEBGL WARM LIGHT-TUNNEL SHADER ================= */
  function initHeroTunnelShader() {
    var apiState = {
      webgl: false,
      active: false,
      frames: 0,
      toneRgb: findById(TONES, state.tone).rgb.slice()
    };

    var pictureParRaf = 0;
    function updateHeroParallax(px, py, scrollP) {
      if (!heroPicture || isReduced()) return;
      var tx = (px - 0.5) * -10;
      var ty = (py - 0.5) * -6 + scrollP * 24;
      var sc = 1.01 + scrollP * 0.045;
      heroPicture.style.transform = "translate3d(" + tx.toFixed(2) + "px," + ty.toFixed(2) + "px,0) scale(" + sc.toFixed(4) + ")";
    }

    function computeScrollP() {
      if (!heroTrack) return 0;
      var r = heroTrack.getBoundingClientRect();
      var span = Math.max(1, r.height - (window.innerHeight || 700));
      return clamp(-r.top / span, 0, 1);
    }

    if (!heroGlCanvas || isReduced()) {
      return {
        setTone: function (rgb) { apiState.toneRgb = rgb.slice(); },
        wake: function () {},
        getState: function () { return { webgl: false, active: false, frames: 0, toneRgb: apiState.toneRgb.slice() }; }
      };
    }

    var gl = null;
    try {
      gl = heroGlCanvas.getContext("webgl", { alpha: true, antialias: false, premultipliedAlpha: true, depth: false, stencil: false }) ||
           heroGlCanvas.getContext("experimental-webgl", { alpha: true, antialias: false, premultipliedAlpha: true, depth: false, stencil: false });
    } catch (e) {}

    if (!gl) {
      return {
        setTone: function (rgb) { apiState.toneRgb = rgb.slice(); },
        wake: function () {},
        getState: function () { return { webgl: false, active: false, frames: 0, toneRgb: apiState.toneRgb.slice() }; }
      };
    }

    var vsSrc = [
      "attribute vec2 a_pos;",
      "varying vec2 v_uv;",
      "void main(){",
      "  v_uv = a_pos * 0.5 + 0.5;",
      "  gl_Position = vec4(a_pos, 0.0, 1.0);",
      "}"
    ].join("\n");

    var fsSrc = [
      "precision mediump float;",
      "varying vec2 v_uv;",
      "uniform vec2 u_res;",
      "uniform vec2 u_ptr;",
      "uniform float u_scroll;",
      "uniform float u_time;",
      "uniform vec3 u_tone;",
      "void main(){",
      "  vec2 uv = v_uv;",
      "  float asp = u_res.x / max(u_res.y, 1.0);",
      "  vec2 p = vec2((uv.x - 0.5) * asp, uv.y - 0.5);",
      "  vec2 ptr = vec2((u_ptr.x - 0.5) * asp, (1.0 - u_ptr.y) - 0.5);",
      "",
      "  // Sweeping diagonal linear tunnel reflection across the coupe hood & flanks",
      "  float sweepCenter = (u_ptr.x - 0.5) * 0.65 + (u_scroll - 0.28) * 0.90 + sin(u_time * 0.55) * 0.06;",
      "  float diag = p.x * 0.86 + p.y * 0.52 - sweepCenter;",
      "  float beamMain = exp(-pow(diag / 0.24, 2.0));",
      "  float beamEdge = exp(-pow((diag - 0.34) / 0.075, 2.0)) * 0.55;",
      "  float beamRim  = exp(-pow((diag + 0.42) / 0.11, 2.0)) * 0.36;",
      "",
      "  // Arching tunnel ceiling glow echoing the octagonal walnut ribs",
      "  float archDist = length(vec2(p.x * 0.72, (p.y + 0.10) * 1.15));",
      "  float archRing = exp(-pow((archDist - 0.62) / 0.18, 2.0)) * 0.26;",
      "",
      "  // Focused specular pool around pointer over glossy paint",
      "  float spot = exp(-dot(p - ptr * 0.65, p - ptr * 0.65) / 0.20) * 0.28;",
      "",
      "  // Subtle vertical mask so bottom copy stays effortlessly legible",
      "  float vMask = smoothstep(0.05, 0.44, uv.y) * smoothstep(1.02, 0.78, uv.y);",
      "  float lum = (beamMain * 0.20 + beamEdge * 0.18 + beamRim * 0.14 + archRing + spot) * vMask;",
      "  vec3 col = mix(u_tone, vec3(1.0, 0.95, 0.88), beamEdge * 0.55 + spot * 0.4);",
      "  gl_FragColor = vec4(col * lum, clamp(lum, 0.0, 0.46));",
      "}"
    ].join("\n");

    function compile(type, src) {
      var sh = gl.createShader(type);
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
        gl.deleteShader(sh);
        return null;
      }
      return sh;
    }

    var vs = compile(gl.VERTEX_SHADER, vsSrc);
    var fs = compile(gl.FRAGMENT_SHADER, fsSrc);
    if (!vs || !fs) {
      return {
        setTone: function (rgb) { apiState.toneRgb = rgb.slice(); },
        wake: function () {},
        getState: function () { return { webgl: false, active: false, frames: 0, toneRgb: apiState.toneRgb.slice() }; }
      };
    }

    var prog = gl.createProgram();
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      return {
        setTone: function (rgb) { apiState.toneRgb = rgb.slice(); },
        wake: function () {},
        getState: function () { return { webgl: false, active: false, frames: 0, toneRgb: apiState.toneRgb.slice() }; }
      };
    }

    gl.useProgram(prog);
    var buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    var aPos = gl.getAttribLocation(prog, "a_pos");
    gl.enableVertexAttribArray(aPos);
    gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

    var uRes = gl.getUniformLocation(prog, "u_res");
    var uPtr = gl.getUniformLocation(prog, "u_ptr");
    var uScroll = gl.getUniformLocation(prog, "u_scroll");
    var uTime = gl.getUniformLocation(prog, "u_time");
    var uTone = gl.getUniformLocation(prog, "u_tone");

    apiState.webgl = true;
    heroGlCanvas.classList.add("is-ready");

    var curPx = 0.56, curPy = 0.42, tgtPx = 0.56, tgtPy = 0.42;
    var curSc = computeScrollP(), tgtSc = curSc;
    var curTone = apiState.toneRgb.slice(), tgtTone = apiState.toneRgb.slice();
    var rafId = 0;
    var simTime = 0;
    var lastTs = 0;
    var lastAct = performance.now();
    var IDLE_MS = 1050;
    var inView = true;

    function resize() {
      var r = heroGlCanvas.getBoundingClientRect();
      var dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      var w = Math.max(1, Math.round(r.width * dpr));
      var h = Math.max(1, Math.round(r.height * dpr));
      if (heroGlCanvas.width !== w || heroGlCanvas.height !== h) {
        heroGlCanvas.width = w;
        heroGlCanvas.height = h;
      }
      gl.viewport(0, 0, w, h);
    }

    function draw() {
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform2f(uRes, heroGlCanvas.width, heroGlCanvas.height);
      gl.uniform2f(uPtr, curPx, curPy);
      gl.uniform1f(uScroll, curSc);
      gl.uniform1f(uTime, simTime);
      gl.uniform3f(uTone, curTone[0] / 255, curTone[1] / 255, curTone[2] / 255);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      updateHeroParallax(curPx, curPy, curSc);
      apiState.frames++;
    }

    function stop() {
      if (rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
      apiState.active = false;
      lastTs = 0;
    }

    function tick(now) {
      rafId = 0;
      if (document.hidden || !inView) {
        apiState.active = false;
        return;
      }
      var dt = lastTs ? Math.min(0.25, (now - lastTs) / 1000) : 0.016;
      lastTs = now;
      var idle = now - lastAct;
      var slow = idle > IDLE_MS - 380 ? Math.max(0, 1 - (idle - (IDLE_MS - 380)) / 380) : 1;
      simTime += dt * slow;

      var settled = true;
      var k = 1 - Math.exp(-dt * 14);
      var kt = 1 - Math.exp(-dt * 16);
      if (Math.abs(tgtPx - curPx) > 0.002) { curPx += (tgtPx - curPx) * k; settled = false; } else { curPx = tgtPx; }
      if (Math.abs(tgtPy - curPy) > 0.002) { curPy += (tgtPy - curPy) * k; settled = false; } else { curPy = tgtPy; }
      if (Math.abs(tgtSc - curSc) > 0.002) { curSc += (tgtSc - curSc) * k; settled = false; } else { curSc = tgtSc; }
      for (var c = 0; c < 3; c++) {
        if (Math.abs(tgtTone[c] - curTone[c]) > 0.8) { curTone[c] += (tgtTone[c] - curTone[c]) * kt; settled = false; }
        else { curTone[c] = tgtTone[c]; }
      }

      if (idle >= IDLE_MS) {
        curPx = tgtPx; curPy = tgtPy; curSc = tgtSc;
        curTone = tgtTone.slice();
        settled = true;
      }

      draw();

      if (idle >= IDLE_MS && settled) {
        stop();
        return;
      }
      apiState.active = true;
      rafId = window.requestAnimationFrame(tick);
    }

    function wake() {
      if (document.hidden || !inView) return;
      lastAct = performance.now();
      if (!rafId) {
        lastTs = 0;
        apiState.active = true;
        rafId = window.requestAnimationFrame(tick);
      }
    }

    if ("IntersectionObserver" in window && heroSection) {
      var io = new IntersectionObserver(function (entries) {
        inView = entries[0] ? entries[0].isIntersecting : true;
        if (!inView) stop();
        else wake();
      }, { threshold: 0 });
      io.observe(heroSection);
    }

    window.addEventListener("pointermove", function (ev) {
      if (!inView || !heroSection) return;
      var r = heroSection.getBoundingClientRect();
      tgtPx = clamp((ev.clientX - r.left) / Math.max(1, r.width), 0, 1);
      tgtPy = clamp((ev.clientY - r.top) / Math.max(1, r.height), 0, 1);
      wake();
    }, { passive: true });

    window.addEventListener("scroll", function () {
      tgtSc = computeScrollP();
      if (inView) wake();
      else if (pictureParRaf) return;
    }, { passive: true });

    window.addEventListener("resize", function () {
      resize();
      draw();
      wake();
    }, { passive: true });

    document.addEventListener("visibilitychange", function () {
      if (document.hidden) stop();
      else if (inView) wake();
    });

    resize();
    draw();
    wake();

    return {
      setTone: function (rgb, snap) {
        tgtTone = rgb.slice();
        apiState.toneRgb = rgb.slice();
        if (snap) {
          curTone = rgb.slice();
          draw();
        } else {
          wake();
        }
      },
      wake: wake,
      getState: function () {
        return {
          webgl: apiState.webgl,
          active: apiState.active,
          frames: apiState.frames,
          toneRgb: apiState.toneRgb.slice(),
          scrollP: Number(curSc.toFixed(3))
        };
      }
    };
  }

  /* ================= BOOT ================= */
  buildThemeControls();
  buildToneControls();
  initMobileSpy();

  var ambientApi = null;
  var motion = window.AvenueMotion;

  function applyTheme(nextId) {
    var theme = findById(THEMES, nextId);
    state.theme = theme.id;
    docEl.setAttribute("data-theme", theme.id);
    try { localStorage.setItem("remisnyk_theme", theme.id); } catch (e) {}
    syncThemeUI();
    closePaletteDrawer();
    if (ambientApi) ambientApi.setTheme(theme.ambient);
    updateAdaptiveChrome();
    trackEvent("theme_switch", theme.id);
  }

  if (motion) {
    var ambientPalettes = {};
    THEMES.forEach(function (t) { ambientPalettes[t.id] = t.ambient; });

    ambientApi = motion.initAmbientCanvas({
      canvas: document.getElementById("ambientBgCanvas"),
      theme: state.theme,
      defaultMode: "hero",
      palettes: ambientPalettes
    });

    motion.initSmoothScroll({
      headerSelector: "#siteHdr",
      heroId: "s-hero"
    });

    motion.initManifestoScrub("#s-manifesto");
    motion.initCurtainReveals();

    if (themeSwatches) {
      motion.initIrisThemeSwitch({
        container: themeSwatches,
        swatchSelector: "[data-theme-id]",
        getTheme: function () { return state.theme; },
        onApply: applyTheme
      });
    }
    if (paletteDrawer) {
      motion.initIrisThemeSwitch({
        container: paletteDrawer,
        swatchSelector: "[data-theme-id]",
        getTheme: function () { return state.theme; },
        onApply: applyTheme
      });
    }
    if (footerThemeSwatches) {
      motion.initIrisThemeSwitch({
        container: footerThemeSwatches,
        swatchSelector: "[data-theme-id]",
        getTheme: function () { return state.theme; },
        onApply: applyTheme
      });
    }
  } else {
    var fallbackBind = function (root) {
      if (!root) return;
      root.addEventListener("click", function (ev) {
        var btn = ev.target && ev.target.closest ? ev.target.closest("[data-theme-id]") : null;
        if (btn) applyTheme(btn.getAttribute("data-theme-id"));
      });
    };
    fallbackBind(themeSwatches);
    fallbackBind(paletteDrawer);
    fallbackBind(footerThemeSwatches);
  }

  heroShaderApi = initHeroTunnelShader();

  /* ================= STAGE 2: DATA & HELPERS ================= */
  var LIGHT_MODES = {
    "3200": {
      kelvin: 3200,
      note: "Тепла лінія 3200K м'яко підкреслює глибину темного лаку та виявляє навіть дрібну павутинку."
    },
    "5200": {
      kelvin: 4500,
      note: "Денний баланс 5200K показує чесну чистоту кольору без теплого відтінку ламп."
    },
    "6500": {
      kelvin: 6500,
      note: "Точковий контроль фокусує промінь навколо межі порівняння, виявляючи найменші голограми."
    }
  };

  var BARRIER_TESTS = {
    cognac: {
      materialId: "nappa-cognac",
      metricMain: "0 жирного блиску · 100% матовість",
      metricLife: "12 міс захисту волокна",
      meterLabel: "Збереження природного тону й м'якості",
      meterPct: 94
    },
    ivory: {
      materialId: "nappa-barrier",
      metricMain: "0 сліду деніму · 12 міс бар'єру",
      metricLife: "Гідрофоб кави й води без плівки",
      meterLabel: "Стійкість світлої Nappa до барвників",
      meterPct: 98
    },
    alcantara: {
      materialId: "alcantara",
      metricMain: "0 злипання ворсу · сухе зчеплення",
      metricLife: "6 до 9 міс захисту обода",
      meterLabel: "Відновлення фактури й хвату керма",
      meterPct: 92
    }
  };

  var MATERIALS = {
    "nappa-cognac": {
      title: "Конячна шкіра Nappa",
      recipe: "М'яке очищення pH-нейтральною піною, локальний підбір пігменту у тон заводу та матова фіксація без слизької плівки.",
      effect: "Природна матовість",
      time: "4 до 6 год",
      wear: "12 міс",
      optKey: "front",
      ctaLabel: "Додати крісла й кермо"
    },
    alcantara: {
      title: "Антрацитова алькантара й кермо",
      recipe: "Делікатна чистка ворсу низькою вологою, підйом текстури щітками з кінського волосу та антистатичний фініш.",
      effect: "Сухе зчеплення",
      time: "2 до 3 год",
      wear: "6 до 9 міс",
      optKey: "full",
      ctaLabel: "Додати повний салон"
    },
    "nappa-barrier": {
      title: "Світла Nappa + бар'єр",
      recipe: "Двошарове просочення мікропористим бар'єром від фарби джинсів, пролитої кави та УФ без зміни запаху й тактильності.",
      effect: "0 сліду деніму",
      time: "3 до 4 год",
      wear: "12 міс",
      optKey: "barrier",
      ctaLabel: "Додати бар'єр Nappa"
    },
    "piano-veneer": {
      title: "Шпон горіха й консоль Piano Black",
      recipe: "Мікрополірування глянцевої консолі м'якими кругами, консервація матового шпону і тонка прозора захисна плівка.",
      effect: "Чистий глянець",
      time: "3 до 5 год",
      wear: "24 міс",
      optKey: "veneer",
      ctaLabel: "Додати шпон і Piano Black"
    }
  };

  var BODY_CLASSES = {
    sedan: { label: "Седан", factor: 1.0 },
    crossover: { label: "Кросовер", factor: 1.18 },
    suv: { label: "SUV / Позашляховик", factor: 1.36 }
  };

  var PAINT_LEVELS = [
    {
      id: "interior-only",
      label: "Лише салон",
      desc: "Без полірування кузова, повний фокус на шкірі, алькантарі та шпоні.",
      basePrice: 0,
      hours: 0,
      warranty: "12 міс"
    },
    {
      id: "one-step",
      label: "Корекція 1 етап",
      desc: "Знімає легку павутинку після мийок та повертає чисту насиченість кольору.",
      basePrice: 9500,
      hours: 8,
      warranty: "12 міс"
    },
    {
      id: "show-car",
      label: "Дзеркальний глянець 2-3 етапи",
      desc: "Багатоступеневе вирівнювання лаку до дзеркала під лінійним тунелем 3200K.",
      basePrice: 16500,
      hours: 16,
      warranty: "24 міс"
    },
    {
      id: "mirror-ceramic",
      label: "Дзеркало + 2 шари кераміки",
      desc: "Максимум глибини відбиття та стійкий гідрофоб на три роки експлуатації.",
      basePrice: 24500,
      hours: 22,
      warranty: "3 роки"
    }
  ];

  var INTERIOR_OPTS = [
    {
      id: "front",
      label: "Передні крісла й кермо",
      desc: "Делікатне очищення контактних зон, відновлення матовості й хвату керма.",
      basePrice: 3600,
      hours: 3
    },
    {
      id: "full",
      label: "Повний салон",
      desc: "Усі ряди сидінь, дверні карти, стельова алькантара й килимки.",
      basePrice: 6800,
      hours: 6
    },
    {
      id: "barrier",
      label: "Матовий бар'єр Nappa",
      desc: "Невидимий захист від фарби джинсів, кави й УФ без жирного блиску.",
      basePrice: 4200,
      hours: 2
    },
    {
      id: "veneer",
      label: "Шпон + Piano Black",
      desc: "Мікрополірування консолі та тонка прозора захисна плівка на глянець.",
      basePrice: 3900,
      hours: 3
    },
    {
      id: "steam",
      label: "Делікатна озонація й парова чистка",
      desc: "Сухий теплий пар для пор шкіри й нейтралізація запахів без ароматизаторів.",
      basePrice: 2600,
      hours: 2
    }
  ];

  var PRESETS = {
    "light-nappa": { paint: "one-step", opts: { front: true, full: false, barrier: true, veneer: false, steam: false } },
    "black-lacquer": { paint: "show-car", opts: { front: true, full: false, barrier: false, veneer: false, steam: false } },
    "piano-console": { paint: "one-step", opts: { front: false, full: false, barrier: false, veneer: true, steam: false } },
    "collection": { paint: "mirror-ceramic", opts: { front: false, full: true, barrier: true, veneer: true, steam: true } }
  };

  function formatUAH(val) {
    var s = String(Math.round(val));
    var out = "";
    for (var i = 0; i < s.length; i++) {
      var pos = s.length - i;
      out += s.charAt(i);
      if (pos > 1 && (pos - 1) % 3 === 0) out += " ";
    }
    return out + " грн";
  }

  function formatDuration(hours) {
    if (hours <= 0) return "4 год";
    if (hours <= 6) return hours + " год";
    if (hours <= 10) return "1 день";
    if (hours <= 15) return "1.5 дня";
    if (hours <= 21) return "2 дні";
    if (hours <= 27) return "2.5 дні";
    return "3 дні";
  }

  function roundedPrice(base, factor) {
    if (base <= 0) return 0;
    return Math.round((base * factor) / 100) * 100;
  }

  function buildCheckSvg() {
    var NS = "http://www.w3.org/2000/svg";
    var svg = document.createElementNS(NS, "svg");
    svg.setAttribute("width", "12");
    svg.setAttribute("height", "12");
    svg.setAttribute("viewBox", "0 0 16 16");
    svg.setAttribute("fill", "none");
    svg.setAttribute("stroke", "currentColor");
    svg.setAttribute("stroke-width", "2.4");
    svg.setAttribute("stroke-linecap", "square");
    svg.setAttribute("aria-hidden", "true");
    var path = document.createElementNS(NS, "path");
    path.setAttribute("d", "M3.2 8.4L6.6 11.8L12.8 4.4");
    svg.appendChild(path);
    return svg;
  }

  var stage2State = {
    tunnelBeam: 58,
    lightMode: "3200",
    barrier: "cognac",
    material: "nappa-cognac",
    bodyClass: "sedan",
    preset: "black-lacquer",
    paint: "show-car",
    opts: { front: true, full: false, barrier: false, veneer: false, steam: false },
    lastTotal: 0
  };

  /* ================= STAGE 2, SECTION 1: LIGHT TUNNEL COMPARATOR ================= */
  var tunnelStage = document.getElementById("tunnelStage");
  var tunnelRange = document.getElementById("tunnelRange");
  var tunnelPctOut = document.getElementById("tunnelPctOut");
  var tunnelLightSeg = document.getElementById("tunnelLightSeg");
  var tunnelModeNote = document.getElementById("tunnelModeNote");
  var userTouchedBeam = false;

  function setBeamPercent(pct, fromUser) {
    var clamped = Math.round(clamp(Number(pct) || 58, 4, 96));
    stage2State.tunnelBeam = clamped;
    if (fromUser) userTouchedBeam = true;
    if (tunnelStage) tunnelStage.style.setProperty("--beam-x", clamped + "%");
    if (tunnelRange && String(tunnelRange.value) !== String(clamped)) tunnelRange.value = String(clamped);
    if (tunnelPctOut) tunnelPctOut.textContent = clamped + "%";
  }

  function applyLightMode(modeId, fromUser) {
    var cfg = LIGHT_MODES[modeId] || LIGHT_MODES["3200"];
    stage2State.lightMode = LIGHT_MODES[modeId] ? modeId : "3200";
    if (tunnelStage) tunnelStage.setAttribute("data-light", stage2State.lightMode);
    if (tunnelModeNote) tunnelModeNote.textContent = cfg.note;
    if (tunnelLightSeg) {
      var btns = tunnelLightSeg.querySelectorAll("[data-light-mode]");
      for (var i = 0; i < btns.length; i++) {
        btns[i].setAttribute("aria-selected", String(btns[i].getAttribute("data-light-mode") === stage2State.lightMode));
      }
    }
    if (ambientApi && ambientApi.setKelvin) ambientApi.setKelvin(cfg.kelvin);
    syncDraftConfig(false);
    if (fromUser) trackEvent("tunnel_light", stage2State.lightMode);
  }

  if (tunnelStage) {
    var dragging = false;
    var updateFromPointer = function (ev) {
      var r = tunnelStage.getBoundingClientRect();
      var p = ((ev.clientX - r.left) / Math.max(1, r.width)) * 100;
      setBeamPercent(p, true);
    };
    tunnelStage.addEventListener("pointerdown", function (ev) {
      dragging = true;
      try { tunnelStage.setPointerCapture(ev.pointerId); } catch (e) {}
      updateFromPointer(ev);
    });
    tunnelStage.addEventListener("pointermove", function (ev) {
      if (!dragging) return;
      updateFromPointer(ev);
    });
    var endDrag = function (ev) {
      if (!dragging) return;
      dragging = false;
      try { tunnelStage.releasePointerCapture(ev.pointerId); } catch (e) {}
      trackEvent("tunnel_scrub", String(stage2State.tunnelBeam));
    };
    tunnelStage.addEventListener("pointerup", endDrag);
    tunnelStage.addEventListener("pointercancel", endDrag);
  }

  if (tunnelRange) {
    tunnelRange.addEventListener("input", function () {
      setBeamPercent(tunnelRange.value, true);
    });
    tunnelRange.addEventListener("change", function () {
      trackEvent("tunnel_scrub", String(stage2State.tunnelBeam));
    });
  }

  if (tunnelLightSeg) {
    tunnelLightSeg.addEventListener("click", function (ev) {
      var btn = ev.target && ev.target.closest ? ev.target.closest("[data-light-mode]") : null;
      if (btn) applyLightMode(btn.getAttribute("data-light-mode"), true);
    });
  }

  /* Gentle scroll-driven tunnel sweep until the user takes control */
  var tunnelSecEl = document.getElementById("s-tunnel");
  function updateTunnelScrollSweep() {
    if (!tunnelSecEl || userTouchedBeam || isReduced()) return;
    var r = tunnelSecEl.getBoundingClientRect();
    var vh = window.innerHeight || 800;
    if (r.bottom < 0 || r.top > vh) return;
    var prog = clamp((vh - r.top) / Math.max(1, vh + r.height * 0.4), 0, 1);
    setBeamPercent(34 + prog * 28, false);
  }

  /* ================= STAGE 2, SECTION 2: TACTILE MATERIALS ================= */
  var barrierSeg = document.getElementById("barrierTestSeg");
  var barrierMetricMain = document.getElementById("barrierMetricMain");
  var barrierMetricLife = document.getElementById("barrierMetricLife");
  var barrierMeterLabel = document.getElementById("barrierMeterLabel");
  var barrierMeterPct = document.getElementById("barrierMeterPct");
  var barrierFill = document.getElementById("barrierFill");
  var materialsGrid = document.getElementById("materialsGrid");
  var matDossierTitle = document.getElementById("matDossierTitle");
  var matDossierRecipe = document.getElementById("matDossierRecipe");
  var matDossierEffect = document.getElementById("matDossierEffect");
  var matDossierTime = document.getElementById("matDossierTime");
  var matDossierWear = document.getElementById("matDossierWear");
  var matApplyToConfigBtn = document.getElementById("matApplyToConfigBtn");

  function selectMaterial(matId) {
    var m = MATERIALS[matId];
    if (!m) return;
    stage2State.material = matId;
    if (materialsGrid) {
      var plates = materialsGrid.querySelectorAll("[data-material-id]");
      for (var i = 0; i < plates.length; i++) {
        var active = plates[i].getAttribute("data-material-id") === matId;
        plates[i].classList.toggle("is-active", active);
        var btn = plates[i].querySelector("[data-material-select]");
        if (btn) btn.setAttribute("aria-pressed", String(active));
      }
    }
    if (matDossierTitle) matDossierTitle.textContent = m.title;
    if (matDossierRecipe) matDossierRecipe.textContent = m.recipe;
    if (matDossierEffect) matDossierEffect.textContent = m.effect;
    if (matDossierTime) matDossierTime.textContent = m.time;
    if (matDossierWear) matDossierWear.textContent = m.wear;
    if (matApplyToConfigBtn) {
      matApplyToConfigBtn.setAttribute("data-apply-opt", m.optKey);
      matApplyToConfigBtn.textContent = m.ctaLabel;
    }
    syncDraftConfig(false);
  }

  function applyBarrierTest(barrierId) {
    var b = BARRIER_TESTS[barrierId];
    if (!b) return;
    stage2State.barrier = barrierId;
    if (barrierSeg) {
      var btns = barrierSeg.querySelectorAll("[data-barrier-id]");
      for (var i = 0; i < btns.length; i++) {
        btns[i].setAttribute("aria-selected", String(btns[i].getAttribute("data-barrier-id") === barrierId));
      }
    }
    if (barrierMetricMain) barrierMetricMain.textContent = b.metricMain;
    if (barrierMetricLife) barrierMetricLife.textContent = b.metricLife;
    if (barrierMeterLabel) barrierMeterLabel.textContent = b.meterLabel;
    if (barrierMeterPct) barrierMeterPct.textContent = b.meterPct + "%";
    if (barrierFill) barrierFill.style.transform = "scaleX(" + (b.meterPct / 100).toFixed(2) + ")";
    selectMaterial(b.materialId);
  }

  if (barrierSeg) {
    barrierSeg.addEventListener("click", function (ev) {
      var btn = ev.target && ev.target.closest ? ev.target.closest("[data-barrier-id]") : null;
      if (btn) {
        var bid = btn.getAttribute("data-barrier-id");
        applyBarrierTest(bid);
        trackEvent("material_barrier", bid);
      }
    });
  }

  if (materialsGrid) {
    materialsGrid.addEventListener("click", function (ev) {
      var btn = ev.target && ev.target.closest ? ev.target.closest("[data-material-select]") : null;
      if (btn) {
        var mid = btn.getAttribute("data-material-select");
        selectMaterial(mid);
        trackEvent("material_select", mid);
      }
    });
  }

  var materialsSecEl = document.getElementById("s-materials");
  function updateMaterialsScrollSheen() {
    if (!materialsSecEl || isReduced()) return;
    var r = materialsSecEl.getBoundingClientRect();
    var vh = window.innerHeight || 800;
    if (r.bottom < 0 || r.top > vh) return;
    var prog = clamp((vh - r.top) / Math.max(1, vh + r.height), 0, 1);
    var pos = 18 + prog * 64;
    materialsSecEl.style.setProperty("--scroll-sheen", pos.toFixed(1) + "%");
  }

  /* ================= STAGE 2, SECTION 3: CONFIGURATOR ================= */
  var cfgClassSeg = document.getElementById("cfgClassSeg");
  var cfgClassFactor = document.getElementById("cfgClassFactor");
  var cfgPresets = document.getElementById("cfgPresets");
  var cfgPaintList = document.getElementById("cfgPaintList");
  var cfgOptList = document.getElementById("cfgOptList");
  var steamPreviewToggle = document.getElementById("steamPreviewToggle");
  var steamPreviewStatus = document.getElementById("steamPreviewStatus");
  var steamPreviewPrice = document.getElementById("steamPreviewPrice");
  var sumClassOut = document.getElementById("sumClassOut");
  var sumPriceOut = document.getElementById("sumPriceOut");
  var sumTimeOut = document.getElementById("sumTimeOut");
  var sumWarrantyOut = document.getElementById("sumWarrantyOut");
  var sumBreakdownList = document.getElementById("sumBreakdownList");
  var cfgSaveCta = document.getElementById("cfgSaveCta");
  var cfgConfirmNote = document.getElementById("cfgConfirmNote");
  var odoHandle = null;

  function buildConfigRows() {
    if (cfgPaintList) {
      PAINT_LEVELS.forEach(function (pl) {
        var row = makeEl("button", "choice-row");
        row.type = "button";
        row.setAttribute("role", "radio");
        row.setAttribute("data-paint-id", pl.id);
        row.setAttribute("aria-checked", String(pl.id === stage2State.paint));
        var mark = makeEl("span", "choice-mark");
        var txt = makeEl("span", "choice-txt");
        txt.appendChild(makeEl("span", "choice-title", pl.label));
        txt.appendChild(makeEl("span", "choice-desc", pl.desc));
        var price = makeEl("span", "choice-price num", pl.basePrice === 0 ? "0 грн" : formatUAH(pl.basePrice));
        price.setAttribute("data-paint-price", pl.id);
        row.appendChild(mark);
        row.appendChild(txt);
        row.appendChild(price);
        cfgPaintList.appendChild(row);
      });
    }

    if (cfgOptList) {
      INTERIOR_OPTS.forEach(function (opt) {
        var row = makeEl("button", "choice-row");
        row.type = "button";
        row.setAttribute("data-opt-id", opt.id);
        row.setAttribute("aria-pressed", String(Boolean(stage2State.opts[opt.id])));
        var mark = makeEl("span", "choice-mark is-check");
        mark.appendChild(buildCheckSvg());
        var txt = makeEl("span", "choice-txt");
        txt.appendChild(makeEl("span", "choice-title", opt.label));
        txt.appendChild(makeEl("span", "choice-desc", opt.desc));
        var price = makeEl("span", "choice-price num", "+" + formatUAH(opt.basePrice));
        price.setAttribute("data-opt-price", opt.id);
        row.appendChild(mark);
        row.appendChild(txt);
        row.appendChild(price);
        cfgOptList.appendChild(row);
      });
    }
  }

  function computeEstimate() {
    var bodyInfo = BODY_CLASSES[stage2State.bodyClass] || BODY_CLASSES.sedan;
    var factor = bodyInfo.factor;
    var paintInfo = PAINT_LEVELS[0];
    for (var i = 0; i < PAINT_LEVELS.length; i++) {
      if (PAINT_LEVELS[i].id === stage2State.paint) {
        paintInfo = PAINT_LEVELS[i];
        break;
      }
    }

    var lines = [];
    var total = 0;
    var hours = paintInfo.hours;
    var paintPrice = roundedPrice(paintInfo.basePrice, factor);
    total += paintPrice;
    lines.push({ label: paintInfo.label, price: paintPrice });

    var chosenOpts = [];
    for (var j = 0; j < INTERIOR_OPTS.length; j++) {
      var o = INTERIOR_OPTS[j];
      if (!stage2State.opts[o.id]) continue;
      var op = roundedPrice(o.basePrice, factor);
      total += op;
      hours += o.hours;
      chosenOpts.push(o.id);
      lines.push({ label: o.label, price: op });
    }

    var warranty = paintInfo.warranty;
    if (stage2State.paint === "interior-only" && stage2State.opts.veneer) warranty = "24 міс";

    return {
      bodyClass: stage2State.bodyClass,
      bodyLabel: bodyInfo.label,
      factor: factor,
      paintId: paintInfo.id,
      paintLabel: paintInfo.label,
      options: chosenOpts,
      lines: lines,
      totalPrice: total,
      durationHours: hours,
      durationLabel: formatDuration(hours),
      warrantyLabel: warranty
    };
  }

  function syncDraftConfig(confirmed) {
    var est = computeEstimate();
    var draft = {
      bodyClass: est.bodyClass,
      bodyLabel: est.bodyLabel,
      preset: stage2State.preset,
      paintLevel: est.paintId,
      paintLabel: est.paintLabel,
      options: est.options,
      totalPrice: est.totalPrice,
      durationHours: est.durationHours,
      durationLabel: est.durationLabel,
      warrantyLabel: est.warrantyLabel,
      lightMode: stage2State.lightMode,
      activeMaterial: stage2State.material,
      updatedAt: new Date().toISOString()
    };
    if (confirmed) draft.confirmedAt = draft.updatedAt;
    window.__remisnykDraftConfig = draft;
    try {
      document.dispatchEvent(new CustomEvent("remisnyk:draft-config", { detail: draft }));
    } catch (e) {}
    return est;
  }

  function renderConfigurator(animatePrice) {
    var est = syncDraftConfig(false);
    var factor = est.factor;

    if (cfgClassSeg) {
      var cBtns = cfgClassSeg.querySelectorAll("[data-body-class]");
      for (var i = 0; i < cBtns.length; i++) {
        cBtns[i].setAttribute("aria-selected", String(cBtns[i].getAttribute("data-body-class") === stage2State.bodyClass));
      }
    }
    if (cfgClassFactor) cfgClassFactor.textContent = "Коефіцієнт " + factor.toFixed(2) + "×";
    if (sumClassOut) sumClassOut.textContent = est.bodyLabel;

    if (cfgPresets) {
      var pBtns = cfgPresets.querySelectorAll("[data-preset-id]");
      for (var p = 0; p < pBtns.length; p++) {
        pBtns[p].setAttribute("aria-pressed", String(pBtns[p].getAttribute("data-preset-id") === stage2State.preset));
      }
    }

    PAINT_LEVELS.forEach(function (pl) {
      var row = cfgPaintList ? cfgPaintList.querySelector('[data-paint-id="' + pl.id + '"]') : null;
      if (row) row.setAttribute("aria-checked", String(pl.id === stage2State.paint));
      var prEl = cfgPaintList ? cfgPaintList.querySelector('[data-paint-price="' + pl.id + '"]') : null;
      if (prEl) prEl.textContent = pl.basePrice === 0 ? "0 грн" : formatUAH(roundedPrice(pl.basePrice, factor));
    });

    INTERIOR_OPTS.forEach(function (opt) {
      var row = cfgOptList ? cfgOptList.querySelector('[data-opt-id="' + opt.id + '"]') : null;
      if (row) row.setAttribute("aria-pressed", String(Boolean(stage2State.opts[opt.id])));
      var prEl = cfgOptList ? cfgOptList.querySelector('[data-opt-price="' + opt.id + '"]') : null;
      if (prEl) prEl.textContent = "+" + formatUAH(roundedPrice(opt.basePrice, factor));
    });

    var steamOn = Boolean(stage2State.opts.steam);
    var steamPrice = roundedPrice(2600, factor);
    if (steamPreviewToggle) steamPreviewToggle.setAttribute("aria-pressed", String(steamOn));
    if (steamPreviewStatus) {
      steamPreviewStatus.textContent = steamOn
        ? "Включено до кошторису · сухий теплий пар у порах шкіри."
        : "Натисніть, щоб додати теплий сухий пар у ваш кошторис.";
    }
    if (steamPreviewPrice) steamPreviewPrice.textContent = (steamOn ? "Додано · " : "+") + formatUAH(steamPrice);

    if (sumTimeOut) sumTimeOut.textContent = est.durationLabel;
    if (sumWarrantyOut) sumWarrantyOut.textContent = est.warrantyLabel;

    if (sumBreakdownList) {
      while (sumBreakdownList.firstChild) sumBreakdownList.removeChild(sumBreakdownList.firstChild);
      est.lines.forEach(function (ln) {
        var li = makeEl("li", "");
        li.appendChild(makeEl("span", "", ln.label));
        li.appendChild(makeEl("span", "num", ln.price === 0 ? "0 грн" : formatUAH(ln.price)));
        sumBreakdownList.appendChild(li);
      });
      if (est.lines.length === 1 && est.lines[0].price === 0) {
        var noteLi = makeEl("li", "");
        noteLi.appendChild(makeEl("span", "", "Оберіть принаймні одну зону інтер'єру"));
        sumBreakdownList.appendChild(noteLi);
      }
    }

    if (sumPriceOut) {
      var prev = stage2State.lastTotal;
      stage2State.lastTotal = est.totalPrice;
      if (odoHandle && odoHandle.cancel) odoHandle.cancel();
      if (animatePrice && motion && motion.animateOdometer) {
        odoHandle = motion.animateOdometer(sumPriceOut, prev, est.totalPrice, formatUAH, 200);
      } else {
        sumPriceOut.textContent = formatUAH(est.totalPrice);
      }
    }
  }

  function clearPresetAndRender() {
    stage2State.preset = "";
    if (cfgConfirmNote) cfgConfirmNote.textContent = "";
    renderConfigurator(true);
  }

  buildConfigRows();

  if (cfgClassSeg) {
    cfgClassSeg.addEventListener("click", function (ev) {
      var btn = ev.target && ev.target.closest ? ev.target.closest("[data-body-class]") : null;
      if (!btn) return;
      stage2State.bodyClass = btn.getAttribute("data-body-class");
      if (cfgConfirmNote) cfgConfirmNote.textContent = "";
      renderConfigurator(true);
      trackEvent("config_change", "class_" + stage2State.bodyClass);
    });
  }

  if (cfgPresets) {
    cfgPresets.addEventListener("click", function (ev) {
      var btn = ev.target && ev.target.closest ? ev.target.closest("[data-preset-id]") : null;
      if (!btn) return;
      var pid = btn.getAttribute("data-preset-id");
      var p = PRESETS[pid];
      if (!p) return;
      stage2State.preset = pid;
      stage2State.paint = p.paint;
      stage2State.opts = {
        front: Boolean(p.opts.front),
        full: Boolean(p.opts.full),
        barrier: Boolean(p.opts.barrier),
        veneer: Boolean(p.opts.veneer),
        steam: Boolean(p.opts.steam)
      };
      if (cfgConfirmNote) cfgConfirmNote.textContent = "";
      renderConfigurator(true);
      trackEvent("config_change", "preset_" + pid);
    });
  }

  if (cfgPaintList) {
    cfgPaintList.addEventListener("click", function (ev) {
      var row = ev.target && ev.target.closest ? ev.target.closest("[data-paint-id]") : null;
      if (!row) return;
      stage2State.paint = row.getAttribute("data-paint-id");
      clearPresetAndRender();
      trackEvent("config_change", "paint_" + stage2State.paint);
    });
  }

  if (cfgOptList) {
    cfgOptList.addEventListener("click", function (ev) {
      var row = ev.target && ev.target.closest ? ev.target.closest("[data-opt-id]") : null;
      if (!row) return;
      var oid = row.getAttribute("data-opt-id");
      stage2State.opts[oid] = !stage2State.opts[oid];
      if (oid === "full" && stage2State.opts.full) stage2State.opts.front = false;
      if (oid === "front" && stage2State.opts.front) stage2State.opts.full = false;
      clearPresetAndRender();
      trackEvent("config_change", "opt_" + oid + "_" + (stage2State.opts[oid] ? "1" : "0"));
    });
  }

  if (steamPreviewToggle) {
    steamPreviewToggle.addEventListener("click", function () {
      stage2State.opts.steam = !stage2State.opts.steam;
      clearPresetAndRender();
      trackEvent("config_change", "opt_steam_" + (stage2State.opts.steam ? "1" : "0"));
    });
  }

  if (matApplyToConfigBtn) {
    matApplyToConfigBtn.addEventListener("click", function () {
      var key = matApplyToConfigBtn.getAttribute("data-apply-opt");
      if (key && stage2State.opts.hasOwnProperty(key)) {
        stage2State.opts[key] = true;
        if (key === "full") stage2State.opts.front = false;
        if (key === "front") stage2State.opts.full = false;
        clearPresetAndRender();
      }
      var target = document.getElementById("s-config");
      if (target) {
        var hdrH = hdr ? hdr.offsetHeight : 66;
        var y = Math.max(0, target.getBoundingClientRect().top + (window.scrollY || 0) - hdrH);
        window.scrollTo({ top: y, behavior: isReduced() ? "auto" : "smooth" });
      }
    });
  }

  if (cfgSaveCta) {
    cfgSaveCta.addEventListener("click", function () {
      var est = syncDraftConfig(true);
      trackEvent("config_save", est.bodyClass + "_" + est.paintId);
      if (cfgConfirmNote) {
        cfgConfirmNote.textContent = "Кошторис " + formatUAH(est.totalPrice) + " збережено у чернетці. Оберіть зручний час нижче.";
      }
      var bookEl = document.getElementById("s-book");
      if (bookEl) {
        var hdrH = hdr ? hdr.offsetHeight : 66;
        var y = Math.max(0, bookEl.getBoundingClientRect().top + (window.scrollY || 0) - hdrH);
        window.scrollTo({ top: y, behavior: isReduced() ? "auto" : "smooth" });
      }
    });
  }

  /* ================= STAGE 3: FAMILY DUO, PASSPORT & BOOKING ================= */
  var DUO_PAIRS = {
    "suv-gt": {
      label: "SUV + GT-купе",
      carA: "SUV",
      factorA: 1.36,
      carB: "GT-купе",
      factorB: 1.04
    },
    "cross-sedan": {
      label: "Кросовер + Седан",
      carA: "Кросовер",
      factorA: 1.18,
      carB: "Седан",
      factorB: 1.0
    },
    "two-suv": {
      label: "Два позашляховики",
      carA: "SUV 1",
      factorA: 1.36,
      carB: "SUV 2",
      factorB: 1.36
    }
  };

  var DUO_PROGRAMS = [
    {
      id: "gloss-both",
      label: "Реставрація глянцю обох авто",
      desc: "Багатоступеневе полірування у світловому тунелі 3200K з контролем 60°.",
      basePerCar: 15000,
      duration: "2 дні",
      warranty: "24 міс"
    },
    {
      id: "nappa-both",
      label: "Салон + бар'єр Nappa",
      desc: "Очищення шкіри, алькантари й захисне матове просочення обох салонів.",
      basePerCar: 9500,
      duration: "1 день",
      warranty: "12 міс"
    },
    {
      id: "ceramic-ozone",
      label: "Кераміка + озонація",
      desc: "Двошарове покриття кузова, гідрофоб та делікатна парова обробка салону.",
      basePerCar: 21000,
      duration: "3 дні",
      warranty: "3 роки"
    }
  ];

  var PASSPORT_ZONES = [
    {
      id: "paint",
      shortLabel: "Лак дверей",
      title: "Лак дверей · 118 мкм",
      location: "Лівий борт · Дверна панель",
      code: "RM-24-L118",
      before: "119.8 мкм · 74 GU",
      after: "118.0 мкм · 98 GU",
      meterLabel: "Індекс дзеркальності 60°",
      meterPct: 98,
      precision: "1.8 мкм безпечний зйом · 98 GU",
      recipe: "Двоступенева корекція під світлом 3200K, знежирення без розчинників, консервація глибини.",
      interval: "Через 6 міс або 10 000 км",
      configPaint: "show-car",
      configOpt: null
    },
    {
      id: "nappa",
      shortLabel: "Водійська Nappa",
      title: "Водійська Nappa · бар'єр",
      location: "Передній ряд · Боковина та подушка",
      code: "RM-24-N042",
      before: "Жирний блиск · сліди деніму",
      after: "Матова шкіра · 0 сліду",
      meterLabel: "Стійкість до барвників і тертя",
      meterPct: 96,
      precision: "pH 5.5 очищення · мікропористий бар'єр",
      recipe: "Нейтральна піна, відновлення заводського пігменту в тон Nappa та невидимий захист від джинсів і кави.",
      interval: "Оновлення бар'єра кожні 12 міс",
      configPaint: null,
      configOpt: "barrier"
    },
    {
      id: "wheel",
      shortLabel: "Кермо алькантара",
      title: "Кермо алькантара",
      location: "Кокпіт · Обід і козирок приладів",
      code: "RM-24-A019",
      before: "Злежаний ворс · глянець хвату",
      after: "Сухе зчеплення · об'єм ворсу",
      meterLabel: "Відновлення фактури волокна",
      meterPct: 92,
      precision: "Низька волога · щітка кінського волосу",
      recipe: "Точкове розчинення жиру без намокання основи, підйом ворсу та антистатична фіксація обода.",
      interval: "Профілактика кожні 6 міс",
      configPaint: null,
      configOpt: "front"
    },
    {
      id: "veneer",
      shortLabel: "Шпон і Piano Black",
      title: "Шпон і Piano Black",
      location: "Центральна консоль · Декоративні панелі",
      code: "RM-24-V084",
      before: "Мікроподряпини під сонцем",
      after: "Чистий глянець · тонка плівка",
      meterLabel: "Оптична чистота лакованої консолі",
      meterPct: 97,
      precision: "Мікрокруги · захисна плівка 150 мкм",
      recipe: "Делікатне вирівнювання глянцю Piano Black, сухе живлення відкритого горіхового шпону та бронювання.",
      interval: "Контроль країв через 12 міс",
      configPaint: null,
      configOpt: "veneer"
    },
    {
      id: "ozone",
      shortLabel: "Пар і озон",
      title: "Парова чистка й озон",
      location: "Салон · Кліматичний контур і пори шкіри",
      code: "RM-24-O031",
      before: "Залишкові запахи · пил у швах",
      after: "Нейтральне повітря · чисті шви",
      meterLabel: "Свіжість клімату та гігієна пор",
      meterPct: 95,
      precision: "Сухий пар 140°C · цикл озону 45 хв",
      recipe: "Очищення швів і повітропроводів сухим паром без ароматизаторів, м'яка озонація та провітрювання.",
      interval: "Щопівроку перед сезоном",
      configPaint: null,
      configOpt: "steam"
    }
  ];

  var BOX_LABELS = {
    box1: "Бокс 1 · Світловий тунель",
    box2: "Бокс 2 · Інтер'єр та Nappa",
    box12: "Бокс 1+2 · Сімейний дует"
  };

  var DAY_LABELS = {
    today: "Сьогодні",
    tomorrow: "Завтра",
    friday: "П'ятниця"
  };

  var stage3State = {
    duoPair: "suv-gt",
    duoProgram: "gloss-both",
    lastDuoTotal: 0,
    lastDuoSaving: 0,
    activeZone: "paint",
    boxId: "box1",
    dayId: "today",
    timeId: "16:00",
    activeDraft: null,
    lastBooking: null
  };

  var duoPairSeg = document.getElementById("duoPairSeg");
  var duoPairSplitOut = document.getElementById("duoPairSplitOut");
  var duoProgramList = document.getElementById("duoProgramList");
  var duoRegularOut = document.getElementById("duoRegularOut");
  var duoTotalOut = document.getElementById("duoTotalOut");
  var duoSavingOut = document.getElementById("duoSavingOut");
  var duoTimeOut = document.getElementById("duoTimeOut");
  var duoFixCta = document.getElementById("duoFixCta");
  var duoConfirmNote = document.getElementById("duoConfirmNote");
  var duoSecEl = document.getElementById("s-duo");
  var duoTotalOdo = null;
  var duoSavingOdo = null;

  function computeDuoEstimate() {
    var pair = DUO_PAIRS[stage3State.duoPair] || DUO_PAIRS["suv-gt"];
    var prog = DUO_PROGRAMS[0];
    for (var i = 0; i < DUO_PROGRAMS.length; i++) {
      if (DUO_PROGRAMS[i].id === stage3State.duoProgram) {
        prog = DUO_PROGRAMS[i];
        break;
      }
    }
    var priceA = roundedPrice(prog.basePerCar, pair.factorA);
    var priceB = roundedPrice(prog.basePerCar, pair.factorB);
    var regularTotal = priceA + priceB;
    var saving = Math.round(regularTotal * 0.12);
    var duoTotal = regularTotal - saving;
    return {
      pairId: stage3State.duoPair,
      pairLabel: pair.label,
      carA: pair.carA,
      carB: pair.carB,
      priceA: priceA,
      priceB: priceB,
      programId: prog.id,
      programLabel: prog.label,
      regularTotal: regularTotal,
      saving: saving,
      duoTotal: duoTotal,
      durationLabel: prog.duration,
      warrantyLabel: prog.warranty
    };
  }

  function buildDuoRows() {
    if (!duoProgramList) return;
    DUO_PROGRAMS.forEach(function (prog) {
      var row = makeEl("button", "choice-row");
      row.type = "button";
      row.setAttribute("role", "radio");
      row.setAttribute("data-duo-program", prog.id);
      row.setAttribute("aria-checked", String(prog.id === stage3State.duoProgram));
      var mark = makeEl("span", "choice-mark");
      var txt = makeEl("span", "choice-txt");
      txt.appendChild(makeEl("span", "choice-title", prog.label));
      txt.appendChild(makeEl("span", "choice-desc", prog.desc));
      var price = makeEl("span", "choice-price num", "");
      price.setAttribute("data-duo-prog-price", prog.id);
      row.appendChild(mark);
      row.appendChild(txt);
      row.appendChild(price);
      duoProgramList.appendChild(row);
    });
  }

  function renderDuo(animatePrice) {
    var d = computeDuoEstimate();
    var pair = DUO_PAIRS[d.pairId];
    if (duoPairSeg) {
      var pBtns = duoPairSeg.querySelectorAll("[data-duo-pair]");
      for (var i = 0; i < pBtns.length; i++) {
        pBtns[i].setAttribute("aria-selected", String(pBtns[i].getAttribute("data-duo-pair") === d.pairId));
      }
    }
    if (duoPairSplitOut) {
      duoPairSplitOut.textContent = d.carA + " " + formatUAH(d.priceA) + " + " + d.carB + " " + formatUAH(d.priceB);
    }
    DUO_PROGRAMS.forEach(function (prog) {
      var row = duoProgramList ? duoProgramList.querySelector('[data-duo-program="' + prog.id + '"]') : null;
      if (row) row.setAttribute("aria-checked", String(prog.id === d.programId));
      var prEl = duoProgramList ? duoProgramList.querySelector('[data-duo-prog-price="' + prog.id + '"]') : null;
      if (prEl) {
        var pairReg = roundedPrice(prog.basePerCar, pair.factorA) + roundedPrice(prog.basePerCar, pair.factorB);
        var pairDuo = pairReg - Math.round(pairReg * 0.12);
        prEl.textContent = formatUAH(pairDuo);
      }
    });

    if (duoRegularOut) duoRegularOut.textContent = formatUAH(d.regularTotal);
    if (duoTimeOut) duoTimeOut.textContent = d.durationLabel;

    if (duoTotalOut) {
      var prevTotal = stage3State.lastDuoTotal;
      stage3State.lastDuoTotal = d.duoTotal;
      if (duoTotalOdo && duoTotalOdo.cancel) duoTotalOdo.cancel();
      if (animatePrice && motion && motion.animateOdometer) {
        duoTotalOdo = motion.animateOdometer(duoTotalOut, prevTotal, d.duoTotal, formatUAH, 200);
      } else {
        duoTotalOut.textContent = formatUAH(d.duoTotal);
      }
    }

    if (duoSavingOut) {
      var prevSav = stage3State.lastDuoSaving;
      stage3State.lastDuoSaving = d.saving;
      if (duoSavingOdo && duoSavingOdo.cancel) duoSavingOdo.cancel();
      if (animatePrice && motion && motion.animateOdometer) {
        duoSavingOdo = motion.animateOdometer(duoSavingOut, prevSav, d.saving, formatUAH, 200);
      } else {
        duoSavingOut.textContent = formatUAH(d.saving);
      }
    }
  }

  function updateDuoScrollSheen() {
    if (!duoSecEl || isReduced()) return;
    var r = duoSecEl.getBoundingClientRect();
    var vh = window.innerHeight || 800;
    if (r.bottom < 0 || r.top > vh) return;
    var prog = clamp((vh - r.top) / Math.max(1, vh + r.height), 0, 1);
    duoSecEl.style.setProperty("--duo-sheen", (18 + prog * 64).toFixed(1) + "%");
  }

  buildDuoRows();
  if (duoPairSeg) {
    duoPairSeg.addEventListener("click", function (ev) {
      var btn = ev.target && ev.target.closest ? ev.target.closest("[data-duo-pair]") : null;
      if (!btn) return;
      stage3State.duoPair = btn.getAttribute("data-duo-pair");
      if (duoConfirmNote) duoConfirmNote.textContent = "";
      renderDuo(true);
      trackEvent("duo_select", "pair_" + stage3State.duoPair);
    });
  }
  if (duoProgramList) {
    duoProgramList.addEventListener("click", function (ev) {
      var row = ev.target && ev.target.closest ? ev.target.closest("[data-duo-program]") : null;
      if (!row) return;
      stage3State.duoProgram = row.getAttribute("data-duo-program");
      if (duoConfirmNote) duoConfirmNote.textContent = "";
      renderDuo(true);
      trackEvent("duo_select", "prog_" + stage3State.duoProgram);
    });
  }

  /* Passport interactive blueprint */
  var passportPins = document.getElementById("passportPins");
  var passportZoneTabs = document.getElementById("passportZoneTabs");
  var ppCodeOut = document.getElementById("ppCodeOut");
  var ppLocationOut = document.getElementById("ppLocationOut");
  var ppTitleOut = document.getElementById("ppTitleOut");
  var ppBeforeOut = document.getElementById("ppBeforeOut");
  var ppAfterOut = document.getElementById("ppAfterOut");
  var ppMeterLabel = document.getElementById("ppMeterLabel");
  var ppMeterValue = document.getElementById("ppMeterValue");
  var ppMeterFill = document.getElementById("ppMeterFill");
  var ppPrecisionOut = document.getElementById("ppPrecisionOut");
  var ppRecipeOut = document.getElementById("ppRecipeOut");
  var ppIntervalOut = document.getElementById("ppIntervalOut");
  var ppApplyZoneBtn = document.getElementById("ppApplyZoneBtn");

  function findPassportZone(id) {
    for (var i = 0; i < PASSPORT_ZONES.length; i++) {
      if (PASSPORT_ZONES[i].id === id) return PASSPORT_ZONES[i];
    }
    return PASSPORT_ZONES[0];
  }

  function buildPassportTabs() {
    if (!passportZoneTabs) return;
    PASSPORT_ZONES.forEach(function (z) {
      var btn = makeEl("button", "bp-zone-tab");
      btn.type = "button";
      btn.setAttribute("data-zone-tab", z.id);
      btn.setAttribute("aria-pressed", String(z.id === stage3State.activeZone));
      btn.textContent = z.shortLabel;
      passportZoneTabs.appendChild(btn);
    });
  }

  function selectPassportZone(zoneId) {
    var z = findPassportZone(zoneId);
    stage3State.activeZone = z.id;
    if (passportPins) {
      var pins = passportPins.querySelectorAll("[data-zone-id]");
      for (var i = 0; i < pins.length; i++) {
        var on = pins[i].getAttribute("data-zone-id") === z.id;
        pins[i].classList.toggle("is-active", on);
        pins[i].setAttribute("aria-selected", String(on));
      }
    }
    if (passportZoneTabs) {
      var tabs = passportZoneTabs.querySelectorAll("[data-zone-tab]");
      for (var t = 0; t < tabs.length; t++) {
        tabs[t].setAttribute("aria-pressed", String(tabs[t].getAttribute("data-zone-tab") === z.id));
      }
    }
    if (ppCodeOut) ppCodeOut.textContent = z.code;
    if (ppLocationOut) ppLocationOut.textContent = z.location;
    if (ppTitleOut) ppTitleOut.textContent = z.title;
    if (ppBeforeOut) ppBeforeOut.textContent = z.before;
    if (ppAfterOut) ppAfterOut.textContent = z.after;
    if (ppMeterLabel) ppMeterLabel.textContent = z.meterLabel;
    if (ppMeterValue) ppMeterValue.textContent = z.meterPct + "%";
    if (ppMeterFill) ppMeterFill.style.transform = "scaleX(" + (z.meterPct / 100).toFixed(2) + ")";
    if (ppPrecisionOut) ppPrecisionOut.textContent = z.precision;
    if (ppRecipeOut) ppRecipeOut.textContent = z.recipe;
    if (ppIntervalOut) ppIntervalOut.textContent = z.interval;
  }

  buildPassportTabs();
  if (passportPins) {
    passportPins.addEventListener("click", function (ev) {
      var btn = ev.target && ev.target.closest ? ev.target.closest("[data-zone-id]") : null;
      if (btn) {
        var zid = btn.getAttribute("data-zone-id");
        selectPassportZone(zid);
        trackEvent("passport_zone", zid);
      }
    });
  }
  if (passportZoneTabs) {
    passportZoneTabs.addEventListener("click", function (ev) {
      var btn = ev.target && ev.target.closest ? ev.target.closest("[data-zone-tab]") : null;
      if (btn) {
        var zid = btn.getAttribute("data-zone-tab");
        selectPassportZone(zid);
        trackEvent("passport_zone", zid);
      }
    });
  }
  /* P2 #10: keep decorative blueprint pins out of mobile tab order */
  var mobilePinMq = window.matchMedia ? window.matchMedia("(max-width: 759px)") : null;
  function syncPinA11y() {
    if (!passportPins) return;
    var isMob = mobilePinMq ? mobilePinMq.matches : ((window.innerWidth || 1024) <= 759);
    var pins = passportPins.querySelectorAll(".bp-pin");
    for (var i = 0; i < pins.length; i++) {
      if (isMob) {
        pins[i].setAttribute("tabindex", "-1");
        pins[i].setAttribute("aria-hidden", "true");
      } else {
        pins[i].removeAttribute("tabindex");
        pins[i].removeAttribute("aria-hidden");
      }
    }
  }
  syncPinA11y();
  if (mobilePinMq) {
    if (mobilePinMq.addEventListener) mobilePinMq.addEventListener("change", syncPinA11y);
    else if (mobilePinMq.addListener) mobilePinMq.addListener(syncPinA11y);
  }
  if (ppApplyZoneBtn) {
    ppApplyZoneBtn.addEventListener("click", function () {
      var z = findPassportZone(stage3State.activeZone);
      if (z.configPaint) stage2State.paint = z.configPaint;
      if (z.configOpt && stage2State.opts.hasOwnProperty(z.configOpt)) {
        stage2State.opts[z.configOpt] = true;
        if (z.configOpt === "front") stage2State.opts.full = false;
      }
      clearPresetAndRender();
      var cfgEl = document.getElementById("s-config");
      if (cfgEl) {
        var hdrH = hdr ? hdr.offsetHeight : 66;
        window.scrollTo({ top: Math.max(0, cfgEl.getBoundingClientRect().top + (window.scrollY || 0) - hdrH), behavior: isReduced() ? "auto" : "smooth" });
      }
    });
  }

  /* Booking stage sync & local demo submission */
  var bookSourceTag = document.getElementById("bookSourceTag");
  var bookRegularLine = document.getElementById("bookRegularLine");
  var bookRegularOut = document.getElementById("bookRegularOut");
  var bookSavingChip = document.getElementById("bookSavingChip");
  var bookTotalOut = document.getElementById("bookTotalOut");
  var bookProgramTitle = document.getElementById("bookProgramTitle");
  var bookTimeOut = document.getElementById("bookTimeOut");
  var bookWarrantyOut = document.getElementById("bookWarrantyOut");
  var bookBreakdownList = document.getElementById("bookBreakdownList");
  var bookEditLink = document.getElementById("bookEditLink");
  var bookBoxList = document.getElementById("bookBoxList");
  var bookDaySeg = document.getElementById("bookDaySeg");
  var bookTimeSeg = document.getElementById("bookTimeSeg");
  var bookForm = document.getElementById("bookForm");
  var bookCarInput = document.getElementById("bookCarInput");
  var bookPhoneInput = document.getElementById("bookPhoneInput");
  var bookError = document.getElementById("bookError");
  var bookConfirm = document.getElementById("bookConfirm");
  var bcCodeOut = document.getElementById("bcCodeOut");
  var bcProgramOut = document.getElementById("bcProgramOut");
  var bcSlotOut = document.getElementById("bcSlotOut");
  var bcCarOut = document.getElementById("bcCarOut");
  var bcPhoneOut = document.getElementById("bcPhoneOut");
  var bcTotalOut = document.getElementById("bcTotalOut");
  var bcDownloadIcs = document.getElementById("bcDownloadIcs");
  var bcResetBtn = document.getElementById("bcResetBtn");

  function setSelectedBox(boxId) {
    stage3State.boxId = BOX_LABELS[boxId] ? boxId : "box1";
    if (!bookBoxList) return;
    var btns = bookBoxList.querySelectorAll("[data-box-id]");
    for (var i = 0; i < btns.length; i++) {
      btns[i].setAttribute("aria-checked", String(btns[i].getAttribute("data-box-id") === stage3State.boxId));
    }
  }

  function renderBookEstimate(draft) {
    if (!draft) draft = window.__remisnykDraftConfig || null;
    if (!draft) return;
    stage3State.activeDraft = draft;

    var isDuo = draft.mode === "duo";
    if (bookSourceTag) {
      bookSourceTag.textContent = isDuo ? "Сімейний дует -12%" : (draft.confirmedAt ? "З конфігуратора" : "Типовий сценарій");
    }
    if (bookRegularLine) bookRegularLine.hidden = !isDuo;
    if (isDuo) {
      if (bookRegularOut) bookRegularOut.textContent = formatUAH(draft.regularPrice);
      if (bookSavingChip) bookSavingChip.textContent = "-" + formatUAH(draft.savings);
    }
    if (bookTotalOut) bookTotalOut.textContent = formatUAH(draft.totalPrice);
    if (bookProgramTitle) {
      bookProgramTitle.textContent = isDuo
        ? (draft.pairLabel + " · " + draft.programLabel)
        : (draft.bodyLabel + " · " + draft.paintLabel);
    }
    if (bookTimeOut) bookTimeOut.textContent = draft.durationLabel || "2 дні";
    if (bookWarrantyOut) bookWarrantyOut.textContent = draft.warrantyLabel || "24 міс";

    if (bookBreakdownList) {
      while (bookBreakdownList.firstChild) bookBreakdownList.removeChild(bookBreakdownList.firstChild);
      var rows = [];
      if (isDuo && Array.isArray(draft.lines)) {
        rows = draft.lines;
      } else {
        var est = computeEstimate();
        rows = est.lines.map(function (ln) {
          return { label: ln.label, value: ln.price === 0 ? "0 грн" : formatUAH(ln.price) };
        });
      }
      rows.forEach(function (item) {
        var li = makeEl("li", "");
        li.appendChild(makeEl("span", "", item.label));
        li.appendChild(makeEl("span", "num", item.value));
        bookBreakdownList.appendChild(li);
      });
    }

    if (bookEditLink) {
      bookEditLink.setAttribute("href", isDuo ? "#s-duo" : "#s-config");
      bookEditLink.textContent = isDuo ? "Змінити пару у Сімейному дуеті" : "Змінити програму у конфігураторі";
    }
  }

  document.addEventListener("remisnyk:draft-config", function (ev) {
    renderBookEstimate(ev.detail);
  });

  if (duoFixCta) {
    duoFixCta.addEventListener("click", function () {
      var d = computeDuoEstimate();
      var draft = {
        mode: "duo",
        pairId: d.pairId,
        pairLabel: d.pairLabel,
        programId: d.programId,
        programLabel: d.programLabel,
        regularPrice: d.regularTotal,
        savings: d.saving,
        totalPrice: d.duoTotal,
        durationLabel: d.durationLabel,
        warrantyLabel: d.warrantyLabel,
        recommendedBox: "box12",
        lines: [
          { label: d.carA + " · " + d.programLabel, value: formatUAH(d.priceA) },
          { label: d.carB + " · " + d.programLabel, value: formatUAH(d.priceB) },
          { label: "Знижка Сімейного дуету", value: "-" + formatUAH(d.saving) }
        ],
        confirmedAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };
      window.__remisnykDraftConfig = draft;
      try {
        document.dispatchEvent(new CustomEvent("remisnyk:draft-config", { detail: draft }));
      } catch (e) {}
      setSelectedBox("box12");
      trackEvent("duo_fix", d.pairId + "_" + d.programId);
      if (duoConfirmNote) {
        duoConfirmNote.textContent = "Дует " + d.pairLabel + " зафіксовано зі знижкою " + formatUAH(d.saving) + ". Переходимо до запису.";
      }
      var bookEl = document.getElementById("s-book");
      if (bookEl) {
        var hdrH = hdr ? hdr.offsetHeight : 66;
        window.scrollTo({ top: Math.max(0, bookEl.getBoundingClientRect().top + (window.scrollY || 0) - hdrH), behavior: isReduced() ? "auto" : "smooth" });
      }
    });
  }

  if (bookBoxList) {
    bookBoxList.addEventListener("click", function (ev) {
      var btn = ev.target && ev.target.closest ? ev.target.closest("[data-box-id]") : null;
      if (btn) setSelectedBox(btn.getAttribute("data-box-id"));
    });
  }
  if (bookDaySeg) {
    bookDaySeg.addEventListener("click", function (ev) {
      var btn = ev.target && ev.target.closest ? ev.target.closest("[data-day-id]") : null;
      if (!btn) return;
      stage3State.dayId = btn.getAttribute("data-day-id");
      var all = bookDaySeg.querySelectorAll("[data-day-id]");
      for (var i = 0; i < all.length; i++) {
        all[i].setAttribute("aria-selected", String(all[i].getAttribute("data-day-id") === stage3State.dayId));
      }
    });
  }
  if (bookTimeSeg) {
    bookTimeSeg.addEventListener("click", function (ev) {
      var btn = ev.target && ev.target.closest ? ev.target.closest("[data-time-id]") : null;
      if (!btn) return;
      stage3State.timeId = btn.getAttribute("data-time-id");
      var all = bookTimeSeg.querySelectorAll("[data-time-id]");
      for (var i = 0; i < all.length; i++) {
        all[i].setAttribute("aria-selected", String(all[i].getAttribute("data-time-id") === stage3State.timeId));
      }
    });
  }

  function formatIcsDate(d) {
    function pad(n) { return n < 10 ? "0" + n : String(n); }
    return d.getUTCFullYear() + pad(d.getUTCMonth() + 1) + pad(d.getUTCDate()) + "T" + pad(d.getUTCHours()) + pad(d.getUTCMinutes()) + "00Z";
  }

  function downloadBookingIcs(b) {
    var base = new Date();
    var addDays = b.dayId === "tomorrow" ? 1 : (b.dayId === "friday" ? ((5 - base.getDay() + 7) % 7 || 7) : 0);
    base.setDate(base.getDate() + addDays);
    var parts = b.timeId.split(":");
    base.setHours(Number(parts[0]) || 16, Number(parts[1]) || 0, 0, 0);
    var end = new Date(base.getTime() + 60 * 60 * 1000);
    var ics = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//Remisnyk Atelier//Demo//UK",
      "BEGIN:VEVENT",
      "UID:" + b.code + "@remisnyk.demo",
      "DTSTAMP:" + formatIcsDate(new Date()),
      "DTSTART:" + formatIcsDate(base),
      "DTEND:" + formatIcsDate(end),
      "SUMMARY:Огляд в ательє Ремісник (" + b.code + ")",
      "DESCRIPTION:" + b.program + " | " + b.car + " | " + b.totalLabel + " | 0 грн передоплата",
      "LOCATION:Дніпро, вул. Механізаторів, 14 (демо)",
      "END:VEVENT",
      "END:VCALENDAR"
    ].join("\r\n");
    var blob = new Blob([ics], { type: "text/calendar;charset=utf-8" });
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url;
    a.download = "remisnyk-" + b.code.toLowerCase() + ".ics";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
  }

  if (bookForm) {
    bookForm.addEventListener("submit", function (ev) {
      ev.preventDefault();
      var car = bookCarInput ? bookCarInput.value.trim() : "";
      var phone = bookPhoneInput ? bookPhoneInput.value.trim() : "";
      var digits = phone.replace(/\D/g, "");
      if (car.length < 3) {
        if (bookError) bookError.textContent = "Вкажіть марку та модель або номер автомобіля.";
        if (bookCarInput) bookCarInput.focus();
        return;
      }
      if (digits.length < 9) {
        if (bookError) bookError.textContent = "Перевірте номер телефону (потрібно щонайменше 9 цифр).";
        if (bookPhoneInput) bookPhoneInput.focus();
        return;
      }
      if (bookError) bookError.textContent = "";

      var draft = stage3State.activeDraft || window.__remisnykDraftConfig || {};
      var code = "RM-" + String(1000 + Math.floor(Math.random() * 8999));
      var progLabel = draft.mode === "duo"
        ? (draft.pairLabel + " · " + draft.programLabel)
        : ((draft.bodyLabel || "Седан") + " · " + (draft.paintLabel || "Дзеркальний глянець 2-3 етапи"));
      var booking = {
        code: code,
        program: progLabel,
        boxLabel: BOX_LABELS[stage3State.boxId] || BOX_LABELS.box1,
        dayId: stage3State.dayId,
        dayLabel: DAY_LABELS[stage3State.dayId] || "Сьогодні",
        timeId: stage3State.timeId,
        car: car,
        phone: phone,
        totalPrice: Number(draft.totalPrice) || 20100,
        totalLabel: formatUAH(Number(draft.totalPrice) || 20100),
        createdAt: new Date().toISOString()
      };
      stage3State.lastBooking = booking;
      try { localStorage.setItem("remisnyk_demo_booking", JSON.stringify(booking)); } catch (e) {}

      if (bcCodeOut) bcCodeOut.textContent = booking.code;
      if (bcProgramOut) bcProgramOut.textContent = booking.program;
      if (bcSlotOut) bcSlotOut.textContent = booking.dayLabel + " · " + booking.timeId + " · " + booking.boxLabel;
      if (bcCarOut) bcCarOut.textContent = booking.car;
      if (bcPhoneOut) bcPhoneOut.textContent = booking.phone;
      if (bcTotalOut) bcTotalOut.textContent = booking.totalLabel;

      bookForm.hidden = true;
      if (bookConfirm) bookConfirm.hidden = false;
      trackEvent("book_submit", stage3State.boxId + "_" + stage3State.dayId);
    });
  }

  /* Hero dry slot ribbon -> prefill day/time/box and scroll smoothly to #s-book */
  var heroRibbonBtns = document.querySelectorAll("[data-hero-slot]");
  for (var rs = 0; rs < heroRibbonBtns.length; rs++) {
    heroRibbonBtns[rs].addEventListener("click", function (ev) {
      var spec = ev.currentTarget.getAttribute("data-hero-slot") || "";
      var parts = spec.split("|");
      var dayId = parts[0] || "today";
      var timeId = parts[1] || "16:00";
      var boxId = parts[2] || "box1";
      setSelectedBox(boxId);
      stage3State.dayId = dayId;
      stage3State.timeId = timeId;
      if (bookDaySeg) {
        var dBtns = bookDaySeg.querySelectorAll("[data-day-id]");
        for (var i = 0; i < dBtns.length; i++) {
          dBtns[i].setAttribute("aria-selected", String(dBtns[i].getAttribute("data-day-id") === dayId));
        }
      }
      if (bookTimeSeg) {
        var tBtns = bookTimeSeg.querySelectorAll("[data-time-id]");
        for (var j = 0; j < tBtns.length; j++) {
          tBtns[j].setAttribute("aria-selected", String(tBtns[j].getAttribute("data-time-id") === timeId));
        }
      }
      if (bookConfirm && !bookConfirm.hidden && bookForm) {
        bookConfirm.hidden = true;
        bookForm.hidden = false;
      }
      trackEvent("hero_slot_pick", boxId + "_" + dayId + "_" + timeId);
      var bookEl = document.getElementById("s-book");
      if (bookEl) {
        var hdrH = hdr ? hdr.offsetHeight : 66;
        window.scrollTo({ top: Math.max(0, bookEl.getBoundingClientRect().top + (window.scrollY || 0) - hdrH), behavior: isReduced() ? "auto" : "smooth" });
      }
    });
  }

  if (bcDownloadIcs) {
    bcDownloadIcs.addEventListener("click", function () {
      if (stage3State.lastBooking) downloadBookingIcs(stage3State.lastBooking);
    });
  }

  if (bcResetBtn) {
    bcResetBtn.addEventListener("click", function () {
      if (bookConfirm) bookConfirm.hidden = true;
      if (bookForm) bookForm.hidden = false;
      if (bookCarInput) bookCarInput.focus();
    });
  }

  /* Initial Stage 2 & Stage 3 sync & motion engine hooks */
  applyLightMode("3200");
  renderConfigurator(false);
  renderDuo(false);
  selectPassportZone("paint");
  renderBookEstimate(window.__remisnykDraftConfig);
  updateDuoScrollSheen();

  if (motion) {
    if (motion.initSpringSegments) motion.initSpringSegments(document);
    if (motion.initTiltAndSheen) {
      motion.initTiltAndSheen(".mat-plate-media", { maxDeg: 4.5, sheen: true });
      motion.initTiltAndSheen("#cfgSummaryCard", { maxDeg: 2.0, sheen: true });
      motion.initTiltAndSheen("#duoMedia", { maxDeg: 3.0, sheen: true });
      motion.initTiltAndSheen("#duoLedger, #passportCard, #bookEstimateCard", { maxDeg: 1.8, sheen: true });
    }
  }

  /* Ambient mode wakeup when scrolling through Stage 2 & Stage 3 sections */
  if ("IntersectionObserver" in window && ambientApi) {
    var modeIo = new IntersectionObserver(function (entries) {
      for (var i = 0; i < entries.length; i++) {
        if (entries[i].isIntersecting) {
          ambientApi.wake();
          break;
        }
      }
    }, { threshold: 0.25 });
    ["s-tunnel", "s-materials", "s-config", "s-duo", "s-passport", "s-book"].forEach(function (id) {
      var sec = document.getElementById(id);
      if (sec) modeIo.observe(sec);
    });
  }

  window.addEventListener("scroll", function () {
    updateAdaptiveChrome();
    updateTunnelScrollSweep();
    updateMaterialsScrollSheen();
    updateDuoScrollSheen();
  }, { passive: true });
  window.addEventListener("resize", updateAdaptiveChrome, { passive: true });
  if ("IntersectionObserver" in window && (heroTrack || heroSection)) {
    var chromeIo = new IntersectionObserver(updateAdaptiveChrome, { threshold: [0, 0.05, 0.5, 1] });
    chromeIo.observe(heroTrack || heroSection);
  }
  updateAdaptiveChrome();
  updateMaterialsScrollSheen();

  /* Expose clean read-only inspection hooks for Stage 2 & Stage 3 QA */
  window.RemisnykApp = {
    getState: function () {
      return {
        theme: state.theme,
        tone: state.tone,
        hero: heroShaderApi ? heroShaderApi.getState() : null,
        ambient: ambientApi && ambientApi.getStats ? ambientApi.getStats() : null,
        raf: motion && motion.getRafState ? motion.getRafState() : null,
        stage2: {
          tunnelBeam: stage2State.tunnelBeam,
          lightMode: stage2State.lightMode,
          barrier: stage2State.barrier,
          material: stage2State.material,
          bodyClass: stage2State.bodyClass,
          paint: stage2State.paint,
          opts: Object.assign({}, stage2State.opts),
          totalPrice: stage2State.lastTotal
        },
        stage3: {
          duoPair: stage3State.duoPair,
          duoProgram: stage3State.duoProgram,
          duoTotal: stage3State.lastDuoTotal,
          duoSaving: stage3State.lastDuoSaving,
          activeZone: stage3State.activeZone,
          boxId: stage3State.boxId,
          dayId: stage3State.dayId,
          timeId: stage3State.timeId,
          hasBooking: Boolean(stage3State.lastBooking)
        }
      };
    },
    applyTheme: applyTheme,
    applyTone: applyTone,
    setBeamPercent: function (p) { setBeamPercent(p, true); },
    applyLightMode: applyLightMode,
    selectMaterial: selectMaterial,
    applyBarrierTest: applyBarrierTest,
    selectPassportZone: selectPassportZone
  };
})();
