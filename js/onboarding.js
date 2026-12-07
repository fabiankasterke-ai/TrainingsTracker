// Erster Start: Datenschutz-Zustimmung, dann Trainingsbereich (und Trainer-Code)
import { topBar, escapeHtml, showErrorToast } from "./ui.js";
import { privacyHtml, CONSENT_TEXTS, PRIVACY_VERSION } from "./privacy.js";
import { FOCUS_OPTIONS, loadProfile, updateProfile, recordConsent, needsOnboarding } from "./profile.js";
import { signOut } from "./auth.js";

// ---------------------------------------------------------------------------
// Datenschutz-Zustimmung (vor der ersten Nutzung und bei neuer Fassung)
// ---------------------------------------------------------------------------
export async function renderConsentView(root, params, helpers) {
  const { supabase } = helpers;
  const user = helpers.getUser();
  const profile = await loadProfile(supabase, user.id);
  const isCoach = profile.role === "coach";
  const isUpdate = !!profile.privacy_accepted_at;

  root.innerHTML =
    topBar("Datenschutz", isUpdate ? "Neue Fassung – bitte erneut bestätigen" : "Bevor es losgeht") +
    `
    <div class="card consent-card">
      <p>Deine Trainingsdaten gehören dir. Bitte lies, wie wir sie verarbeiten, und bestätige die Punkte unten. Ohne die Pflichtfelder kann die App nicht genutzt werden.</p>
      <details class="privacy-details" ${params.open ? "open" : ""}>
        <summary>Datenschutzerklärung lesen</summary>
        ${privacyHtml()}
      </details>
    </div>

    <div class="card consent-card">
      <label class="consent-row"><input type="checkbox" id="c-privacy" /> <span>${escapeHtml(CONSENT_TEXTS.privacy)} <em class="req">Pflicht</em></span></label>
      <label class="consent-row"><input type="checkbox" id="c-health" /> <span>${escapeHtml(CONSENT_TEXTS.health)} <em class="req">Pflicht</em></span></label>
      ${
        isCoach
          ? `<label class="consent-row"><input type="checkbox" id="c-coach-terms" /> <span>${escapeHtml(CONSENT_TEXTS.coach_terms)} <em class="req">Pflicht für Trainer</em></span></label>`
          : `<label class="consent-row"><input type="checkbox" id="c-share" ${profile.coach_share_consent ? "checked" : ""} /> <span>${escapeHtml(CONSENT_TEXTS.coach_share)}</span></label>`
      }
      <button class="btn btn-primary" id="c-accept" disabled>Zustimmen und weiter</button>
      <button class="btn btn-ghost" id="c-decline">Ablehnen und abmelden</button>
    </div>
  `;

  const required = ["#c-privacy", "#c-health", ...(isCoach ? ["#c-coach-terms"] : [])].map((s) => root.querySelector(s));
  const btn = root.querySelector("#c-accept");
  const sync = () => (btn.disabled = !required.every((el) => el.checked));
  required.forEach((el) => el.addEventListener("change", sync));

  root.querySelector("#c-decline").addEventListener("click", async () => {
    if (!confirm("Ohne Zustimmung kann die App nicht genutzt werden. Abmelden?")) return;
    await signOut();
  });

  btn.addEventListener("click", async () => {
    btn.disabled = true;
    btn.textContent = "Wird gespeichert …";
    const share = !isCoach && !!root.querySelector("#c-share")?.checked;
    try {
      await recordConsent(supabase, user.id, "privacy", true);
      await recordConsent(supabase, user.id, "health", true);
      if (isCoach) await recordConsent(supabase, user.id, "coach_terms", true);
      else await recordConsent(supabase, user.id, "coach_share", share);
      const now = new Date().toISOString();
      await updateProfile(supabase, user.id, {
        privacy_version: PRIVACY_VERSION,
        privacy_accepted_at: now,
        health_consent_at: now,
        ...(isCoach ? {} : { coach_share_consent: share }),
      });
      helpers.afterGate();
    } catch (err) {
      btn.disabled = false;
      btn.textContent = "Zustimmen und weiter";
      showErrorToast(helpers, err);
    }
  });
}

