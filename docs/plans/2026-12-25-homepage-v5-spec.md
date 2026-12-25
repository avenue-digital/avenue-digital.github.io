# Спецификация главной страницы Avenue Digital v5 (планка 100 000+ грн)

- **Дата:** 2026-12-25
- **Статус:** `ready-for-agent` (дизайн-спецификация, код на этом шаге не правился)
- **Ветка спецификации:** `site/v5-spec` от `origin/main` (`661bf8f`), без замороженного `PR #55`
- **Референсы:** [2026-12-25-homepage-v5-refs.md](../design-sources/2026-12-25-homepage-v5-refs.md)
- **Тикеты реализации:** [2026-12-25-homepage-v5-tickets.md](./2026-12-25-homepage-v5-tickets.md)
- **Обязательные источники правды:** `DESIGN.md`, `docs/brand.md`, `docs/product.md`, `scripts/check-prices.mjs`, `scripts/check-landing.py`, правило `studio-bar.md`

---

## Problem Statement

Холодный владелец сервисного бизнеса (барбершоп, СТО, маникюр, стоматология, брови и ресницы, груминг, массаж) приходит с TikTok, Instagram или холодного сообщения в Telegram с телефона (`375px`) или десктопа (`1440px`). На живой главной v4 (`origin/main`, `661bf8f`) он сталкивается с тремя системными проблемами:

1. **Продукт не ощущается как работа на 100 000+ грн:** вёрстка содержит визуальные баги (обрезанные вкладки Пульта, наезд плашки на подпись, перекрытие Dynamic Island, конфликт кликов в `#pult`), `47/91` мобильных элементов меньше `44px`, прозрачную шапку при скролле и маркеры AI-шаблона (капс-надзаголовки с номерами, мигающие точки, тройные вложенные рамки, тире `–`).
2. **Нечестное обещание в витрине:** главная обещает «7×7 = 31+ живих демо», но в 6 из 7 ніш карточки `02-07` собраны из однотипного HTML-шаблона `.mini-ui` и шаблонных шкурок `demo/c/`. Владелец СТО видит почти одинаковые карточки и теряет доверие.
3. **Нет момента «я сам проверил бота и увидел заявку в Пульте» без ухода со страницы:** текущий `#simBook` показывает только квиток клиента без мгновенной реакции стороны владельца, а реальный Telegram-бот открывается внешней ссылкой, где часть холодного трафика отваливается.

### Честный разбор: почему v4 (`origin/main`) ещё не на 100 000+ грн

| Измерение | Что происходит в v4 (`661bf8f`) | Что переводит v5 в лигу 100 000+ грн |
|---|---|---|
| **Пространство и слои** | Карточки в карточках (`.showroom` -> `.sr-stage` -> `.sr-frame-wrap`; `.loss` -> `.roi-box`; `.bento-panel` -> `.sim-step` -> `.sim-opt`), тяжеловатые тени и рамки по всему периметру | **Редакционная плоскость**: один внешний контур (`shadow-as-border` `0 0 0 1px`), внутри разделение тоном `--card2` и воздухом/hairline, ноль вложенных «коробок в коробках» |
| **Типографика и микродетали** | Есть `<13px` шрифты в карточках/подписях (`10px`, `10.5px`, `11px`, `12px`), `–` в `2–6`/`R16–R17`, `filter: blur()` при смене фраз, сирота «Стоматологія» в чипах на `1440px` | Строго `2` семейства (`Literata` + `Onest`), `>= 13px` над первым сгибом, `>= 12px` в SVG-осях, `tabular-nums lining-nums` на всех цифрах, 0 `—` и `–` в UI-копирайте, сбалансированная сетка 7 чипов без сирот |
| **Честность и доверие** | «7×7» смешивает 13 уникальных демо с 18 скин-комбинациями `demo/c/`; на фоне `#zayavka` зашит чужой «Сталь і Пара»; есть противоречие со старыми текстами `product.md` | **Радикальная честность**: `13 живих унікальних сайтів`, понятная дорожная карта `3 флагмани × 7 ніш (21 у колекції)`, честный статус «В розробці / черга» без подделки, нейтральный фон в `#zayavka` |
| **Интерактивное доказательство** | Клиентский симулятор оторван от Пульта владельца; трекер запуска статичный | **Zero-exit Split-Screen симулятор** (клиент в Telegram-боте -> мгновенная заявка, статус, выручка и кнопки підтвердити/скасувати в Пульте владельца) + **интерактивный трекер «Запуск за 1 день»** с рыночным контрастом |
| **Мобильный и десктопный UX** | `47/91` целей `< 44px`, обрезанный `Аналіт` в Hero, наезд Dynamic Island на «Борода і Ко», `ELEMENT_OCCLUDED` в `#pult`, зазор `3px` в доке | 100% интерактивных элементов `>= 44×44px`, `input >= 16px`, ноль перекрытий и обрезаний на `360px`, `375px`, `1440px`, плотная шапка `96%` opacity, зазор дока `>= 8px` |
| **Анти-слоп и спокойствие** | Мигающий курсор в `#pvName`, точки-кружки у `.nav-pt`/`.tag.ok`, капс `АРХІТЕКТУРА 01 З 07`, `01..07` в карточках и `demo/nav.js` | Ноль мигающих элементов, ноль нумерованных капс-надзаголовков, спокойная «тихая роскошь» студии: латунь используется **только** в 2-3 смысловых акцентах (`Ціна засновника`, `Партнерам`, ключевой пик графика) |

---

## Solution

Новая главная **Avenue Digital v5** (13 секций, без сборки, HTML + CSS + vanilla JS + `assets/fx.js`, GitHub Pages):

1. Сохраняет бренд **«Пляшка Atelier»** (светлая `#EEF2EF` / тёмная `#060D0A`, `Literata` + `Onest`, inline SVG словознак `avenue.`).
2. Даёт **мгновенную живую пробу продукта прямо в Секции 3** (строго до `#zayavka`): split-screen симулятор «Бот клієнта в Telegram + Пульт власника» на синтетических данных без внешних API и с `0 CLS`.
3. Ставит **интерактивный трекер «Запуск за 1 день»** (Секция 5) прямо перед калькулятором потерь и ценами, честно сравнивая нас с рынком (`5-28` робочих днів, `30/70` передоплата vs `1 день`, `0%` передоплати, `950-2 950 грн` ціна засновника).
4. Показывает **честную витрину `3 × 7` уникальных флагманов** (единый JSON-манифест, 13 реально существующих уникальных сайтов, 12 слотов честно помечены «В розробці / черга», шаблонные шкурки `demo/c/` убраны с главной, но остаются рабочими по прямым URL).
5. Закрывает **все 7 дефектов базового аудита** `375x812` и `1440x900` и проходит `check-landing.py` (`0 FAIL, 0 WARN`), `check-prices.mjs` (`0` расхождений), проверку `>= 44px` и E2E кликабельность каждого таба `#pultFrame`.

