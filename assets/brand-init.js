/* Avenue Digital: спільний помічник теми та словесного знака без зайвого 3-го шрифту. */
(function () {
  var q = new URLSearchParams(location.search);
  var h = document.documentElement;

  function getTheme() {
    var t = q.get('theme');
    try { t = t || localStorage.getItem('av-theme'); } catch (e) {}
    if (t !== 'light' && t !== 'dark') t = matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    return t;
  }

  function applyTheme(t) {
    h.dataset.theme = t;
    var m = document.querySelector('meta[name="theme-color"]');
    if (m) m.content = t === 'dark' ? '#060D0A' : '#EEF2EF';
    [].forEach.call(document.querySelectorAll('[data-theme-set]'), function (b) {
      b.setAttribute('aria-pressed', b.dataset.themeSet === t);
    });
  }

  function setTheme(t) {
    applyTheme(t);
    try { localStorage.setItem('av-theme', t); } catch (e) {}
  }

  function mountWordmarks() {
    [].forEach.call(document.querySelectorAll('[data-wm]'), function (el) {
      el.innerHTML = WORDMARK_SVG;
    });
  }

  /* Векторний словесний знак «avenue.»: точні геометричні пропорції без шрифту Unbounded */
  var WORDMARK_SVG = '<svg viewBox="0 0 328 54" width="100%" height="100%" fill="none" aria-hidden="true">' +
    '<g fill="currentColor">' +
    '<path d="M23.5 13C12 13 4 21.4 4 33.4C4 45.4 11.8 53 22.8 53C29.4 53 34.4 50 37.5 44.8V52H48.6V14H37.5V21.2C34.4 16 29.5 13 23.5 13ZM26.4 22.6C32.5 22.6 36.8 27 36.8 33.4C36.8 39.8 32.5 43.8 26.4 43.8C20.2 43.8 15.8 39.5 15.8 33.4C15.8 27.3 20.2 22.6 26.4 22.6Z"/>' +
    '<path d="M53.2 14H65.2L75.4 40.6L85.6 14H97.4L81.2 52H69.4L53.2 14Z"/>' +
    '<path d="M120.8 13C108.5 13 100.2 21.4 100.2 33.4C100.2 45.4 108.6 53.2 121.6 53.2C131.1 53.2 138 48.8 140.8 41.6H129.4C127.8 43.8 125.1 45 121.6 45C116.1 45 112.4 41.9 111.6 36.5H142.2C142.4 35.1 142.5 33.6 142.5 32.3C142.5 20.8 134.1 13 120.8 13ZM111.8 28.9C112.8 24 116.2 21.1 121.1 21.1C126.1 21.1 129.6 24 130.6 28.9H111.8Z"/>' +
    '<path d="M148.8 14H159.9V19.9C162.8 15.4 167.5 13 173.4 13C182.9 13 188.8 19.3 188.8 29.6V52H177.2V31.5C177.2 25.8 174 22.6 168.9 22.6C163.5 22.6 160.2 26.2 160.2 32.3V52H148.8V14Z"/>' +
    '<path d="M196.2 14H207.8V34.6C207.8 40.3 211 43.5 216.1 43.5C221.5 43.5 224.8 39.9 224.8 33.8V14H236.4V52H225.3V46.1C222.4 50.6 217.7 53 211.8 53C202.3 53 196.2 46.7 196.2 36.4V14Z"/>' +
    '<path d="M263.6 13C251.3 13 243 21.4 243 33.4C243 45.4 251.4 53.2 264.4 53.2C273.9 53.2 280.8 48.8 283.6 41.6H272.2C270.6 43.8 267.9 45 264.4 45C258.9 45 255.2 41.9 254.4 36.5H285C285.2 35.1 285.3 33.6 285.3 32.3C285.3 20.8 276.9 13 263.6 13ZM254.6 28.9C255.6 24 259 21.1 263.9 21.1C268.9 21.1 272.4 24 273.4 28.9H254.6Z"/>' +
    '</g>' +
    '<circle class="wm-dot" cx="305.5" cy="44.5" r="7.5" fill="var(--acc-ink, #1C5537)"/>' +
    '</svg>';

  window.AVBrand = {
    getTheme: getTheme,
    applyTheme: applyTheme,
    setTheme: setTheme,
    mountWordmarks: mountWordmarks,
    wordmarkSVG: WORDMARK_SVG
  };

  if (h.hasAttribute('data-av-theme-auto')) applyTheme(getTheme());
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', mountWordmarks);
  } else {
    mountWordmarks();
  }
})();
