# Парный отчёт источников и визуальных пар: «Канон» v2 (`demo/barbershop/classic/`)

- **Дата:** 2026-12-26
- **Код исполнителя:** `n1b-v2-classic-rebuild`
- **Ветка:** `site/n1b-v2-classic-rebuild` (от `site/n1c-classic-qa`)
- **Цель:** пересборка флагмана «Канон» в 7 плотных кинематографичных сцен с архитектурной `1px` сеткой, нулём белых скруглённых коробок и нативных `<select>`, и 7 живыми пружинными/интерактивными механиками.
- **Шрифты (строго 2 семейства, полная укр. кириллица `ґ, є, і, ї`, `display=swap`):**
  - `Playfair Display` (`500`, `600`, `500 italic`) — `https://fonts.google.com/specimen/Playfair+Display`
  - `Inter` (`400`, `500`, `600`, `700`, `tabular-nums lining-nums`) — `https://fonts.google.com/specimen/Inter`

## 1. Пары «Референс (`img/n1b-v2-refs/`) ↔ Реализация (`img/n1b-v2-classic/`)»

| № | Сцена / механика «Канона» v2 | Скриншот референса | Наш скриншот | Источник / паттерн | Что перенесено и чем превзойдено под барбершоп |
|---|---|---|---|---|---|
| 1 | Сцена 1 — Светлый архитектурный Hero (`#F6F5F0`, `1px` сетка, 3 живых окна) | [ref-01-crisp-hero.png](./img/n1b-v2-refs/ref-01-crisp-hero.png) | [hero-1440-light.png](./img/n1b-v2-classic/hero-1440-light.png) | CRISP Montreal (Awwwards HM) | Полновысотный разворот с острыми краями `0px`; вместо англ. промо-слогана сверху добавлены цена (`від 450 грн`), 3 живых тап-слота `zapys-api` с fallback и `0% передоплати` прямо выше сгиба |
| 2 | Сцена 1 — Тёмный обсидиановый Hero (`#111111` + `#CBB195`) и концентрическая CTA | [ref-05-kempt-hero.png](./img/n1b-v2-refs/ref-05-kempt-hero.png) | [hero-1440-dark.png](./img/n1b-v2-classic/hero-1440-dark.png) | Kempt Barbers (Quire Studio / Pinterest) | Матовый обсидиан, тёплый песок `#CBB195` и двойные концентрические овальные кольца вокруг CTA `Обрати час`, усиленные попиксельной `clip-path: inset(...)` инверсией текста и магнитным pull (`0.14`) |
| 3 | Сцена 1 — Мобильный Hero `375px` (light & dark) | [ref-01-crisp-hero.png](./img/n1b-v2-refs/ref-01-crisp-hero.png) | [hero-375-light.png](./img/n1b-v2-classic/hero-375-light.png), [hero-375-dark.png](./img/n1b-v2-classic/hero-375-dark.png) | CRISP Montreal + Kempt Barbers | На `375x812` заголовок, лид, фото зала, цена/адрес, 3 тап-слота `>= 44px` и концентрическая кнопка полностью помещаются выше сгиба в обеих темах |
| 4 | Выдвижная шторка быстрой записи (Dotted Dialog + Panel Reveal + 2-строчный `role="listbox"`) | [ref-07-nuriia-drawer.png](./img/n1b-v2-refs/ref-07-nuriia-drawer.png) | [drawer-1440-light.png](./img/n1b-v2-classic/drawer-1440-light.png) | Nuriia Akhmetova (Pinterest) + 21st.dev Dotted Dialog + Transitions.dev Panel Reveal + 21st.dev Select Text Slots | Точечный оверлей `radial-gradient` `16x16px` без `blur()`, выезд `400ms cubic-bezier(0.22, 1, 0.36, 1)`, подчёркнутые редакционные поля и 0 нативных `<select>` (клавиатурные 2-строчные списки услуг и мастеров) с прямым переходом в `<dialog>` `book/?v=barber&embed=1` |
| 5 | Сцена 2 — Портфолио встык (`0px` зазор, `1px` вертикальные линии сетки) + Dual-Spring Tab Pill | [ref-02-crisp-portfolio.png](./img/n1b-v2-refs/ref-02-crisp-portfolio.png), [ref-09-dual-spring-pill.png](./img/n1b-v2-refs/ref-09-dual-spring-pill.png) | [gallery-1440-light.png](./img/n1b-v2-classic/gallery-1440-light.png) | CRISP Portfolio + DesignBookmark Motion Tab Pill (`https://designbookmark.com/motion`) | 6 острых фото `4:5` без белых карточек и зазоров; настоящий двухпружинный `rAF` фильтр (`leading: 620/40`, `trailing: 170/19`) растягивает пилюлю в сторону выбранной вкладки; кнопка `Обрати образ` открывает шторку с нужной услугой |
| 6 | Сцена 3 — Тёмный прайс-конструктор (Hover Image Reveal + Expand Card Spring + Number Ticker) | [ref-11-hover-reveal.png](./img/n1b-v2-refs/ref-11-hover-reveal.png), [ref-10-expand-accordion.png](./img/n1b-v2-refs/ref-10-expand-accordion.png) | [price-expand-1440.png](./img/n1b-v2-classic/price-expand-1440.png) | Originkit Hover Image Reveal (`https://www.originkit.dev/`) + DesignBookmark Expand Card + 21st.dev Number Ticker | Наведение на строку приглушает соседние (`0.35`) и ведёт `280x360px` фото с damped lerp; клик разворачивает услугу пружиной `S(0, 240, 21)`, показывает выбор мастера, честную CPO-опцию `+ Камуфляж сивини` и поразрядный вертикальный барабан цены |
| 7 | Сцена 4 — Майстри та стандарт залу (асимметричный разворот) | [ref-06-tosin-spread.png](./img/n1b-v2-refs/ref-06-tosin-spread.png), [ref-03-hagis-collage.png](./img/n1b-v2-refs/ref-03-hagis-collage.png) | [team-1440-light.png](./img/n1b-v2-classic/team-1440-light.png) | Tosin Carson (Pinterest) + Hagi's Barbershop SOTD (`https://hagisbarbering.com`) + Murdock London (`https://www.murdocklondon.com`) | Острые портреты `4:5` Андрія (`b_andr`) и Максима (`b_max`) на 4-колонной `1px` сетке с живым окном `data-free` + 4-ячеечная полоса «Стандарт залу» без вложенных рамок |
| 8 | Сцена 5 — Режиссёрский сплит 50/50 «Чому сюди повертаються» (`Griffin` + `runReviews`) | [ref-04-griffin-split.png](./img/n1b-v2-refs/ref-04-griffin-split.png) | [split-1440-light.png](./img/n1b-v2-classic/split-1440-light.png) | Griffin (Godly) | Хирургическая `1px` линия ровно по центру, точечное поле справа без `blur()`, 4 кликабельных шага пути клиента + живой переключатель `runReviews` (`4-5 зірок -> Google Maps` / `1-3 зірки -> тихо власнику`) и 3 чистых демо-отзыва |
| 9 | Сцена 6 — Витрина «Подарунок та Клуб» (Dual-Spring + 3D Tilt Card + Ticker) | [ref-09-dual-spring-pill.png](./img/n1b-v2-refs/ref-09-dual-spring-pill.png) | [club-1440-light.png](./img/n1b-v2-classic/club-1440-light.png) | DesignBookmark Tab Pill + 21st.dev Number Ticker + собственная 3D-карта (`perspective(900px)`) | Без WebGL и без `blur()`: наклон по курсору со световым бликом, живое имя и барабан суммы; честная CPO-разделённость сертификата (`gift/?v=barber`) и абонемента (`У демо · облік залишку у розробці`) |
| 10 | Сцена 7 — Редакционный CTA + Адрес/FAQ + гигантский wordmark футера | [ref-13-lxl-cta.png](./img/n1b-v2-refs/ref-13-lxl-cta.png), [ref-12-atmos-footer.png](./img/n1b-v2-refs/ref-12-atmos-footer.png), [ref-08-silenus-dark-footer.png](./img/n1b-v2-refs/ref-08-silenus-dark-footer.png) | [footer-1440-light.png](./img/n1b-v2-classic/footer-1440-light.png), [full-1440-light.png](./img/n1b-v2-classic/full-1440-light.png) | CTA.gallery Lxlcreative + Footer.design Atmos + Silenus (Pinterest) | Компактный центрированный `16:9` CTA с 1 курсивным акцентом, 4 `<details>` FAQ без кнопок внутри, и монументальный обрезанный `КАНОН` (`Playfair Display`) от края до края с защитой от `?name=` и отступом `92px` под `av-credit` |

