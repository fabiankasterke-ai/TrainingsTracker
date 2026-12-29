// ============================================================================
// ERNÄHRUNGSPLAN – gleiches Prinzip wie die Trainingspläne:
// Plan als JSON-Datei importieren, aktiven Plan auf der Startseite sehen,
// Details (Tage → Mahlzeiten → Lebensmittel) mit Kalorien & Makros ansehen.
// Gespeichert in Supabase-Tabelle `nutrition_plans` (siehe
// supabase/migrations/003_nutrition_plans.sql), der Plan selbst als JSON.
//
// Import-Format (alles außer planName + Mahlzeiten ist optional):
// {
//   "planName": "Ernährungsplan Aufbau",
//   "notes": "Allgemeine Hinweise",
//   "targets": { "kcal": 2800, "protein": 180, "carbs": 320, "fat": 80 },
//   "days": [                                  // oder direkt "meals": [...] für einen Tag
//     {
//       "name": "Trainingstag",
//       "targets": { ... },                    // optional, sonst die Plan-Ziele
//       "meals": [
//         {
//           "name": "Frühstück", "time": "07:00", "notes": "...",
//           "items": [
//             { "food": "Haferflocken", "amount": 80, "unit": "g" },
//             { "food": "Ei", "amount": 3, "unit": "Stück" },
//             { "food": "Mein Spezial-Shake", "amount": 1, "unit": "Portion",
//               "kcal": 320, "protein": 40, "carbs": 25, "fat": 6 }   // eigene Werte
//           ]
//         }
//       ]
//     }
//   ]
// }
// Fehlen kcal/Makros bei einem Lebensmittel, werden sie aus der Lebensmittel-
// Datenbank (js/food-library.js) berechnet – Name oder "foodId" genügt.
// ============================================================================
import { topBar, loadingSpinner, emptyState, escapeHtml, showErrorToast, openSheet } from "./ui.js";
import { FOOD_CATEGORIES, FOOD_LIBRARY, DEFAULT_FAVORITES, findFood, getFood, gramsFor, nutrientsFor, searchFoods } from "./food-library.js";
import { getFoodInfo } from "./nutrition-info.js";

const TABLE = "nutrition_plans";
const MACROS = [
  ["protein", "Eiweiß", "P"],
  ["carbs", "Kohlenhydrate", "KH"],
  ["fat", "Fett", "F"],
];

export const EXAMPLE_PLAN = {
  planName: "Beispiel – Aufbau",
  notes: "Viel trinken (3 l Wasser). Mahlzeiten-Zeiten sind Richtwerte.",
  targets: { kcal: 2800, protein: 180, carbs: 320, fat: 80 },
  days: [
    {
      name: "Trainingstag",
      meals: [
        { name: "Frühstück", time: "07:00", items: [
          { food: "Haferflocken", amount: 80, unit: "g" },
          { food: "Milch 1,5 %", amount: 250, unit: "ml" },
          { food: "Whey Protein", amount: 1, unit: "Scoop" },
          { food: "Banane", amount: 1, unit: "Stück" },
        ] },
        { name: "Mittagessen", time: "12:30", items: [
          { food: "Reis (roh)", amount: 100, unit: "g" },
          { food: "Hähnchenbrust", amount: 200, unit: "g" },
          { food: "Brokkoli", amount: 200, unit: "g" },
          { food: "Olivenöl", amount: 1, unit: "EL" },
        ] },
        { name: "Abendessen", time: "19:00", items: [
          { food: "Magerquark", amount: 250, unit: "g" },
          { food: "Heidelbeeren", amount: 125, unit: "g" },
          { food: "Mandeln", amount: 25, unit: "g" },
        ] },
      ],
    },
  ],
};

const isMissingTable = (err) =>
  !!err && (err.code === "42P01" || err.code === "PGRST205" || /nutrition_plans/.test(err.message || "") && /exist|find|schema/i.test(err.message || ""));

const fmt = (n, d = 0) => (n === null || n === undefined || Number.isNaN(n) ? "–" : Number(n).toLocaleString("de-DE", { maximumFractionDigits: d, minimumFractionDigits: 0 }));

