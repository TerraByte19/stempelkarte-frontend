import { Link } from 'react-router-dom'
import RechtSeite, { UavTabelle } from './RechtSeite'
import { BETREIBER, KUNDENDATEN, NICHT_GESPEICHERT, SERVER_REGION, STAND_DATENSCHUTZ } from './rechtliches'
import { zustimmungScharf } from '../../lib/agb'

/**
 * /vertrauen: die Seite fuer Laeden, die vor dem Kauf fragen "Was passiert
 * mit den Daten meiner Kunden?" Wo die Daten liegen, was gespeichert wird,
 * wer sonst beteiligt ist, wie Kunden ihre Rechte wahrnehmen, und der AVV.
 */
export default function Vertrauen() {
  return (
    <RechtSeite
      eyebrow="Für Läden"
      titel="Vertrauen und Datenschutz"
      beschreibung="Du gibst uns die Daten deiner Kunden in die Hand. Hier steht in einfachen Worten, wo sie liegen, was wir speichern, wer sonst beteiligt ist und wie Kunden ihre Rechte wahrnehmen.">

      <div className="lp-recht-karten">
        <div className="lp-recht-karte">
          <h3>Wo die Daten liegen</h3>
          <p>Server und Datenbank laufen bei Render in einem Rechenzentrum in {SERVER_REGION}. Die Website
            und die Oberfläche der App liefert Vercel aus. Jede Verbindung ist verschlüsselt (HTTPS).</p>
        </div>
        <div className="lp-recht-karte">
          <h3>Wer verantwortlich ist</h3>
          <p>Für die Daten deiner Kunden bist du verantwortlich, wir verarbeiten sie in deinem Auftrag. Dafür
            gibt es den <Link to="/avv">Auftragsverarbeitungsvertrag</Link>, kurz AVV. Du bekommst ihn mit dem Vertrag.</p>
        </div>
        <div className="lp-recht-karte">
          <h3>Was wir nicht tun</h3>
          <ul>
            {NICHT_GESPEICHERT.map(x => <li key={x}>{x}</li>)}
            <li>Keine Weitergabe an Dritte zu Werbezwecken, kein Verkauf von Daten</li>
          </ul>
        </div>
      </div>

      <h2>Was zu einem Kunden gespeichert wird</h2>
      <p>So wenig wie möglich, so viel wie für die Karte nötig:</p>
      <ul>
        {KUNDENDATEN.map(x => <li key={x}>{x}</li>)}
      </ul>
      <p>Wenn du Guthabenkarten anbietest, führen wir für dich nur den Stand. Das Geld nimmst du selbst an der Kasse
        entgegen, und das Guthaben schuldest du deinen Kunden, nicht wir.</p>
      <p>Zu dir als Laden speichern wir das Konto (E-Mail, Name, Passwort nur als Hash), deine Einstellungen,
        den Standort des Ladens für die Mitteilung in der Nähe, die Zugänge deines Teams und das Protokoll der
        Stempel. Scannt das Personal oder ein Kunde am Tablet, prüfen wir anhand des Standorts des Geräts, ob im
        Laden gescannt wird. Der Standort wird nur verglichen, nicht gespeichert, seit dem 11. Dezember 2026 auch
        nicht mehr bei abgelehnten Scans. Ältere Einträge über abgelehnte Scans haben wir
        gelöscht.</p>
      <p><strong>Deine Daten gehören dir:</strong> Du kannst alles jederzeit als ZIP-Datei herunterladen, auch für
        den Wechsel zu einem anderen Anbieter.</p>

      <h2>So kommen Kunden an ihre Karte, so werden sie sie wieder los</h2>
      <ul>
        <li><strong>Doppelte Bestätigung für den Newsletter:</strong> Wer sich mit E-Mail anmeldet, bekommt den
          Link zur Karte per E-Mail und bestätigt damit seine Adresse. Erst mit bestätigter Adresse kann ihn der Newsletter erreichen.
          Bei „Mit Google anmelden“ oder „Mit Apple anmelden“ hat Google bzw. Apple die Adresse schon geprüft.</li>
        <li><strong>Lösch-Link in der Bestätigungs-Mail und jedem Newsletter:</strong> Der Kunde bestätigt per
          Sicherheits-Mail und wählt: nur seine Karte bei deinem Laden oder alles bei allen Läden. Die Karte ist dann
          sofort und unwiderruflich gelöscht. Name und E-Mail-Adresse löschen wir, sobald er bei keinem Laden mehr eine
          Karte hat. Was danach noch bleibt
          und wie lange, steht in der <Link to="/datenschutz">Datenschutzerklärung</Link>. Das geht ohne dich und ohne uns.</li>
        <li><strong>Newsletter nur mit Einwilligung:</strong> Den Newsletter per Mail bekommt nur, wer den Haken gesetzt
          und seine Adresse bestätigt hat. Abmelden geht in jedem Newsletter.</li>
        <li><strong>Karte aus dem Wallet entfernen</strong> kann der Kunde jederzeit selbst. Mitteilungen enden damit.</li>
        <li><strong>Auskunft, Berichtigung, Löschung</strong> auf Wunsch über dich oder direkt bei uns:
          <a href={`mailto:${BETREIBER.email}`}> {BETREIBER.email}</a>.</li>
      </ul>

      <h2>Wer sonst Daten sieht</h2>
      <p>Ohne diese Dienste gäbe es keine Wallet-Karte und keine Mail. Jeder bekommt nur, was er für seine
        Aufgabe braucht.</p>
      <UavTabelle />
      <p className="lp-recht-meta">Die Spalte „Ort und Garantie“ nennt, wo jeder Dienst die Daten verarbeitet und auf
        welcher Grundlage sie die EU verlassen (EU-US Data Privacy Framework, Angemessenheitsbeschluss oder
        EU-Standardvertragsklauseln). Details in der <Link to="/datenschutz">Datenschutzerklärung</Link>.</p>

      <h2>Sicherheit</h2>
      <ul>
        <li>Verschlüsselte Übertragung überall (TLS), auch zwischen Server und Datenbank.</li>
        <li>Passwörter nur als Hash, API-Schlüssel ebenso. Niemand bei uns kann ein Passwort lesen.</li>
        <li>Zugänge für das Personal mit Rollen: Aushilfe, Mitarbeiter, Tablet. Jeder sieht nur, was er braucht.</li>
        <li>Prämien einlösen, Karten zurücksetzen und Nachrichten verschicken geht nur mit dem Konto des Ladens.</li>
        <li>Offene Endpunkte (Anmeldung, Formulare) sind gegen Massenanfragen gedrosselt.</li>
      </ul>

      <h2>Der Auftragsverarbeitungsvertrag (AVV)</h2>
      <div className="lp-recht-box">
        {/* Haken erst, wenn die Zustimmung scharf ist (zustimmungScharf), sonst Uebergangstext. */}
        <p>Die DSGVO verlangt zwischen dir und uns einen Vertrag über die Verarbeitung der Kundendaten
          (Art. 28 DSGVO).{' '}
          {zustimmungScharf()
            ? <>Der AVV gilt ab deiner Zustimmung per Häkchen, bei der Anmeldung oder, wenn du schon Kunde bist, beim
              nächsten Login. Die jeweils gültige Fassung steht immer auf der AVV-Seite, dort kannst du sie auch drucken
              oder als PDF speichern. Deine Zustimmung speichern wir mit Fassung und Zeitpunkt als Nachweis.</>
            : <>Den AVV schließt du künftig per Häkchen in der App. Das schalten wir zusammen mit den neuen AGB frei und
            fragen dich dann beim Login. Eine Kopie bekommst du auf der AVV-Seite mit „Drucken oder als PDF speichern“.</>}</p>
        <div className="lp-recht-aktionen">
          <Link className="lp-btn lp-btn--primary" to="/avv">AVV lesen</Link>
          <Link className="lp-btn lp-btn--ghost" to="/datenschutz">Datenschutzerklärung</Link>
        </div>
      </div>

      <h2>Fragen?</h2>
      <p>Schreib uns an <a href={`mailto:${BETREIBER.email}`}>{BETREIBER.email}</a>. Wir antworten innerhalb
        eines Werktags, auch an deinen Steuerberater oder Datenschutzbeauftragten.</p>
      <p className="lp-recht-meta">Stand: {STAND_DATENSCHUTZ}</p>
    </RechtSeite>
  )
}
