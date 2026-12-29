import { supabase, isConfigured, authLink } from "./supabaseClient.js";
import { renderAuthScreen, signOut } from "./auth.js";
import { renderPlansView, renderBlocksView, renderDaysView, renderExercisesEditView } from "./plan.js";
import { renderLogView } from "./workout.js";
import { renderHomeView } from "./dashboard.js";
import { renderExerciseHistoryView } from "./history.js";
import { renderImportView } from "./import.js";
import { keepAwake } from "./wakelock.js";
import { closeSheet } from "./ui.js";
import { renderLibraryView } from "./library.js";
import { renderNutritionView, renderNutritionImportView, renderFoodsView } from "./nutrition.js";
import { renderNotesView } from "./notes.js";
import { renderNutritionBuilderView } from "./nutrition-builder.js";
import { closeExerciseDemo } from "./exercise-viewer-ui.js";
import { renderConsentView, renderOnboardingView } from "./onboarding.js";
import { renderSettingsView } from "./settings.js";
import { renderNewPasswordView } from "./password.js";
import { renderTrainingStartView } from "./training-start.js";
import { renderPlanEditorView } from "./plan-editor.js";
import { renderDiaryView } from "./diary.js";
import { renderCheckinView } from "./checkin.js";
import { renderCoachClientsView, renderCoachClientView } from "./coach.js";
import { loadProfile, needsPrivacy, needsOnboarding, clearProfileCache } from "./profile.js";
import "./timer.js"; // stellt einen laufenden Pausen-Timer nach App-Neustart wieder her

const appRoot = document.getElementById("app");

let viewStack = [{ name: "auth", params: { mode: "login" } }];
let currentUser = null;

const registry = {
  auth: (root, params) => renderAuthScreen(root, helpers, params?.mode || "login", params),
  newPassword: (root, params) => renderNewPasswordView(root, params, helpers),
  home: (root, params) => renderHomeView(root, params, helpers),
  plans: (root, params) => renderPlansView(root, params, helpers),
  blocks: (root, params) => renderBlocksView(root, params, helpers),
  days: (root, params) => renderDaysView(root, params, helpers),
  exercisesEdit: (root, params) => renderExercisesEditView(root, params, helpers),
  diary: (root, params) => renderDiaryView(root, params, helpers),
  planEditor: (root, params) => renderPlanEditorView(root, params, helpers),
  trainingStart: (root, params) => renderTrainingStartView(root, params, helpers),
  log: (root, params) => renderLogView(root, params, helpers),
  exerciseHistory: (root, params) => renderExerciseHistoryView(root, params, helpers),
  planImport: (root, params) => renderImportView(root, params, helpers),
  library: (root, params) => renderLibraryView(root, params, helpers),
  nutrition: (root, params) => renderNutritionView(root, params, helpers),
  nutritionImport: (root, params) => renderNutritionImportView(root, params, helpers),
  foods: (root, params) => renderFoodsView(root, params, helpers),
  notes: (root, params) => renderNotesView(root, params, helpers),
  nutritionBuilder: (root, params) => renderNutritionBuilderView(root, params, helpers),
  consent: (root, params) => renderConsentView(root, params, helpers),
  onboarding: (root, params) => renderOnboardingView(root, params, helpers),
  settings: (root, params) => renderSettingsView(root, params, helpers),
  checkin: (root, params) => renderCheckinView(root, params, helpers),
  coachClients: (root, params) => renderCoachClientsView(root, params, helpers),
  coachClient: (root, params) => renderCoachClientView(root, params, helpers),
};

const helpers = {
  supabase,
  push(view) {
    viewStack.push(view);
    render();
  },
  // back(result): optional Werte an die vorherige View zurückgeben
  // (z. B. die in der Übungsbibliothek gewählte Übung)
  back(result) {
    if (viewStack.length > 1) {
      viewStack.pop();
      if (result && typeof result === "object" && !(result instanceof Event)) {
        const prev = viewStack[viewStack.length - 1];
        prev.params = { ...(prev.params || {}), ...result };
      }
      render();
    }
  },
  home() {
    viewStack = [{ name: "home" }];
    render();
  },
  toast(msg) {
    showToast(msg);
  },
  getUser: () => currentUser,
  onAuthSuccess: initAfterAuth,
  // nach Datenschutz-Zustimmung / Einrichtung erneut prüfen, wohin es geht
  afterGate: () => routeAfterAuth(),
};

// Erst Datenschutz bestätigen, dann Rolle/Trainingsbereich wählen, dann Startseite.
// Fehlt das Datenbank-Update 005 noch, läuft die App wie bisher weiter.
async function routeAfterAuth() {
  let profile = null;
  try {
    profile = await loadProfile(supabase, currentUser.id, { fresh: true });
  } catch (err) {
    console.error("Profil konnte nicht geladen werden:", err);
  }
  if (profile && !profile.missingSchema) {
    if (needsPrivacy(profile)) viewStack = [{ name: "consent" }];
    else if (needsOnboarding(profile)) viewStack = [{ name: "onboarding" }];
    else viewStack = [{ name: "home" }];
  } else {
    viewStack = [{ name: "home" }];
  }
  render();
}

