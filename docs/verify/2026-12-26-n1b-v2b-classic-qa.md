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

## 4. Докрут тональной гармонии (`n1b-v2c-tonal-harmony`, 2026-12-26)

1. **Единая тёплая минеральная палитра (`0` резкого `#F4F2EC` / `#FFF` / холодного `#111111`):**
   - Светлая тема углублена в архитектурный песчаник/травертин: `--bg`/`--hdr-bg` `#DED5C7`, `--surface` `#D3C8B7`, `--surface-2` `#C6B9A6`, `--ink` `#1A1815` (контраст `~12.3:1` AAA), `--ink-2` `#4A4339` (`~6.7:1` AA+), `--muted-em` `#695B4A`, `--accent` `#7A5E42`, `--accent-ink` `#EFE8DC`.
   - Тёмные полосы (`.dark-band`, `footer`, Hero) переведены в тёплый дымчатый эспрессо-графит того же спектра: `#1A1815` / `#221F1B` / `#2B2722`, текст `#EFE8DC`, вторичный `#B7ADA0`, акцент песок `#CBB195` / шампань `#D5BFA4`.
   - В тёмной теме (`[data-theme="dark"]`) кнопки переведены со стерильно-белого на песочный `#CBB195` / `#1A1815` (`--btn-fill: #D5BFA4`).
2. **Контекстно-адаптивные `.hdr` и `.mob-nav` (`is-on-dark` раздельно через `rAF`):**
   - Проверка `y = 32` для `.hdr` и `y = innerHeight - 28` для `.mob-nav` против `section.hero, .dark-band, footer` на `scroll`/`resize`/смене темы.
   - На `375x812` (light) проверены все 7 зон: `hero` (`hdr: transparent`, `mob: is-on-dark #1A1815`), `works` (`hdr: #DED5C7`, на `works.top` `mob: #DED5C7`, при подходе к `#services` `mob: #1A1815`), `services` (оба `#1A1815` + `#CBB195`), `team` (оба `#DED5C7`), `after` (оба `#1A1815`), `club` (оба `#DED5C7`), `footer` (оба `#1A1815`).
3. **Убраны выбивающиеся белые акценты и мелкие баги контраста:**
   - В `#services` активный выбор мастера (`Будь-який` / `Андрій` / `Максим`) переведён в тёплый песок `#CBB195` с текстом `#1A1815`; ховер `.dark-band .wipe-btn` — шампань `#D5BFA4`.
   - В Hero кнопка `Записатися` в шапке — `#CBB195`/`#1A1815`, концентрическая `Обрати час` — `#D5BFA4`/`#1A1815` с тёплыми кольцами `rgba(203,177,149,0.42/0.22)` и инверсией при hover в `#1A1815`/`#EFE8DC`.
   - Поправлен баг контраста `.ctrl-label` в светлой секции `#club`: базовый `.ctrl-label` теперь `var(--ink-2)` (`#4A4339` на `#D3C8B7`), `.dark-band .ctrl-label` — `var(--dark-ink-2)`.
   - На мобильном (`<= 759px`) добавлен `padding-bottom: 44px` у `.portfolio` (`worksH: 797px`), чтобы под карточками `#works` было дыхание и `mob-nav` держал травертин `#DED5C7` по всей секции.
   - Убран скос контраста кольца фокуса на тёмных полосах (`outline-color: #CBB195`).
4. **Проверка (временный `http.server` на `127.0.0.1:8792`, Chrome, `12` рендеров `360–1920` × `light`/`dark`):**
   - `overflowX: 0px` на всех `12` рендерах; `0` ошибок страницы и консоли (только `7` ожидаемо заблокированных `POST` к `supabase.co`/`telegram.org`); `0` битых картинок; `0` дублей Hero/галереи; `0` тире `—`/`–` (текст и HTML); `0` нативных `<select>`, полей `< 16px`, небезопасных `_blank`; `0` `backdrop-filter: blur` в `classic/index.html` (`1` от общего `demo.js`).
   - Тач-цели страницы `< 44px` (`mob-nav < 48px`): `0` (на `768+` `2` мелких элемента относятся к общей плашке `demo.js` `.av-credit`).
   - `mob-nav` умное скрытие: `drawer_hides: true`, `close_shows: true`.
   - `gitleaks detect --no-git`: `scanned ~6.80 MB in 2.55s · no leaks found` (`exit 0`).
   - Превью `assets/phone/barber-classic.jpg`: `375x812`, JPEG `q=80`, `41 785` байт.
5. **Обновлённые PNG (`docs/verify/img/n1b-v2b-classic/`):**
   - `hero-1440-light.png`, `hero-1440-dark.png`, `hero-375-light.png`, `hero-375-dark.png`, `mob-nav-375-mid-light.png`, `mob-nav-375-mid-dark.png`, `mob-nav-375-works-light.png`, `gallery-1440-light.png`, `lower-1440-light.png`, `drawer-1440-light.png`, `full-1440-light.png`.

