// ============================================================================
// MEINE NOTIZEN – alle Übungsnotizen (Spalte exercises.notes) auf einen Blick:
// Übung, Plan/Tag, Notiz, Datum der letzten Änderung, Haken "erledigt".
// Datum + Haken brauchen supabase/migrations/004_exercise_notes_meta.sql;
// ohne die Spalten funktioniert die Liste trotzdem (Haken dann nur auf diesem Gerät).
// ============================================================================
import { topBar, loadingSpinner, emptyState, escapeHtml, showErrorToast, openSheet } from "./ui.js";

const LOCAL_DONE_KEY = "tt_note_done_v1";
const localDone = {
  get() {
    try {
      return new Set(JSON.parse(localStorage.getItem(LOCAL_DONE_KEY) || "[]"));
    } catch {
      return new Set();
    }
  },
  set(id, val) {
    const s = this.get();
    val ? s.add(id) : s.delete(id);
    try {
      localStorage.setItem(LOCAL_DONE_KEY, JSON.stringify([...s]));
    } catch {
      /* ignorieren */
    }
  },
};

const isMissingColumn = (err) => !!err && (err.code === "42703" || err.code === "PGRST204" || /notes_(updated_at|done)/.test(err.message || ""));

const fmtDate = (iso) => {
  if (!iso) return "";
  const d = new Date(iso);
  return d.toLocaleDateString("de-DE", { day: "2-digit", month: "2-digit", year: "numeric" });
};

// Notizen laden (mit Plan-/Tag-Kontext). Gibt { items, hasMeta } zurück.
export async function loadNotes(supabase) {
  let hasMeta = true;
  let { data: ex, error } = await supabase.from("exercises").select("id,name,notes,notes_updated_at,notes_done,training_day_id,created_at");
  if (error && isMissingColumn(error)) {
    hasMeta = false;
    ({ data: ex, error } = await supabase.from("exercises").select("id,name,notes,training_day_id,created_at"));
  }
  if (error) throw error;
  const withNotes = (ex || []).filter((e) => e.notes && e.notes.trim());
  const dayIds = [...new Set(withNotes.map((e) => e.training_day_id))];
  let days = [];
  let blocks = [];
  let plans = [];
  if (dayIds.length) {
    ({ data: days } = await supabase.from("training_days").select("id,name,block_id").in("id", dayIds));
    const blockIds = [...new Set((days || []).map((d) => d.block_id))];
    if (blockIds.length) ({ data: blocks } = await supabase.from("blocks").select("id,name,plan_id").in("id", blockIds));
    const planIds = [...new Set((blocks || []).map((b) => b.plan_id))];
    if (planIds.length) ({ data: plans } = await supabase.from("plans").select("id,name,is_active").in("id", planIds));
  }
  const dayBy = new Map((days || []).map((d) => [d.id, d]));
  const blockBy = new Map((blocks || []).map((b) => [b.id, b]));
  const planBy = new Map((plans || []).map((p) => [p.id, p]));
  const ld = localDone.get();
  const items = withNotes.map((e) => {
    const day = dayBy.get(e.training_day_id);
    const plan = day && planBy.get(blockBy.get(day.block_id)?.plan_id);
    return {
      ...e,
      done: hasMeta ? !!e.notes_done : ld.has(e.id),
      date: hasMeta ? e.notes_updated_at || e.created_at : null,
      dayName: day?.name || "",
      planName: plan?.name || "",
      planActive: !!plan?.is_active,
    };
  });
  items.sort((a, b) => (b.date || "").localeCompare(a.date || "") || a.name.localeCompare(b.name));
  return { items, hasMeta };
}

// Startseiten-Button mit Anzahl offener Notizen
export async function renderNotesButton(btn, helpers) {
  if (!btn) return;
  btn.addEventListener("click", () => helpers.push({ name: "notes" }));
  try {
    const { items } = await loadNotes(helpers.supabase);
    const open = items.filter((i) => !i.done).length;
    if (btn.isConnected) btn.innerHTML = `📝 Meine Notizen${items.length ? ` <span class="notes-badge">${open} offen</span>` : ""}`;
  } catch {
    /* Button bleibt ohne Zahl */
  }
}

const state = { filter: "open" };

