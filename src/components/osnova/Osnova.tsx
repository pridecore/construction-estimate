"use client";

// Демо «Основа Буд»: облік обʼєкта для генпідрядника. Шість розділів:
// огляд (план і факт по етапах), кошторис (позиції з внесенням факту), закупівлі (заявки виконробів і пропозиції постачальників),
// акти робіт субпідрядників (звірка обсягів з фактом перед підписом), субпідрядники (договори, підписані акти й оплати),
// зміни замовника (погоджені зміни додаються до кошторису етапу). Бекенду немає: зміни зберігаються в localStorage.
import { Fragment, useEffect, useState } from "react";
import { Link } from "@/i18n/navigation";

// Позиції кошторису: [етап, од. виміру, к-ть план, ціна план, к-ть факт, ціна факт]
const LINES: [number, number, number, number, number, number][] = [
  [0, 0, 620, 78, 640, 82], [0, 1, 48, 700, 49, 705], [0, 0, 620, 38, 640, 38], [0, 2, 1400, 14, 1400, 13.5],
  [1, 0, 2100, 78, 1210, 92], [1, 1, 190, 700, 104, 712], [1, 3, 10, 6200, 6, 6200], [1, 0, 2100, 42, 1210, 42],
  [2, 0, 1900, 65, 560, 63], [2, 4, 9500, 4.2, 2700, 4.4], [2, 0, 1900, 38, 560, 38],
  [3, 2, 1600, 22, 0, 0], [3, 0, 320, 80, 0, 0], [3, 2, 1600, 18, 0, 0],
  [4, 5, 18000, 1.6, 2600, 1.7], [4, 5, 9000, 2.4, 1100, 2.4], [4, 6, 2400, 58, 260, 60],
];
const PROG = [100, 56, 30, 0, 12]; // готовність етапів за актами, %
const PLAN = [100, 60, 28, 0, 15]; // плановий обсяг на сьогодні, %
// Заявки виконробів: [позиція кошторису, кількість, виконроб, ціни трьох постачальників за одиницю]
const REQ: [number, number, number, [number, number, number]][] = [
  [4, 64, 0, [92, 88, 95]], [5, 6.2, 0, [712, 698, 720]], [8, 48, 1, [63, 66, 61]], [14, 1200, 1, [1.7, 1.62, 1.75]], [9, 80, 1, [4.4, 4.2, 4.5]],
];
const START = 3;
// Акти субпідрядників: [субпідрядник, позиція кошторису, обсяг в акті]
const ACTS: [number, number, number][] = [[0, 7, 1210], [1, 10, 610], [2, 16, 260], [0, 2, 640]];
const CONTRACTS = [112000, 72000, 140000]; // сума договору з кожним субпідрядником, $