// ---------------------------------------------------------------------------
// Plan-Daten auswerten (Nährwerte berechnen, Summen bilden)
// ---------------------------------------------------------------------------
export function validatePlanJson(data) {
  if (!data || typeof data !== "object" || Array.isArray(data)) return "Das JSON muss ein Objekt sein ({ … })";
  if (!data.planName || typeof data.planName !== "string") return 'Feld "planName" fehlt';
  const days = Array.isArray(data.days) ? data.days : Array.isArray(data.meals) ? [{ name: "Tagesplan", meals: data.meals }] : null;
  if (!days || !days.length) return 'Es fehlen "days" (oder "meals")';
  for (const [i, d] of days.entries()) {
    if (!Array.isArray(d.meals) || !d.meals.length) return `Tag ${i + 1}: keine "meals"`;
    for (const m of d.meals) {
      if (!m.name) return `Tag ${i + 1}: eine Mahlzeit hat keinen "name"`;
      if (m.items && !Array.isArray(m.items)) return `Mahlzeit „${m.name}“: "items" muss eine Liste sein`;
    }
  }
  return null;
}

function computeItem(it) {
  const name = it.food || it.name || "Lebensmittel";
  const food = (it.foodId && getFood(it.foodId)) || findFood(name);
  const amount = it.amount ?? (it.grams ?? null);
  const unit = it.unit || (it.grams !== undefined ? "g" : "g");
  const own = ["kcal", "protein", "carbs", "fat"].some((k) => typeof it[k] === "number");
  let n = null;
  let grams = null;
  if (own) {
    n = { kcal: it.kcal ?? null, protein: it.protein ?? 0, carbs: it.carbs ?? 0, fat: it.fat ?? 0 };
  } else if (food && amount !== null) {
    grams = gramsFor(amount, unit, food);
    n = nutrientsFor(food, grams);
  }
  return { name, amount, unit, note: it.note || it.notes || "", food, grams, n, source: own ? "own" : food ? "db" : "none" };
}

function sumN(list) {
  const t = { kcal: 0, protein: 0, carbs: 0, fat: 0 };
  let missing = 0;
  for (const x of list) {
    if (!x.n || x.n.kcal === null) {
      missing++;
      continue;
    }
    t.kcal += x.n.kcal || 0;
    t.protein += x.n.protein || 0;
    t.carbs += x.n.carbs || 0;
    t.fat += x.n.fat || 0;
  }
  return { ...t, missing };
}

export function evaluatePlan(data) {
  const days = Array.isArray(data.days) ? data.days : [{ name: "Tagesplan", meals: data.meals || [] }];
  return {
    name: data.planName,
    notes: data.notes || "",
    targets: data.targets || null,
    days: days.map((d) => {
      const meals = (d.meals || []).map((m) => {
        const items = (m.items || []).map(computeItem);
        return { name: m.name, time: m.time || "", notes: m.notes || "", items, total: sumN(items) };
      });
      const allItems = meals.flatMap((m) => m.items);
      return { name: d.name || "Tag", targets: d.targets || data.targets || null, notes: d.notes || "", meals, total: sumN(allItems) };
    }),
  };
}

// ---------------------------------------------------------------------------
// Startseiten-Widget
// ---------------------------------------------------------------------------
let widgetCache = null;
export async function renderNutritionWidget(container, helpers) {
  if (!container) return;
  const draw = (state) => {
    if (!container.isConnected) return;
    if (state.missing) {
      container.innerHTML = `
        <div class="widget nutri-widget" data-goto-nutrition>
          <div class="widget-label">Ernährungsplan</div>
          <p class="muted" style="margin:6px 0 0 0;font-size:13.5px;">Einmalige Einrichtung nötig – antippen für die Anleitung.</p>
        </div>`;
    } else if (!state.plan) {
      container.innerHTML = `
        <div class="widget nutri-widget" data-goto-nutrition>
          <div class="widget-label">Ernährungsplan</div>
          <div class="nutri-w-name">Noch kein Plan</div>
          <div class="nt-cta">⬆️ Ernährungsplan importieren</div>
        </div>`;
    } else {
      const ev = evaluatePlan(state.plan.data || {});
      const d0 = ev.days[0];
      const t = ev.targets || d0?.targets;
      const kcal = t?.kcal ?? d0?.total.kcal;
      const macro = (k) => (t && t[k] !== undefined ? t[k] : d0?.total[k]);
      container.innerHTML = `
        <div class="widget nutri-widget" data-goto-nutrition>
          <div class="widget-label">Ernährungsplan</div>
          <div class="nutri-w-name">${escapeHtml(state.plan.name)}</div>
          <div class="nutri-w-kcal"><span>${fmt(kcal)}</span> kcal${t ? " Ziel" : " / Tag"}</div>
          <div class="nutri-w-macros">
            ${MACROS.map(([k, , s]) => `<span class="macro-chip m-${k}">${s} ${fmt(macro(k))} g</span>`).join("")}
          </div>
          <div class="nt-cta">🍽 Plan ansehen</div>
        </div>`;
    }
    container.querySelector("[data-goto-nutrition]")?.addEventListener("click", () => helpers.push({ name: "nutrition" }));
  };
  if (widgetCache) draw(widgetCache);
  try {
    const { data, error } = await helpers.supabase.from(TABLE).select("*").order("created_at", { ascending: false });
    if (error) {
      widgetCache = isMissingTable(error) ? { missing: true } : { plan: null };
    } else {
      const plans = data || [];
      widgetCache = { plan: plans.find((p) => p.is_active) || plans[0] || null };
    }
  } catch {
    widgetCache = { plan: null };
  }
  draw(widgetCache);
}

