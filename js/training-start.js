// ============================================================================
// TRAINING STARTEN – Übersicht vor dem Training
// Oben eine Leiste mit allen Trainingstagen (der nächste ist vorausgewählt),
// darunter die Übungen des gewählten Tages, unten fixiert "Training starten".
// ============================================================================
import { topBar, loadingSpinner, emptyState, escapeHtml, showErrorToast, formatRest } from "./ui.js";
import { findLibraryExercise } from "./exercise-library.js";
import { openExerciseDemo } from "./exercise-viewer-ui.js";

// Gemeinsame Lade-Logik (auch vom Dashboard genutzt): Blöcke, Tage, Übungen, Logs des Plans
export async function loadPlanTree(supabase, planId, { withLogs = true } = {}) {
  const { data: blocks, error } = await supabase.from("blocks").select("*").eq("plan_id", planId).order("order_index", { ascending: true });
  if (error) throw error;
  const blockList = blocks || [];
  const blockOrder = new Map(blockList.map((b) => [b.id, b.order_index]));
  let days = [];
  if (blockList.length) {
    const { data, error: e2 } = await supabase.from("training_days").select("*").in("block_id", blockList.map((b) => b.id));
    if (e2) throw e2;
    days = (data || []).sort((a, b) => (blockOrder.get(a.block_id) ?? 0) - (blockOrder.get(b.block_id) ?? 0) || a.order_index - b.order_index);
  }
  let exercises = [];
  if (days.length) {
    const { data, error: e3 } = await supabase.from("exercises").select("*").in("training_day_id", days.map((d) => d.id));
    if (e3) throw e3;
    exercises = (data || []).sort((a, b) => a.order_index - b.order_index);
  }
  let logs = [];
  if (withLogs && exercises.length) {
    const { data } = await supabase
      .from("logs")
      .select("*")
      .in("exercise_id", exercises.map((e) => e.id))
      .order("workout_date", { ascending: false })
      .order("created_at", { ascending: false })
      .limit(1000);
    logs = data || [];
  }
  return { blocks: blockList, days, exercises, logs };
}

// Nächster Trainingstag: der Tag nach dem zuletzt trainierten (Rotation)
export function computeNextDay(days, exercises, logs) {
  if (!days.length) return null;
  if (!logs.length) return days[0];
  const exToDay = new Map(exercises.map((e) => [e.id, e.training_day_id]));
  const idx = days.findIndex((d) => d.id === exToDay.get(logs[0].exercise_id));
  return idx === -1 ? days[0] : days[(idx + 1) % days.length];
}

function relDate(dateStr) {
  if (!dateStr) return "";
  const d = new Date(dateStr + "T00:00:00");
  const t = new Date();
  t.setHours(0, 0, 0, 0);
  const diff = Math.round((t - d) / 86400000);
  if (diff <= 0) return "heute";
  if (diff === 1) return "gestern";
  if (diff < 14) return `vor ${diff} Tagen`;
  return d.toLocaleDateString("de-DE", { day: "numeric", month: "short" });
}

// grobe Dauer: je Satz ~45 s Arbeit + Pause
function estimateMinutes(exs) {
  let s = 0;
  for (const e of exs) {
    const sets = e.target_sets || 1;
    s += sets * 45 + Math.max(0, sets - 1) * (e.rest_seconds ?? 60);
  }
  return Math.max(5, Math.round(s / 60 / 5) * 5);
}