const T = {
  uk: {
    brand: "Основа Буд",
    object: "ЖК «Липки Демо», секція 2 · 9 поверхів",
    demoBar: "Демо-платформа",
    site: "Сайт розробника",
    tabs: ["Огляд", "Кошторис", "Закупівлі", "Акти робіт", "Субпідрядники", "Зміни замовника"],
    stages: ["Фундамент", "Монолітний каркас", "Кладка стін", "Покрівля", "Інженерні мережі"],
    units: ["м³", "т", "м²", "міс.", "міш.", "м", "точка"],
    lines: ["Бетон B25", "Арматура А500", "Бетонування фундаменту", "Гідроізоляція", "Бетон B25", "Арматура А500", "Опалубка, оренда", "Монолітні роботи", "Газоблок D500", "Клей для газоблоку", "Кладка стін", "Мембрана ПВХ", "Утеплювач", "Покрівельні роботи", "Кабель ВВГ 3×2,5", "Труби PPR", "Монтаж мереж"],
    kpi: ["Кошторис", "Витрачено", "Готовність", "Відхилення"],
    kpiSub: (p: number, c: number, co: string) => [co ? `12.03 і зміни ${co}` : "затверджено 12.03", `${p}% бюджету`, "за актами робіт", c ? `${c} етапи понад план` : "у межах плану"],
    report: "Тижневий звіт власнику",
    reportSub: "Формується в пʼятницю о 18:00 і надходить у Telegram",
    rep: (stage: string, v: string, a: string, acts: number) => [`Найбільша перевитрата: ${stage}, ${v}`, a ? `Замовлено матеріалів на ${a}` : "Нових замовлень матеріалів немає", acts ? `Актів на підпис: ${acts}` : "Усі акти опрацьовані"],
    estCols: ["Позиція", "Од.", "План", "Ціна", "Факт", "Ціна факт", "Різниця"],
    search: "Пошук позиції",
    allStages: "Усі етапи",
    factHint: "Кількість за фактом можна змінити: етапи, огляд і звіт перерахуються.",
    total: "Разом",
    requests: "Заявки виконробів",
    newReq: "+ Заявка з обʼєкта",
    foremen: ["Ткач О.", "Гук А."],
    suppliers: ["Будпостач", "Граніт-Сервіс", "Центр Матеріалів"],
    perUnit: "за од.",
    best: "найдешевше",
    vsEst: (p: number) => (p > 0 ? `+${p}% до кошторису` : p < 0 ? `${p}% до кошторису` : "як у кошторисі"),
    order: (s: string) => `Замовити в «${s}»`,
    reject: "Відхилити",
    ordered: (s: string) => `✓ замовлено в «${s}»`,
    rejected: "відхилено",
    subs: ["Моноліт Груп", "Стіна Демо", "Електро Монтаж"],
    actCols: ["Субпідрядник", "Роботи", "Сума", "Статус"],
    no: "№",
    status: ["на перевірці", "підписано", "на доопрацюванні"],
    check: "Звірити з фактом",
    claimed: "В акті",
    fact: "За фактом",
    mismatch: (v: string, u: string) => `Обсяг в акті більший за фактичний на ${v} ${u}. Підписувати не варто.`,
    match: "Обсяг в акті збігається з фактом.",
    sign: "Підписати",
    back: "Повернути на доопрацювання",
    demo: "Демо-проєкт. Дані вигадані, зміни зберігаються лише у вашому браузері.",
    subTitle: "Договори й оплати субпідрядників",
    subHint: "Підписаний акт збільшує суму до сплати, оплата її зменшує.",
    subF: ["Договір", "Підписано актів", "Оплачено", "До сплати"],
    advance: (v: string) => `Аванс понад підписані акти: ${v}`,
    pay: "Оплатити",
    payTitle: (x: string) => `Оплата: ${x}`,
    amount: "Сума, $",
    payMax: (v: string) => `Залишок за договором: ${v}`,
    payErr: "Сума має бути більшою за нуль і не перевищувати залишок за договором.",
    confirm: "Провести оплату",
    cancel: "Скасувати",
    history: "Оплати",
    todayLbl: "сьогодні",
    noPays: "Оплат ще не було",
    coTitle: "Зміни від замовника",
    coHint: "Погоджена зміна додається до кошторису етапу і до загальної суми на огляді.",
    coNames: ["Збільшені віконні прорізи, 9 поверх", "Додаткові розетки в квартирах", "Бітумна покрівля замість мембрани ПВХ"],
    coStatus: ["чекає рішення", "погоджено", "відхилено"],
    approve: "Погодити",
    coNew: "Нова зміна",
    coName: "Що змінюється",
    coNamePh: "Наприклад: тепла підлога в санвузлах",
    coStage: "Етап",
    coAmount: "Сума, $ (з мінусом, якщо дешевше)",
    coAdd: "Додати зміну",
    coSum: (a: string, p: string) => `Погоджено: ${a} · чекає рішення: ${p}`,
    reset: "Скинути демо",
    barsTitle: "Етапи: бюджет і витрати",
    legend: ["Кошторис етапу", "Витрачено", "Перевитрата", "Вартість виконаних робіт за кошторисом"],
    stageMeta: (p: number, pl: number) => `готовність ${p}%, за планом ${pl}%`,
    attention: "Потребує уваги",
    attOver: (n: number) => `Етапів понад план: ${n}`,
    attPrice: (x: string, p: number) => `${x}: ціна вища за кошторисну на ${p}%`,
    attReq: (n: number) => `Заявок виконробів без рішення: ${n}`,
    attActs: (n: number) => `Актів на підпис: ${n}`,
    attDue: (v: string) => `До сплати субпідрядникам: ${v}`,
    attCo: (n: number) => `Змін замовника чекають рішення: ${n}`,
    allClear: "Усе під контролем",
    spendTitle: "Витрати по етапах",
    spendSub: (v: string) => `Разом ${v}, як у підсумку «Витрачено»`,
    tgHead: "Основа Буд · звіт за тиждень",
    repTop: (p: number, v: string, b: string) => `Готовність ${p}%, витрачено ${v} з ${b}`,
  },
  en: {
    brand: "Osnova Build",
    object: "Lypky Demo residential, section 2 · 9 floors",
    demoBar: "Demo platform",
    site: "Developer's site",
    tabs: ["Overview", "Estimate", "Procurement", "Work acts", "Subcontractors", "Change orders"],
    stages: ["Foundation", "Concrete frame", "Masonry walls", "Roofing", "Utilities"],
    units: ["m³", "t", "m²", "mo", "bags", "m", "points"],
    lines: ["Concrete B25", "Rebar A500", "Foundation concreting", "Waterproofing", "Concrete B25", "Rebar A500", "Formwork rent", "Concrete works", "AAC blocks D500", "Block adhesive", "Masonry", "PVC membrane", "Insulation", "Roofing works", "Cable 3×2.5", "PPR pipes", "Utility installation"],
    kpi: ["Estimate", "Spent", "Progress", "Variance"],
    kpiSub: (p: number, c: number, co: string) => [co ? `12.03 plus changes ${co}` : "approved 12.03", `${p}% of budget`, "by work acts", c ? `${c} stages over plan` : "within plan"],
    report: "Weekly report to the owner",
    reportSub: "Built on Friday at 18:00 and sent to Telegram",
    rep: (stage: string, v: string, a: string, acts: number) => [`Largest overrun: ${stage}, ${v}`, a ? `Materials ordered for ${a}` : "No new material orders", acts ? `Acts awaiting signature: ${acts}` : "All acts processed"],
    estCols: ["Item", "Unit", "Plan", "Price", "Actual", "Actual price", "Variance"],
    search: "Search items",
    allStages: "All stages",
    factHint: "You can change the actual quantity: stages, overview and the report recalculate.",
    total: "Total",
    requests: "Foremen's requests",
    newReq: "+ Request from site",
    foremen: ["Tkach O.", "Huk A."],
    suppliers: ["Budpostach", "Granite Service", "Materials Centre"],
    perUnit: "per unit",
    best: "cheapest",
    vsEst: (p: number) => (p > 0 ? `+${p}% vs estimate` : p < 0 ? `${p}% vs estimate` : "as estimated"),
    order: (s: string) => `Order from ${s}`,
    reject: "Reject",
    ordered: (s: string) => `✓ ordered from ${s}`,
    rejected: "rejected",
    subs: ["Monolit Group", "Wall Demo", "Electro Montazh"],
    actCols: ["Subcontractor", "Works", "Amount", "Status"],
    no: "No. ",
    status: ["under review", "signed", "sent back"],
    check: "Check against actual",
    claimed: "In the act",
    fact: "Actual",
    mismatch: (v: string, u: string) => `The act claims ${v} ${u} more than was actually done. Don't sign it.`,
    match: "The act matches the actual volume.",
    sign: "Sign",
    back: "Send back for revision",
    demo: "Demo project. Data is made up; changes stay in your browser only.",
    subTitle: "Subcontractor contracts and payments",
    subHint: "A signed act adds to the amount due, a payment reduces it.",
    subF: ["Contract", "Signed acts", "Paid", "Due"],
    advance: (v: string) => `Advance above signed acts: ${v}`,
    pay: "Pay",
    payTitle: (x: string) => `Payment: ${x}`,
    amount: "Amount, $",
    payMax: (v: string) => `Left under the contract: ${v}`,
    payErr: "The amount must be above zero and within what's left under the contract.",
    confirm: "Make payment",
    cancel: "Cancel",
    history: "Payments",
    todayLbl: "today",
    noPays: "No payments yet",
    coTitle: "Client change orders",
    coHint: "An approved change is added to the stage estimate and to the total on the overview.",
    coNames: ["Larger window openings, 9th floor", "Extra sockets in apartments", "Bitumen roofing instead of PVC membrane"],
    coStatus: ["awaiting decision", "approved", "rejected"],
    approve: "Approve",
    coNew: "New change",
    coName: "What changes",
    coNamePh: "For example: underfloor heating in bathrooms",
    coStage: "Stage",
    coAmount: "Amount, $ (negative if cheaper)",
    coAdd: "Add change",
    coSum: (a: string, p: string) => `Approved: ${a} · awaiting decision: ${p}`,
    reset: "Reset demo",
    barsTitle: "Stages: budget and spending",
    legend: ["Stage estimate", "Spent", "Overrun", "Value of completed work at estimate prices"],
    stageMeta: (p: number, pl: number) => `${p}% done, ${pl}% planned`,
    attention: "Needs attention",
    attOver: (n: number) => `Stages over plan: ${n}`,
    attPrice: (x: string, p: number) => `${x}: price ${p}% above the estimate`,
    attReq: (n: number) => `Foremen's requests awaiting a decision: ${n}`,
    attActs: (n: number) => `Acts awaiting signature: ${n}`,
    attDue: (v: string) => `Due to subcontractors: ${v}`,
    attCo: (n: number) => `Change orders awaiting a decision: ${n}`,
    allClear: "Everything is under control",
    spendTitle: "Spending by stage",
    spendSub: (v: string) => `Total ${v}, same as the Spent figure`,
    tgHead: "Osnova Build · weekly report",
    repTop: (p: number, v: string, b: string) => `Progress ${p}%, spent ${v} of ${b}`,
  },
};