// ---------------------------------------------------------------------------
// Ernährungsplan-Ansicht
// ---------------------------------------------------------------------------
export async function renderNutritionView(root, params, helpers) {
  root.innerHTML = topBar("Ernährung", "", { showBack: true, showLogout: true }) + loadingSpinner();
  const { supabase } = helpers;
  const { data, error } = await supabase.from(TABLE).select("*").order("created_at", { ascending: false });
  if (error) {
    if (isMissingTable(error)) return drawSetupHint(root);
    return showErrorToast(helpers, error);
  }
  const plans = data || [];
  widgetCache = { plan: plans.find((p) => p.is_active) || plans[0] || null };
  const state = { dayIdx: 0 };

  function draw() {
    const plan = plans.find((p) => p.id === params.planId) || plans.find((p) => p.is_active) || plans[0];
    if (!plan) {
      root.innerHTML =
        topBar("Ernährung", "Ernährungsplan", { showBack: true, showLogout: true }) +
        emptyState("🍽", "Noch kein Ernährungsplan. Erstelle dir in wenigen Schritten einen eigenen Plan – oder importiere eine Datei.") +
        `<button class="btn btn-primary" id="n-build">🧮 Plan selbst erstellen</button>
         <div class="spacer"></div>
         <button class="btn btn-secondary" id="n-import">⬆️ Ernährungsplan importieren</button>
         <div class="spacer"></div>
         <button class="btn btn-secondary" id="n-foods">🥗 Lebensmittel-Datenbank</button>
         <div class="spacer"></div>
         <button class="btn btn-ghost" id="n-example" style="width:100%;">Beispiel-Datei ansehen</button>`;
      wireCommon();
      return;
    }
    const ev = evaluatePlan(plan.data || {});
    if (state.dayIdx >= ev.days.length) state.dayIdx = 0;
    const day = ev.days[state.dayIdx];
    const t = day.targets;

    const bar = (val, target) => {
      if (!target) return "";
      const pct = Math.min(130, (val / target) * 100);
      return `<div class="n-bar"><span style="width:${Math.min(100, pct)}%"></span></div>`;
    };
    const summary = `
      <div class="card n-summary">
        <div class="n-sum-top">
          <div>
            <div class="widget-label">${t ? "Plan-Summe / Ziel" : "Plan-Summe"}</div>
            <div class="n-kcal"><span>${fmt(day.total.kcal)}</span>${t?.kcal ? ` / ${fmt(t.kcal)}` : ""} kcal</div>
          </div>
        </div>
        ${bar(day.total.kcal, t?.kcal)}
        <div class="n-macros">
          ${MACROS.map(
            ([k, label]) => `
            <div class="n-macro m-${k}">
              <div class="n-macro-label">${label}</div>
              <div class="n-macro-val">${fmt(day.total[k])}${t?.[k] ? `<span> / ${fmt(t[k])}</span>` : ""} g</div>
              ${bar(day.total[k], t?.[k])}
            </div>`
          ).join("")}
        </div>
        ${day.total.missing ? `<p class="n-hint">⚠️ ${day.total.missing} Lebensmittel ohne Nährwerte – bitte Werte in der Datei ergänzen oder Namen anpassen.</p>` : ""}
      </div>`;

    const meals = day.meals
      .map(
        (m) => `
      <div class="card n-meal">
        <div class="n-meal-head">
          <div>
            ${m.time ? `<span class="eyebrow">${escapeHtml(m.time)}</span>` : ""}
            <div class="n-meal-name">${escapeHtml(m.name)}</div>
          </div>
          <div class="n-meal-kcal">${fmt(m.total.kcal)} kcal</div>
        </div>
        ${m.items
          .map(
            (it) => `
          <div class="n-item">
            <div class="n-item-main">
              <div class="n-item-name">${it.food ? `<button type="button" class="info-btn sm" data-ninfo="${it.food.id}" aria-label="Info">i</button> ` : ""}${escapeHtml(it.name)}${it.source === "none" ? ' <span class="n-warn" title="Nicht in der Datenbank gefunden">?</span>' : ""}</div>
              <div class="n-item-meta">${it.amount !== null && it.amount !== undefined ? `${fmt(it.amount, 1)} ${escapeHtml(it.unit)}` : ""}${it.grams && !/^(g|ml)$/i.test(it.unit) ? ` · ${fmt(it.grams)} g` : ""}${it.note ? ` · ${escapeHtml(it.note)}` : ""}</div>
            </div>
            <div class="n-item-vals">
              <div>${it.n && it.n.kcal !== null ? fmt(it.n.kcal) + " kcal" : "–"}</div>
              ${it.n ? `<div class="n-item-macros">P ${fmt(it.n.protein)} · KH ${fmt(it.n.carbs)} · F ${fmt(it.n.fat)}</div>` : ""}
            </div>
          </div>`
          )
          .join("")}
        <div class="n-meal-foot">P ${fmt(m.total.protein)} g · KH ${fmt(m.total.carbs)} g · F ${fmt(m.total.fat)} g</div>
        ${m.notes ? `<p class="n-hint">${escapeHtml(m.notes)}</p>` : ""}
      </div>`
      )
      .join("");

    root.innerHTML =
      topBar("Ernährung", ev.name, { showBack: true, showLogout: true }) +
      `${ev.days.length > 1 ? `<div class="lib-chips">${ev.days.map((d, i) => `<button type="button" class="lib-chip${i === state.dayIdx ? " on" : ""}" data-day="${i}">${escapeHtml(d.name)}</button>`).join("")}</div>` : ""}
       ${summary}
       ${ev.notes || day.notes ? `<div class="exercise-note" style="cursor:default;"><span class="eyebrow">Hinweise</span>${escapeHtml([ev.notes, day.notes].filter(Boolean).join(" · "))}</div>` : ""}
       ${meals}
       <div class="spacer"></div>
       <button class="btn btn-primary" id="n-diary">📒 Ernährungstagebuch – heute eintragen</button>
       <div class="spacer"></div>
       <div class="widget-link-row">
         <button class="btn btn-secondary" id="n-manage">📋 Pläne (${plans.length})</button>
         <button class="btn btn-secondary" id="n-foods">🥗 Lebensmittel</button>
       </div>
       ${plan.data?.builder ? `<button class="btn btn-primary" id="n-edit">✎ Plan bearbeiten (Lebensmittel tauschen)</button><div class="spacer"></div>` : ""}
       <div class="widget-link-row">
         <button class="btn btn-secondary" id="n-build">🧮 Neuen Plan erstellen</button>
         <button class="btn btn-secondary" id="n-import">⬆️ Importieren</button>
       </div>
       <p class="muted" style="text-align:center;font-size:11.5px;margin-top:10px;">Nährwerte aus der Datei oder als Richtwerte aus der Lebensmittel-Datenbank berechnet.</p>
       <div class="spacer"></div>`;

    root.querySelectorAll("[data-day]").forEach((b) =>
      b.addEventListener("click", () => {
        state.dayIdx = +b.dataset.day;
        draw();
      })
    );
    root.querySelector("#n-manage")?.addEventListener("click", () => openManager(plan));
    root.querySelector("#n-diary")?.addEventListener("click", () => helpers.push({ name: "diary" }));
    root.querySelector("#n-edit")?.addEventListener("click", () => helpers.push({ name: "nutritionBuilder", params: { planId: plan.id } }));
    root.querySelectorAll("[data-ninfo]").forEach((b) => b.addEventListener("click", () => openFoodInfo(b.dataset.ninfo)));
    wireCommon();
  }

  function wireCommon() {
    root.querySelector("#n-import")?.addEventListener("click", () => helpers.push({ name: "nutritionImport" }));
    root.querySelector("#n-build")?.addEventListener("click", () => helpers.push({ name: "nutritionBuilder" }));
    root.querySelector("#n-foods")?.addEventListener("click", () => helpers.push({ name: "foods" }));
    root.querySelector("#n-example")?.addEventListener("click", showExample);
  }

  function openManager(current) {
    openSheet(
      `<div class="sheet-head"><span class="eyebrow">Ernährung</span><div class="sheet-title">Meine Ernährungspläne</div></div>
       ${plans
         .map(
           (p) => `
         <div class="sheet-item" style="cursor:default;">
           <button type="button" class="icon-btn" data-activate="${p.id}" style="color:${p.is_active ? "var(--gold-500)" : "var(--ink-muted)"}">${p.is_active ? "★" : "☆"}</button>
           <span style="flex:1;min-width:0;" data-open="${p.id}">${escapeHtml(p.name)}${p.id === current.id ? ' <span class="lp-meta">wird angezeigt</span>' : ""}</span>
           <button type="button" class="icon-btn" data-del="${p.id}">🗑</button>
         </div>`
         )
         .join("")}
       <button type="button" class="btn btn-secondary" data-close style="margin-top:4px;">Schließen</button>`,
      (sheet, close) => {
        sheet.querySelector("[data-close]").addEventListener("click", close);
        sheet.querySelectorAll("[data-open]").forEach((el) =>
          el.addEventListener("click", () => {
            close();
            params.planId = el.dataset.open;
            state.dayIdx = 0;
            draw();
          })
        );
        sheet.querySelectorAll("[data-activate]").forEach((el) =>
          el.addEventListener("click", async () => {
            const id = el.dataset.activate;
            const { error: e1 } = await supabase.from(TABLE).update({ is_active: false }).neq("id", id);
            const { error: e2 } = await supabase.from(TABLE).update({ is_active: true }).eq("id", id);
            if (e1 || e2) return showErrorToast(helpers, e1 || e2);
            plans.forEach((p) => (p.is_active = p.id === id));
            widgetCache = { plan: plans.find((p) => p.is_active) };
            helpers.toast("Als aktiver Ernährungsplan gesetzt");
            close();
            params.planId = id;
            draw();
          })
        );
        sheet.querySelectorAll("[data-del]").forEach((el) =>
          el.addEventListener("click", async () => {
            const p = plans.find((x) => x.id === el.dataset.del);
            if (!confirm(`Ernährungsplan „${p.name}“ wirklich löschen?`)) return;
            const { error: e } = await supabase.from(TABLE).delete().eq("id", p.id);
            if (e) return showErrorToast(helpers, e);
            plans.splice(plans.indexOf(p), 1);
            if (p.is_active && plans[0]) {
              await supabase.from(TABLE).update({ is_active: true }).eq("id", plans[0].id);
              plans[0].is_active = true;
            }
            widgetCache = { plan: plans.find((x) => x.is_active) || null };
            helpers.toast("Plan gelöscht");
            close();
            delete params.planId;
            draw();
          })
        );
      }
    );
  }

  draw();
}

