// Trainer-Bereich: Kunden, Einladungscode, Check-in-Rhythmus, Antworten, Termine
import { topBar, loadingSpinner, escapeHtml, showErrorToast } from "./ui.js";
import { loadProfile, focusLabel, checkinDue, intervalDays, downloadIcs, formatDateTime, formatDate } from "./profile.js";
import { checkinSummaryHtml } from "./checkin.js";

async function inviteCode(supabase) {
  const { data, error } = await supabase.rpc("ensure_invite_code");
  if (error) throw error;
  return data;
}

function inviteBoxHtml(code) {
  return `
    <div class="card invite-card">
      <div class="widget-label">Dein Trainer-Code</div>
      <div class="invite-code" id="inv-code">${escapeHtml(code || "–")}</div>
      <p class="muted" style="font-size:12.5px;margin:4px 0 10px;">Kunden registrieren sich in der App und tragen diesen Code unter <em>Profil &amp; Datenschutz</em> ein. Danach erscheinen sie hier.</p>
      <button class="btn btn-secondary btn-sm" id="inv-share">Code teilen</button>
    </div>`;
}

function wireInvite(root, code, helpers) {
  root.querySelector("#inv-share")?.addEventListener("click", async () => {
    const text = `Mein Trainer-Code für den Ares TrainingsTracker: ${code}\n${location.origin}${location.pathname}`;
    try {
      if (navigator.share) await navigator.share({ title: "Trainer-Code", text });
      else {
        await navigator.clipboard.writeText(text);
        helpers.toast("Code kopiert");
      }
    } catch {
      /* abgebrochen */
    }
  });
}

const statusOf = (c) => {
  if (!c.coach_share_consent) return { cls: "muted", text: "Einsicht nicht freigegeben" };
  if (checkinDue(c.checkins_per_month, c.last_checkin)) return { cls: "warn", text: "Check-in fällig" };
  return { cls: "ok", text: `Check-in ${formatDate(c.last_checkin)}` };
};

// ---------------------------------------------------------------------------
// Startseiten-Karte für Trainer
// ---------------------------------------------------------------------------
export async function renderCoachWidget(el, helpers) {
  if (!el) return;
  const { supabase } = helpers;
  let profile;
  try {
    profile = await loadProfile(supabase, helpers.getUser().id);
  } catch {
    return;
  }
  if (!profile || profile.missingSchema || profile.role !== "coach") return;
  const { data, error } = await supabase.rpc("coach_clients");
  if (error) return;
  const clients = data || [];
  const due = clients.filter((c) => c.coach_share_consent && checkinDue(c.checkins_per_month, c.last_checkin)).length;
  const today = new Date().toDateString();
  const todays = clients.filter((c) => c.next_appointment && new Date(c.next_appointment).toDateString() === today).length;
  el.innerHTML = `
    <div class="widget coach-widget" id="coach-cta">
      <div class="widget-label">Trainer-Bereich</div>
      <div class="nt-day">👥 ${clients.length} ${clients.length === 1 ? "Kunde" : "Kunden"}</div>
      <div class="nt-meta">${due ? `${due} Check-in${due === 1 ? "" : "s"} fällig` : "Keine Check-ins fällig"}${todays ? ` · ${todays} Termin${todays === 1 ? "" : "e"} heute` : ""}</div>
      <div class="nt-cta">Kunden öffnen ›</div>
    </div>`;
  el.querySelector("#coach-cta").addEventListener("click", () => helpers.push({ name: "coachClients" }));
}

