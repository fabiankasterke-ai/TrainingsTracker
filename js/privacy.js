// Datenschutzerklärung und Einwilligungstexte.
//
// WICHTIG: Das ist eine Vorlage, keine Rechtsberatung. Vor dem Einsatz mit
// fremden Kunden bitte die Angaben in PRIVACY_CONTACT ausfüllen und den Text
// von einer Fachperson (Datenschutz/Anwalt) prüfen lassen.
//
// Wird der Text inhaltlich geändert, PRIVACY_VERSION erhöhen: Dann müssen alle
// Nutzer beim nächsten Öffnen der App erneut zustimmen.

export const PRIVACY_VERSION = "2026-12-v1";

export const PRIVACY_CONTACT = {
  name: "[Name des Betreibers – bitte eintragen]",
  address: "[Straße, PLZ Ort – bitte eintragen]",
  email: "[E-Mail für Datenschutzanfragen – bitte eintragen]",
  hostingRegion: "[Region des Supabase-Projekts, z. B. Frankfurt (EU) – bitte prüfen]",
};

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

export const CONSENT_TEXTS = {
  privacy: "Ich habe die Datenschutzerklärung gelesen und bin mit der Verarbeitung meiner Daten zur Nutzung der App einverstanden.",
  health:
    "Ich willige ausdrücklich ein, dass Angaben zu meinem Training und Wohlbefinden (z. B. Schlaf, Energie, Stress in Check-ins) gespeichert werden. Diese Angaben können Gesundheitsdaten sein (Art. 9 DSGVO). Ich kann die Einwilligung jederzeit widerrufen.",
  coach_share:
    "Mein verknüpfter Trainer darf meine Check-ins sowie Datum und Anzahl meiner Trainingseinheiten sehen. (Freiwillig, jederzeit im Bereich Datenschutz widerrufbar.)",
  coach_terms:
    "Als Trainer verarbeite ich Daten meiner Kunden nur für deren Betreuung, behandle sie vertraulich und gebe sie nicht weiter.",
};

export function privacyHtml() {
  const c = PRIVACY_CONTACT;
  return `
    <div class="privacy-text">
      <p class="muted" style="font-size:12px;">Fassung ${esc(PRIVACY_VERSION)}</p>

      <h3>1. Verantwortlicher</h3>
      <p>${esc(c.name)}<br>${esc(c.address)}<br>${esc(c.email)}</p>

      <h3>2. Welche Daten wir verarbeiten</h3>
      <ul>
        <li><strong>Konto:</strong> E-Mail-Adresse, Name, Passwort (verschlüsselt gespeichert), Rolle (Sportler oder Trainer), gewählter Trainingsbereich.</li>
        <li><strong>Training:</strong> Trainingspläne, Übungen, Sätze, Wiederholungen, Gewichte, Trainingsdatum, Notizen.</li>
        <li><strong>Ernährung:</strong> Ernährungspläne und Ziele für Kalorien und Makronährstoffe, sofern du sie anlegst.</li>
        <li><strong>Check-ins:</strong> deine Einschätzung zu Gesamtgefühl, Energie, Schlaf, Stress und Ernährung, Anzahl der Trainingseinheiten sowie deine Freitexte und Fragen. Diese Angaben können Gesundheitsdaten sein.</li>
        <li><strong>Termine:</strong> Check-in-Termine, die dein Trainer für dich anlegt.</li>
        <li><strong>Einwilligungen:</strong> wann du welcher Fassung dieser Erklärung zugestimmt oder widersprochen hast (als Nachweis).</li>
      </ul>
      <p>Körpermaße, Körpergewicht oder Fotos erfassen wir derzeit nicht.</p>

      <h3>3. Zwecke und Rechtsgrundlagen</h3>
      <ul>
        <li>Bereitstellung der App und deines Kontos: Vertrag bzw. vorvertragliche Maßnahmen (Art. 6 Abs. 1 lit. b DSGVO).</li>
        <li>Speicherung von Angaben zu Wohlbefinden und Training: deine ausdrückliche Einwilligung (Art. 9 Abs. 2 lit. a DSGVO).</li>
        <li>Einsicht durch deinen Trainer: deine Einwilligung (Art. 6 Abs. 1 lit. a DSGVO).</li>
        <li>Nachweis erteilter Einwilligungen: rechtliche Verpflichtung (Art. 7 Abs. 1 DSGVO).</li>
      </ul>

      <h3>4. Wer deine Daten sieht</h3>
      <p>Grundsätzlich nur du. Verknüpfst du dich mit einem Trainer und erlaubst es, sieht er deine Check-ins sowie Datum und Anzahl deiner Trainingseinheiten. Deine Trainingspläne, Gewichte und Notizen sieht er nicht. Andere Nutzer sehen deine Daten nie.</p>

      <h3>5. Dienstleister und Speicherort</h3>
      <ul>
        <li><strong>Supabase</strong> (Datenbank und Anmeldung), Speicherort: ${esc(c.hostingRegion)}.</li>
        <li><strong>Vercel</strong> (Auslieferung der App-Dateien; dabei fallen technisch notwendige Zugriffsdaten wie IP-Adresse an).</li>
      </ul>
      <p>Mit den Dienstleistern bestehen Verträge zur Auftragsverarbeitung. Wir verwenden keine Werbe- oder Analyse-Tracker.</p>

      <h3>6. Speicherdauer</h3>
      <p>Wir speichern deine Daten, solange dein Konto besteht. Löschst du dein Konto im Bereich Datenschutz, werden alle Daten sofort und endgültig gelöscht. Nachweise über Einwilligungen werden dabei ebenfalls gelöscht.</p>

      <h3>7. Deine Rechte</h3>
      <p>Du hast das Recht auf Auskunft, Berichtigung, Löschung, Einschränkung der Verarbeitung, Datenübertragbarkeit und Widerspruch sowie das Recht, Einwilligungen jederzeit mit Wirkung für die Zukunft zu widerrufen. Vieles davon kannst du direkt in der App erledigen: Daten herunterladen, Einwilligungen ändern, Konto löschen. Außerdem kannst du dich bei einer Datenschutz-Aufsichtsbehörde beschweren.</p>

      <h3>8. Sicherheit</h3>
      <p>Die Verbindung ist verschlüsselt (HTTPS). In der Datenbank ist technisch sichergestellt, dass jeder Nutzer nur seine eigenen Daten lesen kann; Trainer nur die freigegebenen Daten ihrer verknüpften Kunden.</p>
    </div>`;
}
