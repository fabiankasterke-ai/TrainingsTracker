// Übung im Trainingsplan austauschen: andere Übung aus der Bibliothek wählen,
// Sätze, Wiederholungen, Pause, Abschnitt und Reihenfolge bleiben unverändert.
//
// Die gespeicherten Gewichte hängen an der Übungs-Zeile (logs.exercise_id). Damit
// beim neuen Training nicht die alten Werte der vorherigen Übung als "letztes Mal"
// erscheinen, bekommt die Zeile beim Tausch ein neues Startdatum (created_at).
// Ältere Einträge bleiben in der Datenbank, werden für die neue Übung aber
// ausgeblendet (siehe logsSince).
import { openLibraryPicker } from "./exercise-viewer-ui.js";
import { findLibraryExercise } from "./exercise-library.js";
import { formatRest } from "./ui.js";

export function swapExercise(ex, helpers, onDone) {
  const current = findLibraryExercise(ex.name);
  openLibraryPicker(
    `Tauschen: ${ex.name}`,
    async (libEx) => {
      if (!libEx || libEx.name === ex.name) return;
      const { error } = await helpers.supabase
        .from("exercises")
        .update({ name: libEx.name, created_at: new Date().toISOString() })
        .eq("id", ex.id);
      if (error) {
        helpers.toast("Tauschen hat nicht geklappt: " + (error.message || error));
        return;
      }
      helpers.toast(`Getauscht: ${libEx.name}`);
      onDone?.(libEx);
    },
    { group: current?.group, hint: `${ex.target_sets} Sätze × ${ex.target_reps}${ex.rest_seconds ? ` · Pause ${formatRest(ex.rest_seconds)}` : ""} bleiben gleich` }
  );
}

// Nur Einträge, die nach dem (letzten) Anlegen/Tauschen der Übung gespeichert wurden
export function logsSince(exercises, logs) {
  const start = new Map(exercises.map((e) => [e.id, e.created_at ? Date.parse(e.created_at) : 0]));
  return (logs || []).filter((l) => {
    const s = start.get(l.exercise_id);
    if (!s || !l.created_at) return true;
    return Date.parse(l.created_at) >= s - 1000;
  });
}
