// Builds the project 117 site into ./site (the folder Vercel serves).
// Pages: src/pages/*.html (first line: <!--{json meta}-->), one page per unit from the data,
// standalone pages from src/standalone copied as they are. No dependencies.
import { readFileSync, writeFileSync, readdirSync, mkdirSync, copyFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const SRC = join(HERE, "src");
const OUT = join(HERE, "site");
const data = JSON.parse(readFileSync(join(SRC, "data.json"), "utf8"));
const B = data.base;

const fmt = (n) => n.toLocaleString("en-US");
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");
const wa = (text) => `https://wa.me/${data.whatsapp}?text=${encodeURIComponent(text)}`;
const unitMsg = (u) => `السلام عليكم، أرغب في حجز معاينة لـ ${u.fullName} في مشروع 117 بحي الروضة.`;
const generalMsg = "السلام عليكم، أرغب في معرفة تفاصيل مشروع 117 بحي الروضة.";
const unitUrl = (u) => `${B}/units/${u.slug}`;
const minPrice = Math.min(...data.units.map((u) => u.price));

/* ------------------------------------------------------------------ icons */
const icon = {
  arrow: `<svg class="arrow size-4 shrink-0 transition-transform duration-500 ease-(--ease-calm)" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M19 12H5m6-6-6 6 6 6"/></svg>`,
  wa: `<svg class="size-[18px] shrink-0" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.3-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.7.7 2.4.8 3.2.6.5-.1 1.5-.6 1.8-1.2.2-.6.2-1.1.1-1.2l-.5-.3Z"/></svg>`,
  phone: `<svg class="size-[18px] shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2"/></svg>`,
  pin: `<svg class="size-[18px] shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21Z"/><circle cx="12" cy="9.5" r="2.5"/></svg>`,
  mail: `<svg class="size-[18px] shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/></svg>`,
  clock: `<svg class="size-[18px] shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>`,
  check: `<svg class="size-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" aria-hidden="true"><path d="m5 12 5 5 9-10"/></svg>`,
  area: `<svg class="size-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" aria-hidden="true"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg>`,
  bed: `<svg class="size-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" aria-hidden="true"><path d="M3 18V7M3 14h18v4M21 14v-2a3 3 0 0 0-3-3h-7v5"/><circle cx="7" cy="11" r="1.6"/></svg>`,
  bath: `<svg class="size-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" aria-hidden="true"><path d="M4 12h16v3a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4v-3ZM6 12V6a2 2 0 0 1 4 0M7 19l-1 2M17 19l1 2"/></svg>`,
  door: `<svg class="size-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" aria-hidden="true"><path d="M6 21V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v17M4 21h16"/><circle cx="14.5" cy="12" r=".8" fill="currentColor"/></svg>`,
};

/* ------------------------------------------------------------- floor plan */
// Schematic only, not the engineering plan. `active`: unit id to highlight.
const SHAPES = {
  B: { d: "M30 30H310V200H30Z", lx: 170, ly: 108, label: "خلفية · 82 م²" },
  A: { d: "M30 240H180V400H30Z", lx: 105, ly: 312, label: "أمامية · 82 م²" },
  C: { d: "M190 240H340V400H190Z", lx: 265, ly: 312, label: "مطلة · 82 م²" },
  D: { d: "M440 30H570V400H350V240H440Z", lx: 485, ly: 290, label: "شارعين · 106 م²" },
};
let planCount = 0;
function plan({ level = "floor", active = null, interactive = false, labels = true } = {}) {
  const hid = `hatch${++planCount}`;
  const unit = (id, d, lx, ly, letter, label) => {
    const on = id === active;
    const attrs = interactive
      ? ` class="plan-unit" data-unit="${id}" role="button" tabindex="0" aria-pressed="${on}" aria-label="${esc(data.units.find((u) => u.id === id).fullName)}"`
      : ` class="plan-unit${on ? " is-active" : ""}"`;
    return `<g${attrs}><path class="plan-shape" pathLength="1" d="${d}"/><text x="${lx}" y="${ly}" class="plan-letter">${letter}</text>${labels ? `<text x="${lx}" y="${ly + 30}" class="plan-label">${label}</text>` : ""}</g>`;
  };
  const defs = `<defs><pattern id="${hid}" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="8" class="plan-hatch"/></pattern></defs>`;
  if (level === "roof") {
    return `<svg viewBox="0 0 600 440" class="plan h-auto w-full" ${interactive ? 'data-level-view="roof" hidden role="group" aria-label="مخطط توضيحي للروف"' : 'aria-hidden="true"'}>${defs}
      ${unit("R", "M30 30H420V400H30Z", 225, 200, "الروف", "مبانٍ · 145 م²")}
      <path class="plan-shape plan-static" pathLength="1" d="M430 30H570V400H430Z" fill="url(#${hid})"/>
      <text x="500" y="205" class="plan-street">السطح</text><text x="500" y="230" class="plan-label">38 م²</text></svg>`;
  }
  return `<svg viewBox="0 0 600 440" class="plan h-auto w-full" ${interactive ? 'data-level-view="floor" role="group" aria-label="مخطط توضيحي للدور: أربع شقق"' : 'aria-hidden="true"'}>${defs}
    <path class="plan-shape plan-static" pathLength="1" d="M320 30H430V200H320Z" fill="url(#${hid})"/>
    ${labels ? `<text x="375" y="120" class="plan-label">الدرج والمصعد</text><text x="190" y="226" class="plan-label">ممر الدور</text>` : ""}
    ${Object.entries(SHAPES).map(([id, s]) => unit(id, s.d, s.lx, s.ly, id, s.label)).join("")}
    <path class="plan-line" d="M30 420H570M588 30V400"/>
    ${labels ? `<text x="300" y="437" class="plan-street">الشارع الأمامي</text>` : ""}</svg>`;
}
const unitPlan = (u, labels = false) => plan({ level: u.id === "R" ? "roof" : "floor", active: u.id, labels });

/* ------------------------------------------------------------- components */
const lines = (arr, auto = false) =>
  arr.map((t, i) => `<span class="line"><span style="--i:${i}">${t}</span></span>`).join("") + (auto ? "" : "");

const C = {
  plan: (arg) => plan({ interactive: arg === "interactive" }),
  planRoof: () => plan({ level: "roof", interactive: true }),
  minPrice: () => fmt(minPrice),
  waGeneral: () => wa(generalMsg),
  icon: (name) => icon[name],

  // Editorial list of the five units (home page).
  unitRows: () =>
    `<ul class="border-t border-ink/10" data-stagger>` +
    data.units
      .map(
        (u) => `<li><a href="${unitUrl(u)}" class="unit-row group grid grid-cols-[3rem_1fr_auto] items-center gap-4 border-b border-ink/10 py-6 sm:grid-cols-[4rem_1.4fr_1fr_1fr_auto] sm:gap-8 sm:py-8">
        <span class="grid size-12 place-items-center rounded-full border border-ink/15 font-display text-lg transition duration-500 group-hover:border-bronze group-hover:bg-bronze group-hover:text-bone sm:size-14">${u.id === "R" ? "R" : u.letter}</span>
        <span><span class="block font-display text-xl font-light sm:text-3xl">${u.name}</span><span class="mt-1 block text-sm text-stone-ink sm:hidden">${u.areaText} · ${u.rooms}</span></span>
        <span class="hidden text-stone-ink sm:block">${u.areaText}</span>
        <span class="hidden text-stone-ink sm:block">${u.rooms} · ${u.baths}</span>
        <span class="flex items-center gap-4"><span class="text-left font-display text-lg font-light tabular-nums sm:text-2xl">${fmt(u.price)} <span class="text-xs text-stone-ink sm:text-sm">ر.س.</span></span><span class="hidden size-11 place-items-center rounded-full border border-ink/15 transition duration-500 group-hover:border-ink group-hover:bg-ink group-hover:text-bone sm:grid">${icon.arrow}</span></span>
        <span class="unit-row-plan pointer-events-none" aria-hidden="true">${unitPlan(u)}</span>
      </a></li>`,
      )
      .join("") +
    `</ul>`,

  // Cards with a highlighted mini plan (units page, "other units").
  unitCards: (except) =>
    `<ul class="grid gap-5 sm:grid-cols-2 ${except ? "lg:grid-cols-4" : "lg:grid-cols-3"}" data-stagger>` +
    data.units
      .filter((u) => u.id !== except)
      .map(
        (u) => `<li><a href="${unitUrl(u)}" class="unit-card card group flex h-full flex-col overflow-hidden">
        <span class="relative block bg-night p-6"><span class="block transition duration-700 ease-(--ease-calm) group-hover:scale-[1.04]">${unitPlan(u)}</span><span class="absolute top-4 right-4 rounded-full bg-bone/10 px-3 py-1 text-xs text-bone/80 backdrop-blur">${u.tag}</span></span>
        <span class="flex flex-1 flex-col p-6">
          <span class="flex items-start justify-between gap-4"><span class="font-display text-2xl font-light">${u.name}</span><span class="font-display text-stone-ink">${u.id === "R" ? "روف" : u.letter}</span></span>
          <span class="mt-3 font-display text-3xl font-light tabular-nums">${fmt(u.price)} <span class="text-base text-stone-ink">ر.س.</span></span>
          <span class="mt-4 flex flex-wrap gap-x-4 gap-y-1 border-t border-ink/10 pt-4 text-sm text-stone-ink"><span>${u.areaText}</span><span>${u.rooms}</span><span>${u.baths}</span></span>
          <span class="mt-6 inline-flex items-center gap-2 text-sm text-bronze-deep">عرض التفاصيل ${icon.arrow}</span>
        </span></a></li>`,
      )
      .join("") +
    `</ul>`,

  // Comparison table (units page).
  compare: () => `<div class="overflow-x-auto rounded-card border border-ink/10 bg-paper" data-reveal>
    <table class="w-full min-w-[40rem] text-right text-sm">
      <thead class="bg-ivory-2 text-stone-ink"><tr><th scope="col" class="px-5 py-4 font-normal">الشقة</th><th scope="col" class="px-5 py-4 font-normal">المساحة</th><th scope="col" class="px-5 py-4 font-normal">الغرف</th><th scope="col" class="px-5 py-4 font-normal">دورات المياه</th><th scope="col" class="px-5 py-4 font-normal">المداخل</th><th scope="col" class="px-5 py-4 font-normal">السعر</th><th class="px-5 py-4"><span class="sr-only">التفاصيل</span></th></tr></thead>
      <tbody class="divide-y divide-ink/10">${data.units
        .map(
          (u) => `<tr class="transition hover:bg-ivory/60"><th scope="row" class="px-5 py-4 font-medium">${u.fullName}</th><td class="px-5 py-4">${u.areaText}</td><td class="px-5 py-4">${u.rooms}</td><td class="px-5 py-4">${u.baths}</td><td class="px-5 py-4">${u.entrances}</td><td class="px-5 py-4 font-display text-base tabular-nums">${fmt(u.price)} ر.س.</td><td class="px-5 py-4"><a href="${unitUrl(u)}" class="inline-flex items-center gap-1 text-bronze-deep hover:underline">التفاصيل ${icon.arrow}</a></td></tr>`,
        )
        .join("")}</tbody>
    </table></div>`,

  // Selected-unit panel next to the interactive plan.
  unitPanel: () => {
    const u = data.units[0];
    return `<div data-unit-panel aria-live="polite" class="unit-panel rounded-card border border-bone/10 bg-night-3 p-6 sm:p-8 lg:sticky lg:top-28">
      <p class="text-sm text-bronze-light">الشقة المختارة</p>
      <h3 data-f="name" class="mt-2 font-display text-3xl font-light">${u.fullName}</h3>
      <p data-f="price" class="mt-4 font-display text-4xl font-light tabular-nums">${fmt(u.price)} ر.س.</p>
      <dl class="mt-6 grid grid-cols-2 gap-x-6 gap-y-4 border-t border-bone/10 pt-6 text-sm">
        <div><dt class="text-bone/55">المساحة</dt><dd data-f="area" class="mt-1 text-base">${u.areaText}</dd></div>
        <div><dt class="text-bone/55">الغرف</dt><dd data-f="rooms" class="mt-1 text-base">${u.rooms}</dd></div>
        <div><dt class="text-bone/55">دورات المياه</dt><dd data-f="baths" class="mt-1 text-base">${u.baths}</dd></div>
        <div><dt class="text-bone/55">المداخل</dt><dd data-f="entrances" class="mt-1 text-base">${u.entrances}</dd></div>
      </dl>
      <ul data-f="extras" class="mt-6 flex flex-wrap gap-2"></ul>
      <div class="mt-8 grid gap-2 sm:grid-cols-2">
        <a data-f="link" href="${unitUrl(u)}" class="btn bg-bone text-ink hover:bg-white">صفحة الشقة ${icon.arrow}</a>
        <a data-f="wa" href="${wa(unitMsg(u))}" target="_blank" rel="noopener" class="btn border border-bone/20 text-bone hover:border-bone">${icon.wa} احجز معاينة</a>
      </div>
    </div>`;
  },

  planTabs: () => `<div role="tablist" aria-label="الدور" class="inline-flex rounded-full border border-bone/15 p-1 text-sm">
    <button type="button" role="tab" data-level="floor" aria-selected="true" class="rounded-full px-5 py-2 text-bone/70 transition aria-selected:bg-bone aria-selected:text-ink">الدور المتكرر</button>
    <button type="button" role="tab" data-level="roof" aria-selected="false" class="rounded-full px-5 py-2 text-bone/70 transition aria-selected:bg-bone aria-selected:text-ink">الروف</button></div>`,

  benefits: () =>
    `<ul class="grid gap-px overflow-hidden rounded-card border border-ink/10 bg-ink/10 sm:grid-cols-2" data-stagger>` +
    data.benefits
      .map(
        (b) => `<li class="group bg-paper p-7 transition duration-500 hover:bg-ivory sm:p-9"><span class="grid size-10 place-items-center rounded-full bg-bronze text-bone transition duration-500 group-hover:scale-110">${icon.check}</span><h3 class="mt-6 font-display text-2xl font-light">${b.title}</h3><p class="mt-2 text-stone-ink">${b.text}</p></li>`,
      )
      .join("") +
    `</ul>`,

  unitOptions: () =>
    data.units.map((u) => `<option value="${u.id}" data-price="${u.price}">${u.fullName} · ${fmt(u.price)} ر.س.</option>`).join(""),

  bookingForm: () => `<form data-booking novalidate class="rounded-card border border-bone/10 bg-night-2 p-6 sm:p-8">
    <div class="grid gap-5 sm:grid-cols-2">
      <label class="block"><span class="text-sm text-bone/70">الاسم</span><input name="name" autocomplete="name" required class="field" placeholder="اسمك الكريم"></label>
      <label class="block"><span class="text-sm text-bone/70">رقم الجوال</span><input name="phone" type="tel" inputmode="tel" autocomplete="tel" required dir="ltr" class="field text-right" placeholder="05xxxxxxxx"></label>
      <label class="block"><span class="text-sm text-bone/70">الشقة</span><select name="unit" class="field field-select"><option value="">لم أحدد بعد</option>${C.unitOptions()}</select></label>
      <fieldset><legend class="text-sm text-bone/70">طريقة الشراء</legend><div class="mt-2 grid grid-cols-2 gap-2">
        <label class="choice"><input type="radio" name="finance" value="تمويل بنكي" class="sr-only" checked>تمويل</label>
        <label class="choice"><input type="radio" name="finance" value="كاش" class="sr-only">كاش</label></div></fieldset>
      <label class="block sm:col-span-2"><span class="text-sm text-bone/70">الوقت المناسب للمعاينة <span class="text-bone/40">(اختياري)</span></span><input name="time" class="field" placeholder="مثل: الثلاثاء بعد العصر"></label>
    </div>
    <p data-error hidden role="alert" class="mt-5 rounded-xl border border-bronze/40 bg-bronze/10 px-4 py-3 text-sm text-bronze-light"></p>
    <button type="submit" class="btn mt-7 w-full bg-bone text-ink hover:bg-white">${icon.wa} أرسل الطلب عبر واتساب</button>
    <p class="mt-3 text-center text-xs text-bone/45">يفتح واتساب برسالة جاهزة، ولا نحفظ بياناتك في الموقع.</p>
  </form>`,

  calculator: (unitId) => `<div data-calc class="grid gap-8 rounded-card border border-ink/10 bg-paper p-6 sm:p-9 lg:grid-cols-2 lg:gap-12" data-reveal>
    <div class="space-y-6">
      <label class="block"><span class="text-sm text-stone-ink">الشقة</span><select name="unit" class="field-light field-select">${data.units
        .map((u) => `<option value="${u.id}" data-price="${u.price}"${u.id === (unitId || "B") ? " selected" : ""}>${u.fullName} · ${fmt(u.price)} ر.س.</option>`)
        .join("")}</select></label>
      <label class="block"><span class="flex justify-between text-sm text-stone-ink"><span>مدة التمويل</span><output data-out="years" class="text-ink tabular-nums">25 سنة</output></span><input type="range" name="years" min="5" max="30" step="1" value="25" class="range mt-3 w-full"></label>
      <label class="block"><span class="flex justify-between text-sm text-stone-ink"><span>نسبة الربح السنوية (تقديرية)</span><output data-out="rate" class="text-ink tabular-nums">5.0%</output></span><input type="range" name="rate" min="2" max="9" step="0.1" value="5" class="range mt-3 w-full"></label>
      <p class="text-xs leading-relaxed text-stone-ink">تقدير مبدئي فقط، بدون دفعة أولى. النسبة والقسط الفعليان يحددهما البنك أو جهة التمويل حسب راتبك وجهة عملك.</p>
    </div>
    <div class="flex flex-col justify-between rounded-[calc(var(--radius-card)-0.25rem)] bg-night p-7 text-bone sm:p-9">
      <div><p class="text-sm text-bone/60">القسط الشهري التقريبي</p><p class="mt-3 font-display text-5xl font-light tabular-nums sm:text-6xl"><span data-out="monthly">0</span> <span class="text-lg text-bone/60">ر.س.</span></p></div>
      <dl class="mt-8 grid grid-cols-2 gap-4 border-t border-bone/10 pt-6 text-sm"><div><dt class="text-bone/55">سعر الشقة</dt><dd data-out="price" class="mt-1 text-base tabular-nums">0</dd></div><div><dt class="text-bone/55">الدفعة الأولى</dt><dd class="mt-1 text-base">بدون</dd></div></dl>
      <a data-calc-wa href="${wa(generalMsg)}" target="_blank" rel="noopener" class="btn mt-8 bg-bone text-ink hover:bg-white">${icon.wa} اسأل عن التمويل المناسب لك</a>
    </div>
  </div>`,

  mapArt: () => `<svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" class="map-art absolute inset-0 size-full" aria-hidden="true">
    <g stroke="#efe8dc" stroke-opacity="0.07" stroke-width="1"><path d="M0 40H400M0 90H400M0 150H400M0 210H400M0 260H400M50 0V300M120 0V300M200 0V300M270 0V300M340 0V300"/></g>
    <g stroke="#efe8dc" stroke-opacity="0.2" stroke-width="7" fill="none" stroke-linecap="round"><path class="map-road" pathLength="1" d="M-20 120 C 120 130, 260 90, 420 110"/><path class="map-road" pathLength="1" d="M230 -20 C 220 100, 250 200, 230 320"/><path class="map-road" pathLength="1" stroke-width="4" d="M-20 230 C 100 220, 160 250, 420 225"/></g>
    <circle cx="205" cy="150" r="40" fill="#b08559" fill-opacity="0.15"><animate attributeName="r" values="18;46;18" dur="3.6s" repeatCount="indefinite"/><animate attributeName="fill-opacity" values="0.3;0;0.3" dur="3.6s" repeatCount="indefinite"/></circle>
    <circle cx="205" cy="150" r="9" fill="#d2ae85" stroke="#0d0c0b" stroke-width="3"/></svg>`,
};

/* -------------------------------------------------------------- templating */
function fill(tpl, vars) {
  return tpl
    .replace(/\{\{@(\w+)(?:\s+([^}]+))?\}\}/g, (_, name, arg) => {
      if (!C[name]) throw new Error(`Unknown component @${name}`);
      return C[name](arg?.trim());
    })
    .replace(/\{\{(\w+)\}\}/g, (m, k) => (k in vars ? vars[k] : m));
}