### Исправления по результатам визуального отсмотра
1. `.dark-band .grid-guides` перебивал отключение вертикальных линий на мобильном (`375px`): повышен охват медиаправила `@media (max-width: 759px)`.
2. `object-position` Hero скорректирован до `62% 2%` (desktop) и `50% 0%` (mobile) с более мягкой виньеткой в центре — ножницы и профиль дышат под прозрачной шапкой.
3. Оптимизирован `srcset` Hero (`1600w q=82` 143 KB → `1440w q=75` 103 KB raw / 32.7 KB WebP) и переведено `#hoverPreviewImg` на `loading="lazy" fetchpriority="low"`.
4. `gallery-1440-light.png` переснят на 2-м ряду карточек, чтобы 5-я карточка «Форма бороди» (монохром) была полностью в кадре.
5. `n1b-v2c`: исправлен низкий контраст `.ctrl-label` («Номінал сертифіката») в светлой секции `#club`, и добавлен `padding-bottom: 44px` на `.portfolio` (`<= 759px`), чтобы на `#works` обе панели (`.hdr` и `.mob-nav`) оставались в тёплом травертине `#DED5C7`.

## 5. Премиальные градиентные темы и палитра в шапке (`n1b-v2d-gradient-themes`, 2026-12-26)

1. **5 тем единого люксового класса (0 фиолетово-неоновой AI-авроры, 0 `blur()`):**
   - `light` («Травертин») и `dark` («Обсидіан») сохранены без регрессий.
   - `cognac` («Коньяк»): глубокий градиент выдержанного дуба и копчёного эспрессо (`radial-gradient` + `linear-gradient 155deg #1E1611 -> #2A1E16 -> #15100C`), текст `#F2E9DC`, вторичный `#C2B3A1`, латунь `#DAB991`, кнопки `#DAB991`/`#1A130E`, плотные шапка и `mob-nav` `#1A130E`, 3D-карта «Клуба» в оттенке копчёной бронзы.
   - `cedar` («Кедр»): британский мужской клуб (`radial-gradient` + `linear-gradient 155deg #0D1814 -> #162822 -> #0A1310`), текст `#EDF1EC`, вторичный `#A9B8B0`, шампань-латунь `#D4BE98`, кнопки `#D4BE98`/`#0D1814`, плотные шапка и `mob-nav` `#0E1915`, 3D-карта из хвойно-сланцевой кожи.
   - `silk` («Шовк»): светлый перламутровый песчаник (`#EAE1D5 -> #DED1C2 -> #D2C3B3`), вторичная полоса `#club` (`#DFD3C5 -> #D2C4B4`), контрастные `.dark-band` (`#211C19 -> #2B2420 -> #1A1614`), акцент `#D8C1AA`, адаптивные `.hdr` и `mob-nav` (`#E4DACD` ↔ `#1E1916`). При проверке контраста подтянуты `silk` `--muted-em: #5D4A3A` (`4.87:1`) и `--accent: #674D35` (`5.21:1` / `4.53:1` AA).
   - Ритм 7 сцен сохранён в каждой теме через отдельные токены `--bg-grad`, `--surface-grad`, `--dark-grad`, `--footer-grad`, `--card-bg`, при сохранении `.grid-guides`.
2. **Архитектурный переключатель тем в шапке (`.theme-picker` / `.theme-menu`):**
   - Кнопка `.theme-btn` с inline `1.5px` SVG-палитрой и живым мини-свотчем активной темы (`68×63px` desktop, `min-width: 52px` mobile, `aria-haspopup="menu"`, `aria-expanded`, динамический `aria-label`).
   - Выпадающее меню `#themeMenu` (`role="menu"`, плотный фон без `blur()`, `z-index: 80`, на `<= 759px` фиксированное справа `12px`, `fits: true` на `360px`/`375px`/`1440px`), 5 строк `role="menuitemradio"` (`51–52px` высотой): свотч `20×20px` с реальным градиентом темы, название, 1-словная подпись тона (`Світла` / `Темна` / `Градієнт`) и галочка активной темы.
   - Клавиатура (`ArrowDown`/`ArrowUp`/`Home`/`End`/`Enter`/`Escape`/`Tab`), клик снаружи, закрытие при открытии шторки записи, возврат фокуса на `#themeBtn`.
   - Анти-FOUC скрипт в `<head>` поддерживает все 5 значений из `localStorage("kanon-theme")` и query-параметр `?theme=light|dark|cognac|cedar|silk` (без перезаписи сохранённого выбора пользователя), обновляет `<meta name="theme-color">` и пересчитывает `is-on-dark`.
3. **Проверка (временный `http.server` на `127.0.0.1:8793`, Chrome, `15` проверок overflow):**
   - `overflowX: 0px` на всех `15` комбинациях (`light`/`dark`/`cognac`/`cedar`/`silk` × `360×800`/`375×812`/`1440×900`).
   - Габариты меню: `1440` (`1057..1305`, `fits: true`), `375` (`107..363`, `fits: true`), `360` (`92..348`, `fits: true`).
   - `is-on-dark` на `375×812` в `light` и `silk` проверен по всем 7 зонам (`#hero`, `#works`, `#services`, `#team`, `#after`, `#club`, `#visit`): 100% точное переключение `.hdr` и `.mob-nav`.
   - Интерактив: выбор `cognac` мышью и `ArrowDown`+`ArrowDown`+`Enter`, сохранение после `reload()`, `?theme=cedar` без перезаписи `localStorage`, закрытие по `Escape` и клику снаружи с возвратом фокуса на `#themeBtn`.
   - `console_errors: 0`, `page_errors: 0`, `backdrop-filter: blur`: `0`, тире `—`/`–` (HTML и видимый текст): `0`/`0`.
   - Контраст `cognac`, `cedar`, `silk` (все проверенные пары): `>= 4.53:1` (AA+/AAA; до `14.90:1`).
   - `gitleaks detect --no-git`: `scanned ~6.83 MB in 1.07s · no leaks found` (`exit 0`).
