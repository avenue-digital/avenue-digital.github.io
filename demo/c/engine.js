// Рушій концепцій: demo/c/?n=<ніша>&a=<архетип>. Одне ядро, пакет ніші (niches.js) і архетип
// (gazeta | catalog | afisha), у кожного своя розмітка нижче і свій .css. Запис іде через спільне
// вікно demo.js у той самий демо-бізнес, що й ручні демо (book/?v=<ніша>&embed=1).
(function () {
  var API = "https://ykhvfjbolifnpstftpzk.supabase.co/functions/v1/zapys-api";
  var q = new URLSearchParams(location.search);
  var n = q.get("n"), a = q.get("a"), P = NICHES[n], app = document.getElementById("app");
  var FONTS = {
    gazeta: "Old+Standard+TT:ital,wght@0,400;0,700;1,400&family=PT+Serif:ital,wght@0,400;0,700;1,400",
    catalog: "Inter+Tight:wght@300;400;500&family=IBM+Plex+Mono:wght@400;500",
    afisha: "Dela+Gothic+One&family=Onest:wght@400;500;600"
  };
  var BRAND = { gazeta: "Old Standard TT", catalog: "Inter Tight", afisha: "Onest" };

  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function img(id, w) { return "https://images.unsplash.com/" + id + "?auto=format&fit=crop&w=" + w + "&q=70"; }
  function srcset(id) { return img(id, 640) + " 640w, " + img(id, 1100) + " 1100w, " + img(id, 1800) + " 1800w"; }
  function grn(x) { return Number(x).toLocaleString("uk-UA") + " грн"; }
  function hm(m) { return m < 60 ? m + " хв" : Math.floor(m / 60) + " год" + (m % 60 ? " " + (m % 60) + " хв" : ""); }
  function link(svc, m) { return "../../book/?v=" + n + (svc ? "&svc=" + svc : "") + (m ? "&m=" + m : ""); }
  function book(svc, m, title) { return 'href="' + link(svc, m) + '" data-book="' + (svc || "") + '"' + (m ? ' data-m="' + m + '"' : "") + ' data-title="' + esc(title || "Запис · " + P.name) + '"'; }
  function el(sel) { return app.querySelector(sel); }
  // Живий найближчий час: <span data-free="svc" data-m="..">запасний текст</span>, заповнює demo.js.
  function free(svc, m, fallback, pre) { return '<span class="live" data-free="' + svc + '"' + (m ? ' data-m="' + m + '"' : "") + (pre ? ' data-pre="' + esc(pre) + '"' : "") + ">" + esc(fallback) + "</span>"; }
  var ARROW = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';

  if (!P || !FONTS[a]) return picker();

  // Дані пакета → модель сторінки. Потім підміняємо живим конфігом, якщо API відповів.
  function model(c) {
    var s = c ? c.services.map(function (x) { return [x.id, x.name, x.price, x.min, x.masters || []]; }) : P.s;
    var m = c ? c.masters.map(function (x) { return [x.id, x.name]; }) : P.m;
    var masters = {}; m.forEach(function (x) { masters[x[0]] = x[1]; });
    if (n === "dental") masters.d_iryna = "лікарка Ірина";
    return { s: s.map(function (x) { return { id: x[0], name: x[1], price: x[2], min: x[3], m: x[4] }; }), m: m, mn: masters, h: (c && c.hours) || P.h, addr: "м. Дніпро, Центр (демо-адреса)" };
  }
  var D = model(null), ready = false;

  var dateL = new Intl.DateTimeFormat("uk-UA", { weekday: "long", day: "numeric", month: "long", timeZone: "Europe/Kiev" }).format(new Date());
  var doy = Math.floor((new Date(AV.TODAY) - new Date(AV.TODAY.slice(0, 4) + "-01-01")) / 864e5) + 1;

  // ───────────── Газета: шпальта, колонки, оголошення, купон ─────────────
  function gazeta() {
    var s = D.s, first = s[0], cut = P.lead.indexOf(". ");
    var lead1 = cut < 0 ? P.lead : P.lead.slice(0, cut + 1), lead2 = cut < 0 ? "" : P.lead.slice(cut + 2);
    var ads = s.map(function (x, i) {
      return '<article class="ad rv"><p class="ad-k">Оголошення № ' + (i + 1) + '</p><h3>' + esc(x.name) + '</h3><p class="ad-p"><span>' + hm(x.min) + '</span><i aria-hidden="true"></i><b>' + grn(x.price) + '</b></p><a class="ad-a" ' + book(x.id, null, x.name) + '>Записатися ' + ARROW + '</a></article>';
    }).join("");
    var people = D.m.length ? D.m.map(function (m) {
      return '<li><b>' + esc(m[1]) + '</b><span>найближче ' + free(first.id, m[0], "уточнюємо", "") + '</span><a ' + book(first.id, m[0], "Запис · " + m[1]) + '>Записатися</a></li>';
    }).join("") : '<li><b>Один кабінет</b><span>найближче ' + free(first.id, null, "уточнюємо") + '</span><a ' + book(first.id) + '>Записатися</a></li>';
    app.innerHTML =
      '<div class="g">' +
      '<p class="g-top"><span>Випуск № ' + doy + '</span><span>' + esc(dateL) + '</span><span>Дніпро</span><span>Ціна: безкоштовно</span></p>' +
      '<header class="g-mast"><p class="g-kind">Щоденний вісник · ' + esc(P.kind) + '</p><h1>' + esc(P.name) + '</h1>' +
      '<nav aria-label="Розділи"><a href="#news">Головне</a><a href="#ads">Прайс</a><a href="#people">Хто працює</a><a href="#coupon">Купон</a><a class="g-cta" ' + book("", null) + '>Записатися</a></nav></header>' +
      '<main>' +
      '<section class="g-lead" id="news">' +
      '<div class="g-col g-story"><p class="g-k">Головне</p><h2>' + esc(lead1) + '</h2><p class="g-drop">' + esc(lead2) + ' Запис працює вдень і вночі: вільний час видно одразу, а подвійного запису не буде.</p></div>' +
      '<figure class="g-photo"><img src="' + img(P.ph[0][0], 1100) + '" srcset="' + srcset(P.ph[0][0]) + '" sizes="(min-width:960px) 46vw, 100vw" alt="' + esc(P.ph[0][1]) + '" fetchpriority="high"><figcaption>' + esc(P.ph[0][1]) + '. Фото: Unsplash</figcaption></figure>' +
      '<aside class="g-col g-today"><p class="g-k">Розклад на сьогодні</p><p class="g-free">Вільно<br>' + free(first.id, null, "сьогодні", "") + '</p><p class="g-small">' + esc(first.name) + ', ' + hm(first.min) + ', ' + grn(first.price) + '.</p><a class="g-btn" ' + book(first.id, null, first.name) + '>Забронювати ' + ARROW + '</a>' +
      '<ul class="g-facts">' + P.facts.map(function (f) { return '<li><b>' + esc(f[0]) + '</b> ' + esc(f[1]) + '</li>'; }).join("") + '</ul></aside>' +
      '</section>' +
      '<div class="g-banner" aria-hidden="true"><span>' + esc(P.word) + '</span></div>' +
      '<section class="g-ads" id="ads"><header class="g-h"><p class="g-k">Прайс</p><h2>Оголошення без дрібного шрифту</h2></header><div class="ads">' + ads + '</div></section>' +
      '<section class="g-people" id="people"><header class="g-h"><p class="g-k">Хто працює</p><h2>Найближчий вільний час кожного</h2></header><ul>' + people + '</ul></section>' +
      '<section class="g-coupon" id="coupon"><div class="coupon rv"><p class="cut" aria-hidden="true">✂ вирізати тут</p><div><p class="g-k">Купон на запис</p><h2>' + esc(first.name) + '</h2><p class="c-when">Вільно ' + free(first.id, null, "найближчими днями", "") + '</p><p class="g-small">Пред\'явіть телефон з підтвердженням. Нагадаємо за 2 години до візиту.</p></div><a class="g-btn" ' + book(first.id, null, first.name) + '>Записатися ' + ARROW + '</a></div>' +
      '<address class="g-addr"><p class="g-k">Адреса редакції</p><p>' + esc(D.addr) + '</p><p>' + esc(D.h) + '</p></address></section>' +
      '</main>' +
      '<footer class="g-foot"><p>Видавець: ' + esc(P.name) + '. Сайт і запис: Avenue Digital.</p><p>Демо-сайт, записи тестові.</p></footer></div>';
  }

  // ───────────── Каталог: смуга, сітка позицій, конфігуратор, специфікація ─────────────
  function catalog() {
    var cells = D.s.map(function (x, i) {
      var w = Math.min(100, Math.round(x.min / 150 * 100));
      return '<button class="cell" type="button" aria-pressed="' + (i ? "false" : "true") + '" data-i="' + i + '"><span class="mono">' + String(i + 1).padStart(2, "0") + ' / ' + String(D.s.length).padStart(2, "0") + '</span><span class="c-name">' + esc(x.name) + '</span><span class="c-row"><span>' + grn(x.price) + '</span><span class="mono">' + hm(x.min) + '</span></span><span class="ruler" aria-hidden="true"><i style="width:' + w + '%"></i></span></button>';
    }).join("");
    var mods = (D.m.length ? D.m : [["", "Кабінет"]]).map(function (m, i) {
      return '<li class="mod rv"><span class="mono">M' + (i + 1) + '</span><b>' + esc(m[1]) + '</b><span class="mono">найближче ' + free(D.s[0].id, m[0] || null, "—", "") + '</span><a ' + book(D.s[0].id, m[0] || null, "Запис · " + m[1]) + '>Записатися ' + ARROW + '</a></li>';
    }).join("");
    app.innerHTML =
      '<div class="k">' +
      '<header class="k-top"><a class="k-logo" href="#">' + esc(P.name) + '</a><nav aria-label="Розділи"><a href="#cfg">Послуги</a><a href="#mods">Майстри</a><a href="#spec">Інфо</a></nav><a class="k-book" ' + book("", null) + '>Запис</a></header>' +
      '<main>' +
      '<section class="k-hero"><img src="' + img(P.ph[0][0], 1800) + '" srcset="' + srcset(P.ph[0][0]) + '" sizes="100vw" alt="' + esc(P.ph[0][1]) + '" fetchpriority="high"><div class="k-hero-t"><p class="mono">' + esc(P.kind) + ' · Дніпро · ' + esc(D.h) + '</p><h1>' + esc(P.name) + '.<br><span>' + esc(P.lead) + '</span></h1></div></section>' +
      '<section class="k-cfg" id="cfg"><header class="k-h"><p class="mono">01 · Конфігуратор візиту</p><h2>Оберіть послугу. Час і ціна видно до запису.</h2></header>' +
      '<div class="k-grid"><div class="cells" role="group" aria-label="Послуги">' + cells + '</div><aside class="spec" aria-live="polite"></aside></div></section>' +
      '<section class="k-mods" id="mods"><header class="k-h"><p class="mono">02 · ' + (D.m.length ? "Майстри" : "Кабінет") + '</p><h2>Хто прийме вас найближче</h2></header><ul>' + mods + '</ul></section>' +
      '<section class="k-gal">' + P.ph.slice(1).filter(function (p) { return p[0] !== P.ph[0][0]; }).map(function (p) { return '<figure><img src="' + img(p[0], 900) + '" alt="' + esc(p[1]) + '" loading="lazy"></figure>'; }).join("") + '</section>' +
      '<section class="k-spec" id="spec"><header class="k-h"><p class="mono">03 · Специфікація</p><h2>Коротко: ' + esc(P.name) + '</h2></header><dl>' +
      P.facts.map(function (f) { return '<div><dt class="mono">' + esc(f[1]) + '</dt><dd>' + esc(f[0]) + '</dd></div>'; }).join("") +
      '<div><dt class="mono">адреса</dt><dd class="sm">' + esc(D.addr) + '</dd></div><div><dt class="mono">графік</dt><dd class="sm">' + esc(D.h) + '</dd></div><div><dt class="mono">нагадування</dt><dd class="sm">за 2 год і за 15 хв</dd></div></dl></section>' +
      '</main><footer class="k-foot"><span class="mono">' + esc(P.name) + ' · ' + new Date().getFullYear() + '</span><span class="mono">сайт і запис: Avenue Digital · демо, записи тестові</span></footer></div>';
    function pick(i) {
      var x = D.s[i];
      [].forEach.call(app.querySelectorAll(".cell"), function (b) { b.setAttribute("aria-pressed", String(+b.dataset.i === i)); });
      var who = x.m.length ? x.m.map(function (id) { return esc(D.mn[id] || id); }).join(", ") : "будь-хто з кабінету";
      el(".spec").innerHTML = '<p class="mono">Обрано · ' + String(i + 1).padStart(2, "0") + '</p><h3>' + esc(x.name) + '</h3><table><tr><th class="mono">тривалість</th><td>' + hm(x.min) + '</td></tr><tr><th class="mono">ціна</th><td>' + grn(x.price) + '</td></tr><tr><th class="mono">' + (D.m.length ? "майстри" : "хто") + '</th><td>' + who + '</td></tr><tr><th class="mono">найближче</th><td>' + free(x.id, null, "видно у вікні запису", "") + '</td></tr></table><a class="k-go" ' + book(x.id, null, x.name) + '>Записатися · ' + esc(x.name) + ' ' + ARROW + '</a>';
      if (ready) AV.fillFree(el(".spec")); // до AV.init запит пішов би без ніші і зіпсував кеш
    }
    app.addEventListener("click", function (e) { var b = e.target.closest(".cell"); if (b) pick(+b.dataset.i); });
    pick(0);
  }

  // ───────────── Афіша: екрани-плакати, програма, відривний квиток ─────────────
  function afisha() {
    var first = D.s[0];
    var rows = D.s.map(function (x) {
      return '<li><a class="row rv" ' + book(x.id, null, x.name) + '><span class="r-p">' + grn(x.price) + '</span><span class="r-n">' + esc(x.name) + '</span><span class="r-t">' + hm(x.min) + '</span><span class="r-a" aria-hidden="true">' + ARROW + '</span></a></li>';
    }).join("");
    app.innerHTML =
      '<div class="f">' +
      '<header class="f-top"><a class="f-dot" href="#" aria-label="' + esc(P.name) + ', на початок">' + esc(P.name.charAt(0)) + '</a><a class="f-dot f-dot-b" ' + book("", null) + '>Запис</a></header>' +
      '<main>' +
      '<section class="f-s1"><p class="f-echo" aria-hidden="true">' + esc(P.word) + '</p><div class="f-s1-t"><p class="f-k">' + esc(P.kind) + ' · Дніпро</p><h1>' + esc(P.name) + '</h1><p class="f-lead">' + esc(P.lead) + '</p></div></section>' +
      '<section class="f-s2"><img src="' + img(P.ph[0][0], 1800) + '" srcset="' + srcset(P.ph[0][0]) + '" sizes="100vw" alt="' + esc(P.ph[0][1]) + '" loading="lazy"><p class="f-over" aria-hidden="true">' + esc(P.word) + '</p></section>' +
      '<section class="f-s3"><header><p class="f-k">Програма</p><h2>Що в нас можна взяти</h2></header><ol class="rows">' + rows + '</ol></section>' +
      '<section class="f-s4">' + P.facts.map(function (f) { return '<p class="f-num rv"><b>' + esc(f[0]) + '</b><span>' + esc(f[1]) + '</span></p>'; }).join("") + '</section>' +
      '<section class="f-s5"><h2>' + esc(P.word) + '</h2><p>' + esc(D.addr) + '<br>' + esc(D.h) + '</p><a class="f-btn" ' + book("", null) + '>Записатися ' + ARROW + '</a></section>' +
      '</main>' +
      '<footer class="f-foot"><p>' + esc(P.name) + '. Сайт і запис: Avenue Digital. Демо, записи тестові.</p></footer>' +
      '<aside class="stub av-ticket" aria-label="Найближчий вільний час"><div><p class="f-k">Квиток</p><p class="s-when">' + free(first.id, null, "на найближчі дні", "") + '</p><p class="s-what">' + esc(first.name) + ' · ' + grn(first.price) + '</p></div><a ' + book(first.id, null, first.name) + '>Взяти</a></aside>' +
      '</div>';
  }

  function picker() {
    var A = Object.keys(ARCHETYPES);
    document.title = "Концепції демо-сайтів · Avenue";
    app.innerHTML = '<div class="pick"><h1 style="font:700 clamp(28px,5vw,44px)/1.1 Unbounded,Golos Text,sans-serif">Чотири концепції на кожну нішу</h1><p style="max-width:60ch;margin:12px 0 32px;color:#6B6358">Один бізнес, одна запис, різні ідеї сайту. Ручна концепція плюс три архетипи з рушія.</p>' +
      Object.keys(NICHES).map(function (k) {
        var N = NICHES[k];
        return '<section style="border-top:1px solid rgba(23,20,15,.12);padding:20px 0;display:grid;gap:10px"><h2 style="font:600 20px/1.2 Golos Text,sans-serif">' + esc(N.name) + ' · ' + esc(N.kind) + '</h2><p style="display:flex;flex-wrap:wrap;gap:8px"><a style="padding:10px 16px;border:1px solid #17140F;border-radius:999px;text-decoration:none" href="../' + k + '/">Авторська</a>' +
          A.map(function (x) { return '<a style="padding:10px 16px;border:1px solid #17140F;border-radius:999px;text-decoration:none" href="?n=' + k + '&a=' + x + '">' + ARCHETYPES[x].title + '</a>'; }).join("") + '</p></section>';
      }).join("") + '</div>';
  }

  // Старт: шрифти й стиль архетипу, розмітка, потім спільний demo.js (вікно запису, живий час, поява).
  document.documentElement.className = "a-" + a + " n-" + n;
  var st = document.documentElement.style;
  function longest(t) { return Math.max.apply(null, t.split(" ").map(function (w) { return w.length; })); }
  st.setProperty("--len", longest(P.name)); st.setProperty("--wlen", longest(P.word)); st.setProperty("--wtot", P.word.length);
  st.setProperty("--acc", P.pal.acc); st.setProperty("--loud", P.pal.loud); st.setProperty("--whisper", P.pal.whisper); st.setProperty("--deep", P.pal.deep);
  var lf = document.createElement("link"); lf.rel = "stylesheet"; lf.href = "https://fonts.googleapis.com/css2?family=" + FONTS[a] + "&display=swap"; document.head.appendChild(lf);
  var lc = document.createElement("link"); lc.rel = "stylesheet"; lc.href = a + ".css"; document.head.appendChild(lc);
  document.title = P.name + " · " + P.kind + " · концепція «" + ARCHETYPES[a].title + "»";
  var R = { gazeta: gazeta, catalog: catalog, afisha: afisha }[a];
  R();
  var bg = { gazeta: "E9E4DC", catalog: "F6F8F7", afisha: "FFF8F6" }[a];
  AV.init({ v: n, name: P.name, acc: P.pal.acc.slice(1), font: BRAND[a], bg: bg }); ready = true;
  // Живий конфіг демо-бізнесу: якщо ціни чи послуги змінились, сторінка перемальовується.
  fetch(API, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ a: "cfg", b: "demo", v: n, tg: "" }) })
    .then(function (r) { return r.json(); })
    .then(function (c) {
      if (!c || !c.services || !c.services.length) return;
      var next = model(c);
      if (JSON.stringify(next.s) === JSON.stringify(D.s)) return;
      D = next; R(); AV.fillFree(app);
      [].forEach.call(app.querySelectorAll(".rv"), function (x) { x.classList.add("in"); });
    }).catch(function () {});
})();