// ---------------------------------------------------------------------------
// Trainingsbereich + (Sportler) optional Trainer-Code
// ---------------------------------------------------------------------------
export async function renderOnboardingView(root, params, helpers) {
  const { supabase } = helpers;
  const user = helpers.getUser();
  const profile = await loadProfile(supabase, user.id);
  const fromSettings = !!params.fromSettings;
  const state = {
    role: profile.role || "athlete",
    focus: new Set(profile.training_focus || []),
  };

  draw();

  function draw() {
    const coach = state.role === "coach";
    const needTerms = coach && profile.role !== "coach";
    root.innerHTML =
      topBar(fromSettings ? "Trainingsbereich" : "Willkommen", fromSettings ? "" : "Noch zwei kurze Fragen", { showBack: fromSettings }) +
      `
      <div class="card">
        <div class="widget-label">Ich nutze die App als</div>
        <div class="seg" role="radiogroup">
          <button type="button" class="seg-btn ${!coach ? "active" : ""}" data-role="athlete">🏃 Sportler / Kunde</button>
          <button type="button" class="seg-btn ${coach ? "active" : ""}" data-role="coach">📋 Trainer / Coach</button>
        </div>
        ${needTerms ? `<label class="consent-row" style="margin-top:10px;"><input type="checkbox" id="ob-terms" ${state.terms ? "checked" : ""} /> <span>${escapeHtml(CONSENT_TEXTS.coach_terms)}</span></label>` : ""}
      </div>

      <div class="card">
        <div class="widget-label">${coach ? "Welche Bereiche betreust du? (mehrere möglich)" : "Was passt am besten zu deinem Training?"}</div>
        <div class="focus-grid">
          ${FOCUS_OPTIONS.map(
            (f) => `
            <button type="button" class="focus-opt ${state.focus.has(f.id) ? "active" : ""}" data-focus="${f.id}">
              <span class="focus-icon">${f.icon}</span>
              <span class="focus-name">${escapeHtml(f.label)}</span>
              <span class="focus-hint">${escapeHtml(f.hint)}</span>
            </button>`
          ).join("")}
        </div>
      </div>

      ${
        !coach && !profile.coach_id
          ? `<div class="card">
              <div class="widget-label">Trainer-Code (optional)</div>
              <p class="muted" style="font-size:13px;margin:4px 0 8px;">Hast du von deinem Trainer einen Code bekommen? Dann trage ihn hier ein. Du kannst das auch später im Bereich Profil &amp; Datenschutz machen.</p>
              <input id="ob-code" type="text" maxlength="8" placeholder="z. B. K7Q2XM" autocapitalize="characters" style="text-transform:uppercase;" />
            </div>`
          : ""
      }

      <button class="btn btn-primary" id="ob-save" ${state.focus.size && (!needTerms || state.terms) ? "" : "disabled"}>${fromSettings ? "Speichern" : "Los geht's"}</button>
    `;

    root.querySelectorAll("[data-role]").forEach((b) =>
      b.addEventListener("click", () => {
        if (b.dataset.role === state.role) return;
        state.role = b.dataset.role;
        if (state.role === "athlete" && state.focus.size > 1) state.focus = new Set([...state.focus].slice(0, 1));
        draw();
      })
    );
    root.querySelector("#ob-terms")?.addEventListener("change", (e) => {
      state.terms = e.target.checked;
      root.querySelector("#ob-save").disabled = !(state.focus.size && state.terms);
    });
    root.querySelectorAll("[data-focus]").forEach((b) =>
      b.addEventListener("click", () => {
        const id = b.dataset.focus;
        if (state.role === "coach") state.focus.has(id) ? state.focus.delete(id) : state.focus.add(id);
        else state.focus = new Set([id]);
        draw();
      })
    );

    root.querySelector("#ob-save").addEventListener("click", async (e) => {
      const btn = e.currentTarget;
      btn.disabled = true;
      try {
        const becameCoach = state.role === "coach" && profile.role !== "coach";
        await updateProfile(supabase, user.id, {
          role: state.role,
          training_focus: [...state.focus],
          onboarded_at: profile.onboarded_at || new Date().toISOString(),
        });
        if (becameCoach) await recordConsent(supabase, user.id, "coach_terms", true);
        const code = root.querySelector("#ob-code")?.value.trim();
        if (code) {
          const { data, error } = await supabase.rpc("link_coach", { code });
          if (error) helpers.toast("Trainer-Code nicht gefunden – später im Profil erneut versuchen");
          else {
            await loadProfile(supabase, user.id, { fresh: true });
            helpers.toast(`Mit ${data} verbunden`);
          }
        }
        if (fromSettings) helpers.back();
        else helpers.afterGate();
      } catch (err) {
        btn.disabled = false;
        showErrorToast(helpers, err);
      }
    });
  }
}

export { needsOnboarding };