---

## User Stories

1. As a cold barbershop owner arriving from TikTok on a `375px` phone, I want to understand the offer, price floor (`950 грн`), and risk-free launch (`0%` передоплати, `1 день`) on the very first screen, so that I immediately know whether this is worth my next 30 seconds.
2. As a cold visitor from Instagram, I want to tap through a real-feeling Telegram booking bot and immediately see the booking pop up in the owner's Pult without leaving the homepage, so that I grasp the value before sharing my contact.
3. As a desktop visitor at `1440px`, I want the client Telegram bot and owner Pult side by side in Section 3 with zero layout jumps, so that I can watch cause and effect in one glance.
4. As a mobile visitor at `375px`, I want to switch between the client bot and the owner Pult via clean tabs with an unread counter badge (`+1`) in Section 3, so that I experience the full two-sided workflow without awkward vertical scrolling.
5. As a service owner testing the simulator, I want to pick my niche, choose a service, pick a master/box and time slot, and confirm the booking, so that I experience the exact 3-tap client journey for my business.
6. As a service owner inspecting the owner side of the simulator, I want to click «Підтвердити» or «Скасувати» on the incoming synthetic booking and immediately watch status, booking counter, and expected revenue update with `tabular-nums`, so that I trust the Pult handles real actions.
7. As a service owner testing edge cases in the simulator, I want a one-tap reset («Додати ще запис» / «Скинути демо») and switching niches to cleanly reset pending state without stale rows or stuck animations, so that the demo never breaks.
8. As an STO owner comparing Avenue with templates, I want to see only genuine unique flagship sites in `#sites` (not cloned color-swapped mockups), so that I know my website won't look like a generic constructor.
9. As a visitor exploring a niche with only 1 live flagship today (e.g., СТО, Манікюр, Стоматологія, Брови і вії, Грумінг, Масаж), I want unbuilt slots honestly labeled «В розробці / черга» with a CTA to request that concept slot (pre-filling `#zayavka`), so that I never hit fake links or misleading demos.
10. As a barbershop owner, I want to see our 3 lead flagships inside the `3×7` matrix plus a clear link to all 7 live barbershop sites (`demo/barbershop/`), so that existing flagship work remains discoverable without breaking matrix symmetry.
11. As a skeptical business owner considering a freelance agency (`5-28` working days, `30/70` prepayment), I want to click through the 4 stages of «Запуск за 1 день» (Section 5) before prices and see what I get, how long it takes, and the honest comparison against market terms, so that my fear of wasting weeks and upfront money disappears.
12. As a studio owner checking pricing, I want the loss calculator (`#calc`) right after `#launch` and pricing (`#price`) right after `#calc`, with founder seats (`FOUNDER_SEATS_LEFT`), monthly/yearly toggle, and 2-question package picker synced to my chosen niche, so that the ROI feels grounded in my own average check.
13. As a mobile user on an inexpensive Android phone, I want every button, chip, tab, slider, and copy control to be at least `44×44px`, and every input field at least `16px`, so that I never mis-tap or trigger unwanted zooming.
14. As a desktop user scrolling past the Hero, I want the sticky header to stay opaque enough (`96%`) that scrolled text never turns into unreadable mush behind it, so that navigation stays crisp.
15. As a mobile user using the bottom dock, I want clear visual breathing room (`>= 8px`) between «Партнерам» and «Спробувати», so that I never tap the wrong button.
16. As a dental clinic owner entering my business name in `#zayavka`, I want the preview card to start with a neutral mineral/obsidian backdrop for my niche rather than a hardcoded barbershop photo («Сталь і Пара»), so that the preview respects my brand.
17. As a visitor inspecting the live Pult 2.0 prototype in `#pult`, I want the Dynamic Island never to cover «Борода і Ко» or the update timestamp on `375px`, and every bottom tab inside the embedded Pult to be clickable without bezel occlusion (`ELEMENT_OCCLUDED`), so that I can actually navigate the real prototype.
18. As a user with `prefers-reduced-motion: reduce` or `?static=1`, I want all animations and scroll transitions disabled cleanly while every interactive state still works instantaneously, so that the page feels comfortable and accessible.
19. As a keyboard-only user, I want clean `:focus-visible` outlines, `role="tablist"` + arrow navigation on the simulator view switcher and `#launch` tracker, and proper `aria-live` updates when bookings confirm/cancel, so that the page is fully operable without a mouse.
20. As a partner arriving with `?p=CODE`, I want my referral tag saved to `localStorage` (`zp_p`), the partner calculator in `#partners` matching `check-prices.mjs`, and `/partners/` remaining intact, so that referral attribution keeps working.
21. As a returning user or lead opening legacy links (`/partners/`, `/gift/`, `/book/`, `/panel/`, `/oferta/`, `/privacy/`, `/zhuchka/`, `/demo/*`, `/demo/c/`), I want every route to remain reachable with zero regressions, so that previously sent outreach links never 404.
22. As the product owner (Oleg), I want a single documented `CLARITY_ID` slot in `assets/analytics.js` that loads nothing and throws zero errors while empty, plus a single JSON config driving the `3×7` showcase, so that adding each Phase 2 flagship site requires editing one data entry instead of rewriting HTML.
23. As a discerning design critic, I want zero AI-slop markers (no numbered caps kickers, no blinking dots, no double-bordered nested boxes, no em/en-dashes in copy, no raw UI emoji), so that the site clears a **100 000+ грн** agency bar.

---

## Architecture & Section Blueprint (13 Sections, Button Cadence Verified)

Контроль `service-site-director` и `scripts/check-landing.py`:
- Всего секций верхнего уровня внутри `<main>`: **13** (лимит скрипта: `<= 13`, `0 WARN`).
- Чередование `.btn` (`●` = есть кнопка `.btn`, `○` = нет `.btn`, макс. подряд `<= 2`):

