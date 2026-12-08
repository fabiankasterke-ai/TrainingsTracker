// ============================================================================
// ERNÄHRUNGSPLAN-BAUKASTEN – Rechenkern (ohne UI)
//  1) Kalorienbedarf (Mifflin-St-Jeor × Aktivität) + Ziel (Bulk/Cut/…)
//  2) Makros aus g/kg-Vorgaben (Protein, Fett) – Kohlenhydrate = Rest
//  3) Mahlzeiten-Anzahl (je Mahlzeit ca. 300–800 kcal)
//  4) Plan-Vorlagen (Bodybuilding, Vegetarisch, Classic, Individuell) und
//     ein kleiner Optimierer, der die Mengen je Mahlzeit auf die Makros abstimmt
//  5) Tausch-Vorschläge mit möglichst ähnlichen Nährwerten
// Orientierung: ISSN Position Stand Protein (2017), Helms et al. 2014 (Diät),
// Roberts et al. 2020 – siehe GOAL_PRESETS.
// ============================================================================
import { FOOD_LIBRARY, getFood, DEFAULT_FAVORITES } from "./food-library.js";

export const ACTIVITY_LEVELS = [
  { id: "low", label: "Wenig aktiv (Büro, 1–2× Training)", pal: 1.4 },
  { id: "moderate", label: "Mäßig aktiv (3–4× Training)", pal: 1.55 },
  { id: "active", label: "Aktiv (5–6× Training)", pal: 1.7 },
  { id: "very", label: "Sehr aktiv (tägl. Training + körperl. Job)", pal: 1.9 },
];

// Vorlagen für die Makro-Verteilung (Protein/Fett in g pro kg Körpergewicht,
// Kohlenhydrate = verbleibende Kalorien) und Kalorien-Anpassung zum Bedarf.
export const GOAL_PRESETS = {
  bulk: {
    label: "Bulk (Aufbau)",
    short: "Bulk",
    kcalFactor: 1.1,
    proteinPerKg: 2.0,
    fatPerKg: 1.2,
    text: "Kalorienüberschuss von ca. 10 %, viele Kohlenhydrate für Trainingsleistung, 2 g Protein und 1,2 g Fett pro kg.",
  },
  leanbulk: {
    label: "Lean Bulk",
    short: "Lean Bulk",
    kcalFactor: 1.05,
    proteinPerKg: 2.0,
    fatPerKg: 1.0,
    text: "Kleiner Überschuss (ca. 5 %) – langsamer, aber mit weniger Fettzunahme. Gut für Fortgeschrittene.",
  },
  maintain: {
    label: "Erhalt",
    short: "Erhalt",
    kcalFactor: 1.0,
    proteinPerKg: 1.8,
    fatPerKg: 1.0,
    text: "Kalorien auf Bedarf – Gewicht halten, Leistung und Muskeln erhalten.",
  },
  cut: {
    label: "Cut (Diät)",
    short: "Cut",
    kcalFactor: 0.8,
    proteinPerKg: 2.4,
    fatPerKg: 0.8,
    text: "Defizit von ca. 20 % (Ziel: 0,5–1 % Körpergewicht pro Woche), mehr Protein zum Muskelerhalt, weniger Kohlenhydrate.",
  },
  custom: {
    label: "Individuell",
    short: "Individuell",
    kcalFactor: 1.0,
    text: "Kalorien und Makros selbst einstellen (Prozent-Verteilung wie bei Yazio).",
  },
};

export const PLAN_STYLES = {
  bodybuilding: { label: "Bodybuilding", text: "Reis, Hähnchen & Pute mit Gemüse. Post-Workout: Reispudding mit Whey.", icon: "🍗" },
  vegetarian: { label: "Vegetarisch Bodybuilding", text: "Tofu, Eier, Skyr & Quark statt Fleisch – gleiche Struktur, viel Protein.", icon: "🥚" },
  classic: { label: "Classic", text: "Mehr Abwechslung: Kartoffeln, Nudeln, Brot. Post-Workout-Shake.", icon: "🍝" },
  custom: { label: "Individuell", text: "Startet mit deinen ⭐ Favoriten – danach beliebig austauschen.", icon: "⭐" },
};