4. **Новые PNG (`docs/verify/img/n1b-v2b-classic/`), отсмотрены через `read_file`:**
   - `theme-menu-1440.png`, `theme-menu-375.png`
   - `theme-cognac-1440.png`, `theme-cognac-375.png`
   - `theme-cedar-1440.png`, `theme-cedar-375.png`
   - `theme-silk-1440.png`, `theme-silk-375.png` (заменены в `n1b-v2e-sapphire-theme` на `theme-sapphire-1440.png` / `theme-sapphire-375.png`).

## 6. Замена `silk` на градиентную тему `sapphire` («Сапфір», `n1b-v2e-sapphire-theme`, 2026-12-26)

1. **5 радикально разных по эмоции тем (1 светлая + 1 тёмная + 3 разных градиента, 0 фиолетового неона, 0 `blur()`):**
   - `light` («Травертин», `Світла`), `dark` («Обсидіан», `Темна`), `cognac` («Коньяк», `Градієнт` — дуб и латунь), `cedar` («Кедр», `Градієнт` — британский хвойный клуб и шампань), **`sapphire` («Сапфір», `Градієнт` — полуночный сапфир-индиго и полированная платина в эстетике Patek Philippe / Tom Ford Midnight)**.
   - Убраны `[data-theme="silk"]`, `.theme-sw[data-sw="silk"]` и устаревшие `theme-silk-1440.png` / `theme-silk-375.png`.
   - В анти-FOUC скрипте сохранён безопасный фоллбэк: старое `localStorage("kanon-theme") === "silk"` или `?theme=silk` автоматически переключается на `"sapphire"` без ошибок; `<meta name="theme-color">` для `sapphire` — `#0C1320`.
   - Многослойные градиенты `--bg-grad`, `--surface-grad`, `--dark-grad`, `--footer-grad`, металлизированная сапфировая 3D-карта «Клуба» (`linear-gradient(135deg, #101C30 0%, #1C3152 48%, #0A111E 100%)` с серебристым бликом `--card-sheen`), платиновые акценты (`#C6D5E6` / `#DFEAFA` / `#0B1220`), плотные `.hdr` и `.mob-nav` (`#0C1320`), реальный синий градиентный свотч `linear-gradient(135deg, #0D1829, #24406B, #C6D5E6)`.
   - Под `sapphire` также переведены оттенки текста Hero (`.hero-eyebrow`, `.hero-lead`, `.hero-slot-sub`), рамки `.tb-swatch`/`.theme-sw` и тень/active-tint `.theme-menu` — ноль чужеродного тёплого бежа во всех секциях (Hero, `#works`, `#services`, `#after`, `#club`, `.drawer`, футер `КАНОН`).
2. **Проверка (временный `http.server` на `127.0.0.1:8794`, Chrome, 1 контекст, 1 вкладка, порт `8787` не затронут):**
   - `overflowX: 0px` на всех `15` комбинациях (`light`/`dark`/`cognac`/`cedar`/`sapphire` × `360×800`/`375×812`/`1440×900`).
   - Меню: `1440` (`1057..1305`, `fits: true`), `375` (`107..363`, `fits: true`), `360` (`92..348`, `fits: true`).
   - Переключение кликом на `Сапфір`, сохранение после `reload()`, фоллбэк устаревшего `localStorage("silk")` -> `sapphire`, `?theme=sapphire` без перезаписи `localStorage("light")`: **PASS**.
   - Контраст `sapphire` (включая самый светлый участок радиального блика `--surface-grad`): минимум **`5.12:1`**, максимум **`17.04:1`** (`>= 4.5:1` везде).
   - `console_errors`: `0` реальных (`19` ожидаемо заблокированных POST к `supabase.co`/`telegram.org`), `page_errors: 0`, `backdrop-filter: blur`: `0`, тире `—`/`–` (HTML и текст): `0`/`0`.
   - `gitleaks detect --no-git`: `scanned ~6.83 MB in 1.66s · no leaks found` (`exit 0`).
3. **Новые/обновлённые PNG (`docs/verify/img/n1b-v2b-classic/`), отсмотрены через `read_file`:**
   - `theme-menu-1440.png`, `theme-menu-375.png`
   - `theme-sapphire-1440.png`, `theme-sapphire-375.png`
   - Дополнительно отсмотрены временные кадры `sapphire` (Hero, `#works`, `#services`, `#after`, `.drawer`, футер `КАНОН`).

## 7. Актуальный прайс 2026 (9 услуг) и полный редизайн бронирования `book/` (`n1b-v2f-barber-booking-v2`, 2026-12-26)

