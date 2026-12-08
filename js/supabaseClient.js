import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";
import { SUPABASE_URL, SUPABASE_ANON_KEY } from "./config.js";

export const isConfigured =
  SUPABASE_URL && !SUPABASE_URL.includes("DEIN-PROJEKT") &&
  SUPABASE_ANON_KEY && !SUPABASE_ANON_KEY.includes("DEIN-ANON-KEY");

// Kommt man über einen Link aus einer Supabase-Mail in die App (Passwort
// zurücksetzen, E-Mail bestätigen), stehen Typ bzw. Fehler in der Adresse.
// Vor createClient auslesen, weil Supabase die Adresse danach bereinigt.
function readAuthLink() {
  const raw = (location.hash || "").replace(/^#/, "") + "&" + (location.search || "").replace(/^\?/, "");
  const p = new URLSearchParams(raw);
  return {
    type: p.get("type") || "", // "recovery", "signup", "email_change", "invite"
    error: p.get("error_code") || p.get("error") || "",
    errorDescription: p.get("error_description") || "",
  };
}
export const authLink = readAuthLink();
if (authLink.error) {
  // Fehler-Parameter entfernen, damit sie beim Neuladen nicht erneut erscheinen
  history.replaceState(null, "", location.pathname);
}

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
  },
});
