import RechtSeite from './RechtSeite'
import { BETREIBER } from './rechtliches'

/**
 * /konto-loeschen: wie ein Laden sein Konto loescht. Google Play verlangt
 * dafuer eine Seite im Netz, die ohne App erreichbar ist (Link im
 * Store-Eintrag). Deutsch wie die anderen Rechtsseiten.
 */
export default function KontoLoeschen() {
  return (
    <RechtSeite titel="Konto löschen" beschreibung="So löschst du dein Stampit-Konto und alle Daten deines Ladens.">
      <h2>Für wen</h2>
      <p>Diese Seite gilt für Läden mit einem Stampit-Konto, auch in der App „Stampit Business“. Kunden eines
        Ladens haben kein Konto bei uns: ihre Karte löschen sie direkt im Wallet, ihre Daten löscht auf Wunsch der
        Laden oder wir (siehe <a href="/datenschutz">Datenschutz</a>).</p>
      <h2>So geht es</h2>
      <ol>
        <li>In der App oder auf der Website als Inhaber anmelden (nicht mit einem Mitarbeiter-Gerät).</li>
        <li>„Profil“ öffnen und ganz nach unten zu „Konto löschen“ gehen.</li>
        <li>Den Satz „Ja, ich will löschen“ und dein Passwort eintippen, dann auf „Konto endgültig löschen“ tippen.</li>
      </ol>
      <h2>Was dann passiert</h2>
      <ul>
        <li>Sofort: Dein Abo wird gekündigt und der Laden gesperrt. Scanner und Nachrichten gehen nicht mehr, die
          Karten deiner Kunden funktionieren nicht mehr.</li>
        <li>Nach 30 Tagen: Wir löschen den Laden mit allen Karten, Kunden, Stempeln, Mitarbeiter-Geräten und
          Einstellungen endgültig.</li>
        <li>Haben deine Kunden bei dir noch Guthaben, auch abgelaufenes, oder gibt es nicht abgeholte Gutscheine, geht
          das Abbuchen am Scanner weiter, und wir löschen den Laden nach den 30 Tagen nicht automatisch. Wir löschen
          ihn erst, wenn kein Guthaben mehr offen ist, oder von Hand, wenn du uns schreibst, dass du die Löschung
          trotzdem willst.</li>
        <li>Zahlungsbelege bewahren wir auf, solange das Gesetz es verlangt. Was sonst noch bestehen bleibt, zum
          Beispiel der Eintrag zum Gratismonat, steht im <a href="/datenschutz">Datenschutz</a> unter Punkt 3.</li>
        <li>Bis zum Löschtag können wir die Löschung auf deinen Wunsch zurücknehmen.</li>
      </ul>
      <h2>Ohne Anmeldung</h2>
      <p>Kommst du nicht mehr in dein Konto, schreib von der Mail-Adresse des Kontos an{' '}
        <a href={`mailto:${BETREIBER.email}`}>{BETREIBER.email}</a>. Wir löschen dann für dich.</p>
    </RechtSeite>
  )
}
