/* Avenue Digital v5: privacy-safe analytics buffer (avTrack) + UTM forwarding.
   Zero external trackers, zero PII (phones/names stripped), safe in private mode and file://. */
(function () {
  'use strict';

  var BUF_KEY = 'av_track_buf_v1';
  var UTM_KEY = 'av_utm_v1';
  var MAX_EVENTS = 60;
  var UTM_KEYS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term'];
  var prevTrack = (typeof window.avTrack === 'function') ? window.avTrack : null;
  var memBuf = [];

  function readStorage(store, key) {
    try { return store ? store.getItem(key) : null; } catch (e) { return null; }
  }
  function writeStorage(store, key, val) {
    try { if (store) store.setItem(key, val); } catch (e) {}
  }

  function safeParam(raw, maxLen) {
    var limit = maxLen || 40;
    var s = String(raw == null ? '' : raw);
    s = s.replace(/[\u0000-\u001F\u007F]/g, ' ').replace(/\s+/g, ' ').trim();
    if (s.length > limit) s = s.slice(0, limit).trim();
    return s;
  }

  function safeEventName(raw) {
    var s = String(raw == null ? '' : raw).toLowerCase().replace(/[^a-z0-9_.:-]/g, '_').replace(/_+/g, '_').replace(/^_|_$/g, '');
    return s.slice(0, 48) || 'event';
  }

  function safeValue(raw) {
    if (raw === undefined || raw === null || raw === '') return '';
    var s = String(raw).replace(/[\u0000-\u001F\u007F]/g, ' ').replace(/\s+/g, ' ').trim();
    if (!s) return '';
    /* Strip accidental PII patterns: emails, @handles, or phone-like sequences (>= 7 digits). */
    if (/@/.test(s) || /(?:\d[\s\-().]*){7,}/.test(s)) return '[redacted]';
    return s.slice(0, 40);
  }

  function safeUtmVal(raw) {
    var s = String(raw == null ? '' : raw).trim().slice(0, 64);
    s = s.replace(/[^a-zA-Z0-9\u0400-\u04FF_.,\-]/g, '');
    return s;
  }

  function captureUtm() {
    var stored = {};
    var rawPrev = readStorage(window.sessionStorage, UTM_KEY);
    if (rawPrev) {
      try {
        var parsed = JSON.parse(rawPrev);
        if (parsed && typeof parsed === 'object') {
          UTM_KEYS.forEach(function (k) {
            var v = safeUtmVal(parsed[k]);
            if (v) stored[k] = v;
          });
        }
      } catch (e) {}
    }

    var q = null;
    try { q = new URLSearchParams(location.search); } catch (e) {}
    var changed = false;
    if (q) {
      UTM_KEYS.forEach(function (k) {
        if (!q.has(k)) return;
        var v = safeUtmVal(q.get(k));
        if (v) { stored[k] = v; changed = true; }
      });
    }
    if (changed) {
      writeStorage(window.sessionStorage, UTM_KEY, JSON.stringify(stored));
    }
    return stored;
  }

  var activeUtm = captureUtm();
  getPartnerCode();

  function getPartnerCode() {
    var p = '';
    try {
      var q = new URLSearchParams(location.search);
      p = safeUtmVal(q.get('p') || '');
      if (p) writeStorage(window.localStorage, 'zp_p', p);
      else p = safeUtmVal(readStorage(window.localStorage, 'zp_p') || '');
    } catch (e) {}
    return p;
  }

  function loadBuf() {
    var raw = readStorage(window.localStorage, BUF_KEY);
    if (!raw) return memBuf.slice();
    try {
      var arr = JSON.parse(raw);
      if (Array.isArray(arr)) {
        memBuf = arr.slice(-MAX_EVENTS);
        return memBuf.slice();
      }
    } catch (e) {}
    return memBuf.slice();
  }

  function pageTag() {
    var p = (location.pathname || '/').replace(/index\.html$/, '');
    if (/\/audit\/?$/.test(p)) return 'audit';
    var bm = p.match(/\/demo\/barbershop\/([a-z0-9-]+)\/?$/);
    if (bm) return 'demo_' + bm[1];
    if (/\/demo\/barbershop\/?$/.test(p)) return 'barber_catalog';
    var dm = p.match(/\/demo\/detailing\/([a-z0-9-]+)\/?$/);
    if (dm) return 'demo_' + dm[1];
    if (/\/demo\/detailing\/?$/.test(p)) return 'detailing_catalog';
    if (/\/demo\/?/.test(p)) return 'demo';
    if (/\/partners\/?$/.test(p)) return 'partners';
    if (/\/oferta\/?$/.test(p)) return 'oferta';
    if (/\/privacy\/?$/.test(p)) return 'privacy';
    return 'home';
  }

  function avTrack(name, val) {
    var evName = safeEventName(name);
    var evVal = safeValue(val);
    var now = Date.now();
    var entry = {
      event: evName,
      page: pageTag(),
      ts: now
    };
    if (evVal !== '') entry.val = evVal;

    var buf = loadBuf();
    buf.push(entry);
    if (buf.length > MAX_EVENTS) buf = buf.slice(-MAX_EVENTS);
    memBuf = buf;
    writeStorage(window.localStorage, BUF_KEY, JSON.stringify(buf));
    window.__avEvents = buf;

    if (Array.isArray(window.dataLayer)) {
      try {
        window.dataLayer.push({
          event: 'av_track',
          av_event: evName,
          av_page: entry.page,
          av_val: evVal || undefined
        });
      } catch (e) {}
    }

    try {
      window.dispatchEvent(new CustomEvent('av:track', { detail: entry }));
    } catch (e) {}

    if (prevTrack && prevTrack !== avTrack) {
      try { prevTrack(evName, evVal || undefined); } catch (e) {}
    }
    return entry;
  }

  function buildUrl(baseHref, extraParams) {
    var raw = String(baseHref == null ? '' : baseHref).trim();
    if (!raw || /^\s*(javascript|data|vbscript):/i.test(raw)) return '#';

    var hashIdx = raw.indexOf('#');
    var hash = hashIdx >= 0 ? raw.slice(hashIdx) : '';
    var beforeHash = hashIdx >= 0 ? raw.slice(0, hashIdx) : raw;
    var qIdx = beforeHash.indexOf('?');
    var pathPart = qIdx >= 0 ? beforeHash.slice(0, qIdx) : beforeHash;
    var params = new URLSearchParams(qIdx >= 0 ? beforeHash.slice(qIdx + 1) : '');

    if (extraParams && typeof extraParams === 'object') {
      Object.keys(extraParams).forEach(function (k) {
        var v = extraParams[k];
        if (v === null || v === undefined || v === '') params.delete(k);
        else params.set(k, safeParam(v, k === 'brand' || k === 'b' ? 48 : k === 'city' ? 36 : 48));
      });
    }

    UTM_KEYS.forEach(function (k) {
      if (activeUtm[k] && !params.has(k)) params.set(k, activeUtm[k]);
    });

    var partner = getPartnerCode();
    if (partner && !params.has('p')) params.set('p', partner);

    var qs = params.toString();
    return pathPart + (qs ? '?' + qs : '') + hash;
  }

  function getUtm() {
    var copy = {};
    UTM_KEYS.forEach(function (k) { if (activeUtm[k]) copy[k] = activeUtm[k]; });
    return copy;
  }

  function getEvents() {
    return loadBuf();
  }

  function bindGlobalClicks() {
    document.addEventListener('click', function (e) {
      var target = e.target;
      if (!target || !target.closest) return;
      var el = target.closest('[data-av-track]');
      if (!el) return;
      avTrack(el.getAttribute('data-av-track'), el.getAttribute('data-av-val') || '');
    }, true);
  }

  window.__avEvents = loadBuf();
  window.avTrack = avTrack;
  window.avSafeParam = safeParam;
  window.avBuildUrl = buildUrl;
  window.avGetUtm = getUtm;
  window.avGetEvents = getEvents;

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bindGlobalClicks);
  } else {
    bindGlobalClicks();
  }
})();
