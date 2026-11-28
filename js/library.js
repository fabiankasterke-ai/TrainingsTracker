// Übungsbibliothek: alle Übungen durchsuchen, nach Muskelgruppe filtern,
// Ausführung als 3D-Animation ansehen. Im Auswahl-Modus (params.pick) wird die
// gewählte Übung an "Übungen bearbeiten" zurückgegeben.
import { topBar, escapeHtml, emptyState } from "./ui.js";
import { EXERCISE_GROUPS, searchLibrary } from "./exercise-library.js";
import { MUSCLE_LABELS } from "./mannequin.js";
import { openExerciseDemo } from "./exercise-viewer-ui.js";

const state = { query: "", group: "" };

export function renderLibraryView(root, params, helpers) {
  const pick = !!params.pick;

  function choose(libEx) {
    helpers.back({ prefillLibraryId: libEx.id });
  }

  function drawList() {
    const items = searchLibrary(state.query, state.group);
    const byGroup = EXERCISE_GROUPS.map((g) => ({ g, items: items.filter((e) => e.group === g) })).filter((x) => x.items.length);
    const list = root.querySelector("#lib-list");
    list.innerHTML = byGroup.length
      ? byGroup
          .map(
            ({ g, items: its }) => `
        <div class="section-pill">${escapeHtml(g)}</div>
        ${its
          .map(
            (e) => `
          <div class="list-item lib-item">
            <button type="button" class="lib-play" data-demo="${e.id}" aria-label="Ausführung ${escapeHtml(e.name)} ansehen">▶</button>
            <div class="grow card-tap" data-demo="${e.id}" style="cursor:pointer;">
              <div style="min-width:0;">
                <div class="card-title">${escapeHtml(e.name)}</div>
                <div class="card-meta">${escapeHtml(e.equipment)} · ${e.primary.map((m) => escapeHtml(MUSCLE_LABELS[m] || m)).join(", ")}</div>
              </div>
            </div>
            ${pick ? `<button type="button" class="btn btn-primary btn-sm lib-add" data-pick="${e.id}">+ Wählen</button>` : ""}
          </div>`
          )
          .join("")}`
          )
          .join("")
      : emptyState("🔍", "Keine Übung gefunden. Andere Suche oder Muskelgruppe probieren.");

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
    `<input class="lib-search" id="lib-search" type="search" placeholder="Suchen, z. B. Rudern, Kabel, Waden …" value="${escapeHtml(state.query)}" autocomplete="off" />
     <div class="lib-chips" id="lib-chips">
       <button type="button" class="lib-chip${state.group ? "" : " on"}" data-group="">Alle</button>
       ${EXERCISE_GROUPS.map((g) => `<button type="button" class="lib-chip${state.group === g ? " on" : ""}" data-group="${escapeHtml(g)}">${escapeHtml(g)}</button>`).join("")}
     </div>
     <div id="lib-list"></div>
     <div class="spacer"></div>`;

  root.querySelector("#lib-search").addEventListener("input", (e) => {
    state.query = e.target.value;
    drawList();
  });
  root.querySelectorAll("[data-group]").forEach((b) =>
    b.addEventListener("click", () => {
      state.group = b.dataset.group;
      root.querySelectorAll("[data-group]").forEach((x) => x.classList.toggle("on", x === b));
      drawList();
    })
  );
  drawList();
}