1. **Расширенный прайс 2026 (1:1 синхронизирован в «Каноне», шторке `listbox`, галерее, клубе, FAQ, `book/index.html` и `book/shop.js`):**
   - `b_cut` — Чоловіча стрижка (`600 грн`, `45 хв`)
   - `b_combo` — Стрижка + борода (`950 грн`, `75 хв`, вигода `100 грн`)
   - `b_machine` — Стрижка машинкою (`400 грн`, `30 хв`)
   - `b_beard` — Моделювання бороди (`450 грн`, `30 хв`)
   - `b_shave` — Королівське гоління (`500 грн`, `45 хв`)
   - `b_grey` — Камуфляж сивини (`450 грн`, `30 хв`)
   - `b_kids` — Дитяча стрижка (`450 грн`, `45 хв`)
   - `b_dad` — Батько і син (`950 грн`, `60 хв`, вигода `100 грн`, синхронно 2 крісла)
   - `b_wax` — Воскова депіляція обличчя (`200 грн`, `15 хв`)
   - Галерея `#works` (`600 / 450 / 950 грн`), отзыв (`950 грн`), FAQ (`45 хв`, `450 грн`), доп «Камуфляж сивини» (`+450 грн`, `30 хв`), сертификаты (`600 / 950 / 1 500 / 2 500 грн`) и абонементы 5 за 4 (`2 400 грн` / `3 800 грн`, экономия `600` / `950 грн`) полностью синхронизированы.
   - В `book/index.html` расширение применяется **только** при `S.b === 'demo' && variant === 'barber'`, не затрагивая реальные бизнесы и другие ниши (`sto`, `nails`, `groom`, `massage`, `dental`). Новые демо-услуги (`b_machine`, `b_shave`, `b_grey`, `b_wax`) аккуратно маппятся при запросах `slots`/`book` к `zapys-api` (`b_cut`/`b_beard`), сохраняя реальное название, длительность и цену в UI и квитанции.
   - Обновлены привязки `for: [...]` в `book/shop.js` для всех 9 услуг.
2. **Бесшовный редизайн бронирования в палитре «Канона» (`demo/demo.js` + `book/index.html`):**
   - `demo/demo.js` передаёт активную тему (`light`, `dark`, `cognac`, `cedar`, `sapphire`) в `<dialog class="av-dlg" data-theme="...">` и в URL iframe `book/?v=barber&embed=1&theme=...`.
   - Убраны белая шапка модалки, белая вспышка при загрузке iframe (`opacity` fade-in поверх цвета темы), `backdrop-filter: blur()` на `::backdrop` и браузерное кольцо фокуса на кнопке `×` при открытии (фокус переводится на `.av-dlg-t` `tabindex="-1"`, `:focus-visible` сохранён для клавиатуры).
   - В `book/index.html` добавлены анти-FOUC класс `is-kanon` и шрифты `Playfair Display` + `Inter` для 5 палитр (`light` Травертин, `dark` Обсидіан, `cognac` Коньяк, `cedar` Кедр, `sapphire` Сапфір). Убран `blur()` с нижней панели, увеличен нижний отступ (`.lay` `padding-bottom: 136px + env(safe-area-inset-bottom)`).
   - Починены контраст `.note.gen` («Працюємо з генератором.»), ссылки `.edit` («Змінити») и `.near b` («сьогодні о 14:00» с `white-space: nowrap`), убран лишний суффикс времени из заголовка модалки при открытии из шторки, убран автоскролл мимо шапки и свёрнутых шагов 1 и 2 при первичном deep-link переходе.
   - Заменён en-dash `–` в диапазоне времени подтверждения на `-`.
3. **Проверка (временный `http.server` на `127.0.0.1:8795`, Chrome, 1 контекст, 1 вкладка, `supabase.co`/`telegram.org` перехвачены, порт `8787` не затронут):**
   - **Контраст:** `>= 5.8:1` во всех 5 темах (`light` Травертин: `.note.gen` `10.73:1`, `.edit` `6.63:1`, `.near b` `5.8:1`, `.day.on` `14.55:1`, `.bar button` `14.55:1`; `cedar` `8.4–15.74:1`; `sapphire` `9.1–16.52:1`; `dark` `8.0–14.6:1`; `cognac` `8.38–15.27:1`).
   - **Фокус и `blur`:** `activeIsX: false` (`activeTag: "av-dlg-t"`), `xOutline: "none"`, `backdropBlur: false`, `blurCount: 0`.
   - **Клиренс слотов над нижним баром (`375×812`):** `lastSlotBottom: 558`, `footerBottom: 613`, `barTop: 678`.
   - **Синхронизация 9 услуг и демо-отправка:** `classic/index.html` = `listbox` = `book/index.html` (`9/9`); тестовый поток `b_wax` ушёл в API как `b_beard` и показал подтверждение «Воскова депіляція обличчя · 200 грн» (`has_dash: false`).
   - **Другие ниши:** `book/?v=sto&embed=1` -> `isKanon: false`, услуги СТО без изменений, `overflowX: 0`.
   - **Гигиена:** `overflowX: 0px` (`360`/`375`/`1440` и все 5 тем `book/`), `0` тире `—`/`–` (текст и HTML), `console_errors: 0`, `page_errors: 0`.
   - **Gitleaks (`gitleaks detect --no-git`):** `scanned ~6.87 MB in 1.67s · no leaks found`. Порт `8795` закрыт.
