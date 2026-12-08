import { supabase, isConfigured } from "./supabaseClient.js";
import { appUrl, translatePasswordError } from "./password.js";

export function renderAuthScreen(root, helpers, mode = "login", params = {}) {
  if (mode === "forgot") return renderForgotScreen(root, helpers, params);
  const isLogin = mode === "login";
  const isCoach = mode === "coach"; // eigener Trainer-Zugang

  root.innerHTML = `
    <div class="auth-wrap">
      <div class="auth-logo"><img src="img/ares-logo.png" alt="Ares Strategy – Strength. Strategy. Success." /></div>
      ${isCoach ? `<div class="auth-badge">Trainer-Zugang</div>` : ""}
      <div class="auth-subtitle">${
        isLogin
          ? "Melde dich an, um deinen Trainingsplan zu sehen"
          : isCoach
            ? "Erstelle deinen Trainer-Account: Kunden einladen, Check-ins und Termine planen"
            : "Erstelle einen Account für deinen eigenen Trainingsplan"
      }</div>

      ${params.notice ? `<div class="card info-card auth-notice">${escapeText(params.notice)}</div>` : ""}

      ${!isConfigured ? `
        <div class="card" style="border-color:var(--state-error);margin-bottom:16px;">
          <strong>⚠️ Noch nicht eingerichtet</strong>
          <p class="muted" style="margin-top:6px;font-size:13px;">
            Trage deine Supabase-Zugangsdaten in <code>js/config.js</code> ein
            (siehe README.md), bevor du dich anmelden kannst.
          </p>
        </div>
      ` : ""}

      <form id="auth-form">
        ${!isLogin ? `
          <div class="field">
            <label for="display-name">Dein Name</label>
            <input id="display-name" type="text" autocomplete="name" placeholder="z.B. Fabian" required />
          </div>
        ` : ""}
        <div class="field">
          <label for="email">E-Mail</label>
          <input id="email" type="email" autocomplete="email" placeholder="du@beispiel.de" required />
        </div>
        <div class="field">
          <label for="password">Passwort</label>
          <input id="password" type="password" autocomplete="${isLogin ? "current-password" : "new-password"}" placeholder="Mindestens 6 Zeichen" minlength="6" required />
          ${isLogin ? `<a href="#" class="forgot-link" id="forgot-link">Passwort vergessen?</a>` : ""}
        </div>
        <button type="submit" class="btn btn-primary" id="auth-submit">
          ${isLogin ? "Anmelden" : isCoach ? "Trainer-Account erstellen" : "Account erstellen"}
        </button>
        <div class="error-msg" id="auth-error"></div>
      </form>

      <div class="auth-switch">
        ${isLogin ? `Noch keinen Account? <a href="#" id="switch-mode">Registrieren</a>` : `Schon einen Account? <a href="#" id="switch-mode">Anmelden</a>`}
      </div>
      <div class="auth-switch">
        ${
          isCoach
            ? `Kein Trainer? <a href="#" id="switch-coach" data-to="signup">Als Sportler registrieren</a>`
            : `Du bist Trainer oder Coach? <a href="#" id="switch-coach" data-to="coach">Trainer-Zugang erstellen</a>`
        }
      </div>
    </div>
  `;

  root.querySelector("#forgot-link")?.addEventListener("click", (e) => {
    e.preventDefault();
    renderAuthScreen(root, helpers, "forgot", { email: root.querySelector("#email").value.trim() });
  });
  root.querySelector("#switch-mode").addEventListener("click", (e) => {
    e.preventDefault();
    renderAuthScreen(root, helpers, isLogin ? "signup" : "login");
  });
  root.querySelector("#switch-coach").addEventListener("click", (e) => {
    e.preventDefault();
    renderAuthScreen(root, helpers, e.currentTarget.dataset.to);
  });

  root.querySelector("#auth-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const errorEl = root.querySelector("#auth-error");
    const submitBtn = root.querySelector("#auth-submit");
    errorEl.textContent = "";

    const email = root.querySelector("#email").value.trim();
    const password = root.querySelector("#password").value;

    if (!isConfigured) {
      errorEl.textContent = "Bitte zuerst Supabase in js/config.js konfigurieren.";
      return;
    }

    submitBtn.disabled = true;
    submitBtn.textContent = "Bitte warten …";

    try {
      if (isLogin) {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
      } else {
        const displayName = root.querySelector("#display-name").value.trim();
        const { error } = await supabase.auth.signUp({
          email,
          password,
          options: { data: { display_name: displayName, role: isCoach ? "coach" : "athlete" } },
        });
        if (error) throw error;
      }
      await helpers.onAuthSuccess();
    } catch (err) {
      errorEl.textContent = translateAuthError(err);
      submitBtn.disabled = false;
      submitBtn.textContent = isLogin ? "Anmelden" : isCoach ? "Trainer-Account erstellen" : "Account erstellen";
    }
  });
}