| # | ID | Секция | Вопрос посетителя -> Главная мысль | `.btn` | Композиция |
|---|---|---|---|---|---|
| 1 | *(hero)* | **Obsidian Hero Atelier** | «Кто вы и почём?» -> Сайт, Telegram-бот и Пульт за 1 день, `0%` передоплати, від `950 грн` | `●` | 2 колонки: слева H1 + CTA + честные факты + 7 чипов (сбалансированная сетка без сирот); справа телефон + Пульт без клиппинга и наездов |
| 2 | `#sites` | **Честная витрина `3×7` флагманов** | «Это для моей ниши и не шаблон ли?» -> 13 живых уникальных сайтов, план 3×7 (21 флагман), никаких `demo/c/` шкурок | `●` | Фильтр 7 ниш + 3 большие карточки (3 флагмана на нишу) + док-ссылка на все 7 барбершопов + панель просмотра (скриншот / живой iframe) |
| 3 | `#simulator` | **Zero-exit Split-Screen симулятор** | «Как это реально работает для клиента и для меня?» -> Попробуйте запись в Telegram-боте и примите её в Пульте прямо здесь | `○` | На `1440px`: два фрейма рядом (Бот клиента -> Пульт власника), 0 CLS. На `375px`: табы «Бот» / «Пульт (+1)» |
| 4 | `#zayavka` | **Ателье персонального демо и заявка** | «А как будет с моим названием?» -> Впишите название, получите макет и заявку из 2 полей | `●` | 2 колонки: форма (`business`, `contact`) слева + живое превью справа с нейтральным нишевым фоном (без зашитого «Сталь і Пара») |
| 5 | `#launch` | **Интерактивный трекер «Запуск за 1 день»** | «Сколько мне возиться и когда платить?» -> 4 кликабельных этапа от 15-мин фото прайса до первых записей vs рынок `5-28` дней, `30/70` | `○` | Горизонтальный/вертикальный степпер с sliding-индикатором + панель деталей выбранного этапа + лаконичная планка сравнения с рынком |
| 6 | `#calc` | **Калькулятор потерь и ROI** | «Окупится ли?» -> Потери от неявок и пропущенных сообщений, `tabular-nums`, spline-график | `●` | Слайдеры слева + плоская карточка расчёта справа (без вложенных рамок с border) |
| 7 | `#price` | **Тарифы основателя и подбор** | «Сколько стоит точно?» -> `950 / 2 950 / 6 450 грн`, первый месяц бесплатно, `FOUNDER_SEATS_LEFT = 10` | `●` | Сегмент месяц/год + плашка цены основателя + компактный подбор + 3 карточки (контракт `check-prices.mjs` сохранён) + `<details>` матрица |
| 8 | `#risk` | **Риск на нас и честное сравнение** | «А если не сработает?» -> Оплата после запуска, своя база, бесплатный переезд | `○` | Сетка 2×2 принципов + чистая таблица `Avenue vs DIKIDI/Altegio vs Direct vs Студія (5-28 дн.)` без двойных рамок |
| 9 | `#pult` | **Живой Пульт 2.0 и Сторіз 9:16** | «Покажите настоящую панель» -> Интерактивный прототип `panel/` и карточка Instagram Stories | `●` | Текст + плоские метрики/график слева; справа чистый фрейм с выделенной статус-зоной (0 перекрытия Island, 0 `ELEMENT_OCCLUDED`) |
| 10 | `#partners` | **Партнёрская программа** | «Можно ли зарабатывать с вами?» -> `30%` запуска + `20%` щомісяця | `●` | 4 роли слева + калькулятор и 12-мес. график справа (`data-pk` контракт сохранён) |
| 11 | `#who` | **Кто делает** | «Кто отвечает за сайт?» -> Инженерная студия, свой код, работаем при блекаутах, `@avenue_digital` | `○` | Словознак слева + сетка 2×2 честных фактов справа |
| 12 | `#faq` | **Вопросы и ответы** | «Остались сомнения» -> 8 прямых ответов | `○` | 2-колоночный `<details>` аккордеон |
| 13 | `#final` | **Монолитный финал** | «Куда нажать прямо сейчас?» -> Telegram `@avenue_digital` или демо-бот | `●` | Центрированный тёмный блок + футер с сохранением всех ссылок и SVG `avenue.` |

Проверка цепочки кнопок: `● ● ○ ● ○ ● ● ○ ● ● ○ ○ ●` -> макс. подряд `2` (`OK` в `check-landing.py`). У каждой секции свой текст кнопки (совпадают только hero и финал / отдельные понятные глаголы).

---

## Implementation Decisions

### 1. Визуальная система и планка 100 000+ грн

- **Палитра:** сохраняем Brand 2.0 «Пляшка Atelier» (`assets/avenue.css`). Не вводим третью тему и не используем «крем + терракота».
- **Шрифты:** строго `Literata` (500/600, курсив только на 1 смысловом акценте H1/H2/финала) + `Onest` (400/500/600/700). Словесный знак `avenue.` только через inline SVG (`assets/brand-init.js`). Все числа с `font-variant-numeric: tabular-nums lining-nums`.
- **Лестница поверхностей вместо двойных рамок:**
  - Внешний контейнер блока получает либо заливку `--card` + `box-shadow: 0 0 0 1px var(--line), var(--shadow-soft)`, либо `--card2`.
  - Внутренние элементы (`.sim-step`, `.roi-box`, `.pt-kpis div`, `.pt-chart-wrap`) **НЕ** имеют `border: 1px solid ...` поверх карточки с рамкой. Разделение только через смену тона (`background: var(--card2)` / прозрачный) и/или один `border-top: 1px dashed var(--line)`.
- **Ювелирная латунь (`--av-brass`):** максимум 3 смысловых акцента на страницу — бейдж «Ціна засновника», пункт меню/раздел «Партнерам», пик тренда на графиках. Запрещено красить латунью каждую карточку.
- **Типографические минимумы:** всё выше первого сгиба `>= 13px`; на остальных секциях основной текст `15-16px`, вторичные подписи `>= 13px`, оси SVG-графиков `>= 12px`, `input/textarea/select >= 16px`.
- **Zero-emoji UI:** все иконки (чекбоксы, часы, календарь, стрелки, замок, статусы симулятора, Telegram) — линейные inline SVG (`stroke-width="1.75"`, `viewBox="0 0 24 24"`, `aria-hidden="true"`). Никаких сырых эмодзи в хроме интерфейса.
- **Копирайт:** живой украинский, обращение на «ви», **0** длинных тире (`—`) и **0** средних тире (`–`) во всех видимых текстах (диапазоны пишем через слова «від 2 до 6» или обычный дефис `-` только в кодах/R16-R17), без запретных слов (`революційний`, `безшовний`, `преміальні`, `відкрийте для себе`, `інноваційний`, `Zapys`).