4. **Новые PNG (`docs/verify/img/n1b-v2b-classic/`), отсмотрены через `read_file`:**
   - `book-375-light.png`
   - `book-375-cedar.png`
   - `book-375-sapphire.png`
   - `book-1440-cognac.png`
   - `services-1440-light.png`

## 8. Мост палитры, выбор дня в шторке, 4 мобильных бага и умное PWA (`n1b-v2g-booking-dates-pwa`, 2026-12-26)

1. **Универсальный бесшовный мост палитры (`demo/demo.js?v=20261226-3` + `book/index.html`):**
   - Добавлен cache-bust `../../demo.js?v=20261226-3` в `demo/barbershop/classic/index.html`.
   - `AV.openBook(opts)` принимает `theme`, `palette` (токены `bg`, `bgGrad`, `card`, `card2`, `text`, `mute`, `acc`, `acct`, `line`, `lineStrong`, `ok`, `hdrBg` и опциональные акценты/скрим), сразу применяет их к `<dialog class="av-dlg">` до `showModal()` (0 белой вспышки) и передаёт в `book/` через `?theme=...` + `postMessage({ type: "av-palette", theme, palette }, location.origin)` (с рукопожатием `av-palette-ready` и строгой санацией CSS-значений).
   - `book/index.html` проверяет `e.origin === location.origin` и `e.source === window.parent`, применяет токены на `:root` и сохраняет полную совместимость с `book/?v=sto&embed=1`.
   - Все точки бронирования в `classic/index.html` (шапка/Hero/слоты/галерея/футер через шторку `#qbBookBtn`, карточки мастеров, `#passBookBtn`, конструктор услуг) передают актуальные `theme` и `palette`.
2. **Исправлены 4 визуальных бага с реального телефона:**
   - **Артефакт белого полукруга слева у `Перейти до запису ->`:** `.wipe-fill` и `.lbl-top` переведены на `@media (hover: hover) and (pointer: fine)` (`opacity: 0; transform: translateX(-102%); border-radius: inherit;`), на touch (`hover: none / pointer: coarse`) отключены (`display: none`), чтобы исключить залипание `:hover` и скруглённый срез.
   - **Тусклые невыбранные слоты в шторке:** добавлены токены `--slot-bg` / `--slot-border` для всех 5 тем; в `sapphire` все 5 невыбранных слотов имеют одинаковые `rgb(22, 38, 62)`, рамку `rgba(198,213,230,.42)`, текст `rgb(237,242,248)` и `opacity: 1`.
   - **Грамматика в `book/index.html`:** добавлен `barPickLabel()` -> **`Обрати майстра`** вместо `Обрати майстер` (в том числе при отсутствии `choose_resource` в `pack.vocab`).
   - **Необрезанный футер в `book/index.html`:** `padding-bottom` увеличен до `calc(168px + env(safe-area-inset-bottom))` (и `calc(156px + env(safe-area-inset-bottom))` вне `is-kanon`), на `375×812` зазор `Працює на Avenue · Конфіденційність` над `.bar` = **`90px`**. Также `.bar .s` аккуратно переносит длинную сводку без обрезки `завтр...`, а deep-link на `st-m` больше не прокручивает мимо `.note.gen`.
3. **Выбор дня в шторке и перенос `date`/`slot` в `book/`:**
   - Над слотами времени добавлен 3-кнопочный переключатель дней (`>= 44px`, одна строка без переносов даже на `360px`): **`Сьогодні · <ДД>`** | **`Завтра · <ДД>`** | **`Післязавтра · <ДД>`**.
   - Слоты обновляются под выбранный день (живые из `zapys-api` или реалистичные демо-окна утро/день/вечер по 6 кнопок `3×2`).
   - Кнопка `Перейти до запису ->` передаёт `svc`, `m`, `date=YYYY-MM-DD`, `slot=HH:MM`. В `book/` дата сохраняется даже при открытии шага 2 (`Обраний день: завтра, 27 грудня · о 15:00`) и автоматически предвыбирает `Завтра` (и слот, если свободен) после выбора мастера или сразу при переданном мастере.
4. **Умная ненавязчивая установка PWA:**
   - Созданы `demo/barbershop/classic/icon.svg`, `manifest.webmanifest` (`Канон · Барбершоп`, `standalone`, `#1A1815`) и безопасный network-first `sw.js` (регистрируется только на `https:`/`localhost`/`127.0.0.1` с `.catch()`).
   - Умный триггер: на 1-м визите скрыто; со 2-го+ визита (`kanon-visits >= 2`) или после `av-booked`, если не `standalone` и нет 14-дневного скрытия (`kanon-pwa-dismissed`), через 2.5 сек появляется компактная плашка строго над `mob-nav` (`gapAboveMobNav: 10px`, `0` `blur()`, `44px` кнопки, на десктопе слева без пересечения с `.av-credit`).
   - Клик `Встановити` вызывает нативный `beforeinstallprompt` либо компактную 2-шаговую инструкцию (iPhone Safari / Android Chrome). В футере добавлена кнопка `Додати як додаток на телефон` для показа с 1-го визита.
