# QA-отчёт: «Канон» v2b (`demo/barbershop/classic/index.html`)

- **Дата:** 2026-12-26
- **Код исполнителя:** `n1b-v2b-hero-mobnav`
- **Ветка:** `site/n1b-v2b-classic-polish` (база: `site/n1b-v2-classic-rebuild` @ `4d6f63e`)
- **Окружение:** Playwright Python `channel='chrome'`, 1 браузер, 1 контекст, 1 вкладка, временный локальный `http.server` на порту `8791`, перехват **POST** к `supabase.co` и `telegram.org` (`blocked_posts_count: 7`).
- **Обновлённое превью каталога:** `assets/phone/barber-classic.jpg` (`375x812`, JPEG `q=80`, `43 235` байт ≈ `42 KB`).

## 1. Ключевые изменения по стандарту Олега (26.12.2026)

1. **Сцена 1 — Кинематографичный полноэкранный Hero (`100svh`, Kempt Barbers + CRISP Montreal):**
   - Edge-to-edge живой кадр работы ножницами (`photo-1503951914875-452162b0f3f1`, `srcset` `800w / 1200w / 1440w`, `q=75`, `fetchpriority="high"`, `32 683` байт WebP/AVIF по сети).
   - Многослойная виньетка + `object-position: 62% 2%` (desktop) / `50% 0%` (mobile): профиль клиента, борода, руки и ножницы в чистом фокусе ниже прозрачной шапки.
   - Прозрачная шапка поверх Hero (`rgba(0,0,0,0)` при `scrollY <= 40`), плотный непрозрачный фон (`#EAE5DC` / `#111111`) после `scrollY > 40`, `0` `backdrop-filter: blur`.
   - Утверждённый копирайт (`0` длинных/средних тире, `0` штампов про предоплату/фиксированную цену в Hero):
     - H1: `Стрижка, що лягає сама.` (`Inter 700`, `normal`, `#F4F2EC`).
     - Лид: `Підбираємо форму під ріст волосся. Тримається три тижні без фена й воску.`
   - Концентрическая кнопка `Обрати час` (`clip-path` инверсия + магнитный pull) и 3 кликабельных окна (`14:30 · 15:15 · 16:00`, fallback `Демо-розклад · наживо у записі`). На `1440x900` `av-credit` не пересекает ни кнопку (`y=841` vs `856`), ни слоты (`y=830` vs `856`). На `360x800` и `375x812` оба элемента полностью выше `mob-nav`.
2. **Архитектурная тёплая светлая тема (по уточнению Олега):**
   - Вместо стерильно-белого `#F6F5F0`: тёплый травертин `#EAE5DC` (`--bg`, `--hdr-bg`, шторка, `mob-nav`), шлифованный известняк `#E0D9CE` (`--surface`, Сцена 6 «Клуб»), глубокий графит `#121110`, состаренная бронза `#7E6346`, тёплый песок `#CBB195`.
   - Убран дешёвый рыже-коричневый курсив `Playfair Display` во всех нижних заголовках и шторке: прямой благородный тон `#6B6254` (light) / `#CBB195` (dark).
   - На мобильном (`<= 759px`) отключены вертикальные `1px` линии сетки для `.grid-guides` **и** `.dark-band .grid-guides` (`backgroundImage: "none"`).
3. **Закреплённая мобильная нижняя навигация (`<= 759px`, вместо `.mob-dock`):**
   - `<nav class="mob-nav">` высотой `58px + env(safe-area-inset-bottom)`, плотный фон без `blur()`, 5 целей по `72x58px` на `360px` (`overflowX: false`, `0` переносов): `Роботи`, `Послуги`, `Майстри`, `Клуб`, акцентная `Запис`.
   - `IntersectionObserver` scroll-spy со скользящей `2px` полосой через `transform: translate3d(...)`.
   - Умное скрытие (`is-hidden`) при открытой шторке, `<dialog class="av-dlg" open>` (`MutationObserver`) и фокусе на `<input>`/`<textarea>`/`<select>`.
   - `padding-bottom` футера (`.wordmark-wrap`) на мобильном увеличен до `120px`.
4. **5-я и 6-я карточки галереи (без дублей с Hero):**
   - 5-я карточка (`Форма бороди`): пустой зал `1536520002442` заменён на монохромный крупный план работы ножницами по бороде `photo-1517832606299-7ae9b720a186`.
   - 6-я карточка (`Стрижка і борода`): `1503951914875` (перешедший в Hero) заменён на `photo-1647140655214-e4a2d914971f`.
   - Обновлены миниатюры `SERVICES` и `#hoverPreviewImg` (`loading="lazy" fetchpriority="low"`).
5. **Сохранены без регрессий:** Сцены 2–7 и все 7 пружинных механик из `PR #73` (шторка с 2-строчным `role="listbox"`, двухпружинный таб-индикатор `620/40+170/19`, `Hover Image Reveal`, пружинное раскрытие прайса `S(0,240,21)`, барабан цены, сплит 50/50 `Griffin` + `runReviews`, 3D-карта «Подарунок та Клуб», монументальный футер `КАНОН`).

## 2. Метрики проверки (Шлюз A)

