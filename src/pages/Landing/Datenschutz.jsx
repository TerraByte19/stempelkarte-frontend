import { Link } from 'react-router-dom'
import RechtSeite, { UavTabelle } from './RechtSeite'
import { BETREIBER, KUNDENDATEN, SERVER_REGION, STAND_DATENSCHUTZ } from './rechtliches'

/**
 * /datenschutz: Datenschutzerklaerung fuer drei Gruppen - Besucher der
 * Website, Laeden (Nutzer der App) und Kunden der Laeden (Stempelkarte).
 * Rechtsgrundlagen nach DSGVO, Stand in rechtliches.js.
 */
export default function Datenschutz() {
  return (
    <RechtSeite titel="Datenschutzerklärung"
                beschreibung="Welche Daten wir verarbeiten, wofür, wie lange, und welche Rechte du hast. Für Besucher der Website, für Läden und für Kunden mit einer Stempelkarte.">

      <h2>1. Verantwortlicher</h2>
      <p>{BETREIBER.marke}, Inhaber {BETREIBER.inhaber}{BETREIBER.strasse ? `, ${BETREIBER.adresszusatz}, ${BETREIBER.strasse}, ${BETREIBER.plzOrt}` : ''},
        E-Mail <a href={`mailto:${BETREIBER.email}`}>{BETREIBER.email}</a>. Ein Datenschutzbeauftragter ist
        nicht bestellt, weil die gesetzlichen Voraussetzungen dafür nicht vorliegen.</p>

      <h2>2. Besucher der Website</h2>
      <h3>Aufruf der Seiten</h3>
      <p>Die Website wird von Vercel Inc. ausgeliefert. Beim Aufruf verarbeitet Vercel technisch notwendige
        Daten (IP-Adresse, Zeitpunkt, aufgerufene Seite, Browser) in Server-Protokollen, um die Seite
        auszuliefern und Angriffe abzuwehren. Rechtsgrundlage: Art. 6 Abs. 1 lit. f DSGVO (berechtigtes
        Interesse an einem sicheren Betrieb).</p>
      <h3>Keine Cookies zur Nachverfolgung, keine Analyse-Dienste</h3>
      <p>Wir setzen keine Werbe- oder Analyse-Dienste ein. Die Website merkt sich im Browser nur deine gewählte
        Sprache (Local Storage). Das ist technisch notwendig und erfordert keine Einwilligung.</p>
      <h3>Schriftarten</h3>
      <p>Die Schriftarten der Website liefern wir selbst aus. Es wird keine Verbindung zu Google Fonts oder
        anderen Schriftdiensten aufgebaut.</p>
      <h3>Gratis-Tool „Bewertungslink“</h3>
      <p>Gibst du dort den Namen eines Ladens ein, schickt unser Server diese Eingabe an Google Places
        (Google Ireland Ltd.), um den Laden zu finden. Deine IP-Adresse geht dabei nicht an Google. Die
        Eingabe speichern wir bis zu 24 Stunden im Arbeitsspeicher, um wiederholte Suchen zu beschleunigen;
        sie ist keiner Person zugeordnet. Rechtsgrundlage: Art. 6 Abs. 1 lit. b DSGVO (du nutzt das Tool).</p>
      <h3>Kontakt-, Einrichtungs- und Terminformular</h3>
      <p>Füllst du ein Formular aus, speichern wir die eingegebenen Daten (Name, Laden, E-Mail, Telefon,
        Nachricht, bei Terminen Wunschtag, Uhrzeit, Art und Adresse), um dir zu antworten und den Termin zu
        vereinbaren. Rechtsgrundlage: Art. 6 Abs. 1 lit. b DSGVO (Anbahnung eines Vertrags). Zum Schutz vor
        Missbrauch begrenzen wir die Anzahl der Anfragen je IP-Adresse; die IP-Adresse wird dafür nur kurz im
        Arbeitsspeicher gehalten. Wir löschen Anfragen, sobald sie erledigt sind, spätestens nach zwölf Monaten.</p>
      <h3>Demo-Karte</h3>
      <p>Auf der Demo-Seite kannst du eine Beispielkarte in dein Wallet legen. Dafür gelten die Regeln unter
        Punkt 4, der „Laden“ ist dabei unsere eigene Demo. Demo-Daten löschen wir auf Wunsch sofort.</p>

      <h2>3. Läden (Nutzer der App)</h2>
      <p>Legt ein Laden ein Konto an, verarbeiten wir: E-Mail-Adresse, Name des Ladens, Passwort (nur als Hash),
        Einstellungen und Gestaltung der Karten, den Standort des Ladens (für die Mitteilung in der Nähe),
        Zugänge des Teams mit Namen und Rolle, das Protokoll der Stempel und Prämien, Tarif und Testphase sowie
        Rechnungsdaten. Rechtsgrundlage: Art. 6 Abs. 1 lit. b DSGVO (Vertrag).</p>
      <p>Beim Scannen prüft die App den Standort des Geräts, mit dem gescannt wird, um Stempel außerhalb des
        Ladens zu erkennen (Art. 6 Abs. 1 lit. f DSGVO, Schutz vor Missbrauch). Der Standort wird nur verglichen und
        nicht gespeichert. Hat dein Laden mehrere Standorte, speichern wir beim Stempel nur, an welchem davon gescannt
        wurde. Lehnen wir einen Scan ab, weil das Gerät zu weit weg ist oder keinen Standort schickt, bekommt das
        Personal eine Meldung; seit dem 11. Dezember 2026 speichern wir dazu nichts mehr. Ältere Einträge über
        abgelehnte Scans enthalten den Zeitpunkt, den Namen des Zugangs und, falls vorhanden, den Standort des Geräts
        mit der Entfernung zum Laden. Hinweise zur Testphase, zur Zahlung und zum Konto schicken wir per E-Mail über
        Brevo.</p>
      <p>Bilder, die du hochlädst (Logo, Hintergrund, eigenes Stempel-Symbol, Bilder für Newsletter), speichern wir
        beim Bilderdienst Cloudinary. Rechtsgrundlage: Art. 6 Abs. 1 lit. b DSGVO (Vertrag).</p>
      <p>Gibst du uns die Adresse deines Ladens oder einer Filiale, damit wir den Ort auf der Karte finden, schickt
        unser Server nur diese Adresse an den Suchdienst Nominatim von OpenStreetMap. Dein Name, deine IP-Adresse und
        Daten deiner Kunden gehen nicht mit. Rechtsgrundlage: Art. 6 Abs. 1 lit. b DSGVO (Vertrag).</p>
      <p>Für Läden gibt es die App „Stampit Business“ für iPhone und Android. Sie nutzt die Kamera nur zum Scannen
        der QR-Codes auf den Karten; Bilder werden dabei weder gespeichert noch übertragen. Den Standort des Geräts
        fragt sie beim Scannen ab (wie oben beschrieben) und wenn du den Ort deines Ladens festlegst. In deinen Fotos
        speichert sie nur, was du selbst über „Teilen“ sicherst (QR-Code, Aufkleber). Die App enthält kein Werbe-Tracking
        und keine Werbung. Dein Konto löschst du selbst unter Profil › Konto löschen
        (siehe <Link to="/konto-loeschen">Konto löschen</Link>); die Daten löschen wir dann nach 30 Tagen.</p>
      <p>Den QR-Code erkennt in der App der Baustein „ML Kit“ von Google direkt auf dem Gerät. ML Kit verbindet sich
        dabei mit Servern von Google, auch in den USA, und schickt technische Angaben: unter anderem Hersteller und
        Modell des Geräts, Version des Betriebssystems, Kennung und Version der App, eine Kennung der Installation,
        Einstellungen des Scanners, Art des Ereignisses, Dauer der Erkennung und Fehlercodes. Google sieht dabei auch
        die IP-Adresse. Google nutzt die Angaben nach eigener Auskunft zur Fehlersuche, zur Auswertung der Nutzung
        und zur Verbesserung von ML Kit. Kamerabilder und der Inhalt der QR-Codes werden laut Google nicht übertragen.
        Rechtsgrundlage: Art. 6 Abs. 1 lit. f DSGVO (ein zuverlässiger Scanner).</p>
      <p>Scannst du im Browser statt in der App, liest die Website den QR-Code direkt auf deinem Gerät aus. Auch dabei
        werden keine Kamerabilder gespeichert oder übertragen; an unseren Server geht nur der Inhalt des QR-Codes.</p>
      <h3>Selbst-Stempeln am Tablet</h3>
      <p>Du kannst ein Tablet so einrichten, dass Kunden ihre Karte selbst vor die Kamera halten. Die Kamera läuft
        dann dauerhaft. Den QR-Code liest das Tablet selbst aus, im Browser wie oben beschrieben, in der App mit ML Kit.
        Kamerabilder werden weder gespeichert noch übertragen; an unseren Server gehen nur der Inhalt des QR-Codes und,
        wie beim Scannen durch das Personal, der Standort des Tablets zum Vergleich (siehe oben). Wir speichern den
        Stempel wie jeden anderen, mit Zeitpunkt und Namen des Zugangs. Daraus ergibt sich die Wartezeit bis zum
        nächsten Stempel, die du einstellst. Rechtsgrundlage: Art. 6 Abs. 1 lit. b DSGVO (Vertrag).</p>
      <h3>Zahlung über Stripe</h3>
      <p>Richtest du die Zahlung ein, öffnet sich die Bezahlseite des Zahlungsdienstes Stripe (Sitz in Irland). Von uns
        bekommt Stripe die E-Mail-Adresse, den Namen und die interne Nummer deines Ladens sowie Preis und Laufzeit.
        Rechnungsanschrift, IBAN und, wenn du willst, deine Umsatzsteuer-ID gibst du direkt bei Stripe ein. Die IBAN
        speichern wir nicht. Wir speichern die Kennungen deines Kontos und deines Abos bei Stripe, den Stand der
        Zahlung und zu jeder Zahlung Betrag, Zeitpunkt und Zeitraum. Rechtsgrundlage: Art. 6 Abs. 1 lit. b DSGVO
        (Vertrag).</p>
      <h3>Gratismonat nur einmal</h3>
      <p>Den Gratismonat gibt es je E-Mail-Adresse nur einmal. Damit wir das prüfen können, berechnen wir beim Anlegen
        und beim Löschen eines Ladens aus seiner E-Mail-Adresse mit einem geheimen Schlüssel einen Prüfwert. Ohne
        den Schlüssel lässt sich die Adresse daraus nicht zurückrechnen. In diesem Eintrag stehen nur der Prüfwert, die
        interne Nummer des Ladens und der Zeitpunkt, nicht die E-Mail-Adresse. Wird mit derselben Adresse wieder ein Laden
        angelegt, startet er ohne Gratismonat. Der Eintrag bleibt auch nach dem Löschen des Ladens bestehen. 2 Jahre
        nach dem letzten Ereignis (Laden angelegt oder gelöscht) löschen wir ihn automatisch. Rechtsgrundlage:
        Art. 6 Abs. 1 lit. f DSGVO (Schutz vor Missbrauch des Gratismonats).</p>
      <h3>Löschung nach Vertragsende</h3>
      <p>Kündigst du, löschen wir die Daten deines Ladens 30 Tage nach Ende des Vertrags, soweit keine gesetzlichen
        Aufbewahrungspflichten entgegenstehen. Mindestens 7 Tage vorher kündigen wir dir das per E-Mail an. Löschst du
        dein Konto selbst, löschen wir 30 Tage nach deinem Antrag. Gelöscht werden das Konto, die Karten, die Bilder
        (auch bei Cloudinary), die Zugänge des Teams, die Protokolle der Stempel und Scans und die Daten deiner Kunden
        (Näheres unter Punkt 4). Bestehen bleiben:</p>
      <ul>
        <li>Zahlungsbelege bei uns und bei Stripe, solange das Gesetz ihre Aufbewahrung verlangt,</li>
        <li>der Eintrag zum Gratismonat, wie oben beschrieben,</li>
        <li>das Protokoll unserer eigenen Zugriffe auf dein Konto, als Nachweis: Name und Nummer des Ladens, Zeitpunkt
          und, wenn wir deine Login-Adresse geändert haben, die alte und die neue Adresse,</li>
        <li>interne Hinweise zu Zahlungen mit Name und Nummer des Ladens.</li>
      </ul>

      <h2>4. Kunden der Läden (Stempelkarte im Wallet)</h2>
      <p>Holst du dir bei einem Laden eine Stempelkarte, ist dieser Laden Verantwortlicher für deine Daten. Wir
        verarbeiten sie in seinem Auftrag auf Grundlage eines Auftragsverarbeitungsvertrags
        (<Link to="/avv">AVV</Link>, Art. 28 DSGVO). Gespeichert wird:</p>
      <ul>
        {KUNDENDATEN.map(x => <li key={x}>{x}</li>)}
      </ul>
      <h3>Anmeldung</h3>
      <p>Bei der Anmeldung mit E-Mail schicken wir einen Bestätigungslink; erst nach dem Klick wird die Karte
        aktiv (Double-Opt-In). Bei „Mit Google anmelden“ oder „Mit Apple anmelden“ erhalten wir von Google bzw.
        Apple deine E-Mail-Adresse und deinen Namen; die Adresse gilt dann als bestätigt. Zeigt die Anmeldeseite
        diese Knöpfe, lädt dein Browser sie direkt von Google bzw. Apple. Google und Apple sehen dabei deine
        IP-Adresse, auch wenn du die Knöpfe nicht benutzt. Rechtsgrundlage:
        Art. 6 Abs. 1 lit. b DSGVO (Teilnahme am Treueprogramm des Ladens).</p>
      <h3>Wallet-Karte</h3>
      <p>Die Karte enthält den Namen des Ladens und der Karte, deinen Namen, wie du ihn angegeben hast, den
        Stempelstand, die Prämie, einen QR-Code mit deiner Kartennummer und einen Link zu deiner
        Kartenseite.</p>
      <p><strong>Apple Wallet:</strong> Dein iPhone lädt die Karte direkt von unserem Server. Es meldet bei uns eine
        Gerätekennung und eine Push-Kennung von Apple an. Ändert sich deine Karte, schicken wir über den Push-Dienst
        von Apple ein leeres Signal an diese Push-Kennung; dein iPhone holt die neue Karte dann bei uns. Den Inhalt
        der Karte schicken wir dabei nicht an Apple.</p>
      <p><strong>Google Wallet:</strong> Hier liegt die Karte als Eintrag bei Google. Seit dem 11. Dezember 2026 legen
        wir diesen Eintrag erst an, wenn du auf „Zu Google Wallet“ tippst, und schicken danach jede Änderung an Google.
        Vorher entstand ein Eintrag bei Google schon beim Öffnen der Kartenseite, auch auf einem iPhone. Solche älteren
        Einträge aktualisieren wir derzeit weiter, wenn bei der Karte etwas passiert.</p>
      <p>Entfernst du die Karte aus dem Wallet, bekommst du keine Mitteilungen mehr. Rechtsgrundlage:
        Art. 6 Abs. 1 lit. b DSGVO (Teilnahme am Treueprogramm des Ladens).</p>
      <h3>Cookie für die NFC-Karte im Laden</h3>
      <p>Öffnest du deine Kartenseite im Browser, setzt unser Server ein Cookie mit deiner Kundennummer. Hältst du dein
        Handy später an die NFC-Karte im Laden, erkennt er daran deine Stempelkarte. Das Cookie gilt ein Jahr ab dem
        letzten Öffnen der Kartenseite, je Karte gibt es eins. Wir nutzen es nur dafür, nicht zur Nachverfolgung.</p>
      <h3>Mitteilungen</h3>
      <p>Über die Wallet-Karte kommen Mitteilungen: neuer Stempel, Karte voll, Angebote und Erinnerungen des Ladens,
        eine Nachricht, wenn du länger nicht da warst, ein Geburtstagsgruß (nur wenn du deinen Geburtstag angegeben
        hast), eine Bitte um eine Bewertung bei Google und die Mitteilung in der Nähe des Ladens. Diese Mitteilungen
        hängen nicht an der Einwilligung zum Newsletter; der Abmelde-Link im Newsletter stoppt sie nicht. Ob und wie sie
        angezeigt werden, steuerst du in den Einstellungen deines Handys. Den Standort für die Mitteilung in der Nähe
        ermittelt allein dein Handy; er wird nicht an uns übertragen.</p>
      <h3>E-Mails</h3>
      <p>Per E-Mail über Brevo bekommst du die Bestätigung deiner Anmeldung mit dem Link zu deiner Karte, auf Wunsch die
        Sicherheits-Mail zum Löschen und, nur mit deiner ausdrücklichen Einwilligung, den Newsletter des Ladens
        (Art. 6 Abs. 1 lit. a DSGVO). Den Newsletter bekommst du erst, wenn deine E-Mail-Adresse bestätigt ist. Die
        Einwilligung kannst du in jedem Newsletter widerrufen.</p>
      <h3>Löschen über den Link in der E-Mail</h3>
      <p>Jede E-Mail enthält einen Lösch-Link. Öffnest du ihn und tippst auf den Knopf, schicken wir dir eine
        Sicherheits-Mail. Mit
        deren Link, der 7 Tage gilt, wählst du: nur deine Karte bei diesem Laden löschen oder alle deine Daten bei
        Stampit, also alle Stempelkarten, die du mit dieser E-Mail-Adresse geholt hast, auch bei anderen Läden.
        Gelöscht wird sofort und unwiderruflich. Hast du danach bei keinem Laden mehr eine Karte, löschen wir auch
        deinen Namen und deine E-Mail-Adresse. Löschst du nur bei einem Laden, ersetzen wir in seinem Stempel-Protokoll
        deine Kundennummer durch eine zufällige.</p>
      <h3>Speicherdauer</h3>
      <p>Deine Daten bleiben gespeichert, solange du die Karte nutzt. Löschst du sie über den Lösch-Link, sind sie
        sofort weg. Beendet der Laden seinen Vertrag mit uns, löschen wir sie nach der Frist unter Punkt 3. Hast du mit
        derselben E-Mail-Adresse noch eine Karte bei einem anderen Laden, bleiben die Daten für diese Karte gespeichert.
        Stempel-Protokolle ohne Personenbezug können für Statistiken des Ladens anonymisiert erhalten bleiben.</p>
      <p>Liegt eine gelöschte Karte auf einem iPhone, behalten wir noch eine kurze Zeit die Seriennummer der Karte, einen
        Prüfwert ihres Zugangsschlüssels, die Sprache, die Namen von Laden und Karte sowie die Gerätekennung und die Push-Kennung von Apple.
        So kann das iPhone die Karte als ungültig anzeigen. Dein Name, deine E-Mail-Adresse und deine Stempel sind dann
        schon gelöscht. Diesen Rest löschen wir automatisch: 30 Tage, nachdem du deine Daten gelöscht hast, oder
        90 Tage, nachdem die Daten des Ladens gelöscht wurden.</p>
      <p>Einen Eintrag bei Google Wallet kann man bei Google nicht löschen. Wird eine Karte gelöscht, leeren wir ihn
        deshalb sofort: Name, Kartennummer, Stempelstand, QR-Code, Link und Mitteilungen werden entfernt, und Google
        Wallet zeigt die Karte als abgelaufen an. Klappt das nicht gleich, versuchen wir es automatisch wieder.</p>

      <h2>5. Empfänger und Unterauftragsverarbeiter</h2>
      <p>Server und Datenbank stehen bei Render{SERVER_REGION ? ` im Rechenzentrum ${SERVER_REGION}` : ' in einem Rechenzentrum in Oregon (USA)'}.
        Die Website liefert Vercel aus. Folgende Dienste verarbeiten Daten in unserem Auftrag:</p>
      <UavTabelle />
      <p>Für Läden kommen Stripe (Zahlung) und Nominatim von OpenStreetMap (Suche nach der Adresse) dazu, siehe Punkt 3.
        Daten von Kunden mit einer Stempelkarte gehen nicht an diese beiden Dienste.</p>
      <p>Soweit Dienste Daten in den USA oder in Israel verarbeiten, geschieht das auf Grundlage von
        EU-Standardvertragsklauseln (Art. 46 Abs. 2 lit. c DSGVO), bei zertifizierten Anbietern zusätzlich
        auf Grundlage des EU-US Data Privacy Framework; für Israel liegt ein Angemessenheitsbeschluss der
        EU-Kommission vor.</p>

      <h2>6. Deine Rechte</h2>
      <p>Du hast das Recht auf Auskunft (Art. 15 DSGVO), Berichtigung (Art. 16), Löschung (Art. 17),
        Einschränkung der Verarbeitung (Art. 18), Datenübertragbarkeit (Art. 20) und Widerspruch gegen
        Verarbeitungen auf Grundlage berechtigter Interessen (Art. 21). Eine erteilte Einwilligung kannst du
        jederzeit mit Wirkung für die Zukunft widerrufen. Schreib dafür an
        <a href={`mailto:${BETREIBER.email}`}> {BETREIBER.email}</a>; bei Daten einer Stempelkarte kannst du
        dich auch an den Laden wenden.</p>
      <p>Du kannst dich bei einer Datenschutz-Aufsichtsbehörde beschweren, zum Beispiel bei der Berliner
        Beauftragten für Datenschutz und Informationsfreiheit, Alt-Moabit 59-61, 10555 Berlin.</p>

      <h2>7. Sicherheit</h2>
      <p>Alle Verbindungen sind verschlüsselt (TLS). Passwörter und Schnittstellen-Schlüssel speichern wir nur
        als Hash. Zugriffe des Personals laufen über getrennte Zugänge mit Rollen; Prämien einlösen, Karten
        zurücksetzen und Nachrichten verschicken ist nur mit dem Konto des Ladens möglich.</p>

      <h2>8. Änderungen</h2>
      <p>Wir passen diese Erklärung an, wenn sich der Dienst oder die Rechtslage ändert. Es gilt die hier
        veröffentlichte Fassung.</p>
      <p className="lp-recht-meta">Stand: {STAND_DATENSCHUTZ}. Siehe auch <Link to="/vertrauen">Vertrauen und Datenschutz
        für Läden</Link>.</p>
    </RechtSeite>
  )
}
