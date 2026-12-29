/* КОНТУР · Demand-driven WebGL optical lab + organic Self-Healing + cinema atmospheric canvases.
   0 external deps, 0 blur(), auto-sleeps after 600ms idle, clean ?nowebgl=1 CSS/SVG fallback. */
(function (global) {
  "use strict";

  var VERT = "attribute vec2 aPos; varying vec2 vUv; void main(){ vUv = aPos * 0.5 + 0.5; gl_Position = vec4(aPos, 0.0, 1.0); }";

  var FRAG_LAMP = [
    "precision mediump float;",
    "varying vec2 vUv;",
    "uniform vec2 uRes;",
    "uniform float uSplit;",
    "uniform vec3 uBeamCol;",
    "uniform vec3 uPaintTint;",
    "uniform sampler2D uTexBefore;",
    "uniform sampler2D uTexAfter;",
    "void main(){",
    "  vec2 texUv = vec2(vUv.x, 1.0 - vUv.y);",
    "  vec3 cBefore = texture2D(uTexBefore, texUv).rgb;",
    "  vec3 cAfter = texture2D(uTexAfter, texUv).rgb;",
    "  float asp = uRes.x / max(1.0, uRes.y);",
    "  float sdx = (vUv.x - uSplit) * asp;",
    "  float slit = exp(-pow(sdx * 26.0, 2.0));",
    "  float halo = exp(-pow(length(vec2(sdx * 1.4, (vUv.y - 0.5) * 1.3)) * 2.1, 2.0));",
    "  float lumB = dot(cBefore, vec3(0.299, 0.587, 0.114));",
    "  float lumA = dot(cAfter, vec3(0.299, 0.587, 0.114));",
    "  vec3 befTint = mix(cBefore, cBefore * uPaintTint, 0.55);",
    "  vec3 aftTint = mix(cAfter, cAfter * uPaintTint, 0.55);",
    "  vec3 beforeOut = befTint + uBeamCol * (halo * 0.09 + smoothstep(0.08, 0.55, lumB) * halo * 0.16);",
    "  vec3 afterOut = aftTint * 1.03 + mix(vec3(1.0), uBeamCol, 0.45) * (smoothstep(0.45, 0.92, lumA) * 0.08);",
    "  float isAfter = smoothstep(uSplit - 0.0025, uSplit + 0.0025, vUv.x);",
    "  vec3 col = mix(beforeOut, afterOut, isAfter);",
    "  col += uBeamCol * slit * 0.14;",
    "  gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);",
    "}"
  ].join("\n");

  var FRAG_HYDRO = [
    "precision mediump float;",
    "varying vec2 vUv;",
    "uniform vec2 uRes;",
    "uniform float uMode;",
    "uniform vec2 uAim;",
    "uniform vec3 uPaint;",
    "float hash12(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * 0.1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }",
    "vec2 hash22(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973)); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.xx + p3.yz) * p3.zy); }",
    "float vnoise(vec2 p){ vec2 i = floor(p); vec2 f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hash12(i), hash12(i + vec2(1.0, 0.0)), f.x), mix(hash12(i + vec2(0.0, 1.0)), hash12(i + vec2(1.0, 1.0)), f.x), f.y); }",
    "float fbm(vec2 p){ float v = 0.0; float a = 0.5; for (int i = 0; i < 4; i++) { v += a * vnoise(p); p = p * 2.04 + vec2(1.7, 9.2); a *= 0.5; } return v; }",
    "vec3 lacquer(vec2 uv, float haze){",
    "  float curveY = uv.y - 0.54 + sin(uv.x * 2.5 - 0.4) * 0.065;",
    "  float stripW = mix(0.042, 0.21, haze);",
    "  float strip = exp(-pow(curveY / stripW, 2.0));",
    "  float subW = mix(0.11, 0.28, haze);",
    "  float strip2 = exp(-pow((uv.y - 0.22 - cos(uv.x * 2.1) * 0.045) / subW, 2.0));",
    "  float sharpLine = exp(-pow((uv.y - 0.565 + sin(uv.x * 2.5 - 0.4) * 0.065) / mix(0.011, 0.09, haze), 2.0));",
    "  float flake = (hash12(floor(uv * uRes * 0.5)) - 0.5) * 0.024 * (1.0 - haze * 0.7);",
    "  vec3 base = uPaint * (0.48 + 0.62 * smoothstep(0.0, 0.9, uv.y) + 0.34 * strip2) + vec3(flake);",
    "  vec3 softCol = mix(uPaint * 2.1 + vec3(0.08), vec3(0.95, 0.94, 0.90), 0.78);",
    "  vec3 c = base + softCol * strip * mix(0.46, 0.16, haze);",
    "  c += vec3(0.98, 0.98, 0.96) * sharpLine * mix(0.55, 0.05, haze);",
    "  float edgeGlow = pow(1.0 - clamp(abs(uv.y - 0.48) * 1.9, 0.0, 1.0), 3.0);",
    "  return c + uPaint * edgeGlow * 0.16;",
    "}",
    "void main(){",
    "  float asp = uRes.x / max(1.0, uRes.y);",
    "  vec2 uv = vUv;",
    "  vec2 p = (uv - 0.5) * vec2(asp, 1.0);",
    "  vec2 drift = (uAim - 0.5) * 0.12;",
    "  float dryClear = smoothstep(0.15, 0.92, uMode);",
    "  vec3 col = lacquer(uv, 0.0);",
    "  if (uMode < 0.995) {",
    "    vec2 fp = vec2(uv.x * 5.2, uv.y * 3.1) - drift * vec2(1.4, 2.2);",
    "    vec2 q = vec2(fbm(fp), fbm(fp + vec2(4.2, 2.3)));",
    "    vec2 r = vec2(fbm(fp + 2.4 * q + vec2(1.8, 7.6)), fbm(fp + 2.4 * q + vec2(8.1, 2.9)));",
    "    float field = fbm(fp + 1.9 * r);",
    "    float streaks = fbm(vec2(uv.x * 16.0 + q.x * 1.4, uv.y * 2.1 - drift.y * 1.8));",
    "    float film = field * 0.78 + streaks * 0.22;",
    "    float wetMask = smoothstep(0.36, 0.58, film);",
    "    float eps = 0.008;",
    "    float fx = fbm(fp + vec2(eps, 0.0) + 1.9 * r) - field;",
    "    float fy = fbm(fp + vec2(0.0, eps) + 1.9 * r) - field;",
    "    vec2 filmN = vec2(fx, fy) * 18.0;",
    "    vec2 wUv = clamp(uv + filmN * 0.018 * wetMask, 0.002, 0.998);",
    "    vec3 wetBg = lacquer(wUv, 0.76 * wetMask + 0.16);",
    "    vec3 murky = mix(uPaint * 1.25 + vec3(0.03), vec3(0.42, 0.48, 0.49), 0.34);",
    "    vec3 filmCol = mix(wetBg, murky, wetMask * 0.36);",
    "    float poolRim = smoothstep(0.35, 0.44, film) * (1.0 - smoothstep(0.46, 0.56, film));",
    "    vec3 wN = normalize(vec3(-filmN * 2.4, 1.0));",
    "    float wSpec = pow(max(0.0, dot(reflect(-vec3(0.0, 0.0, 1.0), wN), normalize(vec3(-0.46, 0.68, 0.56)))), 22.0);",
    "    filmCol += vec3(0.84, 0.90, 0.92) * (poolRim * max(0.0, dot(wN.xy, vec2(-0.6, 0.8))) * 0.20 + wSpec * 0.14 * wetMask);",
    "    filmCol *= (1.0 - smoothstep(0.56, 0.78, film) * 0.12);",
    "    col = mix(filmCol, col, dryClear);",
    "  }",
    "  if (uMode > 0.005) {",
    "    float bestH = 0.0; vec2 bestDn = vec2(0.0); float bestR = 0.05; float shadow = 0.0; float caustic = 0.0;",
    "    for (int ix = 0; ix < 5; ix++) {",
    "      for (int iy = 0; iy < 4; iy++) {",
    "        vec2 cell = vec2(float(ix), float(iy));",
    "        vec2 rnd = hash22(cell + vec2(3.7, 9.1));",
    "        float sizeRnd = hash12(cell + vec2(17.3, 5.4));",
    "        if (sizeRnd > 0.88) continue;",
    "        vec2 center = vec2(((float(ix) + 0.16 + rnd.x * 0.68) / 5.0 - 0.5) * asp, (float(iy) + 0.16 + rnd.y * 0.68) / 4.0 - 0.5);",
    "        center += drift * (0.28 + sizeRnd * 0.92);",
    "        float r = 0.025 + pow(sizeRnd, 1.55) * 0.068;",
    "        vec2 d = p - center; d.y *= 0.94;",
    "        float dist = length(d) / max(0.001, r);",
    "        if (dist < 1.0) {",
    "          float h = sqrt(max(0.0, 1.0 - dist * dist));",
    "          if (h > bestH) { bestH = h; bestDn = d / max(0.001, r); bestR = r; }",
    "        }",
    "        vec2 shP = (p - center - vec2(0.011, -0.015) * (r / 0.055)) / max(0.001, r); shP.y *= 0.94;",
    "        float shDist = length(shP);",
    "        float outside = 1.0 - smoothstep(0.92, 1.02, 1.0 / max(0.01, dist));",
    "        if (dist >= 0.95) {",
    "          shadow = max(shadow, smoothstep(1.26, 0.82, shDist) * 0.58 * outside);",
    "          float cSpot = length(p - center - vec2(0.012, -0.016) * (r / 0.052)) / max(0.001, r * 0.42);",
    "          caustic = max(caustic, exp(-cSpot * cSpot * 2.2) * 0.34);",
    "        }",
    "      }",
    "    }",
    "    vec3 cerCol = col * (1.0 - shadow * dryClear) + vec3(0.86, 0.95, 0.90) * caustic * dryClear;",
    "    if (bestH > 0.001) {",
    "      vec3 N = normalize(vec3(bestDn * 1.28, max(0.10, bestH * 0.86)));",
    "      vec2 refOff = N.xy * (0.048 + bestR * 0.85) * (0.45 + 0.55 * bestH);",
    "      vec3 refr = vec3(",
    "        lacquer(clamp(uv - refOff * 1.05, 0.002, 0.998), 0.0).r,",
    "        lacquer(clamp(uv - refOff * 1.00, 0.002, 0.998), 0.0).g,",
    "        lacquer(clamp(uv - refOff * 0.94, 0.002, 0.998), 0.0).b",
    "      );",
    "      refr *= mix(0.28, 1.12, smoothstep(0.0, 0.34, bestH));",
    "      float innerCaustic = smoothstep(0.10, 0.72, dot(bestDn, normalize(vec2(0.56, -0.82)))) * smoothstep(0.04, 0.36, bestH) * (1.0 - smoothstep(0.46, 0.86, bestH));",
    "      refr += mix(uPaint * 2.2, vec3(0.95, 0.98, 0.94), 0.62) * innerCaustic * 0.42;",
    "      vec3 L1 = normalize(vec3(-0.50, 0.62, 0.60));",
    "      vec3 R = reflect(-vec3(0.0, 0.0, 1.0), N);",
    "      float specCore = pow(max(0.0, dot(R, L1)), 220.0);",
    "      float specHalo = pow(max(0.0, dot(R, L1)), 42.0) * 0.22;",
    "      float specGlint = pow(max(0.0, dot(R, normalize(vec3(-0.22, 0.78, 0.58)))), 140.0) * 0.28;",
    "      float backFres = pow(1.0 - bestH, 3.8) * max(0.0, dot(N.xy, vec2(-0.45, 0.75))) * 0.36;",
    "      vec3 dropCol = refr + vec3(1.0, 0.99, 0.96) * (specCore * 1.18 + specHalo + specGlint) + vec3(0.90, 0.96, 0.96) * backFres;",
    "      cerCol = mix(cerCol, dropCol, smoothstep(0.0, 0.09, bestH) * dryClear);",
    "    }",
    "    col = cerCol;",
    "  }",
    "  float vig = 1.0 - smoothstep(0.48, 1.24, length((uv - 0.5) * vec2(1.14, 1.0)));",
    "  col *= (0.76 + 0.24 * vig);",
    "  gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);",
    "}"
  ].join("\n");

  function kelvinToRGB(k) {
    if (k <= 3200) return [1.0, 0.78, 0.52];
    if (k >= 6200) return [0.76, 0.90, 1.0];
    return [0.96, 0.95, 0.92];
  }

  function sizeCanvasToBox(cv) {
    if (!cv) return;
    var r = cv.getBoundingClientRect();
    if (r.width < 2 || r.height < 2) return;
    var dpr = Math.min(global.devicePixelRatio || 1, 1.5);
    var w = Math.round(r.width * dpr);
    var h = Math.round(r.height * dpr);
    if (cv.width !== w || cv.height !== h) {
      cv.width = w;
      cv.height = h;
    }
  }

  function drawCover(ctx, img, w, h, px, py) {
    var iw = img.naturalWidth || img.width;
    var ih = img.naturalHeight || img.height;
    if (!iw || !ih) return;
    var sc = Math.max(w / iw, h / ih);
    var dw = iw * sc;
    var dh = ih * sc;
    ctx.drawImage(img, (w - dw) * px, (h - dh) * py, dw, dh);
  }

  function createScenes(getAppState, soundFn) {
    var docEl = document.documentElement;
    var nowebgl = Boolean(getAppState().nowebgl);

    function makeGL(canvas, frag) {
      if (nowebgl || !canvas) return null;
      var gl = null;
      try { gl = canvas.getContext("webgl", { alpha: false, antialias: false, preserveDrawingBuffer: false }); } catch (e) {}
      if (!gl) return null;
      function comp(t, s) {
        var sh = gl.createShader(t);
        gl.shaderSource(sh, s);
        gl.compileShader(sh);
        return gl.getShaderParameter(sh, gl.COMPILE_STATUS) ? sh : null;
      }
      var vs = comp(gl.VERTEX_SHADER, VERT);
      var fs = comp(gl.FRAGMENT_SHADER, frag);
      if (!vs || !fs) return null;
      var prog = gl.createProgram();
      gl.attachShader(prog, vs);
      gl.attachShader(prog, fs);
      gl.linkProgram(prog);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;
      var buf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
      return { canvas: canvas, gl: gl, prog: prog, buf: buf, posLoc: gl.getAttribLocation(prog, "aPos"), visible: false };
    }

    var lampStage = document.getElementById("lampStage");
    var hydroStage = document.getElementById("hydroStage");
    var lampCtx = makeGL(document.getElementById("lampCanvas"), FRAG_LAMP);
    var hydroCtx = makeGL(document.getElementById("hydroCanvas"), FRAG_HYDRO);

    var lampTexReady = 0;
    var lampTexB = null;
    var lampTexA = null;
    function loadTex(url, unit, cb) {
      if (!lampCtx) return;
      var gl = lampCtx.gl;
      var img = new Image();
      img.onload = function () {
        try {
          var tx = gl.createTexture();
          gl.activeTexture(unit);
          gl.bindTexture(gl.TEXTURE_2D, tx);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img);
          cb(tx);
          lampTexReady++;
          engine.wake();
        } catch (e) {
          docEl.classList.add("is-nowebgl");
          var tag = document.getElementById("lampEngineTag");
          if (tag) tag.textContent = "CSS-шторка";
        }
      };
      img.onerror = function () {
        docEl.classList.add("is-nowebgl");
      };
      img.src = url;
    }

    var lampTexRequested = false;
    function ensureLampTextures() {
      if (!lampCtx || lampTexRequested) return;
      lampTexRequested = true;
      loadTex("assets/lkp-swirl-1200.webp", lampCtx.gl.TEXTURE0, function (t) { lampTexB = t; });
      loadTex("assets/lkp-mirror-1200.webp", lampCtx.gl.TEXTURE1, function (t) { lampTexA = t; });
    }
    if (!lampCtx) {
      var engTag = document.getElementById("lampEngineTag");
      if (engTag) engTag.textContent = "CSS-шторка";
    }

    var lampU = lampCtx ? {
      res: lampCtx.gl.getUniformLocation(lampCtx.prog, "uRes"),
      split: lampCtx.gl.getUniformLocation(lampCtx.prog, "uSplit"),
      beam: lampCtx.gl.getUniformLocation(lampCtx.prog, "uBeamCol"),
      tint: lampCtx.gl.getUniformLocation(lampCtx.prog, "uPaintTint"),
      tb: lampCtx.gl.getUniformLocation(lampCtx.prog, "uTexBefore"),
      ta: lampCtx.gl.getUniformLocation(lampCtx.prog, "uTexAfter")
    } : null;

    var hydroU = hydroCtx ? {
      res: hydroCtx.gl.getUniformLocation(hydroCtx.prog, "uRes"),
      mode: hydroCtx.gl.getUniformLocation(hydroCtx.prog, "uMode"),
      aim: hydroCtx.gl.getUniformLocation(hydroCtx.prog, "uAim"),
      paint: hydroCtx.gl.getUniformLocation(hydroCtx.prog, "uPaint")
    } : null;

    var st0 = getAppState();
    var anim = {
      split: st0.lampPos,
      col: kelvinToRGB(st0.lampKelvin).slice(),
      hydro: st0.hydroMode,
      hx: 0.5,
      hy: 0.5
    };

    var engine = {
      rafId: 0,
      lastWake: performance.now(),
      frames: 0,
      resize: function () {
        [lampCtx, hydroCtx].forEach(function (ctx) {
          if (!ctx) return;
          var r = ctx.canvas.getBoundingClientRect();
          if (r.width < 2 || r.height < 2) return;
          var dpr = Math.min(global.devicePixelRatio || 1, 1.5);
          var w = Math.round(r.width * dpr);
          var h = Math.round(r.height * dpr);
          if (ctx.canvas.width !== w || ctx.canvas.height !== h) {
            ctx.canvas.width = w;
            ctx.canvas.height = h;
            ctx.gl.viewport(0, 0, w, h);
          }
        });
      },
      wake: function () {
        this.lastWake = performance.now();
        if (nowebgl) return;
        this.resize();
        if (!this.rafId) this.rafId = requestAnimationFrame(glTick);
      },
      snap: function () {
        var s = getAppState();
        anim.split = s.lampPos;
        anim.col = kelvinToRGB(s.lampKelvin).slice();
        anim.hydro = s.hydroMode;
      },
      draw: function () {
        var s = getAppState();
        var settled = true;
        var ds = s.lampPos - anim.split;
        if (Math.abs(ds) > 0.0008) { anim.split += ds * 0.24; settled = false; } else anim.split = s.lampPos;
        var tb = kelvinToRGB(s.lampKelvin);
        for (var i = 0; i < 3; i++) {
          var db = tb[i] - anim.col[i];
          if (Math.abs(db) > 0.002) { anim.col[i] += db * 0.18; settled = false; } else anim.col[i] = tb[i];
        }
        var dm = s.hydroMode - anim.hydro;
        if (Math.abs(dm) > 0.002) { anim.hydro += dm * 0.16; settled = false; } else anim.hydro = s.hydroMode;
        var dx = s.hydroAimX - anim.hx;
        var dy = s.hydroAimY - anim.hy;
        if (Math.abs(dx) > 0.001 || Math.abs(dy) > 0.001) { anim.hx += dx * 0.16; anim.hy += dy * 0.16; settled = false; }
        else { anim.hx = s.hydroAimX; anim.hy = s.hydroAimY; }

        var pm = global.DetailingCore.getPaint(s.paint);
        if (s.labTab === "lamp" && lampCtx && lampCtx.visible && lampTexReady >= 2) {
          var gl1 = lampCtx.gl;
          gl1.useProgram(lampCtx.prog);
          gl1.bindBuffer(gl1.ARRAY_BUFFER, lampCtx.buf);
          gl1.enableVertexAttribArray(lampCtx.posLoc);
          gl1.vertexAttribPointer(lampCtx.posLoc, 2, gl1.FLOAT, false, 0, 0);
          gl1.activeTexture(gl1.TEXTURE0); gl1.bindTexture(gl1.TEXTURE_2D, lampTexB);
          gl1.activeTexture(gl1.TEXTURE1); gl1.bindTexture(gl1.TEXTURE_2D, lampTexA);
          gl1.uniform1i(lampU.tb, 0); gl1.uniform1i(lampU.ta, 1);
          gl1.uniform2f(lampU.res, lampCtx.canvas.width, lampCtx.canvas.height);
          gl1.uniform1f(lampU.split, anim.split);
          gl1.uniform3f(lampU.beam, anim.col[0], anim.col[1], anim.col[2]);
          gl1.uniform3f(lampU.tint, pm.tint[0], pm.tint[1], pm.tint[2]);
          gl1.drawArrays(gl1.TRIANGLE_STRIP, 0, 4);
        } else if (s.labTab === "hydro" && hydroCtx && hydroCtx.visible) {
          var gl2 = hydroCtx.gl;
          gl2.useProgram(hydroCtx.prog);
          gl2.bindBuffer(gl2.ARRAY_BUFFER, hydroCtx.buf);
          gl2.enableVertexAttribArray(hydroCtx.posLoc);
          gl2.vertexAttribPointer(hydroCtx.posLoc, 2, gl2.FLOAT, false, 0, 0);
          gl2.uniform2f(hydroU.res, hydroCtx.canvas.width, hydroCtx.canvas.height);
          gl2.uniform1f(hydroU.mode, anim.hydro);
          gl2.uniform2f(hydroU.aim, anim.hx, anim.hy);
          gl2.uniform3f(hydroU.paint, pm.gl[0], pm.gl[1], pm.gl[2]);
          gl2.drawArrays(gl2.TRIANGLE_STRIP, 0, 4);
        }
        this.frames++;
        return settled;
      }
    };

    function glTick() {
      engine.rafId = 0;
      var s = getAppState();
      var active = s.labTab === "lamp" ? lampCtx : (s.labTab === "hydro" ? hydroCtx : null);
      if (!active || !active.visible || nowebgl) return;
      var settled = engine.draw();
      if (!settled || (performance.now() - engine.lastWake) < 600) {
        engine.rafId = requestAnimationFrame(glTick);
      }
    }

    /* ============ Organic Self-Healing PPF Canvas (Lab Tab 3) ============ */
    var shCanvas = document.getElementById("selfHealCanvas");
    var shCtx = shCanvas ? shCanvas.getContext("2d") : null;
    var shImg = new Image();
    var shImgReady = false;
    var shImgRequested = false;
    shImg.onload = function () { shImgReady = true; drawSelfHeal(); };
    function ensureShImg() {
      if (shImgRequested) return;
      shImgRequested = true;
      shImg.src = "assets/lkp-mirror-1200.webp";
    }

    var shTemp = 22;
    var shHealing = false;
    var shWaveX = -0.25;
    var shRaf = 0;
    var shStart = 0;
    var shDrawing = false;
    var shCurrent = null;

    // Seed organic micro-scratches (curved tapered swirls + dust streaks, NOT straight sticks!)
    function seedSwirlScratches() {
      return [
        { pts: [[0.18, 0.34], [0.24, 0.31], [0.32, 0.32], [0.40, 0.36], [0.48, 0.43], [0.54, 0.51]], alpha: 0.88, width: 1.0, kind: "arc" },
        { pts: [[0.29, 0.61], [0.38, 0.55], [0.49, 0.50], [0.60, 0.47], [0.71, 0.48], [0.79, 0.53]], alpha: 0.84, width: 0.9, kind: "arc" },
        { pts: [[0.23, 0.48], [0.29, 0.44], [0.37, 0.45], [0.43, 0.50]], alpha: 0.72, width: 0.8, kind: "arc" },
        { pts: [[0.56, 0.34], [0.63, 0.30], [0.72, 0.31], [0.78, 0.35]], alpha: 0.70, width: 0.78, kind: "arc" },
        { pts: [[0.38, 0.67], [0.46, 0.64], [0.55, 0.62]], alpha: 0.66, width: 0.72, kind: "arc" }
      ];
    }
    var shScratches = seedSwirlScratches();

    // Subtle organic swirl cobweb cluster around center (pure procedural patina!)
    var microCobwebs = [];
    for (var mc = 0; mc < 18; mc++) {
      var ang = (mc / 18) * Math.PI * 2;
      var rad = 0.08 + (mc % 4) * 0.045;
      microCobwebs.push({ cx: 0.46 + Math.cos(ang) * 0.14, cy: 0.48 + Math.sin(ang) * 0.10, r: rad, a0: ang, span: 0.9 + (mc % 3) * 0.38 });
    }

    function drawSpline(ctx, pts, w, h, ox, oy) {
      if (pts.length < 2) return;
      ctx.beginPath();
      ctx.moveTo(pts[0][0] * w + ox, pts[0][1] * h + oy);
      for (var i = 1; i < pts.length - 1; i++) {
        var mx = (pts[i][0] + pts[i + 1][0]) * 0.5 * w + ox;
        var my = (pts[i][1] + pts[i + 1][1]) * 0.5 * h + oy;
        ctx.quadraticCurveTo(pts[i][0] * w + ox, pts[i][1] * h + oy, mx, my);
      }
      var last = pts[pts.length - 1];
      ctx.lineTo(last[0] * w + ox, last[1] * h + oy);
      ctx.stroke();
    }

    function drawSelfHeal() {
      if (!shCtx || !shCanvas) return;
      sizeCanvasToBox(shCanvas);
      var w = shCanvas.width;
      var h = shCanvas.height;
      if (w < 4 || h < 4) return;
      var p = global.DetailingCore.getPaint(getAppState().paint);

      if (shImgReady) {
        drawCover(shCtx, shImg, w, h, 0.5, 0.48);
        if (p.id !== "obsidian") {
          shCtx.save();
          shCtx.globalCompositeOperation = "soft-light";
          shCtx.fillStyle = p.hex;
          shCtx.globalAlpha = p.id === "pearl" ? 0.62 : 0.72;
          shCtx.fillRect(0, 0, w, h);
          shCtx.restore();
        }
      } else {
        var g = shCtx.createLinearGradient(0, 0, w, h);
        g.addColorStop(0, p.hex); g.addColorStop(0.55, "#0A0D10"); g.addColorStop(1, p.hex);
        shCtx.fillStyle = g;
        shCtx.fillRect(0, 0, w, h);
      }

      // Soft studio depth vignette + linear specular reflection bar
      var vig = shCtx.createLinearGradient(0, 0, 0, h);
      vig.addColorStop(0, "rgba(8,10,13,0.44)");
      vig.addColorStop(0.32, "rgba(8,10,13,0.06)");
      vig.addColorStop(0.74, "rgba(8,10,13,0.08)");
      vig.addColorStop(1, "rgba(8,10,13,0.56)");
      shCtx.fillStyle = vig;
      shCtx.fillRect(0, 0, w, h);

      var lampBar = shCtx.createLinearGradient(w * 0.25, 0, w * 0.72, h);
      lampBar.addColorStop(0, "rgba(255,255,255,0)");
      lampBar.addColorStop(0.46, "rgba(218,236,246,0.08)");
      lampBar.addColorStop(0.50, "rgba(255,255,255,0.16)");
      lampBar.addColorStop(0.54, "rgba(218,236,246,0.06)");
      lampBar.addColorStop(1, "rgba(255,255,255,0)");
      shCtx.fillStyle = lampBar;
      shCtx.fillRect(0, 0, w, h);

      // Subtle curved cobweb halo (vanishes behind thermal wave!)
      var maxCobAlpha = 0;
      shScratches.forEach(function (sc) { if (sc.alpha > maxCobAlpha) maxCobAlpha = sc.alpha; });
      if (maxCobAlpha > 0.04) {
        shCtx.save();
        shCtx.lineCap = "round";
        microCobwebs.forEach(function (c) {
          var cx = c.cx * w;
          var cy = c.cy * h;
          var fade = shHealing ? Math.max(0, 1 - Math.max(0, (shWaveX - c.cx + 0.12) / 0.26)) : maxCobAlpha;
          if (fade <= 0.02) return;
          shCtx.strokeStyle = "rgba(232,242,250," + (fade * 0.14).toFixed(3) + ")";
          shCtx.lineWidth = 0.85;
          shCtx.beginPath();
          shCtx.arc(cx, cy, c.r * h, c.a0, c.a0 + c.span);
          shCtx.stroke();
        });
        shCtx.restore();
      }

      // Physical warm amber heat front + curved convection wisps
      if (shHealing && shWaveX >= -0.22 && shWaveX <= 1.28) {
        var wx = shWaveX * w;
        var tg = shCtx.createLinearGradient(wx - w * 0.22, 0, wx + w * 0.12, 0);
        tg.addColorStop(0, "rgba(255,140,60,0)");
        tg.addColorStop(0.42, "rgba(255,168,94,0.16)");
        tg.addColorStop(0.76, "rgba(255,214,154,0.34)");
        tg.addColorStop(0.88, "rgba(255,232,192,0.18)");
        tg.addColorStop(1, "rgba(255,140,60,0)");
        shCtx.fillStyle = tg;
        shCtx.fillRect(wx - w * 0.24, 0, w * 0.38, h);

        for (var k = 0; k < 7; k++) {
          var ph = shWaveX * 2.8 + k * 0.38;
          var mx = wx - w * 0.02 - k * (w * 0.024) + Math.sin(ph * 3.1) * 18;
          var my = h * (0.84 - ((ph * 0.35) % 0.78));
          var mr = (38 + (k % 3) * 20);
          var rg = shCtx.createRadialGradient(mx, my, 2, mx, my, mr);
          rg.addColorStop(0, "rgba(255,208,148,0.14)");
          rg.addColorStop(1, "rgba(255,172,96,0)");
          shCtx.fillStyle = rg;
          shCtx.fillRect(mx - mr, my - mr, mr * 2, mr * 2);
        }
      }

      // Organic micro-scratches with multi-pass bevel & grazing reflection
      var count = 0;
      shScratches.forEach(function (sc) {
        if (sc.alpha <= 0.02 || sc.pts.length < 2) return;
        count++;
        var a = sc.alpha;
        var bw = Math.max(0.7, sc.width * (w / 720));
        shCtx.save();
        shCtx.lineCap = "round";
        shCtx.lineJoin = "round";
        shCtx.strokeStyle = "rgba(0,0,0," + (a * 0.36).toFixed(3) + ")";
        shCtx.lineWidth = bw * 2.1;
        drawSpline(shCtx, sc.pts, w, h, 1.0, 1.1);
        shCtx.strokeStyle = "rgba(206,228,244," + (a * 0.20).toFixed(3) + ")";
        shCtx.lineWidth = bw * 3.0;
        drawSpline(shCtx, sc.pts, w, h, 0, 0);
        shCtx.strokeStyle = "rgba(248,252,255," + (a * 0.44).toFixed(3) + ")";
        shCtx.lineWidth = bw * 0.85;
        drawSpline(shCtx, sc.pts, w, h, -0.7, -0.6);
        shCtx.strokeStyle = "rgba(255,255,255," + (a * 0.82).toFixed(3) + ")";
        shCtx.lineWidth = bw * 0.9;
        drawSpline(shCtx, sc.pts, w, h, 0, 0);
        shCtx.restore();
      });

      var scHud = document.getElementById("scratchCountHud");
      var tHud = document.getElementById("tempHud");
      if (scHud) scHud.textContent = "Мікрорисок: " + count;
      if (tHud) {
        tHud.textContent = Math.round(shTemp) + " °C";
        tHud.classList.toggle("is-hot", shTemp >= 45);
      }
    }

    function addScratch() {
      var x0 = 0.14 + Math.random() * 0.32;
      var y0 = 0.28 + Math.random() * 0.42;
      var dx = 0.24 + Math.random() * 0.24;
      var arc = (Math.random() - 0.5) * 0.16;
      shScratches.push({
        pts: [
          [x0, y0],
          [x0 + dx * 0.33, Math.max(0.16, Math.min(0.84, y0 + arc * 0.7))],
          [x0 + dx * 0.67, Math.max(0.16, Math.min(0.84, y0 + arc * 1.15))],
          [Math.min(0.88, x0 + dx), Math.max(0.16, Math.min(0.84, y0 + arc * 0.6))]
        ],
        alpha: 0.88,
        width: 0.82 + Math.random() * 0.26,
        kind: "arc"
      });
      var pill = document.getElementById("healStatusPill");
      if (pill) { pill.textContent = "Риску зафіксовано"; pill.className = "status-pill is-warn"; }
      if (soundFn) soundFn("click");
      drawSelfHeal();
    }

    function triggerHeal() {
      if (shHealing) return;
      if (shScratches.length === 0) shScratches = seedSwirlScratches();
      if (global.navigator && global.navigator.vibrate) try { global.navigator.vibrate(10); } catch (e) {}
      if (soundFn) soundFn("heat");
      shHealing = true;
      shWaveX = -0.22;
      shStart = performance.now();
      var pill = document.getElementById("healStatusPill");
      var res = document.getElementById("healResult");
      if (pill) { pill.textContent = "Прогрів +60 °C"; pill.className = "status-pill is-warn"; }
      if (res) res.textContent = "Теплова хвиля розправляє верхній шар плівки за 1,5 сек...";

      function step(now) {
        var t = Math.min(1, (now - shStart) / 1500);
        shWaveX = -0.20 + t * 1.44;
        shTemp = t < 0.72 ? (22 + (t / 0.72) * 39) : 60;
        shScratches.forEach(function (sc) {
          var avgX = sc.pts.reduce(function (acc, pt) { return acc + pt[0]; }, 0) / Math.max(1, sc.pts.length);
          var local = Math.max(0, Math.min(1, (shWaveX - avgX + 0.14) / 0.30));
          sc.alpha = Math.min(sc.alpha, Math.max(0, 1 - local));
        });
        drawSelfHeal();
        if (t < 1) {
          shRaf = requestAnimationFrame(step);
        } else {
          shScratches = [];
          shHealing = false;
          shTemp = 60;
          shRaf = 0;
          drawSelfHeal();
          if (pill) { pill.textContent = "Відновлено"; pill.className = "status-pill"; }
          if (res) res.textContent = "Готово: при 60 °C верхній шар плівки сам затягнув дрібні сліди без полірування.";
        }
      }
      shRaf = requestAnimationFrame(step);
    }

    if (shCanvas) {
      function shPt(e) {
        var r = shCanvas.getBoundingClientRect();
        return [
          Math.max(0.02, Math.min(0.98, (e.clientX - r.left) / Math.max(1, r.width))),
          Math.max(0.02, Math.min(0.98, (e.clientY - r.top) / Math.max(1, r.height)))
        ];
      }
      shCanvas.addEventListener("pointerdown", function (e) {
        if (shHealing) return;
        shDrawing = true;
        shCanvas.setPointerCapture(e.pointerId);
        shCurrent = { pts: [shPt(e)], alpha: 0.90, width: 0.95 };
        shScratches.push(shCurrent);
        var pill = document.getElementById("healStatusPill");
        if (pill) { pill.textContent = "Риску зафіксовано"; pill.className = "status-pill is-warn"; }
        drawSelfHeal();
      });
      shCanvas.addEventListener("pointermove", function (e) {
        if (!shDrawing || !shCurrent) return;
        shCurrent.pts.push(shPt(e));
        drawSelfHeal();
      });
      shCanvas.addEventListener("pointerup", function () { shDrawing = false; shCurrent = null; });
      shCanvas.addEventListener("pointercancel", function () { shDrawing = false; shCurrent = null; });
    }

    /* ============ Cinema Atmospheric Canvases (Viewport-gated!) ============ */
    var ndCanvas = document.getElementById("nightDriveCanvas");
    var ndCtx = ndCanvas ? ndCanvas.getContext("2d") : null;
    var ndStage = document.getElementById("nightDriveStage");
    var ndSpeed = 0;
    var ndVis = false;
    var ndRaf = 0;
    var ndLast = 0;
    var ndDrops = [];
    for (var di = 0; di < 48; di++) {
      ndDrops.push({ x: Math.random(), y: Math.random() * 0.88, r: 1.4 + Math.random() * 2.2, v: 0.65 + Math.random() * 0.9, a: 0.20 + Math.random() * 0.26 });
    }
    var ndStreams = [];
    for (var si = 0; si < 8; si++) {
      ndStreams.push({ t: Math.random(), lane: 0.16 + (si / 7) * 0.64, speed: 0.48 + Math.random() * 0.30, len: 0.16 + Math.random() * 0.10 });
    }

    function drawNight(dt) {
      if (!ndCtx || !ndCanvas.width || !ndCanvas.height) return;
      var w = ndCanvas.width;
      var h = ndCanvas.height;
      ndCtx.clearRect(0, 0, w, h);
      var sn = ndSpeed / 120;
      if (sn > 0.1) {
        ndCtx.save();
        ndCtx.lineCap = "round";
        ndStreams.forEach(function (st) {
          if (dt > 0) st.t = (st.t + dt * st.speed * (0.45 + sn * 1.15)) % 1.35;
          var head = st.t;
          var tail = head - st.len * (0.85 + sn * 1.1);
          var g = ndCtx.createLinearGradient((0.12 + head * 0.9) * w, 0, (0.12 + tail * 0.9) * w, 0);
          var op = 0.11 + sn * 0.20;
          g.addColorStop(0, "rgba(182,226,244,0)");
          g.addColorStop(0.5, "rgba(204,238,252," + op.toFixed(3) + ")");
          g.addColorStop(1, "rgba(232,248,255,0)");
          ndCtx.strokeStyle = g;
          ndCtx.lineWidth = 1.2 + sn * 1.1;
          ndCtx.beginPath();
          for (var k = 0; k <= 8; k++) {
            var u = tail + (head - tail) * (k / 8);
            var sx = (0.12 + u * 0.9) * w;
            var arch = Math.sin(Math.max(0, Math.min(1, u)) * Math.PI) * (h * 0.13 * (1 - st.lane * 0.45));
            var sy = st.lane * h - arch + (u - 0.5) * h * -0.14;
            if (k === 0) ndCtx.moveTo(sx, sy); else ndCtx.lineTo(sx, sy);
          }
          ndCtx.stroke();
        });
        ndCtx.restore();
      }
      ndDrops.forEach(function (d) {
        if (dt > 0 && ndSpeed > 0) {
          d.x += dt * (0.28 + sn * 0.72) * d.v;
          d.y -= dt * (0.10 + sn * 0.34) * d.v;
          if (d.x > 1.06 || d.y < -0.06) { d.x = Math.random() * 0.85 - 0.05; d.y = 0.42 + Math.random() * 0.56; }
        }
        var px = d.x * w;
        var py = d.y * h;
        if (ndSpeed === 0) {
          ndCtx.fillStyle = "rgba(218,238,248," + d.a.toFixed(3) + ")";
          ndCtx.beginPath(); ndCtx.arc(px, py, d.r, 0, Math.PI * 2); ndCtx.fill();
        } else {
          var len = (14 + sn * 34) * d.v;
          ndCtx.strokeStyle = "rgba(222,242,252," + Math.min(0.60, d.a * (1.05 + sn * 0.7)).toFixed(3) + ")";
          ndCtx.lineWidth = 1.1 + d.r * 0.36;
          ndCtx.lineCap = "round";
          ndCtx.beginPath(); ndCtx.moveTo(px - len * 0.86, py + len * 0.34); ndCtx.lineTo(px, py); ndCtx.stroke();
        }
      });
    }
    function ndLoop(now) {
      ndRaf = 0;
      if (!ndVis || ndSpeed === 0 || nowebgl) return;
      var dt = ndLast ? Math.min(0.05, (now - ndLast) / 1000) : 0.016;
      ndLast = now;
      drawNight(dt);
      ndRaf = requestAnimationFrame(ndLoop);
    }
    function setDriveSpeed(spd) {
      ndSpeed = Number(spd) || 0;
      if (soundFn) soundFn("click");
      sizeCanvasToBox(ndCanvas);
      drawNight(0);
      if (ndSpeed > 0 && ndVis && !nowebgl) { if (!ndRaf) { ndLast = 0; ndRaf = requestAnimationFrame(ndLoop); } }
      else if (ndRaf) { cancelAnimationFrame(ndRaf); ndRaf = 0; }
    }

    // Gentle rising warm convection (IR) & cool mist (Wash) - runs ONLY while visible & stops cleanly when scrolled away!
    function makeSteamLayer(stageId, canvasId, rgbA, rgbB, xMin, xSpan) {
      var stg = document.getElementById(stageId);
      var cv = document.getElementById(canvasId);
      var ctx = cv ? cv.getContext("2d") : null;
      var vis = false;
      var raf = 0;
      var last = 0;
      var puffs = [];
      for (var i = 0; i < 12; i++) {
        puffs.push({ x: xMin + Math.random() * xSpan, ph: Math.random(), r: 0.058 + Math.random() * 0.068, dr: (Math.random() - 0.3) * 0.07, sp: 0.08 + Math.random() * 0.07 });
      }
      function draw(dt) {
        if (!ctx || !cv.width || !cv.height) return;
        var w = cv.width, h = cv.height;
        ctx.clearRect(0, 0, w, h);
        puffs.forEach(function (p) {
          if (dt > 0) p.ph = (p.ph + dt * p.sp) % 1;
          var u = p.ph;
          var cx = (p.x + p.dr * u + Math.sin(u * Math.PI * 2 + p.x * 10) * 0.022) * w;
          var cy = (0.64 - u * 0.44) * h;
          var rad = p.r * w * (0.72 + u * 0.68);
          var a = Math.sin(u * Math.PI) * 0.11;
          var g = ctx.createRadialGradient(cx, cy, rad * 0.08, cx, cy, rad);
          g.addColorStop(0, "rgba(" + rgbA + "," + a.toFixed(3) + ")");
          g.addColorStop(0.55, "rgba(" + rgbB + "," + (a * 0.45).toFixed(3) + ")");
          g.addColorStop(1, "rgba(" + rgbB + ",0)");
          ctx.fillStyle = g;
          ctx.fillRect(cx - rad, cy - rad, rad * 2, rad * 2);
        });
      }
      function loop(now) {
        raf = 0;
        if (!vis || nowebgl) return;
        var dt = last ? Math.min(0.05, (now - last) / 1000) : 0.016;
        last = now;
        draw(dt);
        raf = requestAnimationFrame(loop);
      }
      return {
        stage: stg,
        setVisible: function (v) {
          vis = v;
          if (v && !nowebgl) { sizeCanvasToBox(cv); draw(0); if (!raf) { last = 0; raf = requestAnimationFrame(loop); } }
          else if (raf) { cancelAnimationFrame(raf); raf = 0; }
        },
        resize: function () { sizeCanvasToBox(cv); draw(0); },
        isActive: function () { return raf !== 0; },
        isVisible: function () { return vis; }
      };
    }

    var irLayer = makeSteamLayer("irSteamStage", "irSteamCanvas", "255,198,136", "235,148,80", 0.24, 0.36);
    var wsLayer = makeSteamLayer("washSteamStage", "washSteamCanvas", "236,244,248", "210,226,236", 0.58, 0.34);

    if (document.readyState === "complete") setTimeout(ensureLampTextures, 150);
    else global.addEventListener("load", function () { setTimeout(ensureLampTextures, 150); }, { once: true });

    if ("IntersectionObserver" in global) {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (ent) {
          if (ent.target === lampStage && lampCtx) {
            lampCtx.visible = ent.isIntersecting;
            if (ent.isIntersecting) { ensureLampTextures(); engine.wake(); }
          }
          if (ent.target === hydroStage && hydroCtx) { hydroCtx.visible = ent.isIntersecting; if (ent.isIntersecting) engine.wake(); }
          if (ent.target === ndStage) {
            ndVis = ent.isIntersecting;
            sizeCanvasToBox(ndCanvas);
            drawNight(0);
            if (ndVis && ndSpeed > 0 && !nowebgl && !ndRaf) { ndLast = 0; ndRaf = requestAnimationFrame(ndLoop); }
            else if (!ndVis && ndRaf) { cancelAnimationFrame(ndRaf); ndRaf = 0; }
          }
          if (ent.target === irLayer.stage) irLayer.setVisible(ent.isIntersecting);
          if (ent.target === wsLayer.stage) wsLayer.setVisible(ent.isIntersecting);
        });
      }, { threshold: 0.05 });
      if (lampStage) io.observe(lampStage);
      if (hydroStage) io.observe(hydroStage);
      if (ndStage) io.observe(ndStage);
      if (irLayer.stage) io.observe(irLayer.stage);
      if (wsLayer.stage) io.observe(wsLayer.stage);
    }

    return {
      wake: function () { engine.wake(); },
      snap: function () { engine.snap(); engine.wake(); },
      resize: function () {
        engine.resize();
        drawSelfHeal();
        sizeCanvasToBox(ndCanvas);
        drawNight(0);
        irLayer.resize();
        wsLayer.resize();
      },
      drawSelfHeal: function () { ensureShImg(); drawSelfHeal(); },
      addScratch: function () { ensureShImg(); addScratch(); },
      triggerHeal: function () { ensureShImg(); triggerHeal(); },
      setDriveSpeed: setDriveSpeed,
      ensureLampTextures: ensureLampTextures,
      getStats: function () {
        return {
          lampTexReady: lampTexReady,
          shImgReady: shImgReady,
          glFrames: engine.frames,
          driveSpeed: ndSpeed,
          scratchCount: shScratches.length,
          tempC: Math.round(shTemp),
          rafActive: {
            gl: engine.rafId !== 0,
            selfHeal: shRaf !== 0,
            nightDrive: ndRaf !== 0,
            irSteam: irLayer.isActive(),
            washSteam: wsLayer.isActive()
          },
          visible: {
            nightDrive: ndVis,
            irSteam: irLayer.isVisible(),
            washSteam: wsLayer.isVisible()
          }
        };
      }
    };
  }

  global.KonturScenes = { create: createScenes };
})(window);
