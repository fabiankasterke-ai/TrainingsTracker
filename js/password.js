// Passwort vergessen / neues Passwort setzen / Passwort ändern.
// Der Link in der Mail führt zurück in die App; Supabase meldet sich dabei
// automatisch mit einer "Recovery"-Sitzung an, und wir zeigen direkt das
// Formular für das neue Passwort.
import { escapeHtml } from "./ui.js";

export const MIN_PASSWORD = 6;

// Ziel-Adresse für den Link in der Mail: genau diese App (ohne #…/?…).
export function appUrl() {
  return location.origin + location.pathname.replace(/index\.html$/, "");
}

export function translatePasswordError(err) {
  const msg = err?.message || String(err || "Unbekannter Fehler");
  if (/should be different from the old/i.test(msg)) return "Das neue Passwort muss sich vom alten unterscheiden.";
  if (/at least/i.test(msg) && /password/i.test(msg)) return `Das Passwort muss mindestens ${MIN_PASSWORD} Zeichen haben.`;
  if (/weak|pwned|leaked/i.test(msg)) return "Dieses Passwort ist zu unsicher (z. B. aus bekannten Datenlecks). Bitte ein anderes wählen.";
  if (/rate limit/i.test(msg)) return "Gerade wurden zu viele Mails verschickt. Bitte in ein paar Minuten erneut versuchen.";
  if (/only request this after|security purposes/i.test(msg)) return "Bitte warte kurz (etwa eine Minute), bevor du erneut einen Link anforderst.";
  if (/reauthenticat/i.test(msg)) return "Aus Sicherheitsgründen bitte einmal ab- und wieder anmelden und es dann erneut versuchen.";
  if (/session.*missing|not authenticated|jwt/i.test(msg)) return "Deine Sitzung ist abgelaufen. Bitte fordere einen neuen Link an.";
  if (/invalid.*email|email.*invalid/i.test(msg)) return "Bitte eine gültige E-Mail-Adresse eingeben.";
  return msg;
}

// Formular mit zwei Feldern (neu + wiederholen). Prüft lokal, ruft dann updateUser.
export function passwordFieldsHtml(prefix) {
  return `
    <div class="field">
      <label for="${prefix}-pw1">Neues Passwort</label>
      <input id="${prefix}-pw1" type="password" autocomplete="new-password" placeholder="Mindestens ${MIN_PASSWORD} Zeichen" required />
    </div>
    <div class="field">
      <label for="${prefix}-pw2">Neues Passwort wiederholen</label>
      <input id="${prefix}-pw2" type="password" autocomplete="new-password" required />
    </div>
    <label class="pw-show"><input type="checkbox" id="${prefix}-show" /> Passwort anzeigen</label>
    <div class="error-msg" id="${prefix}-error"></div>`;
}

export function wirePasswordFields(root, prefix) {
  const p1 = root.querySelector(`#${prefix}-pw1`);
  const p2 = root.querySelector(`#${prefix}-pw2`);
  root.querySelector(`#${prefix}-show`)?.addEventListener("change", (e) => {
    p1.type = p2.type = e.target.checked ? "text" : "password";
  });
  return {
    // liefert das Passwort oder null (Fehler wird angezeigt)
    read() {
      const err = root.querySelector(`#${prefix}-error`);
      err.textContent = "";
      if (p1.value.length < MIN_PASSWORD) {
        err.textContent = `Das Passwort muss mindestens ${MIN_PASSWORD} Zeichen haben.`;
        return null;
      }
      if (p1.value !== p2.value) {
        err.textContent = "Die beiden Passwörter stimmen nicht überein.";
        return null;
      }
      return p1.value;
    },
    showError(e) {
      root.querySelector(`#${prefix}-error`).textContent = translatePasswordError(e);
    },
    clear() {
      p1.value = p2.value = "";
    },
  };
}

// Eigene Seite nach Klick auf den Link in der Mail
export function renderNewPasswordView(root, params, helpers) {
  const { supabase } = helpers;
  const user = helpers.getUser();
  root.innerHTML = `
    <div class="auth-wrap">
      <div class="auth-logo"><img src="img/ares-logo.png" alt="Ares Strategy – Strength. Strategy. Success." /></div>
      <div class="auth-subtitle">Neues Passwort festlegen${user?.email ? ` für <strong>${escapeHtml(user.email)}</strong>` : ""}</div>
      <form id="np-form">
        ${passwordFieldsHtml("np")}
        <button type="submit" class="btn btn-primary" id="np-submit">Passwort speichern</button>
      </form>
      <div class="auth-switch"><a href="#" id="np-skip">Später – weiter zur App</a></div>
    </div>`;
  const fields = wirePasswordFields(root, "np");
  root.querySelector("#np-skip").addEventListener("click", (e) => {
    e.preventDefault();
    helpers.afterGate();
  });
  root.querySelector("#np-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const pw = fields.read();
    if (!pw) return;
    const btn = root.querySelector("#np-submit");
    btn.disabled = true;
    btn.textContent = "Wird gespeichert …";
    const { error } = await supabase.auth.updateUser({ password: pw });
    if (error) {
      fields.showError(error);
      btn.disabled = false;
      btn.textContent = "Passwort speichern";
      return;
    }
    helpers.toast("Neues Passwort gespeichert");
    helpers.afterGate();
  });
}
