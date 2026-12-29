// ============================================================================
// PLAN-EDITOR – der ganze Trainingsplan auf einer Seite
// Oben Plan + Blöcke (Leiste), darunter die Trainingstage als aufklappbare
// Karten mit ihren Übungen. Übungen werden direkt aus der Bibliothek
// hinzugefügt (mit Vorschlagswerten) und per Antippen in einem Sheet angepasst.
// Ersetzt die frühere Klickstrecke Pläne → Blöcke → Tage → Übungen.
// ============================================================================
import { topBar, loadingSpinner, escapeHtml, showErrorToast, formatRest, openSheet } from "./ui.js";
import { setActivePlan } from "./data.js";
import { findLibraryExercise } from "./exercise-library.js";
import { openExerciseDemo, openLibraryPicker } from "./exercise-viewer-ui.js";
import { swapExercise } from "./exercise-swap.js";
import { loadPlanTree } from "./training-start.js";

const MAX_DAYS = 7;
const REP_PRESETS = ["5", "6-8", "8-10", "8-12", "10-12", "12-15", "30 s", "1 min"];
const REST_PRESETS = [30, 60, 90, 120, 180];
const nextIndex = (list) => (list.length ? Math.max(...list.map((x) => x.order_index ?? 0)) + 1 : 0);