export function openFoodInfo(id) {
  const info = getFoodInfo(id);
  if (!info) return;
  const f = info.food;
  openSheet(
    `<div class="sheet-head"><span class="eyebrow">${escapeHtml(f.category)}</span><div class="sheet-title">${escapeHtml(f.name)}</div></div>
     ${info.good.length ? `<div class="info-block good"><div class="info-h">👍 Warum gut</div>${info.good.map((t) => `<p>${escapeHtml(t)}</p>`).join("")}</div>` : ""}
     ${info.watch.length ? `<div class="info-block watch"><div class="info-h">⚠️ Worauf achten</div>${info.watch.map((t) => `<p>${escapeHtml(t)}</p>`).join("")}</div>` : ""}
     <div class="info-facts">
       <div><span>${fmt(f.per100.kcal)}</span>kcal</div>
       <div><span>${fmt(f.per100.protein, 1)} g</span>Eiweiß</div>
       <div><span>${fmt(f.per100.carbs, 1)} g</span>KH</div>
       <div><span>${fmt(f.per100.fat, 1)} g</span>Fett</div>
       ${info.fiber !== null && info.fiber !== undefined ? `<div><span>${fmt(info.fiber, 1)} g</span>Ballaststoffe</div>` : ""}
     </div>
     <p class="sheet-hint" style="margin-top:6px;">je 100 g${info.micros ? ` · Reich an: ${escapeHtml(info.micros)}` : ""}</p>
     <button type="button" class="btn btn-secondary" data-close>Schließen</button>`,
    (sheet, close) => sheet.querySelector("[data-close]").addEventListener("click", close)
  );
}