*Полные простыни для визуального ревью:* [full-1440-light.png](./img/n1b-v2-classic/full-1440-light.png), [full-375-light.png](./img/n1b-v2-classic/full-375-light.png).

## 2. Таблица библиотек и механик (чистый HTML/CSS/vanilla JS, 0 зависимостей)

| Библиотека / источник | Механик / блоков | Где применено | Реализация без React / WebGL / `blur()` |
|---|---:|---|---|
| CRISP Montreal (`ref-01`, `ref-02`) | 2 | Сцена 1 (Hero), Сцена 2 (портфолио встык) | CSS `linear-gradient` `1px` 4-колонная сетка + `gap: 0` `aspect-ratio: 4/5` |
| Kempt Barbers (`ref-05`) | 1 | Концентрическая CTA `Обрати час` | `::before`/`::after` `1px` овалы + `pointermove` magnetic pull `0.14` |
| Hagi's SOTD (`ref-03`) + Tosin Carson (`ref-06`) + Murdock London | 2 | Сцена 4 (мастера и стандарт залу) | Асимметричная `1px` сетка без карточек-коробок |
| Griffin / Godly (`ref-04`) | 1 | Сцена 5 (50/50 сплит) | `radial-gradient` dot-grid + 1px вертикальный шов + интерактивный экран TG |
| Nuriia Akhmetova (`ref-07`) + 21st.dev Dotted Dialog + Transitions.dev | 2 | Выдвижная шторка быстрой записи | `radial-gradient` `16x16px` оверлей + `400ms cubic-bezier(0.22, 1, 0.36, 1)` |
| 21st.dev Select Text Slots | 1 | 2-строчные поля услуги и мастера | `role="listbox"` + клавиатура `ArrowUp/Down/Enter/Escape`, `0` `<select>` |
| DesignBookmark Motion (`ref-09`, `ref-10`) | 3 | Tab Pill (×2), Expand Card, `clip-path` инверсия | `rAF` 2 пружины (`620/40`, `170/19`), пружина `S(0,240,21)`, `.lbl-base`/`.lbl-top` |
| Originkit Hover Image Reveal (`ref-11`) | 1 | Сцена 3 (превью образа за курсором) | Damped lerp `0.14`, мгновенный старт в точке курсора, авто-скрытие на открытой строке |
| 21st.dev Number Ticker | 2 | Цены Сцены 3 и карта Сцены 6 | Поразрядный вертикальный барабан `translateY(-digit*10%)`, `tabular-nums` |
| CTA.gallery Lxlcreative (`ref-13`) | 1 | Сцена 7A (редакционный CTA) | Компактный `16:9` снимок + 2-строчный `H2` с курсивом + `clip-path` кнопка |
| Footer.design Atmos (`ref-12`) + Silenus (`ref-08`) | 1 | Сцена 7C (футер) | Прямой текстовый узел `.wordmark-wrap.footer-wordmark` (совместимо с `AV.init` `?name=`) |
| Собственная механика Avenue | 2 | Живые слоты `zapys-api` + 3D-карта Сцены 6 | `AbortController 3500ms` с честным fallback; CSS `perspective(900px)` + блик |
| **Итого** | **19 элементов / 7 механик** | **7 сцен + шторка + мобильный док** | **0 npm-пакетов, 0 WebGL, 0 `blur()`** |