const NAV = [
  ["home", "/", "الرئيسية"],
  ["units", "/units", "الشقق"],
  ["financing", "/financing", "التمويل"],
  ["location", "/location", "الموقع"],
  ["about", "/about", "عن الشركة"],
];

function pageHero(h) {
  if (!h) return "";
  const crumbs = (h.crumbs || [])
    .map(([href, label]) => `<a href="${href}" class="transition hover:text-bone">${label}</a><span aria-hidden="true">/</span>`)
    .join("");
  return `<section class="relative isolate overflow-hidden bg-night pt-36 pb-16 text-bone sm:pt-44 sm:pb-24">
    <div class="hero-glow" aria-hidden="true"></div>
    <div class="shell">
      <nav aria-label="مسار الصفحة" class="flex flex-wrap items-center gap-2 text-sm text-bone/50 animate-rise">${crumbs}<span class="text-bone/80" aria-current="page">${h.current}</span></nav>
      <p class="eyebrow mt-8 text-bronze-light animate-rise [animation-delay:100ms]">${h.eyebrow}</p>
      <h1 class="lines-auto mt-5 max-w-5xl font-display text-display-lg font-light">${lines(h.title)}</h1>
      ${h.text ? `<p class="mt-6 max-w-2xl text-lg text-bone/70 animate-rise [animation-delay:500ms]">${h.text}</p>` : ""}
    </div></section>`;
}

