// Übungsbibliothek: alle Übungen durchsuchen, nach Muskelgruppe filtern,
// Ausführung als 3D-Animation ansehen. Im Auswahl-Modus (params.pick) wird die
// gewählte Übung an "Übungen bearbeiten" zurückgegeben.
import { topBar, escapeHtml, emptyState } from "./ui.js";
import { EXERCISE_GROUPS, EXERCISE_TYPES, searchLibrary } from "./exercise-library.js";
import { MUSCLE_LABELS } from "./mannequin.js";
import { openExerciseDemo } from "./exercise-viewer-ui.js";

const state = { query: "", group: "", type: "" };
const TYPE_ICON = { Kraft: "🏋️", Ausdauer: "🫀", "Hyrox / Functional": "🔥", Mobilität: "🧘" };

export function renderLibraryView(root, params, helpers) {
  const pick = !!params.pick;

  function choose(libEx) {
    helpers.back({ prefillLibraryId: libEx.id });
  }

  const itemHtml = (e) => `
          <div class="list-item lib-item">
            <button type="button" class="lib-play" data-demo="${e.id}" aria-label="Ausführung ${escapeHtml(e.name)} ansehen">▶</button>
            <div class="grow card-tap" data-demo="${e.id}" style="cursor:pointer;">
              <div style="min-width:0;">
                <div class="card-title">${escapeHtml(e.name)}</div>
                <div class="card-meta">${escapeHtml(e.equipment)} · ${e.primary.map((m) => escapeHtml(MUSCLE_LABELS[m] || m)).join(", ")}</div>
              </div>
            </div>
            ${pick ? `<button type="button" class="btn btn-primary btn-sm lib-add" data-pick="${e.id}">+ Wählen</button>` : ""}
          </div>`;

  // Muskelgruppen-Chips: nur Gruppen zeigen, die es in der gewählten Trainingsart gibt
  function drawGroupChips() {
    const avail = new Set(searchLibrary("", "", state.type).map((e) => e.group));
    if (state.group && !avail.has(state.group)) state.group = "";
    const box = root.querySelector("#lib-chips");
    box.innerHTML =
      `<button type="button" class="lib-chip${state.group ? "" : " on"}" data-group="">Alle Muskeln</button>` +
      EXERCISE_GROUPS.filter((g) => avail.has(g))
        .map((g) => `<button type="button" class="lib-chip${state.group === g ? " on" : ""}" data-group="${escapeHtml(g)}">${escapeHtml(g)}</button>`)
        .join("");
    box.querySelectorAll("[data-group]").forEach((b) =>
      b.addEventListener("click", () => {
        state.group = b.dataset.group;
        box.querySelectorAll("[data-group]").forEach((x) => x.classList.toggle("on", x === b));
        drawList();
      })
    );
  }

  function drawList() {
    const items = searchLibrary(state.query, state.group, state.type);
    // Gliederung: Trainingsart → Muskelgruppe
    const byType = EXERCISE_TYPES.map((t) => ({
      t,
      groups: EXERCISE_GROUPS.map((g) => ({ g, items: items.filter((e) => e.type === t && e.group === g) })).filter((x) => x.items.length),
    })).filter((x) => x.groups.length);
    const showTypeHead = byType.length > 1 || !state.type;
    const list = root.querySelector("#lib-list");
    list.innerHTML = byType.length
      ? byType
          .map(
            ({ t, groups }) => `
        ${showTypeHead ? `<div class="lib-type-head">${TYPE_ICON[t] || ""} ${escapeHtml(t)} <span>${groups.reduce((n, x) => n + x.items.length, 0)}</span></div>` : ""}
        ${groups.map(({ g, items: its }) => `<div class="section-pill">${escapeHtml(g)}</div>${its.map(itemHtml).join("")}`).join("")}`
          )
          .join("")
      : emptyState("🔍", "Keine Übung gefunden. Andere Suche, Trainingsart oder Muskelgruppe probieren.");

    list.querySelectorAll("[data-demo]").forEach((el) =>
      el.addEventListener("click", () => {
        const e = items.find((x) => x.id === el.dataset.demo);
        openExerciseDemo(e, pick ? { pickLabel: "+ Diese Übung übernehmen", onPick: choose } : {});
      })
    );
    list.querySelectorAll("[data-pick]").forEach((el) =>
      el.addEventListener("click", () => choose(items.find((x) => x.id === el.dataset.pick)))
    );
  }

  root.innerHTML =
    topBar("Übungsbibliothek", pick ? "Übung für deinen Plan wählen" : `${searchLibrary("").length} Übungen mit 3D-Ausführung`, { showBack: true, showLogout: !pick }) +
    `<input class="lib-search" id="lib-search" type="search" placeholder="Suchen, z. B. Rudern, Laufen, Kettlebell …" value="${escapeHtml(state.query)}" autocomplete="off" />
     <div class="lib-chips lib-types" id="lib-types">
       <button type="button" class="lib-chip${state.type ? "" : " on"}" data-type="">Alle Arten</button>
       ${EXERCISE_TYPES.map((t) => `<button type="button" class="lib-chip${state.type === t ? " on" : ""}" data-type="${escapeHtml(t)}">${TYPE_ICON[t] || ""} ${escapeHtml(t)}</button>`).join("")}
     </div>
     <div class="lib-chips" id="lib-chips"></div>
     <div id="lib-list"></div>
     <div class="spacer"></div>`;

  root.querySelector("#lib-search").addEventListener("input", (e) => {
    state.query = e.target.value;
    drawList();
  });
  root.querySelectorAll("[data-type]").forEach((b) =>
    b.addEventListener("click", () => {
      state.type = b.dataset.type;
      root.querySelectorAll("[data-type]").forEach((x) => x.classList.toggle("on", x === b));
      drawGroupChips();
      drawList();
    })
  );
  drawGroupChips();
  drawList();
}