function showExample() {
  openSheet(
    `<div class="sheet-head"><span class="eyebrow">Import-Format</span><div class="sheet-title">Beispiel-Datei</div></div>
     <textarea readonly style="min-height:260px;font-family:ui-monospace,monospace;font-size:11.5px;">${escapeHtml(JSON.stringify(EXAMPLE_PLAN, null, 2))}</textarea>
     <p class="sheet-hint">Fehlen kcal/Makros, rechnet die App sie aus der Lebensmittel-Datenbank aus. Eigene Werte (kcal, protein, carbs, fat) haben Vorrang.</p>
     <button type="button" class="btn btn-secondary" data-close>Schließen</button>`,
    (sheet, close) => sheet.querySelector("[data-close]").addEventListener("click", close)
  );
}

function drawSetupHint(root) {
  root.innerHTML =
    topBar("Ernährung", "Einrichtung", { showBack: true, showLogout: true }) +
    `<div class="card">
       <h3 style="margin-bottom:8px;">Einmalige Einrichtung</h3>
       <p class="muted" style="font-size:14px;line-height:1.5;margin:0 0 10px 0;">Für Ernährungspläne braucht die Datenbank eine neue Tabelle. Öffne im Supabase-Dashboard den <b>SQL Editor</b>, füge den Inhalt von <code>supabase/migrations/003_nutrition_plans.sql</code> ein und klicke <b>Run</b>. Danach diese Seite neu öffnen.</p>
     </div>`;
}

