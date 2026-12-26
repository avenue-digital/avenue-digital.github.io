// Спільне для демо-сайтів Avenue: вікно запису, живий вільний час з API, поява блоків, підпис студії.
// Кожен сайт підключає цей файл і викликає AV.init({ v: "barber", name: "Борода і Ко" }).
(function () {
  var API = "https://ykhvfjbolifnpstftpzk.supabase.co/functions/v1/zapys-api";
  var RM = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var WD = ["неділю", "понеділок", "вівторок", "середу", "четвер", "п'ятницю", "суботу"];
  var MON = ["січня", "лютого", "березня", "квітня", "травня", "червня", "липня", "серпня", "вересня", "жовтня", "листопада", "грудня"];
  var TODAY = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Kiev", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
  var cfg = {}, cache = {};

  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function fm(m) { return ("0" + Math.floor(m / 60)).slice(-2) + ":" + ("0" + (m % 60)).slice(-2); }
  function tomorrow() { var d = new Date(TODAY + "T12:00:00Z"); d.setUTCDate(d.getUTCDate() + 1); return d.toISOString().slice(0, 10); }
  // «сьогодні о 15:30», «завтра о 10:00», «у суботу, 29 листопада, о 11:00»
  function when(day, start) {
    if (day === TODAY) return "сьогодні о " + fm(start);
    if (day === tomorrow()) return "завтра о " + fm(start);
    var p = day.split("-").map(Number), d = new Date(Date.UTC(p[0], p[1] - 1, p[2]));
    return "у " + WD[d.getUTCDay()] + ", " + p[2] + " " + MON[p[1] - 1] + ", о " + fm(start);
  }
  // Найближче вільне вікно послуги (і майстра): перший день і перший час, які віддає API запису.
  function nextFree(svc, m) {
    var k = svc + "|" + (m || "*");
    if (!cache[k]) cache[k] = fetch(API, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ a: "slots", b: "demo", v: cfg.v, svc: svc, m: m || "*", tg: "" }) })
      .then(function (r) { return r.json(); })
      .then(function (j) { var d = j && j.days && j.days[0]; return d && d.s && d.s.length ? { day: d.d, start: d.s[0], text: when(d.d, d.s[0]), count: d.s.length } : null; })
      .catch(function () { return null; });
    return cache[k];
  }
  // <span data-free="b_cut" data-m="b_andr">…</span> → «сьогодні о 15:30». Без відповіді API лишається запасний текст.
  function fillFree(root) {
    [].forEach.call((root || document).querySelectorAll("[data-free]"), function (el) {
      nextFree(el.dataset.free, el.dataset.m).then(function (x) {
        if (!x) return;
        el.textContent = (el.dataset.pre || "") + x.text;
        el.classList.add("is-live");
      });
    });
  }

  // Безпечний міст палітри для модалки і iframe запису (працює з будь-якими майбутніми темами).
  var DLG_VARS = ["--av-dlg-bg", "--av-dlg-hdr", "--av-dlg-ink", "--av-dlg-line", "--av-dlg-btn", "--av-dlg-btn-line", "--av-dlg-acc", "--av-dlg-scrim", "--av-dlg-font", "--av-dlg-r", "--av-dlg-btn-r"];
  function safeCssVal(v) {
    if (typeof v !== "string") return "";
    var s = v.trim();
    if (!s || s.length > 360) return "";
    if (/[;{}<>\\]|url\s*\(|expression\s*\(|javascript:/i.test(s)) return "";
    return s;
  }
  function sanitizePalette(p) {
    if (!p || typeof p !== "object") return null;
    var keys = ["bg", "bgGrad", "card", "card2", "text", "mute", "acc", "acct", "accInk", "accBorder", "ctaBg", "ctaInk", "soft", "line", "lineStrong", "ok", "okSoft", "err", "hdrBg", "barBg", "btnBg", "btnLine", "scrim", "colorScheme", "font", "fontDisplay", "fontText", "r", "btnR"];
    var out = {}, has = false;
    for (var i = 0; i < keys.length; i++) {
      var val = safeCssVal(p[keys[i]]);
      if (val) { out[keys[i]] = val; has = true; }
    }
    return has ? out : null;
  }
  function normTheme(raw) {
    var val = typeof raw === "function" ? raw() : raw;
    if (val === "silk") val = "sapphire";
    return typeof val === "string" && /^[a-z0-9_-]{1,32}$/i.test(val) ? val : "";
  }
  function resolvePalette(opts) {
    var raw = (opts && opts.palette !== undefined) ? opts.palette : cfg.palette;
    return sanitizePalette(typeof raw === "function" ? raw() : raw);
  }
  function applyDlgPalette(d, th, pal) {
    if (th) d.setAttribute("data-theme", th); else d.removeAttribute("data-theme");
    DLG_VARS.forEach(function (k) { d.style.removeProperty(k); });
    if (!pal) return;
    var map = {
      "--av-dlg-bg": pal.bg,
      "--av-dlg-hdr": pal.hdrBg || pal.bg,
      "--av-dlg-ink": pal.text,
      "--av-dlg-line": pal.line,
      "--av-dlg-btn": pal.btnBg || pal.card2 || pal.card,
      "--av-dlg-btn-line": pal.btnLine || pal.lineStrong || pal.line,
      "--av-dlg-acc": pal.acc,
      "--av-dlg-scrim": pal.scrim,
      "--av-dlg-font": pal.font || pal.fontDisplay,
      "--av-dlg-r": pal.r,
      "--av-dlg-btn-r": pal.btnR
    };
    for (var k in map) if (map[k]) d.style.setProperty(k, map[k]);
  }

  var openBookFn = function () {};

  // Вікно запису: сторінка запису Avenue в режимі embed. На телефоні виїжджає знизу на весь екран.
  function dialog() {
    var d = document.createElement("dialog");
    d.className = "av-dlg"; d.setAttribute("aria-label", "Онлайн-запис"); d.setAttribute("tabindex", "-1");
    d.innerHTML = '<div class="av-dlg-h"><span class="av-dlg-t" tabindex="-1">Онлайн-запис</span><button class="av-dlg-x" type="button" aria-label="Закрити"><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg></button></div><iframe title="Онлайн-запис"></iframe>';
    document.body.appendChild(d);
    var fr = d.querySelector("iframe"), t = d.querySelector(".av-dlg-t"), readyTimer = 0, pendingMsg = null;
    function sendPalette() {
      if (!pendingMsg || !fr.contentWindow) return;
      try { fr.contentWindow.postMessage(pendingMsg, location.origin); } catch (e) {}
    }
    fr.addEventListener("load", function () {
      if (fr.getAttribute("src") && fr.getAttribute("src") !== "about:blank") {
        if (readyTimer) { clearTimeout(readyTimer); readyTimer = 0; }
        sendPalette();
        fr.classList.add("is-ready");
      }
    });
    window.addEventListener("message", function (e) {
      if (e.origin !== location.origin || e.source !== fr.contentWindow) return;
      if (e.data && e.data.type === "av-palette-ready") sendPalette();
    });
    function close() {
      if (readyTimer) { clearTimeout(readyTimer); readyTimer = 0; }
      pendingMsg = null;
      d.classList.remove("on");
      setTimeout(function () {
        d.close();
        fr.classList.remove("is-ready");
        fr.setAttribute("src", "about:blank");
      }, RM ? 0 : 280);
    }
    openBookFn = function (opts) {
      opts = opts || {};
      var svc = opts.svc || "", m = opts.m || "";
      var date = /^\d{4}-\d{2}-\d{2}$/.test(opts.date || "") ? opts.date : "";
      var slot = /^\d{2}:\d{2}$/.test(opts.slot || "") ? opts.slot : "";
      var addons = "";
      if (cfg.v === "barber" && opts.addons) {
        var rawAdd = Array.isArray(opts.addons) ? opts.addons : String(opts.addons).split(",");
        addons = rawAdd.map(function (x) { return String(x || "").trim(); }).filter(function (x) { return /^(wax|grey|towel)$/.test(x); }).join(",");
      }
      var th = normTheme(opts.theme !== undefined ? opts.theme : cfg.theme);
      var pal = resolvePalette(opts);
      var src = (cfg.root || "../../") + "book/?v=" + cfg.v + "&embed=1" +
        (svc ? "&svc=" + encodeURIComponent(svc) : "") +
        (m ? "&m=" + encodeURIComponent(m) : "") +
        (date ? "&date=" + encodeURIComponent(date) : "") +
        (slot ? "&slot=" + encodeURIComponent(slot) : "") +
        (addons ? "&addons=" + encodeURIComponent(addons) : "") +
        (th ? "&theme=" + encodeURIComponent(th) : "") +
        (!th && cfg.acc ? "&acc=" + cfg.acc + "&font=" + encodeURIComponent(cfg.font || "") + (cfg.bg ? "&bg=" + cfg.bg : "") : (th && cfg.font ? "&font=" + encodeURIComponent(cfg.font) : "")) +
        (cfg.bn ? "&bn=" + encodeURIComponent(cfg.name) : "") +
        (cfg.ds ? "&ds=" + cfg.ds : "");
      if (!d.showModal) { location.href = src.replace("&embed=1", ""); return; }
      applyDlgPalette(d, th, pal);
      pendingMsg = (th || pal) ? { type: "av-palette", theme: th, palette: pal } : null;
      fr.classList.remove("is-ready");
      if (readyTimer) clearTimeout(readyTimer);
      readyTimer = setTimeout(function () { sendPalette(); fr.classList.add("is-ready"); }, 500);
      fr.src = src;
      t.textContent = opts.title || "Запис · " + cfg.name;
      d.showModal();
      t.focus({ preventScroll: true });
      requestAnimationFrame(function () { d.classList.add("on"); });
    };
    d.querySelector(".av-dlg-x").addEventListener("click", close);
    d.addEventListener("click", function (e) { if (e.target === d) close(); });
    d.addEventListener("cancel", function (e) { e.preventDefault(); close(); });
    document.addEventListener("click", function (e) {
      var b = e.target.closest("[data-book]"); if (!b) return;
      e.preventDefault();
      var svc = b.dataset.book || "";
      openBookFn({
        svc: svc,
        m: b.dataset.m || "",
        date: b.dataset.date || "",
        slot: b.dataset.slot || "",
        addons: cfg.v === "barber" ? (b.dataset.addons || "") : "",
        title: b.dataset.title || (svc && b.dataset.name) || ""
      });
    });
  }

  // Поява блоків: .rv отримує .in, коли потрапляє в кадр. Без IntersectionObserver або з reduced motion усе видно одразу.
  function reveal() {
    var els = document.querySelectorAll(".rv");
    if (!("IntersectionObserver" in window) || RM) { [].forEach.call(els, function (el) { el.classList.add("in"); }); return; }
    var io = new IntersectionObserver(function (es) { es.forEach(function (x) { if (x.isIntersecting) { x.target.classList.add("in"); io.unobserve(x.target); } }); }, { threshold: 0.14, rootMargin: "0px 0px -6% 0px" });
    [].forEach.call(els, function (el) { io.observe(el); });
  }

  // Стрічка, яку на комп'ютері можна тягнути мишею.
  function drag(el) {
    if (!el) return; var sx = 0, sl = 0, down = false, moved = false;
    el.addEventListener("pointerdown", function (e) { if (e.pointerType !== "mouse") return; down = true; moved = false; sx = e.clientX; sl = el.scrollLeft; el.style.scrollSnapType = "none"; el.classList.add("grab"); });
    addEventListener("pointermove", function (e) { if (!down) return; if (Math.abs(e.clientX - sx) > 4) moved = true; el.scrollLeft = sl - (e.clientX - sx); });
    addEventListener("pointerup", function () { if (!down) return; down = false; el.style.scrollSnapType = ""; el.classList.remove("grab"); });
    el.addEventListener("click", function (e) { if (moved) { e.preventDefault(); e.stopPropagation(); } }, true);
  }

  // Підпис студії: маленька пігулка в кутку замість плашки «демо» на весь екран. Закривається.
  function credit() {
    try { if (sessionStorage.getItem("av-credit") === "0") return; } catch (e) {}
    var a = document.createElement("div");
    a.className = "av-credit";
    a.innerHTML = '<a href="' + (cfg.root || "../../") + '?s=' + cfg.v + (cfg.ds ? '&ds=' + cfg.ds : '') + '#sites"><b translate="no">Avenue</b><span>Демо-сайт. Хочу такий</span></a><button type="button" aria-label="Сховати">×</button>';
    a.querySelector("button").addEventListener("click", function () { a.remove(); try { sessionStorage.setItem("av-credit", "0"); } catch (e) {} });
    document.body.appendChild(a);
  }

  // Персональне демо для ліда: ?name=Назва&city=Львів підміняє назву і місто в тексті сторінки.
  // Тільки текстові вузли, тому чужий текст із посилання не стане розміткою.
  var CITY = {
    "Дніпро": ["Дніпрі", "Дніпра"], "Київ": ["Києві", "Києва"], "Львів": ["Львові", "Львова"], "Вінниця": ["Вінниці", "Вінниці"],
    "Одеса": ["Одесі", "Одеси"], "Харків": ["Харкові", "Харкова"], "Запоріжжя": ["Запоріжжі", "Запоріжжя"],
    "Івано-Франківськ": ["Івано-Франківську", "Івано-Франківська"], "Тернопіль": ["Тернополі", "Тернополя"],
    "Луцьк": ["Луцьку", "Луцька"], "Рівне": ["Рівному", "Рівного"], "Полтава": ["Полтаві", "Полтави"], "Черкаси": ["Черкасах", "Черкас"]
  };
  function personalize() {
    var p = new URLSearchParams(location.search);
    var name = (p.get("name") || "").trim().slice(0, 40), city = (p.get("city") || "").trim();
    var c = CITY[city], l = p.get("l") || "";
    // Пристрій власника: один раз відкрити ?owner=1, далі його відкриття не рахуються як «лід відкрив демо». ?owner=0 знімає.
    var o = p.get("owner"), mine = false;
    try { if (o === "1") localStorage.setItem("av_owner", "1"); else if (o === "0") localStorage.removeItem("av_owner"); mine = !!localStorage.getItem("av_owner"); } catch (e) {}
    // Сигнал «лід відкрив демо»: лише код із посилання, без особистих даних.
    if (!mine && /^[0-9a-f]{8}$/.test(l)) fetch(API, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ a: "seen", l: l }), keepalive: true }).catch(function () {});
    if (!name && !c) return;
    var swap = function (s) {
      // У тексті назва може стояти з нерозривним пробілом («Борода і&nbsp;Ко»), тому пробіл = будь-який пробіл.
      if (name) s = s.replace(new RegExp(cfg.name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/ /g, "[\\s\\u00A0]"), "g"), name);
      if (c) s = s.replace(/Дніпрі/g, c[0]).replace(/Дніпра/g, c[1]).replace(/Дніпро/g, city);
      return s;
    };
    document.title = swap(document.title);
    // Назва, розбита на частини («Борода <em>і Ко</em>»): такий елемент цілком отримує нову назву. Від глибших до зовнішніх.
    if (name) [].slice.call(document.querySelectorAll("body *")).reverse().forEach(function (el) {
      // Порівнюємо без пробілів: у заголовку назва буває розбита на рядки-спани без пробілу між ними («Борода» + «і Ко»).
      if (el.children.length && el.textContent.replace(/\s+/g, "") === cfg.name.replace(/\s+/g, "")) el.textContent = name;
    });
    var w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT), n;
    while ((n = w.nextNode())) { var t = swap(n.nodeValue); if (t !== n.nodeValue) n.nodeValue = t; }
    // Заголовок вікна запису і підписи живуть в атрибутах, їх теж міняємо.
    ["data-title", "aria-label", "alt", "title"].forEach(function (a) {
      [].forEach.call(document.querySelectorAll("[" + a + "]"), function (el) { var v = el.getAttribute(a), t = swap(v); if (t !== v) el.setAttribute(a, t); });
    });
    if (name) {
      cfg.name = name;
      // Назва ліда буває довшою за демо-назву: зменшуємо заголовок, доки він не влізе в ширину.
      [].forEach.call(document.querySelectorAll("h1"), function (h) {
        var fs = parseFloat(getComputedStyle(h).fontSize), r = document.createRange(), maxR = document.documentElement.clientWidth - 16;
        r.selectNodeContents(h);
        for (var i = 0; i < 30 && r.getBoundingClientRect().right > maxR; i++) h.style.fontSize = (fs *= 0.92) + "px";
      });
    }
  }

  var CSS = ".av-dlg{--av-dlg-bg:#fff;--av-dlg-hdr:#fff;--av-dlg-ink:#14120E;--av-dlg-line:rgba(20,18,14,.1);--av-dlg-btn:#fff;--av-dlg-btn-line:rgba(20,18,14,.16);--av-dlg-acc:#14120E;--av-dlg-r:24px;--av-dlg-btn-r:50%;--av-dlg-font:'Golos Text',system-ui,sans-serif;--av-dlg-scrim:rgba(10,9,7,.68);border:0;padding:0;margin:auto;width:min(520px,100vw);max-width:100vw;height:min(860px,100dvh);max-height:100dvh;border-radius:var(--av-dlg-r);background:var(--av-dlg-bg);color:var(--av-dlg-ink);overflow:hidden;opacity:0;transform:translateY(20px) scale(.985);transition:opacity .28s cubic-bezier(.22,1,.36,1),transform .28s cubic-bezier(.22,1,.36,1);box-shadow:0 28px 80px -20px rgba(0,0,0,.45)}" +
    ".av-dlg[data-theme]{--av-dlg-r:6px;--av-dlg-btn-r:4px;--av-dlg-font:'Playfair Display',Georgia,serif;border:1px solid var(--av-dlg-line)}" +
    ".av-dlg[data-theme='light']{--av-dlg-bg:#DED5C7;--av-dlg-hdr:#DED5C7;--av-dlg-ink:#1A1815;--av-dlg-line:rgba(26,24,21,.16);--av-dlg-btn:#E6DFD4;--av-dlg-btn-line:rgba(26,24,21,.22);--av-dlg-acc:#7A5E42;--av-dlg-scrim:rgba(18,15,12,.68)}" +
    ".av-dlg[data-theme='dark']{--av-dlg-bg:#111111;--av-dlg-hdr:#111111;--av-dlg-ink:#EFE8DC;--av-dlg-line:rgba(239,232,220,.14);--av-dlg-btn:#21201D;--av-dlg-btn-line:rgba(239,232,220,.22);--av-dlg-acc:#CBB195;--av-dlg-scrim:rgba(6,5,4,.78)}" +
    ".av-dlg[data-theme='cognac']{--av-dlg-bg:#1E1611;--av-dlg-hdr:#1A130E;--av-dlg-ink:#F2E9DC;--av-dlg-line:rgba(218,185,145,.2);--av-dlg-btn:#2C2018;--av-dlg-btn-line:rgba(218,185,145,.28);--av-dlg-acc:#DAB991;--av-dlg-scrim:rgba(10,7,5,.8)}" +
    ".av-dlg[data-theme='cedar']{--av-dlg-bg:#0D1814;--av-dlg-hdr:#0E1915;--av-dlg-ink:#EDF1EC;--av-dlg-line:rgba(212,190,152,.2);--av-dlg-btn:#192D26;--av-dlg-btn-line:rgba(212,190,152,.28);--av-dlg-acc:#D4BE98;--av-dlg-scrim:rgba(4,10,8,.8)}" +
    ".av-dlg[data-theme='sapphire']{--av-dlg-bg:#0B1220;--av-dlg-hdr:#0C1320;--av-dlg-ink:#EDF2F8;--av-dlg-line:rgba(198,213,230,.2);--av-dlg-btn:#1A2B45;--av-dlg-btn-line:rgba(198,213,230,.28);--av-dlg-acc:#C6D5E6;--av-dlg-scrim:rgba(4,8,16,.82)}" +
    ".av-dlg[data-theme='bronze']{--av-dlg-bg:#16100C;--av-dlg-hdr:#140E0A;--av-dlg-ink:#F0E6D8;--av-dlg-line:rgba(210,166,109,.2);--av-dlg-btn:#271C14;--av-dlg-btn-line:rgba(210,166,109,.28);--av-dlg-acc:#D2A66D;--av-dlg-scrim:rgba(10,7,4,.82)}" +
    ".av-dlg[data-theme='emerald']{--av-dlg-bg:#0A1512;--av-dlg-hdr:#0B1613;--av-dlg-ink:#ECEFE9;--av-dlg-line:rgba(205,181,133,.2);--av-dlg-btn:#162B25;--av-dlg-btn-line:rgba(205,181,133,.28);--av-dlg-acc:#CDB585;--av-dlg-scrim:rgba(4,10,8,.82)}" +
    ".av-dlg[data-theme='steel']{--av-dlg-bg:#0E1318;--av-dlg-hdr:#0D1217;--av-dlg-ink:#EDF1F5;--av-dlg-line:rgba(200,209,220,.2);--av-dlg-btn:#1B2530;--av-dlg-btn-line:rgba(200,209,220,.28);--av-dlg-acc:#C8D1DC;--av-dlg-scrim:rgba(6,9,12,.82)}" +
    ".av-dlg[data-theme='sage'],.av-dlg[data-theme='forest'],.av-dlg[data-theme='walnut'],.av-dlg[data-theme='olive'],.av-dlg[data-theme='slate']{--av-dlg-r:20px;--av-dlg-btn-r:12px;--av-dlg-font:'Unbounded',system-ui,sans-serif}" +
    ".av-dlg[data-theme='sage']{--av-dlg-bg:#E7ECE6;--av-dlg-hdr:#F2F4EE;--av-dlg-ink:#131E18;--av-dlg-line:rgba(19,30,24,.14);--av-dlg-btn:#DCE3DA;--av-dlg-btn-line:rgba(19,30,24,.22);--av-dlg-acc:#A84B07;--av-dlg-scrim:rgba(15,24,19,.56)}" +
    ".av-dlg[data-theme='forest']{--av-dlg-bg:#0F1915;--av-dlg-hdr:#121E19;--av-dlg-ink:#EFF2EC;--av-dlg-line:rgba(239,242,236,.14);--av-dlg-btn:#1E3028;--av-dlg-btn-line:rgba(239,242,236,.24);--av-dlg-acc:#EAB338;--av-dlg-scrim:rgba(6,12,9,.8)}" +
    ".av-dlg[data-theme='walnut']{--av-dlg-bg:#1D1611;--av-dlg-hdr:#1B140F;--av-dlg-ink:#F5ECE2;--av-dlg-line:rgba(245,236,226,.15);--av-dlg-btn:#31251B;--av-dlg-btn-line:rgba(245,236,226,.24);--av-dlg-acc:#E89B4C;--av-dlg-scrim:rgba(10,7,5,.8)}" +
    ".av-dlg[data-theme='olive']{--av-dlg-bg:#EDEADF;--av-dlg-hdr:#F3F1E8;--av-dlg-ink:#1A1D15;--av-dlg-line:rgba(26,29,21,.15);--av-dlg-btn:#D4DBC8;--av-dlg-btn-line:rgba(26,29,21,.24);--av-dlg-acc:#9E4E1B;--av-dlg-scrim:rgba(18,20,14,.56)}" +
    ".av-dlg[data-theme='slate']{--av-dlg-bg:#11171F;--av-dlg-hdr:#131A23;--av-dlg-ink:#EEF2F7;--av-dlg-line:rgba(238,242,247,.14);--av-dlg-btn:#202B39;--av-dlg-btn-line:rgba(238,242,247,.24);--av-dlg-acc:#F0B43A;--av-dlg-scrim:rgba(6,9,14,.82)}" +
    ".av-dlg[open]{display:flex;flex-direction:column}.av-dlg.on{opacity:1;transform:none}" +
    ".av-dlg:focus,.av-dlg-t:focus,.av-dlg-x:focus:not(:focus-visible){outline:none}" +
    ".av-dlg-x:focus-visible{outline:2px solid var(--av-dlg-acc);outline-offset:2px}" +
    ".av-dlg::backdrop{background:var(--av-dlg-scrim,rgba(10,9,7,.72))}" +
    ".av-dlg-h{display:flex;align-items:center;justify-content:space-between;gap:12px;min-height:58px;padding:8px 12px 8px 18px;background:var(--av-dlg-hdr);color:var(--av-dlg-ink);border-bottom:1px solid var(--av-dlg-line);flex:none}" +
    ".av-dlg-t{font:600 16px/1.2 var(--av-dlg-font);min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}" +
    ".av-dlg[data-theme] .av-dlg-t{font-weight:500;font-size:19px;letter-spacing:-.01em}" +
    ".av-dlg-x{width:44px;height:44px;border-radius:var(--av-dlg-btn-r);border:1px solid var(--av-dlg-btn-line);background:var(--av-dlg-btn);color:var(--av-dlg-ink);display:grid;place-items:center;cursor:pointer;flex:none;transition:opacity .16s ease,transform .16s ease}" +
    ".av-dlg-x:hover{opacity:.82}.av-dlg-x:active{transform:scale(.95)}" +
    ".av-dlg iframe{flex:1;width:100%;border:0;display:block;background:var(--av-dlg-bg);opacity:0;transition:opacity .2s cubic-bezier(.22,1,.36,1)}" +
    ".av-dlg iframe.is-ready{opacity:1}" +
    "@media (max-width:539px){.av-dlg{width:100vw;height:100dvh;border-radius:0;border:0;transform:translateY(28px)}}" +
    ".av-credit{position:fixed;right:12px;bottom:12px;z-index:40;display:flex;align-items:center;background:rgba(14,13,11,.86);color:#F3EEE4;border-radius:999px;font:500 12px/1 'Golos Text',system-ui,sans-serif;backdrop-filter:blur(8px);box-shadow:0 10px 30px -12px rgba(0,0,0,.5)}" +
    ".av-credit a{display:flex;align-items:center;gap:8px;padding:9px 4px 9px 14px;color:inherit;text-decoration:none}.av-credit b{font-weight:700;letter-spacing:.02em}.av-credit span{opacity:.75}" +
    ".av-credit button{width:32px;height:32px;border:0;background:none;color:inherit;opacity:.6;font-size:16px;cursor:pointer}" +
    // На телефоні знизу кнопка запису, тому підпис студії лишається тільки в підвалі сайту.
    "@media (max-width:759px){.av-credit{display:none}}" +
    ".is-live{animation:avlive .6s cubic-bezier(.2,.8,.2,1)}@keyframes avlive{from{opacity:0;transform:translateY(6px)}}" +
    "@media (prefers-reduced-motion:reduce){.av-dlg,.av-dlg iframe{transition:none}.is-live{animation:none}}";

  window.AV = {
    esc: esc, fm: fm, when: when, nextFree: nextFree, fillFree: fillFree, drag: drag, RM: RM, TODAY: TODAY,
    openBook: function (opts) { openBookFn(opts); },
    init: function (o) {
      cfg = o;
      var st = document.createElement("style"); st.textContent = CSS; document.head.appendChild(st);
      personalize(); dialog(); reveal(); credit(); fillFree();
      requestAnimationFrame(function () { document.documentElement.classList.add("ready"); });
    }
  };
})();
