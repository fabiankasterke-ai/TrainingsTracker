// Check-in für Sportler/Kunden: 1–4 mal im Monat ausfüllen, Trainer antwortet.
import { topBar, loadingSpinner, escapeHtml, showErrorToast } from "./ui.js";
import { loadProfile, checkinDue, intervalDays, downloadIcs, formatDateTime, formatDate } from "./profile.js";

export const SCALES = [
  { key: "mood", label: "Gesamtgefühl", low: "schlecht", high: "super" },
  { key: "energy", label: "Energie", low: "leer", high: "voll da" },
  { key: "sleep", label: "Schlaf", low: "schlecht", high: "erholsam" },
  { key: "stress", label: "Stress", low: "entspannt", high: "sehr hoch" },
  { key: "nutrition", label: "Ernährung eingehalten", low: "gar nicht", high: "komplett" },
];

const dots = (v) => (v ? "●".repeat(v) + "○".repeat(5 - v) : "–");

export function checkinSummaryHtml(c) {
  return `
    <div class="ci-scores">
      ${SCALES.map((s) => `<div class="ci-score"><span>${s.label}</span><span class="ci-dots" title="${c[s.key] ?? "-"} von 5">${dots(c[s.key])}</span></div>`).join("")}
      <div class="ci-score"><span>Trainingseinheiten</span><span>${c.sessions_done ?? "–"}</span></div>
    </div>
    ${c.went_well ? `<div class="ci-text"><strong>Lief gut:</strong> ${escapeHtml(c.went_well)}</div>` : ""}
    ${c.difficult ? `<div class="ci-text"><strong>Schwierig:</strong> ${escapeHtml(c.difficult)}</div>` : ""}
    ${c.questions ? `<div class="ci-text"><strong>Fragen:</strong> ${escapeHtml(c.questions)}</div>` : ""}`;
}

// ---------------------------------------------------------------------------
// Startseiten-Karte (nur für Sportler mit Trainer)
// ---------------------------------------------------------------------------
export async function renderCheckinWidget(el, helpers) {
  if (!el) return;
  const { supabase } = helpers;
  const user = helpers.getUser();
  let profile;
  try {
    profile = await loadProfile(supabase, user.id);
  } catch {
    return;
  }
  if (!profile || profile.missingSchema || profile.role === "coach" || !profile.coach_id) return;

  const [{ data: last }, { data: appts }] = await Promise.all([
    supabase.from("checkins").select("*").eq("user_id", user.id).order("created_at", { ascending: false }).limit(1),
    supabase.from("appointments").select("*").eq("client_id", user.id).gte("starts_at", new Date(Date.now() - 2 * 3600e3).toISOString()).order("starts_at", { ascending: true }).limit(1),
  ]);
  const lastCi = (last || [])[0];
  const next = (appts || [])[0];
  const due = checkinDue(profile.checkins_per_month, lastCi?.created_at);
  const unreadReply = lastCi?.coach_reply;

  el.innerHTML = `
    <div class="widget checkin-widget ${due ? "due" : ""}" id="ci-widget">
      <div class="widget-label">Check-in · ${profile.checkins_per_month}× im Monat</div>
      ${
        next
          ? `<div class="ci-next">📅 Nächster Termin: <strong>${formatDateTime(next.starts_at)}</strong>${next.note ? `<div class="muted" style="font-size:12.5px;">${escapeHtml(next.note)}</div>` : ""}</div>`
          : `<div class="muted" style="font-size:13px;">Noch kein Termin von deinem Trainer.</div>`
      }
      <div class="ci-status">${due ? "🔔 Check-in ist fällig" : `✓ Letzter Check-in am ${formatDate(lastCi.created_at)}`}</div>
      ${unreadReply ? `<div class="ci-reply-preview">💬 ${escapeHtml(lastCi.coach_reply).slice(0, 140)}</div>` : ""}
      <div class="widget-link-row" style="margin-top:10px;">
        <button class="btn ${due ? "btn-primary" : "btn-secondary"} btn-sm" id="ci-open">${due ? "Check-in ausfüllen" : "Check-ins ansehen"}</button>
        ${next ? `<button class="btn btn-secondary btn-sm" id="ci-ics">📆 In Kalender</button>` : ""}
      </div>
    </div>`;
  el.querySelector("#ci-open").addEventListener("click", () => helpers.push({ name: "checkin" }));
  el.querySelector("#ci-ics")?.addEventListener("click", () =>
    downloadIcs({ id: next.id, startsAt: next.starts_at, durationMin: next.duration_min, title: "Check-in mit deinem Trainer", description: next.note || "Check-in im TrainingsTracker" })
  );
}

