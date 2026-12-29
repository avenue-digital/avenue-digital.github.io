/* Avenue Digital / Zapys [10]: Shareable Pass Engine ("3 з 5" -> "Поділитись 1 візитом").
   Matches zapys-functions/docs/wave12-backend-contract.md (POST /functions/v1/pass-share).
   Zero innerHTML, zero raw emojis, zero dashes U+2013/U+2014, zero plaintext codes in localStorage. */
(function () {
  'use strict';

  var ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
  var SVG_NS = 'http://www.w3.org/2000/svg';
  var TTL_HOURS = 72;

  /* In-memory only: one-time plaintext codes and friend redemption UI state. */
  var transientCodes = Object.create(null);
  var friendStates = Object.create(null);
  var statusStates = Object.create(null);
  var liveCache = Object.create(null);

  var ERR_TEXT = {
    code_invalid: 'Введіть 8 символів у форматі XXXX-XXXX (без 0, O, 1, I).',
    code_not_found: 'Такий код не знайдено для цього закладу.',
    code_already_redeemed: 'Цей код уже використано. Повторне списання неможливе.',
    code_revoked: 'Власник відкликав цей код. Візит повернуто на абонемент.',
    code_expired: 'Термін дії коду минув. Візит повернуто власнику.',
    no_visits_left: 'Немає вільних візитів для передачі. Відкличте активний код або поповніть абонемент.',
    auth_required: 'Для створення або відкликання коду потрібна авторизація власника.',
    share_not_found: 'Активний код не знайдено.',
    network: 'Не вдалося з\'єднатися з сервером. Спробуйте ще раз.',
    crypto_unavailable: 'Браузер не підтримує захищене створення коду.'
  };

  /* Compact pure-JS FIPS 180-4 SHA-256 so demo mode never stores plaintext codes in localStorage. */
  var K256 = [
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2
  ];

  function rotr(x, n) {
    return (x >>> n) | (x << (32 - n));
  }

  function sha256Hex(str) {
    var bytes = [];
    var i;
    for (i = 0; i < str.length; i++) {
      var code = str.charCodeAt(i);
      if (code < 0x80) bytes.push(code);
      else if (code < 0x800) bytes.push(0xc0 | (code >> 6), 0x80 | (code & 0x3f));
      else if (code >= 0xd800 && code <= 0xdbff && i + 1 < str.length) {
        var next = str.charCodeAt(++i);
        var cp = 0x10000 + (((code & 0x3ff) << 10) | (next & 0x3ff));
        bytes.push(0xf0 | (cp >> 18), 0x80 | ((cp >> 12) & 0x3f), 0x80 | ((cp >> 6) & 0x3f), 0x80 | (cp & 0x3f));
      } else {
        bytes.push(0xe0 | (code >> 12), 0x80 | ((code >> 6) & 0x3f), 0x80 | (code & 0x3f));
      }
    }
    var bitLen = bytes.length * 8;
    bytes.push(0x80);
    while ((bytes.length % 64) !== 56) bytes.push(0);
    var hi = Math.floor(bitLen / 0x100000000);
    var lo = bitLen >>> 0;
    bytes.push((hi >>> 24) & 255, (hi >>> 16) & 255, (hi >>> 8) & 255, hi & 255);
    bytes.push((lo >>> 24) & 255, (lo >>> 16) & 255, (lo >>> 8) & 255, lo & 255);

    var h0 = 0x6a09e667, h1 = 0xbb67ae85, h2 = 0x3c6ef372, h3 = 0xa54ff53a;
    var h4 = 0x510e527f, h5 = 0x9b05688c, h6 = 0x1f83d9ab, h7 = 0x5be0cd19;
    var w = new Array(64);
    for (i = 0; i < bytes.length; i += 64) {
      var t;
      for (t = 0; t < 16; t++) {
        w[t] = (bytes[i + t * 4] << 24) | (bytes[i + t * 4 + 1] << 16) | (bytes[i + t * 4 + 2] << 8) | bytes[i + t * 4 + 3];
      }
      for (t = 16; t < 64; t++) {
        var s0 = rotr(w[t - 15], 7) ^ rotr(w[t - 15], 18) ^ (w[t - 15] >>> 3);
        var s1 = rotr(w[t - 2], 17) ^ rotr(w[t - 2], 19) ^ (w[t - 2] >>> 10);
        w[t] = (w[t - 16] + s0 + w[t - 7] + s1) | 0;
      }
      var a = h0, b = h1, c = h2, d = h3, e = h4, f = h5, g = h6, h = h7;
      for (t = 0; t < 64; t++) {
        var S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
        var ch = (e & f) ^ ((~e) & g);
        var temp1 = (h + S1 + ch + K256[t] + w[t]) | 0;
        var S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
        var maj = (a & b) ^ (a & c) ^ (b & c);
        var temp2 = (S0 + maj) | 0;
        h = g; g = f; f = e; e = (d + temp1) | 0;
        d = c; c = b; b = a; a = (temp1 + temp2) | 0;
      }
      h0 = (h0 + a) | 0; h1 = (h1 + b) | 0; h2 = (h2 + c) | 0; h3 = (h3 + d) | 0;
      h4 = (h4 + e) | 0; h5 = (h5 + f) | 0; h6 = (h6 + g) | 0; h7 = (h7 + h) | 0;
    }
    function hex(n) { return ('00000000' + (n >>> 0).toString(16)).slice(-8); }
    return hex(h0) + hex(h1) + hex(h2) + hex(h3) + hex(h4) + hex(h5) + hex(h6) + hex(h7);
  }

  function emitTrack(cfg, eventName) {
    var slug = cfg && cfg.slug ? cfg.slug : 'demo';
    if (cfg && typeof cfg.track === 'function') {
      try { cfg.track(eventName, slug); return; } catch (e) {}
    }
    if (typeof window.avTrack === 'function') {
      try { window.avTrack(eventName, slug); } catch (e) {}
    }
  }

  function generateCode() {
    if (!window.crypto || typeof window.crypto.getRandomValues !== 'function') {
      throw new Error('crypto_unavailable');
    }
    var bytes = new Uint8Array(8);
    window.crypto.getRandomValues(bytes);
    var out = '';
    for (var i = 0; i < 8; i++) {
      out += ALPHABET.charAt(bytes[i] & 31);
      if (i === 3) out += '-';
    }
    return out;
  }

  function normalizeCode(raw) {
    var clean = String(raw == null ? '' : raw).toUpperCase().replace(/[\s\-_\u2013\u2014]+/g, '');
    if (clean.length !== 8) return '';
    for (var i = 0; i < 8; i++) {
      if (ALPHABET.indexOf(clean.charAt(i)) === -1) return '';
    }
    return clean.slice(0, 4) + '-' + clean.slice(4);
  }

  function formatInputDraft(raw) {
    var clean = String(raw == null ? '' : raw).toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);
    if (clean.length > 4) return clean.slice(0, 4) + '-' + clean.slice(4);
    return clean;
  }

  function maskCode(code) {
    var norm = normalizeCode(code);
    if (!norm) return '••\u2022\u2022-\u2022\u2022••';
    return norm.slice(0, 2) + '\u2022\u2022-\u2022\u2022' + norm.slice(7, 9);
  }

  function formatExpiry(iso) {
    var d = new Date(iso);
    if (isNaN(d.getTime())) return '';
    var dd = String(d.getDate()).padStart(2, '0');
    var mm = String(d.getMonth() + 1).padStart(2, '0');
    var hh = String(d.getHours()).padStart(2, '0');
    var mi = String(d.getMinutes()).padStart(2, '0');
    return dd + '.' + mm + ' о ' + hh + ':' + mi;
  }

  function validateApiBase(raw) {
    var s = String(raw == null ? '' : raw).trim().replace(/\/+$/, '');
    if (!s) return '';
    if (/^https:\/\/[a-z0-9.-]+(:\d+)?(\/[a-z0-9._~:/?#[\]@!$&'()*+,;=%-]*)?$/i.test(s)) return s;
    if (/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?(\/.*)?$/i.test(s)) return s;
    return '';
  }

  function getLiveConfig(cfg) {
    var apiBase = validateApiBase((cfg && cfg.apiBase) || window.ZAPYS_API_BASE || '');
    var passId = Number((cfg && cfg.passId) || window.ZAPYS_PASS_ID || 0);
    var ownerToken = String((cfg && cfg.ownerToken) || window.ZAPYS_PASS_OWNER_TOKEN || '').trim();
    var tg = String((cfg && cfg.tg) || (window.Telegram && window.Telegram.WebApp && window.Telegram.WebApp.initData) || '').trim();
    var enabled = Boolean(apiBase && passId > 0);
    return {
      enabled: enabled,
      apiBase: apiBase,
      passId: passId,
      ownerToken: ownerToken,
      tg: tg
    };
  }

  function defaultDemoState(cfg) {
    return {
      pass: {
        id: 1,
        business_slug: cfg.slug || 'classic',
        business_title: cfg.bizTitle || 'Канон',
        variant: cfg.variant || 'barber',
        service_id: cfg.serviceId || 'cut',
        service_name: cfg.serviceName || 'Чоловіча стрижка',
        total_visits: 5,
        remaining_visits: 3,
        reserved_visits: 0
      },
      nextShareId: 1,
      shares: []
    };
  }

  function releaseExpiredDemo(state) {
    var now = Date.now();
    var changed = false;
    state.shares.forEach(function (sh) {
      if (sh.status === 'active') {
        var exp = new Date(sh.expires_at).getTime();
        if (!isNaN(exp) && exp <= now) {
          sh.status = 'expired';
          if (state.pass.reserved_visits > 0) state.pass.reserved_visits -= 1;
          if (state.pass.remaining_visits < state.pass.total_visits) state.pass.remaining_visits += 1;
          changed = true;
        }
      }
    });
    return changed;
  }

  function readDemoState(cfg) {
    var key = cfg.storageKey || ('av-pass-v1-' + (cfg.slug || 'classic'));
    var state = null;
    try {
      var raw = localStorage.getItem(key);
      if (raw) state = JSON.parse(raw);
    } catch (e) {}
    if (!state || !state.pass || !Array.isArray(state.shares)) {
      state = defaultDemoState(cfg);
      writeDemoState(cfg, state);
      return state;
    }
    state.pass.business_slug = cfg.slug || state.pass.business_slug;
    state.pass.business_title = cfg.bizTitle || state.pass.business_title;
    state.pass.service_id = cfg.serviceId || state.pass.service_id;
    state.pass.service_name = cfg.serviceName || state.pass.service_name;
    state.pass.variant = cfg.variant || state.pass.variant;
    if (releaseExpiredDemo(state)) writeDemoState(cfg, state);
    return state;
  }

  function writeDemoState(cfg, state) {
    var key = cfg.storageKey || ('av-pass-v1-' + (cfg.slug || 'classic'));
    try { localStorage.setItem(key, JSON.stringify(state)); } catch (e) {}
  }

  function hashForDemo(slug, normCode) {
    return sha256Hex('av-pass-demo:' + (slug || 'classic') + ':' + normCode);
  }

  function apiPost(apiBase, payload) {
    return fetch(apiBase + '/functions/v1/pass-share', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    }).then(function (res) {
      return res.json().catch(function () {
        return { ok: false, error: 'network' };
      }).then(function (data) {
        if (!data || typeof data !== 'object') return { ok: false, error: 'network' };
        if (!res.ok && data.ok !== false) data.ok = false;
        return data;
      });
    }).catch(function () {
      return { ok: false, error: 'network' };
    });
  }

  function demoList(cfg) {
    var state = readDemoState(cfg);
    return Promise.resolve({
      ok: true,
      pass: Object.assign({}, state.pass),
      shares: state.shares.map(function (sh) {
        return {
          id: sh.id,
          code_hint: sh.code_hint,
          status: sh.status,
          expires_at: sh.expires_at,
          redeemed_at: sh.redeemed_at || null,
          revoked_at: sh.revoked_at || null,
          redeemed_booking_id: sh.redeemed_booking_id || null,
          created_at: sh.created_at
        };
      })
    });
  }

  function demoCreate(cfg) {
    var state = readDemoState(cfg);
    if (state.pass.remaining_visits < 1) {
      return Promise.resolve({ ok: false, error: 'no_visits_left' });
    }
    var code;
    try { code = generateCode(); } catch (e) {
      return Promise.resolve({ ok: false, error: 'crypto_unavailable' });
    }
    var now = Date.now();
    var expIso = new Date(now + TTL_HOURS * 3600000).toISOString();
    var shareId = state.nextShareId++;
    var hint = maskCode(code);
    state.pass.remaining_visits -= 1;
    state.pass.reserved_visits += 1;
    state.shares.unshift({
      id: shareId,
      code_hash: hashForDemo(cfg.slug, code),
      code_hint: hint,
      status: 'active',
      expires_at: expIso,
      redeemed_at: null,
      revoked_at: null,
      redeemed_booking_id: null,
      created_at: new Date(now).toISOString()
    });
    writeDemoState(cfg, state);
    return Promise.resolve({
      ok: true,
      code: code,
      share_id: shareId,
      pass_id: state.pass.id,
      service_id: state.pass.service_id,
      service_name: state.pass.service_name,
      remaining_visits: state.pass.remaining_visits,
      reserved_visits: state.pass.reserved_visits,
      total_visits: state.pass.total_visits,
      code_hint: hint,
      expires_at: expIso
    });
  }

  function demoPreview(cfg, rawCode) {
    var norm = normalizeCode(rawCode);
    if (!norm) return Promise.resolve({ ok: false, error: 'code_invalid' });
    var state = readDemoState(cfg);
    var hash = hashForDemo(cfg.slug, norm);
    var sh = state.shares.find(function (x) { return x.code_hash === hash; });
    if (!sh) return Promise.resolve({ ok: false, error: 'code_not_found' });
    return Promise.resolve({
      ok: true,
      business_slug: state.pass.business_slug,
      business_title: state.pass.business_title,
      variant: state.pass.variant,
      service_id: state.pass.service_id,
      service_name: state.pass.service_name,
      status: sh.status,
      expires_at: sh.expires_at
    });
  }

  function demoRedeem(cfg, rawCode) {
    var norm = normalizeCode(rawCode);
    if (!norm) return Promise.resolve({ ok: false, error: 'code_invalid' });
    var state = readDemoState(cfg);
    var hash = hashForDemo(cfg.slug, norm);
    var sh = state.shares.find(function (x) { return x.code_hash === hash; });
    if (!sh) return Promise.resolve({ ok: false, error: 'code_not_found' });
    if (sh.status === 'redeemed') return Promise.resolve({ ok: false, error: 'code_already_redeemed' });
    if (sh.status === 'revoked') return Promise.resolve({ ok: false, error: 'code_revoked' });
    if (sh.status === 'expired') return Promise.resolve({ ok: false, error: 'code_expired' });
    var nowIso = new Date().toISOString();
    sh.status = 'redeemed';
    sh.redeemed_at = nowIso;
    if (state.pass.reserved_visits > 0) state.pass.reserved_visits -= 1;
    writeDemoState(cfg, state);
    return Promise.resolve({
      ok: true,
      share_id: sh.id,
      pass_id: state.pass.id,
      service_id: state.pass.service_id,
      service_name: state.pass.service_name,
      remaining_visits: state.pass.remaining_visits,
      reserved_visits: state.pass.reserved_visits,
      total_visits: state.pass.total_visits,
      redeemed_booking_id: null,
      redeemed_at: nowIso,
      business_title: state.pass.business_title
    });
  }

  function demoRevoke(cfg, shareId) {
    var state = readDemoState(cfg);
    var sh = state.shares.find(function (x) { return x.id === Number(shareId); });
    if (!sh || sh.status !== 'active') return Promise.resolve({ ok: false, error: 'share_not_found' });
    sh.status = 'revoked';
    sh.revoked_at = new Date().toISOString();
    if (state.pass.reserved_visits > 0) state.pass.reserved_visits -= 1;
    if (state.pass.remaining_visits < state.pass.total_visits) state.pass.remaining_visits += 1;
    writeDemoState(cfg, state);
    return Promise.resolve({
      ok: true,
      share_id: sh.id,
      pass_id: state.pass.id,
      status: 'revoked',
      remaining_visits: state.pass.remaining_visits,
      reserved_visits: state.pass.reserved_visits,
      total_visits: state.pass.total_visits
    });
  }

  function demoReset(cfg) {
    var fresh = defaultDemoState(cfg);
    writeDemoState(cfg, fresh);
    return fresh;
  }

  function getFriendState(key) {
    if (!friendStates[key]) {
      friendStates[key] = { open: false, input: '', preview: null, error: '', msg: '' };
    }
    return friendStates[key];
  }

  function getStatus(key) {
    if (!statusStates[key]) statusStates[key] = { text: '', kind: '' };
    return statusStates[key];
  }

  function setStatus(key, text, kind) {
    statusStates[key] = { text: text || '', kind: kind || '' };
  }

  function clearTransient(key) {
    if (key) delete transientCodes[key];
    else {
      Object.keys(transientCodes).forEach(function (k) { delete transientCodes[k]; });
    }
  }

  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined && text !== null) node.textContent = String(text);
    return node;
  }

  function makeSvg(paths, size) {
    var svg = document.createElementNS(SVG_NS, 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('width', String(size || 15));
    svg.setAttribute('height', String(size || 15));
    svg.setAttribute('fill', 'none');
    svg.setAttribute('stroke', 'currentColor');
    svg.setAttribute('stroke-width', '1.5');
    svg.setAttribute('stroke-linecap', 'round');
    svg.setAttribute('stroke-linejoin', 'round');
    svg.setAttribute('aria-hidden', 'true');
    paths.forEach(function (p) {
      var child = document.createElementNS(SVG_NS, p.tag || 'path');
      Object.keys(p).forEach(function (k) {
        if (k !== 'tag') child.setAttribute(k, p[k]);
      });
      svg.appendChild(child);
    });
    return svg;
  }

  function copyText(text) {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      return navigator.clipboard.writeText(text).then(function () { return true; }).catch(function () {
        return fallbackCopy(text);
      });
    }
    return Promise.resolve(fallbackCopy(text));
  }

  function fallbackCopy(text) {
    try {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.left = '-9999px';
      ta.style.top = '0';
      ta.style.fontSize = '16px';
      document.body.appendChild(ta);
      ta.select();
      var ok = document.execCommand('copy');
      ta.remove();
      return Boolean(ok);
    } catch (e) {
      return false;
    }
  }

  function statusLabelUk(status) {
    if (status === 'active') return 'Активний';
    if (status === 'redeemed') return 'Використано';
    if (status === 'revoked') return 'Відкликано';
    if (status === 'expired') return 'Прострочено';
    return 'Невідомо';
  }

  function errText(code) {
    return ERR_TEXT[code] || 'Не вдалося виконати дію. Спробуйте ще раз.';
  }

  function loadModel(cfg, forceRemote) {
    var key = cfg.storageKey || ('av-pass-v1-' + (cfg.slug || 'classic'));
    var live = getLiveConfig(cfg);
    if (!live.enabled) {
      var state = readDemoState(cfg);
      return Promise.resolve({
        live: false,
        pass: state.pass,
        shares: state.shares
      });
    }
    if (!forceRemote && liveCache[key]) {
      return Promise.resolve({
        live: true,
        pass: liveCache[key].pass,
        shares: liveCache[key].shares
      });
    }
    var payload = { a: 'list', b: cfg.slug, pass_id: live.passId };
    if (live.ownerToken) payload.owner_token = live.ownerToken;
    else if (live.tg) payload.tg = live.tg;
    return apiPost(live.apiBase, payload).then(function (data) {
      if (data && data.ok && data.pass) {
        liveCache[key] = { pass: data.pass, shares: Array.isArray(data.shares) ? data.shares : [] };
        return { live: true, pass: liveCache[key].pass, shares: liveCache[key].shares };
      }
      return { live: true, pass: null, shares: [], error: (data && data.error) || 'network' };
    });
  }

  function doAction(cfg, action, extra) {
    var live = getLiveConfig(cfg);
    if (!live.enabled) {
      if (action === 'create') return demoCreate(cfg);
      if (action === 'preview') return demoPreview(cfg, extra.code);
      if (action === 'redeem') return demoRedeem(cfg, extra.code);
      if (action === 'revoke') return demoRevoke(cfg, extra.share_id);
      return demoList(cfg);
    }
    var payload = Object.assign({ a: action, b: cfg.slug }, extra || {});
    if (action === 'create' || action === 'revoke' || action === 'list') {
      payload.pass_id = live.passId;
      if (live.ownerToken) payload.owner_token = live.ownerToken;
      else if (live.tg) payload.tg = live.tg;
      else return Promise.resolve({ ok: false, error: 'auth_required' });
    }
    if (action === 'redeem' && live.tg && !payload.tg) payload.tg = live.tg;
    return apiPost(live.apiBase, payload);
  }

  function renderInto(container, cfg, model) {
    var key = cfg.storageKey || ('av-pass-v1-' + (cfg.slug || 'classic'));
    var fState = getFriendState(key);
    var st = getStatus(key);
    var oneTime = transientCodes[key] || null;
    if (model.live && model.error && !model.pass) {
      root.appendChild(el('p', 'ps-feedback is-err', errText(model.error)));
      root.appendChild(el('p', 'ps-honest', 'Не вдалося завантажити дані абонемента з сервера.'));
      container.appendChild(root);
      return;
    }

    var pass = model.pass || defaultDemoState(cfg).pass;
    var shares = Array.isArray(model.shares) ? model.shares : [];
    var activeShares = shares.filter(function (s) { return s.status === 'active'; });

    while (container.firstChild) container.removeChild(container.firstChild);

    var root = el('div', 'ps-card');
    root.setAttribute('data-pass-share', cfg.slug || 'classic');
    root.setAttribute('data-pass-mode', model.live ? 'live' : 'demo');

    /* Head row */
    var head = el('div', 'ps-head');
    var titleWrap = el('h4', 'ps-title');
    titleWrap.appendChild(makeSvg([
      { tag: 'rect', x: '3', y: '6', width: '18', height: '12', rx: '2' },
      { d: 'M3 10h18M7 14h4' }
    ], 15));
    titleWrap.appendChild(el('span', '', 'Клубний абонемент'));
    head.appendChild(titleWrap);
    head.appendChild(el('span', 'ps-badge', model.live ? 'Онлайн' : 'Демо-режим'));
    root.appendChild(head);

    /* Balance row */
    var rem = Number(pass.remaining_visits) || 0;
    var resv = Number(pass.reserved_visits) || 0;
    var total = Math.max(1, Number(pass.total_visits) || 5);
    var used = Math.max(0, total - rem - resv);

    var balRow = el('div', 'ps-bal-row');
    var bal = el('div', 'ps-balance');
    bal.setAttribute('data-ps-balance', String(rem) + '/' + String(total));
    bal.textContent = 'Залишилось ' + rem + ' з ' + total + ' візитів';
    balRow.appendChild(bal);
    if (resv > 0) {
      var resBadge = el('span', 'ps-reserved-pill', 'У резерві: ' + resv);
      resBadge.setAttribute('data-ps-reserved', String(resv));
      balRow.appendChild(resBadge);
    }
    root.appendChild(balRow);

    /* 5-visit progress bar */
    var segs = el('div', 'ps-segs');
    segs.setAttribute('aria-hidden', 'true');
    for (var i = 0; i < total; i++) {
      var cls = 'ps-seg';
      if (i < rem) cls += ' is-left';
      else if (i < rem + resv) cls += ' is-reserved';
      segs.appendChild(el('span', cls));
    }
    root.appendChild(segs);

    var meta = el('div', 'ps-seg-labels');
    meta.appendChild(el('span', '', rem + ' доступно' + (resv > 0 ? ' · ' + resv + ' у резерві' : '')));
    meta.appendChild(el('span', '', used + ' використано'));
    root.appendChild(meta);

    /* Primary share action */
    var actions = el('div', 'ps-actions');
    var shareBtn = el('button', 'ps-btn ps-btn-accent', 'Поділитись 1 візитом');
    shareBtn.type = 'button';
    shareBtn.disabled = rem < 1;
    shareBtn.setAttribute('data-ps-create', '1');
    shareBtn.insertBefore(makeSvg([
      { d: 'M4 12v6a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-6' },
      { d: 'M12 3v12M8 7l4-4 4 4' }
    ], 15), shareBtn.firstChild);
    actions.appendChild(shareBtn);

    if (!model.live && rem === 0 && resv === 0) {
      var resetBtn = el('button', 'ps-btn ps-btn-ghost', 'Скинути демо (3 з 5)');
      resetBtn.type = 'button';
      resetBtn.setAttribute('data-ps-reset', '1');
      actions.appendChild(resetBtn);
    }
    root.appendChild(actions);

    /* One-time code display (in memory only) */
    if (oneTime && oneTime.code) {
      var ot = el('div', 'ps-onetime');
      ot.setAttribute('data-ps-onetime', '1');
      var otTop = el('div', 'ps-onetime-top');
      otTop.appendChild(el('span', 'ps-onetime-lbl', 'Одноразовий код візиту'));
      var otCode = el('strong', 'ps-code', oneTime.code);
      otCode.setAttribute('data-ps-code', oneTime.code);
      otTop.appendChild(otCode);
      ot.appendChild(otTop);

      ot.appendChild(el('p', 'ps-note', 'Код показується один раз. Передайте його другу без реєстрації.'));

      var otBtns = el('div', 'ps-onetime-acts');
      var copyBtn = el('button', 'ps-btn ps-btn-accent', 'Копіювати код');
      copyBtn.type = 'button';
      copyBtn.setAttribute('data-ps-copy', oneTime.code);
      otBtns.appendChild(copyBtn);

      var hideBtn = el('button', 'ps-btn ps-btn-ghost', 'Приховати');
      hideBtn.type = 'button';
      hideBtn.setAttribute('data-ps-hide', '1');
      otBtns.appendChild(hideBtn);
      ot.appendChild(otBtns);
      root.appendChild(ot);
    }

    /* Active shares list (only masked code_hint) */
    if (activeShares.length) {
      var listWrap = el('div', 'ps-shares');
      listWrap.appendChild(el('div', 'ps-subhead', 'Активні коди (' + activeShares.length + ')'));
      activeShares.forEach(function (sh) {
        var row = el('div', 'ps-share-row');
        row.setAttribute('data-ps-share-id', String(sh.id));
        var info = el('div', 'ps-share-info');
        var hintEl = el('span', 'ps-hint', sh.code_hint || '\u2022\u2022\u2022\u2022-\u2022\u2022\u2022\u2022');
        hintEl.setAttribute('data-ps-hint', sh.code_hint || '');
        info.appendChild(hintEl);
        var expTxt = formatExpiry(sh.expires_at);
        if (expTxt) info.appendChild(el('span', 'ps-exp', 'До ' + expTxt));
        row.appendChild(info);

        var revBtn = el('button', 'ps-btn ps-btn-ghost ps-btn-revoke', 'Відкликати');
        revBtn.type = 'button';
        revBtn.setAttribute('data-ps-revoke', String(sh.id));
        row.appendChild(revBtn);
        listWrap.appendChild(row);
      });
      root.appendChild(listWrap);
    }

    /* Friend redemption toggle */
    var friendWrap = el('div', 'ps-friend');
    var toggleBtn = el('button', 'ps-friend-toggle', 'Маю код візиту');
    toggleBtn.type = 'button';
    toggleBtn.setAttribute('aria-expanded', fState.open ? 'true' : 'false');
    toggleBtn.setAttribute('data-ps-friend-toggle', '1');
    toggleBtn.appendChild(makeSvg([
      { d: fState.open ? 'M6 15l6-6 6 6' : 'M6 9l6 6 6-6' }
    ], 15));
    friendWrap.appendChild(toggleBtn);

    if (fState.open) {
      var panel = el('div', 'ps-friend-body');
      var inputId = 'psCode_' + (cfg.slug || 'classic');
      var label = el('label', 'ps-label', 'Код від друга (формат XXXX-XXXX)');
      label.setAttribute('for', inputId);
      panel.appendChild(label);

      var input = el('input', 'ps-input');
      input.id = inputId;
      input.type = 'text';
      input.value = fState.input || '';
      input.placeholder = 'ABCD-2345';
      input.maxLength = 16;
      input.autocomplete = 'off';
      input.setAttribute('autocapitalize', 'characters');
      input.spellcheck = false;
      input.setAttribute('data-ps-input', '1');
      panel.appendChild(input);

      var step1Row = el('div', 'ps-friend-acts');
      var previewBtn = el('button', 'ps-btn ps-btn-ghost', 'Перевірити код');
      previewBtn.type = 'button';
      previewBtn.setAttribute('data-ps-preview', '1');
      step1Row.appendChild(previewBtn);
      panel.appendChild(step1Row);

      if (fState.error) {
        var errEl = el('p', 'ps-feedback is-err', fState.error);
        errEl.setAttribute('role', 'alert');
        panel.appendChild(errEl);
      }

      if (fState.preview) {
        var pv = fState.preview;
        var pvBox = el('div', 'ps-preview');
        pvBox.setAttribute('data-ps-preview-box', '1');

        var pvRows = [
          ['Заклад', pv.business_title || cfg.bizTitle || ''],
          ['Послуга', pv.service_name || cfg.serviceName || ''],
          ['Термін дії', formatExpiry(pv.expires_at) || '72 год'],
          ['Статус', statusLabelUk(pv.status)]
        ];
        pvRows.forEach(function (pair) {
          var line = el('div', 'ps-preview-row');
          line.appendChild(el('span', '', pair[0]));
          line.appendChild(el('strong', '', pair[1]));
          pvBox.appendChild(line);
        });

        if (pv.status === 'active') {
          var redeemBtn = el('button', 'ps-btn ps-btn-accent ps-btn-full', 'Підтвердити 1 візит');
          redeemBtn.type = 'button';
          redeemBtn.setAttribute('data-ps-redeem', '1');
          pvBox.appendChild(redeemBtn);
        } else {
          pvBox.appendChild(el('p', 'ps-note', errText(pv.status === 'redeemed' ? 'code_already_redeemed' : pv.status === 'revoked' ? 'code_revoked' : 'code_expired')));
        }
        panel.appendChild(pvBox);
      }

      if (fState.msg) {
        var okEl = el('p', 'ps-feedback is-ok', fState.msg);
        okEl.setAttribute('role', 'status');
        panel.appendChild(okEl);
      }
      friendWrap.appendChild(panel);
    }
    root.appendChild(friendWrap);

    /* Status line */
    if (st.text) {
      var stEl = el('p', 'ps-feedback ' + (st.kind === 'err' ? 'is-err' : st.kind === 'ok' ? 'is-ok' : ''), st.text);
      stEl.setAttribute('role', st.kind === 'err' ? 'alert' : 'status');
      stEl.setAttribute('aria-live', 'polite');
      root.appendChild(stEl);
    }

    /* Honest mode note */
    root.appendChild(el('p', 'ps-honest', model.live
      ? 'Працює через захищений сервер запису · код не зберігається у відкритому вигляді.'
      : 'Демо-режим абонемента · живий бекенд підключається на точці'));

    container.appendChild(root);

    /* Wire handlers directly on created nodes (zero global collisions). */
    shareBtn.addEventListener('click', function () {
      shareBtn.disabled = true;
      setStatus(key, '', '');
      doAction(cfg, 'create', {}).then(function (res) {
        if (!res || !res.ok) {
          setStatus(key, errText(res && res.error), 'err');
          rerender(container, cfg, true);
          return;
        }
        transientCodes[key] = {
          share_id: res.share_id,
          code: res.code,
          code_hint: res.code_hint,
          expires_at: res.expires_at
        };
        setStatus(key, '1 візит зарезервовано. Скопіюйте код нижче.', 'ok');
        emitTrack(cfg, 'pass_share_create');
        if (cfg && typeof cfg.onChange === 'function') cfg.onChange(res);
        rerender(container, cfg, true);
      });
    });

    if (!model.live && rem === 0 && resv === 0) {
      var rb = root.querySelector('[data-ps-reset]');
      if (rb) {
        rb.addEventListener('click', function () {
          clearTransient(key);
          demoReset(cfg);
          fState.preview = null;
          fState.error = '';
          fState.msg = '';
          setStatus(key, 'Демо-абонемент скинуто до 3 з 5 візитів.', 'ok');
          rerender(container, cfg, false);
        });
      }
    }

    if (oneTime && oneTime.code) {
      var cb = root.querySelector('[data-ps-copy]');
      if (cb) {
        cb.addEventListener('click', function () {
          copyText(oneTime.code).then(function (ok) {
            setStatus(key, ok ? 'Код скопійовано. Передайте його другу.' : 'Не вдалося скопіювати. Виділіть код вручну.', ok ? 'ok' : 'err');
            emitTrack(cfg, 'pass_share_copy');
            rerender(container, cfg, false);
          });
        });
      }
      var hb = root.querySelector('[data-ps-hide]');
      if (hb) {
        hb.addEventListener('click', function () {
          clearTransient(key);
          setStatus(key, 'Одноразовий код приховано. У списку лишилась лише маска.', '');
          rerender(container, cfg, false);
        });
      }
    }

    root.querySelectorAll('[data-ps-revoke]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var sid = Number(btn.getAttribute('data-ps-revoke'));
        btn.disabled = true;
        doAction(cfg, 'revoke', { share_id: sid }).then(function (res) {
          if (!res || !res.ok) {
            setStatus(key, errText(res && res.error), 'err');
            rerender(container, cfg, true);
            return;
          }
          if (transientCodes[key] && Number(transientCodes[key].share_id) === sid) {
            clearTransient(key);
          }
          setStatus(key, 'Код відкликано. 1 візит повернуто на баланс.', 'ok');
          emitTrack(cfg, 'pass_share_revoke');
          if (cfg && typeof cfg.onChange === 'function') cfg.onChange(res);
          rerender(container, cfg, true);
        });
      });
    });

    toggleBtn.addEventListener('click', function () {
      fState.open = !fState.open;
      fState.error = '';
      fState.msg = '';
      rerender(container, cfg, false);
      if (fState.open) {
        var nextInput = container.querySelector('[data-ps-input]');
        if (nextInput) nextInput.focus();
      }
    });

    if (fState.open) {
      var inp = root.querySelector('[data-ps-input]');
      if (inp) {
        inp.addEventListener('input', function () {
          var formatted = formatInputDraft(inp.value);
          if (inp.value !== formatted) inp.value = formatted;
          fState.input = formatted;
          fState.error = '';
          fState.msg = '';
          if (fState.preview) fState.preview = null;
        });
      }

      var pvBtn = root.querySelector('[data-ps-preview]');
      if (pvBtn) {
        pvBtn.addEventListener('click', function () {
          var norm = normalizeCode(fState.input);
          if (!norm) {
            fState.preview = null;
            fState.msg = '';
            fState.error = ERR_TEXT.code_invalid;
            rerender(container, cfg, false);
            return;
          }
          fState.input = norm;
          fState.error = '';
          fState.msg = '';
          pvBtn.disabled = true;
          doAction(cfg, 'preview', { code: norm }).then(function (res) {
            emitTrack(cfg, 'pass_share_preview');
            if (!res || !res.ok) {
              fState.preview = null;
              fState.error = errText(res && res.error);
              rerender(container, cfg, false);
              return;
            }
            fState.preview = res;
            rerender(container, cfg, false);
          });
        });
      }

      var rdBtn = root.querySelector('[data-ps-redeem]');
      if (rdBtn) {
        rdBtn.addEventListener('click', function () {
          var norm = normalizeCode(fState.input);
          if (!norm) {
            fState.error = ERR_TEXT.code_invalid;
            rerender(container, cfg, false);
            return;
          }
          rdBtn.disabled = true;
          fState.error = '';
          doAction(cfg, 'redeem', { code: norm }).then(function (res) {
            emitTrack(cfg, 'pass_share_redeem');
            if (!res || !res.ok) {
              fState.preview = null;
              fState.error = errText(res && res.error);
              rerender(container, cfg, true);
              return;
            }
            if (transientCodes[key] && transientCodes[key].code === norm) {
              clearTransient(key);
            }
            fState.preview = null;
            fState.msg = 'Готово! 1 візит списано (' + res.remaining_visits + ' з ' + res.total_visits + ').';
            setStatus(key, 'Візит за кодом підтверджено.', 'ok');
            if (cfg && typeof cfg.onChange === 'function') cfg.onChange(res);
            rerender(container, cfg, true);
          });
        });
      }
    }
  }

  function rerender(container, cfg, forceRemote) {
    if (!container || !document.body.contains(container)) return;
    loadModel(cfg, Boolean(forceRemote)).then(function (model) {
      if (!document.body.contains(container)) return;
      renderInto(container, cfg, model);
    });
  }

  function mount(container, cfg) {
    if (!container) return;
    var conf = Object.assign({
      slug: 'classic',
      variant: 'barber',
      bizTitle: 'Канон',
      serviceId: 'cut',
      serviceName: 'Чоловіча стрижка',
      storageKey: 'kanon-pass-v1'
    }, cfg || {});
    var key = conf.storageKey;
    var live = getLiveConfig(conf);
    if (!live.enabled) {
      /* Synchronous first paint for zero layout shift in static demo mode. */
      var state = readDemoState(conf);
      renderInto(container, conf, { live: false, pass: state.pass, shares: state.shares });
      return;
    }
    rerender(container, conf, true);
  }

  window.avPassShare = {
    ALPHABET: ALPHABET,
    mount: mount,
    generateCode: generateCode,
    normalizeCode: normalizeCode,
    maskCode: maskCode,
    clearTransient: clearTransient
  };
})();
