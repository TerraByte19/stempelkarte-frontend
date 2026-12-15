import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import RechtSeite, { UavTabelle } from './RechtSeite'
import { BETREIBER, KUNDENDATEN, SERVER_REGION, STAND_AVV } from './rechtliches'
import { avvLadenZeilen, zustimmungScharf } from '../../lib/agb'

const BASIS = import.meta.env.VITE_API_URL || 'http://localhost:8080'

/**
 * Angaben des eingeloggten Ladens fuer den Kasten "Verantwortlicher". Ohne
 * Login (oder Filiale, Fehler, aelteres Backend) null - dann stehen dort die
 * Platzhalter. Erst wenn die Zustimmung scharf ist (zustimmungScharf),
 * vorher bleibt die Seite wie bisher. fetch statt api.js: die Seite ist oeffentlich, ein 401/403
 * darf hier niemanden abmelden, und axios muss nicht ins Bundle der Website.
 */
function useLadenAngaben() {
  const [laden, setLaden] = useState(null)
  useEffect(() => {
    if (!zustimmungScharf()) return undefined
    const token = localStorage.getItem('token')
    if (!token || token === 'undefined' || token === 'null') return undefined
    let aktiv = true
    fetch(`${BASIS}/api/shop/me`, { headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' } })
      .then(r => (r.ok ? r.json() : null))
      .then(d => { if (aktiv && d) setLaden(d) })
      .catch(() => {})
    return () => { aktiv = false }
  }, [])
  return laden
}

/**
 * /avv: Muster des Auftragsverarbeitungsvertrags nach Art. 28 DSGVO zwischen
 * Laden (Verantwortlicher) und Stampit (Auftragsverarbeiter). Lesbar und
 * druckbar ("Als PDF speichern" = Druckdialog). Es gibt keine unterschriebene
 * Fassung: der AVV gilt ab der Zustimmung per Haken (Selbst-Anmeldung oder
 * Dialog nach dem Login, Backend AgbService), der Nachweis liegt in
 * zustimmung_nachweis. Die Kopie des Ladens ist der Druck dieser Seite; mit
 * Login und scharfer Zustimmung stehen seine Angaben im Kasten "Verantwortlicher".
 */
export default function Avv() {
  const verantwortlicher = avvLadenZeilen(useLadenAngaben())
  return (
    <RechtSeite breit
                eyebrow="Muster"
                titel="Vertrag zur Auftragsverarbeitung (AVV)"
                beschreibung="Nach Art. 28 DSGVO zwischen dem Laden als Verantwortlichem und Stampit als Auftragsverarbeiter. Dieses Muster ist Teil jedes Stampit-Vertrags.">

      <div className="lp-recht-aktionen">
        <button type="button" className="lp-btn lp-btn--primary" onClick={() => window.print()}>Drucken oder als PDF speichern</button>
        <Link className="lp-btn lp-btn--ghost" to="/vertrauen">Zurück zu Vertrauen und Datenschutz</Link>
      </div>

      <div className="lp-recht-box lp-recht-box--hinweis">
        {/* Den Haken gibt es erst, wenn die Zustimmung scharf ist (zustimmungScharf).
            Bis dahin der Uebergangstext: nichts versprechen, was es noch nicht gibt. */}
        <p><strong>Muster, Stand {STAND_AVV}.</strong>{' '}
          {zustimmungScharf()
            ? <>Der AVV gilt ab deiner Zustimmung per Häkchen, bei der Anmeldung oder, wenn du schon Kunde bist, beim
              nächsten Login. Die jeweils gültige Fassung steht immer auf dieser Seite. Deine Zustimmung speichern wir
              mit Fassung und Zeitpunkt als Nachweis. Eine Kopie für deine Unterlagen bekommst du mit „Drucken oder als
              PDF speichern“. Bist du eingeloggt, stehen darin schon Name, Inhaber und Anschrift deines Ladens.</>
            : <>Den AVV schließt du künftig per Häkchen in der App. Das schalten wir zusammen mit den neuen AGB frei und
            fragen dich dann beim Login. Eine Kopie bekommst du mit „Drucken oder als PDF speichern“.</>}
          {' '}Änderungswünsche deines Datenschutzbeauftragten nehmen wir gern auf.</p>
      </div>

      <div className="lp-avv-parteien">
        <div className="lp-recht-karte">
          <h3>Verantwortlicher (Auftraggeber)</h3>
          <p>{verantwortlicher.name}<br />{verantwortlicher.inhaber}<br />{verantwortlicher.adresse}<br />nachfolgend „Laden“</p>
        </div>
        <div className="lp-recht-karte">
          <h3>Auftragsverarbeiter (Auftragnehmer)</h3>
          <p>{BETREIBER.marke}, Inhaber {BETREIBER.inhaber}<br />
            {BETREIBER.strasse && <>{BETREIBER.adresszusatz}<br />{BETREIBER.strasse}<br />{BETREIBER.plzOrt}<br /></>}
            {BETREIBER.email}<br />
            nachfolgend „Stampit“</p>
        </div>
      </div>

      <h2>§ 1 Gegenstand und Dauer</h2>
      <ol>
        <li>Stampit stellt dem Laden ein digitales Treueprogramm bereit: Stempelkarten für Apple Wallet und Google
          Wallet, Anmeldeseiten für Kunden, Scanner für das Personal, Mitteilungen an Kunden sowie Auswertungen.
          Bietet der Laden Guthabenkarten und Gutscheine an, führt Stampit für ihn auch deren Stand und Buchungen.
          Dabei verarbeitet Stampit personenbezogene Daten der Kunden des Ladens in dessen Auftrag.</li>
        <li>Dieser Vertrag gilt für die Dauer des Nutzungsvertrags über Stampit. Er endet mit ihm.</li>
      </ol>

      <h2>§ 2 Art, Zweck und Umfang der Verarbeitung</h2>
      <ol>
        <li><strong>Zweck:</strong> Führung des Treueprogramms des Ladens, Ausstellung und Aktualisierung der
          Wallet-Karten, Versand von Bestätigungen per E-Mail, Mitteilungen über die Wallet-Karte (zum Beispiel neuer
          Stempel, Angebote, Geburtstagsgruß, Erinnerungen, Bitte um eine Bewertung), Newsletter per E-Mail an Kunden
          mit Einwilligung, Auswertung der Nutzung für den Laden. Wenn der Laden Guthabenkarten anbietet, auch das Führen
          der Guthabenstände und Buchungen und das Verkaufen, Verschenken und Einlösen von Gutscheinen.</li>
        <li><strong>Art der Daten:</strong>
          <ul>{KUNDENDATEN.map(x => <li key={x}>{x}</li>)}</ul>
        </li>
        <li><strong>Betroffene:</strong> Kunden des Ladens, die eine Karte holen, einen Gutschein kaufen oder geschenkt bekommen; Mitarbeitende des Ladens mit
          Zugang zum Scanner (Name des Zugangs, Zeitpunkte der Scans und Buchungen).</li>
        <li><strong>Ort:</strong> Server und Datenbank bei Render in einem Rechenzentrum in {SERVER_REGION}. Weitere
          Dienste und wo sie die Daten verarbeiten siehe § 7.</li>
      </ol>

      <h2>§ 3 Weisungen des Ladens</h2>
      <ol>
        <li>Stampit verarbeitet die Daten nur nach dokumentierter Weisung des Ladens. Die Nutzung der Funktionen
          in der App (Karten anlegen, Nachrichten senden, Kunden löschen, Einstellungen ändern) gilt als Weisung.</li>
        <li>Weitere Weisungen erteilt der Laden per E-Mail an {BETREIBER.email}. Hält Stampit eine Weisung für
          rechtswidrig, teilt es das unverzüglich mit und darf die Ausführung aussetzen, bis der Laden sie bestätigt.</li>
        <li>Stampit darf die Daten nicht für eigene Zwecke nutzen, insbesondere nicht für eigene Werbung, und nicht
          an Dritte verkaufen oder weitergeben, außer an die in § 7 genannten Dienste.</li>
      </ol>

      <h2>§ 4 Pflichten von Stampit</h2>
      <ol>
        <li>Stampit verpflichtet alle Personen, die Zugang zu den Daten haben, zur Vertraulichkeit.</li>
        <li>Stampit trifft die technischen und organisatorischen Maßnahmen nach Anlage 1 und passt sie dem Stand
          der Technik an, ohne das Schutzniveau zu senken.</li>
        <li>Stampit unterstützt den Laden bei der Erfüllung der Rechte der Betroffenen (Auskunft, Berichtigung,
          Löschung, Einschränkung, Datenübertragbarkeit, Widerspruch). Löschanfragen von Kunden, die über den
          Lösch-Link in E-Mails eingehen, führt Stampit unmittelbar aus und informiert den Laden auf Wunsch.</li>
        <li>Stampit unterstützt den Laden bei Datenschutz-Folgenabschätzungen und bei Anfragen von
          Aufsichtsbehörden, soweit sie diese Verarbeitung betreffen.</li>
        <li>Stampit meldet dem Laden Verletzungen des Schutzes personenbezogener Daten unverzüglich, spätestens
          innerhalb von 48 Stunden nach Kenntnis, mit allen Angaben, die der Laden für seine Meldung nach
          Art. 33 DSGVO braucht.</li>
        <li>Stampit benennt als Ansprechpartner für den Datenschutz: {BETREIBER.inhaber}, {BETREIBER.email}.</li>
      </ol>

      <h2>§ 5 Pflichten des Ladens</h2>
      <ol>
        <li>Der Laden ist für die Rechtmäßigkeit der Verarbeitung verantwortlich, insbesondere für die Information
          seiner Kunden (Art. 13 DSGVO). Stampit stellt dafür Texte auf der Anmeldeseite und in den E-Mails bereit.</li>
        <li>Der Laden fragt bei der Anmeldung nur Daten ab, die er braucht, und setzt Geburtstag und Telefonnummer
          nur ein, wenn er dafür einen Zweck hat.</li>
        <li>Der Laden sichert die Zugänge seines Personals und sperrt sie, wenn Mitarbeitende ausscheiden.</li>
        <li>Den Newsletter per E-Mail verschickt Stampit nur an Kunden, die eingewilligt und ihre E-Mail-Adresse
          bestätigt haben. Mitteilungen über die Wallet-Karte gehen an alle Kunden, die die Karte gespeichert haben,
          unabhängig von einer Einwilligung. Der Laden ist für den Inhalt seiner Nachrichten verantwortlich und
          dafür, dass sie rechtmäßig sind.</li>
      </ol>

      <h2>§ 6 Kontrollrechte</h2>
      <ol>
        <li>Stampit weist die Einhaltung dieses Vertrags auf Anfrage nach, in der Regel durch diese Unterlagen,
          die Beschreibung der Maßnahmen in Anlage 1 und Auskünfte per E-Mail.</li>
        <li>Reicht das nicht aus, kann der Laden nach Ankündigung von mindestens 14 Tagen einmal im Jahr eine
          Prüfung durchführen oder durch einen zur Vertraulichkeit verpflichteten Dritten durchführen lassen, im
          Umfang, der für die Verarbeitung nach diesem Vertrag erforderlich ist.</li>
      </ol>

      <h2>§ 7 Unterauftragsverarbeiter</h2>
      <ol>
        <li>Der Laden stimmt dem Einsatz der folgenden Unterauftragsverarbeiter zu:</li>
      </ol>
      <UavTabelle />
      <ol start="2">
        <li>Stampit verpflichtet Unterauftragsverarbeiter vertraglich auf ein Schutzniveau, das diesem Vertrag
          entspricht. Die Tabelle nennt für jeden Dienst, wo er die Daten verarbeitet und auf welcher Grundlage Daten
          in ein Land außerhalb der EU gehen (EU-US Data Privacy Framework, Angemessenheitsbeschluss oder
          EU-Standardvertragsklauseln). Mit diesem Vertrag weist der Laden Stampit an, die Daten dafür an diese
          Dienste zu übermitteln.</li>
        <li>Stampit informiert den Laden über geplante Änderungen (neue oder ausgetauschte Dienste) per E-Mail
          mindestens 30 Tage im Voraus. Der Laden kann aus wichtigem Grund widersprechen; kommt keine Einigung
          zustande, darf er den Nutzungsvertrag zum Zeitpunkt der Änderung kündigen.</li>
      </ol>

      <h2>§ 8 Löschung und Rückgabe</h2>
      <ol>
        <li>Nach Ende des Nutzungsvertrags hält Stampit die Daten 30 Tage zum Export bereit. Danach löscht Stampit
          innerhalb von 7 Tagen alle Kundendaten des Ladens, soweit keine gesetzlichen Aufbewahrungspflichten
          entgegenstehen. Den Export („Alle Daten herunterladen“, eine ZIP-Datei mit CSV- und JSON-Dateien) startet
          der Laden selbst im Profil der App, auch während einer Sperre wegen offener Zahlung und bis zur
          Löschung.</li>
        <li>Abweichend davon weist der Laden Stampit an, die Seriennummer jeder Karte, einen Prüfwert ihres
          Zugangsschlüssels, die Sprache, die Namen von Laden und Karte sowie die Geräte- und Push-Kennung von Apple
          bis zu 90 Tage länger zu speichern. Stampit nutzt diese Angaben nur dazu, die Karten auf den Geräten als
          ungültig anzuzeigen, und löscht sie danach. Dasselbe gilt nach dem Löschen eines einzelnen Kunden, dann
          für bis zu 30 Tage.</li>
        <li>Haben Kunden beim Laden noch Guthaben, auch abgelaufenes, oder gibt es nicht abgeholte Gutscheine, weist der
          Laden Stampit an, seine Daten abweichend von Absatz 1 weiter zu speichern, bis kein Guthaben mehr offen ist.
          Verlangt der Laden die Löschung trotzdem, führt Stampit sie von Hand aus.</li>
        <li>Wallet-Karten der Kunden werden mit der Löschung ungültig. Der Kunde entfernt sie selbst aus seinem Wallet.</li>
        <li>Stampit bestätigt die Löschung auf Anfrage in Textform.</li>
      </ol>

      <h2>§ 9 Haftung, Schlussbestimmungen</h2>
      <ol>
        <li>Für die Haftung gilt Art. 82 DSGVO. Im Übrigen gelten die Haftungsregeln des Nutzungsvertrags.</li>
        <li>Änderungen dieses Vertrags bedürfen der Textform. Es gilt deutsches Recht. Sollte eine Bestimmung
          unwirksam sein, bleibt der Vertrag im Übrigen wirksam.</li>
      </ol>

      <h2>Anlage 1: Technische und organisatorische Maßnahmen</h2>
      <h3>Zugang und Zutritt</h3>
      <ul>
        <li>Betrieb in Rechenzentren von Render in {SERVER_REGION} mit Zutrittskontrolle durch den
          Anbieter; kein eigener Serverraum.</li>
        <li>Zugang zur Verwaltung nur für den Betreiber mit eigenem Zugang; Zugang der Läden mit E-Mail und
          Passwort (nur als Hash gespeichert); Zugänge des Personals über Einmal-Codes mit Rollen (Aushilfe,
          Mitarbeiter, Tablet), die der Laden jederzeit sperren kann.</li>
        <li>Schnittstellen-Schlüssel werden nur als Hash gespeichert; Webhook-Aufrufe sind signiert.</li>
        <li>Den Export aller Daten kann nur der Inhaber des Ladens starten, nicht Filialen, Geräte des Personals oder
          der Support-Zugang von Stampit. Passwörter und Schlüssel stehen nicht in der Datei.</li>
      </ul>
      <h3>Übertragung und Speicherung</h3>
      <ul>
        <li>Verschlüsselte Übertragung (TLS) für Website, App, Wallet-Dienste und zur Datenbank.</li>
        <li>Trennung der Daten je Laden über Kennungen; jeder Zugriff prüft die Zugehörigkeit zum Laden.</li>
        <li>Offene Endpunkte (Anmeldung, Formulare, Demo) sind gegen Massenanfragen gedrosselt; Formulare haben
          einen Schutz gegen automatisierte Eingaben.</li>
      </ul>
      <h3>Integrität und Verfügbarkeit</h3>
      <ul>
        <li>Datenbank und Anwendung werden von Render betrieben und überwacht; Software-Änderungen durchlaufen
          automatisierte Tests, bevor sie live gehen.</li>
        <li>Protokollierung von Stempeln, Prämien und Nachrichten mit Zeitpunkt.</li>
      </ul>
      <h3>Datenschutz durch Technik</h3>
      <ul>
        <li>Datensparsamkeit: Geburtstag und Telefonnummer nur, wenn der Laden sie einschaltet; keine Zahlungsdaten,
          kein Kundenstandort.</li>
        <li>Newsletter nur mit Einwilligung und bestätigter E-Mail-Adresse (Double-Opt-In); die Karte selbst gibt es
          sofort. Lösch-Link in der Bestätigungs-Mail und in jedem Newsletter.</li>
        <li>Löschung eines Kunden entfernt seine Karte mit Stempelstand, Guthaben, Einwilligungen, Geburtstag und Telefonnummer
          sofort, Name und E-Mail-Adresse, sobald er bei keinem Laden mehr eine Karte hat. Was befristet bleibt, steht
          in der <Link to="/datenschutz">Datenschutzerklärung</Link> unter Punkt 4.</li>
      </ul>

      <h2>Anlage 2: Weisungsberechtigte und Ansprechpartner</h2>
      <p>Für den Laden: der Inhaber oder von ihm benannte Personen mit Zugang zum Konto des Ladens.<br />
        Für Stampit: {BETREIBER.inhaber}, {BETREIBER.email}.</p>

      <div className="lp-recht-aktionen">
        <button type="button" className="lp-btn lp-btn--primary" onClick={() => window.print()}>Drucken oder als PDF speichern</button>
      </div>
      <p className="lp-recht-meta">Stand: {STAND_AVV}</p>
    </RechtSeite>
  )
}