// ---------------------------------------------------------------------------
// Kundenliste
// ---------------------------------------------------------------------------
export async function renderCoachClientsView(root, params, helpers) {
  const { supabase } = helpers;
  root.innerHTML = topBar("Meine Kunden", "", { showBack: true }) + loadingSpinner();
  let code;
  try {
    code = await inviteCode(supabase);
  } catch (err) {
    return showErrorToast(helpers, err);
  }
  const { data, error } = await supabase.rpc("coach_clients");
  if (error) return showErrorToast(helpers, error);
  const clients = data || [];

  root.innerHTML =
    topBar("Meine Kunden", `${clients.length} verknüpft`, { showBack: true }) +
    inviteBoxHtml(code) +
    (clients.length
      ? clients
          .map((c) => {
            const st = statusOf(c);
            return `
        <div class="card client-card" data-client="${c.id}">
          <div class="client-head">
            <div class="client-name">${escapeHtml(c.display_name || "Ohne Namen")}</div>
            <span class="pill ${st.cls}">${st.text}</span>
          </div>
          <div class="client-meta">
            ${(c.training_focus || []).map((f) => `<span class="tag">${escapeHtml(focusLabel(f))}</span>`).join("")}
            <span>${c.checkins_per_month}× Check-in/Monat</span>
          </div>
          <div class="client-meta muted">
            ${c.coach_share_consent ? `Letztes Training: ${formatDate(c.last_workout)} · ${c.workouts_30d ?? 0}× in 30 Tagen` : "Trainingsdaten nicht freigegeben"}
          </div>
          ${c.next_appointment ? `<div class="client-meta">📅 ${formatDateTime(c.next_appointment)}</div>` : ""}
        </div>`;
          })
          .join("")
      : `<p class="muted" style="padding:0 4px;">Noch keine Kunden verknüpft. Teile deinen Code.</p>`);

  wireInvite(root, code, helpers);
  root.querySelectorAll("[data-client]").forEach((el) =>
    el.addEventListener("click", () => {
      const c = clients.find((x) => x.id === el.dataset.client);
      helpers.push({ name: "coachClient", params: { clientId: c.id, name: c.display_name } });
    })
  );
}

// datetime-local Wert in Ortszeit
const localInput = (d) => {
  const off = d.getTimezoneOffset() * 60000;
  return new Date(d - off).toISOString().slice(0, 16);
};

function suggestNext(appts, perMonth) {
  const last = appts.map((a) => new Date(a.starts_at)).sort((a, b) => b - a)[0];
  const base = last && last > new Date(Date.now() - 30 * 864e5) ? new Date(last) : new Date();
  const d = new Date(base.getTime() + intervalDays(perMonth) * 864e5);
  if (!last) d.setHours(18, 0, 0, 0);
  return d;
}