### 2. Zero-Exit Split-Screen симулятор (Секция 3, `#simulator`, строго до `#zayavka`)

Синтетические данные на стороне клиента, **0** внешних API-вызовов (`fetch` запрещён), чистый vanilla JS, **0 CLS** (фиксированные `height` / `min-height` контейнеров на `375px` и `1440px`, одинаковые при любом числе строк).

**Визуальная компоновка:**
- **`1440px` (и от `960px`):** `display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1.08fr); gap: 24px; align-items: stretch;` — слева фрейм «Telegram-бот клієнта», справа фрейм «Пульт власника». Между ними спокойный статичный векторный коннектор направления (без мигающих точек; импульс проходит **только** в момент подтверждения/отмены пользователем, один раз, `<= 450ms`, только `transform`/`opacity`).
- **`375px` (до `959px`):** над фреймом сегментированный переключатель с `role="tablist"` (`Бот клієнта` / `Пульт власника` + спокойный счётчик новых заявок `1`, `2`...). Оба фрейма живут в одном grid-стеке (`grid-area: 1/1` или фиксированный `min-height: 560px`) без скачка высоты страницы. Когда клиент подтверждает запись во вкладке «Бот клієнта», появляется чёткий inline-тост с кнопкой «Показати в Пульті →» (`min-height: 44px`), переключающий таб на Пульт с плавным слайдом (`transform` + `opacity`, `200ms`).
- **Сброс/лимит:** после подтверждения клиент может нажать «Спробувати ще раз» или сменить нишу; в Пульте хранится максимум `4` видимые строки + `1` активный пуш-индикатор, чтобы высота контейнера никогда не менялась (`overflow-y: auto` на внутреннем списке, фиксированный `min-height` всего блока).

**State-Machine контракт (решение для `s2c-v5-interactive`):**

```js
// Чистый синтетический state machine для #simulator (0 fetch, 0 API)
// Состояния бота: 'service' | 'slot' | 'confirm' | 'sent'
// Статусы заявки в Пульте: 'pending' | 'confirmed' | 'cancelled'
const SIM_INITIAL_STATE = {
  nicheId: 'barber',          // синхронизируется с событием 'av:niche'
  mobilePane: 'bot',          // 'bot' | 'pult' (используется < 960px)
  botStep: 'service',         // 'service' -> 'slot' -> 'confirm' -> 'sent'
  selectedServiceIdx: 0,
  selectedMasterIdx: 0,
  selectedTimeIdx: 1,
  unseenCount: 0,             // инкрементируется на 'sent', сбрасывается при открытии 'pult'
  lastEvent: null,            // { id, type: 'created'|'confirmed'|'cancelled', ts }
  pultRows: [
    // Предзаполненные базовые записи текущей ниши (2 строки)
    // Новая запись получает id: 'sim-1', status: 'pending', isFresh: true
  ],
  totalRevenue: 0,            // только 'confirmed' + базовые (или base + pending с явной подписью «Очікує»)
  pendingRevenue: 0,
  confirmedCount: 0,
  cancelledCount: 0
};

// Допустимые переходы (любые невалидные события игнорируются без исключений):
// SELECT_NICHE(id)       -> reset botStep='service', load base rows of niche, unseenCount=0
// PICK_SERVICE(idx)      -> selectedServiceIdx=idx, botStep='slot'
// PICK_MASTER(idx)       -> selectedMasterIdx=idx (остаёмся на 'slot')
// PICK_TIME(idx)         -> selectedTimeIdx=idx, botStep='confirm'
// BACK_STEP()            -> 'confirm'->'slot', 'slot'->'service'
// SUBMIT_BOOKING()       -> create pending row, botStep='sent', unseenCount+=1 (if mobilePane==='bot'),
//                           highlight new row in pult, trigger single 350ms pulse connector
// OWNER_CONFIRM(rowId)   -> row.status 'pending' -> 'confirmed', pendingRevenue-=price,
//                           confirmedRevenue+=price, notify bot chat bubble «Власник підтвердив»
// OWNER_CANCEL(rowId)    -> row.status 'pending' -> 'cancelled', pendingRevenue-=price,
//                           cancelledCount+=1, free slot, notify bot chat bubble «Запис скасовано»
// SWITCH_MOBILE_PANE(p)  -> mobilePane=p; if p==='pult' then unseenCount=0
// RESET_FLOW()           -> botStep='service' (существующие обработанные строки сохраняются до лимита 4)
```

**DOM-контракт (ключи для JS и автотестов):**
- Корневой контейнер: `section#simulator`
- Переключатель `< 960px`: `[data-sim-tabs]` (`role="tablist"`), кнопки `[data-sim-pane="bot"]` и `[data-sim-pane="pult"]` (`role="tab"`, `aria-selected`, `aria-controls="simBotPane"|"simPultPane"`), бейдж `[data-sim-badge]`.
- Панель клиента: `#simBotPane` (`role="tabpanel"`):
  - Заголовок синтетического чата (аватар-инициал SVG, название бизнеса ниши, бейдж `демо`)
  - Сообщения диалога (фиксированная область прокрутки)
  - Контролы текущего шага (`[data-sim-service]`, `[data-sim-master]`, `[data-sim-time]`, `[data-sim-submit]`, `[data-sim-back]`, `[data-sim-reset]`, на мобильном после отправки `[data-sim-jump-pult]`). **Все контролы `>= 44px`.**
- Панель владельца: `#simPultPane` (`role="tabpanel"`):
  - Сводка `tabular-nums`: `[data-sim-count]` (кількість записів), `[data-sim-rev]` (підтверджена виручка), `[data-sim-pending]` (очікує підтвердження).
  - Список `[data-sim-rows]`: для `pending` строки две кнопки `>= 44px` (`[data-sim-action="confirm"]` «Підтвердити», `[data-sim-action="cancel"]` «Скасувати»).
  - Чёткая строка-пояснение один раз внизу: «Синтетичний симулятор: дані не надсилаються на сервер».
- Live region: `aria-live="polite"` на компактном `[data-sim-announce]` (объявляем подтверждение/отмену для скринридеров).

### 3. Интерактивный трекер «Запуск за 1 день» (Секция 5, `#launch`, строго до `#calc` и `#price`)

