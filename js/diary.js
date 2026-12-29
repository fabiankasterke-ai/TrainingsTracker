// ============================================================================
// ERNÄHRUNGSTAGEBUCH – was heute gegessen und getrunken wurde
// Mahlzeiten (Frühstück … Getränke) mit Lebensmitteln aus der App-Datenbank,
// schnelle Kalorien-Einträge, Übernahme aus dem Ernährungsplan, Wassertracker.
// Tabellen: food_log, water_log, diary_settings (SQL 007).
// ============================================================================
import { topBar, loadingSpinner, escapeHtml, showErrorToast, openSheet, closeSheet } from "./ui.js";
import { FOOD_LIBRARY, FOOD_CATEGORIES, DEFAULT_FAVORITES, getFood, searchFoods, nutrientsFor } from "./food-library.js";
import { evaluatePlan } from "./nutrition.js";

export const MEALS = [
  { id: "breakfast", label: "Frühstück", icon: "🌅" },
  { id: "lunch", label: "Mittagessen", icon: "🍽" },
  { id: "pre_workout", label: "Pre-Workout", icon: "⚡" },
  { id: "post_workout", label: "Post-Workout", icon: "💪" },
  { id: "dinner", label: "Abendessen", icon: "🌙" },
  { id: "snack", label: "Snacks", icon: "🍎" },
  { id: "drinks", label: "Getränke", icon: "🥤", hint: "kalorienhaltige Getränke" },
];
const mealLabel = (id) => MEALS.find((m) => m.id === id)?.label || id;
const MACROS = [
  ["protein", "Eiweiß", "P"],
  ["carbs", "Kohlenhydrate", "KH"],
  ["fat", "Fett", "F"],
];
const GLASS_ML = 250;
const FAV_KEY = "tt_food_favorites_v1";

const fmt = (n, d = 0) =>
  n === null || n === undefined || Number.isNaN(n) ? "–" : Number(n).toLocaleString("de-DE", { maximumFractionDigits: d, minimumFractionDigits: 0 });
const liters = (ml) => (ml / 1000).toLocaleString("de-DE", { maximumFractionDigits: 2, minimumFractionDigits: ml % 1000 ? 1 : 0 });
const round1 = (x) => Math.round((Number(x) || 0) * 10) / 10;