// ---------------------------------------------------------------------------
// Import
// ---------------------------------------------------------------------------
export function renderNutritionImportView(root, params, helpers) {
  root.innerHTML =
    topBar("Ernährungsplan importieren", "JSON-Datei einlesen oder einfügen", { showBack: true, showLogout: true }) +
    `<div class="card">
      <div class="field">
        <label>JSON-Datei auswählen</label>
        <input type="file" id="ni-file" accept=".json,application/json" />
      </div>
      <div class="field">
        <label>…oder JSON-Text einfügen</label>
        <textarea id="ni-json" rows="10" placeholder='{"planName": "...", "days": [...]}' style="font-family:ui-monospace,monospace;font-size:12.5px;"></textarea>
      </div>
      <label style="display:flex;align-items:center;gap:8px;font-size:14px;margin-bottom:14px;">
        <input type="checkbox" id="ni-activate" checked style="width:auto;" />
        Als aktiven Ernährungsplan auf der Startseite zeigen
      </label>
      <div id="ni-preview" class="muted" style="font-size:13px;margin-bottom:10px;min-height:16px;"></div>
      <button class="btn btn-primary" id="ni-btn">⬆️ Ernährungsplan importieren</button>
    </div>
    <button class="btn btn-ghost" id="ni-example" style="width:100%;margin-top:6px;">Beispiel-Datei ansehen</button>`;

  const file = root.querySelector("#ni-file");
  const ta = root.querySelector("#ni-json");
  const preview = root.querySelector("#ni-preview");
  const btn = root.querySelector("#ni-btn");
  root.querySelector("#ni-example").addEventListener("click", showExample);

  const parse = () => {
    const text = ta.value.trim();
    if (!text) return { ok: false, error: "Bitte JSON-Datei wählen oder Text einfügen" };
    let data;
    try {
      data = JSON.parse(text);
    } catch (e) {
      return { ok: false, error: "Kein gültiges JSON: " + e.message };
    }
    const err = validatePlanJson(data);
    return err ? { ok: false, error: err } : { ok: true, data };
  };
  const update = () => {
    if (!ta.value.trim()) {
      preview.textContent = "";
      return;
    }
    const p = parse();
    if (!p.ok) {
      preview.textContent = "⚠️ " + p.error;
      preview.style.color = "var(--danger)";
      return;
    }
    const ev = evaluatePlan(p.data);
    const meals = ev.days.reduce((s, d) => s + d.meals.length, 0);
    const items = ev.days.reduce((s, d) => s + d.meals.reduce((x, m) => x + m.items.length, 0), 0);
    const unknown = ev.days.reduce((s, d) => s + d.total.missing, 0);
    preview.textContent = `✓ „${ev.name}“ · ${ev.days.length} Tag(e) · ${meals} Mahlzeiten · ${items} Lebensmittel · ca. ${fmt(ev.days[0].total.kcal)} kcal${unknown ? ` · ${unknown} ohne Nährwerte` : ""}`;
    preview.style.color = "var(--success)";
  };
  file.addEventListener("change", async () => {
    const f = file.files?.[0];
    if (!f) return;
    try {
      ta.value = await f.text();
    } catch {
      helpers.toast("⚠️ Datei konnte nicht gelesen werden");
    }
    update();
  });
  ta.addEventListener("input", update);

  btn.addEventListener("click", async () => {
    const p = parse();
    if (!p.ok) return helpers.toast("⚠️ " + p.error);
    btn.disabled = true;
    btn.textContent = "Importiert …";
    const { supabase } = helpers;
    const activate = root.querySelector("#ni-activate").checked;
    if (activate) {
      const { error: e1 } = await supabase.from(TABLE).update({ is_active: false }).eq("is_active", true);
      if (e1 && !isMissingTable(e1)) {
        btn.disabled = false;
        btn.textContent = "⬆️ Ernährungsplan importieren";
        return showErrorToast(helpers, e1);
      }
    }
    const { error } = await supabase.from(TABLE).insert({ name: p.data.planName, is_active: activate, data: p.data });
    if (error) {
      btn.disabled = false;
      btn.textContent = "⬆️ Ernährungsplan importieren";
      if (isMissingTable(error)) return helpers.toast("⚠️ Tabelle fehlt – bitte zuerst die SQL-Einrichtung ausführen");
      return showErrorToast(helpers, error);
    }
    widgetCache = null;
    helpers.toast(`✅ „${p.data.planName}“ importiert`);
    helpers.back();
  });
}

