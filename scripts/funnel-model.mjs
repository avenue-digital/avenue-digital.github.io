// Модель декабря: сколько клиентов и денег даёт план касаний. node scripts/funnel-model.mjs
// Конверсии это допущения (docs/plans/2026-11-28-outreach-v3.md, раздел 17), а не факт.
// После первой недели заменить их фактом с дашборда и перезапустить.

const UAH_PER_USD = 41.5;
// Средний первый платёж: 40% Старт 950, 50% Бізнес 2950, 10% Преміум 6450 по цене засновника,
// плюс 20% «Бізнесу» берут год (12 за 10): +7900. Подписка первого месяца бесплатна, в декабрь не идёт.
const AVG_CHECK = 0.4 * 950 + 0.5 * 2950 + 0.1 * 6450 + 0.5 * 0.2 * 7900;

// Канал: касаний в рабочий день и цепочка конверсий до оплаты.
const CHANNELS = {
  ig_A:    { perDay: 3,  steps: { reply: 0.20, call: 0.50, pay: 0.30 } },   // пакет A: разбор + видео
  ig_B:    { perDay: 5,  steps: { reply: 0.08, call: 0.40, pay: 0.25 } },   // короткое касание
  calls:   { perDay: 10, steps: { owner: 0.35, interest: 0.20, call: 0.60, pay: 0.25 } },
  visits:  { perDay: 0.6, steps: { interest: 0.30, demo: 0.80, pay: 0.25 } }, // 3 в неделю
  email:   { perDay: 5,  steps: { reply: 0.04, call: 0.40, pay: 0.25 } },
  inbound: { perDay: 0.2, steps: { call: 0.60, pay: 0.35 } },               // комментарий «ЗАПИС», группы, Threads
};

// Рабочие дни, касания которых успевают закрыться до 31.12 (цикл сделки 7–10 дней): 1–19.12.
const DAYS = 14;
const SCENARIOS = { осторожный: 0.5, базовый: 0.75, удачный: 1.0 }; // скидка на новый бренд

const rate = (steps) => Object.values(steps).reduce((a, b) => a * b, 1);
const poissonAtLeast = (k, lambda) => {
  let p = 0, term = Math.exp(-lambda);
  for (let i = 0; i < k; i++) { p += term; term *= lambda / (i + 1); }
  return 1 - p;
};

export function model(days = DAYS, factor = 1) {
  const rows = Object.entries(CHANNELS).map(([name, c]) => {
    const touches = c.perDay * days;
    return { name, touches: Math.round(touches), clients: touches * rate(c.steps) * factor };
  });
  const lambda = rows.reduce((s, r) => s + r.clients, 0);
  return { rows, lambda, usd: (lambda * AVG_CHECK) / UAH_PER_USD };
}

if (import.meta.url === `file://${process.argv[1].replace(/\\/g, '/')}` || process.argv[1]?.endsWith('funnel-model.mjs')) {
  console.log(`Средний первый платёж: ${Math.round(AVG_CHECK)} грн ≈ $${Math.round(AVG_CHECK / UAH_PER_USD)}`);
  console.log(`Рабочих дней касаний: ${DAYS}\n`);
  for (const [name, f] of Object.entries(SCENARIOS)) {
    const m = model(DAYS, f);
    console.log(`${name}: ожидаем ${m.lambda.toFixed(1)} клиента ≈ $${Math.round(m.usd)}; ` +
      `P(≥2) ${Math.round(poissonAtLeast(2, m.lambda) * 100)}%, P(≥3) ${Math.round(poissonAtLeast(3, m.lambda) * 100)}%`);
  }
  console.log('\nБазовый по каналам:');
  for (const r of model(DAYS, SCENARIOS.базовый).rows) console.log(`  ${r.name.padEnd(8)} ${String(r.touches).padStart(4)} касаний → ${r.clients.toFixed(2)} клиента`);
}

// Самопроверка.
console.assert(Math.abs(poissonAtLeast(1, 1) - (1 - Math.exp(-1))) < 1e-9, 'Пуассон P(≥1)');
console.assert(model(0).lambda === 0, 'ноль дней = ноль клиентов');
console.assert(Math.abs(model(10, 1).lambda - 2 * model(5, 1).lambda) < 1e-9, 'линейно по дням');