const usd = (n: number) => `${n < 0 ? "−" : ""}$${Math.abs(Math.round(n)).toLocaleString("en-US").replace(/,/g, " ")}`;
const qty = (n: number) => n.toLocaleString("en-US", { maximumFractionDigits: 1 }).replace(/,/g, " ");
// Оплата субпідряднику: d - дата, порожня для оплат, внесених у демо
type Pay = { sub: number; amount: number; d: string };
// Зміна замовника: n - індекс готової назви з T або title - власна назва; status 0 чекає, 1 погоджено, 2 відхилено
type Change = { n?: number; title?: string; st: number; amount: number; status: 0 | 1 | 2 };
type Saved = { fact: Record<number, number>; req: Record<number, number>; shown: number; acts: Record<number, 1 | 2>; pays: Pay[]; co: Change[] }; // req: індекс постачальника або -1 (відхилено)
const EMPTY: Saved = {
  fact: {}, req: {}, shown: START, acts: {},
  pays: [{ sub: 0, amount: 20000, d: "02.04" }, { sub: 0, amount: 15000, d: "06.05" }, { sub: 1, amount: 10000, d: "21.04" }],
  co: [{ n: 0, st: 2, amount: 6400, status: 0 }, { n: 1, st: 4, amount: 3800, status: 0 }, { n: 2, st: 3, amount: -2100, status: 1 }],
};
const CO_FORM = { title: "", st: 2, amount: "" };

