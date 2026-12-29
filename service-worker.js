// Einfacher Service Worker: cached nur die statische App-Hülle (HTML/CSS/JS/Icons),
// damit die App installierbar ist und schnell startet. Supabase-Anfragen (Login,
// Datenbank) laufen immer live über das Netzwerk.

// WICHTIG: CACHE_NAME bei jeder inhaltlichen Änderung an einer der unten
// gelisteten Dateien erhöhen (z. B. v3 -> v4). Sonst bekommen Nutzer:innen
// mit bereits installierter App weiter die alte, zwischengespeicherte Version
// ausgeliefert, auch wenn im Deployment längst neuer Code liegt.
const CACHE_NAME = "trainingstracker-shell-v27";
const APP_SHELL = [
  "./",
  "./index.html",
  "./css/style.css",
  "./js/config.js",
  "./js/supabaseClient.js",
  "./js/auth.js",
  "./js/plan.js",
  "./js/workout.js",
  "./js/timer.js",
  "./js/wakelock.js",
  "./js/import.js",
  "./js/dashboard.js",
  "./js/data.js",
  "./js/history.js",
  "./js/library.js",
  "./js/nutrition.js",
  "./js/nutrition-builder.js",
  "./js/meal-builder.js",
  "./js/nutrition-info.js",
  "./js/notes.js",
  "./js/food-library.js",
  "./js/exercise-library.js",
  "./js/exercise-viewer-ui.js",
  "./js/exercise-swap.js",
  "./js/profile.js",
  "./js/privacy.js",
  "./js/onboarding.js",
  "./js/settings.js",
  "./js/password.js",
  "./js/training-start.js",
  "./js/plan-editor.js",
  "./js/diary.js",
  "./js/checkin.js",
  "./js/coach.js",
  "./js/mannequin.js",
  "./vendor/three.min.js",
  "./models/human.json",
  "./models/human.bin",
  "./models/fibers.jpg",
  "./js/ui.js",
  "./js/app.js",
  "./manifest.json",
  "./icons/icon-192.png?v=2",
  "./icons/icon-512.png?v=2",
  "./icons/apple-touch-icon.png?v=2",
  "./img/ares-logo.png",
  "./img/ares-mark.png"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_SHELL)).catch(() => {})
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  const url = new URL(event.request.url);

  // Niemals API-/Supabase-Aufrufe cachen – die müssen immer live sein.
  if (url.origin !== self.location.origin) {
    return;
  }

  event.respondWith(
    caches.match(event.request).then((cached) => {
      if (cached) return cached;
      return fetch(event.request).catch(() => caches.match("./index.html"));
    })
  );
});