const layout = readFileSync(join(SRC, "layout.html"), "utf8");
function render(meta, body) {
  const nav = NAV.map(
    ([key, path, label]) =>
      `<a href="${B}${path}" class="nav-link"${meta.nav === key ? ' aria-current="page"' : ""}>${label}</a>`,
  ).join("");
  const mobileNav = NAV.map(
    ([key, path, label], i) =>
      `<a href="${B}${path}" class="menu-link" style="--i:${i}"${meta.nav === key ? ' aria-current="page"' : ""}>${label}</a>`,
  ).join("");
  const vars = {
    title: esc(meta.title),
    description: esc(meta.description),
    canonical: data.siteUrl ? `<link rel="canonical" href="${data.siteUrl}${meta.path || "/"}" />` : "",
    nav,
    mobileNav,
    hero: pageHero(meta.hero),
    waGeneral: wa(generalMsg),
    phone: data.phone,
    phoneDisplay: data.phoneDisplay,
    email: data.email,
    hours: data.hours,
    office: data.office,
    map: data.map,
    base: B,
    home: B || "/",
    site: data.mainSite,
    ogImage: `${data.siteUrl}/assets/video/hero-towers-wide.webp`,
    minPrice: fmt(minPrice),
  };
  return fill(layout, { ...vars, content: fill(body, vars) });
}