export async function renderTrainingStartView(root, params, helpers) {
  const { supabase } = helpers;
  root.innerHTML = topBar("Training starten", params.planName || "", { showBack: true }) + loadingSpinner();

  let tree;
  try {
    tree = await loadPlanTree(supabase, params.planId);
  } catch (err) {
    return showErrorToast(helpers, err);
  }
  const { blocks, days, exercises, logs } = tree;
  const next = computeNextDay(days, exercises, logs);

  if (!days.length) {
    root.innerHTML =
      topBar("Training starten", params.planName || "", { showBack: true }) +
      emptyState("🗓️", "In diesem Plan gibt es noch keine Trainingstage.") +
      `<button class="btn btn-primary" id="ts-edit">✎ Plan bearbeiten</button>`;
    root.querySelector("#ts-edit").addEventListener("click", () => helpers.push({ name: "planEditor", params: { planId: params.planId } }));
    return;
  }

  // zuletzt trainiert je Tag + letzter Satz je Übung
  const exToDay = new Map(exercises.map((e) => [e.id, e.training_day_id]));
  const lastByDay = new Map();
  const lastByEx = new Map();
  for (const l of logs) {
    const d = exToDay.get(l.exercise_id);
    if (d && !lastByDay.has(d)) lastByDay.set(d, l.workout_date);
    if (!lastByEx.has(l.exercise_id)) lastByEx.set(l.exercise_id, []);
    const arr = lastByEx.get(l.exercise_id);
    if (!arr.length || arr[0].workout_date === l.workout_date) arr.push(l);
  }

  const state = {
    dayId: params.dayId && days.some((d) => d.id === params.dayId) ? params.dayId : next.id,
  };
  state.blockId = days.find((d) => d.id === state.dayId).block_id;
  const blockOf = (day) => blocks.find((b) => b.id === day.block_id);

  function lastText(ex) {
    const arr = lastByEx.get(ex.id);
    if (!arr?.length) return "";
    const best = arr.reduce((a, b) => ((b.weight ?? -1) > (a.weight ?? -1) ? b : a), arr[0]);
    const w = best.weight !== null && best.weight !== undefined && best.weight > 0 ? `${String(best.weight).replace(".", ",")} kg` : "";
    const r = best.reps ? `${best.reps} Wdh.` : "";
    return [w, r].filter(Boolean).join(" × ");
  }

  function draw() {
    const day = days.find((d) => d.id === state.dayId);
    const block = blockOf(day);
    const exs = exercises.filter((e) => e.training_day_id === day.id);
    const groups = [];
    for (const e of exs) {
      const key = e.section_name || "Hauptteil";
      let g = groups.find((x) => x.key === key);
      if (!g) groups.push((g = { key, items: [] }));
      g.items.push(e);
    }
    const multiBlock = blocks.length > 1;
    const chip = (d) => `
      <button type="button" class="ts-day${d.id === state.dayId ? " on" : ""}" data-day="${d.id}">
        ${d.id === next.id ? `<span class="ts-next">Als Nächstes</span>` : ""}
        <span class="ts-day-name">${escapeHtml(d.name)}</span>
        <span class="ts-day-meta">${lastByDay.has(d.id) ? relDate(lastByDay.get(d.id)) : "noch nicht trainiert"}</span>
      </button>`;
    // mehrere Blöcke: erst Block wählen (kleine Leiste), darunter dessen Tage
    const blocksWithDays = blocks.filter((b) => days.some((d) => d.block_id === b.id));
    const blockBar =
      multiBlock && blocksWithDays.length > 1
        ? `<div class="lib-chips ts-blocks">${blocksWithDays
            .map((b) => `<button type="button" class="lib-chip${b.id === state.blockId ? " on" : ""}" data-block="${b.id}">${escapeHtml(b.name)}${b.id === next.block_id ? " ·  aktuell" : ""}</button>`)
            .join("")}</div>`
        : "";
    const strip = days.filter((d) => !blockBar || d.block_id === state.blockId).map(chip).join("");

    root.innerHTML =
      topBar("Training starten", params.planName || "", { showBack: true }) +
      `${blockBar}<div class="ts-strip" id="ts-strip">${strip}</div>
       <div class="ts-head card">
         <span class="eyebrow">${escapeHtml(block?.name || "")}</span>
         <div class="ts-title">${escapeHtml(day.name)}</div>
         <div class="ts-facts">
           <span>${exs.length} Übung${exs.length === 1 ? "" : "en"}</span>
           ${exs.length ? `<span>ca. ${estimateMinutes(exs)} min</span>` : ""}
           <span>${lastByDay.has(day.id) ? "zuletzt " + relDate(lastByDay.get(day.id)) : "noch nicht trainiert"}</span>
         </div>
       </div>
       <div class="ts-list" id="ts-list">
         ${
           exs.length
             ? groups
                 .map(
                   (g) => `<div class="section-pill">${escapeHtml(g.key)}</div>
             ${g.items
               .map((e) => {
                 const lib = findLibraryExercise(e.name);
                 const last = lastText(e);
                 return `
               <div class="list-item ts-ex">
                 ${lib ? `<button type="button" class="lib-play" data-demo="${e.id}" aria-label="Ausführung ansehen">▶</button>` : `<span class="ts-ex-dot"></span>`}
                 <div class="grow">
                   <div class="card-title">${escapeHtml(e.name)}</div>
                   <div class="card-meta">${e.target_sets} × ${escapeHtml(e.target_reps)}${e.rest_seconds ? " · Pause " + formatRest(e.rest_seconds) : ""}</div>
                   ${last ? `<div class="ts-last">Zuletzt: ${escapeHtml(last)}</div>` : ""}
                 </div>
               </div>`;
               })
               .join("")}`
                 )
                 .join("")
             : emptyState("💪", "Für diesen Tag sind noch keine Übungen eingetragen.")
         }
       </div>
       <div class="ts-bottom">
         <button type="button" class="btn btn-secondary ts-edit" id="ts-edit" aria-label="Tag bearbeiten">✎</button>
         <button type="button" class="btn btn-primary" id="ts-start" ${exs.length ? "" : "disabled"}>▶ Training starten</button>
       </div>`;

    root.querySelectorAll("[data-day]").forEach((b) =>
      b.addEventListener("click", () => {
        state.dayId = b.dataset.day;
        params.dayId = state.dayId;
        draw();
      })
    );
    root.querySelectorAll("[data-block]").forEach((b) =>
      b.addEventListener("click", () => {
        state.blockId = b.dataset.block;
        const first = days.find((d) => d.block_id === state.blockId);
        // im Block des nächsten Trainings wieder den nächsten Tag vorwählen
        state.dayId = next.block_id === state.blockId ? next.id : first.id;
        params.dayId = state.dayId;
        draw();
      })
    );
    // gewählten Tag in der Leiste sichtbar machen
    const on = root.querySelector(".ts-day.on");
    const stripEl = root.querySelector("#ts-strip");
    if (on && stripEl) stripEl.scrollLeft = Math.max(0, on.offsetLeft - 16);

    root.querySelectorAll("[data-demo]").forEach((b) =>
      b.addEventListener("click", () => {
        const e = exercises.find((x) => x.id === b.dataset.demo);
        const lib = e && findLibraryExercise(e.name);
        if (lib) openExerciseDemo(lib);
      })
    );
    root.querySelector("#ts-edit").addEventListener("click", () =>
      helpers.push({ name: "planEditor", params: { planId: params.planId, blockId: day.block_id, openDayId: day.id } })
    );
    root.querySelector("#ts-start").addEventListener("click", () =>
      helpers.push({
        name: "log",
        params: { dayId: day.id, dayName: day.name, blockId: day.block_id, blockName: block?.name, planId: params.planId, planName: params.planName },
      })
    );

    // Wischen links/rechts über die Übungsliste wechselt den Tag
    const list = root.querySelector("#ts-list");
    let sx = null, sy = null;
    list.addEventListener("touchstart", (ev) => {
      sx = ev.touches[0].clientX;
      sy = ev.touches[0].clientY;
    }, { passive: true });
    list.addEventListener("touchend", (ev) => {
      if (sx === null) return;
      const dx = ev.changedTouches[0].clientX - sx;
      const dy = ev.changedTouches[0].clientY - sy;
      sx = null;
      if (Math.abs(dx) < 70 || Math.abs(dy) > Math.abs(dx) * 0.6) return;
      const i = days.findIndex((d) => d.id === state.dayId);
      const j = dx < 0 ? i + 1 : i - 1;
      if (j < 0 || j >= days.length) return;
      state.dayId = days[j].id;
      state.blockId = days[j].block_id;
      params.dayId = state.dayId;
      draw();
    });
  }

  draw();
}
