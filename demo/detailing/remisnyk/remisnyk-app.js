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
      var btn = makeEl("button", "tone-btn");
      btn.type = "button";
      btn.setAttribute("data-tone-id", tone.id);
      btn.setAttribute("aria-label", "Тон " + tone.label);
      btn.setAttribute("title", tone.label);
      btn.setAttribute("aria-pressed", String(tone.id === state.tone));
      var dot = makeEl("span", "tone-dot");
      dot.style.background = tone.swatch;
      btn.appendChild(dot);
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
  }

  heroShaderApi = initHeroTunnelShader();

  window.addEventListener("scroll", updateAdaptiveChrome, { passive: true });
  window.addEventListener("resize", updateAdaptiveChrome, { passive: true });
  if ("IntersectionObserver" in window && (heroTrack || heroSection)) {
    var chromeIo = new IntersectionObserver(updateAdaptiveChrome, { threshold: [0, 0.05, 0.5, 1] });
    chromeIo.observe(heroTrack || heroSection);
  }
  updateAdaptiveChrome();

  /* Expose clean read-only inspection hooks for Stage 1 QA */
  window.RemisnykApp = {
    getState: function () {
      return {
        theme: state.theme,
        tone: state.tone,
        hero: heroShaderApi ? heroShaderApi.getState() : null,
        raf: motion && motion.getRafState ? motion.getRafState() : null
      };
    },
    applyTheme: applyTheme,
    applyTone: applyTone
  };
})();