/* ------------------------------------------------------------------- build */
mkdirSync(join(OUT, "units"), { recursive: true });
mkdirSync(join(OUT, "assets", "js"), { recursive: true });
let count = 0;

for (const file of readdirSync(join(SRC, "pages")).filter((f) => f.endsWith(".html"))) {
  const raw = readFileSync(join(SRC, "pages", file), "utf8");
  const m = raw.match(/^<!--(\{[\s\S]*?\})-->\s*/);
  if (!m) throw new Error(`${file}: missing meta comment`);
  const meta = JSON.parse(m[1]);
  writeFileSync(join(OUT, file), render(meta, raw.slice(m[0].length)));
  count++;
}

const unitTpl = readFileSync(join(SRC, "unit.html"), "utf8");
data.units.forEach((u, i) => {
  const prev = data.units[(i - 1 + data.units.length) % data.units.length];
  const next = data.units[(i + 1) % data.units.length];
  const body = fill(unitTpl, {
    id: u.id,
    letter: u.id === "R" ? "روف" : u.letter,
    name: u.name,
    fullName: u.fullName,
    tag: u.tag,
    summary: u.summary,
    price: fmt(u.price),
    priceNum: u.price,
    areaText: u.areaText,
    areaNum: u.area,
    areaDetail: u.areaDetail || `${u.area} م² مساحة الشقة`,
    rooms: u.rooms,
    roomsNum: u.roomsNum,
    baths: u.baths,
    bathsNum: u.bathsNum,
    entrances: u.entrances,
    extras: u.extras.map((x) => `<li class="flex items-center gap-3 border-b border-ink/10 py-4"><span class="grid size-7 place-items-center rounded-full bg-bronze/15 text-bronze-deep">${icon.check}</span>${x}</li>`).join(""),
    plan: unitPlan(u, true),
    wa: wa(unitMsg(u)),
    others: C.unitCards(u.id),
    calculator: C.calculator(u.id),
    home: B || "/",
    prevUrl: unitUrl(prev),
    prevName: prev.name,
    nextUrl: unitUrl(next),
    nextName: next.name,
    base: B,
  });
  const meta = {
    title: `${u.fullName} | ${fmt(u.price)} ر.س. | مشروع 117، حي الروضة | منازل العنان`,
    description: `${u.fullName} في مشروع 117 بحي الروضة، جدة: ${u.areaText}، ${u.rooms}، ${u.baths}. السعر ${fmt(u.price)} ر.س. بدون دفعة أولى.`,
    nav: "units",
    path: `/units/${u.slug}`,
  };
  writeFileSync(join(OUT, "units", `${u.slug}.html`), render(meta, body));
  count++;
});

for (const file of readdirSync(join(SRC, "standalone"))) {
  writeFileSync(join(OUT, file), fill(readFileSync(join(SRC, "standalone", file), "utf8"), { base: B, home: B || "/", waGeneral: wa(generalMsg) }));
  count++;
}

// Data for the browser (one source with the pages above).
const client = {
  whatsapp: data.whatsapp,
  base: B,
  units: Object.fromEntries(data.units.map((u) => [u.id, { name: u.fullName, price: u.price, area: u.areaDetail ? `${u.areaText} (${u.areaDetail})` : u.areaText, rooms: u.rooms, baths: u.baths, entrances: u.entrances, extras: u.extras, url: unitUrl(u) }])),
};
writeFileSync(join(OUT, "assets", "js", "data.js"), `window.P117=${JSON.stringify(client)};\n`);
copyFileSync(join(SRC, "js", "main.js"), join(OUT, "assets", "js", "main.js"));

console.log(`built ${count} pages into ${OUT}`);