- **4 кликабельных этапа (`role="tablist"`):**
  1. `15 хв` **Фото прайсу** — «Надсилаєте послуги, ціни, графік і майстрів. Достатньо фото з рецепції» -> результат: готовий прайс-лист і список вікон.
  2. `1-3 год` **Демо з вашою назвою** — «Підбираємо флагманський стиль ніші, ставимо вашу назву та послуги» -> результат: живе посилання, яке можна потикати з телефона.
  3. `День 1` **Підключення** — «Зв'язуємо сайт, Telegram-бот, нагадування й Пульт. За потреби переносимо базу з Excel чи DIKIDI» -> результат: робоча система 24/7.
  4. `Після запуску` **Перші записи і оплата** — «Ставите посилання в Instagram і Google Maps. Оплата лише тоді, коли сайт уже приймає клієнтів» -> результат: `0%` передоплати, перший місяць підписки безкоштовно.
- **UI и движение:** sliding active pill (`transform: translateX(...)`), панель подробностей выбранного этапа с фиксированным `min-height` (0 CLS), переход `opacity` + `translateY(6px)` `200ms`. Поддерживаются клик, фокус, `ArrowLeft`/`ArrowRight`/`Home`/`End`.
- **Честная планка сравнения с рынком (под трекером, одна чистая строка в 2 колонки без двойных рамок):**
  - **Звичайна студія або фриланс:** `5-28 робочих днів` · `30/70 передоплата` · розробка з нуля за окремим ТЗ
  - **Avenue Digital:** `1 день` · `0% передоплати` · `950-2 950 грн` ціна засновника · реальний Telegram-бот і база даних

### 4. Честная витрина `3 × 7` уникальных флагманов и единая схема данных

**Инвентаризация `origin/main` (`661bf8f`):**
- В репозитории **13 реально уникальных живых сайтов**:
  - Барбершоп (**7**): `demo/barbershop/stal/`, `demo/barbershop/kriy/`, `demo/barbershop/probor/`, `demo/barbershop/blok/`, `demo/barbershop/svoi/`, `demo/barbershop/cyrulnia/`, `demo/barber/` (Ритуал).
  - СТО (**1**): `demo/sto/` (Табло).
  - Манікюр (**1**): `demo/nails/` (Палітра).
  - Стоматологія (**1**): `demo/dental/` (Прозорий кошторис).
  - Брови і вії (**1**): `demo/lash/` (Примірка).
  - Грумінг (**1**): `demo/groom/` (Картка улюбленця).
  - Масаж (**1**): `demo/massage/` (Дихання).
- Шаблонный движок `demo/c/` (`gazeta`, `catalog`, `afisha`) **убирается с главной v5**, но файлы `demo/c/*` **не удаляются** (прямые ссылки продолжают работать).

**Правило отображения `3 × 7` (21 целевой флагман):**
- У каждой из 7 ниш в `#sites` ровно **3 флагманских слота**.
- Для **Барбершопу**: слоты 1-3 показывают 3 сильнейших уникальных флагмана (`Сталь і Пара`, `Крій`, `Пробор`), а под сеткой появляется спокойная ссылка «Ще 4 живих барбершопи →» (`demo/barbershop/`), где доступны `Блок 9`, `Свої`, `Цирульня`, `Ритуал`.
- Для остальных **6 ниш**: слот 1 = **живое уникальное демо** с реальным скриншотом (`assets/phone/<niche>.jpg`) и рабочим переключением в «Інтерактивно наживо» (iframe) или прямой переход; слоты 2 и 3 = честное состояние **«В розробці / черга»** (спокойный минималистичный арт-блок без поддельного `.mini-ui`, без битых ссылок, кнопка «Замовити цей слот ↓» ведёт на `#zayavka` с заполненным `interest`).
- Итого на главной честная цифра: **«13 живих унікальних сайтів. Збираємо колекцію 3 × 7 (21 флагман)»** — ноль лжи про «31+ уникальных».

**Единая схема данных (`data/flagships.json` или расширение `data/niches.json` — рекомендуется новый `data/flagships.json`, чтобы не ломать потребителей `data/niches.json`):**

```json
{
  "schemaVersion": 1,
  "targetPerNiche": 3,
  "niches": [
    {
      "id": "barber",
      "name": "Барбершоп",
      "phrase": "вашого барбершопу",
      "biz": "Сталь і Пара",
      "city": "Барбершоп · Дніпро",
      "check": 550,
      "slotsCount": 18,
      "demoKey": "barber",
      "extraUrl": "demo/barbershop/",
      "extraLabel": "Ще 4 живих барбершопи",
      "previewNeutralTone": "#0F1C16",
      "examples": ["Борода і Ко", "Крій Дніпро", "Бритва на Соборній"],
      "nicheLine": "Для барбершопу: «Батько і син» одним записом, цикл стрижки 3 тижні, абонемент на 5 стрижок.",
      "sim": {
        "svcs": [
          { "id": "cut", "name": "Чоловіча стрижка", "dur": "45 хв", "price": 550 },
          { "id": "combo", "name": "Стрижка і борода", "dur": "60 хв", "price": 800 },
          { "id": "shave", "name": "Королівське гоління", "dur": "45 хв", "price": 650 }
        ],
        "masters": ["Андрій", "Макс"],
        "times": ["11:30", "13:00", "15:30", "18:00"],
        "baseRows": [
          { "time": "10:00", "client": "Роман", "service": "Чоловіча стрижка", "master": "Андрій", "price": 550, "source": "повторний", "status": "confirmed" },
          { "time": "15:30", "client": "Віталій", "service": "Стрижка і борода", "master": "Макс", "price": 800, "source": "повторний", "status": "confirmed" }
        ]
      },
      "flagships": [
        {
          "slot": 1,
          "status": "live",
          "slug": "stal",
          "name": "Сталь і Пара",
          "style": "Темна латунь",
          "url": "demo/barbershop/stal/",
          "img": "assets/phone/barber-stal.jpg",
          "hook": "Закріплена сцена послуги та стриманий контраст темного салону",
          "eta": ""
        },
        {
          "slot": 2,
          "status": "live",
          "slug": "kriy",
          "name": "Крій",
          "style": "Лукбук",
          "url": "demo/barbershop/kriy/",
          "img": "assets/phone/barber-kriy.jpg",
          "hook": "Вибір стрижки по фото робіт замість сухого прайсу",
          "eta": ""
        },
        {
          "slot": 3,
          "status": "live",
          "slug": "probor",
          "name": "Пробор",
          "style": "Живе табло",
          "url": "demo/barbershop/probor/",
          "img": "assets/phone/barber-probor.jpg",
          "hook": "Вільні крісла на першому екрані для мережі або великого залу",
          "eta": ""
        }
      ]
    },
    {
      "id": "sto",
      "name": "СТО",
      "phrase": "вашого СТО",
      "biz": "Шина Плюс",
      "city": "Шиномонтаж · Дніпро",
      "check": 1100,
      "slotsCount": 16,
      "demoKey": "sto",
      "extraUrl": "",
      "extraLabel": "",
      "previewNeutralTone": "#111A22",
      "examples": ["Шина Плюс", "Гараж №7", "Ходова Центр"],
      "nicheLine": "Для СТО: бокси як ресурс, нагадування про переобування за правилом +7 °C, держномер у картці.",
      "sim": { "...": "аналогично" },
      "flagships": [
        { "slot": 1, "status": "live", "slug": "sto-tablo", "name": "Табло", "style": "Живе табло боксів", "url": "demo/sto/", "img": "assets/phone/sto.jpg", "hook": "Вільні бокси та запис авто без живої черги", "eta": "" },
        { "slot": 2, "status": "queued", "slug": "sto-service", "name": "Бокс і кошторис", "style": "Флагман у черзі", "url": "", "img": "", "hook": "Інтерактивний підбір робіт під пробіг і марку", "eta": "В розробці" },
        { "slot": 3, "status": "queued", "slug": "sto-detail", "name": "Детейлінг-ательє", "style": "Флагман у черзі", "url": "", "img": "", "hook": "Портфоліо до і після та онлайн-розрахунок", "eta": "В розробці" }
      ]
    }
  ]
}
```

