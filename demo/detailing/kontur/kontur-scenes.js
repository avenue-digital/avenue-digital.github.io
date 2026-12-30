/* КОНТУР · Awwwards SOTD WebGL/3D Engine (2.5D Sobel Hero Shader + Optical Lab + Air-Blade Hydro + IR Torch + 3D Rain + Steam)
   0 external deps, 0 blur(), strict idle-sleep on every rAF channel, clean ?nowebgl=1 CSS/SVG fallback. */
(function (global) {
  "use strict";

  var VERT = "attribute vec2 aPos; varying vec2 vUv; void main(){ vUv = aPos * 0.5 + 0.5; gl_Position = vec4(aPos, 0.0, 1.0); }";

  /* 2.5D Hero Porsche Fragment Shader: Sobel normals + volumetric LED light sweep + parallax + dust motes + 35mm grain */
  var FRAG_HERO = [
    "precision mediump float;",
    "varying vec2 vUv;",
    "uniform vec2 uRes;",
    "uniform vec2 uMouse;",
    "uniform float uScroll;",
    "uniform float uSweep;",
    "uniform float uTime;",
    "uniform float uImgAsp;",
    "uniform sampler2D uTexHero;",
    "float hash12(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * 0.1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }",
    "vec2 coverUv(vec2 uv, vec2 res, float imgAsp, float objX, float objY, float zoom){",
    "  float boxAsp = res.x / max(1.0, res.y);",
    "  vec2 sc = boxAsp > imgAsp ? vec2(1.0, imgAsp / boxAsp) : vec2(boxAsp / imgAsp, 1.0);",
    "  vec2 halfSpan = sc * (0.5 / zoom);",
    "  float cx = clamp(objX, halfSpan.x + 0.022, 1.0 - halfSpan.x - 0.022);",
    "  float cy = clamp(objY, halfSpan.y + 0.022, 1.0 - halfSpan.y - 0.022);",
    "  return (uv - 0.5) * (sc / zoom) + vec2(cx, cy);",
    "}",
    "float luma(vec3 c){ return dot(c, vec3(0.299, 0.587, 0.114)); }",
    "void main(){",
    "  float zoom = 1.08 + uScroll * 0.11;",
    "  vec2 drift = clamp((uMouse - 0.5) * 0.020, vec2(-0.015), vec2(0.015));",
    "  vec2 uv = vec2(vUv.x, 1.0 - vUv.y);",
    "  vec2 texUv = coverUv(uv, uRes, uImgAsp, 0.62, 0.53, zoom) - drift;",
    "  texUv = clamp(texUv, 0.004, 0.996);",
    "  vec3 base = texture2D(uTexHero, texUv).rgb;",
    "  // Compute real Sobel surface normals from Porsche luminance gradients",
    "  vec2 px = vec2(1.0 / 960.0, 1.0 / 540.0);",
    "  float tl = luma(texture2D(uTexHero, clamp(texUv + vec2(-px.x, -px.y), 0.002, 0.998)).rgb);",
    "  float tc = luma(texture2D(uTexHero, clamp(texUv + vec2(0.0, -px.y), 0.002, 0.998)).rgb);",
    "  float tr = luma(texture2D(uTexHero, clamp(texUv + vec2(px.x, -px.y), 0.002, 0.998)).rgb);",
    "  float ml = luma(texture2D(uTexHero, clamp(texUv + vec2(-px.x, 0.0), 0.002, 0.998)).rgb);",
    "  float mr = luma(texture2D(uTexHero, clamp(texUv + vec2(px.x, 0.0), 0.002, 0.998)).rgb);",
    "  float bl = luma(texture2D(uTexHero, clamp(texUv + vec2(-px.x, px.y), 0.002, 0.998)).rgb);",
    "  float bc = luma(texture2D(uTexHero, clamp(texUv + vec2(0.0, px.y), 0.002, 0.998)).rgb);",
    "  float br = luma(texture2D(uTexHero, clamp(texUv + vec2(px.x, px.y), 0.002, 0.998)).rgb);",
    "  float gx = -tl - 2.0 * ml - bl + tr + 2.0 * mr + br;",
    "  float gy = -tl - 2.0 * tc - tr + bl + 2.0 * bc + br;",
    "  vec3 N = normalize(vec3(-gx * 4.4, gy * 4.4, 1.0));",
    "  float bodyMask = smoothstep(0.16, 0.56, luma(base)) * smoothstep(0.06, 0.24, uv.y) * smoothstep(0.98, 0.72, uv.y);",
    "  // Subtle chromatic glint rim along bright Porsche crease contours",
    "  float edgeMag = clamp(length(vec2(gx, gy)) * 2.2, 0.0, 1.0);",
    "  vec2 cOff = N.xy * 0.0026 * edgeMag;",
    "  float rCh = texture2D(uTexHero, clamp(texUv + cOff, 0.002, 0.998)).r;",
    "  float bCh = texture2D(uTexHero, clamp(texUv - cOff, 0.002, 0.998)).b;",
    "  vec3 col = vec3(mix(base.r, rCh, 0.34), base.g, mix(base.b, bCh, 0.34));",
    "  // Sculpted volumetric overhead LED light bar sweeping via scroll + mouse + arrival sweep",
    "  float sweepPos = mix(0.28, 0.96, clamp(uSweep * 0.56 + uScroll * 0.72 + (uMouse.x - 0.5) * 0.28, 0.0, 1.0));",
    "  vec3 warmChamp = vec3(1.00, 0.87, 0.66);",
    "  vec3 coolSilver = vec3(0.91, 0.94, 0.99);",
    "  vec3 lightCol = mix(warmChamp, coolSilver, clamp(uScroll * 0.85 + uMouse.x * 0.22, 0.0, 1.0));",
    "  float diag = (vUv.x - sweepPos) * 0.86 + (vUv.y - 0.52) * 0.34;",
    "  float beamBand = exp(-pow(diag * 4.4, 2.0));",
    "  float beamCore = exp(-pow(diag * 14.5, 2.0));",
    "  // Blinn-Phong specular wrapping over real Sobel body normals",
    "  vec3 Lpos = normalize(vec3((sweepPos - vUv.x) * 1.45, 0.58 + (0.5 - uMouse.y) * 0.42, 0.68));",
    "  vec3 H = normalize(Lpos + vec3(0.0, 0.0, 1.0));",
    "  float specBroad = pow(max(0.0, dot(N, H)), 14.0);",
    "  float specSharp = pow(max(0.0, dot(N, H)), 64.0);",
    "  col += lightCol * (specBroad * 0.24 * (0.35 + 0.65 * bodyMask) + specSharp * 0.42 * bodyMask);",
    "  col += lightCol * beamBand * (0.055 + 0.16 * luma(base)) + mix(lightCol, vec3(1.0), 0.5) * beamCore * edgeMag * 0.32;",
    "  // Ambient champagne key-light hugging pointer softly",
    "  vec2 aspUv = (vUv - vec2(uMouse.x, 1.0 - uMouse.y)) * vec2(uRes.x / max(1.0, uRes.y), 1.0);",
    "  float ptrGlow = exp(-dot(aspUv, aspUv) * 3.8);",
    "  col += warmChamp * ptrGlow * (0.045 + 0.11 * edgeMag);",
    "  // Volumetric studio dust motes inside the upper LED light cone",
    "  float beamCone = smoothstep(0.42, 0.96, vUv.y) * (0.35 + 0.65 * exp(-pow((vUv.x - 0.58) * 1.65, 2.0)));",
    "  if (beamCone > 0.02) {",
    "    float moteAcc = 0.0;",
    "    for (int i = 0; i < 8; i++) {",
    "      float fi = float(i);",
    "      vec2 seed = vec2(hash12(vec2(fi * 3.7, 1.9)), hash12(vec2(fi * 5.3, 8.1)));",
    "      vec2 mp = vec2(0.24 + seed.x * 0.66 + sin(uTime * 0.35 + fi * 1.9) * 0.025, 0.44 + fract(seed.y + uTime * (0.012 + seed.x * 0.014)) * 0.52);",
    "      vec2 md = (vUv - mp) * vec2(uRes.x / max(1.0, uRes.y), 1.0);",
    "      float r = 0.004 + seed.x * 0.006;",
    "      moteAcc += exp(-dot(md, md) / (r * r)) * (0.35 + 0.65 * sin(uTime * 1.2 + fi * 2.3) * 0.5 + 0.5);",
    "    }",
    "    col += warmChamp * moteAcc * beamCone * 0.24;",
    "  }",
    "  // Slightly deepen blacks to pure Obsidian #050506 editorial grade + 35mm grain",
    "  col = pow(max(col, vec3(0.0)), vec3(1.05));",
    "  col = mix(col, col * vec3(1.02, 1.00, 0.96), 0.28);",
    "  float grain = (hash12(floor(gl_FragCoord.xy) + fract(uTime) * 47.0) - 0.5) * 0.018;",
    "  col += grain;",
    "  gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);",
    "}"
  ].join("\n");

  /* Upgraded Optical Lab Lamp Shader: liquid obsidian depth + micro swirl sparkle */
  var FRAG_LAMP = [
    "precision mediump float;",
    "varying vec2 vUv;",
    "uniform vec2 uRes;",
    "uniform float uSplit;",
    "uniform vec3 uBeamCol;",
    "uniform vec3 uPaintTint;",
    "uniform sampler2D uTexBefore;",
    "uniform sampler2D uTexAfter;",
    "float hash12(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * 0.1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }",
    "void main(){",
    "  vec2 texUv = vec2(vUv.x, 1.0 - vUv.y);",
    "  vec3 cBefore = texture2D(uTexBefore, texUv).rgb;",
    "  vec3 cAfter = texture2D(uTexAfter, texUv).rgb;",
    "  float asp = uRes.x / max(1.0, uRes.y);",
    "  float sdx = (vUv.x - uSplit) * asp;",
    "  float core = exp(-pow(sdx * 52.0, 2.0));",
    "  float slit = exp(-pow(sdx * 16.0, 2.0));",
    "  float wideCone = exp(-pow(sdx * 3.4, 2.0)) * (0.68 + 0.32 * exp(-pow((vUv.y - 0.5) * 1.4, 2.0)));",
    "  float halo = exp(-pow(length(vec2(sdx * 1.1, (vUv.y - 0.5) * 1.1)) * 1.7, 2.0));",
    "  float lumB = dot(cBefore, vec3(0.299, 0.587, 0.114));",
    "  float lumA = dot(cAfter, vec3(0.299, 0.587, 0.114));",
    "  vec3 befTint = mix(cBefore, cBefore * uPaintTint, 0.52);",
    "  vec3 aftTint = mix(cAfter, cAfter * uPaintTint, 0.52);",
    "  // Micro swirl sparkle on damaged side under inspection lamp",
    "  float swirlGlint = smoothstep(0.24, 0.68, lumB) * pow(hash12(floor(vUv * uRes * 0.45)), 8.0) * halo;",
    "  vec3 beforeOut = befTint + uBeamCol * (halo * 0.16 + wideCone * 0.15 + smoothstep(0.06, 0.52, lumB) * halo * 0.28 + swirlGlint * 0.85);",
    "  // Liquid obsidian mirror depth on corrected side",
    "  vec3 afterOut = pow(max(aftTint, vec3(0.0)), vec3(1.08)) * 1.06 + mix(vec3(1.0), uBeamCol, 0.42) * (wideCone * 0.14 + pow(smoothstep(0.32, 0.88, lumA), 1.4) * 0.20);",
    "  float isAfter = smoothstep(uSplit - 0.002, uSplit + 0.002, vUv.x);",
    "  vec3 col = mix(beforeOut, afterOut, isAfter);",
    "  col += uBeamCol * slit * 0.34 + mix(uBeamCol, vec3(1.0), 0.72) * core * 0.32;",
    "  gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);",
    "}"
  ].join("\n");

  /* Upgraded 3D Hydrophobic Refraction + Fresnel + Air-Blade Wake Streaks */
  var FRAG_HYDRO = [
    "precision mediump float;",
    "varying vec2 vUv;",
    "uniform vec2 uRes;",
    "uniform float uMode;",
    "uniform vec2 uAim;",
    "uniform vec2 uVel;",
    "uniform float uBlast;",
    "uniform float uTime;",
    "uniform vec3 uPaint;",
    "float hash12(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * 0.1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }",
    "vec2 hash22(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973)); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.xx + p3.yz) * p3.zy); }",
    "float vnoise(vec2 p){ vec2 i = floor(p); vec2 f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hash12(i), hash12(i + vec2(1.0, 0.0)), f.x), mix(hash12(i + vec2(0.0, 1.0)), hash12(i + vec2(1.0, 1.0)), f.x), f.y); }",
    "float fbm(vec2 p){ float v = 0.0; float a = 0.5; for (int i = 0; i < 4; i++) { v += a * vnoise(p); p = p * 2.04 + vec2(1.7, 9.2); a *= 0.5; } return v; }",
    "vec3 lacquer(vec2 uv, float haze){",
    "  float curveY = uv.y - 0.54 + sin(uv.x * 2.5 - 0.4) * 0.068;",
    "  float stripW = mix(0.036, 0.22, haze);",
    "  float strip = exp(-pow(curveY / stripW, 2.0));",
    "  float subW = mix(0.095, 0.28, haze);",
    "  float strip2 = exp(-pow((uv.y - 0.22 - cos(uv.x * 2.1) * 0.048) / subW, 2.0));",
    "  float sharpLine = exp(-pow((uv.y - 0.565 + sin(uv.x * 2.5 - 0.4) * 0.068) / mix(0.009, 0.09, haze), 2.0));",
    "  float flake = (hash12(floor(uv * uRes * 0.5)) - 0.5) * 0.016 * (1.0 - haze * 0.7);",
    "  vec3 base = uPaint * (0.44 + 0.68 * smoothstep(0.0, 0.92, uv.y) + 0.34 * strip2) + vec3(flake);",
    "  vec3 softCol = mix(uPaint * 2.1 + vec3(0.08), vec3(0.97, 0.91, 0.78), 0.78);",
    "  vec3 c = base + softCol * strip * mix(0.56, 0.16, haze);",
    "  c += vec3(1.0, 0.96, 0.88) * sharpLine * mix(0.68, 0.05, haze);",
    "  float edgeGlow = pow(1.0 - clamp(abs(uv.y - 0.48) * 1.9, 0.0, 1.0), 3.0);",
    "  return c + uPaint * edgeGlow * 0.16;",
    "}",
    "void main(){",
    "  float asp = uRes.x / max(1.0, uRes.y);",
    "  vec2 uv = vUv;",
    "  vec2 p = (uv - 0.5) * vec2(asp, 1.0);",
    "  vec2 aimP = (uAim - 0.5) * vec2(asp, 1.0);",
    "  vec2 drift = (uAim - 0.5) * 0.14;",
    "  float dryClear = smoothstep(0.15, 0.92, uMode);",
    "  vec3 col = lacquer(uv, 0.0);",
    "  if (uMode < 0.995) {",
    "    vec2 fp = vec2(uv.x * 5.4, uv.y * 3.2) - drift * vec2(1.6, 2.4);",
    "    vec2 q = vec2(fbm(fp), fbm(fp + vec2(4.2, 2.3)));",
    "    vec2 r = vec2(fbm(fp + 2.4 * q + vec2(1.8, 7.6)), fbm(fp + 2.4 * q + vec2(8.1, 2.9)));",
    "    float field = fbm(fp + 1.9 * r);",
    "    float streaks = fbm(vec2(uv.x * 16.0 + q.x * 1.5, uv.y * 2.1 - drift.y * 2.0));",
    "    float film = field * 0.78 + streaks * 0.22;",
    "    float wetMask = smoothstep(0.34, 0.58, film);",
    "    float eps = 0.008;",
    "    float fx = fbm(fp + vec2(eps, 0.0) + 1.9 * r) - field;",
    "    float fy = fbm(fp + vec2(0.0, eps) + 1.9 * r) - field;",
    "    vec2 filmN = vec2(fx, fy) * 19.0;",
    "    vec2 wUv = clamp(uv + filmN * 0.020 * wetMask, 0.002, 0.998);",
    "    vec3 wetBg = lacquer(wUv, 0.78 * wetMask + 0.16);",
    "    vec3 murky = mix(uPaint * 1.2 + vec3(0.03), vec3(0.44, 0.42, 0.39), 0.36);",
    "    vec3 filmCol = mix(wetBg, murky, wetMask * 0.38);",
    "    float poolRim = smoothstep(0.33, 0.44, film) * (1.0 - smoothstep(0.46, 0.56, film));",
    "    vec3 wN = normalize(vec3(-filmN * 2.4, 1.0));",
    "    float wSpec = pow(max(0.0, dot(reflect(-vec3(0.0, 0.0, 1.0), wN), normalize(vec3(-0.46, 0.68, 0.56)))), 22.0);",
    "    filmCol += vec3(0.95, 0.90, 0.80) * (poolRim * max(0.0, dot(wN.xy, vec2(-0.6, 0.8))) * 0.22 + wSpec * 0.16 * wetMask);",
    "    filmCol *= (1.0 - smoothstep(0.56, 0.78, film) * 0.14);",
    "    col = mix(filmCol, col, dryClear);",
    "  }",
    "  if (uMode > 0.005) {",
    "    float bestH = 0.0; vec2 bestDn = vec2(0.0); float bestR = 0.05; float shadow = 0.0; float caustic = 0.0; float wakeTrail = 0.0;",
    "    vec2 vDir = length(uVel) > 0.001 ? normalize(uVel) : vec2(1.0, 0.0);",
    "    for (int ix = 0; ix < 6; ix++) {",
    "      for (int iy = 0; iy < 5; iy++) {",
    "        vec2 cell = vec2(float(ix), float(iy));",
    "        vec2 rnd = hash22(cell + vec2(3.7, 9.1));",
    "        float sizeRnd = hash12(cell + vec2(17.3, 5.4));",
    "        if (sizeRnd > 0.90) continue;",
    "        vec2 center = vec2(((float(ix) + 0.14 + rnd.x * 0.72) / 6.0 - 0.5) * asp, (float(iy) + 0.14 + rnd.y * 0.72) / 5.0 - 0.5);",
    "        center.y -= fract(uTime * (0.048 + sizeRnd * 0.085) + rnd.y) * 0.07;",
    "        center.x += sin(uTime * 1.6 + rnd.x * 6.2831) * 0.006 * sizeRnd;",
    "        vec2 toAim = center - aimP;",
    "        float aDist = length(toAim);",
    "        float blastW = exp(-aDist * aDist * 5.8) * uBlast;",
    "        float push = blastW * (0.16 + sizeRnd * 0.14);",
    "        vec2 pushDir = normalize(toAim + vec2(0.0001));",
    "        center += pushDir * push;",
    "        float r = 0.018 + pow(sizeRnd, 1.5) * 0.064;",
    "        vec2 d = p - center; d.y *= 0.92;",
    "        float dist = length(d) / max(0.001, r);",
    "        if (dist < 1.0) {",
    "          float h = sqrt(max(0.0, 1.0 - dist * dist));",
    "          if (h > bestH) { bestH = h; bestDn = d / max(0.001, r); bestR = r; }",
    "        }",
    "        // Micro air-blade slip trail behind pushed beads",
    "        if (blastW > 0.08) {",
    "          float along = dot(p - center, -pushDir);",
    "          float perp = abs(dot(p - center, vec2(-pushDir.y, pushDir.x)));",
    "          if (along > 0.0 && along < r * 3.8) {",
    "            wakeTrail = max(wakeTrail, exp(-perp * perp / (r * r * 0.22)) * (1.0 - along / (r * 3.8)) * blastW * 0.34);",
    "          }",
    "        }",
    "        vec2 shP = (p - center - vec2(0.011, -0.015) * (r / 0.055)) / max(0.001, r); shP.y *= 0.92;",
    "        float shDist = length(shP);",
    "        float outside = 1.0 - smoothstep(0.92, 1.02, 1.0 / max(0.01, dist));",
    "        if (dist >= 0.95) {",
    "          shadow = max(shadow, smoothstep(1.26, 0.82, shDist) * 0.65 * outside);",
    "          float cSpot = length(p - center - vec2(0.012, -0.016) * (r / 0.052)) / max(0.001, r * 0.40);",
    "          caustic = max(caustic, exp(-cSpot * cSpot * 2.2) * 0.44);",
    "        }",
    "      }",
    "    }",
    "    for (int mx = 0; mx < 5; mx++) {",
    "      for (int my = 0; my < 4; my++) {",
    "        vec2 mc = vec2(float(mx), float(my)) + vec2(11.3, 4.7);",
    "        vec2 mr = hash22(mc);",
    "        vec2 mpos = vec2(((float(mx) + 0.1 + mr.x * 0.8) / 5.0 - 0.5) * asp, (float(my) + 0.1 + mr.y * 0.8) / 4.0 - 0.5);",
    "        vec2 mt = mpos - aimP;",
    "        mpos += normalize(mt + vec2(0.0001)) * exp(-dot(mt, mt) * 7.5) * uBlast * 0.21;",
    "        float rad = 0.009 + mr.x * 0.014;",
    "        vec2 md = p - mpos; float mdist = length(md) / rad;",
    "        if (mdist < 1.0) {",
    "          float mh = sqrt(max(0.0, 1.0 - mdist * mdist)) * 0.92;",
    "          if (mh > bestH) { bestH = mh; bestDn = md / rad; bestR = rad; }",
    "        }",
    "      }",
    "    }",
    "    float jetPuff = exp(-dot(p - aimP, p - aimP) * 12.0) * uBlast * 0.16;",
    "    float airRibbon = exp(-pow(dot(p - aimP, vec2(-vDir.y, vDir.x)) * 22.0, 2.0)) * exp(-dot(p - aimP, p - aimP) * 5.0) * uBlast * length(uVel) * 0.55;",
    "    vec3 cerCol = col * (1.0 - shadow * dryClear) + vec3(0.96, 0.90, 0.78) * (caustic * dryClear + wakeTrail * dryClear) + vec3(0.98, 0.92, 0.82) * (jetPuff + airRibbon);",
    "    if (bestH > 0.001) {",
    "      vec3 N = normalize(vec3(bestDn * 1.32, max(0.09, bestH * 0.84)));",
    "      vec2 refOff = N.xy * (0.052 + bestR * 0.92) * (0.45 + 0.55 * bestH);",
    "      vec3 refr = vec3(",
    "        lacquer(clamp(uv - refOff * 1.06, 0.002, 0.998), 0.0).r,",
    "        lacquer(clamp(uv - refOff * 1.00, 0.002, 0.998), 0.0).g,",
    "        lacquer(clamp(uv - refOff * 0.94, 0.002, 0.998), 0.0).b",
    "      );",
    "      refr *= mix(0.22, 1.18, smoothstep(0.0, 0.34, bestH));",
    "      float innerCaustic = smoothstep(0.08, 0.72, dot(bestDn, normalize(vec2(0.56, -0.82)))) * smoothstep(0.04, 0.36, bestH) * (1.0 - smoothstep(0.46, 0.86, bestH));",
    "      refr += mix(uPaint * 2.2, vec3(0.98, 0.93, 0.82), 0.68) * innerCaustic * 0.52;",
    "      vec3 L1 = normalize(vec3(-0.50, 0.62, 0.60));",
    "      vec3 R = reflect(-vec3(0.0, 0.0, 1.0), N);",
    "      float specCore = pow(max(0.0, dot(R, L1)), 220.0);",
    "      float specHalo = pow(max(0.0, dot(R, L1)), 36.0) * 0.28;",
    "      float specGlint = pow(max(0.0, dot(R, normalize(vec3(-0.20, 0.78, 0.58)))), 140.0) * 0.38;",
    "      float backFres = pow(1.0 - bestH, 3.4) * max(0.0, dot(N.xy, vec2(-0.45, 0.75))) * 0.48;",
    "      vec3 dropCol = refr + vec3(1.0, 0.97, 0.91) * (specCore * 1.32 + specHalo + specGlint) + vec3(0.98, 0.91, 0.78) * backFres;",
    "      cerCol = mix(cerCol, dropCol, smoothstep(0.0, 0.09, bestH) * dryClear);",
    "    }",
    "    col = cerCol;",
    "  }",
    "  float vig = 1.0 - smoothstep(0.48, 1.24, length((uv - 0.5) * vec2(1.14, 1.0)));",
    "  col *= (0.72 + 0.28 * vig);",
    "  gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);",
    "}"
  ].join("\n");

  function kelvinToRGB(k) {
    if (k <= 3200) return [1.0, 0.76, 0.46];
    if (k >= 6200) return [0.82, 0.90, 0.99];
    return [0.98, 0.95, 0.89];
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

  function createScenes(getAppState, soundFn, onLampFrame) {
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

    /* ================= 1. 2.5D HERO WEBGL SHADER (Sobel Normals + Volumetric LED) ================= */
    var heroCanvas = document.getElementById("heroGlCanvas");
    var heroSection = document.getElementById("s-hero");
    var heroGl = null;
    var heroU = null;
    var heroTex = null;
    var heroTexReady = false;
    var heroImgAsp = 16 / 9;
    var heroRaf = 0;
    var heroLastTick = 0;
    var heroLastWake = performance.now();
    var heroStartTs = 0;
    var heroFrames = 0;
    var heroVis = true;
    var heroAnim = { mx: 0.62, my: 0.42, tmx: 0.62, tmy: 0.42, scroll: 0, tscroll: 0, sweep: 0, tsweep: 0.48, time: 0 };

    function resizeHeroGl() {
      if (!heroGl) return;
      var r = heroGl.canvas.getBoundingClientRect();
      if (r.width < 2 || r.height < 2) return;
      var dpr = Math.min(global.devicePixelRatio || 1, 1.35);
      var w = Math.round(r.width * dpr);
      var h = Math.round(r.height * dpr);
      if (heroGl.canvas.width !== w || heroGl.canvas.height !== h) {
        heroGl.canvas.width = w;
        heroGl.canvas.height = h;
        heroGl.gl.viewport(0, 0, w, h);
      }
    }

    function drawHeroGl(dt) {
      if (!heroGl || !heroTexReady) return true;
      var settled = true;
      var dmx = heroAnim.tmx - heroAnim.mx;
      var dmy = heroAnim.tmy - heroAnim.my;
      if (Math.abs(dmx) > 0.001 || Math.abs(dmy) > 0.001) {
        heroAnim.mx += dmx * 0.11;
        heroAnim.my += dmy * 0.11;
        settled = false;
      } else {
        heroAnim.mx = heroAnim.tmx;
        heroAnim.my = heroAnim.tmy;
      }
      var ds = heroAnim.tscroll - heroAnim.scroll;
      if (Math.abs(ds) > 0.001) {
        heroAnim.scroll += ds * 0.14;
        settled = false;
      } else {
        heroAnim.scroll = heroAnim.tscroll;
      }
      var arrivalActive = heroStartTs > 0 && (performance.now() - heroStartTs) < 920;
      if (arrivalActive) {
        var at = Math.max(0, Math.min(1, (performance.now() - heroStartTs) / 900));
        var aEase = 1 - Math.pow(1 - at, 3);
        heroAnim.sweep = aEase * heroAnim.tsweep;
        settled = false;
      } else if (heroAnim.sweep !== heroAnim.tsweep) {
        heroAnim.sweep = heroAnim.tsweep;
      }
      heroAnim.time += dt;

      var gl = heroGl.gl;
      gl.useProgram(heroGl.prog);
      gl.bindBuffer(gl.ARRAY_BUFFER, heroGl.buf);
      gl.enableVertexAttribArray(heroGl.posLoc);
      gl.vertexAttribPointer(heroGl.posLoc, 2, gl.FLOAT, false, 0, 0);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, heroTex);
      gl.uniform1i(heroU.tex, 0);
      gl.uniform2f(heroU.res, heroGl.canvas.width, heroGl.canvas.height);
      gl.uniform2f(heroU.mouse, heroAnim.mx, heroAnim.my);
      gl.uniform1f(heroU.scroll, heroAnim.scroll);
      gl.uniform1f(heroU.sweep, heroAnim.sweep);
      gl.uniform1f(heroU.time, heroAnim.time);
      gl.uniform1f(heroU.asp, heroImgAsp);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      heroFrames++;
      return settled;
    }

    function heroGlTick(now) {
      heroRaf = 0;
      if (!heroVis || !heroGl || !heroTexReady || nowebgl) return;
      var dt = heroLastTick ? Math.min(0.05, (now - heroLastTick) / 1000) : 0.016;
      heroLastTick = now;
      var settled = drawHeroGl(dt);
      var arrivalActive = heroStartTs > 0 && (performance.now() - heroStartTs) < 920;
      if (!settled || arrivalActive || (performance.now() - heroLastWake) < 420) {
        heroRaf = requestAnimationFrame(heroGlTick);
      }
    }

    function wakeHeroGl() {
      heroLastWake = performance.now();
      if (!heroVis || !heroGl || !heroTexReady || nowebgl) return;
      resizeHeroGl();
      if (!heroRaf) {
        heroLastTick = 0;
        heroRaf = requestAnimationFrame(heroGlTick);
      }
    }

    function initHeroGl() {
      if (nowebgl || !heroCanvas) return;
      heroGl = makeGL(heroCanvas, FRAG_HERO);
      if (!heroGl) return;
      heroU = {
        res: heroGl.gl.getUniformLocation(heroGl.prog, "uRes"),
        mouse: heroGl.gl.getUniformLocation(heroGl.prog, "uMouse"),
        scroll: heroGl.gl.getUniformLocation(heroGl.prog, "uScroll"),
        sweep: heroGl.gl.getUniformLocation(heroGl.prog, "uSweep"),
        time: heroGl.gl.getUniformLocation(heroGl.prog, "uTime"),
        asp: heroGl.gl.getUniformLocation(heroGl.prog, "uImgAsp"),
        tex: heroGl.gl.getUniformLocation(heroGl.prog, "uTexHero")
      };
      var img = new Image();
      img.onload = function () {
        if (!heroGl) return;
        heroImgAsp = (img.naturalWidth || 1440) / Math.max(1, img.naturalHeight || 810);
        var gl = heroGl.gl;
        var tx = gl.createTexture();
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, tx);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img);
        heroTex = tx;
        heroTexReady = true;
        heroStartTs = performance.now();
        heroCanvas.classList.add("is-ready");
        if (heroSection) heroSection.classList.add("has-hero-gl");
        resizeHeroGl();
        drawHeroGl(0);
        wakeHeroGl();
      };
      img.src = global.innerWidth < 760 ? "assets/hero-800.webp" : "assets/hero-1440.webp";
    }
    initHeroGl();

    /* ================= 2. OPTICAL LAB (Lamp + Hydro) ================= */
    var lampStage = document.getElementById("lampStage");
    var hydroStage = document.getElementById("hydroStage");
    var lampCtx = null;
    var hydroCtx = null;
    var lampU = null;
    var hydroU = null;
    var lampInitTried = false;
    var hydroInitTried = false;
    var lampTexReady = 0;
    var lampTexB = null;
    var lampTexA = null;
    var lampTexRequested = false;

    function initLampGL() {
      if (lampInitTried || nowebgl) return lampCtx;
      lampInitTried = true;
      lampCtx = makeGL(document.getElementById("lampCanvas"), FRAG_LAMP);
      if (!lampCtx) {
        var engTag = document.getElementById("lampEngineTag");
        if (engTag) engTag.textContent = "CSS-шторка";
        docEl.classList.add("is-nowebgl");
        return null;
      }
      lampCtx.visible = true;
      lampU = {
        res: lampCtx.gl.getUniformLocation(lampCtx.prog, "uRes"),
        split: lampCtx.gl.getUniformLocation(lampCtx.prog, "uSplit"),
        beam: lampCtx.gl.getUniformLocation(lampCtx.prog, "uBeamCol"),
        tint: lampCtx.gl.getUniformLocation(lampCtx.prog, "uPaintTint"),
        tb: lampCtx.gl.getUniformLocation(lampCtx.prog, "uTexBefore"),
        ta: lampCtx.gl.getUniformLocation(lampCtx.prog, "uTexAfter")
      };
      return lampCtx;
    }

    function initHydroGL() {
      if (hydroInitTried || nowebgl) return hydroCtx;
      hydroInitTried = true;
      hydroCtx = makeGL(document.getElementById("hydroCanvas"), FRAG_HYDRO);
      if (!hydroCtx) return null;
      hydroCtx.visible = true;
      hydroU = {
        res: hydroCtx.gl.getUniformLocation(hydroCtx.prog, "uRes"),
        mode: hydroCtx.gl.getUniformLocation(hydroCtx.prog, "uMode"),
        aim: hydroCtx.gl.getUniformLocation(hydroCtx.prog, "uAim"),
        vel: hydroCtx.gl.getUniformLocation(hydroCtx.prog, "uVel"),
        blast: hydroCtx.gl.getUniformLocation(hydroCtx.prog, "uBlast"),
        time: hydroCtx.gl.getUniformLocation(hydroCtx.prog, "uTime"),
        paint: hydroCtx.gl.getUniformLocation(hydroCtx.prog, "uPaint")
      };
      return hydroCtx;
    }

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
      img.onerror = function () { docEl.classList.add("is-nowebgl"); };
      img.src = url;
    }

    function ensureLampTextures() {
      if (nowebgl) return;
      var ctx = initLampGL();
      if (!ctx || lampTexRequested) return;
      lampTexRequested = true;
      loadTex("assets/lkp-swirl-1200.webp", ctx.gl.TEXTURE0, function (t) { lampTexB = t; });
      loadTex("assets/lkp-mirror-1200.webp", ctx.gl.TEXTURE1, function (t) { lampTexA = t; });
    }

    var st0 = getAppState();
    var anim = {
      split: st0.lampPos,
      col: kelvinToRGB(st0.lampKelvin).slice(),
      hydro: st0.hydroMode,
      hx: 0.5,
      hy: 0.5,
      vx: 0,
      vy: 0,
      blast: 0,
      time: 0
    };
    var hydroTargetBlast = 0;

    var engine = {
      rafId: 0,
      lastWake: performance.now(),
      lastTick: 0,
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
      wake: function (withBlast) {
        this.lastWake = performance.now();
        if (withBlast) hydroTargetBlast = 1.0;
        if (nowebgl) return;
        var st = getAppState();
        if (st.labTab === "hydro") initHydroGL();
        this.resize();
        if (!this.rafId) {
          this.lastTick = 0;
          this.rafId = requestAnimationFrame(glTick);
        }
      },
      snap: function () {
        var s = getAppState();
        anim.split = s.lampPos;
        anim.col = kelvinToRGB(s.lampKelvin).slice();
        anim.hydro = s.hydroMode;
        if (onLampFrame) onLampFrame(anim.split);
      },
      draw: function (dt) {
        var s = getAppState();
        var settled = true;
        var ds = s.lampPos - anim.split;
        if (Math.abs(ds) > 0.0008) {
          anim.split += ds * 0.12;
          settled = false;
          if (onLampFrame) onLampFrame(anim.split);
        } else if (anim.split !== s.lampPos) {
          anim.split = s.lampPos;
          if (onLampFrame) onLampFrame(anim.split);
        }
        var tb = kelvinToRGB(s.lampKelvin);
        for (var i = 0; i < 3; i++) {
          var db = tb[i] - anim.col[i];
          if (Math.abs(db) > 0.002) { anim.col[i] += db * 0.16; settled = false; } else anim.col[i] = tb[i];
        }
        var dm = s.hydroMode - anim.hydro;
        if (Math.abs(dm) > 0.002) { anim.hydro += dm * 0.14; settled = false; } else anim.hydro = s.hydroMode;
        var prevHx = anim.hx;
        var prevHy = anim.hy;
        var dx = s.hydroAimX - anim.hx;
        var dy = s.hydroAimY - anim.hy;
        if (Math.abs(dx) > 0.001 || Math.abs(dy) > 0.001) {
          anim.hx += dx * 0.18;
          anim.hy += dy * 0.18;
          settled = false;
        } else {
          anim.hx = s.hydroAimX;
          anim.hy = s.hydroAimY;
        }
        anim.vx = anim.vx * 0.72 + (anim.hx - prevHx) * 18.0 * 0.28;
        anim.vy = anim.vy * 0.72 + (anim.hy - prevHy) * 18.0 * 0.28;

        var idleMs = performance.now() - this.lastWake;
        if (idleMs > 260) hydroTargetBlast = 0;
        var dbBlast = hydroTargetBlast - anim.blast;
        if (Math.abs(dbBlast) > 0.008) {
          anim.blast += dbBlast * (hydroTargetBlast > anim.blast ? 0.24 : 0.09);
          settled = false;
        } else {
          anim.blast = hydroTargetBlast;
        }
        if (s.labTab === "hydro" && (idleMs < 900 || anim.blast > 0.01)) {
          anim.time += dt;
          settled = false;
        }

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
          gl2.uniform2f(hydroU.vel, anim.vx, anim.vy);
          gl2.uniform1f(hydroU.blast, anim.blast);
          gl2.uniform1f(hydroU.time, anim.time);
          gl2.uniform3f(hydroU.paint, pm.gl[0], pm.gl[1], pm.gl[2]);
          gl2.drawArrays(gl2.TRIANGLE_STRIP, 0, 4);
        }
        this.frames++;
        return settled;
      }
    };

    function glTick(now) {
      engine.rafId = 0;
      var s = getAppState();
      var active = s.labTab === "lamp" ? lampCtx : (s.labTab === "hydro" ? hydroCtx : null);
      if (!active || !active.visible || nowebgl) return;
      var dt = engine.lastTick ? Math.min(0.05, (now - engine.lastTick) / 1000) : 0.016;
      engine.lastTick = now;
      var settled = engine.draw(dt);
      if (!settled || (performance.now() - engine.lastWake) < 520) {
        engine.rafId = requestAnimationFrame(glTick);
      }
    }

    /* ============ Organic Self-Healing PPF Canvas + Ruby-Champagne IR Torch ============ */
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
    var irTorchMode = false;
    var irTorchX = -1;
    var irTorchY = -1;

    function mulberry32(seed) {
      return function () {
        var t = (seed += 0x6D2B79F5);
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
      };
    }

    function seedSwirlScratches() {
      var rnd = mulberry32(9112026);
      var list = [];
      for (var m = 0; m < 10; m++) {
        var bx = 0.16 + rnd() * 0.56;
        var by = 0.30 + rnd() * 0.34;
        var ang = -0.34 + (rnd() - 0.5) * 0.56;
        var len = 0.08 + rnd() * 0.16;
        var bend = (rnd() - 0.5) * 0.045;
        var pts = [];
        for (var s = 0; s <= 5; s++) {
          var u = s / 5;
          var px = bx + Math.cos(ang) * len * u - Math.sin(ang) * Math.sin(u * Math.PI) * bend;
          var py = by + Math.sin(ang) * len * u + Math.cos(ang) * Math.sin(u * Math.PI) * bend;
          pts.push([Math.max(0.06, Math.min(0.94, px)), Math.max(0.14, Math.min(0.86, py))]);
        }
        list.push({ pts: pts, alpha: 0.25 + rnd() * 0.10, width: 0.72 + rnd() * 0.36, kind: "marring", user: false });
      }
      for (var k = 0; k < 28; k++) {
        var cx = 0.18 + rnd() * 0.62;
        var cy = 0.28 + rnd() * 0.38;
        var baseAng = rnd() * Math.PI * 2;
        var span = 0.45 + rnd() * 0.85;
        var rx = 0.025 + rnd() * 0.055;
        var ry = rx * (0.45 + rnd() * 0.35);
        var swirlPts = [];
        for (var j = 0; j <= 6; j++) {
          var a = baseAng + (j / 6) * span;
          swirlPts.push([
            Math.max(0.06, Math.min(0.94, cx + Math.cos(a) * rx)),
            Math.max(0.14, Math.min(0.86, cy + Math.sin(a) * ry))
          ]);
        }
        list.push({ pts: swirlPts, alpha: 0.17 + rnd() * 0.14, width: 0.60 + rnd() * 0.30, kind: "swirl", user: false });
      }
      return list;
    }
    var shScratches = seedSwirlScratches();

    function drawTaperedHairline(ctx, pts, w, h, peakAlpha, maxLw, tintRgb, glowAlpha) {
      if (pts.length < 2) return;
      var segs = pts.length - 1;
      if (glowAlpha > 0.006) {
        ctx.beginPath();
        ctx.moveTo(pts[0][0] * w, pts[0][1] * h);
        for (var g = 1; g < pts.length; g++) ctx.lineTo(pts[g][0] * w, pts[g][1] * h);
        ctx.strokeStyle = "rgba(" + tintRgb + "," + glowAlpha.toFixed(3) + ")";
        ctx.lineWidth = Math.max(1.8, maxLw * 3.1);
        ctx.stroke();
      }
      for (var i = 0; i < segs; i++) {
        var uMid = (i + 0.5) / segs;
        var env = Math.sin(uMid * Math.PI);
        var a = peakAlpha * (0.20 + 0.80 * env);
        if (a <= 0.008) continue;
        ctx.strokeStyle = "rgba(" + tintRgb + "," + a.toFixed(3) + ")";
        ctx.lineWidth = Math.max(0.45, maxLw * (0.38 + 0.62 * env));
        ctx.beginPath();
        ctx.moveTo(pts[i][0] * w, pts[i][1] * h);
        ctx.lineTo(pts[i + 1][0] * w, pts[i + 1][1] * h);
        ctx.stroke();
      }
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
        g.addColorStop(0, p.hex); g.addColorStop(0.55, "#050506"); g.addColorStop(1, p.hex);
        shCtx.fillStyle = g;
        shCtx.fillRect(0, 0, w, h);
      }

      var vig = shCtx.createLinearGradient(0, 0, 0, h);
      vig.addColorStop(0, "rgba(5,5,6,0.46)");
      vig.addColorStop(0.32, "rgba(5,5,6,0.06)");
      vig.addColorStop(0.74, "rgba(5,5,6,0.08)");
      vig.addColorStop(1, "rgba(5,5,6,0.58)");
      shCtx.fillStyle = vig;
      shCtx.fillRect(0, 0, w, h);

      var lampBar = shCtx.createLinearGradient(w * 0.22, 0, w * 0.76, h);
      lampBar.addColorStop(0, "rgba(255,255,255,0)");
      lampBar.addColorStop(0.45, "rgba(223,201,163,0.08)");
      lampBar.addColorStop(0.50, "rgba(255,244,224,0.18)");
      lampBar.addColorStop(0.55, "rgba(223,201,163,0.06)");
      lampBar.addColorStop(1, "rgba(255,255,255,0)");
      shCtx.fillStyle = lampBar;
      shCtx.fillRect(0, 0, w, h);

      var activeRatio = 0;
      shScratches.forEach(function (sc) { activeRatio = Math.max(activeRatio, sc.alpha / 0.34); });
      activeRatio = Math.min(1, activeRatio);
      if (activeRatio > 0.05) {
        shCtx.save();
        shCtx.globalCompositeOperation = "screen";
        var hazeLeft = shHealing ? Math.max(0.08, shWaveX + 0.04) : 0.08;
        if (hazeLeft < 0.92) {
          var hx = w * 0.50, hy = h * 0.47, hr = w * 0.34;
          var hz = shCtx.createRadialGradient(hx, hy, hr * 0.06, hx, hy, hr);
          hz.addColorStop(0, "rgba(226,214,196," + (0.07 * activeRatio).toFixed(3) + ")");
          hz.addColorStop(0.58, "rgba(208,196,178," + (0.025 * activeRatio).toFixed(3) + ")");
          hz.addColorStop(1, "rgba(208,196,178,0)");
          shCtx.beginPath();
          shCtx.rect(hazeLeft * w, 0, w - hazeLeft * w, h);
          shCtx.clip();
          shCtx.fillStyle = hz;
          shCtx.fillRect(hx - hr, hy - hr, hr * 2, hr * 2);
        }
        shCtx.restore();
      }

      if (shHealing && shWaveX >= -0.22 && shWaveX <= 1.28) {
        var wx = shWaveX * w;
        var tg = shCtx.createLinearGradient(wx - w * 0.30, 0, wx + w * 0.16, 0);
        tg.addColorStop(0, "rgba(182,42,26,0)");
        tg.addColorStop(0.32, "rgba(218,68,34,0.24)");
        tg.addColorStop(0.66, "rgba(244,168,84,0.46)");
        tg.addColorStop(0.76, "rgba(255,228,176,0.62)");
        tg.addColorStop(0.84, "rgba(232,102,42,0.28)");
        tg.addColorStop(1, "rgba(182,42,26,0)");
        shCtx.fillStyle = tg;
        shCtx.fillRect(wx - w * 0.32, 0, w * 0.50, h);

        shCtx.save();
        shCtx.globalCompositeOperation = "screen";
        var coreG = shCtx.createLinearGradient(wx - 10, 0, wx + 10, 0);
        coreG.addColorStop(0, "rgba(245,108,42,0)");
        coreG.addColorStop(0.5, "rgba(255,232,190,0.82)");
        coreG.addColorStop(1, "rgba(245,108,42,0)");
        shCtx.fillStyle = coreG;
        shCtx.fillRect(wx - 10, 0, 20, h);

        for (var c = 0; c < 8; c++) {
          var ph = shWaveX * 2.7 + c * 0.38;
          var mx = wx - w * 0.02 - c * (w * 0.022) + Math.sin(ph * 3.1) * 18;
          var my = h * (0.88 - ((ph * 0.36) % 0.80));
          var mr = 42 + (c % 3) * 24;
          var rg = shCtx.createRadialGradient(mx, my, 2, mx, my, mr);
          rg.addColorStop(0, "rgba(255,196,120,0.24)");
          rg.addColorStop(0.55, "rgba(218,74,38,0.12)");
          rg.addColorStop(1, "rgba(218,74,38,0)");
          shCtx.fillStyle = rg;
          shCtx.fillRect(mx - mr, my - mr, mr * 2, mr * 2);
        }
        shCtx.restore();
      }

      if (irTorchMode && irTorchX >= 0 && irTorchY >= 0 && !shHealing) {
        shCtx.save();
        shCtx.globalCompositeOperation = "screen";
        var tx = irTorchX * w, ty = irTorchY * h;
        var tr = Math.max(w, h) * 0.17;
        var irG = shCtx.createRadialGradient(tx, ty, tr * 0.04, tx, ty, tr);
        irG.addColorStop(0, "rgba(255,224,168,0.72)");
        irG.addColorStop(0.32, "rgba(238,132,58,0.44)");
        irG.addColorStop(0.68, "rgba(186,48,28,0.18)");
        irG.addColorStop(1, "rgba(186,48,28,0)");
        shCtx.fillStyle = irG;
        shCtx.fillRect(tx - tr, ty - tr, tr * 2, tr * 2);
        shCtx.restore();
      }

      var visibleCount = 0;
      shCtx.save();
      shCtx.globalCompositeOperation = "screen";
      shCtx.lineCap = "round";
      shCtx.lineJoin = "round";
      var scaleW = w / 960;
      shScratches.forEach(function (sc) {
        if (sc.alpha <= 0.015 || sc.pts.length < 2) return;
        visibleCount++;
        var maxLw = Math.max(0.55, Math.min(1.18, sc.width * scaleW));
        var isWarm = sc.kind === "marring";
        var tint = isWarm ? "244,226,196" : "228,218,200";
        var peakA = Math.min(sc.user ? 0.34 : 0.32, sc.alpha);
        drawTaperedHairline(shCtx, sc.pts, w, h, peakA, maxLw, tint, peakA * 0.24);
      });
      shCtx.restore();

      var scHud = document.getElementById("scratchCountHud");
      var tHud = document.getElementById("tempHud");
      if (scHud) scHud.textContent = "Слідів мийки: " + visibleCount;
      if (tHud) {
        tHud.textContent = Math.round(shTemp) + " °C";
        tHud.classList.toggle("is-hot", shTemp >= 45 || (irTorchMode && irTorchX >= 0));
      }
    }

    function healUnderTorch(nx, ny) {
      var healedAny = false;
      shScratches.forEach(function (sc) {
        if (sc.alpha <= 0.015) return;
        var avgX = sc.pts.reduce(function (a, pt) { return a + pt[0]; }, 0) / sc.pts.length;
        var avgY = sc.pts.reduce(function (a, pt) { return a + pt[1]; }, 0) / sc.pts.length;
        var dist = Math.hypot((avgX - nx) * 1.4, avgY - ny);
        if (dist < 0.20) {
          sc.alpha = Math.max(0, sc.alpha - (0.20 - dist) * 0.55);
          healedAny = true;
        }
      });
      if (healedAny) {
        shTemp = Math.min(60, shTemp + 2.2);
        var rem = shScratches.filter(function (s) { return s.alpha > 0.015; }).length;
        var pill = document.getElementById("healStatusPill");
        if (rem === 0 && pill) { pill.textContent = "Відновлено ІК-променем"; pill.className = "status-pill"; }
      }
    }

    function addScratch() {
      var x0 = 0.20 + Math.random() * 0.36;
      var y0 = 0.30 + Math.random() * 0.36;
      var dx = 0.14 + Math.random() * 0.16;
      var arc = (Math.random() - 0.5) * 0.08;
      var pts = [];
      for (var i = 0; i <= 6; i++) {
        var u = i / 6;
        pts.push([Math.min(0.90, x0 + dx * u), Math.max(0.18, Math.min(0.82, y0 + Math.sin(u * Math.PI) * arc))]);
      }
      shScratches.push({ pts: pts, alpha: 0.32, width: 0.76 + Math.random() * 0.28, kind: "marring", user: true });
      var pill = document.getElementById("healStatusPill");
      if (pill) { pill.textContent = "Слід зафіксовано"; pill.className = "status-pill is-warn"; }
      if (soundFn) soundFn("click");
      drawSelfHeal();
    }

    function triggerHeal() {
      if (shHealing) return;
      if (shScratches.filter(function (s) { return s.alpha > 0.02; }).length === 0) {
        shScratches = seedSwirlScratches();
      }
      if (global.navigator && global.navigator.vibrate) try { global.navigator.vibrate(10); } catch (e) {}
      if (soundFn) soundFn("heat");
      shHealing = true;
      shWaveX = -0.22;
      shStart = performance.now();
      var pill = document.getElementById("healStatusPill");
      var res = document.getElementById("healResult");
      if (pill) { pill.textContent = "Прогрів +60 °C"; pill.className = "status-pill is-warn"; }
      if (res) res.textContent = "Інфрачервона хвиля розправляє верхній шар плівки за 2,1 сек...";

      function step(now) {
        var t = Math.min(1, (now - shStart) / 2100);
        shWaveX = -0.18 + t * 1.38;
        shTemp = t < 0.78 ? (22 + (t / 0.78) * 38) : 60;
        shScratches.forEach(function (sc) {
          var avgX = sc.pts.reduce(function (acc, pt) { return acc + pt[0]; }, 0) / Math.max(1, sc.pts.length);
          var local = Math.max(0, Math.min(1, (shWaveX - avgX + 0.06) / 0.28));
          if (!sc.baseAlpha) sc.baseAlpha = sc.alpha;
          sc.alpha = sc.baseAlpha * Math.max(0, 1 - local * local * (3 - 2 * local));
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

    function setIrTorch(on) {
      irTorchMode = Boolean(on);
      if (!irTorchMode) { irTorchX = -1; irTorchY = -1; }
      ensureShImg();
      drawSelfHeal();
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
        var pt = shPt(e);
        if (irTorchMode) {
          irTorchX = pt[0]; irTorchY = pt[1];
          healUnderTorch(pt[0], pt[1]);
          drawSelfHeal();
          return;
        }
        shDrawing = true;
        shCanvas.setPointerCapture(e.pointerId);
        shCurrent = { pts: [pt], alpha: 0.32, baseAlpha: 0.32, width: 0.90, kind: "marring", user: true };
        shScratches.push(shCurrent);
        var pill = document.getElementById("healStatusPill");
        if (pill) { pill.textContent = "Слід зафіксовано"; pill.className = "status-pill is-warn"; }
        drawSelfHeal();
      });
      shCanvas.addEventListener("pointermove", function (e) {
        var pt = shPt(e);
        if (irTorchMode && !shHealing) {
          irTorchX = pt[0]; irTorchY = pt[1];
          healUnderTorch(pt[0], pt[1]);
          drawSelfHeal();
          return;
        }
        if (!shDrawing || !shCurrent) return;
        shCurrent.pts.push(pt);
        drawSelfHeal();
      });
      shCanvas.addEventListener("pointerleave", function () {
        if (irTorchMode) { irTorchX = -1; irTorchY = -1; drawSelfHeal(); }
      });
      shCanvas.addEventListener("pointerup", function () { shDrawing = false; shCurrent = null; });
      shCanvas.addEventListener("pointercancel", function () { shDrawing = false; shCurrent = null; });
    }

    /* ============ 3D Perspective Night Rain Drive (DEFAULT 120 km/h!) ============ */
    var ndCanvas = document.getElementById("nightDriveCanvas");
    var ndCtx = ndCanvas ? ndCanvas.getContext("2d") : null;
    var ndStage = document.getElementById("nightDriveStage");
    var ndSpeed = 120;
    var ndVis = false;
    var ndRaf = 0;
    var ndLast = 0;
    var ndTime = 0;
    var ndDrops = [];
    for (var di = 0; di < 104; di++) {
      ndDrops.push({
        ang: Math.random() * Math.PI * 2,
        rad: 0.08 + Math.random() * 0.95,
        sp: 0.65 + Math.random() * 1.15,
        r: 1.0 + Math.random() * 2.2,
        x: Math.random(),
        y: Math.random() * 0.95,
        a: 0.22 + Math.random() * 0.42
      });
    }
    var ndStreams = [];
    for (var si = 0; si < 16; si++) {
      ndStreams.push({
        t: Math.random(),
        lane: 0.08 + (si / 15) * 0.80,
        speed: 0.60 + Math.random() * 0.48,
        len: 0.19 + Math.random() * 0.15
      });
    }
    var ndBokeh = [];
    for (var bi = 0; bi < 10; bi++) {
      ndBokeh.push({
        t: Math.random(),
        y: 0.24 + Math.random() * 0.42,
        r: 20 + Math.random() * 34,
        warm: bi % 2 === 0,
        sp: 0.30 + Math.random() * 0.28
      });
    }

    function drawNight(dt) {
      if (!ndCtx || !ndCanvas.width || !ndCanvas.height) return;
      var w = ndCanvas.width;
      var h = ndCanvas.height;
      ndCtx.clearRect(0, 0, w, h);
      ndTime += dt;
      var sn = ndSpeed / 120;
      var vx = w * 0.48;
      var vy = h * 0.44;

      // Oncoming warm champagne-gold & cool headlight bokeh streaks
      if (sn > 0.08) {
        ndCtx.save();
        ndCtx.globalCompositeOperation = "screen";
        ndBokeh.forEach(function (bk) {
          if (dt > 0) bk.t = (bk.t + dt * bk.sp * (0.4 + sn * 1.45)) % 1.4;
          var bx = (-0.2 + bk.t * 1.4) * w;
          var by = bk.y * h;
          var streak = (30 + sn * 145);
          var g = ndCtx.createLinearGradient(bx - streak, by, bx + streak * 0.3, by);
          var col = bk.warm ? "238,196,124" : "242,244,248";
          var alpha = (0.09 + sn * 0.16) * Math.sin(Math.min(1, bk.t) * Math.PI);
          g.addColorStop(0, "rgba(" + col + ",0)");
          g.addColorStop(0.55, "rgba(" + col + "," + Math.max(0, alpha).toFixed(3) + ")");
          g.addColorStop(1, "rgba(" + col + ",0)");
          ndCtx.fillStyle = g;
          ndCtx.fillRect(bx - streak, by - bk.r * 0.36, streak * 1.4, bk.r * 0.72);
        });
        ndCtx.restore();
      }

      // Dynamic aerodynamic water slipstream ribbons
      if (sn > 0.1) {
        ndCtx.save();
        ndCtx.lineCap = "round";
        ndStreams.forEach(function (st) {
          if (dt > 0) st.t = (st.t + dt * st.speed * (0.55 + sn * 1.75)) % 1.35;
          var head = st.t;
          var tail = head - st.len * (0.9 + sn * 1.35);
          var g = ndCtx.createLinearGradient((0.06 + head * 0.98) * w, 0, (0.06 + tail * 0.98) * w, 0);
          var op = 0.16 + sn * 0.32;
          g.addColorStop(0, "rgba(223,201,163,0)");
          g.addColorStop(0.5, "rgba(244,239,230," + op.toFixed(3) + ")");
          g.addColorStop(1, "rgba(255,250,242,0)");
          ndCtx.strokeStyle = g;
          ndCtx.lineWidth = 1.1 + sn * 1.5;
          ndCtx.beginPath();
          for (var k = 0; k <= 8; k++) {
            var u = tail + (head - tail) * (k / 8);
            var sx = (0.06 + u * 0.98) * w;
            var arch = Math.sin(Math.max(0, Math.min(1, u)) * Math.PI) * (h * 0.14 * (1 - st.lane * 0.45));
            var sy = st.lane * h - arch + (u - 0.5) * h * -0.14;
            if (k === 0) ndCtx.moveTo(sx, sy); else ndCtx.lineTo(sx, sy);
          }
          ndCtx.stroke();
        });
        ndCtx.restore();
      }

      // 3D radial oncoming rain streaks from vanishing point (0 km/h shows standing beads)
      ndDrops.forEach(function (d) {
        if (ndSpeed === 0) {
          var px0 = d.x * w;
          var py0 = d.y * h;
          ndCtx.fillStyle = "rgba(244,239,230," + (d.a * 0.78).toFixed(3) + ")";
          ndCtx.beginPath(); ndCtx.arc(px0, py0, d.r, 0, Math.PI * 2); ndCtx.fill();
          ndCtx.fillStyle = "rgba(255,252,244," + (d.a * 0.85).toFixed(3) + ")";
          ndCtx.beginPath(); ndCtx.arc(px0 - d.r * 0.3, py0 - d.r * 0.3, Math.max(0.5, d.r * 0.25), 0, Math.PI * 2); ndCtx.fill();
        } else {
          if (dt > 0) {
            d.rad += dt * (0.45 + sn * 1.15) * d.sp;
            if (d.rad > 1.25) {
              d.rad = 0.05 + Math.random() * 0.22;
              d.ang = Math.random() * Math.PI * 2;
            }
          }
          var cos = Math.cos(d.ang);
          var sin = Math.sin(d.ang);
          var rTail = Math.max(0.02, d.rad - (0.04 + sn * 0.14) * d.rad);
          var tx = vx + cos * rTail * w * 0.62;
          var ty = vy + sin * rTail * h * 0.72;
          var px = vx + cos * d.rad * w * 0.62;
          var py = vy + sin * d.rad * h * 0.72;
          var peakA = Math.min(0.52, d.a * (0.45 + d.rad * 0.85));
          var rg = ndCtx.createLinearGradient(tx, ty, px, py);
          rg.addColorStop(0, "rgba(244,239,230,0)");
          rg.addColorStop(0.7, "rgba(244,239,230," + (peakA * 0.6).toFixed(3) + ")");
          rg.addColorStop(1, "rgba(255,250,242," + peakA.toFixed(3) + ")");
          ndCtx.strokeStyle = rg;
          ndCtx.lineWidth = Math.max(0.7, (0.5 + d.rad * 1.35) * (0.7 + sn * 0.5));
          ndCtx.lineCap = "round";
          ndCtx.beginPath();
          ndCtx.moveTo(tx, ty);
          ndCtx.lineTo(px, py);
          ndCtx.stroke();
        }
      });

      if (ndSpeed === 60) {
        var sweep = (Math.sin(ndTime * 1.45) * 0.5 + 0.5);
        var ang = -Math.PI * (0.14 + sweep * 0.62);
        ndCtx.save();
        ndCtx.strokeStyle = "rgba(244,239,230,0.18)";
        ndCtx.lineWidth = 4;
        ndCtx.beginPath();
        ndCtx.moveTo(w * 0.28, h * 0.98);
        ndCtx.lineTo(w * 0.28 + Math.cos(ang) * w * 0.42, h * 0.98 + Math.sin(ang) * h * 0.84);
        ndCtx.stroke();
        ndCtx.restore();
      }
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

    /* ============ Steam + Ember Motes (IR) & Volumetric Mist + Micro-Droplets (Wash) ============ */
    function makeSteamLayer(stageId, canvasId, rgbA, rgbB, xMin, xSpan, count, peakAlpha, moteRgb) {
      var stg = document.getElementById(stageId);
      var cv = document.getElementById(canvasId);
      var ctx = cv ? cv.getContext("2d") : null;
      var vis = false;
      var raf = 0;
      var last = 0;
      var puffs = [];
      for (var i = 0; i < count; i++) {
        puffs.push({
          x: xMin + Math.random() * xSpan,
          ph: Math.random(),
          r: 0.064 + Math.random() * 0.092,
          dr: (Math.random() - 0.35) * 0.09,
          sp: 0.085 + Math.random() * 0.09
        });
      }
      var motes = [];
      for (var m = 0; m < 22; m++) {
        motes.push({
          x: Math.random(),
          ph: Math.random(),
          r: 1.0 + Math.random() * 2.1,
          sp: 0.12 + Math.random() * 0.16,
          drift: (Math.random() - 0.5) * 0.06
        });
      }
      function draw(dt) {
        if (!ctx || !cv.width || !cv.height) return;
        var w = cv.width, h = cv.height;
        ctx.clearRect(0, 0, w, h);
        puffs.forEach(function (p) {
          if (dt > 0) p.ph = (p.ph + dt * p.sp) % 1;
          var u = p.ph;
          var cx = (p.x + p.dr * u + Math.sin(u * Math.PI * 2 + p.x * 10) * 0.028) * w;
          var cy = (0.78 - u * 0.64) * h;
          var rad = p.r * w * (0.72 + u * 0.80);
          var a = Math.sin(u * Math.PI) * peakAlpha;
          var g = ctx.createRadialGradient(cx, cy, rad * 0.06, cx, cy, rad);
          g.addColorStop(0, "rgba(" + rgbA + "," + a.toFixed(3) + ")");
          g.addColorStop(0.55, "rgba(" + rgbB + "," + (a * 0.46).toFixed(3) + ")");
          g.addColorStop(1, "rgba(" + rgbB + ",0)");
          ctx.fillStyle = g;
          ctx.fillRect(cx - rad, cy - rad, rad * 2, rad * 2);
        });
        if (moteRgb) {
          ctx.save();
          ctx.globalCompositeOperation = "screen";
          motes.forEach(function (m) {
            if (dt > 0) m.ph = (m.ph + dt * m.sp) % 1;
            var u = m.ph;
            var mx = (m.x + m.drift * u + Math.sin(u * Math.PI * 3 + m.x * 8) * 0.015) * w;
            var my = (0.90 - u * 0.82) * h;
            var ma = Math.sin(u * Math.PI) * 0.58;
            ctx.fillStyle = "rgba(" + moteRgb + "," + ma.toFixed(3) + ")";
            ctx.beginPath();
            ctx.arc(mx, my, m.r, 0, Math.PI * 2);
            ctx.fill();
          });
          ctx.restore();
        }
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

    var irLayer = makeSteamLayer("irSteamStage", "irSteamCanvas", "255,190,112", "218,108,42", 0.18, 0.56, 20, 0.18, "255,212,146");
    var wsLayer = makeSteamLayer("washSteamStage", "washSteamCanvas", "246,244,238", "220,214,202", 0.36, 0.56, 22, 0.21, "255,250,242");

    if (document.readyState === "complete") setTimeout(ensureLampTextures, 1400);
    else global.addEventListener("load", function () { setTimeout(ensureLampTextures, 1400); }, { once: true });
    global.addEventListener("pointerdown", ensureLampTextures, { once: true, passive: true });
    global.addEventListener("scroll", ensureLampTextures, { once: true, passive: true });

    if ("IntersectionObserver" in global) {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (ent) {
          if (ent.target === heroSection) {
            heroVis = ent.isIntersecting;
            if (!heroVis && heroRaf) { cancelAnimationFrame(heroRaf); heroRaf = 0; }
          }
          if (ent.target === lampStage) {
            if (ent.isIntersecting) { ensureLampTextures(); if (lampCtx) lampCtx.visible = true; engine.wake(); }
            else if (lampCtx) lampCtx.visible = false;
          }
          if (ent.target === hydroStage) {
            if (ent.isIntersecting && getAppState().labTab === "hydro") { initHydroGL(); if (hydroCtx) hydroCtx.visible = true; engine.wake(true); }
            else if (hydroCtx) hydroCtx.visible = false;
          }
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
      if (heroSection) io.observe(heroSection);
      if (lampStage) io.observe(lampStage);
      if (hydroStage) io.observe(hydroStage);
      if (ndStage) io.observe(ndStage);
      if (irLayer.stage) io.observe(irLayer.stage);
      if (wsLayer.stage) io.observe(wsLayer.stage);
    }

    return {
      wake: function (withBlast) { engine.wake(withBlast); },
      snap: function () { engine.snap(); engine.wake(); },
      setHeroPointer: function (nx, ny) {
        heroAnim.tmx = Math.max(0, Math.min(1, nx));
        heroAnim.tmy = Math.max(0, Math.min(1, ny));
        wakeHeroGl();
      },
      setHeroScroll: function (p) {
        heroAnim.tscroll = Math.max(0, Math.min(1, p));
        if (heroVis && heroTexReady) wakeHeroGl();
      },
      resize: function () {
        resizeHeroGl();
        if (heroTexReady) drawHeroGl(0);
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
      setIrTorch: setIrTorch,
      setDriveSpeed: setDriveSpeed,
      ensureLampTextures: ensureLampTextures,
      getStats: function () {
        return {
          heroGlActive: Boolean(heroGl && heroTexReady),
          heroFrames: heroFrames,
          lampTexReady: lampTexReady,
          shImgReady: shImgReady,
          glFrames: engine.frames,
          driveSpeed: ndSpeed,
          scratchCount: shScratches.length,
          tempC: Math.round(shTemp),
          irTorchMode: irTorchMode,
          rafActive: {
            heroGl: heroRaf !== 0,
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