export async function renderNotesView(root, params, helpers) {
  root.innerHTML = topBar("Meine Notizen", "", { showBack: true, showLogout: true }) + loadingSpinner();
  const { supabase } = helpers;
  let data;
  try {
    data = await loadNotes(supabase);
  } catch (err) {
    return showErrorToast(helpers, err);
  }
  const { items, hasMeta } = data;

  function draw() {
    const open = items.filter((i) => !i.done);
    const done = items.filter((i) => i.done);
    const shown = state.filter === "open" ? open : state.filter === "done" ? done : items;
    root.innerHTML =
      topBar("Meine Notizen", `${items.length} Notiz${items.length === 1 ? "" : "en"} · ${open.length} offen`, { showBack: true, showLogout: true }) +
      `<div class="lib-chips">
         <button type="button" class="lib-chip${state.filter === "open" ? " on" : ""}" data-filter="open">Offen (${open.length})</button>
         <button type="button" class="lib-chip${state.filter === "done" ? " on" : ""}" data-filter="done">Erledigt (${done.length})</button>
         <button type="button" class="lib-chip${state.filter === "all" ? " on" : ""}" data-filter="all">Alle (${items.length})</button>
       </div>
       ${
         shown.length
           ? shown
               .map(
                 (n) => `
         <div class="note-row${n.done ? " done" : ""}">
           <button type="button" class="note-check${n.done ? " on" : ""}" data-done="${n.id}" aria-label="${n.done ? "Als offen markieren" : "Als erledigt markieren"}">${n.done ? "✓" : ""}</button>
           <div class="note-body" data-edit="${n.id}">
             <div class="note-head">
               <span class="note-ex">${escapeHtml(n.name)}</span>
               ${n.date ? `<span class="note-date">${fmtDate(n.date)}</span>` : ""}
             </div>
             ${n.planName || n.dayName ? `<div class="note-ctx">${escapeHtml([n.planName, n.dayName].filter(Boolean).join(" · "))}</div>` : ""}
             <div class="note-text">${escapeHtml(n.notes)}</div>
           </div>
         </div>`
               )
               .join("")
           : emptyState(
               "📝",
               items.length
                 ? state.filter === "open"
                   ? "Alles erledigt 💪"
                   : "Noch nichts abgehakt."
                 : "Noch keine Notizen. Im Training über ⋯ an einer Übung eine Notiz hinzufügen."
             )
       }
       ${hasMeta ? "" : `<p class="n-hint" style="text-align:center;">Für Datum und geräteübergreifendes Abhaken einmal <code>supabase/migrations/004_exercise_notes_meta.sql</code> im Supabase SQL Editor ausführen.</p>`}
       <div class="spacer"></div>`;

    root.querySelectorAll("[data-filter]").forEach((b) =>
      b.addEventListener("click", () => {
        state.filter = b.dataset.filter;
        draw();
      })
    );
    root.querySelectorAll("[data-done]").forEach((b) =>
      b.addEventListener("click", async () => {
        const n = items.find((i) => i.id === b.dataset.done);
        const val = !n.done;
        if (hasMeta) {
          const { error } = await supabase.from("exercises").update({ notes_done: val }).eq("id", n.id);
          if (error) return showErrorToast(helpers, error);
        } else {
          localDone.set(n.id, val);
        }
        n.done = val;
        helpers.toast(val ? "✓ Erledigt" : "Wieder offen");
        draw();
      })
    );
    root.querySelectorAll("[data-edit]").forEach((el) => el.addEventListener("click", () => edit(items.find((i) => i.id === el.dataset.edit))));
  }

  function edit(n) {
    openSheet(
      `<div class="sheet-head"><span class="eyebrow">${escapeHtml([n.planName, n.dayName].filter(Boolean).join(" · ") || "Notiz")}</span><div class="sheet-title">${escapeHtml(n.name)}</div></div>
       <textarea id="ne-text" maxlength="1000">${escapeHtml(n.notes || "")}</textarea>
       <div class="btn-row">
         <button type="button" class="btn btn-secondary" data-del>Löschen</button>
         <button type="button" class="btn btn-primary" data-save>Speichern</button>
       </div>`,
      (sheet, close) => {
        const save = async (text) => {
          const notes = text.trim() || null;
          const { error } = await supabase.from("exercises").update({ notes }).eq("id", n.id);
          if (error) return showErrorToast(helpers, error);
          close();
          if (!notes) {
            items.splice(items.indexOf(n), 1);
            helpers.toast("Notiz gelöscht");
          } else {
            n.notes = notes;
            if (hasMeta) n.date = new Date().toISOString();
            helpers.toast("📝 Notiz gespeichert");
          }
          draw();
        };
        sheet.querySelector("[data-save]").addEventListener("click", () => save(sheet.querySelector("#ne-text").value));
        sheet.querySelector("[data-del]").addEventListener("click", () => {
          if (confirm("Notiz wirklich löschen?")) save("");
        });
      }
    );
  }

  draw();
}
