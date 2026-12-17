import { Link } from 'react-router-dom'
import RechtSeite, { UavTabelle } from './RechtSeite'
import { BETREIBER, KUNDENDATEN, SERVER_REGION, STAND_DATENSCHUTZ } from './rechtliches'
import { zustimmungScharf } from '../../lib/agb'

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
      <p>Wir setzen keine Werbe- oder Analyse-Dienste ein. Die Website merkt sich im Browser deine gewählte Sprache
        (Local Storage). In der App für Läden und im Browser des Personals speichern wir dort außerdem die Anmeldung,
        den gewählten Laden und Einstellungen des Geräts (zum Beispiel die Kamera am Tablet). Was wir im Browser oder
        als Cookie speichern, ist für den Dienst, den du nutzt, unbedingt erforderlich (§ 25 Abs. 2 Nr. 2 TDDDG) und
        braucht deshalb keine Einwilligung. Rechtsgrundlage für die Daten selbst: Art. 6 Abs. 1 lit. b DSGVO.</p>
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
        Arbeitsspeicher gehalten. Erledigte Anfragen löschen wir von Hand; spätestens zwölf Monate nach
        dem Eingang löschen wir sie automatisch.</p>
      <h3>Demo-Karte</h3>
      <p>Auf der Demo-Seite kannst du eine Beispielkarte in dein Wallet legen. Dafür gelten die Regeln unter
        Punkt 4, der „Laden“ ist dabei unsere eigene Demo. Demo-Daten löschen wir auf Wunsch sofort.</p>

      <h2>3. Läden (Nutzer der App)</h2>
      <p>Legt ein Laden ein Konto an, verarbeiten wir: E-Mail-Adresse, Name des Ladens, Passwort (nur als Hash),
        Einstellungen und Gestaltung der Karten, den Standort des Ladens (für die Mitteilung in der Nähe),
        Zugänge des Teams mit Namen und Rolle, das Protokoll der Stempel und Prämien, Tarif und Testphase sowie
        Rechnungsdaten. Rechtsgrundlage: Art. 6 Abs. 1 lit. b DSGVO (Vertrag).</p>
      <p>Damit niemand Passwörter durchprobieren kann, zählen wir die Anmeldeversuche je IP-Adresse (bei IPv6 je Netz)
        und je eingegebener E-Mail-Adresse oder eingegebenem Benutzernamen. Ein Zähler gilt 10 Minuten, der für alle
        Versuche auf dasselbe Konto bis eine Stunde nach dem letzten Versuch. Stimmt das Passwort, merken wir uns zum
        Konto auch die IP-Adresse oder das Netz und den Zeitpunkt der Anmeldung. So musst du dort nicht warten, wenn
        jemand anderes dein Passwort zu erraten versucht. Das gilt höchstens 30 Tage nach der letzten erfolgreichen
        Anmeldung von dort. Bekommt das Konto ein neues Passwort, löschen wir diese Adressen sofort. Das alles steht
        nur im Arbeitsspeicher unseres Servers, nicht in der Datenbank. Abgelaufene Zähler und Adressen löschen wir
        alle 15 Minuten, beim nächsten Neustart des Servers ist alles weg. Sind es zu viele Versuche, kann die IP-Adresse oder das Netz
        im Protokoll unseres Servers stehen, ohne E-Mail-Adresse und Benutzernamen. Rechtsgrundlage: Art. 6 Abs. 1
        lit. f DSGVO (Schutz vor Missbrauch).</p>
      <p>Beim Scannen schickt das Gerät, mit dem gescannt wird, seinen Standort an unseren Server. So erkennen wir
        Stempel außerhalb des Ladens (Art. 6 Abs. 1 lit. f DSGVO, Schutz vor Missbrauch). Der Standort wird nur
        verglichen und nicht gespeichert. Hat dein Laden mehrere Standorte, speichern wir beim Stempel nur, an welchem
        davon gescannt wurde. Lehnen wir einen Scan ab, weil das Gerät zu weit weg ist oder keinen Standort schickt,
        bekommt das Personal eine Meldung. Seit dem 11. Dezember 2026 legen wir dazu keinen Eintrag mehr an; im
        technischen Protokoll des Servers steht nur kurz, dass bei deinem Laden ein Scan abgelehnt wurde, ohne
        Standort. Ältere Einträge über abgelehnte Scans haben wir gelöscht.</p>
      <p>Hinweise zur Testphase, zur Zahlung und zum Konto schicken wir per E-Mail über Brevo.</p>
      <p>Bilder, die du hochlädst (Logo, Hintergrund, eigenes Stempel-Symbol, Bilder für Newsletter), speichern wir
        beim Bilderdienst Cloudinary. Rechtsgrundlage: Art. 6 Abs. 1 lit. b DSGVO (Vertrag).</p>
      <p>Gibst du uns die Adresse deines Ladens oder einer Filiale, damit wir den Ort auf der Karte finden, schickt
        unser Server nur diese Adresse an den Suchdienst Nominatim der OpenStreetMap Foundation, Cambridge, Vereinigtes
        Königreich. Dein Name, deine IP-Adresse und Daten deiner Kunden gehen nicht mit. Für das Vereinigte Königreich
        besteht ein Angemessenheitsbeschluss der EU-Kommission. Rechtsgrundlage: Art. 6 Abs. 1 lit. b DSGVO (Vertrag).
        Kartendaten © OpenStreetMap-Mitwirkende.</p>
      <p>Für Läden gibt es die App „Stampit Business“ für iPhone und Android. Sie nutzt die Kamera nur zum Scannen
        der QR-Codes auf den Karten; Bilder werden dabei weder gespeichert noch übertragen. Den Standort des Geräts
        fragt sie beim Scannen ab (wie oben beschrieben) und wenn du den Ort deines Ladens festlegst. In deinen Fotos
        speichert sie nur, was du selbst über „Teilen“ sicherst (QR-Code, Aufkleber). Die App enthält kein Werbe-Tracking
        und keine Werbung. Dein Konto löschst du selbst unter Profil › Konto löschen
        (siehe <Link to="/konto-loeschen">Konto löschen</Link>); die Daten löschen wir dann nach 30 Tagen
        (Ausnahme bei offenem Guthaben deiner Kunden: Punkt 3).</p>
      <p>Den QR-Code erkennt in der App der Baustein „ML Kit“ von Google direkt auf dem Gerät. ML Kit verbindet sich
        dabei mit Servern von Google, auch in den USA, und schickt technische Angaben: unter anderem Hersteller und
        Modell des Geräts, Version des Betriebssystems, Kennung und Version der App, eine Kennung der Installation,
        Einstellungen des Scanners, Art des Ereignisses, Dauer der Erkennung und Fehlercodes. Google sieht dabei auch
        die IP-Adresse. Google nutzt die Angaben nach eigener Auskunft zur Fehlersuche, zur Auswertung der Nutzung
        und zur Verbesserung von ML Kit. Kamerabilder und der Inhalt der QR-Codes werden laut Google nicht übertragen.
        Rechtsgrundlage: Art. 6 Abs. 1 lit. f DSGVO (ein zuverlässiger Scanner).</p>
      <p>Scannst du im Browser statt in der App, liest die Website den QR-Code direkt auf deinem Gerät aus. Auch dabei
        werden keine Kamerabilder gespeichert oder übertragen; an unseren Server gehen nur der Inhalt des QR-Codes und
        der Standort des Geräts (siehe oben).</p>
      <p>Von November bis Anfang Dezember 2026 hat der Scanner im Browser beim Scannen durch das Personal mitgemessen,
        wie schnell zwei Scanner den Code erkennen. So konnten wir den zuverlässigsten Scanner wählen. Inzwischen ist
        die Messung abgeschaltet. Aus dieser Zeit gespeichert sind: dein Laden, der Name des Zugangs, Art und
        Browserkennung des Geräts, welche zwei Scanner verglichen wurden und welcher eingestellt war, wie das Gerät gehalten wurde, die Größe des
        Kamerabilds, ob die Seite als App auf dem Startbildschirm installiert war, die gemessenen Zeiten und der
        Zeitpunkt. Kamerabilder und Daten deiner Kunden sind nicht dabei. Rechtsgrundlage: Art. 6 Abs. 1 lit. f DSGVO (ein zuverlässiger
        Scanner). Diese Messungen löschen wir nach sechs Monaten automatisch.</p>
      <h3>Selbst-Stempeln am Tablet</h3>
      <p>Du kannst ein Tablet so einrichten, dass Kunden ihre Karte selbst vor die Kamera halten. Die Kamera läuft
        dann dauerhaft. Den QR-Code liest das Tablet selbst aus, im Browser wie oben beschrieben, in der App mit ML Kit.
        Kamerabilder werden weder gespeichert noch übertragen; an unseren Server gehen der Inhalt des QR-Codes und,
        wie beim Scannen durch das Personal, der Standort des Tablets zum Vergleich (siehe oben). Wir speichern den
        Stempel wie jeden anderen, mit Zeitpunkt und Namen des Zugangs. Daraus ergibt sich die Wartezeit bis zum
        nächsten Stempel, die du einstellst. Rechtsgrundlage: Art. 6 Abs. 1 lit. b DSGVO (Vertrag).</p>
      <h3>Guthabenkarten und Gutscheine</h3>
      <p>Wenn du Guthabenkarten anbietest, speichern wir zu jeder Aufladung, Abbuchung und Rücknahme und zu jedem
        Gutschein auch den Namen und eine Nummer des Geräts oder Zugangs und, bei mehreren Standorten, den Standort. Welche Daten deiner
        Kunden dazukommen, steht unter Punkt 4. Das Geld nimmst du selbst an der Kasse entgegen, wir führen nur den
        Stand. Rechtsgrundlage: Art. 6 Abs. 1 lit. b DSGVO (Vertrag).</p>
      <p>Guthaben buchen (aufladen, abbuchen, zurücknehmen, Gutscheine verkaufen, stornieren oder neu ausstellen, die
        Kartenseite zeigen) geht am Scanner nur im Laden. Dafür schickt das Gerät bei jedem dieser Schritte seinen Standort mit, und wir vergleichen ihn wie beim Stempeln mit
        dem Standort deines Ladens und deiner Filialen (siehe oben): nur verglichen, nicht gespeichert. Ist für deinen
        Laden kein Standort hinterlegt, lässt sich am Scanner kein Guthaben buchen. Rechtsgrundlage: Art. 6 Abs. 1
        lit. f DSGVO (Schutz vor Missbrauch, damit niemand außerhalb des Ladens Guthaben erzeugt).</p>
      <p>Wir schicken dir höchstens eine E-Mail am Tag, wenn es am Vortag Rücknahmen, neue Gutschein-Codes, am
        Gerät gezeigte oder ersetzte Karten gab oder alle Geräte abgemeldet wurden: mit dem Zeitraum und je Gerät dem
        Namen, der Anzahl und, außer bei gezeigten Karten und beim Abmelden, der Summe. Dieselben Zahlen siehst du für die letzten sieben Tage im Dashboard. Daten deiner Kunden
        stehen in keiner dieser E-Mails.</p>
      <p>Damit du nachsehen kannst, wer was gemacht hat, speichern wir einen Verlauf: jeden neuen Code für einen
        Gutschein und jede Karte, die am Gerät als QR-Code gezeigt wurde, mit Zeitpunkt, Gerät, Betrag und Nummer.
        Änderungen der früheren Tagesgrenzen (bis 17. Dezember 2026) bleiben dort mit altem und neuem Betrag stehen;
        neue kommen nicht mehr dazu. Meldest du alle Geräte auf einmal ab, stehen dort der Zeitpunkt und die
        Anzahl. Ersetzt du eine Guthabenkarte, speichern wir die alte und die neue Kartennummer, das Guthaben zu dieser
        Zeit und den Zeitpunkt.</p>
      <p>Der Scanner merkt sich dafür auf dem Gerät (Local Storage): eine Buchung mit Kartennummer, Betrag und einem
        Wiederhol-Schlüssel, bis unser Server sie klar beantwortet hat, damit nach einem Netzfehler nichts doppelt
        gebucht wird; und den zuletzt verkauften, noch nicht abgeholten Gutschein mit Nummer und Betrag. Namen von
        Kunden und der Code zum Bezahlen stehen dort nicht.</p>
      <p>Im Daten-Export stehen die Guthabenstände, Buchungen, Gutscheine und der Verlauf. Nutzt du den Webhook, schicken wir auch
        Buchungen, Gutscheine und das Ersetzen einer Karte an die Adresse, die du einträgst. Name und Nachricht aus einem Geschenk sind in beiden
        Fällen nicht dabei.</p>
      <h3>Daten exportieren</h3>
      <p>Im Profil kannst du alle Daten deines Ladens als ZIP-Datei herunterladen („Alle Daten herunterladen“), zum
        Sichern oder für den Wechsel zu einem anderen Anbieter. Das kann nur der Inhaber des Ladens. In unserem
        Server-Protokoll halten wir dazu nur die Nummer des Ladens, den Zeitpunkt und Zahlen fest (zum Beispiel wie
        viele Kundenkarten die Datei enthält). Die Kundenliste gibt es auch als CSV-Datei. Daten deiner Kunden kannst
        du außerdem über eine Schnittstelle (Webhook, API) an dein eigenes System übertragen. Über den Webhook schicken wir zum Beispiel bei einer neuen Anmeldung Name und
        E-Mail-Adresse des Kunden an die Adresse, die du einträgst. Was du so überträgst, liegt danach auch bei dir.</p>
      <h3>Zahlung über Stripe</h3>
      <p>Richtest du die Zahlung ein, öffnet sich die Bezahlseite des Zahlungsdienstes Stripe. Zahlungen per
        SEPA-Lastschrift wickelt Stripe Payments Europe, Limited, Dublin, Irland, ab. Von uns
        bekommt Stripe die E-Mail-Adresse, den Namen und die interne Nummer deines Ladens sowie Preis und Laufzeit.
        Rechnungsanschrift, IBAN und, wenn du willst, deine Umsatzsteuer-ID gibst du direkt bei Stripe ein. Die IBAN
        speichern wir nicht. Wir speichern die Kennungen deines Kontos und deines Abos bei Stripe, den Stand der
        Zahlung und zu jeder Zahlung Betrag, Zeitpunkt und Zeitraum. Rechtsgrundlage: Art. 6 Abs. 1 lit. b DSGVO
        (Vertrag).</p>
      <p>Stripe verarbeitet die Zahlungsdaten teils in unserem Auftrag, teils als eigener Verantwortlicher, zum Beispiel
        zur Betrugsabwehr und für gesetzliche Prüfpflichten. Dabei gehen Daten auch an Stripe, LLC in den USA. Stripe,
        LLC ist nach dem EU-US Data Privacy Framework zertifiziert (Angemessenheitsbeschluss vom 10. Juli 2023). Mehr
        unter <a href="https://stripe.com/de/privacy" target="_blank" rel="noopener noreferrer">stripe.com/de/privacy</a>.</p>
      <h3>Gratismonat nur einmal</h3>
      <p>Den Gratismonat gibt es je E-Mail-Adresse nur einmal. Damit wir das prüfen können, berechnen wir beim Anlegen
        und beim Löschen eines Ladens aus seiner E-Mail-Adresse mit einem geheimen Schlüssel einen Prüfwert. Ohne
        den Schlüssel lässt sich die Adresse daraus nicht zurückrechnen. In diesem Eintrag stehen nur der Prüfwert, die
        interne Nummer des Ladens und der Zeitpunkt, nicht die E-Mail-Adresse. Wird mit derselben Adresse wieder ein Laden
        angelegt, startet er ohne Gratismonat. Der Eintrag bleibt auch nach dem Löschen des Ladens bestehen. 2 Jahre
        nach dem letzten Ereignis (Laden angelegt oder gelöscht) löschen wir ihn automatisch. Rechtsgrundlage:
        Art. 6 Abs. 1 lit. f DSGVO (Schutz vor Missbrauch des Gratismonats). Du kannst dieser Speicherung aus Gründen
        widersprechen, die sich aus deiner besonderen Situation ergeben (Art. 21 DSGVO).</p>
      {/* Den Haken und damit den Nachweis gibt es erst, wenn die Zustimmung scharf ist. */}
      {zustimmungScharf() && <>
      <h3>Zustimmung zu AGB und AVV</h3>
      <p>Den AGB und dem Vertrag zur Auftragsverarbeitung (AVV) stimmst du per Häkchen zu, bei der Anmeldung oder,
        wenn du schon Kunde bist, nach dem Login. Als Nachweis speichern wir dazu: die Nummer deines Ladens, die
        E-Mail-Adresse, mit der du zugestimmt hast, Inhaber und Anschrift des Ladens (soweit schon angegeben), die
        Sprache, die Fassung von AGB und AVV, den genauen Text des Häkchens, ob du bei der Anmeldung oder nach dem
        Login zugestimmt hast, deine Bestätigung, dass du als Unternehmer handelst, und den
        Zeitpunkt. Zweck ist der Nachweis des Vertragsschlusses. Rechtsgrundlage: Art. 6 Abs. 1 lit. b DSGVO
        (Vertrag) und Art. 6 Abs. 1 lit. f DSGVO (berechtigtes Interesse, den Vertragsschluss belegen zu können).
        Der Nachweis bleibt, solange dein Laden besteht, auch wenn du später einer neuen Fassung zustimmst. Wird dein
        Laden gelöscht, löschen wir den Nachweis automatisch mit Ablauf des dritten Kalenderjahres nach der Löschung
        deines Ladens (§§ 195, 199 BGB).</p>
      </>}
      <h3>Löschung nach Vertragsende</h3>
      <p>Kündigst du, löschen wir die Daten deines Ladens 30 Tage nach Ende des Vertrags, soweit keine gesetzlichen
        Aufbewahrungspflichten entgegenstehen. Mindestens 7 Tage vorher kündigen wir dir das per E-Mail an. Löschst du
        dein Konto selbst, löschen wir 30 Tage nach deinem Antrag. Gelöscht werden das Konto, die Karten, die Bilder
        (auch bei Cloudinary, soweit sie deinem Laden zugeordnet sind), die Zugänge des Teams, die Protokolle der Stempel und Scans und die Daten deiner Kunden
        (Näheres unter Punkt 4), auch Guthabenstände, Buchungen und Gutscheine.</p>
      <p>Haben deine Kunden bei dir noch Guthaben, auch abgelaufenes, oder gibt es nicht abgeholte Gutscheine, löschen
        wir die Daten deines Ladens nicht automatisch. Wir löschen sie erst, wenn kein Guthaben mehr offen ist, oder von
        Hand, wenn du die Löschung trotzdem verlangst.</p>
      <p>Bestehen bleiben:</p>
      <ul>
        <li>Zahlungsbelege bei uns und bei Stripe, solange das Gesetz ihre Aufbewahrung verlangt,</li>
        <li>der Eintrag zum Gratismonat, wie oben beschrieben,</li>
        {zustimmungScharf() && <li>der Nachweis deiner Zustimmung zu AGB und AVV, wie oben beschrieben, bis zum Ablauf
          des dritten Kalenderjahres nach der Löschung deines Ladens (§§ 195, 199 BGB),</li>}
        <li>das Protokoll unserer eigenen Zugriffe auf dein Konto: Name und Nummer des Ladens, Zeitpunkt und, wenn wir
          deine Login-Adresse geändert haben, die alte und die neue Adresse. Es dient dem Nachweis und der Sicherheit
          (Art. 6 Abs. 1 lit. f DSGVO). Einträge löschen wir nach 12 Monaten automatisch,</li>
        <li>interne Hinweise zu Zahlungen mit Name und Nummer des Ladens. Wir löschen sie nach 12 Monaten
          automatisch,</li>
        <li>ein Vermerk, dass die Daten des Ladens gelöscht wurden, mit der Nummer des Ladens und Zahlen, ohne Namen.</li>
      </ul>

      <h2>4. Kunden der Läden (Stempelkarte im Wallet)</h2>
      <p>Holst du dir bei einem Laden eine Stempelkarte, ist dieser Laden Verantwortlicher für deine Daten. Wir
        verarbeiten sie in seinem Auftrag auf Grundlage eines Auftragsverarbeitungsvertrags
        (<Link to="/avv">AVV</Link>, Art. 28 DSGVO). Gespeichert wird:</p>
      <ul>
        {KUNDENDATEN.map(x => <li key={x}>{x}</li>)}
      </ul>
      <h3>Anmeldung</h3>
      <p>Meldest du dich mit E-Mail an, speichern wir deine Angaben und legen deine Karte sofort an, auch wenn du den
        Link in der E-Mail nicht anklickst. Zur Karte kommst du über diesen Link. Erst nach dem Klick ist deine
        E-Mail-Adresse bestätigt,
        und erst dann kann dich der Newsletter erreichen, falls du ihn angehakt hast (Double-Opt-In). Bei „Mit Google
        anmelden“ oder „Mit Apple anmelden“ erhalten wir von Google bzw. Apple deine E-Mail-Adresse und deinen Namen;
        die Adresse gilt dann als bestätigt. Zeigt die Anmeldeseite diese Knöpfe, lädt dein Browser schon beim Öffnen
        der Seite Programmcode direkt von Google bzw. Apple, auch wenn du die Knöpfe nicht benutzt. Google und Apple
        sehen dabei deine IP-Adresse; Google kann dabei ein Cookie (g_state) setzen. Rechtsgrundlage:
        Art. 6 Abs. 1 lit. b DSGVO (Teilnahme am Treueprogramm des Ladens).</p>
      <h3>Karte ohne Anmeldung</h3>
      <p>Manche Läden bieten eine Karte ohne Anmeldung an. Dann speichern wir weder deinen Namen noch deine
        E-Mail-Adresse. Dein Browser merkt sich die Kundennummer im Local Storage, damit du beim nächsten Mal dieselbe
        Karte bekommst. Ohne E-Mail gibt es keinen Lösch-Link: Zum Löschen wendest du dich an den Laden, der es an uns
        weitergibt, oder du schreibst uns direkt an <a href={`mailto:${BETREIBER.email}`}>{BETREIBER.email}</a>.</p>
      <h3>Guthabenkarte und Gutscheine</h3>
      <p>Wenn ein Laden Guthabenkarten anbietet, kannst du dort Guthaben aufladen oder einen Gutschein kaufen, behalten
        oder verschenken. Das Guthaben gibt der Laden heraus, nicht wir. Er ist auch hier Verantwortlicher, und wir
        verarbeiten die Daten in seinem Auftrag, damit er deinen Guthabenstand führen und abbuchen kann. Bezahlt wird
        beim Laden: Wir nehmen kein Geld entgegen und bekommen keine Zahlungsdaten, nur den Betrag. Gespeichert wird:</p>
      <ul>
        <li>dein Guthabenstand und bis wann er gilt,</li>
        <li>ein zufälliger Code zum Bezahlen und ein zufälliger Code für die Adresse deiner Kartenseite,</li>
        <li>jede Buchung (Gutschein, Aufladung, Abbuchung, Rücknahme) mit Betrag, neuem Stand, Zeitpunkt, Name und Nummer
          des Geräts oder Zugangs, an dem gebucht wurde, und, bei mehreren Standorten, dem Standort. Eine Abbuchung zählt
          auch als Besuch,</li>
        <li>zu jedem Gutschein der Betrag, die Gültigkeit, das Gerät, an dem er verkauft wurde, und wann er verkauft,
          verschenkt, eingelöst, gesperrt oder storniert wurde,</li>
        <li>jeder neue Code, den der Laden für einen Gutschein ausstellt, und jedes Mal, wenn das Personal dir deine
          Karte als QR-Code zeigt: Zeitpunkt, Gerät, Betrag und die Nummer von Gutschein oder Karte,</li>
        <li>wenn der Laden deine Karte ersetzt: die alte und die neue Kartennummer und der Zeitpunkt,</li>
        <li>beim Kauf eines Gutscheins der Name, den du an der Kasse nennst (beim Geschenk der Name, den du für den
          Beschenkten nennst). Das Personal trägt ihn ein,</li>
        <li>beim Verschenken der Name und die Nachricht, wenn der Käufer sie einträgt. Beides ist freiwillig.</li>
      </ul>
      <p>Deine E-Mail-Adresse fragen wir für eine Guthabenkarte nicht ab. Deshalb gibt es auch hier
        keinen Lösch-Link (siehe „Karte ohne Anmeldung“). Rechtsgrundlage: Art. 6 Abs. 1 lit. b DSGVO (dein Guthaben
        beim Laden).</p>
      <p><strong>Name beim Gutschein-Kauf:</strong> Er wird beim Einlösen der Name auf der Karte und steht auf der
        Wallet-Karte. Der Laden sieht ihn wie den Namen jedes Kunden, auch im Daten-Export. Beim Gutschein löschen wir
        ihn, sobald er eingelöst oder storniert ist. Nimmt der Käufer ein Geschenk doch selbst, bekommt die Karte keinen
        Namen. Wird der Gutschein nie eingelöst, bleibt der Name gespeichert, bis die Daten des Ladens gelöscht werden.</p>
      <p><strong>Name und Nachricht:</strong> Beides sieht, wer den Geschenk-Link oder die Seite des Käufers öffnet, und
        nach dem Einlösen, wer die Karte hat oder ihre Kartenseite öffnet. In der App und im Daten-Export zeigen wir sie
        dem Laden nicht. Er kann aber deine Kartenseite öffnen, um dir eine verlorene Karte wiederzugeben. Beim
        Einlösen wandern Name und Nachricht auf die Karte und werden beim Gutschein gelöscht. Nimmt der Käufer den
        Gutschein doch selbst, löschen wir sie. Wird der Gutschein nie eingelöst, bleiben sie gespeichert, bis der Laden
        einen neuen Code dafür ausstellt oder die Daten des Ladens gelöscht werden.</p>
      <p><strong>Code zum Bezahlen:</strong> Der QR-Code auf deiner Guthabenkarte enthält statt der Kartennummer einen
        zufälligen Code. Wer ihn oder den Link zu deiner Kartenseite hat, kann dein Guthaben ausgeben. Beide
        speichern wir, weil wir deine Wallet-Karte nach jeder Buchung neu erstellen. Ist deine Karte
        verloren oder gestohlen, kann der Laden sie ersetzen: Dein Guthaben kommt auf eine neue Karte, und der alte Code
        und der alte Link gelten nicht mehr.</p>
      <p><strong>Links:</strong> Den Geschenk-Link verschickt der Käufer selbst, zum Beispiel über WhatsApp. Wir
        verschicken ihn nicht. Wer den Link hat, kann den Gutschein einlösen. In unserer Datenbank stehen die Links zum
        Gutschein nur als Hash.</p>
      <p><strong>Speicher im Browser:</strong> Auf den Seiten zum Gutschein merkt sich dein Browser (Local Storage) den
        Link zu deiner Karte, den Link zur Seite des Käufers und den Geschenk-Link, damit du sie wiederfindest. Der
        Geschenk-Link verschwindet dort, wenn du ihn sperrst oder die Seite des Käufers nach dem Einlösen wieder
        öffnest. Dazu kommt ein zufälliger Wiederhol-Schlüssel. Reißt beim Einlösen
        oder Verschenken die Verbindung ab, bekommst du damit dasselbe Ergebnis noch einmal, und der Gutschein ist nicht
        verloren. Unser Server speichert ihn nur als Hash und nimmt ihn 24 Stunden lang an; aus deinem Browser
        verschwindet er, sobald es geklappt hat. Dass du ein Geschenk schon geöffnet hast, merkt sich der Browser nur,
        bis du den Tab schließt. Die Links zu Karte und Käufer-Seite bleiben, bis du die Daten der Website im Browser
        löschst. Das alles ist für den Dienst unbedingt erforderlich (§ 25 Abs. 2 Nr. 2 TDDDG).</p>
      <p><strong>Löschen:</strong> Wird deine Guthabenkarte gelöscht, sind Guthabenstand, Name und Nachricht sofort weg,
        und du kannst das restliche Guthaben nicht mehr einlösen. Ohne deinen Namen bleiben beim Laden die Buchungen mit
        Kartennummer, Betrag, Zeitpunkt und Gerät und die Angaben zum Gutschein und zu einer ersetzten Karte, bis die Daten des Ladens gelöscht
        werden. Läuft dein Guthaben ab, löschen wir nichts von selbst. Ist bei einem Laden noch Guthaben offen, löschen
        wir seine Daten nach dem Ende des Vertrags nicht automatisch (siehe Punkt 3).</p>
      <h3>Wallet-Karte</h3>
      <p>Die Karte enthält den Namen des Ladens und der Karte, deinen Namen, wie du ihn angegeben hast, den
        Stempelstand, die Prämie, einen QR-Code mit deiner Kartennummer und einen Link zu deiner
        Kartenseite. Auf einer Guthabenkarte stehen statt Stempelstand und Prämie dein Guthabenstand und bis wann er
        gilt, bei einem Geschenk auch Name und Nachricht des Käufers. Ihr QR-Code enthält den Code zum Bezahlen und nicht
        die Kartennummer. Legst du sie in Google Wallet, liegen auch diese
        Angaben bei Google.</p>
      <p><strong>Apple Wallet:</strong> Dein iPhone lädt die Karte direkt von unserem Server. Es meldet bei uns eine
        Gerätekennung und eine Push-Kennung von Apple an. Ändert sich deine Karte, schicken wir über den Push-Dienst
        von Apple ein leeres Signal an diese Push-Kennung; dein iPhone holt die neue Karte dann bei uns. Den Inhalt
        der Karte schicken wir dabei nicht an Apple.</p>
      <p><strong>Google Wallet:</strong> Hier liegt die Karte als Eintrag bei Google. Seit dem 11. Dezember 2026 legen
        wir diesen Eintrag erst an, wenn du auf „Zu Google Wallet“ tippst, und schicken danach jede Änderung an Google.
        Vorher entstand ein Eintrag bei Google schon beim Öffnen der Kartenseite, auch auf einem iPhone. Liegt so ein
        älterer Eintrag in keinem Google Wallet, schicken wir ihm keine neuen Daten mehr. Aus diesen Einträgen haben
        wir deinen Namen entfernt. Kartennummer, QR-Code, Link zur Kartenseite und der letzte Stempelstand bleiben darin,
        bis die Karte gelöscht wird.</p>
      <p>Entfernst du die Karte aus dem Wallet, bekommst du keine Mitteilungen mehr. Deine Daten bleiben dabei
        gespeichert, bis du sie löschst. Rechtsgrundlage:
        Art. 6 Abs. 1 lit. b DSGVO (Teilnahme am Treueprogramm des Ladens).</p>
      <h3>Bilder des Ladens</h3>
      <p>Logo und andere Bilder des Ladens lädt dein Browser oder dein Mail-Programm direkt von Cloudinary, zum
        Beispiel auf der Kartenseite und in E-Mails. Cloudinary sieht dabei deine IP-Adresse.</p>
      <h3>Cookie für die NFC-Karte im Laden</h3>
      <p>Öffnest du deine Kartenseite im Browser, setzt unser Server ein Cookie mit deiner Kundennummer. Hältst du dein
        Handy später an die NFC-Karte im Laden, erkennt er daran deine Stempelkarte. Das Cookie gilt ein Jahr ab dem
        letzten Öffnen der Kartenseite, je Karte gibt es eins. Wir nutzen es nur dafür, nicht zur Nachverfolgung.
        Auf der Seite einer Guthabenkarte setzen wir dieses Cookie nicht.
        Rechtsgrundlage: § 25 Abs. 2 Nr. 2 TDDDG und Art. 6 Abs. 1 lit. b DSGVO.</p>
      <h3>Mitteilungen</h3>
      <p>Über die Wallet-Karte kommen Mitteilungen, zum Beispiel: neuer Stempel, Karte fast voll oder voll, Prämie bereit,
        Willkommensgeschenk, zweiter Besuch, Aufstieg in eine höhere Stufe oder zum VIP-Kunden, ein fast oder ganz
        aufgebrauchtes Paket (zum Beispiel 10 Besuche), der neue Stand nach einer Buchung auf deiner Guthabenkarte, Angebote und
        Erinnerungen des Ladens, eine Nachricht, wenn du länger nicht da warst, ein Geburtstagsgruß (nur wenn du deinen
        Geburtstag angegeben hast), eine Bitte um eine Bewertung bei Google und die Mitteilung in der Nähe des Ladens.
        Diese Mitteilungen hängen nicht an der Einwilligung zum Newsletter; der Abmelde-Link im Newsletter stoppt sie
        nicht. Abschalten kannst du sie in den Einstellungen deines Handys (Mitteilungen der Wallet-Karte) oder indem
        du die Karte aus dem Wallet entfernst. Den Standort für die Mitteilung in der Nähe ermittelt allein dein Handy;
        er wird nicht an uns übertragen.</p>
      <h3>E-Mails</h3>
      <p>Per E-Mail über Brevo bekommst du die Bestätigung deiner Anmeldung mit dem Link zu deiner Karte, auf Wunsch die
        Sicherheits-Mail zum Löschen und, nur mit deiner ausdrücklichen Einwilligung, den Newsletter des Ladens
        (Art. 6 Abs. 1 lit. a DSGVO). Den Newsletter bekommst du erst, wenn deine E-Mail-Adresse bestätigt ist. Die
        Einwilligung kannst du in jedem Newsletter widerrufen.</p>
      <h3>Löschen über den Link in der E-Mail</h3>
      <p>Die Bestätigungs-Mail und jeder Newsletter enthalten unten einen Lösch-Link. Öffnest du ihn und tippst auf den
        Knopf, schicken wir dir eine Sicherheits-Mail. Der Link darin gilt 7 Tage. Damit wählst du: nur deine Karte bei
        diesem Laden löschen oder alle deine Daten bei Stampit, also alle Stempelkarten, die du mit dieser
        E-Mail-Adresse geholt hast, auch bei anderen Läden.</p>
      <p>Sofort und unwiderruflich gelöscht werden die Karte mit Stempelstand, Punkten, Einwilligungen, Geburtstag und
        Telefonnummer, und hast du danach bei keinem Laden mehr eine Karte, auch dein Name und deine E-Mail-Adresse.
        Ohne Namen und E-Mail-Adresse bleiben bis zur Löschung der Daten des Ladens beim Laden gespeichert:</p>
      <ul>
        <li>das Protokoll der Stempel und Punkte mit Zeitpunkt (und bei Punktekarten Einkaufsbetrag); bei den Punkten
          steht außerdem die Kartennummer dabei,</li>
        <li>an welche Kartennummer der Laden welche Nachrichten geschickt hat,</li>
        <li>deine Rückmeldungen an den Laden (Sterne, Text) mit der Kartennummer.</li>
      </ul>
      <p>Löschst du nur bei diesem Laden, steht im Protokoll der Stempel und Punkte eine zufällige Nummer statt deiner
        Kundennummer. Löschst du alles,
        bleibt die alte Kundennummer stehen; zu ihr gibt es dann keine Person mehr.</p>
      <p>Mit Name oder E-Mail-Adresse bleiben bis zur Löschung der Daten des Ladens: bei Läden, die den Webhook nutzen,
        die dafür erzeugten Nachrichten (bei der Anmeldung mit Name und E-Mail-Adresse), und bei einem Newsletter, der
        an einzelne Adressen nicht zugestellt werden konnte, bis zu fünf dieser Adressen als Beispiel. Was der Laden
        selbst exportiert oder in sein System übertragen hat, löscht er nach seinen eigenen Regeln.</p>
      <h3>Speicherdauer</h3>
      <p>Deine Daten bleiben gespeichert, bis du sie löschst oder der Vertrag des Ladens mit uns endet. Eine Löschung
        nach längerer Zeit ohne Besuch gibt es nicht. Löschen kannst du über den Lösch-Link (siehe oben), über den
        Laden, der es an uns weitergibt, oder per E-Mail an uns. Endet der Vertrag des Ladens, löschen wir die Daten
        nach der Frist unter Punkt 3.
        Hast du mit derselben E-Mail-Adresse noch eine Karte bei einem anderen Laden, bleiben die Daten für diese Karte
        gespeichert.</p>
      <p>Liegt eine gelöschte Karte auf einem iPhone, behalten wir noch eine Zeit lang die Seriennummer der Karte, einen
        Prüfwert ihres Zugangsschlüssels, die Sprache, die Namen von Laden und Karte sowie die Gerätekennung und die
        Push-Kennung von Apple. So kann das iPhone die Karte als ungültig anzeigen. Dein Name, deine E-Mail-Adresse und deine Stempel sind dann
        schon gelöscht. Diesen Rest löschen wir automatisch: 30 Tage, nachdem du deine Daten gelöscht hast, oder
        noch bis zu 90 Tage, nachdem die Daten des Ladens gelöscht wurden.</p>
      <p>Einen Eintrag bei Google Wallet kann man bei Google nicht löschen. Wird deine Karte gelöscht (über den
        Lösch-Link oder mit den Daten des Ladens), leeren wir ihn deshalb sofort: Name, Kartennummer, Stempelstand,
        Guthabenstand, Geschenk-Nachricht, QR-Code, Link und Mitteilungen werden entfernt, und Google Wallet zeigt die Karte als abgelaufen an. Bei Google
        bleibt eine leere, abgelaufene Hülle mit einer technischen Kennung. Klappt das Leeren nicht gleich, versuchen
        wir es automatisch wieder. Löscht der Laden eine seiner Kartenarten, bleibt deine Karte bei uns
        gespeichert, und den Eintrag bei Google markieren wir nur als abgelaufen; dein Name bleibt dann darin stehen.</p>

      <h2>5. Empfänger und Unterauftragsverarbeiter</h2>
      <p>Server und Datenbank betreibt Render Services, Inc., San Francisco, USA. Die Daten liegen derzeit in einem
        Rechenzentrum in {SERVER_REGION}. Render ist nach dem EU-US Data Privacy Framework zertifiziert. Für solche
        Unternehmen gilt der Angemessenheitsbeschluss der EU-Kommission vom 10. Juli 2023 (Art. 45 DSGVO). Fällt er
        weg, gelten die mit Render vereinbarten EU-Standardvertragsklauseln (Art. 46 Abs. 2 lit. c DSGVO). Die Website
        liefert Vercel aus.</p>
      <p>Folgende Dienste verarbeiten Daten in unserem Auftrag. Die Spalte „Ort und Garantie“ nennt, wo der Dienst die
        Daten verarbeitet und auf welcher Grundlage Daten in ein Land außerhalb der EU gehen:</p>
      <UavTabelle />
      <h3>Server-Protokolle</h3>
      <p>Bei jedem Aufruf unseres Servers protokollieren Render und Cloudflare (das Netz vor unserem Server)
        technische Daten: IP-Adresse, Zeitpunkt und aufgerufene Adresse. Die Adresse einer Kartenseite enthält deine
        Kundennummer, bei einer Guthabenkarte den geheimen Code der Seite, die Adresse einer Gutschein-Seite den geheimen Link zum Gutschein. Unsere eigenen Protokolle
        enthalten Nummern (zum Beispiel von Laden, Karte und Kunde), bei Buchungen auf einer Guthabenkarte auch Betrag und
        Stand, und keine Namen von Kunden.
        Beim Versand einer E-Mail steht dort die Empfänger-Adresse gekürzt (zum Beispiel a***@gmail.com) mit dem
        Betreff; im Betreff kann der Name des Ladens stehen. Rechtsgrundlage: Art. 6 Abs. 1 lit. f DSGVO (sicherer Betrieb, Fehlersuche).</p>
      <p>Für Läden kommen Stripe (Zahlung) und Nominatim der OpenStreetMap Foundation (Suche nach der Adresse) dazu,
        siehe Punkt 3. Daten von Kunden mit einer Stempelkarte gehen nicht an diese beiden Dienste.</p>
      <p>Für Unternehmen in den USA, die nach dem EU-US Data Privacy Framework zertifiziert sind, gilt der
        Angemessenheitsbeschluss der EU-Kommission vom 10. Juli 2023 (Art. 45 DSGVO). Für Israel und das Vereinigte
        Königreich gibt es ebenfalls einen Angemessenheitsbeschluss. Wo es keinen solchen Beschluss gibt, gelten
        EU-Standardvertragsklauseln (Art. 46 Abs. 2 lit. c DSGVO).</p>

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