function render() {
  const view = viewStack[viewStack.length - 1];
  const fn = registry[view.name];
  if (!fn) {
    console.error("Unbekannte View:", view.name);
    return;
  }
  closeSheet();
  closeExerciseDemo();
  // Display-Wachhalter nur im Trainings-Log (der setzt ihn selbst wieder)
  if (view.name !== "log") keepAwake(false);
  fn(appRoot, view.params || {});
  hideSplash();
  // globale Aktionen (Zurück/Abmelden) nach jedem Render neu verdrahten,
  // da innerHTML komplett ersetzt wird. Kleiner Timeout, damit die View
  // ihr eigenes innerHTML zuerst gesetzt hat (render-Funktionen sind teils async).
  setTimeout(wireGlobalActions, 0);
}

function wireGlobalActions() {
  appRoot.querySelectorAll("[data-nav-back]").forEach((el) => {
    el.onclick = () => helpers.back();
  });
  appRoot.querySelectorAll("[data-nav-settings]").forEach((el) => {
    el.onclick = () => helpers.push({ name: "settings" });
  });
  appRoot.querySelectorAll("[data-nav-logout]").forEach((el) => {
    el.onclick = async () => {
      if (confirm("Wirklich abmelden?")) {
        await signOut();
      }
    };
  });
}

// Da renderXView-Funktionen asynchron nachladen (erst Spinner, dann Daten),
// verdrahten wir globale Aktionen bei jeder DOM-Änderung neu.
const observer = new MutationObserver(() => wireGlobalActions());
observer.observe(appRoot, { childList: true, subtree: false });

async function initAfterAuth() {
  const { data } = await supabase.auth.getUser();
  currentUser = data.user;
  await routeAfterAuth();
}

// Logo-Startbildschirm kurz zeigen, dann sanft ausblenden
const splashShownAt = Date.now();
function hideSplash() {
  const el = document.getElementById("splash");
  if (!el || el.dataset.hiding) return;
  el.dataset.hiding = "1";
  const wait = Math.max(0, 900 - (Date.now() - splashShownAt));
  setTimeout(() => {
    el.classList.add("fade");
    setTimeout(() => el.remove(), 500);
  }, wait);
}

function showToast(msg) {
  let t = document.getElementById("toast");
  if (!t) {
    t = document.createElement("div");
    t.id = "toast";
    t.className = "toast";
    document.body.appendChild(t);
  }
  t.textContent = msg;
  t.classList.add("show");
  clearTimeout(showToast._timer);
  showToast._timer = setTimeout(() => t.classList.remove("show"), 2000);
}

function withTimeout(promise, ms) {
  return Promise.race([
    promise,
    new Promise((resolve) => setTimeout(() => resolve({ timedOut: true }), ms)),
  ]);
}

async function boot() {
  // Wenn Supabase noch nicht konfiguriert ist (siehe js/config.js), erst gar
  // keinen Netzwerk-Aufruf versuchen -> direkt den Hinweis-Screen zeigen.
  if (!isConfigured) {
    viewStack = [{ name: "auth", params: { mode: "login" } }];
    render();
    return;
  }

  try {
    const result = await withTimeout(supabase.auth.getSession(), 8000);
    currentUser = result?.timedOut ? null : result?.data?.session?.user || null;
  } catch (err) {
    console.error("Fehler beim Laden der Session:", err);
    currentUser = null;
  }

  // Link "Passwort zurücksetzen" aus der Mail: direkt neues Passwort festlegen
  let recoveryShown = false;
  const showRecovery = () => {
    if (recoveryShown) return;
    recoveryShown = true;
    viewStack = [{ name: "newPassword" }];
    render();
  };

  supabase.auth.onAuthStateChange((event, session) => {
    if (event === "PASSWORD_RECOVERY") {
      currentUser = session?.user || currentUser;
      if (currentUser) showRecovery();
      return;
    }
    if (event === "SIGNED_OUT") {
      currentUser = null;
      clearProfileCache();
      viewStack = [{ name: "auth", params: { mode: "login" } }];
      render();
    }
  });

  if (currentUser && authLink.type === "recovery") showRecovery();
  else if (currentUser) {
    if (authLink.type === "signup") setTimeout(() => showToast("E-Mail bestätigt – willkommen!"), 1000);
    await routeAfterAuth();
  } else {
    const notice = authLink.error
      ? "Der Link aus der Mail ist abgelaufen oder wurde schon benutzt. Melde dich an oder fordere über „Passwort vergessen?“ einen neuen Link an."
      : "";
    viewStack = [{ name: "auth", params: { mode: "login", notice } }];
    render();
  }

  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("./service-worker.js").catch(() => {});
  }
}

boot();