// ---------------------------------------------------------------------------
// Lebensmittel-Datenbank (Grundlage für den späteren Eigenbau)
// ---------------------------------------------------------------------------
const foodState = { q: "", cat: "" };
// Favoriten pro Gerät (vorausgewählt: DEFAULT_FAVORITES)
const FAV_KEY = "tt_food_favorites_v1";
function getFavs() {
  try {
    const raw = localStorage.getItem(FAV_KEY);
    return new Set(raw ? JSON.parse(raw) : DEFAULT_FAVORITES);
  } catch {
    return new Set(DEFAULT_FAVORITES);
  }
}
function toggleFav(id) {
  const f = getFavs();
  f.has(id) ? f.delete(id) : f.add(id);
  try {
    localStorage.setItem(FAV_KEY, JSON.stringify([...f]));
  } catch {
    /* ignorieren */
  }
  return f.has(id);
}
export function renderFoodsView(root, params, helpers) {
  root.innerHTML =
    topBar("Lebensmittel", `${FOOD_LIBRARY.length} Lebensmittel · Nährwerte je 100 g`, { showBack: true, showLogout: true }) +
    `<input class="lib-search" id="f-search" type="search" placeholder="Suchen, z. B. Quark, Reis, Lachs …" value="${escapeHtml(foodState.q)}" autocomplete="off" />
     <div class="lib-chips">
       <button type="button" class="lib-chip${foodState.cat ? "" : " on"}" data-cat="">Alle</button>
       <button type="button" class="lib-chip${foodState.cat === "__fav" ? " on" : ""}" data-cat="__fav">⭐ Favoriten</button>
       ${FOOD_CATEGORIES.map((c) => `<button type="button" class="lib-chip${foodState.cat === c ? " on" : ""}" data-cat="${escapeHtml(c)}">${escapeHtml(c)}</button>`).join("")}
     </div>
     <div id="f-list"></div>
     <p class="muted" style="text-align:center;font-size:11.5px;margin:12px 0 24px;">Richtwerte – einzelne Produkte können abweichen. Bald: eigene Mahlzeiten und Pläne daraus zusammenstellen.</p>`;

  const drawList = () => {
    const favs = getFavs();
    const favOnly = foodState.cat === "__fav";
    const items = searchFoods(foodState.q, favOnly ? "" : foodState.cat).filter((f) => !favOnly || favs.has(f.id));
    const list = root.querySelector("#f-list");
    const row = (f) => `
            <div class="list-item food-item" data-food="${f.id}">
              <button type="button" class="fav-btn${favs.has(f.id) ? " on" : ""}" data-fav="${f.id}" aria-label="Favorit">${favs.has(f.id) ? "★" : "☆"}</button>
              <div class="grow" style="min-width:0;">
                <div class="card-title">${escapeHtml(f.name)}</div>
                <div class="card-meta">P ${fmt(f.per100.protein, 1)} · KH ${fmt(f.per100.carbs, 1)} · F ${fmt(f.per100.fat, 1)} g</div>
              </div>
              <div class="food-kcal">${fmt(f.per100.kcal)}<span>kcal</span></div>
            </div>`;
    // Ohne Suche/Filter: Favoriten oben
    const favBlock =
      !foodState.q && !foodState.cat
        ? (() => {
            const fl = FOOD_LIBRARY.filter((f) => favs.has(f.id));
            return fl.length ? `<div class="section-pill">⭐ Favoriten</div>${fl.map(row).join("")}` : "";
          })()
        : "";
    list.innerHTML = items.length
      ? (favOnly ? `<div class="section-pill">⭐ Favoriten</div>${items.map(row).join("")}` : "") + favBlock + (favOnly ? "" : FOOD_CATEGORIES.map((c) => {
          const its = items.filter((f) => f.category === c);
          if (!its.length) return "";
          return `<div class="section-pill">${escapeHtml(c)}</div>${its
            .map(
              (f) => `
            <div class="list-item food-item" data-food="${f.id}">
              <button type="button" class="fav-btn${favs.has(f.id) ? " on" : ""}" data-fav="${f.id}" aria-label="Favorit">${favs.has(f.id) ? "★" : "☆"}</button>
              <div class="grow" style="min-width:0;">
                <div class="card-title">${escapeHtml(f.name)}</div>
                <div class="card-meta">P ${fmt(f.per100.protein, 1)} · KH ${fmt(f.per100.carbs, 1)} · F ${fmt(f.per100.fat, 1)} g</div>
              </div>
              <div class="food-kcal">${fmt(f.per100.kcal)}<span>kcal</span></div>
            </div>`
            )
            .join("")}`;
        }).join(""))
      : emptyState("🔍", favOnly ? "Noch keine Favoriten – tippe auf ☆ bei einem Lebensmittel." : "Kein Lebensmittel gefunden.");
    list.querySelectorAll("[data-fav]").forEach((el) =>
      el.addEventListener("click", (e) => {
        e.stopPropagation();
        toggleFav(el.dataset.fav);
        drawList();
      })
    );
    list.querySelectorAll("[data-food]").forEach((el) => el.addEventListener("click", () => openPortion(getFood(el.dataset.food))));
  };

  root.querySelector("#f-search").addEventListener("input", (e) => {
    foodState.q = e.target.value;
    drawList();
  });
  root.querySelectorAll("[data-cat]").forEach((b) =>
    b.addEventListener("click", () => {
      foodState.cat = b.dataset.cat;
      root.querySelectorAll("[data-cat]").forEach((x) => x.classList.toggle("on", x === b));
      drawList();
    })
  );
  drawList();
}