export const EXCLUSIONS = [
  { id: "legumes", label: "Hülsenfrüchte (Bohnen, Linsen …)", test: (f) => f.category === "Hülsenfrüchte & Tofu" && !/tofu|tempeh|seitan|soja|edamame/.test(f.id) || /bohnen|linsen|kichererbsen|erbsen-gelb|hummus|falafel/.test(f.id) },
  { id: "fish", label: "Fisch & Meeresfrüchte", test: (f) => /lachs|thunfisch|kabeljau|seelachs|garnelen|forelle|makrele|hering|pangasius|tilapia|rotbarsch|scholle|zander|dorade|sardinen|matjes|fisch|surimi|tintenfisch|muscheln|sushi/.test(f.id) },
  { id: "pork", label: "Schweinefleisch", test: (f) => /schwein|salami|kochschinken|serrano|lachsschinken|bacon|mortadella|leberwurst|leberkaese|bratwurst|wiener|chorizo|hackepeter|gemischtes-hack/.test(f.id) },
  { id: "nuts", label: "Nüsse", test: (f) => f.category === "Nüsse & Samen" && !/samen|sesam|tahin|kerne|flohsamen|chia|lein|hanf/.test(f.id) },
  { id: "lactose", label: "Milchprodukte", test: (f) => f.category === "Milchprodukte & Eier" && !/^ei|eiklar|eigelb|ruehrei/.test(f.id) || /^(whey|casein|mehrkomponenten|clear-whey|weight-gainer)/.test(f.id) },
];

const MEAT_FISH = (f) => f.category === "Fleisch & Fisch";

// ---------------------------------------------------------------------------
// 1) Bedarf
// ---------------------------------------------------------------------------
export function calcBmr({ weight, height, age, sex }) {
  const w = +weight || 0;
  const h = +height || 178;
  const a = +age || 30;
  return 10 * w + 6.25 * h - 5 * a + (sex === "f" ? -161 : 5);
}
export function calcTdee(profile) {
  const pal = ACTIVITY_LEVELS.find((l) => l.id === profile.activity)?.pal || 1.55;
  return calcBmr(profile) * pal;
}
export const roundKcal = (k) => Math.round(k / 10) * 10;

// ---------------------------------------------------------------------------
// 2) Makros
// ---------------------------------------------------------------------------
export function macrosFor(kcal, goal, weight, custom) {
  const w = +weight || 75;
  if (goal === "custom") {
    const p = custom?.pPct ?? 30;
    const f = custom?.fPct ?? 25;
    const c = Math.max(0, 100 - p - f);
    return { kcal, protein: (kcal * p) / 100 / 4, fat: (kcal * f) / 100 / 9, carbs: (kcal * c) / 100 / 4, pct: { p, f, c } };
  }
  const g = GOAL_PRESETS[goal] || GOAL_PRESETS.maintain;
  let protein = g.proteinPerKg * w;
  let fat = g.fatPerKg * w;
  // Fett mind. 15 % / max. 35 % der Kalorien
  fat = Math.min(Math.max(fat, (kcal * 0.15) / 9), (kcal * 0.35) / 9);
  let carbs = (kcal - protein * 4 - fat * 9) / 4;
  if (carbs < 50) {
    // sehr niedrige Kalorien: Protein/Fett anteilig kürzen, mind. 50 g KH
    const scale = (kcal - 200) / (protein * 4 + fat * 9);
    protein *= scale;
    fat *= scale;
    carbs = 50;
  }
  const pct = { p: Math.round((protein * 400) / kcal), f: Math.round((fat * 900) / kcal) };
  pct.c = Math.max(0, 100 - pct.p - pct.f);
  return { kcal, protein, fat, carbs, pct };
}