5. **Проверка (`http://127.0.0.1:8796`, Chrome touch/mobile + desktop, `supabase.co`/`telegram.org` перехвачены, `33` POST, порт `8796` закрыт, `8787` не тронут):**
   - `drawer-days-375-sapphire`: `Сьогодні · 26` / `Завтра · 27` / `Післязавтра · 28` (`44px`, `fits: true` на `360`/`375`), `unselectedSameStyle: true`, `wipeFillDisplay: "none"`, `lblTopDisplay: "none"`.
   - `book-from-drawer-375-sapphire`: `<dialog data-theme="sapphire">` `rgb(12, 19, 32)`, iframe `rgb(11, 18, 32)`, `barText: "Обрати майстра"`, `preselectedHint: "Обраний день: завтра, 27 грудня · о 15:00"`, `clearancePx: 90`, `overflowX: 0`.
   - Прямой deep-link `m=b_andr&date=2026-12-27&slot=15:00`: свёрнутое время `завтра о 15:00`; при занятом слоте `15:45`: активен день `2026-12-27` (`завтра`).
   - `book/?v=sto&embed=1`: `isKanon: false`, `overflowX: 0`, услуги СТО на месте.
   - PWA: 1-й визит `hidden: true`; 2-й визит `isOpen: true`, `gapAboveMobNav: 10`, `guideOpen/Closed: true`, `dismissedOk: true`, desktop `bannerRight: 406 < creditLeft: 1197`.
   - Гигиена: `overflowX: 0` (`360`/`375`/`1440`), `blurCount: 0`, тире `—`/`–`: `0`/`0` во всех 6 файлах, `console_errors: 0`, `page_errors: 0`.
   - `gitleaks detect --no-git`: `scanned ~6.90 MB in 5.33s · no leaks found`.
6. **Новые PNG (`docs/verify/img/n1b-v2b-classic/`), отсмотрены через `read_file`:**
   - `drawer-days-375-sapphire.png`
   - `book-from-drawer-375-sapphire.png`
   - `pwa-prompt-375-sapphire.png`

## 9. PNG-иконки PWA, автоопределение устройства и локальный Hero WebP (`n1b-v2h-pwa-lcp-polish`, 2026-12-26)

1. **Реальные PNG-иконки PWA и `apple-touch-icon`:**
   - Отрендерены из `demo/barbershop/classic/icon.svg` на фоне `#1A1815` файлы `demo/barbershop/classic/icon-192.png` (`192×192`, `3 324` байт) и `demo/barbershop/classic/icon-512.png` (`512×512`, `9 218` байт).
   - Обе PNG-иконки (`"type": "image/png"`, `"purpose": "any maskable"`) + `icon.svg` добавлены в `demo/barbershop/classic/manifest.webmanifest`.
   - В `<head>` файла `demo/barbershop/classic/index.html` добавлен `<link rel="apple-touch-icon" sizes="192x192" href="./icon-192.png">`.
2. **Умная PWA-модалка под устройство (0 dev-жаргона):**
   - Полностью удалена разработческая фраза «У проді на HTTPS додається в 1 тап.»; в клиентском UI ноль слов `HTTPS` и `проді`.
   - При наличии `beforeinstallprompt` (`deferredInstallPrompt`) клик по `Встановити` или кнопке в футере сразу вызывает `prompt()` в 1 тап без открытия модалки.
   - При открытии `#pwaGuideBackdrop` автоопределение (`navigator.userAgent` + `navigator.platform` / `navigator.maxTouchPoints` для iPadOS) рендерит **только один** релевантный блок: iOS (с чистой inline SVG-иконкой «Поділитися»), Android или Desktop; кнопка `Зрозуміло` (`46px >= 44px`), 0 `blur()`, 0 тире `—`/`–`.
3. **Локальный Hero `WebP` и неблокирующие шрифты:**
   - Сохранены локально `assets/hero/barber-classic-1440.webp` (`1440×960`, `q=82`, `32 430` байт) и `assets/hero/barber-classic-800.webp` (`800×533`, `q=80`, `11 954` байт).
   - Подключены в `<link rel="preload" as="image" type="image/webp" ...>` и `<img class="hero-img" ...>` (`srcset` `800w, 1440w`); `og:image` сохранён абсолютным URL; Google Fonts переведён на неблокирующую загрузку (`media="print" onload="this.media='all'"` + `<noscript>`).