## 3. Проверенные фото (Unsplash, из спеки §3.4)

- Hero: `photo-1585747860715-2ba37e788b70` (`preload`, `fetchpriority="high"`, `srcset` 800/1200/1600)
- Галерея 1–6: `photo-1657105052497-f996284ffff8`, `photo-1622286342621-4bd786c2447c`, `photo-1593702275687-f8b402bf1fb5`, `photo-1599351431202-1e0f0137899a`, `photo-1536520002442-39764a41e987` *(заменил глянцевое студийное фото `1629189784191` на документальное в едином тоне зала)*, `photo-1503951914875-452162b0f3f1`
- Конструктор: `photo-1517832606299-7ae9b720a186` (`b_cut`) + соответствующие фото услуг
- Мастера: `photo-1567894340315-735d7c361db0` (`b_andr`), `photo-1605497788044-5a32c7078486` (`b_max`)
- Финальный CTA: `photo-1599351431613-18ef1fdd27e1`

## 4. Примечание по внешним площадкам

Все 13 скриншотов референсов в `img/n1b-v2-refs/` скопированы из проверенных локальных браузерных сессий (Pinterest, CRISP, Hagi's, Griffin, DesignBookmark, Originkit, Footer.design, CTA.gallery). Сайт собирается без заимствования чужих текстов, логотипов и платного кода.

## 5. Обновление `v2b` (`n1b-v2b-hero-mobnav`, ветка `site/n1b-v2b-classic-polish`)

По прямому уточнению Олега от 26.12.2026 (отказ от стерильно-белой светлой темы, запрет «вёрстки-анкеты» в Hero, обязательная нижняя мобильная навигация и опора на все 4 Pinterest-референса):

| Pinterest / эталон | Скриншот референса | Как реально применено в `v2b` | Скриншот `v2b` |
|---|---|---|---|
| **Kempt Barbers** (Quire Studio / Pinterest) | [ref-05-kempt-hero.png](./img/n1b-v2-refs/ref-05-kempt-hero.png) | Полноэкранный `100svh` кинематографичный Hero от края до края с живой работой ножницами (`photo-1503951914875-452162b0f3f1`, `object-position: 62% 2%`), прозрачная шапка поверх фото (плотная `#EAE5DC` / `#111111` после `scrollY > 40`), тёплый песок `#CBB195`, концентрическая CTA `Обрати час` + 3 живых слота выше сгиба | [hero-1440-light.png](../verify/img/n1b-v2b-classic/hero-1440-light.png), [hero-1440-dark.png](../verify/img/n1b-v2b-classic/hero-1440-dark.png) |
| **CRISP Montreal** (Awwwards HM) | [ref-01-crisp-hero.png](./img/n1b-v2-refs/ref-01-crisp-hero.png) | Уверенная гротескная типографика H1 (`Inter 700`, `Стрижка, що лягає сама.`, без рыжего курсива и без штампов), чистый контраст прямо на кадре; отключены вертикальные `1px` линии сетки на мобильном (`<= 759px`) включая `.dark-band .grid-guides` | [hero-375-light.png](../verify/img/n1b-v2b-classic/hero-375-light.png), [hero-375-dark.png](../verify/img/n1b-v2b-classic/hero-375-dark.png) |
| **Tosin Carson** (Pinterest) | [ref-06-tosin-spread.png](./img/n1b-v2-refs/ref-06-tosin-spread.png) | Воздух, масштаб типографики без дешёвого курсива (прямой контрастный `#6B6254` на камне / `#CBB195` на обсидиане), 5-я карточка галереи (`Форма бороди`) переведена с пустого зала на монохромный крупный план работы ножницами по бороде (`photo-1517832606299-7ae9b720a186`), 6-я карточка (`Стрижка і борода`) обновлена на `photo-1647140655214-e4a2d914971f` (0 дублей с Hero) | [gallery-1440-light.png](../verify/img/n1b-v2b-classic/gallery-1440-light.png), [lower-1440-light.png](../verify/img/n1b-v2b-classic/lower-1440-light.png) |
| **Nuriia Akhmetova** (Pinterest) | [ref-07-nuriia-drawer.png](./img/n1b-v2-refs/ref-07-nuriia-drawer.png) | Архитектурная тёплая палитра светлой темы: вместо стерильно-белого `#F6F5F0` применены тёплый травертин `#EAE5DC` (основной фон, шапка, шторка, `mob-nav`) и шлифованный известняк `#E0D9CE` (Сцена 6 «Клуб»), глубокий графит `#121110`, состаренная бронза `#7E6346` и песок `#CBB195` с `1px` подчёркиваниями в шторке без нативных `<select>` | [lower-1440-light.png](../verify/img/n1b-v2b-classic/lower-1440-light.png) |
| **Silenus** (Pinterest) | [ref-08-silenus-dark-footer.png](./img/n1b-v2-refs/ref-08-silenus-dark-footer.png) | Стык глубокого обсидиана `#111111` и тёплого песка `#CBB195` во всех тёмных сценах, в мобильной кнопке `Запис` (dark) и в монументальном wordmark `КАНОН` (`padding-bottom: 120px` на мобильном) | [mob-nav-375-mid-light.png](../verify/img/n1b-v2b-classic/mob-nav-375-mid-light.png), [mob-nav-375-mid-dark.png](../verify/img/n1b-v2b-classic/mob-nav-375-mid-dark.png) |