// ---------------------------------------------------------------------------
// 3) Mahlzeiten
// ---------------------------------------------------------------------------
export const MEAL_MIN = 300;
export const MEAL_MAX = 800;
export function suggestMealCount(kcal) {
  let n = Math.ceil(kcal / MEAL_MAX);
  if (kcal / n > 700 && n < 6) n++;
  return Math.min(7, Math.max(3, n));
}
export function mealCountRange(kcal) {
  return { min: Math.max(2, Math.ceil(kcal / MEAL_MAX)), max: Math.max(3, Math.min(8, Math.floor(kcal / MEAL_MIN))) };
}

// ---------------------------------------------------------------------------
// Rollen: P = Proteinquelle, C = Kohlenhydrate, F = Fett, X = feste Beilage (Gemüse/Obst)
// ---------------------------------------------------------------------------
export function roleOf(food) {
  if (!food) return "X";
  if (food.category === "Gemüse" && food.id !== "avocado") return "X";
  const { kcal, protein, carbs, fat } = food.per100;
  if (!kcal) return "X";
  const p = (protein * 4) / kcal;
  const c = (carbs * 4) / kcal;
  const f = (fat * 9) / kcal;
  if (p >= 0.38) return "P";
  if (f >= 0.6) return "F";
  if (c >= 0.45) return "C";
  return p >= c && p >= f ? "P" : f >= c ? "F" : "C";
}
const SWAP_EXCLUDED_CATS = new Set(["Getränke", "Saucen & Gewürze", "Fertiggerichte & Fast Food", "Backwaren & Kuchen", "Gerichte (selbst gekocht)", "Sportnahrung"]);

export function allowedFood(food, settings) {
  if (!food) return false;
  if (settings?.style === "vegetarian" && MEAT_FISH(food)) return false;
  for (const ex of EXCLUSIONS) if (settings?.exclude?.includes(ex.id) && ex.test(food)) return false;
  return true;
}

// Rundung / Grenzen je Lebensmittel
function stepFor(food) {
  if (food.id === "ei" || food.id === "ei-gekocht") return food.portion?.grams || 60;
  if (/^(banane|apfel|birne|orange|kiwi)$/.test(food.id)) return food.portion?.grams || 100;
  if (food.id === "reiswaffeln" || food.id === "maiswaffeln") return 8;
  if (food.category === "Fette & Öle") return 5;
  return 5;
}
function maxFor(food) {
  const id = food.id;
  if (food.category === "Supplements" || food.category === "Sportnahrung") return 80;
  if (food.category === "Fette & Öle") return 30;
  if (food.category === "Nüsse & Samen") return 60;
  if (id === "ei") return 360;
  if (/reis-roh|nudeln-roh|basmati|haferflocken|couscous|bulgur|quinoa|vollkornnudeln|jasminreis/.test(id)) return 220;
  if (food.category === "Fleisch & Fisch" || /tofu|seitan|tempeh/.test(id)) return 350;
  if (/quark|skyr|huettenkaese|joghurt/.test(id)) return 500;
  if (/milchreis|griesbrei|pudding/.test(id)) return 400;
  if (food.category === "Obst") return 300;
  return 450;
}
export const roundTo = (g, food) => {
  const st = stepFor(food);
  return Math.max(0, Math.round(g / st) * st);
};

