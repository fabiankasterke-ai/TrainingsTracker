// Profil des angemeldeten Nutzers: Rolle (Sportler/Trainer), Trainingsbereich,
// Trainer-Verknüpfung und Datenschutz-Einwilligungen.
import { PRIVACY_VERSION } from "./privacy.js";

export const FOCUS_OPTIONS = [
  { id: "kraft", label: "Kraft", icon: "🏋️", hint: "Stärker werden: Grundübungen, wenig Wiederholungen" },
  { id: "bodybuilding", label: "Bodybuilding", icon: "💪", hint: "Muskelaufbau und Form, mittlere Wiederholungen" },
  { id: "ausdauer", label: "Ausdauer", icon: "🏃", hint: "Laufen, Rad, Rudern: Zeit, Distanz, Tempo" },
  { id: "hybrid", label: "Hyrox / Hybrid", icon: "⚡", hint: "Kraft und Ausdauer kombiniert, Fitness-Racing" },
];

export const focusLabel = (id) => FOCUS_OPTIONS.find((f) => f.id === id)?.label || id;

let cache = null;

export function cachedProfile() {
  return cache;
}

export function clearProfileCache() {
  cache = null;
}

// Lädt das Profil. Fehlen die neuen Spalten (SQL-Schritt 005 noch nicht
// ausgeführt), wird { missingSchema: true } zurückgegeben.
export async function loadProfile(supabase, userId, { fresh = false } = {}) {
  if (cache && !fresh && cache.id === userId) return cache;
  const { data, error } = await supabase.from("profiles").select("*").eq("id", userId).maybeSingle();
  if (error) {
    if (error.code === "42703" || /column .* does not exist|schema cache/i.test(error.message || "")) {
      return { missingSchema: true };
    }
    throw error;
  }
  // Profil ohne die neuen Spalten -> Update 005 fehlt noch: App läuft wie bisher
  if (data && !("privacy_version" in data)) return { missingSchema: true };
  cache = data || { id: userId, role: "athlete", training_focus: [] };
  return cache;
}

export async function updateProfile(supabase, userId, patch) {
  const { error } = await supabase.from("profiles").update(patch).eq("id", userId);
  if (error) throw error;
  cache = { ...(cache || { id: userId }), ...patch };
  return cache;
}

// Einwilligung protokollieren (Nachweis nach DSGVO) und im Profil vermerken
export async function recordConsent(supabase, userId, kind, granted) {
  const { error } = await supabase.from("consents").insert({ user_id: userId, kind, version: PRIVACY_VERSION, granted });
  if (error) throw error;
}

export function needsPrivacy(profile) {
  return !profile?.privacy_accepted_at || profile.privacy_version !== PRIVACY_VERSION;
}

export function needsOnboarding(profile) {
  return !profile?.onboarded_at;
}

// ---------------------------------------------------------------------------
// Check-in-Rhythmus: 1–4 pro Monat -> Abstand in Tagen
// ---------------------------------------------------------------------------
export const intervalDays = (perMonth) => ({ 1: 30, 2: 14, 3: 10, 4: 7 })[perMonth] || 14;

export function checkinDue(perMonth, lastCheckinIso, now = new Date()) {
  if (!lastCheckinIso) return true;
  const days = (now - new Date(lastCheckinIso)) / 864e5;
  return days >= intervalDays(perMonth) - 1;
}

// ---------------------------------------------------------------------------
// Kalender: Termin als .ics-Datei (iPhone/Android: "Zum Kalender hinzufügen")
// ---------------------------------------------------------------------------
const icsDate = (d) => new Date(d).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
const icsText = (s) => String(s || "").replace(/\\/g, "\\\\").replace(/[,;]/g, (m) => "\\" + m).replace(/\n/g, "\\n");

export function buildIcs({ id, startsAt, durationMin = 30, title, description }) {
  const start = new Date(startsAt);
  const end = new Date(start.getTime() + durationMin * 60000);
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Ares Strategy//TrainingsTracker//DE",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:${id || Date.now()}@ares-trainingstracker`,
    `DTSTAMP:${icsDate(new Date())}`,
    `DTSTART:${icsDate(start)}`,
    `DTEND:${icsDate(end)}`,
    `SUMMARY:${icsText(title)}`,
    `DESCRIPTION:${icsText(description)}`,
    "BEGIN:VALARM",
    "TRIGGER:-PT1H",
    "ACTION:DISPLAY",
    `DESCRIPTION:${icsText(title)}`,
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");
}

export function downloadIcs(appt) {
  const blob = new Blob([buildIcs(appt)], { type: "text/calendar;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "check-in-termin.ics";
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

export function formatDateTime(iso) {
  const d = new Date(iso);
  return d.toLocaleString("de-DE", { weekday: "short", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }) + " Uhr";
}

export function formatDate(iso) {
  if (!iso) return "–";
  return new Date(iso).toLocaleDateString("de-DE", { day: "2-digit", month: "2-digit", year: "numeric" });
}