export function isoDate(d = new Date()) {
  return new Date(d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}
function shiftDate(iso, days) {
  const d = new Date(iso + "T12:00:00");
  d.setDate(d.getDate() + days);
  return isoDate(d);
}
function dateLabel(iso) {
  const t = isoDate();
  if (iso === t) return "Heute";
  if (iso === shiftDate(t, -1)) return "Gestern";
  return new Date(iso + "T12:00:00").toLocaleDateString("de-DE", { weekday: "short", day: "numeric", month: "short" });
}
// passende Mahlzeit zur Uhrzeit (für "Essen eintragen" vom Dashboard)
export function mealForNow(d = new Date()) {
  const h = d.getHours() + d.getMinutes() / 60;
  if (h < 10.5) return "breakfast";
  if (h < 14.5) return "lunch";
  if (h < 17.5) return "snack";
  if (h < 21.5) return "dinner";
  return "snack";
}

export const isMissingDiary = (err) =>
  !!err && (err.code === "42P01" || err.code === "PGRST205" || (/food_log|water_log|diary_settings/.test(err.message || "") && /exist|find|schema/i.test(err.message || "")));

function getFavs() {
  try {
    const raw = localStorage.getItem(FAV_KEY);
    return new Set(raw ? JSON.parse(raw) : DEFAULT_FAVORITES);
  } catch {
    return new Set(DEFAULT_FAVORITES);
  }
}

// ---------------------------------------------------------------------------
// Daten
// ---------------------------------------------------------------------------
async function loadActivePlan(supabase) {
  const { data } = await supabase.from("nutrition_plans").select("*").order("created_at", { ascending: false });
  const plans = data || [];
  return plans.find((p) => p.is_active) || plans[0] || null;
}

function goalsFrom(settings, plan) {
  const ev = plan ? evaluatePlan(plan.data || {}) : null;
  const pt = ev ? ev.targets || ev.days[0]?.targets || null : null;
  const own = settings && (settings.kcal_goal || settings.protein_goal || settings.carbs_goal || settings.fat_goal);
  const g = own
    ? { kcal: settings.kcal_goal, protein: settings.protein_goal, carbs: settings.carbs_goal, fat: settings.fat_goal, source: "own" }
    : pt
    ? { kcal: pt.kcal, protein: pt.protein, carbs: pt.carbs, fat: pt.fat, source: "plan" }
    : { kcal: null, protein: null, carbs: null, fat: null, source: "none" };
  g.water = settings?.water_goal_ml || 2500;
  return g;
}

async function loadDay(supabase, date) {
  const [food, water, settings, plan] = await Promise.all([
    supabase.from("food_log").select("*").eq("log_date", date).order("created_at", { ascending: true }),
    supabase.from("water_log").select("*").eq("log_date", date).order("created_at", { ascending: true }),
    supabase.from("diary_settings").select("*").maybeSingle(),
    loadActivePlan(supabase),
  ]);
  const err = food.error || water.error || settings.error;
  if (err) return { error: err };
  return { entries: food.data || [], water: water.data || [], settings: settings.data || null, plan, goals: goalsFrom(settings.data, plan) };
}

function totals(entries) {
  const t = { kcal: 0, protein: 0, carbs: 0, fat: 0 };
  for (const e of entries) for (const k of Object.keys(t)) t[k] += Number(e[k]) || 0;
  return t;
}

// Eintrag aus Lebensmittel + Menge
function entryFromFood(food, amount, unit) {
  const grams = unit === "portion" ? amount * food.portion.grams : amount;
  const n = nutrientsFor(food, grams);
  return {
    food_id: food.id,
    name: food.name,
    amount: round1(amount),
    unit: unit === "portion" ? food.portion.label : food.category === "Getränke" ? "ml" : "g",
    grams: round1(grams),
    kcal: Math.round(n.kcal),
    protein: round1(n.protein),
    carbs: round1(n.carbs),
    fat: round1(n.fat),
  };
}

// ---------------------------------------------------------------------------
// Startseiten-Widget. Gibt "missing" zurück, wenn SQL 007 noch fehlt.
// ---------------------------------------------------------------------------
export async function renderDiaryWidget(container, helpers) {
  if (!container) return "none";
  const { supabase } = helpers;
  const date = isoDate();
  let day;
  try {
    day = await loadDay(supabase, date);
  } catch {
    return "missing";
  }
  if (day.error) return isMissingDiary(day.error) ? "missing" : "error";
  if (!container.isConnected) return "ok";

  const draw = () => {
    const t = totals(day.entries);
    const g = day.goals;
    const water = day.water.reduce((s, w) => s + w.ml, 0);
    const pct = g.kcal ? Math.min(100, (t.kcal / g.kcal) * 100) : 0;
    const left = g.kcal ? g.kcal - t.kcal : null;
    container.innerHTML = `
      <div class="widget diary-widget">
        <div class="dw-top" data-open-diary>
          <div>
            <div class="widget-label">Ernährung heute</div>
            <div class="dw-kcal"><span>${fmt(t.kcal)}</span>${g.kcal ? ` / ${fmt(g.kcal)}` : ""} kcal</div>
            <div class="dw-sub">${left === null ? "Tagesziel festlegen →" : left >= 0 ? `noch ${fmt(left)} kcal` : `${fmt(-left)} kcal über dem Ziel`}</div>
          </div>
          <div class="dw-ring" style="--p:${pct}"><span>${g.kcal ? Math.round((t.kcal / g.kcal) * 100) + "%" : "–"}</span></div>
        </div>
        <div class="dw-macros" data-open-diary>
          ${MACROS.map(([k, , s]) => `<span class="macro-chip m-${k}">${s} ${fmt(t[k])}${g[k] ? `/${fmt(g[k])}` : ""} g</span>`).join("")}
        </div>
        <div class="dw-water">
          <span class="dw-drop">💧</span>
          <div class="dw-water-bar"><span style="width:${Math.min(100, (water / g.water) * 100)}%"></span></div>
          <span class="dw-water-val">${liters(water)} / ${liters(g.water)} l</span>
          <button type="button" class="dw-water-add" id="dw-water">+${GLASS_ML} ml</button>
        </div>
        <button type="button" class="btn btn-secondary btn-sm dw-add" id="dw-add">+ Essen eintragen</button>
      </div>`;
    container.querySelectorAll("[data-open-diary]").forEach((el) => el.addEventListener("click", () => helpers.push({ name: "diary" })));
    container.querySelector("#dw-add").addEventListener("click", () => helpers.push({ name: "diary", params: { addMeal: mealForNow() } }));
    container.querySelector("#dw-water").addEventListener("click", async (ev) => {
      ev.currentTarget.disabled = true;
      const { data, error } = await supabase.from("water_log").insert({ log_date: date, ml: GLASS_ML }).select().single();
      if (error) return showErrorToast(helpers, error);
      day.water.push(data || { ml: GLASS_ML });
      helpers.toast(`💧 +${GLASS_ML} ml`);
      draw();
    });
  };
  draw();
  return "ok";
}

// ---------------------------------------------------------------------------
// Tagebuch-Ansicht
// ---------------------------------------------------------------------------
export async function renderDiaryView(root, params, helpers) {
  const { supabase } = helpers;
  const state = { date: params.date || isoDate(), day: null, recent: null };
  const title = () => topBar("Ernährungstagebuch", "", { showBack: true });

  async function load() {
    root.innerHTML = title() + loadingSpinner();
    const day = await loadDay(supabase, state.date);
    if (day.error) {
      if (isMissingDiary(day.error)) return drawSetup();
      return showErrorToast(helpers, day.error);
    }
    state.day = day;
    draw();
    if (params.addMeal) {
      const m = params.addMeal;
      delete params.addMeal;
      openAddSheet(m);
    }
  }

  function drawSetup() {
    root.innerHTML =
      title() +
      `<div class="card">
        <h3>Einmalige Einrichtung</h3>
        <p class="muted" style="margin:8px 0 12px;">Für das Ernährungstagebuch braucht die Datenbank drei neue Tabellen. Öffne in Supabase den <strong>SQL Editor</strong>, füge den Inhalt der Datei <code>supabase/migrations/007_food_diary.sql</code> ein und klicke auf <strong>Run</strong>. Danach diese Seite neu laden.</p>
        <button class="btn btn-secondary" id="d-plan">📋 Zum Ernährungsplan</button>
      </div>`;
    root.querySelector("#d-plan").addEventListener("click", () => helpers.push({ name: "nutrition" }));
  }

  function draw() {
    const { entries, water, goals: g } = state.day;
    const t = totals(entries);
    const waterMl = water.reduce((s, w) => s + w.ml, 0);
    const isToday = state.date === isoDate();
    const left = g.kcal ? g.kcal - t.kcal : null;
    const bar = (val, target) => (target ? `<div class="n-bar${val > target * 1.05 ? " over" : ""}"><span style="width:${Math.min(100, (val / target) * 100)}%"></span></div>` : "");
    const glasses = Math.max(4, Math.round(g.water / GLASS_ML));
    const filled = Math.floor(waterMl / GLASS_ML);
    const scrollY = window.scrollY;

    root.innerHTML =
      title() +
      `<div class="d-datebar">
         <button type="button" class="icon-btn" id="d-prev" aria-label="Vorheriger Tag">‹</button>
         <button type="button" class="d-date" id="d-today">${escapeHtml(dateLabel(state.date))}${isToday ? "" : `<small>${new Date(state.date + "T12:00:00").toLocaleDateString("de-DE")}</small>`}</button>
         <button type="button" class="icon-btn" id="d-next" aria-label="Nächster Tag" ${isToday ? "disabled" : ""}>›</button>
       </div>

       <div class="card n-summary d-summary">
         <div class="d-sum-top">
           <div>
             <div class="widget-label">Gegessen${g.kcal ? " / Ziel" : ""}</div>
             <div class="n-kcal"><span>${fmt(t.kcal)}</span>${g.kcal ? ` / ${fmt(g.kcal)}` : ""} kcal</div>
             <div class="d-left">${left === null ? "" : left >= 0 ? `Noch <strong>${fmt(left)} kcal</strong> übrig` : `<strong>${fmt(-left)} kcal</strong> über dem Ziel`}</div>
           </div>
           <button type="button" class="btn btn-ghost btn-sm d-goal-btn" id="d-goals">🎯 Ziele</button>
         </div>
         ${bar(t.kcal, g.kcal)}
         <div class="n-macros">
           ${MACROS.map(
             ([k, label]) => `<div class="n-macro m-${k}"><div class="n-macro-label">${label}</div><div class="n-macro-val">${fmt(t[k])}${g[k] ? `<span> / ${fmt(g[k])}</span>` : ""} g</div>${bar(t[k], g[k])}</div>`
           ).join("")}
         </div>
         ${g.source === "plan" ? `<p class="d-goal-src">Ziele aus deinem Ernährungsplan</p>` : g.source === "none" ? `<p class="d-goal-src">Noch kein Tagesziel – tippe auf 🎯 Ziele.</p>` : ""}
       </div>

       <div class="card d-water">
         <div class="d-water-head">
           <div>
             <div class="widget-label">💧 Wasser</div>
             <div class="d-water-val"><span>${liters(waterMl)}</span> / ${liters(g.water)} l</div>
           </div>
           <button type="button" class="icon-btn" id="w-undo" aria-label="Letzten Eintrag zurücknehmen" ${water.length ? "" : "disabled"}>↶</button>
         </div>
         <div class="d-glasses">${Array.from({ length: glasses }, (_, i) => `<button type="button" class="d-glass${i < filled ? " full" : ""}" data-glass="${i}" aria-label="Glas ${i + 1}"></button>`).join("")}</div>
         <div class="d-water-btns">
           <button type="button" class="btn btn-secondary btn-sm" data-water="250">+250 ml</button>
           <button type="button" class="btn btn-secondary btn-sm" data-water="500">+500 ml</button>
           <button type="button" class="btn btn-secondary btn-sm" data-water="custom">Menge …</button>
         </div>
       </div>

       ${MEALS.map((m) => {
         const items = entries.filter((e) => e.meal === m.id);
         const mt = totals(items);
         return `
         <div class="card d-meal${items.length ? "" : " empty"}" data-meal="${m.id}">
           <div class="d-meal-head">
             <span class="d-meal-icon">${m.icon}</span>
             <div class="grow">
               <div class="d-meal-name">${m.label}${m.hint && !items.length ? `<small>${m.hint}</small>` : ""}</div>
               ${items.length ? `<div class="d-meal-macros">P ${fmt(mt.protein)} · KH ${fmt(mt.carbs)} · F ${fmt(mt.fat)} g</div>` : ""}
             </div>
             ${items.length ? `<div class="d-meal-kcal">${fmt(mt.kcal)} kcal</div>` : ""}
             ${items.length ? `<button type="button" class="icon-btn d-meal-more" data-meal-menu="${m.id}" aria-label="Optionen">⋯</button>` : ""}
             <button type="button" class="d-add" data-add="${m.id}" aria-label="${m.label} hinzufügen">+</button>
           </div>
           ${items
             .map(
               (e) => `
             <div class="d-item" data-entry="${e.id}">
               <div class="grow">
                 <div class="d-item-name">${escapeHtml(e.name)}</div>
                 <div class="d-item-meta">${e.amount ? `${fmt(e.amount, 1)} ${escapeHtml(e.unit || "g")}` : "eigene Angabe"}${e.grams && e.unit && !/^(g|ml)$/.test(e.unit) ? ` · ${fmt(e.grams)} g` : ""}</div>
               </div>
               <div class="d-item-kcal">${fmt(e.kcal)}<span>kcal</span></div>
             </div>`
             )
             .join("")}
         </div>`;
       }).join("")}

       <div class="widget-link-row">
         <button class="btn btn-secondary" id="d-plan">📋 Ernährungsplan</button>
         <button class="btn btn-secondary" id="d-foods">🥗 Lebensmittel</button>
       </div>
       <div class="spacer"></div>`;

    window.scrollTo(0, scrollY);

    root.querySelector("#d-prev").addEventListener("click", () => setDate(shiftDate(state.date, -1)));
    root.querySelector("#d-next").addEventListener("click", () => setDate(shiftDate(state.date, 1)));
    root.querySelector("#d-today").addEventListener("click", () => setDate(isoDate()));
    root.querySelector("#d-goals").addEventListener("click", openGoalsSheet);
    root.querySelector("#d-plan").addEventListener("click", () => helpers.push({ name: "nutrition" }));
    root.querySelector("#d-foods").addEventListener("click", () => helpers.push({ name: "foods" }));
    root.querySelectorAll("[data-add]").forEach((b) => b.addEventListener("click", (ev) => (ev.stopPropagation(), openAddSheet(b.dataset.add))));
    root.querySelectorAll(".d-meal.empty .d-meal-head").forEach((h) => h.addEventListener("click", () => openAddSheet(h.closest("[data-meal]").dataset.meal)));
    root.querySelectorAll("[data-meal-menu]").forEach((b) => b.addEventListener("click", () => openMealMenu(b.dataset.mealMenu)));
    root.querySelectorAll("[data-entry]").forEach((row) => row.addEventListener("click", () => openEntrySheet(entries.find((e) => e.id === row.dataset.entry))));
    root.querySelectorAll("[data-water]").forEach((b) =>
      b.addEventListener("click", () => {
        if (b.dataset.water !== "custom") return addWater(Number(b.dataset.water));
        const v = prompt("Wie viel hast du getrunken? (ml)", "330");
        const ml = parseInt(v, 10);
        if (ml > 0 && ml <= 5000) addWater(ml);
      })
    );
    // Glas antippen = bis zu diesem Glas auffüllen
    root.querySelectorAll("[data-glass]").forEach((b) =>
      b.addEventListener("click", () => {
        const target = (Number(b.dataset.glass) + 1) * GLASS_ML;
        if (target > waterMl) addWater(target - waterMl);
      })
    );
    root.querySelector("#w-undo").addEventListener("click", async () => {
      const last = water[water.length - 1];
      if (!last) return;
      const { error } = await supabase.from("water_log").delete().eq("id", last.id);
      if (error) return showErrorToast(helpers, error);
      water.pop();
      draw();
    });
  }

  async function setDate(d) {
    if (d > isoDate()) return;
    state.date = d;
    params.date = d;
    load();
  }

  async function addWater(ml) {
    const { data, error } = await supabase.from("water_log").insert({ log_date: state.date, ml }).select().single();
    if (error) return showErrorToast(helpers, error);
    state.day.water.push(data);
    helpers.toast(`💧 +${ml} ml`);
    draw();
  }

  async function addEntries(meal, rows, msg) {
    const payload = rows.map((r) => ({ ...r, meal, log_date: state.date }));
    const { data, error } = await supabase.from("food_log").insert(payload).select();
    if (error) {
      showErrorToast(helpers, error);
      return false;
    }
    state.day.entries.push(...(data || payload));
    state.recent = null;
    helpers.toast(msg || `Eingetragen: ${mealLabel(meal)}`);
    draw();
    return true;
  }

  // -------------------------------------------------------------------------
  // Hinzufügen: Suche, Zuletzt, Favoriten, nur Kalorien, aus dem Ernährungsplan
  // -------------------------------------------------------------------------
  async function loadRecent() {
    if (state.recent) return state.recent;
    const { data } = await supabase
      .from("food_log")
      .select("*")
      .gte("log_date", shiftDate(isoDate(), -60))
      .order("created_at", { ascending: false })
      .limit(300);
    const seen = new Map();
    for (const e of data || []) {
      const key = e.food_id || "own:" + e.name.toLowerCase();
      if (!seen.has(key)) seen.set(key, { ...e, count: 0 });
      seen.get(key).count++;
    }
    state.recent = [...seen.values()].slice(0, 40);
    return state.recent;
  }

  function openAddSheet(meal) {
    const sheetState = { q: "", tab: meal === "drinks" ? "drinks" : "recent" };
    const plan = state.day.plan;
    const planEv = plan ? evaluatePlan(plan.data || {}) : null;
    const planMeals = planEv ? planEv.days.flatMap((d) => d.meals.map((m) => ({ ...m, dayName: planEv.days.length > 1 ? d.name : "" }))) : [];

    openSheet(
      `<div class="sheet-head"><span class="eyebrow">${escapeHtml(dateLabel(state.date))}</span><div class="sheet-title">${escapeHtml(mealLabel(meal))} hinzufügen</div></div>
       <input class="lib-search" id="a-search" type="search" placeholder="Lebensmittel suchen, z. B. Skyr, Reis …" autocomplete="off" />
       <div class="d-quick">
         <button type="button" class="d-quick-btn" id="a-kcal">⚡ Nur Kalorien</button>
         ${planMeals.length ? `<button type="button" class="d-quick-btn" id="a-plan">📋 Aus Plan</button>` : ""}
         <button type="button" class="d-quick-btn" id="a-prev">↺ Wie am Vortag</button>
       </div>
       <div class="lib-chips" id="a-tabs">
         <button type="button" class="lib-chip" data-tab="recent">🕘 Zuletzt</button>
         <button type="button" class="lib-chip" data-tab="fav">⭐ Favoriten</button>
         <button type="button" class="lib-chip" data-tab="drinks">🥤 Getränke</button>
         <button type="button" class="lib-chip" data-tab="all">Alle</button>
       </div>
       <div class="lp-list d-list" id="a-list"></div>
       <button type="button" class="btn btn-secondary" data-close style="margin-top:8px;">Fertig</button>`,
      (sheet, close) => {
        const list = sheet.querySelector("#a-list");
        const foodRow = (f, extra = "") => `
          <button type="button" class="sheet-item d-food" data-food="${f.id}">
            <span style="flex:1;min-width:0;">${escapeHtml(f.name)}<span class="lp-meta">${f.portion ? `${escapeHtml(f.portion.label)} = ${fmt(f.portion.grams)} g · ${fmt((f.per100.kcal * f.portion.grams) / 100)} kcal` : `100 g = ${fmt(f.per100.kcal)} kcal`}${extra}</span></span>
            <span class="d-food-add">+</span>
          </button>`;
        const drawList = async () => {
          sheet.querySelectorAll("[data-tab]").forEach((b) => b.classList.toggle("on", !sheetState.q && b.dataset.tab === sheetState.tab));
          let html = "";
          if (sheetState.q) {
            const items = searchFoods(sheetState.q, "").slice(0, 60);
            html = items.length
              ? items.map((f) => foodRow(f, ` · ${escapeHtml(f.category)}`)).join("")
              : `<p class="muted" style="padding:8px 4px;">Nichts gefunden. Trag es mit „⚡ Nur Kalorien“ ein.</p>`;
          } else if (sheetState.tab === "recent") {
            const recent = await loadRecent();
            html = recent.length
              ? recent
                  .map((e) => {
                    const f = e.food_id && getFood(e.food_id);
                    return f
                      ? foodRow(f, ` · zuletzt ${fmt(e.amount, 1)} ${escapeHtml(e.unit || "g")}`)
                      : `<button type="button" class="sheet-item d-food" data-own="${e.id}"><span style="flex:1;min-width:0;">${escapeHtml(e.name)}<span class="lp-meta">eigene Angabe · ${fmt(e.kcal)} kcal</span></span><span class="d-food-add">+</span></button>`;
                  })
                  .join("")
              : `<p class="muted" style="padding:8px 4px;">Hier erscheinen deine zuletzt eingetragenen Lebensmittel. Such oben nach dem ersten.</p>`;
          } else if (sheetState.tab === "fav") {
            const favs = getFavs();
            html = FOOD_LIBRARY.filter((f) => favs.has(f.id)).map((f) => foodRow(f)).join("") || `<p class="muted" style="padding:8px 4px;">Noch keine Favoriten.</p>`;
          } else if (sheetState.tab === "drinks") {
            html = searchFoods("", "Getränke").map((f) => foodRow(f)).join("");
          } else {
            html = FOOD_CATEGORIES.map((c) => {
              const its = searchFoods("", c);
              return its.length ? `<div class="lp-sec">${escapeHtml(c)}</div>${its.map((f) => foodRow(f)).join("")}` : "";
            }).join("");
          }
          list.innerHTML = html;
          list.querySelectorAll("[data-food]").forEach((b) => b.addEventListener("click", () => openPortion(getFood(b.dataset.food), meal, () => openAddSheet(meal))));
          list.querySelectorAll("[data-own]").forEach((b) =>
            b.addEventListener("click", async () => {
              const e = state.recent.find((x) => x.id === b.dataset.own);
              const { name, kcal, protein, carbs, fat, amount, unit, grams } = e;
              b.disabled = true;
              if (await addEntries(meal, [{ food_id: null, name, kcal, protein, carbs, fat, amount, unit, grams }])) b.disabled = false;
            })
          );
        };
        sheet.querySelector("#a-search").addEventListener("input", (e) => {
          sheetState.q = e.target.value.trim();
          drawList();
        });
        sheet.querySelectorAll("[data-tab]").forEach((b) =>
          b.addEventListener("click", () => {
            sheetState.tab = b.dataset.tab;
            sheetState.q = "";
            sheet.querySelector("#a-search").value = "";
            drawList();
          })
        );
        sheet.querySelector("#a-kcal").addEventListener("click", () => openQuickKcal(meal));
        sheet.querySelector("#a-plan")?.addEventListener("click", () => openPlanMeals(meal, planMeals));
        sheet.querySelector("#a-prev").addEventListener("click", () => copyFromPrevDay(meal, close));
        sheet.querySelector("[data-close]").addEventListener("click", close);
        drawList();
      }
    );
  }

  function openPortion(food, meal, onBack) {
    if (!food) return;
    const drinkish = food.category === "Getränke";
    const base = drinkish ? "ml" : "g";
    const units = [];
    if (food.portion) units.push(["portion", `${food.portion.label} (${fmt(food.portion.grams)} ${base})`]);
    units.push(["g", drinkish ? "Milliliter" : "Gramm"]);
    const pName = food.portion ? food.portion.label.replace(/^\d+([.,]\d+)?\s*/, "") || "Portion" : "";
    const chips = food.portion ? [["portion", 0.5, `½ ${pName}`], ["portion", 1, `1 ${pName}`], ["portion", 2, `2 ${pName}`], ["g", 100, `100 ${base}`]] : [["g", 50, `50 ${base}`], ["g", 100, `100 ${base}`], ["g", 150, `150 ${base}`], ["g", 200, `200 ${base}`], ["g", 250, `250 ${base}`]];
    openSheet(
      `<div class="sheet-head"><span class="eyebrow">${escapeHtml(mealLabel(meal))} · ${escapeHtml(food.category)}</span><div class="sheet-title">${escapeHtml(food.name)}</div></div>
       <div style="display:flex;gap:10px;">
         <div class="field" style="flex:1;"><label>Menge</label><input id="p-amount" type="number" inputmode="decimal" min="0" step="any" value="${food.portion ? 1 : 100}" /></div>
         <div class="field" style="flex:1.5;"><label>Einheit</label><select id="p-unit">${units.map(([v, l]) => `<option value="${v}">${escapeHtml(l)}</option>`).join("")}</select></div>
       </div>
       <div class="pe-presets" style="margin:-4px 0 12px;">${chips.map(([u, a, l]) => `<button type="button" class="pe-preset" data-u="${u}" data-a="${a}">${l}</button>`).join("")}</div>
       <div class="card n-summary" id="p-result" style="margin-bottom:12px;"></div>
       <div class="btn-row">
         <button type="button" class="btn btn-secondary" id="p-back">← Zurück</button>
         <button type="button" class="btn btn-primary" id="p-add">Hinzufügen</button>
       </div>`,
      (sheet) => {
        const amountIn = sheet.querySelector("#p-amount");
        const unitIn = sheet.querySelector("#p-unit");
        const calc = () => {
          const e = entryFromFood(food, parseFloat(String(amountIn.value).replace(",", ".")) || 0, unitIn.value);
          sheet.querySelector("#p-result").innerHTML = `
            <div class="n-kcal"><span>${fmt(e.kcal)}</span> kcal <small class="muted">(${fmt(e.grams)} ${base})</small></div>
            <div class="n-macros">${MACROS.map(([k, label]) => `<div class="n-macro m-${k}"><div class="n-macro-label">${label}</div><div class="n-macro-val">${fmt(e[k], 1)} g</div></div>`).join("")}</div>`;
          return e;
        };
        sheet.querySelectorAll("[data-u]").forEach((b) =>
          b.addEventListener("click", () => {
            unitIn.value = b.dataset.u;
            amountIn.value = b.dataset.a;
            calc();
          })
        );
        amountIn.addEventListener("input", calc);
        unitIn.addEventListener("change", () => {
          amountIn.value = unitIn.value === "portion" ? 1 : food.portion ? food.portion.grams : 100;
          calc();
        });
        sheet.querySelector("#p-back").addEventListener("click", onBack);
        sheet.querySelector("#p-add").addEventListener("click", async () => {
          const e = calc();
          if (!e.grams) return helpers.toast("⚠️ Bitte eine Menge eingeben");
          sheet.querySelector("#p-add").disabled = true;
          if (await addEntries(meal, [e], `${food.name} eingetragen`)) onBack();
          else sheet.querySelector("#p-add").disabled = false;
        });
        calc();
        amountIn.select();
      }
    );
  }

  function openQuickKcal(meal, entry = null) {
    openSheet(
      `<div class="sheet-head"><span class="eyebrow">${escapeHtml(mealLabel(meal))}</span><div class="sheet-title">${entry ? "Eintrag bearbeiten" : "Kalorien eintragen"}</div></div>
       <div class="field"><label>Bezeichnung</label><input id="q-name" value="${escapeHtml(entry?.name || "")}" placeholder="z. B. Pizza beim Italiener" autocomplete="off" /></div>
       <div class="field"><label>Kalorien (kcal)</label><input id="q-kcal" type="number" inputmode="numeric" min="0" value="${entry ? Math.round(entry.kcal) : ""}" placeholder="z. B. 650" /></div>
       <div style="display:flex;gap:8px;">
         ${MACROS.map(([k, , s]) => `<div class="field" style="flex:1;"><label>${s} (g)</label><input id="q-${k}" type="number" inputmode="decimal" min="0" step="any" value="${entry && entry[k] ? round1(entry[k]) : ""}" placeholder="optional" /></div>`).join("")}
       </div>
       <div class="btn-row">
         <button type="button" class="btn btn-secondary" id="q-back">${entry ? "Abbrechen" : "← Zurück"}</button>
         <button type="button" class="btn btn-primary" id="q-save">${entry ? "Speichern" : "Hinzufügen"}</button>
       </div>`,
      (sheet, close) => {
        sheet.querySelector(entry ? "#q-name" : "#q-kcal").focus();
        sheet.querySelector("#q-back").addEventListener("click", () => (entry ? close() : openAddSheet(meal)));
        sheet.querySelector("#q-save").addEventListener("click", async () => {
          const kcal = parseFloat(sheet.querySelector("#q-kcal").value);
          if (!(kcal >= 0)) return helpers.toast("⚠️ Bitte die Kalorien eingeben");
          const row = {
            food_id: null,
            name: sheet.querySelector("#q-name").value.trim() || (meal === "drinks" ? "Getränk" : "Schnell eingetragen"),
            kcal: Math.round(kcal),
            protein: round1(sheet.querySelector("#q-protein").value),
            carbs: round1(sheet.querySelector("#q-carbs").value),
            fat: round1(sheet.querySelector("#q-fat").value),
            amount: null,
            unit: null,
            grams: null,
          };
          if (entry) {
            const { error } = await supabase.from("food_log").update(row).eq("id", entry.id);
            if (error) return showErrorToast(helpers, error);
            Object.assign(entry, row);
            close();
            draw();
          } else if (await addEntries(meal, [row])) close();
        });
      }
    );
  }

  function openPlanMeals(meal, planMeals) {
    openSheet(
      `<div class="sheet-head"><span class="eyebrow">Aus dem Ernährungsplan</span><div class="sheet-title">Mahlzeit übernehmen → ${escapeHtml(mealLabel(meal))}</div></div>
       <p class="sheet-hint">Alle Lebensmittel der Mahlzeit werden mit den Mengen aus dem Plan eingetragen. Einzelne Einträge kannst du danach anpassen.</p>
       ${planMeals
         .map(
           (m, i) => `<button type="button" class="sheet-item" data-pm="${i}"><span class="si-icon">📋</span><span style="flex:1;min-width:0;">${escapeHtml(m.name)}${m.dayName ? ` · ${escapeHtml(m.dayName)}` : ""}<span class="lp-meta">${m.items.length} Lebensmittel · ${fmt(m.total.kcal)} kcal</span></span></button>`
         )
         .join("")}
       <button type="button" class="btn btn-secondary" id="pm-back" style="margin-top:6px;">← Zurück</button>`,
      (sheet, close) => {
        sheet.querySelector("#pm-back").addEventListener("click", () => openAddSheet(meal));
        sheet.querySelectorAll("[data-pm]").forEach((b) =>
          b.addEventListener("click", async () => {
            const m = planMeals[Number(b.dataset.pm)];
            const rows = m.items
              .filter((it) => it.n && it.n.kcal !== null)
              .map((it) => ({
                food_id: it.food?.id || null,
                name: it.name,
                amount: it.amount !== null && it.amount !== undefined ? round1(it.amount) : null,
                unit: it.unit || null,
                grams: it.grams !== null ? round1(it.grams) : null,
                kcal: Math.round(it.n.kcal || 0),
                protein: round1(it.n.protein),
                carbs: round1(it.n.carbs),
                fat: round1(it.n.fat),
              }));
            if (!rows.length) return helpers.toast("⚠️ Diese Mahlzeit hat keine Nährwerte");
            if (await addEntries(meal, rows, `${m.name} übernommen (${rows.length})`)) close();
          })
        );
      }
    );
  }

  function openEntrySheet(entry) {
    if (!entry) return;
    const food = entry.food_id && getFood(entry.food_id);
    if (!food) return openEntryOwn(entry);
    const isPortion = food.portion && entry.unit === food.portion.label;
    const base = food.category === "Getränke" ? "ml" : "g";
    openSheet(
      `<div class="sheet-head"><span class="eyebrow">${escapeHtml(mealLabel(entry.meal))}</span><div class="sheet-title">${escapeHtml(entry.name)}</div></div>
       <div style="display:flex;gap:10px;">
         <div class="field" style="flex:1;"><label>Menge</label><input id="e-amount" type="number" inputmode="decimal" min="0" step="any" value="${isPortion ? entry.amount : entry.grams ?? entry.amount}" /></div>
         <div class="field" style="flex:1.5;"><label>Einheit</label><select id="e-unit">${food.portion ? `<option value="portion"${isPortion ? " selected" : ""}>${escapeHtml(food.portion.label)} (${fmt(food.portion.grams)} ${base})</option>` : ""}<option value="g"${isPortion ? "" : " selected"}>${base === "ml" ? "Milliliter" : "Gramm"}</option></select></div>
       </div>
       <div class="card n-summary" id="e-result" style="margin-bottom:10px;"></div>
       <label class="pe-label">Mahlzeit</label>
       <div class="pe-presets" style="margin-bottom:14px;">${MEALS.map((m) => `<button type="button" class="pe-preset${m.id === entry.meal ? " on" : ""}" data-move="${m.id}">${m.label}</button>`).join("")}</div>
       <div class="btn-row">
         <button type="button" class="btn btn-secondary d-del" id="e-del">🗑 Löschen</button>
         <button type="button" class="btn btn-primary" id="e-save">Speichern</button>
       </div>`,
      (sheet, close) => {
        let meal = entry.meal;
        const amountIn = sheet.querySelector("#e-amount");
        const unitIn = sheet.querySelector("#e-unit");
        const calc = () => {
          const e = entryFromFood(food, parseFloat(String(amountIn.value).replace(",", ".")) || 0, unitIn.value);
          sheet.querySelector("#e-result").innerHTML = `<div class="n-kcal"><span>${fmt(e.kcal)}</span> kcal <small class="muted">(${fmt(e.grams)} ${base})</small></div>
            <div class="n-macros">${MACROS.map(([k, label]) => `<div class="n-macro m-${k}"><div class="n-macro-label">${label}</div><div class="n-macro-val">${fmt(e[k], 1)} g</div></div>`).join("")}</div>`;
          return e;
        };
        amountIn.addEventListener("input", calc);
        unitIn.addEventListener("change", () => {
          amountIn.value = unitIn.value === "portion" ? 1 : food.portion.grams;
          calc();
        });
        sheet.querySelectorAll("[data-move]").forEach((b) =>
          b.addEventListener("click", () => {
            meal = b.dataset.move;
            sheet.querySelectorAll("[data-move]").forEach((x) => x.classList.toggle("on", x === b));
          })
        );
        sheet.querySelector("#e-save").addEventListener("click", async () => {
          const row = { ...calc(), meal };
          const { error } = await supabase.from("food_log").update(row).eq("id", entry.id);
          if (error) return showErrorToast(helpers, error);
          Object.assign(entry, row);
          close();
          draw();
        });
        sheet.querySelector("#e-del").addEventListener("click", () => deleteEntry(entry, close));
        calc();
      }
    );
  }

  function openEntryOwn(entry) {
    openQuickKcal(entry.meal, entry);
    // Löschen-Knopf ergänzen
    const sheet = document.querySelector(".sheet");
    const row = sheet?.querySelector(".btn-row");
    if (row) {
      const del = document.createElement("button");
      del.type = "button";
      del.className = "btn btn-ghost d-del";
      del.textContent = "🗑 Eintrag löschen";
      del.style.marginTop = "8px";
      del.addEventListener("click", () => deleteEntry(entry, closeSheet));
      row.after(del);
    }
  }

  async function deleteEntry(entry, close) {
    const { error } = await supabase.from("food_log").delete().eq("id", entry.id);
    if (error) return showErrorToast(helpers, error);
    state.day.entries = state.day.entries.filter((e) => e.id !== entry.id);
    close?.();
    helpers.toast("Eintrag gelöscht");
    draw();
  }

  function openMealMenu(meal) {
    const items = state.day.entries.filter((e) => e.meal === meal);
    openSheet(
      `<div class="sheet-head"><span class="eyebrow">${escapeHtml(dateLabel(state.date))}</span><div class="sheet-title">${escapeHtml(mealLabel(meal))}</div></div>
       <button type="button" class="sheet-item" data-a="add"><span class="si-icon">+</span>Lebensmittel hinzufügen</button>
       <button type="button" class="sheet-item" data-a="yesterday"><span class="si-icon">↺</span>Wie am Vortag eintragen</button>
       <button type="button" class="sheet-item danger" data-a="clear"><span class="si-icon">🗑</span>Alle ${items.length} Einträge löschen</button>
       <button type="button" class="btn btn-secondary" data-a="close" style="margin-top:6px;">Schließen</button>`,
      (sheet, close) => {
        sheet.querySelectorAll("[data-a]").forEach((b) =>
          b.addEventListener("click", async () => {
            const a = b.dataset.a;
            if (a === "close") return close();
            if (a === "add") return openAddSheet(meal);
            if (a === "yesterday") return copyFromPrevDay(meal, close);
            if (a === "clear") {
              if (!confirm(`Alle Einträge bei ${mealLabel(meal)} löschen?`)) return;
              const { error } = await supabase.from("food_log").delete().in("id", items.map((e) => e.id));
              if (error) return showErrorToast(helpers, error);
              state.day.entries = state.day.entries.filter((e) => e.meal !== meal);
              close();
              draw();
            }
          })
        );
      }
    );
  }

  async function copyFromPrevDay(meal, close) {
    const prev = shiftDate(state.date, -1);
    const { data, error } = await supabase.from("food_log").select("*").eq("log_date", prev).eq("meal", meal);
    if (error) return showErrorToast(helpers, error);
    if (!data?.length) return helpers.toast(`Am Vortag gab es bei ${mealLabel(meal)} keine Einträge`);
    const rows = data.map(({ food_id, name, amount, unit, grams, kcal, protein, carbs, fat }) => ({ food_id, name, amount, unit, grams, kcal, protein, carbs, fat }));
    if (await addEntries(meal, rows, `${rows.length} Einträge vom Vortag übernommen`)) close?.();
  }

  function openGoalsSheet() {
    const s = state.day.settings || {};
    const planGoals = state.day.plan ? goalsFrom(null, state.day.plan) : null;
    openSheet(
      `<div class="sheet-head"><span class="eyebrow">Ernährungstagebuch</span><div class="sheet-title">Tagesziele</div></div>
       <p class="sheet-hint">Leer lassen, um die Ziele deines aktiven Ernährungsplans zu verwenden.</p>
       <div class="field"><label>Kalorien (kcal)</label><input id="g-kcal" type="number" inputmode="numeric" min="0" value="${s.kcal_goal ?? ""}" placeholder="${planGoals?.kcal ? fmt(planGoals.kcal) + " (Plan)" : "z. B. 2500"}" /></div>
       <div style="display:flex;gap:8px;">
         <div class="field" style="flex:1;"><label>Eiweiß (g)</label><input id="g-protein" type="number" inputmode="numeric" min="0" value="${s.protein_goal ?? ""}" placeholder="${planGoals?.protein ? fmt(planGoals.protein) : ""}" /></div>
         <div class="field" style="flex:1;"><label>KH (g)</label><input id="g-carbs" type="number" inputmode="numeric" min="0" value="${s.carbs_goal ?? ""}" placeholder="${planGoals?.carbs ? fmt(planGoals.carbs) : ""}" /></div>
         <div class="field" style="flex:1;"><label>Fett (g)</label><input id="g-fat" type="number" inputmode="numeric" min="0" value="${s.fat_goal ?? ""}" placeholder="${planGoals?.fat ? fmt(planGoals.fat) : ""}" /></div>
       </div>
       <div class="field"><label>Wasser pro Tag (ml)</label><input id="g-water" type="number" inputmode="numeric" min="500" max="8000" step="250" value="${s.water_goal_ml ?? 2500}" /></div>
       <div class="btn-row">
         <button type="button" class="btn btn-secondary" data-close>Abbrechen</button>
         <button type="button" class="btn btn-primary" id="g-save">Speichern</button>
       </div>`,
      (sheet, close) => {
        sheet.querySelector("[data-close]").addEventListener("click", close);
        sheet.querySelector("#g-save").addEventListener("click", async () => {
          const num = (id) => {
            const v = parseInt(sheet.querySelector(id).value, 10);
            return Number.isFinite(v) && v > 0 ? v : null;
          };
          const row = {
            user_id: helpers.getUser()?.id,
            kcal_goal: num("#g-kcal"),
            protein_goal: num("#g-protein"),
            carbs_goal: num("#g-carbs"),
            fat_goal: num("#g-fat"),
            water_goal_ml: Math.min(8000, Math.max(500, num("#g-water") || 2500)),
            updated_at: new Date().toISOString(),
          };
          const { error } = await supabase.from("diary_settings").upsert(row, { onConflict: "user_id" });
          if (error) return showErrorToast(helpers, error);
          state.day.settings = row;
          state.day.goals = goalsFrom(row, state.day.plan);
          helpers.toast("Ziele gespeichert");
          close();
          draw();
        });
      }
    );
  }

  load();
}
