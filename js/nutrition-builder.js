// ============================================================================
// ERNÄHRUNGSPLAN SELBST ERSTELLEN – Assistent in 5 Schritten
//  1 Deine Daten · 2 Ziel & Makros · 3 Mahlzeiten · 4 Plan-Stil · 5 Dein Plan
// Ergebnis wird als normaler Ernährungsplan (Tabelle nutrition_plans) gespeichert,
// inkl. der Einstellungen unter data.builder → später weiter bearbeitbar.
// ============================================================================
import { topBar, loadingSpinner, escapeHtml, showErrorToast, openSheet } from "./ui.js";
import { getFood, FOOD_LIBRARY } from "./food-library.js";
import { getFoodInfo } from "./nutrition-info.js";
import {
  ACTIVITY_LEVELS, GOAL_PRESETS, PLAN_STYLES, EXCLUSIONS, MEAL_MIN, MEAL_MAX,
  calcBmr, calcTdee, roundKcal, macrosFor, suggestMealCount, mealCountRange,
  buildPlan, rebalanceMeal, itemNutrients, sumItems, swapCandidates, roleOf, countHint, allowedFood,
} from "./meal-builder.js";

const TABLE = "nutrition_plans";
const PROFILE_KEY = "tt_builder_profile_v1";
const fmt = (n, d = 0) => Number(n || 0).toLocaleString("de-DE", { maximumFractionDigits: d });
const sign = (n, d = 1) => {
  const r = Math.round(n * 10 ** d) / 10 ** d;
  return (r > 0 ? "+" : r < 0 ? "−" : "±") + Math.abs(r).toLocaleString("de-DE", { maximumFractionDigits: d });
};
const dcls = (n) => (Math.abs(n) < 0.5 ? "d-zero" : n > 0 ? "d-pos" : "d-neg");
const ROLE_LABEL = { P: "Eiweiß", C: "Kohlenhydrate", F: "Fett", X: "Beilage" };

function loadProfile() {
  try {
    return JSON.parse(localStorage.getItem(PROFILE_KEY) || "null");
  } catch {
    return null;
  }
}
function saveProfile(p) {
  try {
    localStorage.setItem(PROFILE_KEY, JSON.stringify(p));
  } catch {
    /* ignorieren */
  }
}