Правило для Этапа 2: добавление нового флагмана = **одна правка** в `data/flagships.json` (`status: "queued" -> "live"`, заполнить `url` и `img`), без изменения HTML/JS главной. **Никакого fallback на `demo/c/`.** Также важно предусмотреть встроенный компактный fallback-снимок данных на случай открытия `index.html` по `file://`, либо требование локального HTTP-сервера в проверках (лучше: рендер через `fetch('data/flagships.json')` с синхронным статичным HTML первого экрана и флагманов Барбершопа в разметке, чтобы не было пустого состояния и CLS).

### 5. Матрица закрытия всех 7 дефектов базового аудита (`375x812` и `1440x900`)

| # | Дефект живого `origin/main` | Корень проблемы в v4 | Точное решение в v5 | Как проверить (`s2d-v5-qa-security`) |
|---|---|---|---|---|
| 1 | `47/91` мобильных интерактивных элементов `< 44px` | `.chip` (40), `.seg-sm button` (30), `.mode-pill` (36), `.ex-chip` (34), `.pv-style` (32), `.pv-copy` (36), `.qchip` (38), `.pitch-copy` (36), `.sim-opt`/`.sim-slot`/`.sim-reset` без `min-height:44px`, `input[type=range]` (32) | Глобальный токен `--tap: 44px`; **все** кнопки, чипы, табы, segmented controls, слайдеры, copy-кнопки и мобильные ссылки имеют `min-height: 44px` (для узких иконок `min-width: 44px`), поля ввода `font-size: 16px` | JS-проба на `375x812`: `0` видимых интерактивных элементов с `height < 44` или `input fontSize < 16px` |
| 2 | На `1440px` в Hero Pult режется «Аналітика» -> «Аналіт», плашка «Ви записані» наезжает на подпись телефона, «Стоматологія» уходит сиротой | Узкая колонка `.pult` внутри `.stage` с `overflow:hidden` на `.pult`, `.p-tabs span` без адаптивного распределения; `.sheet` и `.link` визуально конфликтуют с `.cap`; 7 чипов переносятся 6+1 | Ширина Hero-сцены перераспределена (`1.05fr` для сцены, компактный телефон рядом с просторным Пультом `min-width: 340px`); 4 вкладки в Пульте помещаются целиком с `gap: 4px` (или короткие `Сьогодні / Клієнти / Графік / Аналітика` с замером ширины); `.sheet` строго внутри `.scr` (`overflow: hidden`), `.cap` ниже в обычном потоке с `margin-top: 12px`; 7 чипов ниш выстроены сбалансированно (все 7 в 1 строку на широкой планке под grid ИЛИ чёткая сетка 4+3 без сироты) | Bounding-box проверка на `1440x900` и `1280x800`: ни один текст в `.p-tabs` не обрезан (`scrollWidth <= clientWidth`), `rect(sheet).bottom <= rect(phone).bottom`, `rect(phone).bottom < rect(cap).top`, ни одна строка чипов не содержит 1 элемент |
| 3 | На `375px` Dynamic Island в `#pult` перекрывает «Борода і Ко» и обрезает строку обновления | `<span class="isl">` (`position:absolute; top:10px; height:22px; z-index:4`) лежит прямо **поверх** `iframe#pultFrame` (`top: 0`) без отступа | В `.phone.big .scr` над `iframe#pultFrame` выделена непрозрачная статус-полоса `height: 36px` с аккуратным Island внутри неё; сам `iframe` начинается строго с `top: 36px` (масштабируется пропорционально, `height` рассчитан без клиппинга низа) | Скриншот `375x812` `#pult` + проверка `rect(island).bottom <= rect(pultFrame).top`: заголовок «Борода і Ко» и время обновления полностью читаемы |
| 4 | Шапка на десктопе слишком прозрачная при скролле; в мобильном доке «Спробувати» в `3px` от «Партнерам» | `color-mix(..., 86%, transparent)` в `.top .wrap`; `.avn-cta { margin: 0 3px }` в `assets/nav.css` | Десктопная шапка: `background: color-mix(in srgb, var(--card) 96%, transparent)` (при `.scrolled` плотные `97%` + `1px` линия). В мобильном доке: `.avn-dock` получает `gap: 8px` и `.avn-cta { margin: 0 6px }` (проверить `360px` и `375px` без переноса подписи «Партнерам», `font-size: 12px` для читаемости). Изменения в `assets/nav.css` не должны ломать демо-страницы | Визуальный скриншот при `scrollY = 1200` (текст не читается кашей под шапкой) + замер `rect(cta).left - rect(partners).right >= 8px` на `375px` и `360px` |
| 5 | AI-шаблон: капс-надзаголовки (`00 / ТАБЛО`, `АРХІТЕКТУРА 03 З 07`), 6 классов мигающих точек, двойные рамки, 4 en-dash (`–`) и длинные тире (`—`) | `.sr-kicker`, `.ed-num`, `.mini-ui .mu-top`, `.nav-pt::before`, `.tag.ok::before`, `.sr-dots`, `.link .halo/.dot`, `.pv-site-name::after` (мигающий курсор), `.pult.ping`, вложенные `border`, строки `2–6`, `R16–R17` | Удалить все нумерованные капс-надзаголовки, мигающие курсоры и декоративные статус-точки (`0` бесконечных `animation: ... infinite` на статичных блоках); убрать `border` со всех внутренних под-блоков (`--card2` вместо рамки); убрать все `—` и `–` в пользовательских текстах (и проверить `demo/nav.js` на отсутствие нежелательного `counter(avn)` в шторке либо оставить там чистый список без капса) | Regex-проверка рендера `document.body.innerText` (`0` совпадений `—` и `–`), CSS-проверка `0` `infinite` мигающих точек, `0` надзаголовков в `check-landing.py`, визуальное ревью скриншотов |
| 6 | В `#sites` для СТО карточки `02-07` почти одинаковые; в `03 Живе табло` мигает промежуточный текст; в `#zayavka` на фоне зашит «Сталь і Пара» | `.mini-ui` генерирует одинаковые плашки с заменой hex; `.swap` и смена `spKicker`/`render7x7()` используют `blur(4px)` + отложенный таймаут; `#pvFrame` имеет inline `style="background-image:url('assets/phone/barber-stal.jpg')"` | В `#sites` убрать `.mini-ui` и `demo/c/` из главной -> только 3 честных флагмана (реальные скриншоты для живых, чистая карточка «В розробці / черга» для будущих); убрать `filter: blur()` и отложенную подмену текста (быстрый crossfade `opacity` `140ms`, фиксированные `min-height`); убрать inline-картинку «Сталь і Пара» с `#pvFrame`, ставить нейтральный `previewNeutralTone` текущей ниши | Переключить `#sites` на `СТО`: 1 живая карточка + 2 честных «В розробці / черга», 0 клонов. Переключить `#zayavka` без JS/на `Стоматологія`/`СТО`: ноль упоминаний/фото «Сталь і Пара» в DOM/styles |
| 7 | В `#pult` клики по нижним вкладкам конфликтуют с рамкой `div.phone.big` (`ELEMENT_OCCLUDED`) | Скругление `border-radius: 35px; overflow: hidden` + `padding: 10px` в `.phone.big` обрезают/перекрывают углы и нижнюю полосу вкладок отмасштабированного `iframe` | Перенести маску в чистый вертикальный viewport внутри рамки: верхняя полоса bezel (`36px` с Island) -> прямоугольный без перекрытий `iframe` -> нижняя полоса bezel (`18px` safe-area home bar). Ни один элемент родителя не заходит поверх площади `iframe`, ни одна кнопка нижнего меню `panel/` не попадает под `border-radius` | Playwright `click()` по каждой из 5 нижних вкладок внутри `#pultFrame` (`Сьогодні`, `Розклад`, `Клієнти`, `Аналітика`, `Ще`) без `{ force: true }` -> `5/5` успешны, `0` ошибок `ELEMENT_OCCLUDED` |