4. **Проверка (`http://127.0.0.1:8797`, Playwright `channel='chrome'`, `supabase.co`/`telegram.org` POST перехвачены (`15`), порт `8797` закрыт, `8787` не тронут):**
   - **Холодный LCP без кэша (чистый incognito-контекст):** `1440×900` — **`LCP 624 ms`** (`FCP 492 ms`, `CLS 0.002033`, `barber-classic-1440.webp`, `32 730` байт по сети за `91 ms`, `naturalWidth: 1440`; первый холодный старт процесса Chrome — `1948 ms`); `375×812` — **`LCP 612 ms`** (`FCP 612 ms`, `CLS 0.013099`, `barber-classic-800.webp`, `12 254` байт за `28 ms`; при `CacheDisabled` на тёплом шрифте — `LCP 340 ms`, `CLS 0.000851`).
   - **PWA-модалка по UA:** iPhone UA (`platform: "ios"`, `hasIosStep: true`, `hasShareSvg: true`, `hasAndroidText: false`, `hasDevText: false`, `okHeight: 46px`), Android UA (`platform: "android"`, `hasAndroidStep: true`, `hasIosText: false`, `hasDevText: false`, `okHeight: 46px`), Desktop UA (`platform: "desktop"`), 1-тап `beforeinstallprompt` (`promptCalled: 1`, `guideOpen: false`).
   - **Гигиена и безопасность:** `overflowX: 0px` (`360`/`375`/`1440`), `textDashes: 0`, `htmlDashes: 0`, реальных `console_errors: 0`, `page_errors: 0`, `gitleaks detect --no-git` — `scanned ~6.96 MB in 1.49s · no leaks found` (`exit 0`).
5. **Новые/обновлённые PNG (`docs/verify/img/n1b-v2b-classic/`), отсмотрены через `read_file`:**
   - `pwa-ios-375.png`
   - `pwa-android-375.png`
   - `hero-local-1440.png`

## 10. Клиентский модуль «Мій візит + Історія візитів + .ics + Нагадування» (`n1b-v2i-my-visit-module`, 2026-12-26)

1. **Интеграция `book/index.html` -> `demo/barbershop/classic/index.html` (`av-booked`):**
   - В `book/index.html` при успешном подтверждении (когда `window.parent !== window`) отправляется `window.parent.postMessage({ type: "av-booked", booking: { id, serviceId, serviceName, masterId, masterName, date, time, duration, price, address, status: "active", createdAt } }, location.origin)` без влияния на standalone `book/` и другие ниши (`book/?v=sto&embed=1`: `isKanon: false`, `overflowX: 0`).
   - В `demo/barbershop/classic/index.html` добавлен приём и строгая санация полей (с проверкой `e.origin === location.origin`), сохранение в `localStorage("kanon-bookings-v1")` и обновление активного билета на месте при переносе (`rescheduleTargetId` без дублей).
2. **Умные точки входа без шума (5 тем, `0` `blur()`, `0` тире `—`/`–`):**
   - Без активных записей в Hero и шапке **`0` лишних кнопок** (`pillHidden: true`, `footBadgeHidden: true`, `hdrHasMyVisit: false`).
   - При наличии активной записи над `КАНОН · ДНІПРО` в Hero появляется архитектурная плашка-билет **`Мій візит · <День>, <Час>`** (`top: 342`, `bottom: 386`, `44px`, без перекрытия ножниц, слотов, `Обрати час`, `mob-nav`, `av-credit` и PWA-плашки).
   - В футере рядом с кнопкой PWA добавлена тихая постоянная кнопка **`Мої візити та історія`** (со счётчиком активных записей; в пустом состоянии открывает шторку с кнопкой **`Показати демо-приклад візиту`**).
3. **Шторка `#mvPanel` («Мій візит та Історія»):**
   - 2 вкладки (`Активний візит` | `Історія візитів`), `.mv-tab-cnt[hidden]` исправлен во избежание показа нулевого бейджа.
   - Активный билет: услуга, мастер, дата/время (`tabular-nums`), фиксированная цена и длительность, адрес **`пр. Дмитра Яворницького, 46, Дніпро`** (единый с футером сайта и Google Maps `rel="noopener"`), ссылка **`Маршрут`**.
   - 4 реальных действия (`>= 44px`):
     1. **`Додати в календар (.ics)`**: генерация и скачивание валидного RFC-5545 `.ics` (`CRLF`, UTC `DTSTART`/`DTEND` через `Europe/Kyiv`, `BEGIN:VALARM`, `TRIGGER:-PT2H`).
     2. **`Нагадування у браузері`**: реальный `Notification` API (при `granted` сохраняет `reminded: true`, показывает уведомление и переключается на `Нагадування увімкнено`; при отсутствии API честно советует `.ics` или добавление на экран, без слов `HTTPS`/`проді`).
     3. **`Перенести час`**: открывает `AV.openBook` с той же услугой, мастером и палитрой активной темы, а после подтверждения обновляет существующий билет (`count: 1`, тот же `id`).
     4. **`Скасувати візит`**: 2-шаговое подтверждение внутри карточки (`Скасувати цей візит?` -> `Так, скасувати` / `Залишити`), переносит запись в историю со статусом `Скасовано`.
   - История визитов (`Завершено` / `Скасовано`): кнопка **`Повторити ->`** в 1 тап закрывает историю и открывает шторку быстрой записи (`Оберіть вікно`) с предвыбранной **той же услугой и тем же мастером** (`b_cut` / `b_max`).
   - Раскрывающийся блок **`Відкрили з іншого телефону?`** (`type="tel"`, `font-size: 16px`, защита приватности: чужие записи по номеру не открываются, в демо показывает честное пояснение про Telegram и подгружает демо-историю, если история была пуста).