// ---------------------------------------------------------------------------
// Check-in-Seite: Formular + Verlauf
// ---------------------------------------------------------------------------
export async function renderCheckinView(root, params, helpers) {
  const { supabase } = helpers;
  const user = helpers.getUser();
  root.innerHTML = topBar("Check-in", "", { showBack: true }) + loadingSpinner();
  const profile = await loadProfile(supabase, user.id);
  const { data: list, error } = await supabase.from("checkins").select("*").eq("user_id", user.id).order("created_at", { ascending: false }).limit(30);
  if (error) return showErrorToast(helpers, error);
  const history = list || [];
  const due = checkinDue(profile.checkins_per_month, history[0]?.created_at);
  const vals = {};

  // Trainingstage seit dem letzten Check-in als Vorschlag
  const since = history[0]?.created_at?.slice(0, 10) || new Date(Date.now() - intervalDays(profile.checkins_per_month) * 864e5).toISOString().slice(0, 10);
  const { data: logs } = await supabase.from("logs").select("workout_date").gte("workout_date", since);
  const sessions = new Set((logs || []).map((l) => l.workout_date)).size;

  root.innerHTML =
    topBar("Check-in", `${profile.checkins_per_month}× im Monat`, { showBack: true }) +
    `
    ${!profile.coach_share_consent && profile.coach_id ? `<div class="card info-card">Dein Trainer sieht deine Check-ins erst, wenn du es im Bereich <strong>Profil &amp; Datenschutz</strong> erlaubst.</div>` : ""}
    <div class="card">
      <div class="widget-label">${due ? "Wie lief es seit dem letzten Mal?" : "Neuer Check-in (der nächste wäre noch nicht fällig)"}</div>
      ${SCALES.map(
        (s) => `
        <div class="ci-field">
          <div class="ci-label">${s.label}</div>
          <div class="ci-scale" data-key="${s.key}">
            ${[1, 2, 3, 4, 5].map((n) => `<button type="button" class="ci-pt" data-v="${n}">${n}</button>`).join("")}
          </div>
          <div class="ci-ends"><span>${s.low}</span><span>${s.high}</span></div>
        </div>`
      ).join("")}
      <div class="ci-field">
        <label class="ci-label" for="ci-sessions">Trainingseinheiten seit dem letzten Check-in</label>
        <input id="ci-sessions" type="number" min="0" max="40" inputmode="numeric" value="${sessions}" />
      </div>
      <div class="ci-field"><label class="ci-label" for="ci-good">Was lief gut?</label><textarea id="ci-good" rows="2"></textarea></div>
      <div class="ci-field"><label class="ci-label" for="ci-hard">Was war schwierig?</label><textarea id="ci-hard" rows="2"></textarea></div>
      <div class="ci-field"><label class="ci-label" for="ci-q">Fragen an deinen Trainer</label><textarea id="ci-q" rows="2"></textarea></div>
      <button class="btn btn-primary" id="ci-send" disabled>Check-in senden</button>
      <div class="muted" style="font-size:12px;margin-top:6px;">Bitte alle fünf Punkte bewerten.</div>
    </div>

    <div class="section-title">Bisherige Check-ins</div>
    ${
      history.length
        ? history
            .map(
              (c) => `
        <div class="card ci-card">
          <div class="ci-head">${formatDate(c.created_at)}</div>
          ${checkinSummaryHtml(c)}
          ${c.coach_reply ? `<div class="ci-coach"><strong>💬 Antwort vom Trainer</strong> <span class="muted">${formatDate(c.coach_reply_at)}</span><div>${escapeHtml(c.coach_reply)}</div></div>` : ""}
        </div>`
            )
            .join("")
        : `<p class="muted" style="padding:0 4px;">Noch keine Check-ins.</p>`
    }
  `;

  const send = root.querySelector("#ci-send");
  root.querySelectorAll(".ci-scale").forEach((sc) =>
    sc.querySelectorAll(".ci-pt").forEach((b) =>
      b.addEventListener("click", () => {
        vals[sc.dataset.key] = Number(b.dataset.v);
        sc.querySelectorAll(".ci-pt").forEach((x) => x.classList.toggle("active", x === b));
        send.disabled = SCALES.some((s) => !vals[s.key]);
      })
    )
  );

  send.addEventListener("click", async () => {
    send.disabled = true;
    const row = {
      user_id: user.id,
      ...vals,
      sessions_done: Number(root.querySelector("#ci-sessions").value) || 0,
      went_well: root.querySelector("#ci-good").value.trim() || null,
      difficult: root.querySelector("#ci-hard").value.trim() || null,
      questions: root.querySelector("#ci-q").value.trim() || null,
    };
    const { error: e } = await supabase.from("checkins").insert(row);
    if (e) {
      send.disabled = false;
      return showErrorToast(helpers, e);
    }
    helpers.toast("Check-in gesendet");
    renderCheckinView(root, params, helpers);
  });
}