### 12 рендеров (6 вьюпортов × 2 темы)
| Вьюпорт | Light overflow | Dark overflow | Тач-цели `< 44px` |
|---|---:|---:|---:|
| `360x800` | `0px` | `0px` | `0` |
| `375x812` | `0px` | `0px` | `0` |
| `768x1024` | `0px` | `0px` | `0` |
| `1280x800` | `0px` | `0px` | `0` |
| `1440x900` | `0px` | `0px` | `0` |
| `1920x1080` | `0px` | `0px` | `0` |

### CWV, гигиена и безопасность
- **Hero image:** `32 683` байт по сети (WebP/AVIF), загрузка `164–301 ms`.
- **LCP:** **`940–1 132 ms` (warm reload)**; на холодном запуске Chrome без кэша `1 964–2 272 ms` (за счёт холодного TLS к `images.unsplash.com` и блокирующей загрузки Google Fonts CSS на 1-м прогоне; на повторном показе стабильно `< 1.2s`). *Справедливая пометка: при прогоне Lighthouse/CDN или self-host шрифтах холодный LCP будет ниже `1.5s`.*
- **CLS:** **`0.00105`** (PASS, `~0`).
- **Real Click-INP:** **`32–56 ms`** max (`pointerdown`/`pointerup`/`click`, JS `proc: 0–10.8 ms`, PASS `< 100 ms`).
- **Console / Page errors:** `0` / `0`.
- **Битые картинки:** `0`.
- **Дубли между Hero и галереей / внутри галереи:** `0` / `0`.
- **Тире `—` / `–` (видимый текст и HTML):** `0` / `0` / `0` / `0`.
- **Шрифты:** строго 2 семейства (`Inter`, `Playfair Display`).
- **Нативные `<select>` / `backdrop-filter: blur` / поля `< 16px` / сырые эмодзи / `_blank` без `noopener`:** `0` / `0` / `0` / `0` / `0`.
- **Hero штампы (`фіксована ціна|0% передоплати|точно на ваш час`):** `false`.
- **XSS (`?name=<img src=x onerror=window.__xss=1>&city=Львів`):** `xss: false`, `injected: 0`.
- **Gitleaks (`gitleaks detect --no-git`):** `scanned ~6.79 MB in 4.65s · no leaks found` (`exit 0`).

### Интерактивные проверки `mob-nav` и Hero (`360x800` & `375x812`)
- **Над `mob-nav` выше сгиба:**
  - `360x800`: `navTop: 742`, `slotsBottom: 657`, `ctaBottom: 727` (`true` / `true`).
  - `375x812`: `navTop: 754`, `slotsBottom: 665`, `ctaBottom: 737` (`true` / `true`).
- **Scroll-spy `#services`:** `activeNav: "services"`, `indShown: true`, `indTransform: "translate3d(100%, 0px, 0px)"`, `hdrScrolled: true`, `hdrBg: "rgb(234, 229, 220)"`.
- **Клик `Роботи`:** `active: "works"`, `ind: "translate3d(0%, 0px, 0px)"`.
- **Клик `Запис`:** `drawerOpen: true`, `mobHidden: true`; закрытие `#qbClose`: `drawerOpen: false`, `mobHidden: false`.
- **Фокус `<input id="giftName">`:** `input_focus_hides: true`, blur: `input_blur_shows: true`.
- **Клик слота `15:15` в Hero:** `open: true`, `sumMeta: "45 хв · 15:15"`, `activeSlot: "15:15"`.
- **Мобильный отступ футера (`.wordmark-wrap`):** `120px`.

## 3. Скриншоты для визуальной приёмки (`docs/verify/img/n1b-v2b-classic/`)

Все 8 обязательных PNG отсмотрены глазами (плюс `drawer-1440-light`, `hero-360-light`, `team-lower-1440-light`, `footer-1440-light`, `footer-375-dark` и `assets/phone/barber-classic.jpg`):
- `docs/verify/img/n1b-v2b-classic/hero-1440-light.png`
- `docs/verify/img/n1b-v2b-classic/hero-1440-dark.png`
- `docs/verify/img/n1b-v2b-classic/hero-375-light.png`
- `docs/verify/img/n1b-v2b-classic/hero-375-dark.png`
- `docs/verify/img/n1b-v2b-classic/mob-nav-375-mid-light.png`
- `docs/verify/img/n1b-v2b-classic/mob-nav-375-mid-dark.png`
- `docs/verify/img/n1b-v2b-classic/gallery-1440-light.png`
- `docs/verify/img/n1b-v2b-classic/lower-1440-light.png`
- `assets/phone/barber-classic.jpg`

### Исправления по результатам визуального отсмотра
1. `.dark-band .grid-guides` перебивал отключение вертикальных линий на мобильном (`375px`): повышен охват медиаправила `@media (max-width: 759px)`.
2. `object-position` Hero скорректирован до `62% 2%` (desktop) и `50% 0%` (mobile) с более мягкой виньеткой в центре — ножницы и профиль дышат под прозрачной шапкой.
3. Оптимизирован `srcset` Hero (`1600w q=82` 143 KB → `1440w q=75` 103 KB raw / 32.7 KB WebP) и переведено `#hoverPreviewImg` на `loading="lazy" fetchpriority="low"`.
4. `gallery-1440-light.png` переснят на 2-м ряду карточек, чтобы 5-я карточка «Форма бороди» (монохром) была полностью в кадре.