### 6. Motion, CLS, Accessibility & Anti-Slop

- **Motion:** только `transform` и `opacity` (плюс `stroke-dashoffset` для однократной прорисовки графика при первом появлении). **Никакого** `filter: blur()` в переходах текста, никаких `width`/`height`/`top`/`left` анимаций, никаких бесконечных пульсаций на статичных элементах. Все анимации прерываемы (повторный клик отменяет предыдущий таймер/tween через `cancelAnimationFrame` / `gsap.killTweensOf`).
- **Reduced Motion:** при `prefers-reduced-motion: reduce` или `?static=1` все длительности `0ms`, контент виден сразу (`opacity: 1; transform: none`).
- **0 CLS:** фиксированные `width`/`height` на всех `<img>`, фиксированные `min-height` на `#simulator`, `#launch` detail panel, `#sites` showroom, `.phone.big` (`aspect-ratio` / явная высота), резервированное место под `.msg` в форме.
- **Accessibility:** пропуск к контенту (`.skip`), семантические `h1 -> h2 -> h3`, `role="tablist"`/`tab`/`tabpanel` с клавиатурной навигацией в `#simulator` и `#launch`, `aria-live="polite"` на результатах квиза/симулятора/формы, контраст `>= 4.5:1` в обеих темах (`light` и `dark`), явное `:focus-visible` кольцо (не на автофокусе кнопки закрытия модалки).

### 7. Аналитика (Microsoft Clarity)

Точка подключения уже существует в [assets/analytics.js](../../assets/analytics.js) (строка 7):
```js
var CLARITY_ID = ""; // ID проєкту з clarity.microsoft.com → Settings → Overview
```
- Пока `CLARITY_ID === ""`, скрипт **не загружает** `clarity.ms`, **не ставит** cookies и **не кидает** ошибок.
- Для v5 расширить словарь событий без изменения контракта загрузки: при первом взаимодействии с `#simulator` (`sim_start`, `sim_submit`, `sim_owner_confirm`, `sim_owner_cancel`) и `#launch` (`launch_step_<1..4>`) безопасно вызывать `if (window.avTrack) avTrack(...)`, где `avTrack` объявлен как no-op либо определяется только при включённом `CLARITY_ID`.
- В настройках Clarity для безбаннерной работы остаётся требование `Cookies: Off`. Реальный `CLARITY_ID` подставит Олег отдельным коротким шагом после создания проекта.

### 8. Сохранение всех существующих маршрутов

Эти маршруты **обязаны** оставаться доступными с кодом `200` (и ссылки из футера/навигации/форм не ломаются):