// ---------------------------------------------------------------------------
// 4) Vorlagen
// ---------------------------------------------------------------------------
// Jede Mahlzeit: Name + Zutaten mit Rolle. Feste Mengen (fixed) bleiben gleich.
const T = {
  bodybuilding: [
    { key: "breakfast", name: "Frühstück", items: [["haferflocken", "C"], ["whey", "P"], ["beeren-tk", "X", 100], ["erdnussmus", "F"]] },
    { key: "lunch", name: "Mittagessen", items: [["reis-roh", "C"], ["haehnchenbrust", "P"], ["brokkoli", "X", 200], ["olivenoel", "F"]] },
    { key: "pwo", name: "Post-Workout", pwo: true, items: [["milchreis-fertig", "C"], ["whey", "P"]] },
    { key: "dinner", name: "Abendessen", items: [["basmati-roh", "C"], ["putenhack", "P"], ["gemuesemix-tk", "X", 200], ["olivenoel", "F"]] },
    { key: "snack", name: "Snack", items: [["reiswaffeln", "C"], ["magerquark", "P"], ["mandeln", "F"]] },
    { key: "late", name: "Spätmahlzeit", items: [["haehnchenbrust", "P"], ["suesskartoffel", "C"], ["zucchini", "X", 150], ["olivenoel", "F"]] },
    { key: "night", name: "Vor dem Schlafen", items: [["magerquark", "P"], ["beeren-tk", "X", 100], ["walnuesse", "F"]] },
  ],
  vegetarian: [
    { key: "breakfast", name: "Frühstück", items: [["haferflocken", "C"], ["skyr", "P"], ["beeren-tk", "X", 100], ["erdnussmus", "F"]] },
    { key: "lunch", name: "Mittagessen", items: [["reis-roh", "C"], ["tofu", "P"], ["brokkoli", "X", 200], ["olivenoel", "F"]] },
    { key: "pwo", name: "Post-Workout", pwo: true, items: [["milchreis-fertig", "C"], ["whey", "P"]] },
    { key: "dinner", name: "Abendessen", items: [["suesskartoffel", "C"], ["ei", "P"], ["paprika", "X", 150], ["feta", "F"]] },
    { key: "snack", name: "Snack", items: [["reiswaffeln", "C"], ["huettenkaese", "P"], ["mandeln", "F"]] },
    { key: "late", name: "Spätmahlzeit", items: [["vollkornnudeln-roh", "C"], ["raeuchertofu", "P"], ["tomaten-passiert", "X", 150], ["olivenoel", "F"]] },
    { key: "night", name: "Vor dem Schlafen", items: [["magerquark", "P"], ["beeren-tk", "X", 100], ["walnuesse", "F"]] },
  ],
  classic: [
    { key: "breakfast", name: "Frühstück", items: [["vollkornbrot", "C"], ["ei", "P"], ["tomate", "X", 100], ["butter", "F"]] },
    { key: "lunch", name: "Mittagessen", items: [["nudeln-roh", "C"], ["putenhack", "P"], ["tomaten-passiert", "X", 150], ["olivenoel", "F"]] },
    { key: "pwo", name: "Post-Workout-Shake", pwo: true, items: [["banane", "C"], ["whey", "P"], ["milch-15", "X", 300]] },
    { key: "dinner", name: "Abendessen", items: [["kartoffeln", "C"], ["lachs", "P"], ["brokkoli", "X", 200], ["olivenoel", "F"]] },
    { key: "snack", name: "Snack", items: [["muesli", "C"], ["skyr", "P"], ["walnuesse", "F"]] },
    { key: "late", name: "Spätmahlzeit", items: [["wraps", "C"], ["haehnchenbrust", "P"], ["salat", "X", 80], ["frischkaese-light", "F"]] },
    { key: "night", name: "Vor dem Schlafen", items: [["huettenkaese", "P"], ["apfel", "C"], ["mandeln", "F"]] },
  ],
};

const MEAL_TIMES = ["07:00", "10:00", "13:00", "16:00", "19:00", "21:00", "22:30", "23:30"];

// Für "Individuell": Vorlage aus den Favoriten zusammenstellen
function customTemplate(settings) {
  const favs = (settings.favorites?.length ? settings.favorites : DEFAULT_FAVORITES).map(getFood).filter((f) => f && allowedFood(f, settings));
  const pick = (role, i, fallback) => {
    const list = favs.filter((f) => roleOf(f) === role && !SWAP_EXCLUDED_CATS.has(f.category));
    return list.length ? list[i % list.length].id : fallback;
  };
  const vegs = favs.filter((f) => roleOf(f) === "X");
  const names = ["Frühstück", "Mittagessen", "Post-Workout", "Abendessen", "Snack", "Spätmahlzeit", "Vor dem Schlafen"];
  return names.map((name, i) => ({
    key: ["breakfast", "lunch", "pwo", "dinner", "snack", "late", "night"][i],
    name,
    pwo: i === 2,
    items: [
      [pick("C", i, "reis-roh"), "C"],
      [pick("P", i, "haehnchenbrust"), "P"],
      ...(i === 2 ? [] : [[(vegs[i % Math.max(1, vegs.length)] || getFood("brokkoli")).id, "X", 150]]),
      ...(i === 2 ? [] : [[pick("F", i, "olivenoel"), "F"]]),
    ],
  }));
}

