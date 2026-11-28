// Vollbild-Ansicht "Ausführung": 3D-Animation + Zielmuskeln + Hinweise.
// Wird aus dem Trainings-Log, der Übungsbibliothek und "Übungen bearbeiten" geöffnet.
import { escapeHtml, openSheet } from "./ui.js";
import { createExerciseViewer, MUSCLE_LABELS } from "./mannequin.js";
import { EXERCISE_LIBRARY, EXERCISE_GROUPS, searchLibrary, setManualLink } from "./exercise-library.js";

let current = null; // { el, viewer }

export function closeExerciseDemo() {
  if (!current) return;
  current.viewer?.destroy();
  current.el.remove();
  current = null;
  document.body.classList.remove("demo-open");
}

// libEx = Bibliothekseintrag. opts.pickLabel + opts.onPick → zusätzlicher Button
// (z. B. "Übung übernehmen"); opts.onRelink → Link "Andere Übung zuordnen".
export async function openExerciseDemo(libEx, opts = {}) {
  closeExerciseDemo();
  const el = document.createElement("div");
  el.className = "demo-overlay";
  const tag = (m, cls, suffix) => `<span class="muscle-tag ${cls}"><span class="dot"></span>${escapeHtml(MUSCLE_LABELS[m] || m)}${suffix}</span>`;
  el.innerHTML = `
    <div class="demo-panel" role="dialog" aria-modal="true" aria-label="Ausführung ${escapeHtml(libEx.name)}">
      <div class="demo-head">
        <div style="min-width:0;">
          <span class="eyebrow">${escapeHtml(libEx.group)} · ${escapeHtml(libEx.equipment)}</span>
          <div class="demo-title">${escapeHtml(libEx.name)}</div>
        </div>
        <button type="button" class="icon-btn" data-demo-close aria-label="Schließen">✕</button>
      </div>
      <div class="demo-stage" id="demo-stage">
        <div class="demo-loading">3D-Ansicht lädt …</div>
        <div class="demo-views">
          <button type="button" data-view="front">Vorne</button>
          <button type="button" data-view="side">Seite</button>
          <button type="button" data-view="back">Hinten</button>
        </div>
        <div class="demo-hint">Wischen = drehen · zwei Finger = zoomen</div>
        <div class="demo-ctrl">
          <button type="button" data-speed>1×</button>
          <button type="button" data-play aria-label="Pause">❚❚</button>
        </div>
      </div>
      <div class="demo-body">
        <div class="muscle-tags">
          ${libEx.primary.map((m) => tag(m, "primary", "")).join("")}
          ${libEx.secondary.map((m) => tag(m, "secondary", "")).join("")}
        </div>
        <ul class="demo-cues">${libEx.cues.map((c) => `<li>${escapeHtml(c)}</li>`).join("")}</ul>
        ${opts.onPick ? `<button type="button" class="btn btn-primary" data-demo-pick>${escapeHtml(opts.pickLabel || "Übernehmen")}</button>` : ""}
        ${opts.onRelink ? `<button type="button" class="link-btn" data-demo-relink>Falsche Übung? Andere zuordnen</button>` : ""}
        <p class="demo-note">Stilisierte Darstellung zur Orientierung – ersetzt keine Technik-Einweisung.</p>
      </div>
    </div>`;
  document.body.appendChild(el);
  document.body.classList.add("demo-open");
  current = { el, viewer: null };
  const mine = current;

  el.addEventListener("click", (e) => {
    if (e.target === el) closeExerciseDemo();
  });
  el.querySelector("[data-demo-close]").addEventListener("click", closeExerciseDemo);
  el.querySelector("[data-demo-pick]")?.addEventListener("click", () => {
    closeExerciseDemo();
    opts.onPick(libEx);
  });
  el.querySelector("[data-demo-relink]")?.addEventListener("click", () => {
    closeExerciseDemo();
    opts.onRelink();
  });

  const stage = el.querySelector("#demo-stage");
  try {
    const viewer = await createExerciseViewer(stage, libEx);
    if (current !== mine) {
      viewer.destroy(); // inzwischen geschlossen
      return;
    }
    mine.viewer = viewer;
    stage.querySelector(".demo-loading")?.remove();
    el.querySelectorAll("[data-view]").forEach((b) => b.addEventListener("click", () => viewer.setView(b.dataset.view)));
    el.querySelector("[data-play]").addEventListener("click", (e) => {
      const playing = viewer.togglePlay();
      e.currentTarget.textContent = playing ? "❚❚" : "▶";
    });
    el.querySelector("[data-speed]").addEventListener("click", (e) => {
      const sp = viewer.toggleSpeed();
      e.currentTarget.textContent = sp === 1 ? "1×" : "0,5×";
    });
  } catch (err) {
    console.error(err);
    const l = stage.querySelector(".demo-loading");
    if (l) l.textContent = "3D-Ansicht konnte nicht geladen werden (offline beim ersten Öffnen?).";
  }
}

// Bottom-Sheet: Übung aus der Bibliothek auswählen (für manuelle Zuordnung)
export function openLibraryPicker(title, onSelect) {
  openSheet(
    `<div class="sheet-head">
       <span class="eyebrow">Übungsbibliothek</span>
       <div class="sheet-title">${escapeHtml(title)}</div>
     </div>
     <input class="lib-search" id="lp-search" placeholder="Suchen, z. B. Rudern" autocomplete="off" />
     <div class="lp-list" id="lp-list"></div>
     <button type="button" class="btn btn-secondary" id="lp-cancel" style="margin-top:8px;">Abbrechen</button>`,
    (sheet, close) => {
      const list = sheet.querySelector("#lp-list");
      const draw = (q) => {
        const items = searchLibrary(q);
        list.innerHTML = items.length
          ? items.map((e) => `<button type="button" class="sheet-item" data-id="${e.id}"><span class="si-icon">▶</span><span style="flex:1;min-width:0;">${escapeHtml(e.name)}<span class="lp-meta">${escapeHtml(e.group)}</span></span></button>`).join("")
          : `<p class="muted" style="padding:8px 4px;">Nichts gefunden.</p>`;
        list.querySelectorAll("[data-id]").forEach((b) =>
          b.addEventListener("click", () => {
            close();
            onSelect(EXERCISE_LIBRARY.find((e) => e.id === b.dataset.id));
          })
        );
      };
      draw("");
      sheet.querySelector("#lp-search").addEventListener("input", (e) => draw(e.target.value));
      sheet.querySelector("#lp-cancel").addEventListener("click", close);
    }
  );
}

// Zuordnung "Übungsname im Plan" → Bibliothekseintrag speichern und danach Demo öffnen
export function relinkExercise(exerciseName, onDone) {
  openLibraryPicker(`Zuordnen: ${exerciseName}`, (libEx) => {
    setManualLink(exerciseName, libEx.id);
    onDone?.(libEx);
    openExerciseDemo(libEx, { onRelink: () => relinkExercise(exerciseName, onDone) });
  });
}

export { EXERCISE_GROUPS };