const escapeText = (t) =>
  String(t).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

// "Passwort vergessen?": Link zum Zurücksetzen per Mail anfordern
function renderForgotScreen(root, helpers, params = {}) {
  root.innerHTML = `
    <div class="auth-wrap">
      <div class="auth-logo"><img src="img/ares-logo.png" alt="Ares Strategy – Strength. Strategy. Success." /></div>
      <div class="auth-subtitle">Passwort vergessen? Gib deine E-Mail ein – wir schicken dir einen Link, mit dem du ein neues Passwort festlegst.</div>
      ${params.notice ? `<div class="card info-card auth-notice">${escapeText(params.notice)}</div>` : ""}
      <form id="forgot-form">
        <div class="field">
          <label for="forgot-email">E-Mail</label>
          <input id="forgot-email" type="email" autocomplete="email" placeholder="du@beispiel.de" value="${escapeText(params.email || "")}" required />
        </div>
        <button type="submit" class="btn btn-primary" id="forgot-submit">Link senden</button>
        <div class="error-msg" id="forgot-error"></div>
      </form>
      <div class="card info-card auth-notice" id="forgot-done" hidden></div>
      <div class="auth-switch"><a href="#" id="forgot-back">← Zurück zur Anmeldung</a></div>
    </div>`;

  root.querySelector("#forgot-back").addEventListener("click", (e) => {
    e.preventDefault();
    renderAuthScreen(root, helpers, "login");
  });
  root.querySelector("#forgot-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const email = root.querySelector("#forgot-email").value.trim();
    const btn = root.querySelector("#forgot-submit");
    const err = root.querySelector("#forgot-error");
    err.textContent = "";
    if (!isConfigured) {
      err.textContent = "Bitte zuerst Supabase in js/config.js konfigurieren.";
      return;
    }
    btn.disabled = true;
    btn.textContent = "Wird gesendet …";
    const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: appUrl() });
    if (error) {
      err.textContent = translatePasswordError(error);
      btn.disabled = false;
      btn.textContent = "Link senden";
      return;
    }
    // Aus Datenschutzgründen nicht verraten, ob es die Adresse gibt
    const done = root.querySelector("#forgot-done");
    done.hidden = false;
    done.innerHTML = `📬 Falls es einen Account für <strong>${escapeText(email)}</strong> gibt, ist jetzt eine Mail unterwegs. Öffne den Link darin <strong>auf diesem Gerät</strong>, um ein neues Passwort festzulegen. Schau auch im Spam-Ordner nach.`;
    btn.textContent = "Erneut senden";
    setTimeout(() => (btn.disabled = false), 30000);
  });
}

function translateAuthError(err) {
  const msg = err?.message || "Unbekannter Fehler";
  if (msg.includes("Invalid login credentials")) return "E-Mail oder Passwort ist falsch.";
  if (msg.includes("User already registered")) return "Für diese E-Mail existiert bereits ein Account.";
  if (msg.includes("Password should be at least")) return "Das Passwort muss mindestens 6 Zeichen haben.";
  if (msg.includes("Email not confirmed")) return "Bitte bestätige zuerst deine E-Mail-Adresse (Link in der Mail, die du erhalten hast).";
  return msg;
}

export async function signOut() {
  await supabase.auth.signOut();
}