export async function renderPlanEditorView(root, params, helpers) {
  const { supabase } = helpers;
  root.innerHTML = topBar("Plan bearbeiten", "", { showBack: true }) + loadingSpinner();

  // Ohne planId: aktiven Plan nehmen
  const { data: plansRaw, error } = await supabase.from("plans").select("*").order("order_index", { ascending: true });
  if (error) return showErrorToast(helpers, error);
  let plans = plansRaw || [];
  let plan = plans.find((p) => p.id === params.planId) || plans.find((p) => p.is_active) || plans[0];
  if (!plan) {
    helpers.back();
    return;
  }
  params.planId = plan.id;

  const state = {
    blockId: params.blockId || null,
    open: new Set(params.openDayId ? [params.openDayId] : []),
    tree: null,
  };

  async function reload() {
    try {
      state.tree = await loadPlanTree(supabase, plan.id, { withLogs: false });
    } catch (err) {
      return showErrorToast(helpers, err);
    }
    const { blocks, days } = state.tree;
    if (!blocks.some((b) => b.id === state.blockId)) state.blockId = blocks[0]?.id || null;
    params.blockId = state.blockId;
    // beim ersten Öffnen: bei wenigen Tagen alles aufklappen
    if (!state.initialized) {
      state.initialized = true;
      if (!state.open.size) {
        const bd = days.filter((d) => d.block_id === state.blockId);
        if (bd.length <= 2) bd.forEach((d) => state.open.add(d.id));
      }
    }
    draw();
  }

  const run = async (promise, okMsg) => {
    const { error: e } = await promise;
    if (e) {
      showErrorToast(helpers, e);
      return false;
    }
    if (okMsg) helpers.toast(okMsg);
    return true;
  };

  // ---------------------------------------------------------------------------
  function draw() {
    const { blocks, days, exercises } = state.tree;
    const block = blocks.find((b) => b.id === state.blockId);
    const blockDays = days.filter((d) => d.block_id === state.blockId);
    const exOf = (dayId) => exercises.filter((e) => e.training_day_id === dayId);
    const scrollY = window.scrollY;

    const dayCard = (d, i) => {
      const exs = exOf(d.id);
      const open = state.open.has(d.id);
      const groups = [...new Set(exs.filter((e) => !/aufw|warm|cool/i.test(e.section_name || "")).map((e) => findLibraryExercise(e.name)?.group).filter(Boolean))].slice(0, 3);
      return `
      <div class="pe-day card${open ? " open" : ""}" data-day="${d.id}">
        <div class="pe-day-head" data-toggle="${d.id}">
          <div class="pe-day-num">${i + 1}</div>
          <div class="grow">
            <div class="pe-day-name">${escapeHtml(d.name)}</div>
            <div class="card-meta">${exs.length} Übung${exs.length === 1 ? "" : "en"}${groups.length ? " · " + escapeHtml(groups.join(", ")) : ""}</div>
          </div>
          <button type="button" class="icon-btn pe-more" data-day-menu="${d.id}" aria-label="Tag-Optionen">⋯</button>
          <div class="chevron">${open ? "▴" : "▾"}</div>
        </div>
        ${
          open
            ? `<div class="pe-ex-list">
            ${exs
              .map((e, j) => {
                const prevSection = j ? exs[j - 1].section_name || "Hauptteil" : null;
                const sec = e.section_name || "Hauptteil";
                const showSec = sec !== prevSection && (j > 0 || sec !== "Hauptteil" || exs.some((x) => (x.section_name || "Hauptteil") !== "Hauptteil"));
                const lib = findLibraryExercise(e.name);
                return `${showSec ? `<div class="pe-sec">${escapeHtml(sec)}</div>` : ""}
              <div class="pe-ex" data-ex="${e.id}">
                ${lib ? `<button type="button" class="lib-play sm" data-demo="${e.id}" aria-label="Ausführung ansehen">▶</button>` : `<span class="pe-ex-free" title="Eigene Übung">✎</span>`}
                <div class="grow">
                  <div class="pe-ex-name">${escapeHtml(e.name)}</div>
                  <div class="pe-ex-meta">${e.target_sets} × ${escapeHtml(e.target_reps)}${e.rest_seconds ? ` · ${formatRest(e.rest_seconds)} Pause` : ""}${e.notes ? " · 📝" : ""}</div>
                </div>
                <span class="pe-ex-edit">›</span>
              </div>`;
              })
              .join("")}
            ${exs.length ? "" : `<p class="muted pe-empty">Noch keine Übungen – füge die erste hinzu.</p>`}
            <button type="button" class="btn btn-secondary btn-sm pe-add-ex" data-add-ex="${d.id}">+ Übung hinzufügen</button>
          </div>`
            : ""
        }
      </div>`;
    };

    root.innerHTML =
      topBar("Plan bearbeiten", "", { showBack: true }) +
      `<div class="pe-plan card">
         <div class="grow" data-rename-plan style="cursor:pointer;min-width:0;">
           <span class="eyebrow">${plan.is_active ? "★ Aktiver Plan" : "Trainingsplan"}</span>
           <div class="pe-plan-name">${escapeHtml(plan.name)} <span class="pe-pen">✎</span></div>
         </div>
         <button type="button" class="btn btn-secondary btn-sm pe-plans-btn" id="pe-plans">Pläne ▾</button>
       </div>

       ${
         blocks.length
           ? `<div class="pe-blockbar">
                <div class="lib-chips pe-blocks">
                  ${blocks.map((b) => `<button type="button" class="lib-chip${b.id === state.blockId ? " on" : ""}" data-block="${b.id}">${escapeHtml(b.name)}</button>`).join("")}
                </div>
                ${block ? `<button type="button" class="icon-btn pe-more" id="pe-block-menu" aria-label="Blöcke verwalten">⋯</button>` : ""}
              </div>
              ${block?.notes ? `<p class="muted pe-block-notes">${escapeHtml(block.notes)}</p>` : ""}`
           : ""
       }

       <div id="pe-days">${blockDays.map(dayCard).join("")}</div>
       ${
         !blocks.length || !blockDays.length
           ? `<div class="empty-state"><div class="emoji">🗓️</div><p>${blocks.length ? "Dieser Block hat noch keine Trainingstage." : "Dein Plan ist noch leer. Leg den ersten Trainingstag an – z. B. „Tag 1 – Push“."}</p></div>`
           : ""
       }
       <button type="button" class="btn btn-primary" id="pe-add-day" ${blockDays.length >= MAX_DAYS ? "disabled" : ""}>+ Trainingstag</button>
       ${blockDays.length >= MAX_DAYS ? `<p class="muted" style="text-align:center;font-size:12px;margin-top:8px;">Maximal ${MAX_DAYS} Trainingstage pro Block</p>` : ""}
       <div class="spacer"></div>
       ${blockDays.length ? `<button type="button" class="btn btn-secondary" id="pe-train">▶ Zum Training</button>` : ""}
       <div class="spacer"></div>`;

    window.scrollTo(0, scrollY);

    // --- Plan -----------------------------------------------------------------
    root.querySelector("[data-rename-plan]").addEventListener("click", async () => {
      const name = prompt("Name des Trainingsplans:", plan.name);
      if (!name || !name.trim() || name.trim() === plan.name) return;
      if (await run(supabase.from("plans").update({ name: name.trim() }).eq("id", plan.id))) {
        plan.name = name.trim();
        draw();
      }
    });
    root.querySelector("#pe-plans").addEventListener("click", openPlansSheet);

    // --- Blöcke ---------------------------------------------------------------
    root.querySelectorAll("[data-block]").forEach((b) =>
      b.addEventListener("click", () => {
        state.blockId = b.dataset.block;
        params.blockId = state.blockId;
        draw();
      })
    );
    root.querySelector("#pe-block-menu")?.addEventListener("click", () => openBlockMenu(block));

    // --- Tage -----------------------------------------------------------------
    root.querySelectorAll("[data-toggle]").forEach((h) =>
      h.addEventListener("click", (ev) => {
        if (ev.target.closest("[data-day-menu]")) return;
        const id = h.dataset.toggle;
        state.open.has(id) ? state.open.delete(id) : state.open.add(id);
        draw();
      })
    );
    root.querySelectorAll("[data-day-menu]").forEach((b) =>
      b.addEventListener("click", (ev) => {
        ev.stopPropagation();
        openDayMenu(days.find((d) => d.id === b.dataset.dayMenu));
      })
    );
    root.querySelector("#pe-add-day")?.addEventListener("click", addDay);
    root.querySelector("#pe-train")?.addEventListener("click", () =>
      helpers.push({ name: "trainingStart", params: { planId: plan.id, planName: plan.name } })
    );

    // --- Übungen --------------------------------------------------------------
    root.querySelectorAll("[data-ex]").forEach((row) =>
      row.addEventListener("click", (ev) => {
        if (ev.target.closest("[data-demo]")) return;
        openExerciseSheet(exercises.find((e) => e.id === row.dataset.ex));
      })
    );
    root.querySelectorAll("[data-demo]").forEach((b) =>
      b.addEventListener("click", () => {
        const e = exercises.find((x) => x.id === b.dataset.demo);
        const lib = e && findLibraryExercise(e.name);
        if (lib) openExerciseDemo(lib);
      })
    );
    root.querySelectorAll("[data-add-ex]").forEach((b) => b.addEventListener("click", () => addExercise(b.dataset.addEx)));
  }

  // ---------------------------------------------------------------------------
  // Aktionen
  // ---------------------------------------------------------------------------
  async function ensureBlock() {
    if (state.blockId) return state.blockId;
    const { data, error: e } = await supabase.from("blocks").insert({ plan_id: plan.id, name: "Block 1", order_index: 0 }).select().single();
    if (e) {
      showErrorToast(helpers, e);
      return null;
    }
    state.blockId = data.id;
    return data.id;
  }

  async function addDay() {
    const blockId = await ensureBlock();
    if (!blockId) return;
    const blockDays = state.tree.days.filter((d) => d.block_id === blockId);
    const name = prompt("Name des Trainingstages (z. B. „Tag 1 – Push“):", `Tag ${blockDays.length + 1}`);
    if (!name || !name.trim()) return reload();
    const { data, error: e } = await supabase
      .from("training_days")
      .insert({ block_id: blockId, name: name.trim(), order_index: nextIndex(blockDays) })
      .select()
      .single();
    if (e) return showErrorToast(helpers, e);
    if (data?.id) state.open.add(data.id);
    await reload();
    // direkt die erste Übung auswählen lassen
    if (data?.id) addExercise(data.id);
  }

  async function addBlock() {
    const { blocks } = state.tree;
    const name = prompt("Name des neuen Blocks (z. B. „Block 2 – Kraft“):", `Block ${blocks.length + 1}`);
    if (!name || !name.trim()) return;
    const { data, error: e } = await supabase
      .from("blocks")
      .insert({ plan_id: plan.id, name: name.trim(), order_index: nextIndex(blocks) })
      .select()
      .single();
    if (e) return showErrorToast(helpers, e);
    state.blockId = data?.id || state.blockId;
    reload();
  }

  function addExercise(dayId) {
    const exs = state.tree.exercises.filter((e) => e.training_day_id === dayId);
    const day = state.tree.days.find((d) => d.id === dayId);
    const section = exs.length ? exs[exs.length - 1].section_name || "Hauptteil" : "Hauptteil";
    const insert = async (row) => {
      const ok = await run(
        supabase.from("exercises").insert({ training_day_id: dayId, section_name: section, order_index: nextIndex(exs), ...row }),
        `Hinzugefügt: ${row.name}`
      );
      if (ok) {
        state.open.add(dayId);
        reload();
      }
    };
    openLibraryPicker(
      `Übung für ${day?.name || "Trainingstag"}`,
      (lib) => insert({ name: lib.name, target_sets: lib.defaults?.sets ?? 3, target_reps: String(lib.defaults?.reps ?? "8-12"), rest_seconds: lib.defaults?.rest ?? 60 }),
      { hint: "Sätze, Wiederholungen und Pause werden vorgeschlagen – antippen zum Anpassen.", onCustom: (name) => insert({ name, target_sets: 3, target_reps: "8-12", rest_seconds: 60 }) }
    );
  }

  function openExerciseSheet(ex) {
    if (!ex) return;
    const { exercises } = state.tree;
    const dayEx = exercises.filter((e) => e.training_day_id === ex.training_day_id);
    const idx = dayEx.findIndex((e) => e.id === ex.id);
    const sections = [...new Set(["Aufwärmen", "Hauptteil", ...dayEx.map((e) => e.section_name || "Hauptteil"), "Cooldown"])];
    const lib = findLibraryExercise(ex.name);
    const v = { sets: ex.target_sets, reps: ex.target_reps, rest: ex.rest_seconds ?? 60, section: ex.section_name || "Hauptteil" };

    openSheet(
      `<div class="sheet-head">
         <span class="eyebrow">${escapeHtml(lib ? `${lib.group} · ${lib.equipment}` : "Eigene Übung")}</span>
         <div class="sheet-title">${escapeHtml(ex.name)}</div>
       </div>
       <div class="pe-form">
         <div class="pe-row">
           <label>Sätze</label>
           <div class="stepper">
             <button type="button" data-step="-1" aria-label="Weniger">−</button>
             <span id="es-sets">${v.sets}</span>
             <button type="button" data-step="1" aria-label="Mehr">+</button>
           </div>
         </div>
         <label class="pe-label">Wiederholungen</label>
         <input id="es-reps" value="${escapeHtml(v.reps)}" autocomplete="off" />
         <div class="pe-presets">${REP_PRESETS.map((r) => `<button type="button" class="pe-preset${r === v.reps ? " on" : ""}" data-reps="${escapeHtml(r)}">${escapeHtml(r)}</button>`).join("")}</div>
         <label class="pe-label">Pause</label>
         <div class="pe-presets">${REST_PRESETS.map((r) => `<button type="button" class="pe-preset${r === v.rest ? " on" : ""}" data-rest="${r}">${formatRest(r)}</button>`).join("")}
           <input id="es-rest" type="number" inputmode="numeric" min="0" max="900" step="5" value="${v.rest}" aria-label="Pause in Sekunden" class="pe-rest-input" /><span class="pe-unit">Sek.</span>
         </div>
         <label class="pe-label">Abschnitt</label>
         <div class="pe-presets">${sections.map((s) => `<button type="button" class="pe-preset${s === v.section ? " on" : ""}" data-section="${escapeHtml(s)}">${escapeHtml(s)}</button>`).join("")}
           <button type="button" class="pe-preset" data-section-new>+ Neu</button>
         </div>
         <label class="pe-label">Notiz (optional)</label>
         <textarea id="es-notes" rows="2" placeholder="z. B. Griffbreite, Tempo, Dropset">${escapeHtml(ex.notes || "")}</textarea>
       </div>
       <div class="pe-actions">
         <button type="button" class="pe-act" id="es-up" ${idx <= 0 ? "disabled" : ""}>↑<span>Hoch</span></button>
         <button type="button" class="pe-act" id="es-down" ${idx >= dayEx.length - 1 ? "disabled" : ""}>↓<span>Runter</span></button>
         <button type="button" class="pe-act" id="es-swap">⇄<span>Tauschen</span></button>
         ${lib ? `<button type="button" class="pe-act" id="es-demo">▶<span>Ansehen</span></button>` : ""}
         <button type="button" class="pe-act danger" id="es-del">🗑<span>Löschen</span></button>
       </div>
       <button type="button" class="btn btn-primary" id="es-save">Speichern</button>`,
      (sheet, close) => {
        const mark = (attr, val) => sheet.querySelectorAll(`[${attr}]`).forEach((b) => b.classList.toggle("on", b.getAttribute(attr) === String(val)));
        sheet.querySelectorAll("[data-step]").forEach((b) =>
          b.addEventListener("click", () => {
            v.sets = Math.min(20, Math.max(1, v.sets + Number(b.dataset.step)));
            sheet.querySelector("#es-sets").textContent = v.sets;
          })
        );
        const repsIn = sheet.querySelector("#es-reps");
        repsIn.addEventListener("input", () => mark("data-reps", repsIn.value.trim()));
        sheet.querySelectorAll("[data-reps]").forEach((b) =>
          b.addEventListener("click", () => {
            repsIn.value = b.dataset.reps;
            mark("data-reps", b.dataset.reps);
          })
        );
        const restIn = sheet.querySelector("#es-rest");
        restIn.addEventListener("input", () => mark("data-rest", restIn.value));
        sheet.querySelectorAll("[data-rest]").forEach((b) =>
          b.addEventListener("click", () => {
            restIn.value = b.dataset.rest;
            mark("data-rest", b.dataset.rest);
          })
        );
        sheet.querySelectorAll("[data-section]").forEach((b) =>
          b.addEventListener("click", () => {
            v.section = b.dataset.section;
            mark("data-section", v.section);
          })
        );
        sheet.querySelector("[data-section-new]").addEventListener("click", (ev) => {
          const name = prompt("Name des Abschnitts (z. B. „Superset A“):", "");
          if (!name || !name.trim()) return;
          v.section = name.trim();
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = "pe-preset on";
          btn.textContent = v.section;
          btn.setAttribute("data-section", v.section);
          ev.target.before(btn);
          mark("data-section", v.section);
        });

        const save = async () => {
          const patch = {
            target_sets: v.sets,
            target_reps: repsIn.value.trim() || "8-12",
            rest_seconds: restIn.value === "" ? null : Math.max(0, parseInt(restIn.value, 10) || 0),
            section_name: v.section,
            notes: sheet.querySelector("#es-notes").value.trim() || null,
          };
          if ((patch.notes || null) !== (ex.notes || null)) patch.notes_updated_at = new Date().toISOString();
          return run(supabase.from("exercises").update(patch).eq("id", ex.id));
        };
        sheet.querySelector("#es-save").addEventListener("click", async () => {
          if (await save()) {
            close();
            reload();
          }
        });
        const move = async (dir) => {
          const other = dayEx[idx + dir];
          if (!other) return;
          await save();
          const a = ex.order_index ?? idx, b = other.order_index ?? idx + dir;
          const ok = await run(
            Promise.all([
              supabase.from("exercises").update({ order_index: a === b ? b + dir : b }).eq("id", ex.id),
              supabase.from("exercises").update({ order_index: a }).eq("id", other.id),
            ]).then((r) => r.find((x) => x.error) || { error: null })
          );
          if (ok) {
            close();
            reload();
          }
        };
        sheet.querySelector("#es-up").addEventListener("click", () => move(-1));
        sheet.querySelector("#es-down").addEventListener("click", () => move(1));
        sheet.querySelector("#es-swap").addEventListener("click", () => {
          close();
          swapExercise(ex, helpers, () => reload());
        });
        sheet.querySelector("#es-demo")?.addEventListener("click", () => openExerciseDemo(lib));
        sheet.querySelector("#es-del").addEventListener("click", async () => {
          if (!confirm(`„${ex.name}“ aus dem Trainingstag löschen? Gespeicherte Trainingswerte dazu gehen verloren.`)) return;
          if (await run(supabase.from("exercises").delete().eq("id", ex.id), "Übung gelöscht")) {
            close();
            reload();
          }
        });
      }
    );
  }

  function openDayMenu(day) {
    if (!day) return;
    const blockDays = state.tree.days.filter((d) => d.block_id === day.block_id);
    const i = blockDays.findIndex((d) => d.id === day.id);
    openSheet(
      `<div class="sheet-head"><span class="eyebrow">Trainingstag</span><div class="sheet-title">${escapeHtml(day.name)}</div></div>
       <button type="button" class="sheet-item" data-a="train"><span class="si-icon">▶</span>Diesen Tag trainieren</button>
       <button type="button" class="sheet-item" data-a="rename"><span class="si-icon">✎</span>Umbenennen</button>
       <button type="button" class="sheet-item" data-a="dup" ${blockDays.length >= MAX_DAYS ? "disabled" : ""}><span class="si-icon">⧉</span>Duplizieren (mit Übungen)</button>
       ${i > 0 ? `<button type="button" class="sheet-item" data-a="up"><span class="si-icon">↑</span>Nach oben</button>` : ""}
       ${i < blockDays.length - 1 ? `<button type="button" class="sheet-item" data-a="down"><span class="si-icon">↓</span>Nach unten</button>` : ""}
       <button type="button" class="sheet-item danger" data-a="del"><span class="si-icon">🗑</span>Tag löschen</button>
       <button type="button" class="btn btn-secondary" data-a="close" style="margin-top:6px;">Schließen</button>`,
      (sheet, close) => {
        sheet.querySelectorAll("[data-a]").forEach((b) =>
          b.addEventListener("click", async () => {
            const a = b.dataset.a;
            if (a === "close") return close();
            if (a === "train") {
              close();
              return helpers.push({ name: "trainingStart", params: { planId: plan.id, planName: plan.name, dayId: day.id } });
            }
            if (a === "rename") {
              const name = prompt("Name des Trainingstages:", day.name);
              if (!name || !name.trim()) return;
              if (await run(supabase.from("training_days").update({ name: name.trim() }).eq("id", day.id))) {
                close();
                reload();
              }
            }
            if (a === "dup") {
              close();
              await duplicateDay(day, day.block_id, `${day.name} (Kopie)`, nextIndex(blockDays));
              helpers.toast("Tag dupliziert");
              reload();
            }
            if (a === "up" || a === "down") {
              const other = blockDays[i + (a === "up" ? -1 : 1)];
              const ok = await run(
                Promise.all([
                  supabase.from("training_days").update({ order_index: other.order_index }).eq("id", day.id),
                  supabase.from("training_days").update({ order_index: day.order_index }).eq("id", other.id),
                ]).then((r) => r.find((x) => x.error) || { error: null })
              );
              if (ok) {
                close();
                reload();
              }
            }
            if (a === "del") {
              if (!confirm(`„${day.name}“ mit allen Übungen und gespeicherten Werten löschen?`)) return;
              if (await run(supabase.from("training_days").delete().eq("id", day.id), "Trainingstag gelöscht")) {
                close();
                reload();
              }
            }
          })
        );
      }
    );
  }

  async function duplicateDay(day, blockId, name, orderIndex) {
    const { data: nd, error: e } = await supabase
      .from("training_days")
      .insert({ block_id: blockId, name, order_index: orderIndex })
      .select()
      .single();
    if (e) return showErrorToast(helpers, e);
    const exs = state.tree.exercises.filter((x) => x.training_day_id === day.id);
    if (exs.length) {
      const rows = exs.map(({ section_name, section_order, name: n, target_sets, target_reps, rest_seconds, notes, order_index }) => ({
        training_day_id: nd.id, section_name, section_order, name: n, target_sets, target_reps, rest_seconds, notes, order_index,
      }));
      const { error: e2 } = await supabase.from("exercises").insert(rows);
      if (e2) showErrorToast(helpers, e2);
    }
    return nd;
  }

  function openBlockMenu(block) {
    if (!block) return;
    const { blocks, days } = state.tree;
    const i = blocks.findIndex((b) => b.id === block.id);
    openSheet(
      `<div class="sheet-head"><span class="eyebrow">Trainingsblock</span><div class="sheet-title">${escapeHtml(block.name)}</div>
         <p class="sheet-hint" style="margin:4px 0 0;">Ein Block ist eine Trainingsphase, z. B. 4 Wochen Aufbau. Für den nächsten Block einfach duplizieren und anpassen.</p></div>
       <button type="button" class="sheet-item" data-a="new"><span class="si-icon">+</span>Neuer Block</button>
       <button type="button" class="sheet-item" data-a="rename"><span class="si-icon">✎</span>Umbenennen</button>
       <button type="button" class="sheet-item" data-a="notes"><span class="si-icon">📝</span>Beschreibung ${block.notes ? "ändern" : "hinzufügen"}</button>
       <button type="button" class="sheet-item" data-a="dup"><span class="si-icon">⧉</span>Block duplizieren (mit allen Tagen)</button>
       ${i > 0 ? `<button type="button" class="sheet-item" data-a="left"><span class="si-icon">←</span>Nach vorne</button>` : ""}
       ${i < blocks.length - 1 ? `<button type="button" class="sheet-item" data-a="right"><span class="si-icon">→</span>Nach hinten</button>` : ""}
       <button type="button" class="sheet-item danger" data-a="del"><span class="si-icon">🗑</span>Block löschen</button>
       <button type="button" class="btn btn-secondary" data-a="close" style="margin-top:6px;">Schließen</button>`,
      (sheet, close) => {
        sheet.querySelectorAll("[data-a]").forEach((b) =>
          b.addEventListener("click", async () => {
            const a = b.dataset.a;
            if (a === "close") return close();
            if (a === "new") {
              close();
              return addBlock();
            }
            if (a === "rename" || a === "notes") {
              const val = prompt(a === "rename" ? "Name des Blocks:" : "Beschreibung (z. B. „4 Wochen, 3× pro Woche“):", (a === "rename" ? block.name : block.notes) || "");
              if (val === null || (a === "rename" && !val.trim())) return;
              const patch = a === "rename" ? { name: val.trim() } : { notes: val.trim() || null };
              if (await run(supabase.from("blocks").update(patch).eq("id", block.id))) {
                close();
                reload();
              }
            }
            if (a === "dup") {
              close();
              const { data: nb, error: e } = await supabase
                .from("blocks")
                .insert({ plan_id: plan.id, name: `${block.name} (Kopie)`, notes: block.notes, order_index: nextIndex(blocks) })
                .select()
                .single();
              if (e) return showErrorToast(helpers, e);
              for (const d of days.filter((x) => x.block_id === block.id)) await duplicateDay(d, nb.id, d.name, d.order_index);
              helpers.toast("Block dupliziert");
              state.blockId = nb.id;
              reload();
            }
            if (a === "left" || a === "right") {
              const other = blocks[i + (a === "left" ? -1 : 1)];
              const ok = await run(
                Promise.all([
                  supabase.from("blocks").update({ order_index: other.order_index }).eq("id", block.id),
                  supabase.from("blocks").update({ order_index: block.order_index }).eq("id", other.id),
                ]).then((r) => r.find((x) => x.error) || { error: null })
              );
              if (ok) {
                close();
                reload();
              }
            }
            if (a === "del") {
              if (!confirm(`Block „${block.name}“ mit allen Trainingstagen, Übungen und gespeicherten Werten löschen?`)) return;
              if (await run(supabase.from("blocks").delete().eq("id", block.id), "Block gelöscht")) {
                close();
                state.blockId = null;
                reload();
              }
            }
          })
        );
      }
    );
  }

  function openPlansSheet() {
    openSheet(
      `<div class="sheet-head"><span class="eyebrow">Trainingspläne</span><div class="sheet-title">Plan wählen</div></div>
       ${plans
         .map(
           (p) => `<button type="button" class="sheet-item" data-open="${p.id}"><span class="si-icon">${p.is_active ? "★" : "☆"}</span><span style="flex:1;min-width:0;">${escapeHtml(p.name)}${p.id === plan.id ? '<span class="lp-meta">wird bearbeitet</span>' : ""}</span></button>`
         )
         .join("")}
       <div class="pe-sheet-sep"></div>
       ${!plan.is_active ? `<button type="button" class="sheet-item" data-a="activate"><span class="si-icon">★</span>„${escapeHtml(plan.name)}“ als aktiven Plan setzen</button>` : ""}
       <button type="button" class="sheet-item" data-a="new"><span class="si-icon">+</span>Neuer Trainingsplan</button>
       <button type="button" class="sheet-item" data-a="import"><span class="si-icon">⬆️</span>Plan importieren (JSON)</button>
       <button type="button" class="sheet-item danger" data-a="del"><span class="si-icon">🗑</span>„${escapeHtml(plan.name)}“ löschen</button>
       <button type="button" class="btn btn-secondary" data-a="close" style="margin-top:6px;">Schließen</button>`,
      (sheet, close) => {
        sheet.querySelectorAll("[data-open]").forEach((b) =>
          b.addEventListener("click", () => {
            close();
            plan = plans.find((p) => p.id === b.dataset.open);
            params.planId = plan.id;
            state.blockId = null;
            state.open = new Set();
            state.initialized = false;
            reload();
          })
        );
        sheet.querySelectorAll("[data-a]").forEach((b) =>
          b.addEventListener("click", async () => {
            const a = b.dataset.a;
            if (a === "close") return close();
            if (a === "import") {
              close();
              return helpers.push({ name: "planImport", params: {} });
            }
            if (a === "activate") {
              const { error: e } = await setActivePlan(supabase, plan.id);
              if (e) return showErrorToast(helpers, e);
              plans.forEach((p) => (p.is_active = p.id === plan.id));
              helpers.toast("Als aktiver Plan gesetzt");
              close();
              draw();
            }
            if (a === "new") {
              const name = prompt("Name des neuen Trainingsplans:", "Mein Trainingsplan");
              if (!name || !name.trim()) return;
              const makeActive = confirm("Den neuen Plan gleich als aktiven Plan auf der Startseite setzen?");
              if (makeActive) await supabase.from("plans").update({ is_active: false }).eq("is_active", true);
              const { data, error: e } = await supabase
                .from("plans")
                .insert({ name: name.trim(), order_index: nextIndex(plans), is_active: makeActive })
                .select()
                .single();
              if (e) return showErrorToast(helpers, e);
              if (makeActive) plans.forEach((p) => (p.is_active = false));
              plans.push(data);
              plan = data;
              params.planId = plan.id;
              state.blockId = null;
              state.open = new Set();
              close();
              reload();
            }
            if (a === "del") {
              if (!confirm(`Plan „${plan.name}“ mit allen Blöcken, Tagen, Übungen und gespeicherten Werten löschen?`)) return;
              if (!(await run(supabase.from("plans").delete().eq("id", plan.id), "Plan gelöscht"))) return;
              plans = plans.filter((p) => p.id !== plan.id);
              close();
              if (!plans.length) return helpers.home();
              if (plan.is_active) {
                await setActivePlan(supabase, plans[0].id);
                plans[0].is_active = true;
              }
              plan = plans.find((p) => p.is_active) || plans[0];
              params.planId = plan.id;
              state.blockId = null;
              reload();
            }
          })
        );
      }
    );
  }

  reload();
}