// ---------------------------------------------------------------------------
// Ein Kunde: Rhythmus, Termine, Check-ins
// ---------------------------------------------------------------------------
export async function renderCoachClientView(root, params, helpers) {
  const { supabase } = helpers;
  const me = await loadProfile(supabase, helpers.getUser().id);
  root.innerHTML = topBar(params.name || "Kunde", "", { showBack: true }) + loadingSpinner();

  const [{ data: list, error: e1 }, { data: appts, error: e2 }, { data: cis, error: e3 }] = await Promise.all([
    supabase.rpc("coach_clients"),
    supabase.from("appointments").select("*").eq("client_id", params.clientId).order("starts_at", { ascending: true }),
    supabase.from("checkins").select("*").eq("user_id", params.clientId).order("created_at", { ascending: false }).limit(20),
  ]);
  const err = e1 || e2 || e3;
  if (err) return showErrorToast(helpers, err);
  const c = (list || []).find((x) => x.id === params.clientId);
  if (!c) return showErrorToast(helpers, new Error("Kunde nicht gefunden"));
  const allAppts = appts || [];
  const upcoming = allAppts.filter((a) => new Date(a.starts_at) > new Date(Date.now() - 2 * 3600e3));
  const suggestion = suggestNext(allAppts, c.checkins_per_month);

  root.innerHTML =
    topBar(c.display_name || "Kunde", (c.training_focus || []).map(focusLabel).join(", "), { showBack: true }) +
    `
    <div class="card">
      <div class="widget-label">Check-ins pro Monat</div>
      <div class="seg">
        ${[1, 2, 3, 4].map((n) => `<button type="button" class="seg-btn ${c.checkins_per_month === n ? "active" : ""}" data-freq="${n}">${n}×</button>`).join("")}
      </div>
      <p class="muted" style="font-size:12.5px;margin-top:6px;">Entspricht etwa alle ${intervalDays(c.checkins_per_month)} Tage. Der Kunde sieht, wann der nächste Check-in fällig ist.</p>
    </div>

    <div class="card">
      <div class="widget-label">Termine</div>
      ${
        upcoming.length
          ? upcoming
              .map(
                (a) => `
          <div class="appt-row">
            <div><strong>${formatDateTime(a.starts_at)}</strong> · ${a.duration_min} min${a.note ? `<div class="muted" style="font-size:12.5px;">${escapeHtml(a.note)}</div>` : ""}</div>
            <div class="appt-actions">
              <button class="icon-btn" data-ics="${a.id}" aria-label="In Kalender">📆</button>
              <button class="icon-btn" data-del="${a.id}" aria-label="Termin löschen">🗑</button>
            </div>
          </div>`
              )
              .join("")
          : `<p class="muted" style="font-size:13px;">Kein Termin geplant.</p>`
      }
      <div class="appt-form">
        <label class="ci-label" for="ap-when">Neuer Termin</label>
        <input id="ap-when" type="datetime-local" value="${localInput(suggestion)}" />
        <div class="appt-form-row">
          <select id="ap-dur">${[15, 30, 45, 60].map((m) => `<option value="${m}" ${m === 30 ? "selected" : ""}>${m} min</option>`).join("")}</select>
          <input id="ap-note" type="text" placeholder="Notiz, z. B. Videocall oder Studio" />
        </div>
        <button class="btn btn-primary btn-sm" id="ap-add">Termin festlegen</button>
        <p class="muted" style="font-size:12px;margin-top:6px;">Vorschlag nach Rhythmus. Nach dem Speichern kannst du den Termin mit 📆 in deinen Kalender übernehmen; der Kunde sieht ihn auf seiner Startseite.</p>
      </div>
    </div>

    <div class="section-title">Check-ins</div>
    ${
      !c.coach_share_consent
        ? `<div class="card info-card">Dieser Kunde hat die Einsicht in Check-ins und Trainingsdaten (noch) nicht freigegeben.</div>`
        : (cis || []).length
          ? (cis || [])
              .map(
                (ci) => `
        <div class="card ci-card">
          <div class="ci-head">${formatDate(ci.created_at)}</div>
          ${checkinSummaryHtml(ci)}
          <div class="ci-reply-box">
            <label class="ci-label" for="r-${ci.id}">Deine Antwort${ci.coach_reply_at ? ` <span class="muted">(${formatDate(ci.coach_reply_at)})</span>` : ""}</label>
            <textarea id="r-${ci.id}" rows="2">${escapeHtml(ci.coach_reply || "")}</textarea>
            <button class="btn btn-secondary btn-sm" data-reply="${ci.id}">${ci.coach_reply ? "Antwort ändern" : "Antworten"}</button>
          </div>
        </div>`
              )
              .join("")
          : `<p class="muted" style="padding:0 4px;">Noch keine Check-ins.</p>`
    }
  `;

  const reload = () => renderCoachClientView(root, params, helpers);

  root.querySelectorAll("[data-freq]").forEach((b) =>
    b.addEventListener("click", async () => {
      const { error } = await supabase.rpc("set_client_checkins", { client: c.id, per_month: Number(b.dataset.freq) });
      if (error) return showErrorToast(helpers, error);
      helpers.toast("Rhythmus gespeichert");
      reload();
    })
  );

  root.querySelector("#ap-add").addEventListener("click", async () => {
    const v = root.querySelector("#ap-when").value;
    if (!v) return helpers.toast("Bitte Datum und Uhrzeit wählen");
    const row = {
      coach_id: me.id,
      client_id: c.id,
      starts_at: new Date(v).toISOString(),
      duration_min: Number(root.querySelector("#ap-dur").value),
      note: root.querySelector("#ap-note").value.trim() || null,
    };
    const { error } = await supabase.from("appointments").insert(row);
    if (error) return showErrorToast(helpers, error);
    helpers.toast("Termin festgelegt");
    reload();
  });

  root.querySelectorAll("[data-ics]").forEach((b) =>
    b.addEventListener("click", () => {
      const a = upcoming.find((x) => x.id === b.dataset.ics);
      downloadIcs({ id: a.id, startsAt: a.starts_at, durationMin: a.duration_min, title: `Check-in mit ${c.display_name || "Kunde"}`, description: a.note || "Check-in im TrainingsTracker" });
    })
  );
  root.querySelectorAll("[data-del]").forEach((b) =>
    b.addEventListener("click", async () => {
      if (!confirm("Termin löschen?")) return;
      const { error } = await supabase.from("appointments").delete().eq("id", b.dataset.del);
      if (error) return showErrorToast(helpers, error);
      reload();
    })
  );
  root.querySelectorAll("[data-reply]").forEach((b) =>
    b.addEventListener("click", async () => {
      const reply = root.querySelector(`#r-${b.dataset.reply}`).value;
      const { error } = await supabase.rpc("reply_checkin", { checkin: b.dataset.reply, reply });
      if (error) return showErrorToast(helpers, error);
      helpers.toast("Antwort gespeichert");
      reload();
    })
  );
}
