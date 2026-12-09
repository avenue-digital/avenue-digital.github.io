/* Спільний рушій руху Avenue Digital: Lenis 1.3.4 + GSAP 3.13.0 ScrollTrigger.
   Лише transform та opacity. Повне вимкнення при prefers-reduced-motion або ?static=1. */
(function () {
  var html = document.documentElement;
  var RM = matchMedia('(prefers-reduced-motion: reduce)').matches || html.classList.contains('static') || /[?&]static=1/.test(location.search);
  var FX = window.FX = {
    RM: RM,
    fine: matchMedia('(hover: hover) and (pointer: fine)').matches,
    ok: !!(window.gsap && window.ScrollTrigger) && !RM,
    lenis: null
  };

  function showAllReveals() {
    [].forEach.call(document.querySelectorAll('.rv, [data-rv]'), function (el) {
      el.classList.add('in');
      el.style.opacity = '';
      el.style.transform = '';
    });
  }

  if (!FX.ok) {
    showAllReveals();
    return;
  }

  html.classList.add('fx');
  gsap.registerPlugin(ScrollTrigger);

  /* Тонка смуга прогресу читання зверху (тільки transform: scaleX) */
  var bar = document.createElement('div');
  bar.className = 'fx-prog';
  bar.setAttribute('aria-hidden', 'true');
  bar.style.cssText = 'position:fixed;left:0;top:0;height:2px;width:100%;z-index:70;background:var(--acc-ink,#1C5537);transform-origin:left;transform:scaleX(0);pointer-events:none';
  document.body.appendChild(bar);
  ScrollTrigger.create({
    start: 0,
    end: 'max',
    onUpdate: function (s) {
      bar.style.transform = 'scaleX(' + s.progress.toFixed(4) + ')';
    }
  });

  /* Плавний скрол Lenis, синхронізований із ScrollTrigger */
  if (window.Lenis) {
    var l = FX.lenis = new Lenis({ lerp: 0.1, wheelMultiplier: 0.95 });
    l.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(function (t) { l.raf(t * 1000); });
    gsap.ticker.lagSmoothing(0);
    document.addEventListener('click', function (e) {
      var a = e.target.closest('a[href^="#"]');
      if (!a || a.getAttribute('href') === '#') return;
      var t = document.querySelector(a.getAttribute('href'));
      if (!t) return;
      e.preventDefault();
      l.scrollTo(t, { offset: -8, duration: 1.15 });
    });
  }

  /* Поява блоків під час скролу (batch / ScrollTrigger, без тремтіння) */
  FX.reveals = function () {
    var els = [].slice.call(document.querySelectorAll('.rv, [data-rv]'));
    if (!els.length) return;
    els.forEach(function (el) { el.classList.add('in'); });
    ScrollTrigger.batch(els, {
      start: 'top 90%',
      once: true,
      onEnter: function (batch) {
        gsap.fromTo(batch,
          { autoAlpha: 0, y: 24 },
          { autoAlpha: 1, y: 0, duration: 0.72, ease: 'power3.out', stagger: 0.08, clearProps: 'transform,opacity,visibility' }
        );
      }
    });
  };

  /* Магнітні CTA-кнопки на десктопі */
  FX.magnetic = function (sel, k) {
    if (!FX.fine) return;
    k = k || 0.24;
    [].forEach.call(document.querySelectorAll(sel), function (b) {
      var x = gsap.quickTo(b, 'x', { duration: 0.45, ease: 'power3.out' });
      var y = gsap.quickTo(b, 'y', { duration: 0.45, ease: 'power3.out' });
      b.addEventListener('pointermove', function (e) {
        var r = b.getBoundingClientRect();
        x((e.clientX - r.left - r.width / 2) * k);
        y((e.clientY - r.top - r.height / 2) * k);
      });
      b.addEventListener('pointerleave', function () { x(0); y(0); });
    });
  };

  /* Промальовка лінії етапів запуску по скролу */
  FX.scrubPath = function (el) {
    if (!el) return;
    var state = { p: 0 };
    gsap.to(state, {
      p: 1,
      ease: 'none',
      scrollTrigger: {
        trigger: el,
        start: 'top 82%',
        end: 'bottom 58%',
        scrub: 0.4
      },
      onUpdate: function () {
        el.style.setProperty('--p', state.p.toFixed(3));
      }
    });
  };

  /* М'який 3D-нахил телефона за курсором у Hero */
  FX.tilt = function (el) {
    if (!el || !FX.fine) return;
    var rx = gsap.quickTo(el, '--rx', { duration: 0.55, ease: 'power3.out', unit: 'deg' });
    var ry = gsap.quickTo(el, '--ry', { duration: 0.55, ease: 'power3.out', unit: 'deg' });
    var active = true;
    ScrollTrigger.create({
      trigger: el.closest('.hero') || el,
      start: 'top bottom',
      end: 'bottom top',
      onToggle: function (s) { active = s.isActive; }
    });
    addEventListener('pointermove', function (e) {
      if (!active || e.pointerType !== 'mouse') return;
      ry(((e.clientX / innerWidth - 0.5) * 12).toFixed(2));
      rx((-(e.clientY / innerHeight - 0.5) * 8).toFixed(2));
    }, { passive: true });
  };
})();
