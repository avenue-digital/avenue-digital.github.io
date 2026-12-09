// Рушій концепцій: demo/c/?n=<ніша>&a=<архетип>. Одне ядро, пакет ніші (niches.js) і архетип
// (gazeta | catalog | afisha). Архетип малює перший екран і прайс своєю мовою, решта блоків спільні
// (blocks.css бере шрифти й кольори архетипу зі змінних). Порядок блоків за методом
// service-site-director: оффер → галерея → ціни → вибір часу → «після запису» → страх ніші → FAQ →
// фінал з адресою. Запис іде через спільне вікно demo.js у демо-бізнес (book/?v=<ніша>&embed=1).
(function () {
  var API = "https://ykhvfjbolifnpstftpzk.supabase.co/functions/v1/zapys-api";
  var q = new URLSearchParams(location.search);
  var n = q.get("n"), a = q.get("a"), P = NICHES[n], C = (window.COPY || {})[n], app = document.getElementById("app");
  var FONTS = {
    gazeta: "Old+Standard+TT:ital,wght@0,400;0,700;1,400&family=PT+Serif:ital,wght@0,400;0,700;1,400",
    catalog: "Inter+Tight:wght@300;400;500&family=IBM+Plex+Mono:wght@400;500",
    afisha: "Dela+Gothic+One&family=Onest:wght@400;500;600",
    brass: "Literata:ital,opsz,wght@0,7..72,500;0,7..72,600;1,7..72,500&family=Onest:wght@400;500;600;700",
    dialog: "Onest:wght@400;500;600;700",
    ritual: "Literata:ital,opsz,wght@0,7..72,500;0,7..72,600&family=Onest:wght@400;500;600;700"
  };
  var BRAND = { gazeta: "Old Standard TT", catalog: "Inter Tight", afisha: "Onest", brass: "Literata", dialog: "Onest", ritual: "Literata" };

  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  // Нерозривний пробіл після коротких слів і між числом та одиницею: «до&nbsp;запису», «45&nbsp;хв».
  // Lookbehind не з'їдає пробіл перед словом, тому «а не в» склеюється за один прохід.
  var SHORT = /(?<=^|[\s«(])(в|у|з|із|зі|до|за|на|по|від|о|об|і|й|та|а|не|що|як|для|без|під|над|при|це|ж|ту)\s/gi;
  function nb(s) { return String(s == null ? "" : s).replace(SHORT, "$1\u00A0").replace(/(\d)\s(грн|хв|год|хвилин|години|годин|днів|день|тижні|тижнів)/g, "$1\u00A0$2"); }
  function t(s) { return esc(nb(s)); }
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
  // Головна кнопка з підсилювачем-пігулкою. data-pill: пігулку заповнить живий час (сьогодні/завтра).
  function cta(label, svc, m, pill, live) {
    return '<a class="cta" ' + book(svc, m, svc ? null : "Запис · " + P.name) + '><span>' + t(label) + '</span>' + ARROW +
      (pill ? '<em class="pill"' + (live ? ' data-pill="' + live + '"' : "") + ">" + t(pill) + "</em>" : "") + "</a>";
  }

  if (!P || !C || !FONTS[a]) return picker();

  function model(c) {
    var s = c ? c.services.map(function (x) { return [x.id, x.name, x.price, x.min, x.masters || []]; }) : P.s;
    var m = c ? c.masters.map(function (x) { return [x.id, x.name]; }) : P.m;
    var masters = {}; m.forEach(function (x) { masters[x[0]] = x[1]; });
    if (n === "dental") masters.d_iryna = "лікарка Ірина";
    return { s: s.map(function (x) { return { id: x[0], name: x[1], price: x[2], min: x[3], m: x[4] }; }), m: m, mn: masters, h: (c && c.hours) || P.h, addr: "м. Дніпро, Центр, вул. Демо, 1" };
  }
  var D = model(null), ready = false;
  function minPrice() { return Math.min.apply(null, D.s.map(function (x) { return x.price; })); }

  // ───────────── Спільні блоки ─────────────
  // 2. Галерея: фото несуть сенс підходу раніше за текст. Слайдер зі стрілками, підпис під кожним кадром.
  // Фото з першого екрана в галереї не повторюємо (у афіші першого фото немає, там показуємо всі).
  function gallery() {
    var ph = a === "afisha" ? P.ph : P.ph.slice(1).filter(function (p) { return p[0] !== P.ph[0][0]; });
    return '<section class="b-gal" aria-label="Фото"><div class="gal' + (ph.length < 3 ? " gal-2" : "") + '" tabindex="0">' +
      ph.map(function (p, i) { return '<figure><img src="' + img(p[0], 1100) + '" srcset="' + srcset(p[0]) + '" sizes="(min-width:960px) 44vw, 86vw" alt="' + esc(p[1]) + '"' + (i ? ' loading="lazy"' : "") + "><figcaption>" + t(p[1]) + "</figcaption></figure>"; }).join("") +
      '</div><p class="gal-nav"><button type="button" data-g="-1" aria-label="Попереднє фото">' + ARROW + '</button><button type="button" data-g="1" aria-label="Наступне фото">' + ARROW + "</button></p></section>";
  }
  // 4. Блок захоплення: вибір майстра і часу на контрастному тлі, головна кнопка з живою пігулкою.
  function capture() {
    var first = D.s[0];
    var rows = (D.m.length ? D.m : [["", "Кабінет"]]).map(function (m) {
      return '<li><b>' + t(m[1]) + '</b><span>найближче ' + free(first.id, m[0] || null, "уточнюємо", "") + '</span><a ' + book(first.id, m[0] || null, "Запис · " + m[1]) + ">Обрати</a></li>";
    }).join("");
    return '<section class="b-cap" id="time"><div class="cap-in"><h2>' + t(D.m.length ? "Найближчий вільний час кожного " + (C.mw || "майстра") : "Найближчий вільний час у кабінеті") + '</h2>' +
      '<p class="cap-sub">' + t(first.name + ", " + hm(first.min) + ", " + grn(first.price) + ". Інший день і послугу оберете у вікні запису") + "</p>" +
      '<ul class="cap-list">' + rows + "</ul>" + cta("Показати весь розклад", first.id, null, "без дзвінків", first.id) + "</div></section>";
  }
  // 5. Одразу за вибором часу: що буде далі. Знімає тривогу від щойно зробленого кроку.
  function steps() {
    var S = [["Обираєте час", "Бачите вільні вікна, реєстрація і дзвінок не потрібні"], ["Запис підтверджено", "Дата, час і адреса на екрані одразу, а вас уже чекають: сповіщення приходить у ту ж мить"],
      ["Нагадаємо за 2 години", "Якщо записались через Telegram, нагадування прийде в чат"], ["Приходите на свій час", "Без черги біля входу: це вікно тримають за вами"]];
    return '<section class="b-steps"><h2>' + t("Після запису: підтвердження одразу, нагадування за 2 години") + '</h2><ol>' +
      S.map(function (x, i) { return '<li' + (i === S.length - 1 ? ' class="last"' : "") + '><b>' + t(x[0]) + "</b><span>" + t(x[1]) + "</span></li>"; }).join("") + "</ol></section>";
  }
  // 6. Головний страх ніші і конкретний контрфакт.
  function fear() {
    return '<section class="b-fear"><div class="fear-in"><h2>' + t(C.fear[0]) + '</h2><p>' + t(C.fear[1]) + "</p>" + cta(C.go, D.s[0].id, null) + "</div>" +
      "</section>";
  }
  // 7. FAQ: питання видно текстом без кліку, кнопки немає.
  function faq() {
    var Q = [C.q, ["Чи потрібна передоплата?", "Ні. Оплата на місці після послуги"], ["Що, як я запізнююсь?", "Напишіть у Telegram. Майстер підлаштується або запропонує інший час того ж дня"],
      ["Як перенести запис?", "Напишіть нам у Telegram або зателефонуйте, і ми перенесемо його на зручний вам час"]];
    return '<section class="b-faq"><h2>' + t("Питання і відповіді") + '</h2><div>' + Q.map(function (x, i) { return "<details" + (i ? "" : " open") + "><summary>" + t(x[0]) + "</summary><p>" + t(x[1]) + "</p></details>"; }).join("") + "</div></section>";
  }
  // Карта-заглушка в підвалі: у бойовому сайті тут вбудована Google Maps з міткою адреси.
  function map() {
    return '<a class="map" href="https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent("Дніпро, Центр") + '" target="_blank" rel="noopener"><svg viewBox="0 0 24 24" width="28" height="28" aria-hidden="true"><path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z" fill="none" stroke="currentColor" stroke-width="1.6"/><circle cx="12" cy="9.5" r="2.5" fill="none" stroke="currentColor" stroke-width="1.6"/></svg><span>' + t(D.addr) + "</span><small>Відкрити на мапі</small></a>";
  }
  function demoNote() { return '<p class="demo-note">Демо-сайт: ціни, фото, адреса і записи тестові. Сайт і запис: Avenue Digital</p>'; }
  // Плаваюча кнопка швидкого зв'язку: канали бізнесу, тут демо-бот і номер-заглушка.
  function fab() {
    return '<div class="fab"><div class="fab-menu" id="fab-menu" hidden><p>Тут відповідаємо найшвидше</p><a href="https://t.me/zapysua_demo_bot?start=' + n + '" target="_blank" rel="noopener">Telegram</a><a href="tel:+380000000000">Подзвонити · +380 (00) 000-00-00</a></div>' +
      '<button type="button" class="fab-b" aria-expanded="false" aria-controls="fab-menu" aria-label="Написати або подзвонити"><svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path d="M4 5h16v11H8l-4 4z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg></button></div>';
  }
  function tail() { return steps() + fear() + faq(); }

  // ───────────── Газета: шпальта, колонки, оголошення, купон ─────────────
  function gazeta() {
    var s = D.s, first = s[0];
    var dateL = new Intl.DateTimeFormat("uk-UA", { weekday: "long", day: "numeric", month: "long", timeZone: "Europe/Kiev" }).format(new Date());
    var doy = Math.floor((new Date(AV.TODAY) - new Date(AV.TODAY.slice(0, 4) + "-01-01")) / 864e5) + 1;
    var ads = s.map(function (x, i) {
      return '<article class="ad rv"><p class="ad-k">Оголошення № ' + (i + 1) + '</p><h3>' + t(x.name) + '</h3><p class="ad-p"><span>' + hm(x.min) + '</span><i aria-hidden="true"></i><b>' + grn(x.price) + '</b></p><a class="ad-a" ' + book(x.id, null, x.name) + '>Обрати час ' + ARROW + '</a></article>';
    }).join("");
    app.innerHTML =
      '<div class="g">' +
      '<p class="g-top"><span>Випуск № ' + doy + '</span><span>' + esc(dateL) + '</span><span>Дніпро</span></p>' +
      '<header class="g-mast"><p class="g-name">' + esc(P.name) + '</p><p class="g-kind">Щоденний вісник · ' + esc(P.kind) + '</p>' +
      '<nav aria-label="Розділи"><a href="#ads">Ціни</a><a href="#time">Вільний час</a><a href="#addr">Адреса</a><a class="g-cta" ' + book("", null) + '>Записатися</a></nav></header>' +
      '<main>' +
      '<section class="g-lead"><div class="g-story"><h1>' + t(C.offer) + '</h1><p class="g-drop">' + t(C.sub) + '</p>' + cta("Записатися", "", null, "без дзвінків", first.id) + '</div>' +
      '<figure class="g-photo"><img src="' + img(P.ph[0][0], 1100) + '" srcset="' + srcset(P.ph[0][0]) + '" sizes="(min-width:960px) 40vw, 100vw" alt="' + esc(P.ph[0][1]) + '" fetchpriority="high"><figcaption>' + t(P.ph[0][1]) + '</figcaption></figure>' +
      '<ul class="g-facts">' + P.facts.map(function (f) { return '<li><b>' + esc(f[0]) + '</b> ' + t(f[1]) + '</li>'; }).join("") + '</ul></section>' +
      gallery() +
      '<div class="g-banner" aria-hidden="true"><span>' + esc(P.word) + '</span></div>' +
      '<section class="g-ads" id="ads"><h2 class="g-h">' + t("Від " + minPrice() + " грн, і ціну видно до запису") + '</h2><div class="ads">' + ads + '</div></section>' +
      capture() + tail() +
      '<section class="g-coupon" id="addr"><div class="coupon rv"><p class="cut" aria-hidden="true">✂ вирізати тут</p><div><h2>' + t(first.name + " за " + grn(first.price)) + '</h2><p class="c-when">Вільно ' + free(first.id, null, "найближчими днями", "") + '</p></div>' + cta("Записатися", "", null, "без передоплати") + '</div>' +
      '<address class="g-addr"><p>' + t(D.h) + '</p>' + map() + '</address></section>' +
      '</main>' +
      '<footer class="g-foot"><p>Видавець: ' + esc(P.name) + '</p>' + demoNote() + '</footer>' + fab() + '</div>';
  }

  // ───────────── Каталог: смуга, сітка позицій, конфігуратор, специфікація ─────────────
  function catalog() {
    var cells = D.s.map(function (x, i) {
      var w = Math.min(100, Math.round(x.min / 150 * 100));
      return '<button class="cell" type="button" aria-pressed="' + (i ? "false" : "true") + '" data-i="' + i + '"><span class="mono">' + String(i + 1).padStart(2, "0") + ' / ' + String(D.s.length).padStart(2, "0") + '</span><span class="c-name">' + t(x.name) + '</span><span class="c-row"><span>' + grn(x.price) + '</span><span class="mono">' + hm(x.min) + '</span></span><span class="ruler" aria-hidden="true"><i style="width:' + w + '%"></i></span></button>';
    }).join("");
    app.innerHTML =
      '<div class="k">' +
      '<header class="k-top"><a class="k-logo" href="#">' + esc(P.name) + '</a><nav aria-label="Розділи"><a href="#cfg">Ціни</a><a href="#time">Вільний час</a><a href="#spec">Адреса</a></nav><a class="k-book" ' + book("", null) + '>Запис</a></header>' +
      '<main>' +
      '<section class="k-hero"><div class="k-hero-t"><p class="mono">' + esc(P.kind) + ' · Дніпро · ' + esc(D.h) + '</p><h1>' + t(C.offer) + '</h1><p class="k-sub">' + t(C.sub) + '</p>' + cta("Записатися", "", null, "без дзвінків", D.s[0].id) +
      '<dl class="k-facts">' + P.facts.map(function (f) { return '<div><dt>' + esc(f[0]) + '</dt><dd>' + t(f[1]) + '</dd></div>'; }).join("") + '</dl></div>' +
      '<img src="' + img(P.ph[0][0], 1800) + '" srcset="' + srcset(P.ph[0][0]) + '" sizes="(min-width:960px) 50vw, 100vw" alt="' + esc(P.ph[0][1]) + '" fetchpriority="high"></section>' +
      gallery() +
      '<section class="k-cfg" id="cfg"><h2 class="k-h">' + t("Від " + minPrice() + " грн. Час і ціна видно до запису") + '</h2>' +
      '<div class="k-grid"><div class="cells" role="group" aria-label="Послуги">' + cells + '</div><aside class="spec" aria-live="polite"></aside></div></section>' +
      capture() + tail() +
      '<section class="k-spec" id="spec"><h2 class="k-h">' + t("Чекаємо " + D.h + ", Дніпро, Центр") + '</h2><div class="k-fin">' + map() + cta("Записатися", "", null, "без передоплати") + '</div></section>' +
      '</main><footer class="k-foot">' + demoNote() + '</footer>' + fab() + '</div>';
    function pick(i) {
      var x = D.s[i];
      [].forEach.call(app.querySelectorAll(".cell"), function (b) { b.setAttribute("aria-pressed", String(+b.dataset.i === i)); });
      var who = x.m.length ? x.m.map(function (id) { return esc(D.mn[id] || id); }).join(", ") : "будь-хто з кабінету";
      el(".spec").innerHTML = '<p class="mono">Обрано · ' + String(i + 1).padStart(2, "0") + '</p><h3>' + t(x.name) + '</h3><table><tr><th class="mono">тривалість</th><td>' + hm(x.min) + '</td></tr><tr><th class="mono">ціна</th><td>' + grn(x.price) + '</td></tr><tr><th class="mono">' + (D.m.length ? "майстри" : "хто") + '</th><td>' + who + '</td></tr><tr><th class="mono">найближче</th><td>' + free(x.id, null, "видно у вікні запису", "") + '</td></tr></table><a class="k-go" ' + book(x.id, null, x.name) + '>Обрати цей час ' + ARROW + '</a>';
      if (ready) AV.fillFree(el(".spec")); // до AV.init запит пішов би без ніші і зіпсував кеш
    }
    app.addEventListener("click", function (e) { var b = e.target.closest(".cell"); if (b) pick(+b.dataset.i); });
    pick(0);
  }

  // ───────────── Афіша: екрани-плакати, програма, відривний квиток ─────────────
  function afisha() {
    var first = D.s[0];
    var rows = D.s.map(function (x) {
      return '<li><a class="row rv" ' + book(x.id, null, x.name) + '><span class="r-p">' + grn(x.price) + '</span><span class="r-n">' + t(x.name) + '</span><span class="r-t">' + hm(x.min) + '</span><span class="r-a" aria-hidden="true">' + ARROW + '</span></a></li>';
    }).join("");
    app.innerHTML =
      '<div class="f">' +
      '<header class="f-top"><a class="f-dot" href="#" aria-label="' + esc(P.name) + ', на початок">' + esc(P.name.charAt(0)) + '</a><a class="f-dot f-dot-b" ' + book("", null) + '>Запис</a></header>' +
      '<main>' +
      '<section class="f-s1"><p class="f-echo" aria-hidden="true">' + esc(P.word) + '</p><div class="f-s1-t"><p class="f-k">' + esc(P.name) + ' · ' + esc(P.kind) + ' · Дніпро</p><h1>' + t(C.offer) + '</h1><p class="f-lead">' + t(C.sub) + '</p>' + cta("Записатися", "", null, "без дзвінків", first.id) + '</div></section>' +
      gallery() +
      '<section class="f-s3"><h2>' + t("Від " + minPrice() + " грн за візит") + '</h2><ol class="rows">' + rows + '</ol></section>' +
      capture() +
      '<section class="f-s4">' + P.facts.map(function (f) { return '<p class="f-num rv"><b>' + esc(f[0]) + '</b><span>' + t(f[1]) + '</span></p>'; }).join("") + '</section>' +
      tail() +
      '<section class="f-s5"><h2>' + t(P.word.replace(/\.$/, "")) + '</h2><p>' + t(D.h) + '</p>' + map() + cta("Записатися", "", null, "без передоплати") + '</section>' +
      '</main>' +
      '<footer class="f-foot">' + demoNote() + '</footer>' +
      '<aside class="stub av-ticket" aria-label="Найближчий вільний час"><div><p class="s-k">Квиток</p><p class="s-when">' + free(first.id, null, "на найближчі дні", "") + '</p><p class="s-what">' + t(first.name) + ' · ' + grn(first.price) + '</p></div><a ' + book(first.id, null, first.name) + '>Взяти</a></aside>' +
      fab() + '</div>';
  }

  // ───────────── Темна латунь: обсидіан, латунні медальйони, спокійний ритм ─────────────
  function brass() {
    var s = D.s, first = s[0];
    var cards = s.map(function (x, i) {
      return '<article class="br-card rv"><div class="br-card-top"><span>' + String(i + 1).padStart(2, "0") + '</span><span>' + hm(x.min) + '</span></div>' +
        '<div><h3>' + t(x.name) + '</h3></div>' +
        '<div class="br-card-row"><b>' + grn(x.price) + '</b><a ' + book(x.id, null, x.name) + '>Обрати час ' + ARROW + '</a></div></article>';
    }).join("");
    app.innerHTML =
      '<div class="br">' +
      '<header class="br-top"><a class="br-brand" href="#"><b>' + esc(P.name) + '</b><small>' + esc(P.kind) + '</small></a>' +
      '<nav aria-label="Розділи"><a href="#br-svc">Послуги</a><a href="#time">Вільний час</a><a href="#br-addr">Контакти</a></nav>' +
      '<a class="br-top-cta" ' + book("", null) + '>Записатися</a></header>' +
      '<main>' +
      '<section class="br-hero"><div><p class="br-k">' + esc(P.kind) + ' · Дніпро · ' + esc(D.h) + '</p>' +
      '<h1>' + t(C.offer) + '</h1><p class="br-sub">' + t(C.sub) + '</p>' +
      cta("Записатися", "", null, "без дзвінків", first.id) +
      '<ul class="br-facts">' + P.facts.map(function (f) { return '<li><b>' + esc(f[0]) + '</b><span>' + t(f[1]) + '</span></li>'; }).join("") + '</ul></div>' +
      '<figure class="br-photo"><img src="' + img(P.ph[0][0], 1100) + '" srcset="' + srcset(P.ph[0][0]) + '" sizes="(min-width:760px) 44vw, 100vw" alt="' + esc(P.ph[0][1]) + '" fetchpriority="high"><figcaption>' + t(P.ph[0][1]) + '</figcaption></figure></section>' +
      gallery() +
      '<section class="br-sec" id="br-svc"><h2>' + t("Від " + minPrice() + " грн, фіксована ціна до візиту") + '</h2><div class="br-cards">' + cards + '</div></section>' +
      capture() + tail() +
      '<section class="br-end" id="br-addr"><div class="br-end-box"><h2>' + t("Чекаємо на вас у зручний час") + '</h2><p class="br-sub" style="margin-bottom:0">' + t(D.h + ". Запис займає 30 секунд, нагадування прийде у Telegram.") + '</p>' + cta("Записатися", "", null, "без передоплати") + '</div>' + map() + '</section>' +
      '</main><footer class="br-foot">' + demoNote() + '</footer>' + fab() + '</div>';
  }

  // ───────────── Сайт-діалог: месенджер із цінами й записом прямо в стрічці ─────────────
  function dialog() {
    var s = D.s, first = s[0];
    var msgs = s.map(function (x, i) {
      var kind = x.min <= 45 ? "fast" : "top";
      return '<article class="dl-msg rv" data-kind="' + kind + '"><small>Послуга № ' + (i + 1) + ' · ' + hm(x.min) + '</small>' +
        '<h3>' + t(x.name) + '</h3><p>' + t(D.mn && x.m.length ? x.m.map(function (id) { return D.mn[id] || id; }).join(", ") : "вільні вікна видно одразу") + '</p>' +
        '<div class="dl-msg-act"><b>' + grn(x.price) + '</b><a ' + book(x.id, null, x.name) + '>Записатися</a></div></article>';
    }).join("");
    app.innerHTML =
      '<div class="dl">' +
      '<header class="dl-top"><div class="dl-id"><span class="dl-av">' + esc(P.name.charAt(0)) + '</span><div><b>' + esc(P.name) + '</b><small><i></i>вільні вікна наживо · ' + esc(P.kind) + '</small></div></div>' +
      '<a class="dl-top-a" ' + book("", null) + '>Запис 24/7</a></header>' +
      '<main>' +
      '<section class="dl-hero"><div class="dl-chat-card">' +
      '<p class="dl-q">' + t("Підкажіть, скільки коштує візит і коли найближче вікно?") + '</p>' +
      '<div class="dl-a"><h1>' + t(C.offer) + '</h1><p class="dl-sub">' + t(C.sub) + '</p>' +
      cta("Обрати час", "", null, "без очікування", first.id) +
      '<ul class="dl-facts">' + P.facts.map(function (f) { return '<li><b>' + esc(f[0]) + '</b> ' + t(f[1]) + '</li>'; }).join("") + '</ul></div></div></section>' +
      '<section class="dl-thread"><div class="dl-head"><h2>' + t("Послуги і ціни від " + minPrice() + " грн") + '</h2>' +
      '<div class="dl-chips" role="group" aria-label="Фільтр послуг">' +
      '<button type="button" data-df="all" aria-pressed="true">Усі послуги</button>' +
      '<button type="button" data-df="fast" aria-pressed="false">Швидко до 45 хв</button>' +
      '<button type="button" data-df="top" aria-pressed="false">Повний візит</button></div></div>' +
      '<div class="dl-msgs">' + msgs + '</div></section>' +
      gallery() + capture() + tail() +
      '<section class="dl-end"><div><h2>' + t(P.name + ": " + D.h) + '</h2><p class="dl-sub" style="margin-top:8px">' + t("Натисніть «Записатися», і нагадування прийде у Telegram.") + '</p><div style="margin-top:16px">' + cta("Записатися", "", null, "без дзвінків") + '</div></div>' + map() + '</section>' +
      '</main><footer class="dl-foot">' + demoNote() + '</footer>' + fab() + '</div>';
  }

  // ───────────── Сценарій візиту: похвилинний маршрут і ресторанне меню послуг ─────────────
  function ritual() {
    var s = D.s, first = s[0];
    var rail = [
      ["00 хв", "Зустріч без черги", "Час закріплений за вами, без очікування біля входу."],
      ["05 хв", "Узгодження і фінальна ціна", "Спеціаліст уточнює запит і називає точну суму до старту."],
      [hm(first.min), "Спокійний візит", first.name + " без поспіху і зайвих нав'язувань."],
      ["Після", "Нагадування у циклі", "Бот підкаже дату наступного візиту у зручний для вас день."]
    ];
    var menu = s.map(function (x) {
      return '<li class="rv"><h3>' + t(x.name) + '</h3><small>' + hm(x.min) + '</small><div class="rt-menu-r"><b>' + grn(x.price) + '</b><a ' + book(x.id, null, x.name) + '>Записатися</a></div></li>';
    }).join("");
    app.innerHTML =
      '<div class="rt">' +
      '<header class="rt-top"><a class="rt-logo" href="#">' + esc(P.name) + '</a>' +
      '<nav aria-label="Розділи"><a href="#rt-rail">Як проходить</a><a href="#rt-menu">Меню</a><a href="#time">Вільний час</a></nav>' +
      '<a class="rt-btn" ' + book("", null) + '>Записатися</a></header>' +
      '<main>' +
      '<section class="rt-hero"><div><p class="rt-k">' + esc(P.kind) + ' · ' + esc(D.h) + '</p>' +
      '<h1>' + t(C.offer) + '</h1><p class="rt-sub">' + t(C.sub) + '</p>' +
      cta("Записатися", "", null, "за 30 секунд", first.id) + '</div>' +
      '<figure class="rt-ph"><img src="' + img(P.ph[0][0], 1100) + '" srcset="' + srcset(P.ph[0][0]) + '" sizes="(min-width:860px) 44vw, 100vw" alt="' + esc(P.ph[0][1]) + '" fetchpriority="high"><figcaption>' + t(P.ph[0][1]) + '</figcaption></figure></section>' +
      '<section class="rt-rail-sec" id="rt-rail"><h2>' + t("Як проходить візит від дверей до результату") + '</h2><ol class="rt-rail">' +
      rail.map(function (r) { return '<li><time>' + esc(r[0]) + '</time><b>' + t(r[1]) + '</b><span>' + t(r[2]) + '</span></li>'; }).join("") +
      '</ol></section>' +
      '<section class="rt-menu-sec" id="rt-menu"><h2>' + t("Послуги і ціни від " + minPrice() + " грн") + '</h2><ul class="rt-menu">' + menu + '</ul></section>' +
      gallery() + capture() + tail() +
      '<section class="rt-end"><div><h2>' + t("Чекаємо на вас " + D.h) + '</h2><p class="rt-sub" style="margin:8px 0 18px">' + t("Без передоплати: фінальна вартість зрозуміла ще до початку візиту.") + '</p>' + cta("Записатися", "", null, "без дзвінків") + '</div>' + map() + '</section>' +
      '</main><footer class="rt-foot">' + demoNote() + '</footer>' + fab() + '</div>';
  }

  function picker() {
    var A = Object.keys(ARCHETYPES);
    var av = document.createElement("link"); av.rel = "stylesheet"; av.href = "../../assets/avenue.css"; document.head.appendChild(av);
    var fl = document.createElement("link"); fl.rel = "stylesheet"; fl.href = "https://fonts.googleapis.com/css2?family=" + FONTS.brass + "&display=swap"; document.head.appendChild(fl);
    if (window.AVBrand && AVBrand.applyTheme) AVBrand.applyTheme(AVBrand.getTheme());
    document.title = "Сім концепцій демо-сайтів · Avenue Digital";
    app.innerHTML = '<div class="pick"><h1 style="font:600 clamp(28px,5vw,44px)/1.1 Literata,Georgia,serif">7 концепцій дизайну на кожну нішу</h1><p style="max-width:60ch;margin:12px 0 28px;color:var(--mute,#485850)">Обирайте будь-яку архітектуру і перевіряйте живий запис клієнта. Для барбершопу відкрита також <a href="../barbershop/" style="color:var(--acc-ink,#125435)">окрема галерея 7 авторських сайтів →</a></p>' +
      Object.keys(NICHES).map(function (k) {
        var N = NICHES[k];
        return '<section style="border-top:1px solid var(--line,rgba(10,20,15,.12));padding:20px 0;display:grid;gap:10px"><h2 style="font:600 20px/1.2 Literata,Georgia,serif">' + esc(N.name) + ' · ' + esc(N.kind) + '</h2><p style="display:flex;flex-wrap:wrap;gap:8px"><a class="pick-pill" href="../' + k + '/">Флагман ніші</a>' +
          A.map(function (x) { return '<a class="pick-pill" href="?n=' + k + '&a=' + x + '">' + ARCHETYPES[x].title + '</a>'; }).join("") + '</p></section>';
      }).join("") + '</div>';
  }

  // Пігулки з живим часом: тільки «сьогодні о …» або «завтра о …», інакше лишається запасний текст.
  function fillPills() {
    [].forEach.call(app.querySelectorAll("[data-pill]"), function (p) {
      AV.nextFree(p.dataset.pill).then(function (x) { if (x && /^(сьогодні|завтра)/.test(x.text)) { p.textContent = nb(x.text); p.classList.add("is-live"); } });
    });
  }
  // Поведінка спільних блоків: стрілки галереї, меню швидкого зв'язку.
  function wire() {
    var g = el(".gal"); if (g) AV.drag(g);
    app.addEventListener("click", function (e) {
      var b = e.target.closest("[data-g]");
      if (b) { var gl = el(".gal"); gl.scrollBy({ left: +b.dataset.g * gl.clientWidth * 0.8, behavior: AV.RM ? "auto" : "smooth" }); }
      var f = e.target.closest(".fab-b");
      if (f) { var open = f.getAttribute("aria-expanded") !== "true"; f.setAttribute("aria-expanded", String(open)); el("#fab-menu").hidden = !open; }
      var df = e.target.closest("[data-df]");
      if (df) {
        var mode = df.dataset.df;
        [].forEach.call(app.querySelectorAll("[data-df]"), function (c) { c.setAttribute("aria-pressed", String(c === df)); });
        [].forEach.call(app.querySelectorAll(".dl-msg"), function (m) { m.hidden = mode !== "all" && m.dataset.kind !== mode; });
      }
    });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") { var f = el(".fab-b"); if (f && f.getAttribute("aria-expanded") === "true") { f.click(); f.focus(); } } });
  }

  // Старт: шрифти й стиль архетипу, розмітка, потім спільний demo.js (вікно запису, живий час, поява).
  document.documentElement.className = "a-" + a + " n-" + n;
  var st = document.documentElement.style;
  function longest(s) { return Math.max.apply(null, s.split(" ").map(function (w) { return w.length; })); }
  st.setProperty("--len", longest(P.name)); st.setProperty("--wlen", longest(P.word)); st.setProperty("--wtot", P.word.length);
  st.setProperty("--acc", P.pal.acc); st.setProperty("--loud", P.pal.loud); st.setProperty("--whisper", P.pal.whisper); st.setProperty("--deep", P.pal.deep);
  var lf = document.createElement("link"); lf.rel = "stylesheet"; lf.href = "https://fonts.googleapis.com/css2?family=" + FONTS[a] + "&display=swap"; document.head.appendChild(lf);
  ["blocks.css", a + ".css"].forEach(function (h) { var l = document.createElement("link"); l.rel = "stylesheet"; l.href = h; document.head.appendChild(l); });
  document.title = P.name + " · " + P.kind + " · концепція «" + ARCHETYPES[a].title + "»";
  var R = { gazeta: gazeta, catalog: catalog, afisha: afisha, brass: brass, dialog: dialog, ritual: ritual }[a];
  R(); wire();
  var bg = { gazeta: "E9E4DC", catalog: "F6F8F7", afisha: "FFF8F6", brass: "090E0C", dialog: "E6ECE8", ritual: "EAEFE9" }[a];
  AV.init({ v: n, name: P.name, acc: P.pal.acc.slice(1), font: BRAND[a], bg: bg }); ready = true; fillPills();
  // Живий конфіг демо-бізнесу: якщо ціни чи послуги змінились, сторінка перемальовується.
  fetch(API, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ a: "cfg", b: "demo", v: n, tg: "" }) })
    .then(function (r) { return r.json(); })
    .then(function (c) {
      if (!c || !c.services || !c.services.length) return;
      var next = model(c);
      if (JSON.stringify(next.s) === JSON.stringify(D.s)) return;
      D = next; R(); AV.fillFree(app); fillPills(); var g = el(".gal"); if (g) AV.drag(g);
      [].forEach.call(app.querySelectorAll(".rv"), function (x) { x.classList.add("in"); });
    }).catch(function () {});
})();