function chooseSlots(template, n, withPwo) {
  const order = ["breakfast", "lunch", "pwo", "dinner", "snack", "late", "night"];
  let keys = order.filter((k) => withPwo || k !== "pwo");
  if (n <= 3) keys = ["breakfast", "lunch", "dinner"];
  const chosen = keys.slice(0, n);
  // bei vielen Mahlzeiten Vorlagen wiederholen
  while (chosen.length < n) chosen.push(keys[(chosen.length - 1) % keys.length]);
  // chronologisch: Frühstück, Snack?, Mittag, PWO, Abend, Spät, Nacht
  const chrono = ["breakfast", "snack", "lunch", "pwo", "late", "dinner", "night"];
  chosen.sort((a, b) => chrono.indexOf(a) - chrono.indexOf(b));
  return chosen.map((k) => template.find((m) => m.key === k));
}

// Makro-Ziele je Mahlzeit (Post-Workout: mehr KH, kaum Fett)
function mealTargets(total, slots) {
  const wC = slots.map((s) => (s.pwo ? 1.35 : s.key === "night" ? 0.4 : 1));
  const wF = slots.map((s) => (s.pwo ? 0.15 : s.key === "night" ? 1.2 : 1));
  const wP = slots.map(() => 1);
  const norm = (w) => {
    const sum = w.reduce((a, b) => a + b, 0);
    return w.map((x) => x / sum);
  };
  const [nC, nF, nP] = [norm(wC), norm(wF), norm(wP)];
  return slots.map((_, i) => ({ protein: total.protein * nP[i], carbs: total.carbs * nC[i], fat: total.fat * nF[i] }));
}

// ---------------------------------------------------------------------------
// Optimierer: Mengen der variablen Zutaten so wählen, dass P/KH/F der Mahlzeit
// möglichst genau getroffen werden (gewichtete kleinste Quadrate, ≥ 0).
// ---------------------------------------------------------------------------
const W = [4, 4, 9]; // Gewichtung nach kcal je g (Protein, KH, Fett)
function solveMeal(items, target) {
  const vars = items.filter((it) => !it.fixed);
  const fixedSum = [0, 0, 0];
  for (const it of items.filter((x) => x.fixed)) {
    const f = getFood(it.foodId);
    fixedSum[0] += (f.per100.protein * it.grams) / 100;
    fixedSum[1] += (f.per100.carbs * it.grams) / 100;
    fixedSum[2] += (f.per100.fat * it.grams) / 100;
  }
  const b = [target.protein - fixedSum[0], target.carbs - fixedSum[1], target.fat - fixedSum[2]].map((v, i) => v * W[i]);
  let active = vars.map((_, i) => i);
  let x = new Array(vars.length).fill(0);
  for (let iter = 0; iter < vars.length + 1; iter++) {
    // Normalengleichungen (AᵀA + λI) x = Aᵀb für aktive Variablen
    const A = [0, 1, 2].map((r) => active.map((j) => {
      const f = getFood(vars[j].foodId).per100;
      return ([f.protein, f.carbs, f.fat][r] / 100) * W[r];
    }));
    const k = active.length;
    if (!k) break;
    const M = Array.from({ length: k }, (_, i) => Array.from({ length: k }, (_, j) => A.reduce((s, row) => s + row[i] * row[j], 0) + (i === j ? 1e-4 : 0)));
    const v = Array.from({ length: k }, (_, i) => A.reduce((s, row, r) => s + row[i] * b[r], 0));
    const sol = gauss(M, v);
    const neg = sol.findIndex((val) => val < 0);
    x = new Array(vars.length).fill(0);
    active.forEach((j, i) => (x[j] = Math.max(0, sol[i])));
    if (neg === -1) break;
    // negativste Variable entfernen und neu lösen
    let worst = 0;
    sol.forEach((val, i) => {
      if (val < sol[worst]) worst = i;
    });
    active = active.filter((_, i) => i !== worst);
  }
  vars.forEach((it, j) => {
    const f = getFood(it.foodId);
    it.grams = Math.min(maxFor(f), roundTo(x[j], f));
  });
  return items.filter((it) => it.fixed || it.grams > 0);
}