function openPortion(food) {
  if (!food) return;
  const units = [["g", "Gramm"]];
  if (food.portion) units.unshift(["portion", food.portion.label + ` (${food.portion.grams} g)`]);
  openSheet(
    `<div class="sheet-head"><span class="eyebrow">${escapeHtml(food.category)}</span><div class="sheet-title">${escapeHtml(food.name)}</div></div>
     <div style="display:flex;gap:10px;">
       <div class="field" style="flex:1;"><label>Menge</label><input id="p-amount" type="number" inputmode="decimal" min="0" step="any" value="${food.portion ? 1 : 100}" /></div>
       <div class="field" style="flex:1.4;"><label>Einheit</label><select id="p-unit">${units.map(([v, l]) => `<option value="${v}">${escapeHtml(l)}</option>`).join("")}</select></div>
     </div>
     <div class="card n-summary" id="p-result" style="margin-bottom:10px;"></div>
     <button type="button" class="btn btn-ghost btn-sm" id="p-info" style="margin-bottom:8px;">ⓘ Warum gut? Worauf achten?</button>
     <p class="sheet-hint">Je 100 g: ${fmt(food.per100.kcal)} kcal · P ${fmt(food.per100.protein, 1)} g · KH ${fmt(food.per100.carbs, 1)} g · F ${fmt(food.per100.fat, 1)} g</p>
     <button type="button" class="btn btn-secondary" data-close>Schließen</button>`,
    (sheet, close) => {
      const calc = () => {
        const a = parseFloat(sheet.querySelector("#p-amount").value) || 0;
        const u = sheet.querySelector("#p-unit").value;
        const g = u === "portion" ? a * food.portion.grams : a;
        const n = nutrientsFor(food, g);
        sheet.querySelector("#p-result").innerHTML = `
          <div class="n-kcal"><span>${fmt(n.kcal)}</span> kcal <small class="muted">(${fmt(g)} g)</small></div>
          <div class="n-macros">${MACROS.map(([k, label]) => `<div class="n-macro m-${k}"><div class="n-macro-label">${label}</div><div class="n-macro-val">${fmt(n[k], 1)} g</div></div>`).join("")}</div>`;
      };
      sheet.querySelector("#p-info").addEventListener("click", () => openFoodInfo(food.id));
      sheet.querySelector("#p-amount").addEventListener("input", calc);
      sheet.querySelector("#p-unit").addEventListener("change", calc);
      sheet.querySelector("[data-close]").addEventListener("click", close);
      calc();
    }
  );
}
