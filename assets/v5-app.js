/* Avenue Digital v5: чесна вітрина 3x7, симулятор Бот + Пульт, трекер запуску за 1 день та синхронізація 7 ніш. */
(function () {
  'use strict';

  var html = document.documentElement;
  var $ = function (id) { return document.getElementById(id); };
  var isReduced = function () {
    return (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) ||
      html.classList.contains('static') ||
      /[?&]static=1/.test(location.search);
  };
  var Q = new URLSearchParams(location.search);
  var fmt = function (v) { return String(Math.round(v)).replace(/\B(?=(\d{3})+(?!\d))/g, '\u00a0'); };
  var esc = function (s) {
    return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  };
  var safeUrl = function (u) {
    var s = String(u == null ? '' : u).trim();
    return (!s || /^\s*(javascript|data|vbscript):/i.test(s)) ? '' : s;
  };
  var nbsp = function (s) {
    return String(s == null ? '' : s).replace(/(^|[\s(])(в|у|з|із|зі|до|за|на|по|від|о|об|і|й|та|а|не|що|як|для|без|під|над) (?=\S)/gi, '$1$2\u00a0');
  };
  var track = function (name, val) {
    if (typeof window.avTrack === 'function') window.avTrack(name, val);
  };
  var plural = function (n) {
    var m = n % 10, h = n % 100;
    return n + (m === 1 && h !== 11 ? ' запис' : m >= 2 && m <= 4 && (h < 12 || h > 14) ? ' записи' : ' записів');
  };

  function queuedWireframe(slug, nicheId) {
    var s = slug || nicheId || '';
    var grid =
      '<g stroke="currentColor" stroke-opacity="0.08" stroke-width="1">' +
        '<path d="M0 40H320M0 80H320M0 120H320M0 160H320"/>' +
        '<path d="M64 0V200M128 0V200M192 0V200M256 0V200"/>' +
      '</g>';
    var body = '';
    if (s.indexOf('service') >= 0) {
      /* СТО «Бокс і кошторис»: селектор + слайдер пробігу + рядки кошторису з чекбоксами */
      body =
        '<rect x="26" y="22" width="108" height="22" rx="11" fill="var(--acc-ink)" fill-opacity="0.16" stroke="var(--acc-ink)" stroke-opacity="0.55" stroke-width="1.2"/>' +
        '<rect x="142" y="22" width="84" height="22" rx="11" fill="none" stroke="currentColor" stroke-opacity="0.22" stroke-width="1.2"/>' +
        '<path d="M26 60H294" stroke="currentColor" stroke-opacity="0.18" stroke-width="3" stroke-linecap="round"/>' +
        '<path d="M26 60H188" stroke="var(--acc-ink)" stroke-opacity="0.6" stroke-width="3" stroke-linecap="round"/>' +
        '<circle cx="188" cy="60" r="5" fill="var(--card)" stroke="var(--acc-ink)" stroke-width="1.8"/>' +
        '<rect x="26" y="78" width="268" height="28" rx="8" fill="var(--card)" fill-opacity="0.5" stroke="currentColor" stroke-opacity="0.18"/>' +
        '<rect x="36" y="85" width="14" height="14" rx="3.5" fill="var(--acc-ink)" fill-opacity="0.22" stroke="var(--acc-ink)" stroke-opacity="0.7"/>' +
        '<path d="M39.5 92l2.5 2.5 4.5-5" fill="none" stroke="var(--acc-ink)" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>' +
        '<path d="M60 92h112M234 92h46" stroke="currentColor" stroke-opacity="0.32" stroke-width="2.2" stroke-linecap="round"/>' +
        '<rect x="26" y="112" width="268" height="28" rx="8" fill="var(--card)" fill-opacity="0.5" stroke="currentColor" stroke-opacity="0.18"/>' +
        '<rect x="36" y="119" width="14" height="14" rx="3.5" fill="var(--acc-ink)" fill-opacity="0.22" stroke="var(--acc-ink)" stroke-opacity="0.7"/>' +
        '<path d="M39.5 126l2.5 2.5 4.5-5" fill="none" stroke="var(--acc-ink)" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>' +
        '<path d="M60 126h96M234 126h46" stroke="currentColor" stroke-opacity="0.28" stroke-width="2.2" stroke-linecap="round"/>' +
        '<rect x="26" y="146" width="268" height="28" rx="8" fill="var(--card)" fill-opacity="0.3" stroke="currentColor" stroke-opacity="0.14"/>' +
        '<rect x="36" y="153" width="14" height="14" rx="3.5" fill="none" stroke="currentColor" stroke-opacity="0.3"/>' +
        '<path d="M60 160h88" stroke="currentColor" stroke-opacity="0.22" stroke-width="2.2" stroke-linecap="round"/>';
    } else if (s.indexOf('detail') >= 0) {
      /* СТО «Детейлінг-ательє»: сітка до/після з повзунком та трьома зонами */
      body =
        '<rect x="26" y="20" width="268" height="106" rx="12" fill="var(--card)" fill-opacity="0.4" stroke="currentColor" stroke-opacity="0.22"/>' +
        '<path d="M160 20V126" stroke="var(--acc-ink)" stroke-opacity="0.65" stroke-width="1.5"/>' +
        '<circle cx="160" cy="73" r="11" fill="var(--card)" stroke="var(--acc-ink)" stroke-width="1.5"/>' +
        '<path d="M156 73h8M158 70l-3 3 3 3M162 70l3 3-3 3" fill="none" stroke="var(--acc-ink)" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/>' +
        '<path d="M44 46L138 104M44 74L110 112M190 42C222 42 248 64 268 96" fill="none" stroke="currentColor" stroke-opacity="0.18" stroke-width="1.4" stroke-linecap="round"/>' +
        '<rect x="26" y="138" width="82" height="36" rx="9" fill="var(--acc-ink)" fill-opacity="0.14" stroke="var(--acc-ink)" stroke-opacity="0.5"/>' +
        '<rect x="119" y="138" width="82" height="36" rx="9" fill="var(--card)" fill-opacity="0.4" stroke="currentColor" stroke-opacity="0.18"/>' +
        '<rect x="212" y="138" width="82" height="36" rx="9" fill="var(--card)" fill-opacity="0.4" stroke="currentColor" stroke-opacity="0.18"/>';
    } else if (s.indexOf('atelier') >= 0) {
      /* Манікюр «Майстерня тону»: палітра свотчів і три картки форм */
      body =
        '<circle cx="64" cy="48" r="13" fill="var(--av-brass)" fill-opacity="0.28" stroke="var(--av-brass)" stroke-opacity="0.55"/>' +
        '<circle cx="112" cy="48" r="13" fill="currentColor" fill-opacity="0.14" stroke="currentColor" stroke-opacity="0.28"/>' +
        '<circle cx="160" cy="48" r="17" fill="none" stroke="var(--acc-ink)" stroke-opacity="0.7" stroke-width="1.5"/>' +
        '<circle cx="160" cy="48" r="12" fill="var(--acc-ink)" fill-opacity="0.28"/>' +
        '<circle cx="208" cy="48" r="13" fill="currentColor" fill-opacity="0.12" stroke="currentColor" stroke-opacity="0.28"/>' +
        '<circle cx="256" cy="48" r="13" fill="var(--av-brass)" fill-opacity="0.16" stroke="currentColor" stroke-opacity="0.25"/>' +
        '<rect x="30" y="84" width="78" height="90" rx="12" fill="var(--card)" fill-opacity="0.48" stroke="var(--acc-ink)" stroke-opacity="0.45"/>' +
        '<path d="M56 122C56 106 82 106 82 122V140H56Z" fill="var(--acc-ink)" fill-opacity="0.15" stroke="var(--acc-ink)" stroke-opacity="0.45"/>' +
        '<path d="M44 156h50" stroke="currentColor" stroke-opacity="0.3" stroke-width="2.2" stroke-linecap="round"/>' +
        '<rect x="121" y="84" width="78" height="90" rx="12" fill="var(--card)" fill-opacity="0.42" stroke="currentColor" stroke-opacity="0.18"/>' +
        '<path d="M147 122C147 108 173 108 173 122V140H147Z" fill="none" stroke="currentColor" stroke-opacity="0.28"/>' +
        '<path d="M135 156h50" stroke="currentColor" stroke-opacity="0.24" stroke-width="2.2" stroke-linecap="round"/>' +
        '<rect x="212" y="84" width="78" height="90" rx="12" fill="var(--card)" fill-opacity="0.42" stroke="currentColor" stroke-opacity="0.18"/>' +
        '<rect x="238" y="109" width="26" height="31" rx="6" fill="none" stroke="currentColor" stroke-opacity="0.28"/>' +
        '<path d="M226 156h50" stroke="currentColor" stroke-opacity="0.24" stroke-width="2.2" stroke-linecap="round"/>';
    } else if (s.indexOf('nails-club') >= 0) {
      /* Манікюр «Абонемент-студія»: картка гостя + цикл 21 день */
      body =
        '<rect x="34" y="24" width="252" height="92" rx="14" fill="var(--card)" fill-opacity="0.52" stroke="currentColor" stroke-opacity="0.22"/>' +
        '<path d="M52 50h96M52 66h64" stroke="currentColor" stroke-opacity="0.32" stroke-width="2.4" stroke-linecap="round"/>' +
        '<rect x="220" y="42" width="46" height="22" rx="11" fill="var(--acc-ink)" fill-opacity="0.18" stroke="var(--acc-ink)" stroke-opacity="0.5"/>' +
        '<path d="M52 92H268" stroke="currentColor" stroke-opacity="0.15" stroke-dasharray="4 4"/>' +
        '<path d="M46 146H274" stroke="currentColor" stroke-opacity="0.18" stroke-dasharray="3 4"/>' +
        '<circle cx="64" cy="146" r="10" fill="var(--acc-ink)" fill-opacity="0.24" stroke="var(--acc-ink)" stroke-opacity="0.7"/>' +
        '<circle cx="112" cy="146" r="10" fill="var(--acc-ink)" fill-opacity="0.24" stroke="var(--acc-ink)" stroke-opacity="0.7"/>' +
        '<circle cx="160" cy="146" r="10" fill="var(--av-brass)" fill-opacity="0.28" stroke="var(--av-brass)" stroke-opacity="0.75"/>' +
        '<circle cx="208" cy="146" r="10" fill="var(--card)" stroke="currentColor" stroke-opacity="0.28"/>' +
        '<circle cx="256" cy="146" r="10" fill="var(--card)" stroke="currentColor" stroke-opacity="0.28"/>';
    } else if (s.indexOf('dental-family') >= 0) {
      /* Стоматологія «Сімейна клініка»: два профілі + план прийому */
      body =
        '<rect x="28" y="24" width="124" height="26" rx="13" fill="var(--acc-ink)" fill-opacity="0.16" stroke="var(--acc-ink)" stroke-opacity="0.55"/>' +
        '<rect x="160" y="24" width="132" height="26" rx="13" fill="var(--card)" fill-opacity="0.38" stroke="currentColor" stroke-opacity="0.18"/>' +
        '<rect x="28" y="64" width="116" height="108" rx="14" fill="var(--card)" fill-opacity="0.5" stroke="currentColor" stroke-opacity="0.22"/>' +
        '<circle cx="86" cy="100" r="16" fill="var(--acc-ink)" fill-opacity="0.15" stroke="var(--acc-ink)" stroke-opacity="0.5"/>' +
        '<path d="M86 93v14M79 100h14" stroke="var(--acc-ink)" stroke-width="1.8" stroke-linecap="round"/>' +
        '<path d="M52 136h68M62 150h48" stroke="currentColor" stroke-opacity="0.28" stroke-width="2.2" stroke-linecap="round"/>' +
        '<rect x="158" y="64" width="134" height="30" rx="9" fill="var(--card)" fill-opacity="0.45" stroke="currentColor" stroke-opacity="0.18"/>' +
        '<rect x="158" y="103" width="134" height="30" rx="9" fill="var(--card)" fill-opacity="0.45" stroke="currentColor" stroke-opacity="0.18"/>' +
        '<rect x="158" y="142" width="134" height="30" rx="9" fill="var(--card)" fill-opacity="0.45" stroke="currentColor" stroke-opacity="0.18"/>' +
        '<path d="M174 79h74M174 118h86M174 157h64" stroke="currentColor" stroke-opacity="0.28" stroke-width="2.2" stroke-linecap="round"/>';
    } else if (s.indexOf('dental-hygiene') >= 0) {
      /* Стоматологія «Календар чисток»: сітка календаря + цикл 6 міс. */
      body =
        '<path d="M40 38H280" stroke="currentColor" stroke-opacity="0.16" stroke-dasharray="3 4"/>' +
        '<circle cx="52" cy="38" r="5" fill="currentColor" fill-opacity="0.25"/>' +
        '<circle cx="98" cy="38" r="5" fill="currentColor" fill-opacity="0.25"/>' +
        '<circle cx="144" cy="38" r="5" fill="currentColor" fill-opacity="0.25"/>' +
        '<circle cx="190" cy="38" r="5" fill="currentColor" fill-opacity="0.25"/>' +
        '<circle cx="236" cy="38" r="5" fill="currentColor" fill-opacity="0.25"/>' +
        '<circle cx="272" cy="38" r="8" fill="var(--acc-ink)" fill-opacity="0.26" stroke="var(--acc-ink)" stroke-width="1.5"/>' +
        '<rect x="34" y="62" width="252" height="112" rx="14" fill="var(--card)" fill-opacity="0.46" stroke="currentColor" stroke-opacity="0.2"/>' +
        '<path d="M34 94H286M97 62V174M160 62V174M223 62V174M34 134H286" stroke="currentColor" stroke-opacity="0.12"/>' +
        '<rect x="167" y="101" width="49" height="26" rx="7" fill="var(--acc-ink)" fill-opacity="0.22" stroke="var(--acc-ink)" stroke-opacity="0.65"/>';
    } else if (s.indexOf('browbar') >= 0) {
      /* Вії та брови «Броу-бар»: матриця експрес-вікон 30 хв */
      body =
        '<path d="M62 54Q104 34 146 50M174 50Q216 34 258 54" fill="none" stroke="var(--av-brass)" stroke-opacity="0.65" stroke-width="2" stroke-linecap="round"/>' +
        '<rect x="34" y="76" width="76" height="36" rx="10" fill="var(--card)" fill-opacity="0.45" stroke="currentColor" stroke-opacity="0.2"/>' +
        '<rect x="122" y="76" width="76" height="36" rx="10" fill="var(--acc-ink)" fill-opacity="0.2" stroke="var(--acc-ink)" stroke-opacity="0.65"/>' +
        '<rect x="210" y="76" width="76" height="36" rx="10" fill="var(--card)" fill-opacity="0.45" stroke="currentColor" stroke-opacity="0.2"/>' +
        '<rect x="34" y="124" width="76" height="36" rx="10" fill="var(--card)" fill-opacity="0.45" stroke="currentColor" stroke-opacity="0.2"/>' +
        '<rect x="122" y="124" width="76" height="36" rx="10" fill="var(--card)" fill-opacity="0.45" stroke="currentColor" stroke-opacity="0.2"/>' +
        '<rect x="210" y="124" width="76" height="36" rx="10" fill="var(--card)" fill-opacity="0.3" stroke="currentColor" stroke-opacity="0.14"/>';
    } else if (s.indexOf('portfolio') >= 0) {
      /* Вії та брови «Галерея погляду»: асиметрична лукбук-сітка */
      body =
        '<rect x="28" y="22" width="134" height="152" rx="14" fill="var(--card)" fill-opacity="0.48" stroke="currentColor" stroke-opacity="0.22"/>' +
        '<circle cx="95" cy="96" r="26" fill="none" stroke="var(--acc-ink)" stroke-opacity="0.45" stroke-dasharray="4 3"/>' +
        '<path d="M95 62v68M61 96h68" stroke="currentColor" stroke-opacity="0.18"/>' +
        '<rect x="174" y="22" width="118" height="70" rx="12" fill="var(--card)" fill-opacity="0.45" stroke="currentColor" stroke-opacity="0.2"/>' +
        '<rect x="174" y="104" width="118" height="70" rx="12" fill="var(--card)" fill-opacity="0.45" stroke="currentColor" stroke-opacity="0.2"/>' +
        '<path d="M192 57h64M192 139h52" stroke="currentColor" stroke-opacity="0.26" stroke-width="2.2" stroke-linecap="round"/>';
    } else if (s.indexOf('groom-club') >= 0) {
      /* Грумінг «Клуб хвостів»: паспорт улюбленця + таймлайн 6 тижнів */
      body =
        '<rect x="30" y="24" width="260" height="90" rx="14" fill="var(--card)" fill-opacity="0.5" stroke="currentColor" stroke-opacity="0.22"/>' +
        '<circle cx="72" cy="69" r="22" fill="var(--acc-ink)" fill-opacity="0.16" stroke="var(--acc-ink)" stroke-opacity="0.55"/>' +
        '<path d="M110 56h104M110 74h76" stroke="currentColor" stroke-opacity="0.3" stroke-width="2.4" stroke-linecap="round"/>' +
        '<rect x="110" y="88" width="54" height="16" rx="8" fill="var(--av-brass)" fill-opacity="0.2" stroke="var(--av-brass)" stroke-opacity="0.5"/>' +
        '<rect x="172" y="88" width="46" height="16" rx="8" fill="none" stroke="currentColor" stroke-opacity="0.22"/>' +
        '<path d="M44 148H276" stroke="currentColor" stroke-opacity="0.18" stroke-width="2.5" stroke-linecap="round"/>' +
        '<path d="M44 148H206" stroke="var(--acc-ink)" stroke-opacity="0.6" stroke-width="2.5" stroke-linecap="round"/>' +
        '<circle cx="206" cy="148" r="6" fill="var(--card)" stroke="var(--acc-ink)" stroke-width="2"/>';
    } else if (s.indexOf('groom-spa') >= 0) {
      /* Грумінг «Спа для порід»: вибір розміру + кроки догляду */
      body =
        '<rect x="28" y="26" width="80" height="58" rx="12" fill="var(--card)" fill-opacity="0.44" stroke="currentColor" stroke-opacity="0.2"/>' +
        '<rect x="120" y="26" width="80" height="58" rx="12" fill="var(--acc-ink)" fill-opacity="0.18" stroke="var(--acc-ink)" stroke-opacity="0.6"/>' +
        '<rect x="212" y="26" width="80" height="58" rx="12" fill="var(--card)" fill-opacity="0.44" stroke="currentColor" stroke-opacity="0.2"/>' +
        '<circle cx="68" cy="55" r="9" fill="none" stroke="currentColor" stroke-opacity="0.32"/>' +
        '<circle cx="160" cy="55" r="13" fill="var(--acc-ink)" fill-opacity="0.2" stroke="var(--acc-ink)" stroke-opacity="0.65"/>' +
        '<circle cx="252" cy="55" r="16" fill="none" stroke="currentColor" stroke-opacity="0.32"/>' +
        '<rect x="28" y="100" width="264" height="32" rx="10" fill="var(--card)" fill-opacity="0.46" stroke="currentColor" stroke-opacity="0.18"/>' +
        '<rect x="28" y="140" width="264" height="32" rx="10" fill="var(--card)" fill-opacity="0.46" stroke="currentColor" stroke-opacity="0.18"/>' +
        '<path d="M48 116h118M48 156h96" stroke="currentColor" stroke-opacity="0.28" stroke-width="2.2" stroke-linecap="round"/>';
    } else if (s.indexOf('course') >= 0) {
      /* Масаж «Курс 10 сеансів»: сітка 2×5 відвіданих сеансів */
      var cells = '';
      for (var ci = 0; ci < 10; ci++) {
        var cx = 34 + (ci % 5) * 52;
        var cy = 34 + Math.floor(ci / 5) * 44;
        var done = ci < 4;
        cells += '<rect x="' + cx + '" y="' + cy + '" width="42" height="34" rx="9" fill="' +
          (done ? 'var(--acc-ink)' : 'var(--card)') + '" fill-opacity="' + (done ? '0.22' : '0.45') +
          '" stroke="' + (done ? 'var(--acc-ink)' : 'currentColor') + '" stroke-opacity="' + (done ? '0.65' : '0.18') + '"/>';
      }
      body = cells +
        '<rect x="34" y="132" width="252" height="38" rx="11" fill="var(--card)" fill-opacity="0.5" stroke="currentColor" stroke-opacity="0.22"/>' +
        '<path d="M54 151h116" stroke="currentColor" stroke-opacity="0.3" stroke-width="2.2" stroke-linecap="round"/>' +
        '<rect x="214" y="141" width="56" height="20" rx="10" fill="var(--acc-ink)" fill-opacity="0.2" stroke="var(--acc-ink)" stroke-opacity="0.55"/>';
    } else {
      /* Масаж «Спорт і відновлення» / універсальний архітектурний ескіз: зони навантаження + вечірні слоти */
      body =
        '<rect x="28" y="24" width="126" height="150" rx="14" fill="var(--card)" fill-opacity="0.48" stroke="currentColor" stroke-opacity="0.22"/>' +
        '<path d="M68 62Q91 48 114 62L120 112Q91 124 62 112Z" fill="none" stroke="currentColor" stroke-opacity="0.3" stroke-width="1.4"/>' +
        '<circle cx="91" cy="76" r="12" fill="var(--acc-ink)" fill-opacity="0.2" stroke="var(--acc-ink)" stroke-opacity="0.65"/>' +
        '<circle cx="91" cy="108" r="8" fill="var(--av-brass)" fill-opacity="0.2" stroke="var(--av-brass)" stroke-opacity="0.6"/>' +
        '<rect x="168" y="24" width="124" height="42" rx="11" fill="var(--card)" fill-opacity="0.45" stroke="currentColor" stroke-opacity="0.18"/>' +
        '<rect x="168" y="78" width="124" height="42" rx="11" fill="var(--acc-ink)" fill-opacity="0.18" stroke="var(--acc-ink)" stroke-opacity="0.6"/>' +
        '<rect x="168" y="132" width="124" height="42" rx="11" fill="var(--card)" fill-opacity="0.45" stroke="currentColor" stroke-opacity="0.18"/>' +
        '<path d="M186 45h66M186 99h72M186 153h58" stroke="currentColor" stroke-opacity="0.28" stroke-width="2.2" stroke-linecap="round"/>';
    }
    return '<svg viewBox="0 0 320 200" preserveAspectRatio="xMidYMid slice" aria-hidden="true">' + grid + body + '</svg>';
  }
  var CHECK_SVG = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';

  /* Повний локальний знімок усіх 7 ніш для синхронного першого кадру, file:// та резерву без мережі. */
  var FALLBACK_DATA = {
    schemaVersion: 1,
    targetPerNiche: 3,
    niches: [
      {
        id: 'barber', name: 'Барбершоп', phrase: 'вашого барбершопу', biz: 'Сталь і Пара', city: 'Барбершоп · Дніпро',
        check: 550, slotsCount: 18, demoKey: 'barber', extraUrl: 'demo/barbershop/', extraLabel: 'Ще 4 живих барбершопи',
        previewNeutralTone: '#0F1C16', examples: ['Борода і Ко', 'Крій Дніпро', 'Бритва на Соборній'],
        nicheLine: 'Для барбершопу: «Батько і син» одним записом, цикл стрижки 3 тижні, абонемент на 5 стрижок.',
        sim: {
          svcs: [
            { id: 'cut', name: 'Чоловіча стрижка', dur: '45 хв', price: 550 },
            { id: 'combo', name: 'Стрижка і борода', dur: '60 хв', price: 800 },
            { id: 'shave', name: 'Королівське гоління', dur: '45 хв', price: 650 }
          ],
          masters: ['Андрій', 'Макс'],
          times: ['11:30', '13:00', '15:30', '18:00'],
          baseRows: [
            { time: '10:00', client: 'Роман', service: 'Чоловіча стрижка', master: 'Андрій', price: 550, source: 'повторний', status: 'confirmed' },
            { time: '15:30', client: 'Віталій', service: 'Стрижка і борода', master: 'Макс', price: 800, source: 'повторний', status: 'confirmed' }
          ]
        },
        flagships: [
          { slot: 1, status: 'live', slug: 'stal', name: 'Сталь і Пара', style: 'Темна латунь', url: 'demo/barbershop/stal/', img: 'assets/phone/barber-stal.jpg', hook: 'Закріплена сцена послуги та стриманий контраст темного салону', eta: '' },
          { slot: 2, status: 'live', slug: 'kriy', name: 'Крій', style: 'Лукбук', url: 'demo/barbershop/kriy/', img: 'assets/phone/barber-kriy.jpg', hook: 'Вибір стрижки по фото робіт замість сухого прайсу', eta: '' },
          { slot: 3, status: 'live', slug: 'probor', name: 'Пробор', style: 'Живе табло', url: 'demo/barbershop/probor/', img: 'assets/phone/barber-probor.jpg', hook: 'Вільні крісла на першому екрані для мережі або великого залу', eta: '' }
        ]
      },
      {
        id: 'sto', name: 'СТО', phrase: 'вашого СТО', biz: 'Шина Плюс', city: 'Шиномонтаж · Дніпро',
        check: 1100, slotsCount: 16, demoKey: 'sto', extraUrl: '', extraLabel: '',
        previewNeutralTone: '#111A22', examples: ['Шина Плюс', 'Гараж №7', 'Ходова Центр'],
        nicheLine: 'Для СТО: бокси як ресурс, нагадування про переобування за правилом +7 °C, держномер у картці.',
        sim: {
          svcs: [
            { id: 'tires', name: 'Переобування R16-R17', dur: '40 хв', price: 900 },
            { id: 'oil', name: 'Заміна оливи й фільтрів', dur: '45 хв', price: 1100 },
            { id: 'check', name: 'Діагностика ходової', dur: '30 хв', price: 500 }
          ],
          masters: ['Бокс 1', 'Бокс 2'],
          times: ['09:00', '11:00', '14:00', '16:30'],
          baseRows: [
            { time: '08:30', client: 'Ігор, АЕ 5521 КМ', service: 'Балансування', master: 'Бокс 1', price: 400, source: 'повторний', status: 'confirmed' },
            { time: '12:00', client: 'Сергій, АА 1234 ВК', service: 'Переобування R16-R17', master: 'Бокс 2', price: 900, source: 'сайт', status: 'confirmed' }
          ]
        },
        flagships: [
          { slot: 1, status: 'live', slug: 'sto-tablo', name: 'Табло', style: 'Живе табло боксів', url: 'demo/sto/', img: 'assets/phone/sto.jpg', hook: 'Вільні бокси та запис авто без живої черги', eta: '' },
          { slot: 2, status: 'queued', slug: 'sto-service', name: 'Бокс і кошторис', style: 'Флагман у черзі', url: '', img: '', hook: 'Інтерактивний підбір робіт під пробіг і марку', eta: 'В розробці' },
          { slot: 3, status: 'queued', slug: 'sto-detail', name: 'Детейлінг-ательє', style: 'Флагман у черзі', url: '', img: '', hook: 'Портфоліо до і після та онлайн-розрахунок', eta: 'В розробці' }
        ]
      },
      {
        id: 'nails', name: 'Манікюр', phrase: 'вашої нейл-студії', biz: 'Мигдаль', city: 'Нейл-студія · Дніпро',
        check: 650, slotsCount: 12, demoKey: 'nails', extraUrl: '', extraLabel: '',
        previewNeutralTone: '#1B1418', examples: ['Мигдаль Studio', 'Ательє Нігтів', 'Френч Бар'],
        nicheLine: 'Для манікюру: корекція за циклом 3 тижні, підбір відтінку до запису, картка роботи.',
        sim: {
          svcs: [
            { id: 'gel', name: 'Манікюр + гель-лак', dur: '90 хв', price: 650 },
            { id: 'kombi', name: 'Зняття й комбі', dur: '60 хв', price: 450 },
            { id: 'ext', name: 'Нарощення нігтів', dur: '120 хв', price: 950 }
          ],
          masters: ['Олена', 'Катерина'],
          times: ['10:00', '12:30', '15:00', '17:30'],
          baseRows: [
            { time: '09:00', client: 'Юлія', service: 'Манікюр + гель-лак', master: 'Олена', price: 650, source: 'повторна', status: 'confirmed' },
            { time: '14:00', client: 'Марта', service: 'Зняття й комбі', master: 'Катерина', price: 450, source: 'сайт', status: 'confirmed' }
          ]
        },
        flagships: [
          { slot: 1, status: 'live', slug: 'nails-palitra', name: 'Палітра', style: 'Примірка відтінку', url: 'demo/nails/', img: 'assets/phone/nails.jpg', hook: 'Вибір відтінку та форми нігтів одразу до візиту', eta: '' },
          { slot: 2, status: 'queued', slug: 'nails-atelier', name: 'Майстерня тону', style: 'Флагман у черзі', url: '', img: '', hook: 'Каталог дизайнів по тривалості та ціні', eta: 'В розробці' },
          { slot: 3, status: 'queued', slug: 'nails-club', name: 'Абонемент-студія', style: 'Флагман у черзі', url: '', img: '', hook: 'Цикл корекції 21 день і картка постійного гостя', eta: 'В розробці' }
        ]
      },
      {
        id: 'dental', name: 'Стоматологія', phrase: 'вашої стоматології', biz: 'Посмішка', city: 'Стоматологія · Дніпро',
        check: 1500, slotsCount: 14, demoKey: 'dental', extraUrl: '', extraLabel: '',
        previewNeutralTone: '#0E1A1C', examples: ['Посмішка Клінік', 'Біла Емаль', 'Дента Центр'],
        nicheLine: 'Для стоматології: анкета до візиту, прозорий план лікування і нагадування про чистку.',
        sim: {
          svcs: [
            { id: 'exam', name: 'Огляд і план лікування', dur: '30 хв', price: 500 },
            { id: 'air', name: 'Чистка AirFlow', dur: '60 хв', price: 1500 },
            { id: 'caries', name: 'Лікування карієсу', dur: '60 хв', price: 1900 }
          ],
          masters: ['Ірина', 'Сергій'],
          times: ['09:30', '11:30', '14:30', '17:00'],
          baseRows: [
            { time: '10:30', client: 'Олена', service: 'Огляд і план лікування', master: 'Ірина', price: 500, source: 'повторна', status: 'confirmed' },
            { time: '13:00', client: 'Віктор', service: 'Чистка AirFlow', master: 'Сергій', price: 1500, source: 'сайт', status: 'confirmed' }
          ]
        },
        flagships: [
          { slot: 1, status: 'live', slug: 'dental-koshtorys', name: 'Прозорий кошторис', style: 'Ціна до візиту', url: 'demo/dental/', img: 'assets/phone/dental.jpg', hook: 'Чесна вилка цін лікування та запис до конкретного лікаря', eta: '' },
          { slot: 2, status: 'queued', slug: 'dental-family', name: 'Сімейна клініка', style: 'Флагман у черзі', url: '', img: '', hook: 'Окремі профілі для дорослих і дітей, анкета до прийому', eta: 'В розробці' },
          { slot: 3, status: 'queued', slug: 'dental-hygiene', name: 'Календар чисток', style: 'Флагман у черзі', url: '', img: '', hook: 'Нагадування про профогляд кожні 6 місяців у Telegram', eta: 'В розробці' }
        ]
      },
      {
        id: 'lash', name: 'Вії та брови', phrase: 'вашої студії брів і вій', biz: 'Погляд', city: 'Студія вій · Дніпро',
        check: 750, slotsCount: 10, demoKey: 'lash', extraUrl: '', extraLabel: '',
        previewNeutralTone: '#19151B', examples: ['Погляд Бюро', 'Лінія Брів', 'Вії Центр'],
        nicheLine: 'Для брів і вій: вибір ефекту до візиту, нагадування на корекцію за 3 тижні.',
        sim: {
          svcs: [
            { id: 'lash2d', name: 'Нарощення вій 2D', dur: '110 хв', price: 850 },
            { id: 'lami', name: 'Ламінування вій', dur: '60 хв', price: 650 },
            { id: 'brow', name: 'Корекція брів', dur: '45 хв', price: 450 }
          ],
          masters: ['Дарія', 'Аліна'],
          times: ['10:00', '12:30', '15:00', '17:30'],
          baseRows: [
            { time: '10:00', client: 'Аліна', service: 'Корекція брів', master: 'Дарія', price: 450, source: 'повторна', status: 'confirmed' },
            { time: '14:00', client: 'Софія', service: 'Нарощення вій 2D', master: 'Аліна', price: 850, source: 'Instagram', status: 'confirmed' }
          ]
        },
        flagships: [
          { slot: 1, status: 'live', slug: 'lash-prymirka', name: 'Примірка', style: 'Ефект до запису', url: 'demo/lash/', img: 'assets/phone/lash.jpg', hook: "Вибір вигину й об'єму вій на прикладах перед бронюванням", eta: '' },
          { slot: 2, status: 'queued', slug: 'lash-browbar', name: 'Броу-бар', style: 'Флагман у черзі', url: '', img: '', hook: 'Експрес-вікна на корекцію й фарбування за 30 хвилин', eta: 'В розробці' },
          { slot: 3, status: 'queued', slug: 'lash-portfolio', name: 'Галерея погляду', style: 'Флагман у черзі', url: '', img: '', hook: 'Крупні кадри робіт і запис на корекцію за 3 тижні', eta: 'В розробці' }
        ]
      },
      {
        id: 'groom', name: 'Грумінг', phrase: 'вашого грумінг-салону', biz: 'Хвостик', city: 'Грумінг · Дніпро',
        check: 800, slotsCount: 8, demoKey: 'groom', extraUrl: '', extraLabel: '',
        previewNeutralTone: '#141A15', examples: ['Хвостик', 'Пудель Клуб', 'Лапка Грум'],
        nicheLine: 'Для грумінгу: картка улюбленця, порода й вага одразу в записі, нагадування за 6 тижнів.',
        sim: {
          svcs: [
            { id: 'spitz', name: 'Комплекс для шпіца', dur: '90 хв', price: 900 },
            { id: 'hygiene', name: 'Гігієнічна стрижка', dur: '60 хв', price: 700 },
            { id: 'bath', name: 'Купання та вичіс', dur: '75 хв', price: 650 }
          ],
          masters: ['Оля', 'Ірина'],
          times: ['10:30', '13:00', '15:30', '17:00'],
          baseRows: [
            { time: '10:00', client: 'Тоша, пудель', service: 'Гігієнічна стрижка', master: 'Оля', price: 700, source: 'повторний', status: 'confirmed' },
            { time: '13:30', client: 'Бакс, шпіц', service: 'Комплекс для шпіца', master: 'Ірина', price: 900, source: 'сайт', status: 'confirmed' }
          ]
        },
        flagships: [
          { slot: 1, status: 'live', slug: 'groom-kartka', name: 'Картка улюбленця', style: 'Порода і вага в записі', url: 'demo/groom/', img: 'assets/phone/groom.jpg', hook: 'Порода, вага й особливості характеру одразу приходять майстру', eta: '' },
          { slot: 2, status: 'queued', slug: 'groom-club', name: 'Клуб хвостів', style: 'Флагман у черзі', url: '', img: '', hook: 'Історія стрижок і нагадування на комплекс за 6 тижнів', eta: 'В розробці' },
          { slot: 3, status: 'queued', slug: 'groom-spa', name: 'Спа для порід', style: 'Флагман у черзі', url: '', img: '', hook: 'Підбір догляду за типом шерсті та розміром тварини', eta: 'В розробці' }
        ]
      },
      {
        id: 'massage', name: 'Масаж', phrase: 'вашого масажного кабінету', biz: 'Тиша', city: 'Масаж · Дніпро',
        check: 800, slotsCount: 7, demoKey: 'massage', extraUrl: '', extraLabel: '',
        previewNeutralTone: '#121A17', examples: ['Тиша Простір', 'Студія Спина', 'Релакс 60'],
        nicheLine: 'Для масажу: анкета до візиту, абонемент і нагадування про наступний сеанс курсу.',
        sim: {
          svcs: [
            { id: 'back', name: 'Масаж спини', dur: '60 хв', price: 800 },
            { id: 'neck', name: 'Шийна зона', dur: '30 хв', price: 450 },
            { id: 'sport', name: 'Спортивний масаж', dur: '75 хв', price: 1000 }
          ],
          masters: ['Тарас', 'Марина'],
          times: ['11:00', '13:30', '16:00', '19:00'],
          baseRows: [
            { time: '12:00', client: 'Андрій', service: 'Шийна зона', master: 'Тарас', price: 450, source: 'повторний', status: 'confirmed' },
            { time: '16:00', client: 'Наталя', service: 'Масаж спини', master: 'Марина', price: 800, source: 'сайт', status: 'confirmed' }
          ]
        },
        flagships: [
          { slot: 1, status: 'live', slug: 'massage-dykhannia', name: 'Дихання', style: 'Спокійний ритм курсу', url: 'demo/massage/', img: 'assets/phone/massage.jpg', hook: 'Подача без шуму: зони, тривалість і запис на курс сеансів', eta: '' },
          { slot: 2, status: 'queued', slug: 'massage-course', name: 'Курс 10 сеансів', style: 'Флагман у черзі', url: '', img: '', hook: 'Облік залишку абонемента й тихий запис на наступний візит', eta: 'В розробці' },
          { slot: 3, status: 'queued', slug: 'massage-recovery', name: 'Спорт і відновлення', style: 'Флагман у черзі', url: '', img: '', hook: 'Коротка анкета навантаження та швидкий вибір часу ввечері', eta: 'В розробці' }
        ]
      }
    ]
  };

  var initialSource = (window.AV_FLAGSHIPS && Array.isArray(window.AV_FLAGSHIPS.niches) && window.AV_FLAGSHIPS.niches.length)
    ? window.AV_FLAGSHIPS
    : FALLBACK_DATA;
  var NICHES = initialSource.niches;
  var cur = NICHES[0];
  var curSlot = 0;
  var viewMode = 'preview';
  var userInteracted = false;
  var phraseTimer = 0;
  var phoneImgTimer = 0;
  var simPulseTimer = 0;

  var SYNTH_NAMES = {
    barber: ['Дмитро', 'Олександр', 'Максим', 'Іван'],
    sto: ['Артем, АЕ 4812 ВН', 'Денис, АА 9071 КТ', 'Павло, АЕ 3104 СР', 'Юрій, АХ 7720 ММ'],
    nails: ['Оксана', 'Наталя', 'Софія', 'Ірина'],
    dental: ['Марина', 'Олексій', 'Анна', 'Денис'],
    lash: ['Катерина', 'Діана', 'Валерія', 'Таміла'],
    groom: ['Рекс, коргі', 'Міла, мальтезе', 'Сіріус, шпіц', 'Луна, пудель'],
    massage: ['Світлана', 'Костянтин', 'Яна', 'Віталій']
  };

  function primaryLive(x) {
    return (x.flagships || []).filter(function (f) { return f.status === 'live' && f.url; })[0] ||
      { url: 'demo/' + x.demoKey + '/', img: 'assets/phone/' + x.demoKey + '.jpg', name: x.biz };
  }

  function smoothSpline(pts) {
    var d = 'M' + pts[0][0] + ' ' + pts[0][1];
    for (var i = 0; i < pts.length - 1; i++) {
      var p0 = pts[i], p1 = pts[i + 1], mx = ((p0[0] + p1[0]) / 2).toFixed(1);
      d += ' C' + mx + ' ' + p0[1] + ',' + mx + ' ' + p1[1] + ',' + p1[0] + ' ' + p1[1];
    }
    return d;
  }

  /* ===== Hero: чипи, крива Пульта та плавна синхронізація ===== */
  function renderNicheChips() {
    var build = function (attr) {
      return NICHES.map(function (x, i) {
        return '<button class="chip" type="button" ' + attr + '="' + i + '" aria-pressed="' + (x.id === cur.id) + '">' + esc(x.name) + '</button>';
      }).join('');
    };
    if ($('chips')) $('chips').innerHTML = build('data-i');
    if ($('nicheChips')) $('nicheChips').innerHTML = build('data-ni');
  }

  function renderHeroRows() {
    var base = (cur.sim && cur.sim.baseRows) ? cur.sim.baseRows : [];
    var sum = base.reduce(function (a, r) { return a + (r.price || 0); }, 0);
    if ($('rows')) {
      $('rows').innerHTML = base.slice(0, 4).map(function (r) {
        return '<li><time>' + esc(r.time) + '</time><b>' + esc(r.client) + '</b><span>' + esc(r.service) + ' · ' + esc(r.master) + '</span><em>' + esc(r.source) + '</em></li>';
      }).join('');
    }
    if ($('pCount')) $('pCount').textContent = plural(base.length);
    if ($('kSum')) $('kSum').textContent = fmt(sum);
    var fillPct = Math.min(Math.round(base.length / (cur.slotsCount || 12) * 100 + 52), 94);
    if ($('kFill')) $('kFill').textContent = fillPct;
    if ($('kBar')) $('kBar').style.setProperty('--v', fillPct + '%');

    var ys = [26, 22, 23, 16, 18, 12, Math.max(5, 22 - base.length * 4)];
    var xs = [2, 24, 48, 72, 96, 118, 138];
    var d = smoothSpline(xs.map(function (x, i) { return [x, ys[i]]; }));
    if ($('hcLine')) $('hcLine').setAttribute('d', d);
    if ($('hcArea')) $('hcArea').setAttribute('d', d + ' L138 34 L2 34 Z');
    if ($('hcPt')) $('hcPt').setAttribute('cy', ys[ys.length - 1]);
  }

  function layoutLink() {
    var stage = $('stage'), ph = $('phone'), pu = $('heroPult'), lp = $('linkPath');
    if (!stage || !ph || !pu || !lp) return;
    var s = stage.getBoundingClientRect(), p = ph.getBoundingClientRect(), o = pu.getBoundingClientRect();
    if (o.left > p.right) {
      var x1 = p.right - s.left + 4, y1 = p.top - s.top + p.height * 0.72;
      var x2 = o.left - s.left - 4, y2 = o.top - s.top + o.height * 0.58, mx = (x1 + x2) / 2;
      lp.setAttribute('d', 'M' + x1 + ' ' + y1 + ' C' + mx + ' ' + y1 + ' ' + mx + ' ' + y2 + ' ' + x2 + ' ' + y2);
    } else {
      lp.setAttribute('d', '');
    }
  }
  addEventListener('resize', layoutLink);

  /* ===== 2. Чесна вітрина 3x7 з data/flagships.json ===== */
  function renderFlagships() {
    var grid = $('flagshipGrid');
    if (!grid) return;
    var fs = cur.flagships || [];
    grid.innerHTML = fs.map(function (f, i) {
      var liveUrl = safeUrl(f.url);
      var liveImg = safeUrl(f.img);
      var isLive = f.status === 'live' && !!liveUrl;
      var art = isLive && liveImg
        ? '<img src="' + esc(liveImg) + '" alt="' + esc(cur.name + ': ' + f.name) + '" width="390" height="844" loading="lazy">'
        : '<div class="fs-queued-art">' + queuedWireframe(f.slug, cur.id) + '<span class="fs-queued-eta">' + esc(f.eta || 'В розробці') + '</span></div>';
      return '<button type="button" class="fs-card spot-card" data-fi="' + i + '" aria-pressed="' + (i === curSlot) + '">' +
        '<span class="fs-art">' + art + '</span>' +
        '<span class="fs-meta"><span class="fs-style">' + esc(f.style) + '</span><span class="tag ' + (isLive ? 'ok' : '') + '">' + (isLive ? 'Наживо' : 'Черга') + '</span></span>' +
        '<span class="fs-body"><span class="fs-name">' + esc(f.name) + '</span><span class="fs-hook">' + esc(f.hook) + '</span></span>' +
        '</button>';
    }).join('');

    var extra = $('sitesExtraLink');
    if (extra) {
      var extraHref = safeUrl(cur.extraUrl);
      if (extraHref && cur.extraLabel) {
        extra.hidden = false;
        extra.href = extraHref;
        extra.innerHTML = esc(cur.extraLabel) + ' <span aria-hidden="true">→</span>';
      } else {
        extra.hidden = true;
      }
    }

    var sel = fs[curSlot] || fs[0];
    if (!sel) return;
    var selUrl = safeUrl(sel.url);
    var selImg = safeUrl(sel.img);
    var live = sel.status === 'live' && !!selUrl;
    if (!live && viewMode === 'live') viewMode = 'preview';
    var viewModeEl = $('spViewMode');
    if (viewModeEl) {
      var liveBtn = viewModeEl.querySelector('[data-vm="live"]');
      if (liveBtn) liveBtn.disabled = !live;
      [].forEach.call(viewModeEl.children, function (b) { b.setAttribute('aria-pressed', b.dataset.vm === viewMode); });
    }

    if ($('spUrl')) $('spUrl').textContent = live ? 'avenue-digital.github.io/' + sel.url : 'avenue-digital.github.io/#zayavka';
    if ($('spTitle')) $('spTitle').textContent = nbsp(cur.name + ': ' + sel.name);
    if ($('spDesc')) {
      $('spDesc').textContent = live
        ? sel.hook + '. Прайс, фото, світла й\u00a0темна тема та\u00a0онлайн-запис у\u00a0єдиному стилі.'
        : sel.hook + '. Слот ще\u00a0в\u00a0розробці: залиште заявку, і\u00a0ми\u00a0зберемо його під\u00a0ваш бізнес першочергово.';
    }
    if ($('spMeta')) {
      $('spMeta').innerHTML = '<span>Ніша: ' + esc(cur.name) + '</span><span>Середній чек ' + fmt(cur.check) + ' грн</span><span>' + (live ? 'Запуск за 1 день' : 'В розробці') + '</span>';
    }

    var spStatus = $('spStatus'), spCta = $('spCta'), spTry = $('spTry');
    if (live) {
      if (spStatus) { spStatus.className = 'tag ok'; spStatus.textContent = 'Живе демо працює'; }
      if (spCta) {
        spCta.href = selUrl;
        spCta.removeAttribute('data-interest');
        spCta.innerHTML = 'Відкрити живий сайт <span class="arr" aria-hidden="true">→</span>';
      }
      if (spTry) {
        spTry.href = '#zayavka';
        spTry.textContent = 'Приміряти зі\u00a0своєю назвою \u2193';
        spTry.dataset.interest = 'Примірка: ' + cur.name + ' · ' + sel.name;
      }
    } else {
      if (spStatus) { spStatus.className = 'tag'; spStatus.textContent = 'В розробці / черга'; }
      if (spCta) {
        spCta.href = '#zayavka';
        spCta.dataset.interest = 'Слот: ' + cur.name + ' · ' + sel.name;
        spCta.innerHTML = 'Замовити цей слот <span class="arr" aria-hidden="true">↓</span>';
      }
      if (spTry) {
        spTry.href = '#sites';
        spTry.removeAttribute('data-interest');
        spTry.textContent = 'Подивитись іншу нішу \u2191';
      }
    }

    var box = $('spPreviewBox'), frame = $('spLiveFrame'), srBody = $('srBody'), scr = $('spScr');
    if (viewMode === 'live' && live) {
      if (box) box.hidden = true;
      if (frame) {
        frame.hidden = false;
        if (frame.getAttribute('src') !== selUrl) frame.src = selUrl;
      }
      if (srBody) srBody.style.padding = '0';
    } else {
      if (box) box.hidden = false;
      if (frame) {
        frame.hidden = true;
        if (frame.getAttribute('src')) frame.removeAttribute('src');
      }
      if (srBody) srBody.style.padding = '';
      if (scr) {
        scr.innerHTML = live && selImg
          ? '<img src="' + esc(selImg) + '" alt="' + esc(cur.name + ': ' + sel.name) + '" width="390" height="844" loading="lazy">'
          : '<div class="fs-queued-art is-portrait">' + queuedWireframe(sel.slug, cur.id) + '<div class="fs-queued-caption"><small>Флагман у черзі</small><b>' + esc(sel.name) + '</b></div></div>';
      }
    }
  }

  /* ===== 3. Zero-Exit Split-Screen симулятор (#simulator) ===== */
  var simState = {
    nicheId: 'barber',
    mobilePane: 'bot',
    botStep: 'service',
    selectedServiceIdx: 0,
    selectedMasterIdx: 0,
    selectedTimeIdx: 0,
    unseenCount: 0,
    lastEvent: null,
    pultRows: [],
    archivedConfirmedCount: 0,
    archivedConfirmedRev: 0,
    cancelledCount: 0,
    bookingSeq: 0,
    hasStarted: false,
    messages: []
  };

  function getSimNiche() {
    for (var i = 0; i < NICHES.length; i++) {
      if (NICHES[i].id === simState.nicheId) return NICHES[i];
    }
    return cur;
  }

  function isSlotOccupied(masterName, timeStr) {
    for (var i = 0; i < simState.pultRows.length; i++) {
      var r = simState.pultRows[i];
      if (r.status !== 'cancelled' && r.master === masterName && r.time === timeStr) return true;
    }
    return false;
  }

  function firstFreeTimeIdx(niche, masterIdx) {
    var s = niche.sim || {};
    var masters = s.masters || [];
    var times = s.times || [];
    var masterName = masters[masterIdx] || masters[0] || '';
    for (var i = 0; i < times.length; i++) {
      if (!isSlotOccupied(masterName, times[i])) return i;
    }
    return -1;
  }

  function simTotals() {
    var confirmedRev = simState.archivedConfirmedRev;
    var confirmedCount = simState.archivedConfirmedCount;
    var pendingRev = 0;
    var pendingCount = 0;
    for (var i = 0; i < simState.pultRows.length; i++) {
      var r = simState.pultRows[i];
      if (r.status === 'confirmed') {
        confirmedRev += r.price || 0;
        confirmedCount += 1;
      } else if (r.status === 'pending') {
        pendingRev += r.price || 0;
        pendingCount += 1;
      }
    }
    return {
      activeCount: confirmedCount + pendingCount,
      confirmedRev: confirmedRev,
      pendingRev: pendingRev
    };
  }

  function triggerConnectorPulse() {
    var conn = document.querySelector('[data-sim-connector]');
    if (!conn) return;
    clearTimeout(simPulseTimer);
    conn.classList.remove('is-pulsing');
    if (isReduced()) return;
    void conn.offsetWidth;
    conn.classList.add('is-pulsing');
    simPulseTimer = setTimeout(function () {
      conn.classList.remove('is-pulsing');
    }, 360);
  }

  function simAnnounce(text) {
    var el = document.querySelector('[data-sim-announce]');
    if (el) el.textContent = text;
  }

  function simDispatch(action) {
    var niche = getSimNiche();
    var sim = niche.sim || { svcs: [], masters: [], times: [], baseRows: [] };

    switch (action.type) {
      case 'SELECT_NICHE': {
        var nextNiche = action.niche || niche;
        var nextSim = nextNiche.sim || { svcs: [], masters: [], times: [], baseRows: [] };
        clearTimeout(simPulseTimer);
        var conn = document.querySelector('[data-sim-connector]');
        if (conn) conn.classList.remove('is-pulsing');

        simState.nicheId = nextNiche.id;
        simState.botStep = 'service';
        simState.selectedServiceIdx = 0;
        simState.selectedMasterIdx = 0;
        simState.selectedTimeIdx = 0;
        simState.unseenCount = 0;
        simState.lastEvent = null;
        simState.archivedConfirmedCount = 0;
        simState.archivedConfirmedRev = 0;
        simState.cancelledCount = 0;
        simState.bookingSeq = 0;
        simState.hasStarted = false;
        simState.pultRows = (nextSim.baseRows || []).slice(0, 4).map(function (r, idx) {
          return {
            id: 'base-' + idx,
            time: r.time,
            client: r.client,
            service: r.service,
            master: r.master,
            price: r.price,
            source: r.source,
            status: r.status || 'confirmed',
            isFresh: false
          };
        });
        simState.messages = [
          {
            who: 'bot',
            text: 'Вітаємо у\u00a0«' + nextNiche.biz + '». Оберіть послугу, і\u00a0запис одразу прилетить у\u00a0Пульт власника.'
          }
        ];
        simAnnounce('');
        renderSimulator();
        return;
      }

      case 'PICK_SERVICE': {
        if (simState.botStep !== 'service') return;
        var svc = sim.svcs[action.idx];
        if (!svc) return;
        simState.selectedServiceIdx = action.idx;
        simState.botStep = 'slot';
        var freeIdx = firstFreeTimeIdx(niche, simState.selectedMasterIdx);
        simState.selectedTimeIdx = freeIdx >= 0 ? freeIdx : 0;
        simState.messages.push({ who: 'user', text: svc.name + ' (' + fmt(svc.price) + ' грн)' });
        simState.messages.push({
          who: 'bot',
          text: niche.id === 'sto' ? 'Оберіть бокс та\u00a0зручний час:' : 'Оберіть майстра та\u00a0вільний час:'
        });
        if (!simState.hasStarted) {
          simState.hasStarted = true;
          track('sim_start', niche.id);
        }
        renderSimulator();
        return;
      }

      case 'PICK_MASTER': {
        if (simState.botStep !== 'slot') return;
        if (!sim.masters[action.idx]) return;
        simState.selectedMasterIdx = action.idx;
        var nextFree = firstFreeTimeIdx(niche, action.idx);
        simState.selectedTimeIdx = nextFree >= 0 ? nextFree : -1;
        renderSimulator();
        return;
      }

      case 'PICK_TIME': {
        if (simState.botStep !== 'slot') return;
        var timeStr = sim.times[action.idx];
        var masterName = sim.masters[simState.selectedMasterIdx] || sim.masters[0] || '';
        if (!timeStr || isSlotOccupied(masterName, timeStr)) return;
        simState.selectedTimeIdx = action.idx;
        simState.botStep = 'confirm';
        var pickedSvc = sim.svcs[simState.selectedServiceIdx] || sim.svcs[0];
        simState.messages.push({ who: 'user', text: masterName + ', ' + timeStr });
        simState.messages.push({
          who: 'bot',
          text: 'Перевірте деталі запису: ' + pickedSvc.name + ', ' + masterName + ' о\u00a0' + timeStr + '.'
        });
        renderSimulator();
        return;
      }

      case 'BACK_STEP': {
        if (simState.botStep === 'confirm') {
          simState.botStep = 'slot';
          if (simState.messages.length >= 3) simState.messages.length -= 2;
        } else if (simState.botStep === 'slot') {
          simState.botStep = 'service';
          if (simState.messages.length >= 3) simState.messages.length -= 2;
        } else {
          return;
        }
        renderSimulator();
        return;
      }

      case 'SUBMIT_BOOKING': {
        if (simState.botStep !== 'confirm') return;
        var bSvc = sim.svcs[simState.selectedServiceIdx] || sim.svcs[0];
        var bMaster = sim.masters[simState.selectedMasterIdx] || sim.masters[0];
        var bTime = sim.times[simState.selectedTimeIdx] || sim.times[0];
        if (!bSvc || !bMaster || !bTime) return;
        if (isSlotOccupied(bMaster, bTime)) return;

        simState.botStep = 'sent';
        simState.bookingSeq += 1;
        var names = SYNTH_NAMES[niche.id] || ['Клієнт'];
        var clientName = names[(simState.bookingSeq - 1) % names.length];

        var newRow = {
          id: 'sim-' + simState.bookingSeq,
          time: bTime,
          client: clientName,
          service: bSvc.name,
          master: bMaster,
          price: bSvc.price,
          source: 'бот',
          status: 'pending',
          isFresh: true
        };

        simState.pultRows.forEach(function (r) { r.isFresh = false; });
        simState.pultRows.unshift(newRow);
        while (simState.pultRows.length > 4) {
          var dropped = simState.pultRows.pop();
          if (dropped && dropped.status === 'confirmed') {
            simState.archivedConfirmedCount += 1;
            simState.archivedConfirmedRev += dropped.price || 0;
          }
        }

        if (simState.mobilePane === 'bot') {
          simState.unseenCount += 1;
        }
        simState.lastEvent = { id: newRow.id, type: 'created', ts: Date.now() };
        simState.messages.push({
          who: 'bot',
          text: 'Заявку на\u00a0' + bTime + ' надіслано. Очікуємо підтвердження власника.'
        });

        triggerConnectorPulse();
        simAnnounce('Новий запис у Пульті: ' + bSvc.name + ' о ' + bTime + ', очікує підтвердження.');
        track('sim_submit', niche.id);
        renderSimulator();
        return;
      }

      case 'OWNER_CONFIRM': {
        var cRow = null;
        for (var ci = 0; ci < simState.pultRows.length; ci++) {
          if (simState.pultRows[ci].id === action.rowId) { cRow = simState.pultRows[ci]; break; }
        }
        if (!cRow || cRow.status !== 'pending') return;
        cRow.status = 'confirmed';
        cRow.isFresh = true;
        simState.lastEvent = { id: cRow.id, type: 'confirmed', ts: Date.now() };
        simState.messages.push({
          who: 'bot',
          text: 'Власник підтвердив ваш запис: ' + cRow.service + ' (' + cRow.master + ', ' + cRow.time + '). Нагадаємо за\u00a0день у\u00a0Telegram.'
        });
        triggerConnectorPulse();
        simAnnounce('Запис підтверджено: ' + cRow.service + ' на ' + cRow.time + '. Виручка оновлена.');
        track('sim_owner_confirm', niche.id);
        renderSimulator();
        return;
      }

      case 'OWNER_CANCEL': {
        var xRow = null;
        for (var xi = 0; xi < simState.pultRows.length; xi++) {
          if (simState.pultRows[xi].id === action.rowId) { xRow = simState.pultRows[xi]; break; }
        }
        if (!xRow || xRow.status !== 'pending') return;
        xRow.status = 'cancelled';
        xRow.isFresh = false;
        simState.cancelledCount += 1;
        simState.lastEvent = { id: xRow.id, type: 'cancelled', ts: Date.now() };
        simState.messages.push({
          who: 'bot',
          text: 'Запис на\u00a0' + xRow.time + ' (' + xRow.master + ') скасовано. Вікно знову вільне.'
        });
        triggerConnectorPulse();
        simAnnounce('Запис скасовано: вікно ' + xRow.time + ' знову вільне.');
        track('sim_owner_cancel', niche.id);
        renderSimulator();
        return;
      }

      case 'SWITCH_MOBILE_PANE': {
        if (action.pane !== 'bot' && action.pane !== 'pult') return;
        simState.mobilePane = action.pane;
        if (action.pane === 'pult') {
          simState.unseenCount = 0;
        }
        renderSimulator();
        return;
      }

      case 'RESET_FLOW': {
        simState.botStep = 'service';
        simState.selectedServiceIdx = 0;
        simState.selectedMasterIdx = 0;
        var rstFree = firstFreeTimeIdx(niche, 0);
        simState.selectedTimeIdx = rstFree >= 0 ? rstFree : 0;
        simState.messages.push({
          who: 'bot',
          text: 'Готово до\u00a0нового запису. Оберіть наступну послугу:'
        });
        if (simState.messages.length > 10) {
          simState.messages = simState.messages.slice(-8);
        }
        renderSimulator();
        return;
      }
    }
  }

  function renderSimulator() {
    var root = $('simulator');
    if (!root) return;
    var niche = getSimNiche();
    var sim = niche.sim || { svcs: [], masters: [], times: [], baseRows: [] };

    /* 1. Мобільні вкладки + бейдж */
    var tabs = root.querySelectorAll('[data-sim-pane]');
    [].forEach.call(tabs, function (t) {
      var on = t.dataset.simPane === simState.mobilePane;
      t.setAttribute('aria-selected', String(on));
      t.tabIndex = on ? 0 : -1;
    });
    var badge = root.querySelector('[data-sim-badge]');
    if (badge) {
      badge.textContent = String(simState.unseenCount);
      badge.hidden = simState.unseenCount <= 0;
    }
    if ($('simBotPane')) $('simBotPane').classList.toggle('is-hidden', simState.mobilePane !== 'bot');
    if ($('simPultPane')) $('simPultPane').classList.toggle('is-hidden', simState.mobilePane !== 'pult');

    /* 2. Заголовки панелей */
    var av = root.querySelector('[data-sim-av]');
    var biz = root.querySelector('[data-sim-biz]');
    var nLbl = root.querySelector('[data-sim-niche-label]');
    if (av) av.textContent = niche.biz ? niche.biz.charAt(0) : 'А';
    if (biz) biz.textContent = niche.biz;
    if (nLbl) nLbl.textContent = niche.city || niche.name;

    /* 3. Чат бота */
    var chat = root.querySelector('[data-sim-chat]');
    if (chat) {
      chat.innerHTML = simState.messages.map(function (m) {
        return '<div class="sim-bubble ' + (m.who === 'user' ? 'is-user' : 'is-bot') + '">' + esc(m.text) + '</div>';
      }).join('');
      chat.scrollTop = chat.scrollHeight;
    }

    /* 4. Кроки контролів бота */
    var stepService = root.querySelector('[data-sim-step="service"]');
    var stepSlot = root.querySelector('[data-sim-step="slot"]');
    var stepConfirm = root.querySelector('[data-sim-step="confirm"]');
    var stepSent = root.querySelector('[data-sim-step="sent"]');

    if (stepService) stepService.hidden = simState.botStep !== 'service';
    if (stepSlot) stepSlot.hidden = simState.botStep !== 'slot';
    if (stepConfirm) stepConfirm.hidden = simState.botStep !== 'confirm';
    if (stepSent) stepSent.hidden = simState.botStep !== 'sent';

    var curSvc = sim.svcs[simState.selectedServiceIdx] || sim.svcs[0] || { name: '', dur: '', price: 0 };
    var curMaster = sim.masters[simState.selectedMasterIdx] || sim.masters[0] || '';
    var curTime = sim.times[simState.selectedTimeIdx] || '';

    var priceHint = root.querySelector('[data-sim-price-hint]');
    if (priceHint) priceHint.textContent = fmt(curSvc.price) + ' грн';

    var svcsEl = root.querySelector('[data-sim-services]');
    if (svcsEl) {
      svcsEl.innerHTML = (sim.svcs || []).map(function (s, idx) {
        return '<button type="button" class="sim-opt" data-sim-service="' + idx + '" aria-pressed="' + (idx === simState.selectedServiceIdx && simState.botStep !== 'service') + '">' +
          '<span>' + esc(s.name) + '<small>' + esc(s.dur) + '</small></span>' +
          '<b>' + fmt(s.price) + ' грн</b></button>';
      }).join('');
    }

    var slotTitle = root.querySelector('[data-sim-slot-title]');
    if (slotTitle) slotTitle.textContent = niche.id === 'sto' ? 'Крок 2 з 3 · Бокс і час' : 'Крок 2 з 3 · Майстер і час';
    var slotHint = root.querySelector('[data-sim-slot-hint]');
    if (slotHint) slotHint.textContent = curTime ? (curMaster + ' · ' + curTime) : curMaster;

    var mastersEl = root.querySelector('[data-sim-masters]');
    if (mastersEl) {
      mastersEl.innerHTML = (sim.masters || []).map(function (m, idx) {
        return '<button type="button" class="sim-slot" data-sim-master="' + idx + '" aria-pressed="' + (idx === simState.selectedMasterIdx) + '">' + esc(m) + '</button>';
      }).join('');
    }

    var timesEl = root.querySelector('[data-sim-times]');
    if (timesEl) {
      timesEl.innerHTML = (sim.times || []).map(function (t, idx) {
        var taken = isSlotOccupied(curMaster, t);
        var pressed = !taken && idx === simState.selectedTimeIdx;
        return '<button type="button" class="sim-slot" data-sim-time="' + idx + '" aria-pressed="' + pressed + '"' + (taken ? ' disabled title="Час зайнято"' : '') + '>' +
          esc(t) + (taken ? ' · зайнято' : '') + '</button>';
      }).join('');
    }

    var confirmPrice = root.querySelector('[data-sim-confirm-price]');
    if (confirmPrice) confirmPrice.textContent = fmt(curSvc.price) + ' грн';
    var confirmBox = root.querySelector('[data-sim-confirm-box]');
    if (confirmBox) {
      confirmBox.innerHTML =
        '<div><span>Послуга</span><b>' + esc(curSvc.name) + ' (' + esc(curSvc.dur) + ')</b></div>' +
        '<div><span>' + (niche.id === 'sto' ? 'Бокс' : 'Майстер') + '</span><b>' + esc(curMaster) + '</b></div>' +
        '<div><span>Час і\u00a0вартість</span><b>' + esc(curTime) + ' · ' + fmt(curSvc.price) + ' грн</b></div>';
    }

    var sentBox = root.querySelector('[data-sim-sent-box]');
    if (sentBox) {
      var latest = simState.pultRows[0];
      var isConf = latest && latest.status === 'confirmed';
      var isCanc = latest && latest.status === 'cancelled';
      var sentTitle = isConf ? 'Запис підтверджено власником' : isCanc ? 'Запис скасовано власником' : 'Заявка вже у\u00a0Пульті власника';
      sentBox.innerHTML = '<div class="sim-sent-row">' + CHECK_SVG + '<span><b>' + esc(sentTitle) + '</b><small>' + esc(curSvc.name) + ' · ' + esc(curMaster) + ' · ' + esc(curTime) + '</small></span></div>';
    }

    var backBtn = root.querySelector('[data-sim-back]');
    var submitBtn = root.querySelector('[data-sim-submit]');
    var jumpBtn = root.querySelector('[data-sim-jump-pult]');
    var resetBtn = root.querySelector('[data-sim-reset]');
    if (backBtn) backBtn.hidden = !(simState.botStep === 'slot' || simState.botStep === 'confirm');
    if (submitBtn) submitBtn.hidden = simState.botStep !== 'confirm';
    if (jumpBtn) jumpBtn.hidden = simState.botStep !== 'sent';
    if (resetBtn) resetBtn.hidden = simState.botStep !== 'sent';

    /* 5. Пульт власника: KPI та рядки */
    var totals = simTotals();
    var countEl = root.querySelector('[data-sim-count]');
    var revEl = root.querySelector('[data-sim-rev]');
    var pendEl = root.querySelector('[data-sim-pending]');
    if (countEl) countEl.textContent = String(totals.activeCount);
    if (revEl) revEl.textContent = fmt(totals.confirmedRev) + '\u00a0грн';
    if (pendEl) pendEl.textContent = fmt(totals.pendingRev) + '\u00a0грн';

    var rowsEl = root.querySelector('[data-sim-rows]');
    if (rowsEl) {
      rowsEl.innerHTML = simState.pultRows.map(function (r) {
        var stClass = r.status === 'pending' ? 'pend' : r.status === 'cancelled' ? 'canc' : 'ok';
        var stLabel = r.status === 'pending' ? 'Очікує' : r.status === 'cancelled' ? 'Скасовано' : fmt(r.price) + ' грн';
        var actsHtml = r.status === 'pending'
          ? '<div class="sim-row-acts">' +
              '<button type="button" class="sim-act confirm" data-sim-action="confirm" data-row-id="' + esc(r.id) + '">Підтвердити</button>' +
              '<button type="button" class="sim-act cancel" data-sim-action="cancel" data-row-id="' + esc(r.id) + '">Скасувати</button>' +
            '</div>'
          : '';
        return '<li class="sim-row' + (r.isFresh ? ' is-fresh' : '') + '">' +
          '<div class="sim-row-top">' +
            '<time>' + esc(r.time) + '</time>' +
            '<b>' + esc(r.client) + '</b>' +
            '<span class="sim-sub"><span>' + esc(r.service) + '</span><span>· ' + esc(r.master) + '</span></span>' +
            '<em class="' + stClass + '">' + esc(stLabel) + '</em>' +
          '</div>' +
          actsHtml +
        '</li>';
      }).join('');
    }
  }

  function bindSimulator() {
    var root = $('simulator');
    if (!root) return;

    root.addEventListener('click', function (e) {
      var target = e.target;
      if (!target || !target.closest) return;

      var paneBtn = target.closest('[data-sim-pane]');
      if (paneBtn) {
        userInteracted = true;
        simDispatch({ type: 'SWITCH_MOBILE_PANE', pane: paneBtn.dataset.simPane });
        track('sim_tab_' + paneBtn.dataset.simPane);
        return;
      }
      var svcBtn = target.closest('[data-sim-service]');
      if (svcBtn) {
        userInteracted = true;
        simDispatch({ type: 'PICK_SERVICE', idx: +svcBtn.dataset.simService });
        return;
      }
      var masterBtn = target.closest('[data-sim-master]');
      if (masterBtn) {
        userInteracted = true;
        simDispatch({ type: 'PICK_MASTER', idx: +masterBtn.dataset.simMaster });
        return;
      }
      var timeBtn = target.closest('[data-sim-time]');
      if (timeBtn && !timeBtn.disabled) {
        userInteracted = true;
        simDispatch({ type: 'PICK_TIME', idx: +timeBtn.dataset.simTime });
        return;
      }
      if (target.closest('[data-sim-back]')) {
        userInteracted = true;
        simDispatch({ type: 'BACK_STEP' });
        return;
      }
      if (target.closest('[data-sim-submit]')) {
        userInteracted = true;
        simDispatch({ type: 'SUBMIT_BOOKING' });
        return;
      }
      if (target.closest('[data-sim-jump-pult]')) {
        userInteracted = true;
        simDispatch({ type: 'SWITCH_MOBILE_PANE', pane: 'pult' });
        return;
      }
      if (target.closest('[data-sim-reset]')) {
        userInteracted = true;
        simDispatch({ type: 'RESET_FLOW' });
        return;
      }
      var actBtn = target.closest('[data-sim-action]');
      if (actBtn) {
        userInteracted = true;
        var rowId = actBtn.getAttribute('data-row-id');
        if (actBtn.dataset.simAction === 'confirm') simDispatch({ type: 'OWNER_CONFIRM', rowId: rowId });
        else if (actBtn.dataset.simAction === 'cancel') simDispatch({ type: 'OWNER_CANCEL', rowId: rowId });
      }
    });

    var tablist = root.querySelector('[data-sim-tabs]');
    if (tablist) {
      tablist.addEventListener('keydown', function (e) {
        var tabs = [].slice.call(tablist.querySelectorAll('[data-sim-pane]'));
        var idx = tabs.indexOf(document.activeElement);
        if (idx < 0) return;
        var next = null;
        if (e.key === 'ArrowRight') next = (idx + 1) % tabs.length;
        else if (e.key === 'ArrowLeft') next = (idx - 1 + tabs.length) % tabs.length;
        else if (e.key === 'Home') next = 0;
        else if (e.key === 'End') next = tabs.length - 1;
        if (next !== null) {
          e.preventDefault();
          userInteracted = true;
          simDispatch({ type: 'SWITCH_MOBILE_PANE', pane: tabs[next].dataset.simPane });
          tabs[next].focus();
        }
      });
    }
  }

  /* ===== 5. Інтерактивний трекер «Запуск за 1 день» (#launch) ===== */
  function bindLaunchTracker() {
    var wrap = document.querySelector('[data-launch-tracker]');
    if (!wrap) return;
    var tabs = [].slice.call(wrap.querySelectorAll('[data-launch-step]'));
    var panes = [].slice.call(wrap.querySelectorAll('.ln-pane'));
    var pill = $('lnPill');

    function setStep(idx, moveFocus, emitTrack) {
      if (idx < 0 || idx >= tabs.length) return;
      tabs.forEach(function (t, i) {
        var on = i === idx;
        t.setAttribute('aria-selected', String(on));
        t.tabIndex = on ? 0 : -1;
        if (panes[i]) {
          panes[i].hidden = !on;
          panes[i].setAttribute('aria-hidden', String(!on));
        }
      });
      if (pill) {
        pill.style.transform = 'translateX(calc(' + (idx * 100) + '% + ' + (idx * 6) + 'px))';
      }
      if (moveFocus && tabs[idx]) tabs[idx].focus();
      if (emitTrack) track('launch_step_' + (idx + 1));
    }

    tabs.forEach(function (t, i) {
      t.addEventListener('click', function () {
        userInteracted = true;
        setStep(i, false, true);
      });
      t.addEventListener('keydown', function (e) {
        var n = null;
        if (e.key === 'ArrowRight') n = (i + 1) % tabs.length;
        else if (e.key === 'ArrowLeft') n = (i - 1 + tabs.length) % tabs.length;
        else if (e.key === 'Home') n = 0;
        else if (e.key === 'End') n = tabs.length - 1;
        if (n !== null) {
          e.preventDefault();
          userInteracted = true;
          setStep(n, true, true);
        }
      });
    });

    setStep(0, false, false);
  }

  /* ===== Єдина синхронізація 7 ніш (av:niche) ===== */
  function setNiche(x, quiet) {
    if (!x) return;
    cur = x;
    curSlot = 0;
    window.AV_CUR_NICHE = x;

    var chips = $('chips'), nicheChips = $('nicheChips');
    if (chips) {
      [].forEach.call(chips.children, function (b) {
        b.setAttribute('aria-pressed', String(!!(NICHES[+b.dataset.i] && NICHES[+b.dataset.i].id === x.id)));
      });
    }
    if (nicheChips) {
      [].forEach.call(nicheChips.children, function (b) {
        b.setAttribute('aria-pressed', String(!!(NICHES[+b.dataset.ni] && NICHES[+b.dataset.ni].id === x.id)));
      });
    }

    var ph = $('phrase');
    if (ph) {
      clearTimeout(phraseTimer);
      if (isReduced() || quiet) {
        ph.classList.remove('out');
        ph.textContent = x.phrase;
      } else {
        ph.classList.add('out');
        phraseTimer = setTimeout(function () {
          ph.textContent = x.phrase;
          ph.classList.remove('out');
        }, 140);
      }
    }

    var leadDemo = primaryLive(x);
    var demoUrl = safeUrl(leadDemo.url) || '#sites';
    var demoImg = safeUrl(leadDemo.img);
    if ($('ctaDemo')) $('ctaDemo').href = demoUrl;
    if ($('phone')) $('phone').href = demoUrl;
    if ($('pBiz')) $('pBiz').textContent = x.biz;
    if ($('pAv')) $('pAv').textContent = x.biz.charAt(0);

    var scr = $('scr');
    if (scr && demoImg) {
      clearTimeout(phoneImgTimer);
      var imgs = scr.querySelectorAll('img');
      var lastImg = imgs[imgs.length - 1];
      if (lastImg && lastImg.getAttribute('src') !== demoImg) {
        var img = new Image();
        img.alt = 'Демо-сайт «' + x.biz + '» на телефоні';
        img.width = 390;
        img.height = 844;
        img.src = demoImg;
        if (!isReduced() && !quiet) img.className = 'wipe';
        scr.insertBefore(img, $('sheet'));
        phoneImgTimer = setTimeout(function () {
          [].forEach.call(scr.querySelectorAll('img'), function (node) {
            if (node !== img) node.remove();
          });
        }, isReduced() || quiet ? 0 : 600);
      }
    }
    if ($('sheet')) $('sheet').classList.remove('on');

    renderHeroRows();
    renderFlagships();
    simDispatch({ type: 'SELECT_NICHE', niche: x });
    document.dispatchEvent(new CustomEvent('av:niche', { detail: x }));
  }

  function bindGlobal() {
    var chips = $('chips'), nicheChips = $('nicheChips');
    if (chips) {
      chips.addEventListener('click', function (e) {
        var b = e.target.closest('[data-i]');
        if (b && NICHES[+b.dataset.i] && NICHES[+b.dataset.i].id !== cur.id) {
          userInteracted = true;
          setNiche(NICHES[+b.dataset.i], false);
        }
      });
    }
    if (nicheChips) {
      nicheChips.addEventListener('click', function (e) {
        var b = e.target.closest('[data-ni]');
        if (b && NICHES[+b.dataset.ni] && NICHES[+b.dataset.ni].id !== cur.id) {
          userInteracted = true;
          setNiche(NICHES[+b.dataset.ni], false);
        }
      });
    }

    var grid = $('flagshipGrid');
    if (grid) {
      grid.addEventListener('click', function (e) {
        var b = e.target.closest('[data-fi]');
        if (!b) return;
        userInteracted = true;
        curSlot = +b.dataset.fi;
        renderFlagships();
      });
    }

    var vm = $('spViewMode');
    if (vm) {
      vm.addEventListener('click', function (e) {
        var b = e.target.closest('[data-vm]');
        if (!b || b.disabled) return;
        userInteracted = true;
        viewMode = b.dataset.vm;
        renderFlagships();
      });
    }
  }

  function findNicheById(id) {
    for (var i = 0; i < NICHES.length; i++) {
      if (NICHES[i].id === id) return NICHES[i];
    }
    return null;
  }

  function bootstrap(data) {
    if (data && Array.isArray(data.niches) && data.niches.length) {
      NICHES = data.niches;
      window.AV_FLAGSHIPS = data;
    }
    renderNicheChips();
    if (userInteracted) {
      var active = findNicheById(cur.id) || NICHES[0];
      cur = active;
      renderFlagships();
      return;
    }
    var reqId = Q.get('s');
    var start = findNicheById(reqId) || NICHES[0];
    setNiche(start, true);
    layoutLink();
  }

  /* Первинна синхронна ініціалізація на FALLBACK_DATA (0 CLS), далі точне оновлення з data/flagships.json. */
  bindGlobal();
  bindSimulator();
  bindLaunchTracker();
  bootstrap(null);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(layoutLink);

  if (typeof fetch === 'function' && /^https?:/.test(location.protocol)) {
    fetch('data/flagships.json', { cache: 'no-cache' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (data) { if (data) bootstrap(data); })
      .catch(function () {});
  }
})();