export async function renderNutritionBuilderView(root, params, helpers) {
  const { supabase } = helpers;
  let existing = null;
  const st = {
    step: 1,
    profile: { weight: "", height: "", age: "", sex: "m", activity: "moderate", ...(loadProfile() || {}) },
    exclude: [],
    goal: "bulk",
    adjust: 0, // Prozent-Anpassung der Kalorien
    manualKcal: null,
    custom: { pPct: 30, fPct: 25 },
    mealCount: null,
    pwo: true,
    style: "bodybuilding",
    plan: null,
    name: "",
  };
  if (st.profile.exclude) st.exclude = st.profile.exclude;

  if (params.planId) {
    root.innerHTML = topBar("Ernährungsplan", "Lädt …", { showBack: true }) + loadingSpinner();
    const { data, error } = await supabase.from(TABLE).select("*").eq("id", params.planId).maybeSingle();
    if (error) return showErrorToast(helpers, error);
    existing = data;
    const b = data?.data?.builder;
    if (b) {
      Object.assign(st, { ...b, step: 5, name: data.name, plan: { meals: b.meals } });
    }
  }

  // ---------- abgeleitete Werte ----------
  const tdee = () => calcTdee(st.profile);
  const baseKcal = () => roundKcal(tdee() * (GOAL_PRESETS[st.goal]?.kcalFactor || 1));
  const kcal = () => st.manualKcal ?? roundKcal(baseKcal() * (1 + st.adjust / 100));
  const macros = () => macrosFor(kcal(), st.goal, st.profile.weight, st.custom);
  const meals = () => st.mealCount ?? suggestMealCount(kcal());

  const head = (title, sub) =>
    topBar("Plan erstellen", sub, { showBack: true, showLogout: false }) +
    `<div class="nb-steps">${[1, 2, 3, 4, 5].map((i) => `<span class="${i === st.step ? "on" : i < st.step ? "done" : ""}"></span>`).join("")}</div>
     <h2 class="nb-title">${title}</h2>`;
  const nav = (nextLabel = "Weiter", disabled = false) => `
    <div class="nb-nav">
      ${st.step > 1 ? `<button class="btn btn-secondary" id="nb-prev">Zurück</button>` : ""}
      <button class="btn btn-primary" id="nb-next" ${disabled ? "disabled" : ""}>${nextLabel}</button>
    </div>`;
  const wireNav = (onNext) => {
    root.querySelector("#nb-prev")?.addEventListener("click", () => {
      st.step--;
      draw();
    });
    root.querySelector("#nb-next")?.addEventListener("click", onNext);
  };

  function draw() {
    window.scrollTo?.(0, 0);
    ({ 1: step1, 2: step2, 3: step3, 4: step4, 5: step5 })[st.step]();
  }

  // ---------- Schritt 1: Daten ----------
  function step1() {
    const p = st.profile;
    root.innerHTML =
      head("Deine Daten", "Schritt 1 von 5") +
      `<div class="card">
        <div class="nb-grid">
          <div class="field"><label>Gewicht (kg) *</label><input id="p-weight" type="number" inputmode="decimal" min="30" max="250" step="0.1" value="${escapeHtml(p.weight)}" placeholder="z. B. 80" /></div>
          <div class="field"><label>Größe (cm)</label><input id="p-height" type="number" inputmode="numeric" min="120" max="230" value="${escapeHtml(p.height)}" placeholder="z. B. 180" /></div>
          <div class="field"><label>Alter</label><input id="p-age" type="number" inputmode="numeric" min="14" max="99" value="${escapeHtml(p.age)}" placeholder="z. B. 28" /></div>
          <div class="field"><label>Geschlecht</label><select id="p-sex"><option value="m"${p.sex === "m" ? " selected" : ""}>männlich</option><option value="f"${p.sex === "f" ? " selected" : ""}>weiblich</option></select></div>
        </div>
        <div class="field"><label>Aktivität</label><select id="p-act">${ACTIVITY_LEVELS.map((l) => `<option value="${l.id}"${p.activity === l.id ? " selected" : ""}>${escapeHtml(l.label)}</option>`).join("")}</select></div>
        <div class="field"><label>Nicht in meinem Plan</label>
          <div class="nb-chips">${EXCLUSIONS.map((e) => `<button type="button" class="lib-chip${st.exclude.includes(e.id) ? " on" : ""}" data-ex="${e.id}">${escapeHtml(e.label)}</button>`).join("")}</div>
        </div>
        <p class="n-hint">Größe und Alter verbessern die Kalorien-Schätzung (Mifflin-St-Jeor-Formel). Die Angaben bleiben nur auf diesem Gerät.</p>
      </div>` +
      nav("Weiter", !(+p.weight > 0));
    const upd = () => {
      Object.assign(p, {
        weight: root.querySelector("#p-weight").value,
        height: root.querySelector("#p-height").value,
        age: root.querySelector("#p-age").value,
        sex: root.querySelector("#p-sex").value,
        activity: root.querySelector("#p-act").value,
      });
      root.querySelector("#nb-next").disabled = !(+p.weight > 0);
    };
    root.querySelectorAll("input,select").forEach((el) => el.addEventListener("input", upd));
    root.querySelectorAll("[data-ex]").forEach((b) =>
      b.addEventListener("click", () => {
        const id = b.dataset.ex;
        st.exclude = st.exclude.includes(id) ? st.exclude.filter((x) => x !== id) : [...st.exclude, id];
        b.classList.toggle("on");
      })
    );
    wireNav(() => {
      upd();
      if (!(+p.weight > 0)) return;
      saveProfile({ ...p, exclude: st.exclude });
      st.step = 2;
      draw();
    });
  }

  // ---------- Schritt 2: Ziel & Makros ----------
  function step2() {
    const m = macros();
    const w = +st.profile.weight;
    root.innerHTML =
      head("Ziel & Makros", "Schritt 2 von 5") +
      `<div class="nb-goals">${Object.entries(GOAL_PRESETS)
        .map(
          ([id, g]) => `
        <button type="button" class="nb-goal${st.goal === id ? " on" : ""}" data-goal="${id}">
          <div class="nb-goal-name">${escapeHtml(g.label)}</div>
          <div class="nb-goal-text">${escapeHtml(g.text)}</div>
        </button>`
        )
        .join("")}</div>
      <div class="card nb-kcal-card">
        <div class="widget-label">Kalorienziel</div>
        <div class="nb-kcal"><input id="kcal-input" type="number" inputmode="numeric" value="${kcal()}" /> <span>kcal / Tag</span></div>
        <div class="nb-kcal-sub">Grundumsatz ${fmt(calcBmr(st.profile))} kcal · Gesamtbedarf ≈ ${fmt(roundKcal(tdee()))} kcal${st.goal !== "custom" && GOAL_PRESETS[st.goal].kcalFactor !== 1 ? ` · ${GOAL_PRESETS[st.goal].short} ${sign((GOAL_PRESETS[st.goal].kcalFactor - 1) * 100, 0)} %` : ""}${st.adjust ? ` · Anpassung ${sign(st.adjust, 0)} %` : ""}</div>
        <div class="nb-pct">${[-10, -5, 5, 10].map((v) => `<button type="button" class="btn btn-secondary btn-sm" data-pct="${v}">${v > 0 ? "+" : "−"}${Math.abs(v)} %</button>`).join("")}<button type="button" class="btn btn-ghost btn-sm" data-pct="reset">↺</button></div>
      </div>
      ${
        st.goal === "custom"
          ? `<div class="card">
          <div class="widget-label">Verteilung (Prozent der Kalorien)</div>
          <div class="nb-slider"><label>Eiweiß <b id="pp">${st.custom.pPct} %</b></label><input type="range" id="sl-p" min="10" max="50" step="5" value="${st.custom.pPct}" /></div>
          <div class="nb-slider"><label>Fett <b id="fp">${st.custom.fPct} %</b></label><input type="range" id="sl-f" min="15" max="45" step="5" value="${st.custom.fPct}" /></div>
          <div class="nb-slider"><label>Kohlenhydrate <b>${Math.max(0, 100 - st.custom.pPct - st.custom.fPct)} %</b> (Rest)</label></div>
        </div>`
          : ""
      }
      <div class="card">
        <div class="nb-macro-table">
          ${[["protein", "Eiweiß", m.pct.p], ["carbs", "Kohlenhydrate", m.pct.c], ["fat", "Fett", m.pct.f]]
            .map(
              ([k, label, pct]) => `
            <div class="nb-mrow m-${k}">
              <div class="nb-mlabel">${label}</div>
              <div class="nb-mval">${fmt(m[k])} g</div>
              <div class="nb-mmeta">${pct} % · ${fmt(m[k] / w, 1)} g/kg</div>
            </div>`
            )
            .join("")}
        </div>
        ${m.protein / w < 1.4 ? `<p class="n-hint">⚠️ Unter 1,4 g Eiweiß/kg – für Muskelaufbau eher wenig.</p>` : ""}
        ${m.fat / w < 0.6 ? `<p class="n-hint">⚠️ Sehr wenig Fett (&lt; 0,6 g/kg) – auf Dauer nicht empfehlenswert.</p>` : ""}
      </div>` +
      nav();

    root.querySelectorAll("[data-goal]").forEach((b) =>
      b.addEventListener("click", () => {
        st.goal = b.dataset.goal;
        st.manualKcal = null;
        st.adjust = 0;
        st.mealCount = null;
        draw();
      })
    );
    root.querySelectorAll("[data-pct]").forEach((b) =>
      b.addEventListener("click", () => {
        st.manualKcal = null;
        st.adjust = b.dataset.pct === "reset" ? 0 : st.adjust + +b.dataset.pct;
        st.mealCount = null;
        draw();
      })
    );
    root.querySelector("#kcal-input").addEventListener("change", (e) => {
      const v = +e.target.value;
      if (v >= 1000 && v <= 7000) {
        st.manualKcal = roundKcal(v);
        st.mealCount = null;
      }
      draw();
    });
    const slP = root.querySelector("#sl-p");
    const slF = root.querySelector("#sl-f");
    const onSlide = () => {
      st.custom.pPct = +slP.value;
      st.custom.fPct = Math.min(+slF.value, 90 - st.custom.pPct);
      draw();
    };
    slP?.addEventListener("change", onSlide);
    slF?.addEventListener("change", onSlide);
    wireNav(() => {
      st.step = 3;
      draw();
    });
  }

  // ---------- Schritt 3: Mahlzeiten ----------
  function step3() {
    const k = kcal();
    const range = mealCountRange(k);
    const n = Math.min(range.max, Math.max(range.min, meals()));
    st.mealCount = n;
    const per = k / n;
    root.innerHTML =
      head("Mahlzeiten", "Schritt 3 von 5") +
      `<div class="card nb-meals">
         <div class="widget-label">Mahlzeiten pro Tag</div>
         <div class="nb-counter">
           <button type="button" class="icon-btn" id="m-minus" ${n <= range.min ? "disabled" : ""}>−</button>
           <div class="nb-count">${n}</div>
           <button type="button" class="icon-btn" id="m-plus" ${n >= range.max ? "disabled" : ""}>+</button>
         </div>
         <div class="nb-kcal-sub">≈ ${fmt(per)} kcal pro Mahlzeit · Vorschlag: ${suggestMealCount(k)}</div>
         ${per > MEAL_MAX || per < MEAL_MIN ? `<p class="n-hint">⚠️ Empfohlen sind ${MEAL_MIN}–${MEAL_MAX} kcal je Mahlzeit.</p>` : ""}
       </div>
       <div class="card">
         <label style="display:flex;gap:10px;align-items:center;font-size:14.5px;">
           <input type="checkbox" id="m-pwo" ${st.pwo ? "checked" : ""} style="width:auto;" />
           Post-Workout-Mahlzeit einplanen (mehr Kohlenhydrate, wenig Fett)
         </label>
         ${n <= 3 ? `<p class="n-hint">Ab 4 Mahlzeiten wird eine eigene Post-Workout-Mahlzeit eingeplant.</p>` : ""}
       </div>` +
      nav();
    root.querySelector("#m-minus").addEventListener("click", () => {
      st.mealCount = n - 1;
      draw();
    });
    root.querySelector("#m-plus").addEventListener("click", () => {
      st.mealCount = n + 1;
      draw();
    });
    root.querySelector("#m-pwo").addEventListener("change", (e) => (st.pwo = e.target.checked));
    wireNav(() => {
      st.step = 4;
      draw();
    });
  }

  // ---------- Schritt 4: Stil ----------
  function step4() {
    root.innerHTML =
      head("Plan-Stil", "Schritt 4 von 5") +
      `<div class="nb-goals">${Object.entries(PLAN_STYLES)
        .map(
          ([id, s]) => `
        <button type="button" class="nb-goal${st.style === id ? " on" : ""}" data-style="${id}">
          <div class="nb-goal-name">${s.icon} ${escapeHtml(s.label)}</div>
          <div class="nb-goal-text">${escapeHtml(s.text)}</div>
        </button>`
        )
        .join("")}</div>` +
      nav("Plan erstellen ✨");
    root.querySelectorAll("[data-style]").forEach((b) =>
      b.addEventListener("click", () => {
        st.style = b.dataset.style;
        root.querySelectorAll("[data-style]").forEach((x) => x.classList.toggle("on", x === b));
      })
    );
    wireNav(() => {
      st.plan = buildPlan(settings());
      if (!st.name) st.name = `${PLAN_STYLES[st.style].label} – ${GOAL_PRESETS[st.goal].short} ${fmt(kcal())} kcal`;
      st.step = 5;
      draw();
    });
  }

  const settings = () => ({ macros: macros(), mealCount: st.mealCount, pwo: st.pwo, style: st.style, exclude: st.exclude, favorites: readFavs() });
  function readFavs() {
    try {
      return JSON.parse(localStorage.getItem("tt_food_favorites_v1") || "null") || undefined;
    } catch {
      return undefined;
    }
  }

  // ---------- Schritt 5: Plan ----------
  function step5() {
    const m = macros();
    const all = st.plan.meals.flatMap((x) => x.items);
    const tot = sumItems(all);
    const bar = (v, t) => `<div class="n-bar"><span style="width:${Math.min(100, (v / t) * 100)}%"></span></div>`;
    root.innerHTML =
      head("Dein Plan", "Schritt 5 von 5") +
      `<div class="field"><label>Name des Plans</label><input id="plan-name" value="${escapeHtml(st.name)}" /></div>
       <div class="card n-summary nb-sticky">
         <div class="n-kcal"><span>${fmt(tot.kcal)}</span> / ${fmt(m.kcal)} kcal <small class="${dcls(tot.kcal - m.kcal)}">${sign(tot.kcal - m.kcal, 0)}</small></div>
         ${bar(tot.kcal, m.kcal)}
         <div class="n-macros">${[["protein", "Eiweiß"], ["carbs", "KH"], ["fat", "Fett"]]
           .map(
             ([k, l]) => `<div class="n-macro"><div class="n-macro-label">${l}</div><div class="n-macro-val">${fmt(tot[k])}<span> / ${fmt(m[k])} g</span></div>${bar(tot[k], m[k])}</div>`
           )
           .join("")}</div>
       </div>
       <p class="n-hint" style="margin:-2px 4px 10px;">Tippe auf ein Lebensmittel, um es zu tauschen oder die Menge zu ändern. ⓘ zeigt, warum es im Plan ist.</p>
       ${st.plan.meals
         .map((meal, mi) => {
           const s = sumItems(meal.items);
           const t = meal.target;
           return `
         <div class="card n-meal">
           <div class="n-meal-head">
             <div>${meal.time ? `<span class="eyebrow">${escapeHtml(meal.time)}${meal.pwo ? " · nach dem Training" : ""}</span>` : ""}<div class="n-meal-name">${escapeHtml(meal.name)}</div></div>
             <div class="n-meal-kcal">${fmt(s.kcal)} kcal</div>
           </div>
           ${meal.items
             .map((it, ii) => {
               const f = getFood(it.foodId);
               const n = itemNutrients(it);
               const hint = countHint(f, it.grams);
               return `
             <div class="n-item nb-item" data-item="${mi}:${ii}">
               <button type="button" class="info-btn" data-info="${f.id}" aria-label="Info zu ${escapeHtml(f.name)}">i</button>
               <div class="n-item-main">
                 <div class="n-item-name">${escapeHtml(f.name)}</div>
                 <div class="n-item-meta">${fmt(it.grams)} g${hint ? " · " + hint : ""} · <span class="role-tag role-${it.role}">${ROLE_LABEL[it.role] || ""}</span></div>
               </div>
               <div class="n-item-vals"><div>${fmt(n.kcal)} kcal</div><div class="n-item-macros">P ${fmt(n.protein)} · KH ${fmt(n.carbs)} · F ${fmt(n.fat)}</div></div>
             </div>`;
             })
             .join("")}
           <div class="n-meal-foot">P ${fmt(s.protein)}/${fmt(t.protein)} · KH ${fmt(s.carbs)}/${fmt(t.carbs)} · F ${fmt(s.fat)}/${fmt(t.fat)} g</div>
           <div class="nb-meal-actions">
             <button type="button" class="btn btn-ghost btn-sm" data-add="${mi}">+ Hinzufügen</button>
             <button type="button" class="btn btn-ghost btn-sm" data-balance="${mi}">⚖️ Abstimmen</button>
           </div>
         </div>`;
         })
         .join("")}
       <div class="nb-nav">
         <button class="btn btn-secondary" id="nb-prev">${existing ? "Einstellungen" : "Zurück"}</button>
         <button class="btn btn-primary" id="nb-save">💾 Speichern</button>
       </div>
       <button class="btn btn-ghost" id="nb-regen" style="width:100%;margin-top:6px;">↻ Plan neu erstellen</button>
       <div class="spacer"></div>`;

    root.querySelector("#plan-name").addEventListener("input", (e) => (st.name = e.target.value));
    root.querySelectorAll("[data-info]").forEach((b) =>
      b.addEventListener("click", (e) => {
        e.stopPropagation();
        openInfo(b.dataset.info);
      })
    );
    root.querySelectorAll("[data-item]").forEach((el) =>
      el.addEventListener("click", () => {
        const [mi, ii] = el.dataset.item.split(":").map(Number);
        openItem(mi, ii);
      })
    );
    root.querySelectorAll("[data-add]").forEach((b) => b.addEventListener("click", () => openAdd(+b.dataset.add)));
    root.querySelectorAll("[data-balance]").forEach((b) =>
      b.addEventListener("click", () => {
        rebalanceMeal(st.plan.meals[+b.dataset.balance]);
        helpers.toast("⚖️ Mengen auf das Mahlzeitenziel abgestimmt");
        draw();
      })
    );
    root.querySelector("#nb-regen").addEventListener("click", () => {
      if (!confirm("Plan mit den aktuellen Einstellungen neu erstellen? Deine Änderungen gehen verloren.")) return;
      st.plan = buildPlan(settings());
      draw();
    });
    root.querySelector("#nb-prev").addEventListener("click", () => {
      st.step = existing ? 2 : 4;
      draw();
    });
    root.querySelector("#nb-save").addEventListener("click", save);
  }

  // ---------- Info-Sheet ----------
  function openInfo(id) {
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

  // ---------- Lebensmittel bearbeiten / tauschen ----------
  function candidateRows(list, base) {
    return list
      .map(
        (c) => `
      <button type="button" class="swap-row" data-cand="${c.food.id}" data-grams="${c.grams}">
        <div class="swap-main">
          <div class="swap-name">${escapeHtml(c.food.name)}</div>
          <div class="swap-meta">${fmt(c.grams)} g · ${fmt(c.n.kcal)} kcal</div>
        </div>
        <div class="swap-deltas">
          <span class="${dcls(c.delta.protein)}">P ${sign(c.delta.protein)}</span>
          <span class="${dcls(c.delta.carbs)}">KH ${sign(c.delta.carbs)}</span>
          <span class="${dcls(c.delta.fat)}">F ${sign(c.delta.fat)}</span>
        </div>
      </button>`
      )
      .join("");
  }

  function openItem(mi, ii) {
    const meal = st.plan.meals[mi];
    const it = meal.items[ii];
    const f = getFood(it.foodId);
    openSheet(
      `<div class="sheet-head"><span class="eyebrow">${escapeHtml(meal.name)} · ${ROLE_LABEL[it.role] || ""}</span>
         <div class="sheet-title" style="display:flex;align-items:center;gap:8px;">${escapeHtml(f.name)} <button type="button" class="info-btn" id="it-info">i</button></div></div>
       <div class="nb-amount">
         <button type="button" class="icon-btn" id="it-minus">−</button>
         <input id="it-grams" type="number" inputmode="numeric" value="${it.grams}" />
         <span>g</span>
         <button type="button" class="icon-btn" id="it-plus">+</button>
       </div>
       <div class="nb-item-now" id="it-now"></div>
       <div class="widget-label" style="margin:12px 2px 6px;">Austauschen gegen</div>
       <input class="lib-search" id="it-search" type="search" placeholder="Anderes Lebensmittel suchen …" autocomplete="off" />
       <div class="swap-list" id="it-cands"></div>
       <div class="btn-row" style="margin-top:10px;">
         <button type="button" class="btn btn-secondary" id="it-remove">Entfernen</button>
         <button type="button" class="btn btn-primary" id="it-done">Fertig</button>
       </div>`,
      (sheet, close) => {
        const gIn = sheet.querySelector("#it-grams");
        const step = Math.max(5, Math.round((f.portion && /^(ei|banane|apfel)$/.test(f.id) ? f.portion.grams : 10)));
        const showNow = () => {
          const n = itemNutrients(it);
          sheet.querySelector("#it-now").innerHTML = `${fmt(n.kcal)} kcal · P ${fmt(n.protein, 1)} g · KH ${fmt(n.carbs, 1)} g · F ${fmt(n.fat, 1)} g${countHint(f, it.grams) ? " · " + countHint(f, it.grams) : ""}`;
        };
        const drawCands = (q = "") => {
          const list = swapCandidates(it, settings(), { limit: q ? 25 : 12, query: q });
          const box = sheet.querySelector("#it-cands");
          box.innerHTML = list.length ? candidateRows(list) : `<p class="muted" style="padding:8px 4px;">Keine passenden Alternativen.</p>`;
          box.querySelectorAll("[data-cand]").forEach((b) =>
            b.addEventListener("click", () => {
              meal.items[ii] = { foodId: b.dataset.cand, grams: +b.dataset.grams, role: it.role, fixed: it.fixed };
              close();
              helpers.toast(`↔ ${getFood(b.dataset.cand).name}`);
              draw();
            })
          );
        };
        const setG = (g) => {
          it.grams = Math.max(0, Math.round(g));
          gIn.value = it.grams;
          it.locked = true;
          showNow();
          drawCands(sheet.querySelector("#it-search").value);
        };
        sheet.querySelector("#it-minus").addEventListener("click", () => setG(it.grams - step));
        sheet.querySelector("#it-plus").addEventListener("click", () => setG(it.grams + step));
        gIn.addEventListener("change", () => setG(+gIn.value));
        sheet.querySelector("#it-search").addEventListener("input", (e) => drawCands(e.target.value));
        sheet.querySelector("#it-info").addEventListener("click", () => openInfo(f.id));
        sheet.querySelector("#it-remove").addEventListener("click", () => {
          meal.items.splice(ii, 1);
          close();
          draw();
        });
        sheet.querySelector("#it-done").addEventListener("click", () => {
          close();
          draw();
        });
        showNow();
        drawCands();
      }
    );
  }

  function openAdd(mi) {
    const meal = st.plan.meals[mi];
    openSheet(
      `<div class="sheet-head"><span class="eyebrow">${escapeHtml(meal.name)}</span><div class="sheet-title">Lebensmittel hinzufügen</div></div>
       <input class="lib-search" id="ad-search" type="search" placeholder="Suchen, z. B. Banane, Skyr …" autocomplete="off" />
       <div class="swap-list" id="ad-list"></div>
       <button type="button" class="btn btn-secondary" data-close style="margin-top:8px;">Abbrechen</button>`,
      (sheet, close) => {
        const drawList = (q) => {
          const ql = q.trim().toLowerCase();
          const list = FOOD_LIBRARY.filter((f) => allowedFood(f, settings()) && (!ql || f.name.toLowerCase().includes(ql))).slice(0, 30);
          const box = sheet.querySelector("#ad-list");
          box.innerHTML = list
            .map((f) => {
              const g = f.portion?.grams || 100;
              return `<button type="button" class="swap-row" data-add-food="${f.id}" data-grams="${g}"><div class="swap-main"><div class="swap-name">${escapeHtml(f.name)}</div><div class="swap-meta">${fmt(g)} g · ${fmt((f.per100.kcal * g) / 100)} kcal</div></div><div class="swap-deltas"><span>${ROLE_LABEL[roleOf(f)]}</span></div></button>`;
            })
            .join("");
          box.querySelectorAll("[data-add-food]").forEach((b) =>
            b.addEventListener("click", () => {
              const f = getFood(b.dataset.addFood);
              meal.items.push({ foodId: f.id, grams: +b.dataset.grams, role: roleOf(f), fixed: false, locked: true });
              close();
              draw();
            })
          );
        };
        sheet.querySelector("#ad-search").addEventListener("input", (e) => drawList(e.target.value));
        sheet.querySelector("[data-close]").addEventListener("click", close);
        drawList("");
      }
    );
  }

  // ---------- Speichern ----------
  async function save() {
    const btn = root.querySelector("#nb-save");
    btn.disabled = true;
    const m = macros();
    const name = (st.name || "Mein Ernährungsplan").trim();
    const data = {
      planName: name,
      notes: `${GOAL_PRESETS[st.goal].label} · ${PLAN_STYLES[st.style].label} · erstellt mit dem Plan-Assistenten`,
      targets: { kcal: Math.round(m.kcal), protein: Math.round(m.protein), carbs: Math.round(m.carbs), fat: Math.round(m.fat) },
      days: [
        {
          name: "Tagesplan",
          meals: st.plan.meals.map((meal) => ({
            name: meal.name,
            time: meal.time,
            notes: meal.pwo ? "Nach dem Training" : "",
            items: meal.items.map((it) => ({ foodId: it.foodId, food: getFood(it.foodId).name, amount: it.grams, unit: "g" })),
          })),
        },
      ],
      builder: {
        profile: st.profile, exclude: st.exclude, goal: st.goal, adjust: st.adjust, manualKcal: st.manualKcal,
        custom: st.custom, mealCount: st.mealCount, pwo: st.pwo, style: st.style, meals: st.plan.meals,
      },
    };
    let error;
    if (existing) {
      ({ error } = await supabase.from(TABLE).update({ name, data }).eq("id", existing.id));
    } else {
      ({ error: error } = await supabase.from(TABLE).update({ is_active: false }).eq("is_active", true));
      if (!error) ({ error } = await supabase.from(TABLE).insert({ name, is_active: true, data }));
    }
    if (error) {
      btn.disabled = false;
      if (error.code === "42P01" || error.code === "PGRST205") return helpers.toast("⚠️ Tabelle fehlt – bitte zuerst die SQL-Einrichtung (003) ausführen");
      return showErrorToast(helpers, error);
    }
    helpers.toast(`✅ „${name}“ gespeichert`);
    helpers.back({ planId: existing?.id, refresh: Date.now() });
  }

  draw();
}