4. **Проверка (`http://127.0.0.1:8798`, Chrome, `1` контекст, `1` вкладка, POST к `supabase.co`/`telegram.org` замоканы (`17`), порт `8798` закрыт, `8787` не тронут):**
   - `console_errors: 0`, `page_errors: 0`.
   - Матрица `360×800`, `375×812`, `1440×900` × `light`/`cedar`/`sapphire`: `docOverflow: 0`, `panelOverflow: 0`, `tkOverflow: 0`, `smallBtns: []`, `blur` в `classic/index.html`: `0`, тире `—`/`–`: `0`/`0`, `HTTPS`/`проді` в UI: `0`/`0`.
   - Пройдены: пустое состояние -> демо-пример -> `.ics` (`kanon-visit-2026-12-27.ics`, все 9 RFC-5545 проверок `true`) -> `Notification` (`granted` и unsupported) -> 2-шаговая отмена -> восстановление по номеру (при пустой и непустой истории) -> `Повторити ->` -> реальный `postMessage("av-booked")` из iframe `book/index.html` -> перенос времени на месте -> `book/?v=sto&embed=1` (`isKanon: false`, `overflowX: 0`).
   - **Секрет-скан (`gitleaks detect --no-git`):** `scanned ~7.02 MB in 1.31s · no leaks found` (`exit 0`).
5. **Новые PNG (`docs/verify/img/n1b-v2b-classic/`), отсмотрены через `read_file`:**
   - `my-visit-375-sapphire.png`
   - `my-visit-history-375-light.png`
   - `my-visit-pill-375-sapphire.png`

## 11. Закреплённый док «Мої візити» (`mob-nav` + `.hdr-nav` + плашка-билет + автодемо, `n1b-v2j-my-visit-dock`, 2026-12-26)

1. **Убрана старая одинокая капсула `#myVisitPill` из середины Hero (`old_hero_pill_exists: 0`):**
   - Hero остаётся чистым (`КАНОН · ДНІПРО` -> H1 -> лид -> слоты/CTA), с увеличенным нижним запасом `.hero-belt` (`80px` на десктопе, `calc(124px + env(safe-area-inset-bottom))` на мобильном при открытом билете).
2. **Мобильная нижняя навигация `.mob-nav` (`<= 759px`):**
   - 4-й пункт `Клуб` заменён на **`Візити`** (`#mobVisitsBtn`, `1.5px` inline SVG билета с часами + живой счётчик `#mobVisitsBadge`, `72×58px` на `360px`, `lines: 1`, `0` переносов, динамический `aria-label`).
   - `IntersectionObserver` scroll-spy работает по 3 якорным секциям (`works`, `services`, `team`), при открытии `#mvPanel` индикатор переводится на `Візити` (`translate3d(300%, 0px, 0px)`), а панель умно прячется (`mobHidden: true`).
   - Закреплённая плашка-билет `#mvDock` над `.mob-nav` (`gapAboveMobNav: 8px`, `46px` с `44px` целями, `0` `blur()`, `is-on-dark` в светлой теме) с кнопкой `×` для сворачивания на сессию (с сохранением бейджа `1` на `Візити`) и приоритетом над PWA-баннером (`pwaOpacityWhenDockActive: "0"`).
3. **Десктоп (`>= 760px`):**
   - В `.hdr-nav` добавлена кнопка **`Візити`** (`#hdrVisitsBtn`) со счётчиком `#hdrVisitsBadge`.
   - Внизу слева (`left: 20px; bottom: 20px; z-index: 55`) закреплена интерактивная плашка `#mvDock` (`Мій візит · ... ->` / `Мої візити` в пустом состоянии) в палитре всех 5 тем и `is-on-dark`, `0` пересечений с `.av-credit` справа (`gapDockToCredit: 795px` на `1440×900`, `gapCtaToDock: 15px`).
4. **Автоматическое демо-заполнение при первом визите:**
   - При чистом `localStorage` сразу предзагружаются 1 тестовый активный визит + 2 визита в истории (`auto_seed_on_first_load: total 3, activeCount 1, histCount 2`) с пометкой `Демо` на плашке и `Демо-приклад` на билете/в истории.
   - При реальной записи (`av-booked`) она становится главным активным визитом (`demo: false` первым в списке: `dockDemoHidden: true`, `"Ваш візит · Сьогодні, 17:30 · Максим"`, `badgeText: "2"`).
   - При отмене демо-визита сохраняется `kanon-demo-visits-dismissed: "1"`, после reload демо не воскресает (`mobBadgeHidden: true`).
5. **Проверка (`http://127.0.0.1:8799`, Chrome `channel='chrome'`, 1 контекст, 1 вкладка, `39` POST к `supabase.co`/`telegram.org` перехвачены, порт `8799` закрыт, `8787` не затронут):**
   - `overflowX: 0px` на `360×800`, `375×812`, `1440×900` (`light` и `sapphire`); `console_errors: 0`, `page_errors: 0`, `html_dashes: 0`, `text_dashes: 0`, `blurCountClassic: 0`.
   - `gitleaks detect --no-git`: `scanned ~7.03 MB in 0.98s · no leaks found` (`exit 0`).
6. **Обновлённые PNG (`docs/verify/img/n1b-v2b-classic/`), отсмотрены через `read_file`:**
   - `my-visit-dock-375-sapphire.png`
   - `my-visit-dock-375-light.png`
   - `my-visit-dock-1440-sapphire.png`