function gauss(M, v) {
  const n = v.length;
  const a = M.map((row, i) => [...row, v[i]]);
  for (let c = 0; c < n; c++) {
    let p = c;
    for (let r = c + 1; r < n; r++) if (Math.abs(a[r][c]) > Math.abs(a[p][c])) p = r;
    [a[c], a[p]] = [a[p], a[c]];
    if (Math.abs(a[c][c]) < 1e-12) continue;
    for (let r = 0; r < n; r++) {
      if (r === c) continue;
      const k = a[r][c] / a[c][c];
      for (let cc = c; cc <= n; cc++) a[r][cc] -= k * a[c][cc];
    }
  }
  return a.map((row, i) => (Math.abs(row[i]) < 1e-12 ? 0 : row[n] / row[i]));
}

// ---------------------------------------------------------------------------
// Plan erzeugen
// ---------------------------------------------------------------------------
export function buildPlan(settings) {
  const total = settings.macros;
  let template = settings.style === "custom" ? customTemplate(settings) : T[settings.style] || T.bodybuilding;
  // Ausschlüsse: verbotene Zutaten durch beste erlaubte Alternative ersetzen
  template = template.map((m) => ({
    ...m,
    items: m.items.map(([id, role, fixed]) => {
      const f = getFood(id);
      if (allowedFood(f, settings)) return [id, role, fixed];
      const alt = swapCandidates({ foodId: id, grams: 100, role }, settings, { limit: 1 })[0];
      return alt ? [alt.food.id, role, fixed] : null;
    }).filter(Boolean),
  }));
  const slots = chooseSlots(template, settings.mealCount, settings.pwo !== false);
  const targets = mealTargets(total, slots);
  const meals = slots.map((slot, i) => {
    const items = slot.items.map(([foodId, role, fixed]) => ({ foodId, role, fixed: fixed !== undefined, grams: fixed || 0 }));
    return { name: slot.name, key: slot.key, time: MEAL_TIMES[i] || "", pwo: !!slot.pwo, target: targets[i], items: solveMeal(items, targets[i]) };
  });
  // gleiche Mahlzeitnamen durchnummerieren
  const seen = {};
  meals.forEach((m) => {
    seen[m.name] = (seen[m.name] || 0) + 1;
    if (meals.filter((x) => x.name === m.name).length > 1) m.name = `${m.name} ${seen[m.name]}`;
  });
  return { meals };
}

// Mahlzeit nach Änderung neu abstimmen (z. B. nach Tausch – nur nicht gesperrte Mengen)
export function rebalanceMeal(meal) {
  const items = meal.items.map((it) => ({ ...it, fixed: it.fixed || it.locked }));
  const solved = solveMeal(items, meal.target);
  meal.items = solved.map((it) => ({ ...it, fixed: meal.items.find((o) => o.foodId === it.foodId)?.fixed || false }));
  return meal;
}

