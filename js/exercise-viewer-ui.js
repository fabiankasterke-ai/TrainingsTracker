// Vollbild-Ansicht "Ausführung": 3D-Animation + Zielmuskeln + Hinweise.
// Wird aus dem Trainings-Log, der Übungsbibliothek und "Übungen bearbeiten" geöffnet.
import { escapeHtml, openSheet } from "./ui.js";
import { createExerciseViewer, MUSCLE_LABELS } from "./mannequin.js";
import { EXERCISE_LIBRARY, EXERCISE_GROUPS, EXERCISE_TYPES, searchLibrary, setManualLink } from "./exercise-library.js";

let current = null; // { el, viewer, hist }

// Zurück-Geste des Systems (Android-Zurück, Browser-Zurück) schließt die Ansicht
window.addEventListener("popstate", () => {
  if (current?.hist) {
    current.hist = false;
    closeExerciseDemo();
  }
});

export function closeExerciseDemo() {
  if (!current) return;
  const c = current;
  current = null;
  c.viewer?.destroy();
  c.el.remove();
  document.body.classList.remove("demo-open");
  // eigenen Verlaufseintrag wieder entfernen, damit "Zurück" danach normal funktioniert
  if (c.hist && history.state?.demo) history.back();
}

// Nach rechts wischen = zurück. Im 3D-Bereich (dort dreht Wischen die Figur)
// nur vom linken Rand aus, sonst überall in der Ansicht.
function enableSwipeBack(overlay, panel, stage, onClose) {
  let sx = 0, sy = 0, st = 0, dx = 0, mode = null;
  panel.addEventListener("touchstart", (e) => {
    if (e.touches.length !== 1) { mode = "off"; return; }
    const t = e.touches[0];
    sx = t.clientX; sy = t.clientY; st = Date.now(); dx = 0;
    const inStage = stage.contains(e.target);
    const edge = sx - panel.getBoundingClientRect().left < 28;
    mode = inStage && !edge ? "off" : null;
    if (inStage && edge) e.stopPropagation(); // Figur nicht drehen
  }, { passive: true, capture: true });
  panel.addEventListener("touchmove", (e) => {
    if (mode === "off" || e.touches.length !== 1) return;
    const t = e.touches[0];
    const mx = t.clientX - sx, my = t.clientY - sy;
    if (mode === null) {
      if (Math.abs(mx) < 10 && Math.abs(my) < 10) return;
      mode = mx > 0 && Math.abs(mx) > Math.abs(my) * 1.2 ? "swipe" : "off";
      if (mode === "swipe") panel.style.transition = "none";
    }
    if (mode === "swipe") {
      e.preventDefault();
      e.stopPropagation();
      dx = Math.max(0, mx);
      panel.style.transform = `translateX(${dx}px)`;
      overlay.style.backgroundColor = `rgba(0,0,0,${0.7 * Math.max(0.2, 1 - dx / panel.offsetWidth)})`;
    }
  }, { passive: false, capture: true });
  const end = () => {
    if (mode !== "swipe") { mode = null; return; }
    mode = null;
    const fast = dx > 40 && dx / Math.max(1, Date.now() - st) > 0.5;
    panel.style.transition = "transform 0.2s ease";
    if (dx > panel.offsetWidth * 0.3 || fast) {
      panel.style.transform = "translateX(100%)";
      setTimeout(onClose, 180);
    } else {
      panel.style.transform = "";
      overlay.style.backgroundColor = "";
    }
  };
  panel.addEventListener("touchend", end, { capture: true });
  panel.addEventListener("touchcancel", end, { capture: true });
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
        <button type="button" class="demo-back" data-demo-close aria-label="Zurück zur Übersicht">‹ Zurück</button>
        <div style="min-width:0;flex:1;">
          <span class="eyebrow">${escapeHtml(libEx.group)} · ${escapeHtml(libEx.equipment)}</span>
          <div class="demo-title">${escapeHtml(libEx.name)}</div>
        </div>
      </div>
      <div class="demo-swipe-hint">Tipp: nach rechts wischen = zurück</div>
      <div class="demo-stage" id="demo-stage">
        <div class="demo-loading">3D-Ansicht lädt …</div>
        <div class="demo-views">
          <button type="button" data-view="front">Vorne</button>
          <button type="button" data-view="side">Seite</button>
          <button type="button" data-view="back">Hinten</button>
        </div>
        <div class="demo-hint">Wischen = drehen · 2 Finger = zoomen</div>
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
  current = { el, viewer: null, hist: false };
  const mine = current;
  try {
    history.pushState({ ...(history.state || {}), demo: true }, "");
    mine.hist = true;
  } catch {}

  el.addEventListener("click", (e) => {
    if (e.target === el) closeExerciseDemo();
  });
  el.querySelectorAll("[data-demo-close]").forEach((b) => b.addEventListener("click", closeExerciseDemo));
  enableSwipeBack(el, el.querySelector(".demo-panel"), el.querySelector("#demo-stage"), closeExerciseDemo);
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
// opts.group: Übungen dieser Muskelgruppe zuerst zeigen; opts.hint: Zeile unter dem Titel
// opts.onCustom(name): zusätzlich "Eigene Übung" mit frei getipptem Namen anbieten
export function openLibraryPicker(title, onSelect, opts = {}) {
  openSheet(
    `<div class="sheet-head">
       <span class="eyebrow">Übungsbibliothek</span>
       <div class="sheet-title">${escapeHtml(title)}</div>
       ${opts.hint ? `<div class="lp-hint">${escapeHtml(opts.hint)}</div>` : ""}
     </div>
     <input class="lib-search" id="lp-search" placeholder="${opts.onCustom ? "Suchen oder eigenen Namen tippen" : "Suchen, z. B. Rudern"}" autocomplete="off" />
     <div class="lib-chips lib-types" id="lp-types">
       <button type="button" class="lib-chip on" data-type="">Alle</button>
       ${EXERCISE_TYPES.map((t) => `<button type="button" class="lib-chip" data-type="${escapeHtml(t)}">${escapeHtml(t)}</button>`).join("")}
     </div>
     <div class="lp-list" id="lp-list"></div>
     <button type="button" class="btn btn-secondary" id="lp-cancel" style="margin-top:8px;">Abbrechen</button>`,
    (sheet, close) => {
      const list = sheet.querySelector("#lp-list");
      const item = (e) => `<button type="button" class="sheet-item" data-id="${e.id}"><span class="si-icon">▶</span><span style="flex:1;min-width:0;">${escapeHtml(e.name)}<span class="lp-meta">${escapeHtml(e.group)} · ${escapeHtml(e.equipment)}</span></span></button>`;
      let q = "", type = "";
      const draw = () => {
        const items = searchLibrary(q, "", type);
        const same = opts.group ? items.filter((e) => e.group === opts.group) : [];
        const rest = opts.group ? items.filter((e) => e.group !== opts.group) : items;
        // übrige Übungen nach Trainingsart gegliedert
        const restHtml = EXERCISE_TYPES.map((t) => ({ t, its: rest.filter((e) => e.type === t) }))
          .filter((x) => x.its.length)
          .map(({ t, its }) => `<div class="lp-sec">${escapeHtml(same.length ? `Weitere · ${t}` : t)}</div>${its.map(item).join("")}`)
          .join("");
        const exact = items.some((e) => e.name.toLowerCase() === q.trim().toLowerCase());
        const custom =
          opts.onCustom && q.trim() && !exact
            ? `<button type="button" class="sheet-item lp-custom" id="lp-custom"><span class="si-icon">✎</span><span style="flex:1;min-width:0;">Eigene Übung „${escapeHtml(q.trim())}“<span class="lp-meta">ohne 3D-Ansicht, Name frei gewählt</span></span></button>`
            : "";
        list.innerHTML =
          custom +
          (items.length
            ? (same.length ? `<div class="lp-sec">Gleiche Muskelgruppe: ${escapeHtml(opts.group)}</div>${same.map(item).join("")}` : "") + restHtml
            : `<p class="muted" style="padding:8px 4px;">Nichts in der Bibliothek gefunden.</p>`);
        list.querySelector("#lp-custom")?.addEventListener("click", () => {
          close();
          opts.onCustom(q.trim());
        });
        list.querySelectorAll("[data-id]").forEach((b) =>
          b.addEventListener("click", () => {
            close();
            onSelect(EXERCISE_LIBRARY.find((e) => e.id === b.dataset.id));
          })
        );
      };
      draw();
      sheet.querySelector("#lp-search").addEventListener("input", (e) => {
        q = e.target.value;
        draw();
      });
      sheet.querySelectorAll("[data-type]").forEach((b) =>
        b.addEventListener("click", () => {
          type = b.dataset.type;
          sheet.querySelectorAll("[data-type]").forEach((x) => x.classList.toggle("on", x === b));
          draw();
        })
      );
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