export function Osnova({ locale }: { locale: string }) {
  const lang = locale === "en" ? "en" : "uk";
  const t = T[lang];
  const key = `osnova:${lang}:v2`;
  const [s, setS] = useState<Saved>(EMPTY);
  const [tab, setTab] = useState(0);
  const [stage, setStage] = useState(-1);
  const [q, setQ] = useState("");
  const [checking, setChecking] = useState<number | null>(null);
  const [paying, setPaying] = useState<number | null>(null);
  const [payAmt, setPayAmt] = useState("");
  const [coForm, setCoForm] = useState(CO_FORM);

  useEffect(() => {
    const raw = localStorage.getItem(key);
    if (!raw) return;
    try {
      const saved = JSON.parse(raw);
      if (typeof saved?.shown !== "number" || !saved.fact || !saved.req || !saved.acts || !Array.isArray(saved.pays) || !Array.isArray(saved.co)) throw 0;
      // eslint-disable-next-line react-hooks/set-state-in-effect -- одноразове читання localStorage після монтування
      setS(saved);
    } catch {
      localStorage.removeItem(key);
    }
  }, [key]);
  const save = (next: Saved) => {
    setS(next);
    localStorage.setItem(key, JSON.stringify(next));
  };

  // Усе рахується з позицій кошторису: змінив факт - змінились етапи, огляд і звіт
  const lines = LINES.map(([st, unit, qp, pp, qf, pf], i) => {
    const qf2 = s.fact[i] ?? qf;
    const plan = qp * pp;
    const done = qf2 * pf;
    return { i, st, unit, qp, pp, qf: qf2, pf, plan, done, diff: done - qf2 * pp };
  });
  // Погоджені зміни замовника збільшують (або зменшують) кошторис етапу; відхилення рахується від позицій кошторису
  const coSum = (st: number) => s.co.reduce((a, c) => a + (c.status === 1 && c.st === st ? c.amount : 0), 0);
  const rows = PROG.map((prog, i) => {
    const mine = lines.filter((l) => l.st === i);
    const base = mine.reduce((a, l) => a + l.plan, 0);
    const spent = mine.reduce((a, l) => a + l.done, 0);
    return { i, prog, plan: PLAN[i], budget: base + coSum(i), spent, diff: spent - (base * prog) / 100 };
  });
  const coApproved = s.co.reduce((a, c) => a + (c.status === 1 ? c.amount : 0), 0);
  const coPending = s.co.filter((c) => c.status === 0);
  const budget = rows.reduce((a, r) => a + r.budget, 0);
  const spent = rows.reduce((a, r) => a + r.spent, 0);
  const diff = rows.reduce((a, r) => a + r.diff, 0);
  const overCount = rows.filter((r) => r.diff > 100).length;
  const progress = Math.round(rows.reduce((a, r) => a + r.budget * r.prog, 0) / budget);
  const worst = [...rows].sort((a, b) => b.diff - a.diff)[0];
  const priciest = [...lines].filter((l) => l.pf).sort((a, b) => b.pf / b.pp - a.pf / a.pp)[0];
  const visible = REQ.slice(0, s.shown).map(([line, n, foreman, quotes], i) => ({ i, line, n, foreman, quotes, best: quotes.indexOf(Math.min(...quotes)) }));
  const pendingReq = visible.filter((r) => s.req[r.i] === undefined).length;
  const orderedSum = visible.reduce((a, r) => a + (s.req[r.i] >= 0 ? r.n * r.quotes[s.req[r.i]] : 0), 0);
  const acts = ACTS.map(([sub, line, claimed], i) => ({ i, sub, line, claimed, l: lines[line], status: (s.acts[i] ?? 0) as 0 | 1 | 2 }));
  const pendingActs = acts.filter((a) => a.status === 0).length;
  // Субпідрядники: підписані акти мінус оплати
  const subs = CONTRACTS.map((contract, i) => {
    const signed = acts.reduce((a, x) => a + (x.sub === i && x.status === 1 ? x.claimed * x.l.pf : 0), 0);
    const mine = s.pays.filter((p) => p.sub === i);
    const paid = mine.reduce((a, p) => a + p.amount, 0);
    return { i, contract, signed, paid, due: signed - paid, pays: mine };
  });
  const payer = paying === null ? null : subs[paying];
  const payN = Number(payAmt);
  const payOk = !!payer && payN > 0 && payN <= payer.contract - payer.paid;
  const closePay = () => { setPaying(null); setPayAmt(""); };
  const coAmt = Number(coForm.amount);
  const shownLines = lines.filter((l) => (stage < 0 || l.st === stage) && t.lines[l.i].toLowerCase().includes(q.trim().toLowerCase()));

  const muted = "text-[#5d6472]";
  const card = "rounded-2xl border border-[#e5e7eb] bg-white p-5";
  const kpiVals = [usd(budget), usd(spent), `${progress}%`, `${diff > 0 ? "+" : ""}${usd(diff)}`];
  const kpiSubs = t.kpiSub(Math.round((spent / budget) * 100), overCount, coApproved ? `${coApproved > 0 ? "+" : ""}${usd(coApproved)}` : "");
  const diffCls = (v: number) => (v > 100 ? "text-[#dc2626]" : v < -100 ? "text-[#047857]" : "");
  const sign = (v: number) => `${v > 100 ? "+" : ""}${usd(Math.abs(v) < 100 ? 0 : v)}`;
  const badges = [0, 0, pendingReq, pendingActs, subs.filter((x) => x.due > 0).length, coPending.length];
  const btn = "h-11 rounded-[10px] bg-[#1d4ed8] px-4 text-sm font-semibold text-white hover:bg-[#1e40af] disabled:bg-[#cbd5e1]";
  const btn2 = "h-11 rounded-[10px] border border-[#d1d5db] px-4 text-sm font-semibold hover:border-[#9ca3af]";
  // Огляд: усе з тих самих rows, що й підсумки
  const scale = Math.max(...rows.map((r) => Math.max(r.budget, r.spent)), 1);
  const pct = (x: number) => `${(Math.max(0, x) / scale) * 100}%`;
  const dueSum = subs.reduce((a, x) => a + Math.max(0, x.due), 0);
  const priceUp = priciest.pf > priciest.pp * 1.05 ? Math.round((priciest.pf / priciest.pp - 1) * 100) : 0;
  const attention = [
    overCount ? { k: "over", go: () => { setStage(-1); setTab(1); }, txt: t.attOver(overCount) } : null,
    priceUp ? { k: "price", go: () => { setStage(priciest.st); setTab(1); }, txt: t.attPrice(`${t.lines[priciest.i]} · ${t.stages[priciest.st]}`, priceUp) } : null,
    pendingReq ? { k: "req", go: () => setTab(2), txt: t.attReq(pendingReq) } : null,
    pendingActs ? { k: "acts", go: () => setTab(3), txt: t.attActs(pendingActs) } : null,
    dueSum ? { k: "due", go: () => setTab(4), txt: t.attDue(usd(dueSum)) } : null,
    coPending.length ? { k: "co", go: () => setTab(5), txt: t.attCo(coPending.length) } : null,
  ].filter((x) => x !== null);
  const nb = (x: string) => x.replace(/ /g, "\u00a0"); // суми в звіті не рвуться між рядками
  const SHADES = ["#1e3a8a", "#1d4ed8", "#3b82f6", "#93c5fd", "#bfdbfe"];
  const inp = "h-11 w-full rounded-[10px] border border-[#d1d5db] px-3 text-sm focus:border-[#1d4ed8] focus:outline-none";

  const kpiRow = (
      <div className="grid grid-cols-2 overflow-hidden rounded-2xl border border-[#e5e7eb] bg-white lg:grid-cols-4">
        {t.kpi.map((k, i) => (
          <div key={k} className={`border-[#e5e7eb] p-4 sm:p-5 ${i % 2 ? "border-l" : ""} ${i > 1 ? "border-t lg:border-t-0" : ""} ${i === 2 ? "lg:border-l" : ""}`}>
            <p className={`text-xs ${muted}`}>{k}</p>
            <p className={`mt-1 text-xl font-semibold tracking-tight whitespace-nowrap tabular-nums sm:text-[26px] ${i === 3 && diff > 0 ? "text-[#dc2626]" : ""}`}>{kpiVals[i]}</p>
            <p className={`text-xs ${muted}`}>{kpiSubs[i]}</p>
          </div>
        ))}
      </div>
  );

  return (
    <div className="min-h-svh bg-[#f5f6f8] text-[#111827]">
      <div className="flex items-center gap-3 bg-[#111827] px-4 py-2 text-sm text-[#cbd5e1] sm:px-7">
        <span>{t.demoBar}</span>
        <Link href="/cases" className="ml-auto inline-flex min-h-10 items-center underline-offset-4 hover:underline">← {t.site}</Link>
      </div>
      <header className="border-b border-[#e5e7eb] bg-white px-4 pt-4 sm:px-7">
        <div className="flex items-center gap-3">
          <span className="grid size-9 place-items-center rounded-[10px] bg-[#1d4ed8] font-bold text-white">{t.brand[0]}</span>
          <span><h1 className="font-semibold">{t.brand}</h1><span className={`block text-xs ${muted}`}>{t.object}</span></span>
        </div>
        <nav aria-label={t.brand} className="-mb-px mt-3 flex flex-wrap">
          {t.tabs.map((x, i) => (
            <button key={x} type="button" aria-current={tab === i ? "page" : undefined} onClick={() => setTab(i)} className={`flex h-12 shrink-0 items-center gap-2 border-b-2 px-3 text-sm font-medium sm:px-4 ${tab === i ? "border-[#1d4ed8] text-[#111827]" : `border-transparent ${muted} hover:text-[#111827]`}`}>
              {x}{badges[i] > 0 && <span className="rounded-full bg-[#1d4ed8] px-1.5 text-[11px] leading-5 text-white">{badges[i]}</span>}
            </button>
          ))}
        </nav>
      </header>

      <main className="p-4 sm:p-7">
        {tab === 0 && (
          <div className="grid gap-5">
            {kpiRow}
            <section className={card} aria-label={t.barsTitle}>
              <h2 className="font-semibold">{t.barsTitle}</h2>
              <ul className={`mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs ${muted}`}>
                {t.legend.map((x, i) => (
                  <li key={x} className="flex items-center gap-1.5">
                    <span aria-hidden="true" className={i === 3 ? "h-3 w-0.5 bg-[#111827]" : `size-2.5 rounded-sm ${["bg-[#dbe3f0]", "bg-[#1d4ed8]", "bg-[#dc2626]"][i]}`} />{x}
                  </li>
                ))}
              </ul>
              <ul className="mt-4 grid grid-cols-1 gap-x-10 gap-y-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
                {rows.map((r) => {
                  const earned = r.spent - r.diff;
                  return (
                    <li key={r.i} className="grid min-w-0 gap-2">
                      <div className="flex flex-wrap items-end justify-between gap-x-3 gap-y-1">
                        <span className="min-w-0">
                          <button type="button" onClick={() => { setStage(r.i); setTab(1); }} className="min-h-6 text-left text-sm font-semibold underline-offset-4 hover:underline">{t.stages[r.i]}</button>
                          <span className={`block text-xs ${muted}`}>{t.stageMeta(r.prog, r.plan)}</span>
                        </span>
                        <span className="w-full text-[13px] tabular-nums sm:w-auto sm:text-right">
                          <span className="whitespace-nowrap">{usd(r.spent)} <span className={muted}>/ {usd(r.budget)}</span></span>
                          <b className={`ml-2 whitespace-nowrap ${diffCls(r.diff)}`}>{sign(r.diff)}</b>
                        </span>
                      </div>
                      <span className="relative block h-3" role="img" aria-label={`${t.legend[0]} ${usd(r.budget)}, ${t.legend[1]} ${usd(r.spent)}, ${t.legend[3]} ${usd(earned)}`}>
                        <span className="absolute inset-y-0 left-0 rounded-full bg-[#dbe3f0]" style={{ width: pct(r.budget) }} />
                        <span className="absolute inset-y-0 left-0 rounded-full bg-[#1d4ed8]" style={{ width: pct(Math.min(r.spent, earned)) }} />
                        {r.diff > 100 && <span className="absolute inset-y-0 rounded-r-full bg-[#dc2626]" style={{ left: pct(earned), width: pct(r.diff) }} />}
                        {earned > 0 && <span className="absolute -inset-y-1 w-0.5 bg-[#111827]" style={{ left: pct(earned) }} />}
                      </span>
                    </li>
                  );
                })}
              </ul>
            </section>
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
              <section className={card} aria-label={t.attention}>
                <h2 className="font-semibold">{t.attention}</h2>
                {attention.length ? (
                  <ul className="mt-3 grid gap-2">
                    {attention.map((a) => (
                      <li key={a.k}>
                        <button type="button" onClick={a.go} className="flex min-h-11 w-full items-center gap-3 rounded-xl bg-[#f5f6f8] px-3.5 py-2.5 text-left text-[13px] font-medium hover:bg-[#eef0f3]">
                          <span aria-hidden="true" className={`size-2 shrink-0 rounded-full ${a.k === "over" || a.k === "price" ? "bg-[#dc2626]" : "bg-[#1d4ed8]"}`} />
                          <span className="min-w-0 flex-1">{a.txt}</span>
                          <span aria-hidden="true" className={muted}>→</span>
                        </button>
                      </li>
                    ))}
                  </ul>
                ) : <p className="mt-3 text-sm text-[#047857]">{t.allClear}</p>}
              </section>
              <section className={card} aria-label={t.spendTitle}>
                <h2 className="font-semibold">{t.spendTitle}</h2>
                <p className={`mt-1 text-xs ${muted}`}>{t.spendSub(usd(spent))}</p>
                <span className="mt-4 flex h-4 overflow-hidden rounded-full bg-[#eef0f3]" role="img" aria-label={rows.map((r) => `${t.stages[r.i]} ${usd(r.spent)}`).join(", ")}>
                  {rows.map((r) => <span key={r.i} className="h-full border-r border-white last:border-0" style={{ width: `${(r.spent / spent) * 100}%`, background: SHADES[r.i] }} />)}
                </span>
                <ul className="mt-4 grid gap-2 text-[13px]">
                  {rows.map((r) => (
                    <li key={r.i} className="flex min-w-0 items-center gap-2">
                      <span aria-hidden="true" className="size-2.5 shrink-0 rounded-sm" style={{ background: SHADES[r.i] }} />
                      <span className="min-w-0 flex-1 truncate">{t.stages[r.i]}</span>
                      <b className="whitespace-nowrap tabular-nums">{usd(r.spent)}</b>
                      <span className={`w-10 text-right text-xs tabular-nums ${muted}`}>{Math.round((r.spent / spent) * 100)}%</span>
                    </li>
                  ))}
                </ul>
              </section>
              <section className={card} aria-label={t.report}>
                <h2 className="font-semibold">{t.report}</h2>
                <p className={`mt-1 text-xs ${muted}`}>{t.reportSub}</p>
                <div className="mt-3 rounded-2xl rounded-bl-md bg-[#eef2fb] px-4 py-3 text-[13px] leading-relaxed">
                  <p className="font-semibold">{t.tgHead}</p>
                  <p>{t.repTop(progress, nb(usd(spent)), nb(usd(budget)))}</p>
                  {t.rep(t.stages[worst.i], `+${usd(worst.diff)}`, orderedSum ? usd(orderedSum) : "", pendingActs).map((x) => <p key={x}>{x}</p>)}
                  <p className={`mt-1 text-right text-[11px] ${muted}`}>18:00</p>
                </div>
              </section>
            </div>
          </div>
        )}

        {tab === 1 && (
          <section className={card} aria-label={t.tabs[1]}>
            <div className="flex flex-wrap items-center gap-2">
              <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t.search} aria-label={t.search} className="h-11 w-full rounded-[10px] border border-[#d1d5db] px-3 text-sm sm:w-64" />
              <div className="flex flex-wrap gap-1.5">
                {[-1, 0, 1, 2, 3, 4].map((i) => (
                  <button key={i} type="button" aria-pressed={stage === i} onClick={() => setStage(i)} className="h-10 rounded-full border border-[#e5e7eb] px-3 text-xs font-medium aria-pressed:border-[#1d4ed8] aria-pressed:bg-[#eff6ff] aria-pressed:text-[#1d4ed8]">{i < 0 ? t.allStages : t.stages[i]}</button>
                ))}
              </div>
            </div>
            <p className={`mt-3 text-xs ${muted}`}>{t.factHint}</p>
            <div className="mt-2 overflow-x-auto">
              <table className="w-full text-[13px] sm:min-w-[640px]">
                <thead>
                  <tr className={`text-xs ${muted}`}>{t.estCols.map((c, i) => <th key={c} scope="col" className={`border-b border-[#eef0f3] py-2 font-medium ${i < 2 ? "text-left" : "text-right"} ${[1, 2, 3, 5].includes(i) ? "hidden sm:table-cell" : ""}`}>{c}</th>)}</tr>
                </thead>
                <tbody>
                  {shownLines.map((l) => (
                    <tr key={l.i} className="border-b border-[#eef0f3] text-right">
                      <td className="py-2 text-left"><b className="block font-semibold">{t.lines[l.i]}</b><span className={`text-xs ${muted}`}>{t.stages[l.st]}</span></td>
                      <td className={`hidden text-left sm:table-cell ${muted}`}>{t.units[l.unit]}</td>
                      <td className="hidden tabular-nums sm:table-cell">{qty(l.qp)}</td>
                      <td className="hidden tabular-nums sm:table-cell">${l.pp}</td>
                      <td>
                        <input type="number" min={0} max={l.qp * 1.5} value={l.qf} onChange={(e) => save({ ...s, fact: { ...s.fact, [l.i]: Math.max(0, Number(e.target.value) || 0) } })} aria-label={`${t.estCols[4]}: ${t.lines[l.i]}, ${t.stages[l.st]}`} className="h-10 w-24 rounded-lg border border-[#d1d5db] px-2 text-right tabular-nums focus:border-[#1d4ed8] focus:outline-none" />
                      </td>
                      <td className={`hidden tabular-nums sm:table-cell ${l.pf > l.pp ? "text-[#dc2626]" : ""}`}>{l.pf ? `$${l.pf}` : "-"}</td>
                      <td className={`font-semibold tabular-nums ${diffCls(l.diff)}`}>{sign(l.diff)}</td>
                    </tr>
                  ))}
                  <tr className="text-right font-semibold">
                    <td className="hidden py-3 text-left sm:table-cell" colSpan={6}>{t.total}</td>
                    <td className="py-3 text-left sm:hidden" colSpan={2}>{t.total}</td>
                    <td className={`tabular-nums ${diffCls(shownLines.reduce((a, l) => a + l.diff, 0))}`}>{sign(shownLines.reduce((a, l) => a + l.diff, 0))}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>
        )}

        {tab === 2 && (
          <section className="mx-auto grid max-w-4xl gap-4" aria-label={t.requests}>
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-lg font-semibold">{t.requests}</h2>
              <button type="button" disabled={s.shown >= REQ.length} onClick={() => save({ ...s, shown: s.shown + 1 })} className="h-11 rounded-[10px] bg-[#1d4ed8] px-4 text-sm font-semibold text-white hover:bg-[#1e40af] disabled:bg-[#cbd5e1]">{t.newReq}</button>
            </div>
            {[...visible].reverse().map((r) => {
              const l = lines[r.line];
              const done = s.req[r.i];
              return (
                <article key={r.i} className={card}>
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div><h3 className="font-semibold">{t.lines[r.line]}, {qty(r.n)} {t.units[l.unit]}</h3><p className={`text-xs ${muted}`}>{t.foremen[r.foreman]} · {t.stages[l.st]} · ${l.pp} {t.perUnit}</p></div>
                    {done !== undefined && <p className={`text-sm font-semibold ${done >= 0 ? "text-[#047857]" : muted}`}>{done >= 0 ? t.ordered(t.suppliers[done]) : t.rejected}</p>}
                  </div>
                  {done === undefined && (
                    <>
                      <div className="mt-3 grid gap-2 sm:grid-cols-3">
                        {r.quotes.map((p, k) => (
                          <div key={k} className={`rounded-xl border p-3 ${k === r.best ? "border-[#1d4ed8] bg-[#eff6ff]" : "border-[#e5e7eb]"}`}>
                            <p className="text-sm font-semibold">{t.suppliers[k]}</p>
                            <p className="mt-1 text-lg font-semibold tabular-nums">{usd(p * r.n)}</p>
                            <p className={`text-xs ${p > l.pp ? "text-[#dc2626]" : muted}`}>${p} {t.perUnit} · {t.vsEst(Math.round((p / l.pp - 1) * 100))}</p>
                            {k === r.best && <p className="mt-1 text-xs font-semibold text-[#1d4ed8]">{t.best}</p>}
                          </div>
                        ))}
                      </div>
                      <div className="mt-3 flex flex-wrap gap-2">
                        <button type="button" onClick={() => save({ ...s, req: { ...s.req, [r.i]: r.best } })} className="h-11 rounded-[10px] bg-[#1d4ed8] px-4 text-sm font-semibold text-white hover:bg-[#1e40af]">{t.order(t.suppliers[r.best])}</button>
                        <button type="button" onClick={() => save({ ...s, req: { ...s.req, [r.i]: -1 } })} className="h-11 rounded-[10px] border border-[#d1d5db] px-4 text-sm font-semibold hover:border-[#9ca3af]">{t.reject}</button>
                      </div>
                    </>
                  )}
                </article>
              );
            })}
          </section>
        )}

        {tab === 3 && (
          <section className={`${card} mx-auto max-w-4xl`} aria-label={t.tabs[3]}>
            <table className="w-full text-[13px]">
              <thead>
                <tr className={`text-xs ${muted}`}>{t.actCols.map((c, i) => <th key={c} scope="col" className={`border-b border-[#eef0f3] py-2 font-medium ${i === 2 ? "text-right" : "text-left"} ${i === 1 ? "hidden sm:table-cell" : ""} ${i === 3 ? "pl-3" : ""}`}>{c}</th>)}</tr>
              </thead>
              <tbody>
                {acts.map((a) => (
                  <Fragment key={a.i}>
                    <tr className="border-b border-[#eef0f3]">
                      <td className="py-3"><b className="block">{t.subs[a.sub]}</b><span className={`text-xs ${muted}`}>{t.no}{214 + a.i} · <span className="sm:hidden">{t.lines[a.line]}</span></span></td>
                      <td className="hidden sm:table-cell">{t.lines[a.line]}<span className={`block text-xs ${muted}`}>{qty(a.claimed)} {t.units[a.l.unit]}</span></td>
                      <td className="text-right font-semibold whitespace-nowrap tabular-nums">{usd(a.claimed * a.l.pf)}</td>
                      <td className="pl-3">
                        {a.status === 0 ? (
                          <button type="button" aria-expanded={checking === a.i} onClick={() => setChecking(checking === a.i ? null : a.i)} className="h-10 rounded-[10px] border border-[#1d4ed8] px-3 text-xs font-semibold text-[#1d4ed8] hover:bg-[#eff6ff]">{t.check}</button>
                        ) : (
                          <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${a.status === 1 ? "bg-[#ecfdf5] text-[#047857]" : "bg-[#fef2f2] text-[#b91c1c]"}`}>{t.status[a.status]}</span>
                        )}
                      </td>
                    </tr>
                    {checking === a.i && a.status === 0 && (
                      <tr className="border-b border-[#eef0f3] bg-[#f8f9fb]">
                        <td colSpan={4} className="p-4">
                          <dl className="flex gap-8 text-sm">
                            <div><dt className={`text-xs ${muted}`}>{t.claimed}</dt><dd className="font-semibold tabular-nums">{qty(a.claimed)} {t.units[a.l.unit]}</dd></div>
                            <div><dt className={`text-xs ${muted}`}>{t.fact}</dt><dd className="font-semibold tabular-nums">{qty(a.l.qf)} {t.units[a.l.unit]}</dd></div>
                          </dl>
                          <p className={`mt-2 text-sm ${a.claimed > a.l.qf ? "text-[#b91c1c]" : "text-[#047857]"}`}>{a.claimed > a.l.qf ? t.mismatch(qty(a.claimed - a.l.qf), t.units[a.l.unit]) : t.match}</p>
                          <div className="mt-3 flex flex-wrap gap-2">
                            <button type="button" onClick={() => { save({ ...s, acts: { ...s.acts, [a.i]: 1 } }); setChecking(null); }} className="h-10 rounded-[10px] bg-[#1d4ed8] px-3.5 text-xs font-semibold text-white hover:bg-[#1e40af]">{t.sign}</button>
                            <button type="button" onClick={() => { save({ ...s, acts: { ...s.acts, [a.i]: 2 } }); setChecking(null); }} className="h-10 rounded-[10px] border border-[#d1d5db] px-3.5 text-xs font-semibold hover:border-[#9ca3af]">{t.back}</button>
                          </div>
                        </td>
                      </tr>
                    )}
                  </Fragment>
                ))}
              </tbody>
            </table>
          </section>
        )}

        {tab === 4 && (
          <section className="mx-auto grid max-w-4xl gap-4" aria-label={t.subTitle}>
            <div><h2 className="text-lg font-semibold">{t.subTitle}</h2><p className={`text-xs ${muted}`}>{t.subHint}</p></div>
            {subs.map((x) => (
              <article key={x.i} className={card}>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div><h3 className="font-semibold">{t.subs[x.i]}</h3><p className={`text-xs ${muted}`}>{acts.filter((a) => a.sub === x.i).map((a) => t.lines[a.line]).join(", ")}</p></div>
                  <button type="button" disabled={x.paid >= x.contract} onClick={() => { setPaying(x.i); setPayAmt(String(Math.max(0, Math.round(Math.min(x.due, x.contract - x.paid))) || "")); }} className={btn}>{t.pay}</button>
                </div>
                <dl className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {[x.contract, x.signed, x.paid, Math.max(0, x.due)].map((v, k) => (
                    <div key={k}><dt className={`text-xs ${muted}`}>{t.subF[k]}</dt><dd className={`font-semibold tabular-nums ${k === 3 && v > 0 ? "text-[#dc2626]" : ""}`}>{usd(v)}</dd></div>
                  ))}
                </dl>
                <span className="relative mt-3 block h-2 rounded-full bg-[#eef0f3]" role="img" aria-label={`${t.subF[1]} ${Math.round((x.signed / x.contract) * 100)}%, ${t.subF[2]} ${Math.round((x.paid / x.contract) * 100)}%`}>
                  <span className="absolute inset-y-0 left-0 rounded-full bg-[#bfdbfe]" style={{ width: `${Math.min(100, (x.signed / x.contract) * 100)}%` }} />
                  <span className="absolute inset-y-0 left-0 rounded-full bg-[#1d4ed8]" style={{ width: `${Math.min(100, (x.paid / x.contract) * 100)}%` }} />
                </span>
                {x.due < 0 && <p className="mt-2 text-xs text-[#b45309]">{t.advance(usd(-x.due))}</p>}
                <details className="mt-3 text-[13px]">
                  <summary className="flex min-h-10 cursor-pointer items-center font-medium">{t.history} · {x.pays.length}</summary>
                  {x.pays.length === 0 ? <p className={muted}>{t.noPays}</p> : (
                    <ul className="grid gap-1">{x.pays.map((p, k) => <li key={k} className="flex justify-between border-b border-[#eef0f3] py-1.5 last:border-0"><span className={muted}>{p.d || t.todayLbl}</span><b className="tabular-nums">{usd(p.amount)}</b></li>)}</ul>
                  )}
                </details>
              </article>
            ))}
          </section>
        )}

        {tab === 5 && (
          <div className="mx-auto grid max-w-5xl gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
            <section className="grid content-start gap-3" aria-label={t.coTitle}>
              <div><h2 className="text-lg font-semibold">{t.coTitle}</h2><p className={`text-xs ${muted}`}>{t.coHint}</p></div>
              <p className="text-sm font-medium">{t.coSum(`${coApproved > 0 ? "+" : ""}${usd(coApproved)}`, usd(coPending.reduce((a, c) => a + c.amount, 0)))}</p>
              {s.co.map((c, i) => ({ c, i })).reverse().sort((a, b) => Number(a.c.status > 0) - Number(b.c.status > 0)).map(({ c, i }) => (
                <article key={i} className={`${card} flex flex-wrap items-center gap-3`}>
                  <div className="mr-auto min-w-0">
                    <h3 className="font-semibold">{c.title ?? t.coNames[c.n ?? 0]}</h3>
                    <p className={`text-xs ${muted}`}>{t.stages[c.st]} · <b className={c.amount > 0 ? "text-[#dc2626]" : "text-[#047857]"}>{c.amount > 0 ? "+" : ""}{usd(c.amount)}</b></p>
                  </div>
                  {c.status === 0 ? (
                    <span className="flex flex-wrap gap-2">
                      <button type="button" onClick={() => save({ ...s, co: s.co.map((x, k) => (k === i ? { ...x, status: 1 } : x)) })} className={btn}>{t.approve}</button>
                      <button type="button" onClick={() => save({ ...s, co: s.co.map((x, k) => (k === i ? { ...x, status: 2 } : x)) })} className={btn2}>{t.reject}</button>
                    </span>
                  ) : (
                    <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${c.status === 1 ? "bg-[#ecfdf5] text-[#047857]" : "bg-[#f3f4f6] text-[#5d6472]"}`}>{t.coStatus[c.status]}</span>
                  )}
                </article>
              ))}
            </section>
            <form className={`${card} grid content-start gap-3`} onSubmit={(e) => {
              e.preventDefault();
              if (!coForm.title.trim() || !coAmt) return;
              save({ ...s, co: [...s.co, { title: coForm.title.trim(), st: coForm.st, amount: Math.round(coAmt), status: 0 }] });
              setCoForm(CO_FORM);
            }}>
              <h2 className="font-semibold">{t.coNew}</h2>
              <label className="grid gap-1 text-xs"><span className={muted}>{t.coName}</span><input value={coForm.title} onChange={(e) => setCoForm({ ...coForm, title: e.target.value })} placeholder={t.coNamePh} maxLength={80} className={inp} /></label>
              <label className="grid gap-1 text-xs"><span className={muted}>{t.coStage}</span>
                <select value={coForm.st} onChange={(e) => setCoForm({ ...coForm, st: Number(e.target.value) })} className={`${inp} bg-white`}>{t.stages.map((x, i) => <option key={x} value={i}>{x}</option>)}</select>
              </label>
              <label className="grid gap-1 text-xs"><span className={muted}>{t.coAmount}</span><input type="number" step={100} value={coForm.amount} onChange={(e) => setCoForm({ ...coForm, amount: e.target.value })} className={`${inp} tabular-nums`} /></label>
              <button type="submit" disabled={!coForm.title.trim() || !coAmt} className={btn}>{t.coAdd}</button>
            </form>
          </div>
        )}
      </main>

      <footer className={`flex flex-wrap items-center gap-4 border-t border-[#e5e7eb] px-4 py-5 text-sm sm:px-7 ${muted}`}>
        <p className="mr-auto max-w-md">{t.demo}</p>
        <button type="button" onClick={() => { localStorage.removeItem(key); setS(EMPTY); setStage(-1); setQ(""); setChecking(null); closePay(); setCoForm(CO_FORM); }} className="h-11 rounded-full border border-[#d1d5db] px-4 hover:border-[#5d6472]">{t.reset}</button>
      </footer>
      {payer && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/40 p-4" onClick={closePay}>
          <form role="dialog" aria-modal="true" tabIndex={-1} aria-labelledby="pay-title" onClick={(e) => e.stopPropagation()} onKeyDown={(e) => e.key === "Escape" && closePay()} onSubmit={(e) => {
            e.preventDefault();
            if (!payOk) return;
            save({ ...s, pays: [...s.pays, { sub: payer.i, amount: Math.round(payN), d: "" }] });
            closePay();
          }} className="grid w-full max-w-sm gap-3 rounded-2xl bg-white p-5 shadow-xl">
            <h2 id="pay-title" className="font-semibold">{t.payTitle(t.subs[payer.i])}</h2>
            <p className={`text-xs ${muted}`}>{t.subF[3]}: {usd(Math.max(0, payer.due))} · {t.payMax(usd(payer.contract - payer.paid))}</p>
            <label className="grid gap-1 text-xs"><span className={muted}>{t.amount}</span><input type="number" min={1} autoFocus value={payAmt} onChange={(e) => setPayAmt(e.target.value)} aria-invalid={payAmt !== "" && !payOk} className={`${inp} tabular-nums`} /></label>
            {payAmt !== "" && !payOk && <p className="text-xs text-[#b91c1c]">{t.payErr}</p>}
            <div className="flex flex-wrap gap-2">
              <button type="submit" disabled={!payOk} className={btn}>{t.confirm}</button>
              <button type="button" onClick={closePay} className={btn2}>{t.cancel}</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