// ---------------------------------------------------------------------------
// Nährwerte
// ---------------------------------------------------------------------------
export function itemNutrients(item) {
  const f = getFood(item.foodId);
  if (!f) return { kcal: 0, protein: 0, carbs: 0, fat: 0 };
  const k = item.grams / 100;
  return { kcal: f.per100.kcal * k, protein: f.per100.protein * k, carbs: f.per100.carbs * k, fat: f.per100.fat * k };
}
export function sumItems(items) {
  return items.reduce(
    (s, it) => {
      const n = itemNutrients(it);
      s.kcal += n.kcal;
      s.protein += n.protein;
      s.carbs += n.carbs;
      s.fat += n.fat;
      return s;
    },
    { kcal: 0, protein: 0, carbs: 0, fat: 0 }
  );
}

// ---------------------------------------------------------------------------
// 5) Tausch-Vorschläge: Alternativen gleicher Rolle; Menge so, dass der
// Hauptnährstoff der Rolle gleich bleibt (P → Eiweiß, C → KH, F → Fett,
// X → gleiches Gewicht bei Gemüse/Obst). Sortiert nach Gesamtabweichung.
// ---------------------------------------------------------------------------
export function swapCandidates(item, settings, { limit = 15, query = "" } = {}) {
  const cur = getFood(item.foodId);
  const role = item.role || roleOf(cur);
  const base = itemNutrients(item);
  const q = query.trim().toLowerCase();
  const out = [];
  for (const f of FOOD_LIBRARY) {
    if (f.id === item.foodId || !allowedFood(f, settings)) continue;
    if (q) {
      if (!f.name.toLowerCase().includes(q)) continue;
    } else {
      if (SWAP_EXCLUDED_CATS.has(f.category)) continue;
      if ((f.category === "Supplements" || f.category === "Sportnahrung") && cur?.category !== f.category) continue;
      if (roleOf(f) !== role) continue;
      if (role === "X" && cur && (cur.category === "Gemüse") !== (f.category === "Gemüse")) continue;
    }
    let grams;
    const p = f.per100;
    if (role === "P") grams = p.protein > 0 ? (base.protein / p.protein) * 100 : 0;
    else if (role === "C") grams = p.carbs > 0 ? (base.carbs / p.carbs) * 100 : 0;
    else if (role === "F") grams = p.fat > 0 ? (base.fat / p.fat) * 100 : 0;
    else grams = cur?.category === f.category ? item.grams : p.kcal > 0 ? (base.kcal / p.kcal) * 100 : item.grams;
    if (!grams || !isFinite(grams)) continue;
    // unrealistische Mengen (z. B. 600 g Obst statt Reis) nicht vorschlagen
    if (!q && grams > maxFor(f)) continue;
    // Kohlenhydrat-Beilagen: bei gleicher Art bleiben (Getreide ↔ Getreide, Obst ↔ Obst)
    if (!q && role === "C" && cur && (cur.category === "Obst") !== (f.category === "Obst")) continue;
    grams = Math.max(stepFor(f), roundTo(grams, f));
    const n = itemNutrients({ foodId: f.id, grams });
    const delta = { kcal: n.kcal - base.kcal, protein: n.protein - base.protein, carbs: n.carbs - base.carbs, fat: n.fat - base.fat };
    const score = Math.abs(delta.protein) * 4 + Math.abs(delta.carbs) * 4 + Math.abs(delta.fat) * 9 + (cur && f.category !== cur.category ? 8 : 0);
    out.push({ food: f, grams, n, delta, score });
  }
  out.sort((a, b) => a.score - b.score);
  return out.slice(0, limit);
}

// Anzeige "≈ 3 Stück" für zählbare Lebensmittel
export function countHint(food, grams) {
  if (!food?.portion) return "";
  if (!/^(ei|ei-gekocht|banane|apfel|birne|orange|kiwi|reiswaffeln|maiswaffeln|vollkornbrot|mischbrot|toast|vollkorntoast|broetchen|vollkornbroetchen|wraps|vollkornwrap|eiklar)$/.test(food.id)) return "";
  const n = grams / food.portion.grams;
  if (n < 0.75) return "";
  const r = Math.round(n * 2) / 2;
  return `≈ ${String(r).replace(".", ",")} × ${food.portion.label.replace(/^1 /, "")}`;
}