| Маршрут | Назначение | Политика в v5 |
|---|---|---|
| `/` (`index.html`) | Главная Avenue Digital | Редизайн v5 |
| `/partners/` (`partners/index.html`) | Партнёрский лендинг, таблица выплат, генератор `?p=` | Не трогаем (проверить `check-prices.mjs` и ссылку из `#partners` + футера) |
| `/gift/` (`gift/index.html`) | Подарочные сертификаты (`?v=<niche>`) | Не трогаем (ссылки из `#simulator`/нишевых блоков при необходимости) |
| `/book/` (`book/index.html`, `book/shop.js`) | Страница записи без Telegram (`?v=<niche>&embed=1`) | Не трогаем (ссылка «Живий запис») |
| `/panel/` (`panel/index.html`, `pult.css`, `pult.js`, `demo-data.json`) | Прототип Пульта 2.0 | Не трогаем код, только чиним внешний контейнер/зазор в `index.html` `#pult` |
| `/oferta/` (`oferta/index.html`) | Публичная оферта | Не трогаем (ссылка в `#price` и футере, сверяется `check-prices.mjs`) |
| `/privacy/` (`privacy/index.html`) | Политика конфиденциальности | Не трогаем (ссылка в `#zayavka` и футере) |
| `/zhuchka/` (`zhuchka/index.html`) | Личная страница (`noindex`) | Не трогаем |
| `/demo/` (`demo/index.html`) | Редирект старых `?v=<niche>` | Не трогаем (попутный техдолг: добавить `lash` в regex отдельным тикетом позже) |
| `/demo/barber/` | Уникальный флагман «Ритуал» | Сохраняем; доступен через `demo/barbershop/` |
| `/demo/barbershop/*` | 6 уникальных барбершопов + индекс | Сохраняем; 3 на главной + ссылка на остальные 4 |
| `/demo/{sto,nails,lash,groom,massage,dental}/` | 6 уникальных флагманов | Сохраняем; слот 1 в каждой нише `#sites` |
| `/demo/c/` | Шаблонные архетипы (`gazeta`, `catalog`, `afisha`) | **Убираем ссылки с главной v5**, но файлы оставляем живыми для прямых URL |

---

## Testing Decisions

Хороший тест проверяет **внешнее поведение и рендер**, а не детали реализации CSS-классов:

1. **Контракт цен:** `node scripts/check-prices.mjs` -> код `0` (все 3 тарифа + `data-pk` в `#partners` совпадают с `docs/product.md`, `oferta/index.html`, `partners/index.html`).
2. **Контракт лендинга (`service-site-director`):** `python -X utf8 scripts/check-landing.py http://localhost:8765/?theme=light http://localhost:8765/?theme=dark` -> **`0 FAIL, 0 WARN`**.
3. **Замеры `360x780`, `375x812`, `1440x900` (светлая и тёмная темы, `reduced-motion` и обычная):**
   - `0 px` горизонтального переполнения.
   - `0` интерактивных элементов `< 44×44px` и `0` `input < 16px`.
   - `0` обрезанных вкладок в Hero Pult; `0` пересечений `.sheet` / `.cap`; `0` сирот в 7 чипах ниш.
   - `0` перекрытий Dynamic Island в `#pult`; `5/5` нижних вкладок внутри `#pultFrame` нажимаются обычным `.click()` (без `force: true`).
   - Зазор дока «Партнерам» <-> «Спробувати» `>= 8px` на `360px` и `375px`.
   - `0` совпадений `—`, `–` (включая `2–6`, `R16–R17`) и запретных слов (`революційний`, `безшовний`, `преміальні`, `Zapys`) в `document.body.innerText`.
   - `0` ссылок на `demo/c/` на главной странице.
   - `0` упоминаний/фонов «Сталь і Пара» в `#zayavka` при выборе не-барбершоп ниши и без JS.
4. **Функциональный E2E симулятора `#simulator`:** выбор ниши СТО -> услуга -> бокс -> время -> отправка -> на `375px` появление бейджа `+1` и переход на Пульт -> «Підтвердити» обновляет счётчик и выручку; повторная заявка -> «Скасувати» освобождает слот и обновляет статус; 0 сетевых запросов к внешним API (`fetch` только к `data/flagships.json` или локальным ассетам).
5. **Функциональный E2E трекера `#launch`:** клик по каждому из 4 этапов и стрелки клавиатуры обновляют панель результата без CLS.
6. **Маршруты и безопасность:** все существующие маршруты из раздела 8 отдают HTTP `200`; `window.avTrack` безопасен при пустом `CLARITY_ID` (`0` запросов к `clarity.ms`, `0` ошибок консоли); прогон `gitleaks.exe protect --staged --no-banner`.
7. **Визуальный аудит (`studio-bar.md` / `site-value-auditor`):** парные скриншоты `375px` и `1440px` (light/dark) для ключевых экранов в `docs/design-sources/img/v5/`, проверка человеком/критиком на планку **100 000+ грн**.

---

## Out of Scope

- Правки кода бота, БД или Edge Functions (`zapys-functions` — отдельный репозиторий, упомянут в тикетах как `s2e-zapys-deps`).
- Создание новых уникальных флагманских сайтов для остальных 6 ниш (Этап 2 после релиза главной v5).
- Редизайн `/partners/`, `/book/`, `/gift/`, `/panel/`, `/oferta/`, `/privacy/`, `/zhuchka/` (только сохраняем работоспособность).
- Удаление `demo/c/` (оставляем прямые URL).
- Подстановка боевого `CLARITY_ID` (ждёт создания проекта Олегом).
- Добавление `lash` в редирект `demo/index.html` и обновление `docs/product.md` (попутный мелкий техдолг, не смешивать в v5 главной).
- Замена стоковых фото на реальные фото первых клиентов.
- Правки замороженного `PR #55` (`site/v4-mobile-and-stage-b`).

---

## Further Notes

- При реализации `s2b-v5-shell` нужно проверить `data/niches.json`: в текущем коде его может использовать `demo/` — поэтому **создаём новый `data/flagships.json`**, не ломая старый файл.
- **Обнаруженное расхождение документации (для отдельной задачи позже):** в `docs/product.md` строка 76 всё ещё ссылается на «28 концепций (7 авторских + 21 из рушія demo/c/)», а строка 106 на 6 сфер; `oferta/index.html` и `docs/product.md` не входят в PR главной v5, но после слияния v5 стоит отдельным маленьким PR синхронизировать формулировки `docs/product.md` с «3×7 (21 флагман у цільовій колекції)».
- Контакт сервиса везде строго `@avenue_digital` (никаких `@avenue_studio_ua`).
- Проверка `scripts/check-prices.mjs` читает `<h3>Старт</h3>` ... `<h3>Бізнес</h3>` ... `<h3>Преміум</h3>` и `data-pk="..." data-launch="..." data-month="..."` в `index.html`: при верстке `#price` и `#partners` сохранять эти точные атрибуты и порядок заголовков.
