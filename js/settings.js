// Profil & Datenschutz: Name, Trainingsbereich, Trainer-Verknüpfung,
// Einwilligungen, Datenexport, Konto löschen
import { topBar, loadingSpinner, escapeHtml, showErrorToast } from "./ui.js";
import { privacyHtml, CONSENT_TEXTS, PRIVACY_VERSION } from "./privacy.js";
import { loadProfile, updateProfile, recordConsent, focusLabel, formatDate, clearProfileCache } from "./profile.js";
import { signOut } from "./auth.js";
import { passwordFieldsHtml, wirePasswordFields } from "./password.js";

const EXPORT_TABLES = ["plans", "blocks", "training_days", "exercises", "logs", "nutrition_plans", "food_log", "water_log", "diary_settings", "checkins", "consents"];

export async function renderSettingsView(root, params, helpers) {
  const { supabase } = helpers;
  const user = helpers.getUser();
  root.innerHTML = topBar("Profil & Datenschutz", "", { showBack: true }) + loadingSpinner();
  const profile = await loadProfile(supabase, user.id, { fresh: true });
  if (profile.missingSchema) {
    root.innerHTML =
      topBar("Profil & Datenschutz", "", { showBack: true }) +
      `<div class="card info-card">Für diesen Bereich fehlt noch das Datenbank-Update <code>005_coach_privacy_checkins.sql</code>. Bitte im Supabase SQL Editor ausführen.</div>`;
    return;
  }
  const isCoach = profile.role === "coach";
  let coachName = null;
  let inviteCode = null;
  if (isCoach) {
    const { data } = await supabase.rpc("ensure_invite_code");
    inviteCode = data || null;
  }
  if (profile.coach_id) {
    const { data } = await supabase.from("profiles").select("display_name").eq("id", profile.coach_id).maybeSingle();
    coachName = data?.display_name || "dein Trainer";
  }

  root.innerHTML =
    topBar("Profil & Datenschutz", user.email || "", { showBack: true }) +
    `
    <div class="card">
      <div class="widget-label">Profil</div>
      <label class="ci-label" for="st-name">Name</label>
      <div class="appt-form-row">
        <input id="st-name" type="text" value="${escapeHtml(profile.display_name || "")}" />
        <button class="btn btn-secondary btn-sm" id="st-name-save">Speichern</button>
      </div>
      <div class="settings-row"><span>Rolle</span><strong>${isCoach ? "Trainer / Coach" : "Sportler / Kunde"}</strong></div>
      <div class="settings-row"><span>Trainingsbereich</span><strong>${(profile.training_focus || []).map(focusLabel).join(", ") || "–"}</strong></div>
      <button class="btn btn-secondary btn-sm" id="st-focus">Rolle und Bereich ändern</button>
    </div>

    ${
      isCoach
        ? `<div class="card">
            <div class="widget-label">Mein Trainer-Code</div>
            <div class="invite-code" id="st-invite">${escapeHtml(inviteCode || "–")}</div>
            <p class="muted" style="font-size:13px;">Gib diesen Code deinen Kunden. Sie tragen ihn in ihrer App unter ⚙ Profil &amp; Datenschutz ein und erscheinen dann unter „Meine Kunden“.</p>
            <div class="appt-form-row">
              <button class="btn btn-secondary btn-sm" id="st-share-code">Code teilen</button>
              <button class="btn btn-secondary btn-sm" id="st-clients">👥 Meine Kunden</button>
            </div>
          </div>`
        : `<div class="card">
            <div class="widget-label">Mein Trainer</div>
            ${
              profile.coach_id
                ? `<div class="settings-row"><span>Verbunden mit</span><strong>${escapeHtml(coachName)}</strong></div>
                   <button class="btn btn-ghost btn-sm" id="st-unlink">Verbindung lösen</button>`
                : `<p class="muted" style="font-size:13px;">Trage den Code deines Trainers ein, damit er Check-ins und Termine mit dir planen kann.</p>
                   <div class="appt-form-row">
                     <input id="st-code" type="text" maxlength="8" placeholder="Trainer-Code" style="text-transform:uppercase;" />
                     <button class="btn btn-secondary btn-sm" id="st-link">Verbinden</button>
                   </div>`
            }
          </div>`
    }

    <div class="card">
      <div class="widget-label">Einwilligungen</div>
      <div class="settings-row"><span>Datenschutzerklärung (${escapeHtml(profile.privacy_version || "–")})</span><strong>${formatDate(profile.privacy_accepted_at)}</strong></div>
      <div class="settings-row"><span>Gesundheitsdaten (Check-ins)</span><strong>${formatDate(profile.health_consent_at)}</strong></div>
      ${
        isCoach
          ? ""
          : `<label class="consent-row"><input type="checkbox" id="st-share" ${profile.coach_share_consent ? "checked" : ""} /> <span>${escapeHtml(CONSENT_TEXTS.coach_share)}</span></label>`
      }
      <details class="privacy-details"><summary>Datenschutzerklärung lesen</summary>${privacyHtml()}</details>
      <button class="btn btn-ghost btn-sm" id="st-withdraw">Einwilligung widerrufen</button>
    </div>

    <div class="card">
      <div class="widget-label">Passwort ändern</div>
      <form id="st-pw-form">
        ${passwordFieldsHtml("st")}
        <button type="submit" class="btn btn-secondary btn-sm" id="st-pw-save">Passwort speichern</button>
      </form>
    </div>

    <div class="card">
      <div class="widget-label">Meine Daten</div>
      <p class="muted" style="font-size:13px;">Lade alle deine gespeicherten Daten als Datei herunter (Recht auf Auskunft und Datenübertragbarkeit).</p>
      <button class="btn btn-secondary btn-sm" id="st-export">⬇ Daten herunterladen</button>
      <div class="danger-zone">
        <div class="widget-label">Konto löschen</div>
        <p class="muted" style="font-size:13px;">Löscht dein Konto und alle Trainingspläne, Trainingswerte, Ernährungspläne, Check-ins und Termine endgültig.</p>
        <button class="btn btn-danger btn-sm" id="st-delete">Konto endgültig löschen</button>
      </div>
    </div>

    <button class="btn btn-secondary" id="st-logout">Abmelden</button>
  `;

  const reload = () => renderSettingsView(root, params, helpers);

  const pwFields = wirePasswordFields(root, "st");
  root.querySelector("#st-pw-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const pw = pwFields.read();
    if (!pw) return;
    const btn = root.querySelector("#st-pw-save");
    btn.disabled = true;
    const { error } = await supabase.auth.updateUser({ password: pw });
    btn.disabled = false;
    if (error) return pwFields.showError(error);
    pwFields.clear();
    helpers.toast("Passwort geändert");
  });

  root.querySelector("#st-name-save").addEventListener("click", async () => {
    try {
      await updateProfile(supabase, user.id, { display_name: root.querySelector("#st-name").value.trim() || null });
      helpers.toast("Name gespeichert");
    } catch (err) {
      showErrorToast(helpers, err);
    }
  });
  root.querySelector("#st-focus").addEventListener("click", () => helpers.push({ name: "onboarding", params: { fromSettings: true } }));
  root.querySelector("#st-clients")?.addEventListener("click", () => helpers.push({ name: "coachClients" }));
  root.querySelector("#st-share-code")?.addEventListener("click", async () => {
    const text = `Mein Trainer-Code für den Ares TrainingsTracker: ${inviteCode}\n${location.origin}${location.pathname}`;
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

  root.querySelector("#st-link")?.addEventListener("click", async () => {
    const code = root.querySelector("#st-code").value.trim();
    if (!code) return;
    const { data, error } = await supabase.rpc("link_coach", { code });
    if (error) return helpers.toast(/eigener/.test(error.message || "") ? "Das ist dein eigener Code" : "Code nicht gefunden");
    clearProfileCache();
    helpers.toast(`Mit ${data} verbunden`);
    if (!profile.coach_share_consent && confirm(`Darf ${data} deine Check-ins und Trainingstage sehen?\n\n${CONSENT_TEXTS.coach_share}`)) {
      await recordConsent(supabase, user.id, "coach_share", true);
      await updateProfile(supabase, user.id, { coach_share_consent: true });
    }
    reload();
  });

  root.querySelector("#st-unlink")?.addEventListener("click", async () => {
    if (!confirm("Verbindung zu deinem Trainer lösen? Er sieht danach nichts mehr von dir.")) return;
    try {
      await updateProfile(supabase, user.id, { coach_id: null });
      reload();
    } catch (err) {
      showErrorToast(helpers, err);
    }
  });

  root.querySelector("#st-share")?.addEventListener("change", async (e) => {
    const granted = e.target.checked;
    try {
      await recordConsent(supabase, user.id, "coach_share", granted);
      await updateProfile(supabase, user.id, { coach_share_consent: granted });
      helpers.toast(granted ? "Freigabe erteilt" : "Freigabe widerrufen");
    } catch (err) {
      e.target.checked = !granted;
      showErrorToast(helpers, err);
    }
  });

  root.querySelector("#st-withdraw").addEventListener("click", async () => {
    if (!confirm("Einwilligung widerrufen? Die App kann dann erst wieder genutzt werden, wenn du erneut zustimmst. Deine Daten bleiben gespeichert, bis du das Konto löschst.")) return;
    try {
      await recordConsent(supabase, user.id, "privacy", false);
      await recordConsent(supabase, user.id, "health", false);
      await updateProfile(supabase, user.id, { privacy_accepted_at: null, health_consent_at: null, coach_share_consent: false });
      helpers.afterGate();
    } catch (err) {
      showErrorToast(helpers, err);
    }
  });

  root.querySelector("#st-export").addEventListener("click", async (e) => {
    const btn = e.currentTarget;
    btn.disabled = true;
    btn.textContent = "Wird zusammengestellt …";
    try {
      const out = { exportiert_am: new Date().toISOString(), datenschutz_fassung: PRIVACY_VERSION, konto: { email: user.email }, profil: profile };
      for (const t of EXPORT_TABLES) {
        const { data, error } = await supabase.from(t).select("*").eq("user_id", user.id);
        out[t] = error ? { fehler: error.message } : data;
      }
      const { data: appts } = await supabase.from("appointments").select("*").eq("client_id", user.id);
      out.termine = appts || [];
      const blob = new Blob([JSON.stringify(out, null, 2)], { type: "application/json" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = `meine-daten-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
    } catch (err) {
      showErrorToast(helpers, err);
    }
    btn.disabled = false;
    btn.textContent = "⬇ Daten herunterladen";
  });

  root.querySelector("#st-delete").addEventListener("click", async () => {
    const answer = prompt('Zum endgültigen Löschen bitte "LÖSCHEN" eingeben:');
    if ((answer || "").trim().toUpperCase() !== "LÖSCHEN") return;
    const { error } = await supabase.rpc("delete_my_account");
    if (error) return showErrorToast(helpers, error);
    clearProfileCache();
    alert("Dein Konto und alle Daten wurden gelöscht.");
    await signOut();
  });

  root.querySelector("#st-logout").addEventListener("click", async () => {
    if (confirm("Wirklich abmelden?")) await signOut();
  });
}
