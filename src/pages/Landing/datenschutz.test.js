import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { agbVolltext } from '../../legal/agb.de.js'
import { KUNDENDATEN, SERVER_REGION, STAND_AVV, UNTERAUFTRAGSVERARBEITER } from './rechtliches.js'

/**
 * Datenschutz, AVV, AGB und die Seite "Konto löschen" nennen dieselbe
 * Löschfrist. Bis 09.12.2026 stand im Datenschutz noch sechs Monate.
 * Die Seiten sind JSX und werden hier nur als Text gelesen.
 */

const lies = (datei) => readFileSync(new URL(datei, import.meta.url), 'utf8').replace(/\s+/g, ' ')
const datenschutz = lies('./Datenschutz.jsx')

test('Loeschfrist 30 Tage nach Vertragsende steht ueberall gleich', () => {
  assert.match(datenschutz, /löschen wir die Daten deines Ladens 30 Tage nach Ende des Vertrags/)
  assert.match(lies('./Avv.jsx'), /hält Stampit die Daten 30 Tage zum Export bereit/)
  assert.match(lies('./KontoLoeschen.jsx'), /Nach 30 Tagen: Wir löschen/)
  assert.match(agbVolltext(), /Nach dem Ende des Vertrags kann der Kunde alle Daten seines Ladens \(§ 12a Abs\. 5\) noch 30 Tage in der App herunterladen\. Danach löscht Stampit innerhalb von 7 Tagen/)
  // Alte Frist fuer Ladendaten war 6 Monate; nur die Scanner-Messungen haben 6 Monate.
  assert.doesNotMatch(datenschutz.replace(/Diese Messungen löschen wir nach sechs Monaten automatisch\./, ''), /sechs Monate|6 Monate/)
})

test('Scanner-Messung: genannt, ohne Kundendaten, 6 Monate', () => {
  // Messung lief nur 06.11.-01.12.2026 (DB, alte Caches) im Browser-Scanner des Personals (MESSUNG_AN = false), nie in App oder Kiosk.
  assert.match(datenschutz, /Von November bis Anfang Dezember 2026 hat der Scanner im Browser/)
  assert.match(datenschutz, /Inzwischen ist die Messung abgeschaltet/)
  assert.match(datenschutz, /Kamerabilder und Daten deiner Kunden sind nicht dabei/)
  assert.match(datenschutz, /Diese Messungen löschen wir nach sechs Monaten automatisch\./)
  assert.doesNotMatch(datenschutz, /Messung des Scanners/)
})

test('Eintrag zum Gratismonat: Zweck, Inhalt, Frist und Rechtsgrundlage', () => {
  const absatz = datenschutz.split('<h3>Gratismonat nur einmal</h3>')[1]?.split('</p>')[0] ?? ''
  for (const teil of [/Prüfwert/, /geheimen Schlüssel/, /interne Nummer des Ladens/, /2 Jahre nach dem letzten Ereignis/,
    /Art\. 6 Abs\. 1 lit\. f DSGVO/]) {
    assert.match(absatz, teil)
  }
})

test('keine internen Notizen und keine langen Striche im Text', () => {
  const sichtbar = datenschutz.slice(datenschutz.indexOf('<RechtSeite'))
  for (const muster of [/–|—/, /OFFEN|TODO|Entwurf|Anwalt/, /LOESCHUNG_|GRATIS_MONAT_/]) {
    assert.doesNotMatch(sichtbar, muster)
  }
})

test('Stand 12.12.: Loesch-Link mit Wahl, abgelehnte Scans, Google, Tablet', () => {
  // Inhaber 10.12.2026: Link in der Mail eines Ladens loescht wahlweise nur dort oder alles.
  assert.match(datenschutz, /nur deine Karte bei diesem Laden löschen oder alle deine Daten bei Stampit/)
  assert.doesNotMatch(datenschutz, /mit dem du alle deine Daten bei Stampit unwiderruflich löschst/)
  // Seit dem Paket vom 11.12. werden abgelehnte Scans nicht mehr gespeichert.
  assert.match(datenschutz, /Seit dem 11\. Dezember 2026 legen wir dazu keinen Eintrag mehr an/)
  // Google: Eintrag erst auf Knopfdruck, beim Loeschen geleert.
  assert.match(datenschutz, /erst an, wenn du auf „Zu Google Wallet“ tippst/)
  assert.match(datenschutz, /leeren wir ihn deshalb sofort/)
  // Apple bekommt nur ein leeres Signal, nicht den Inhalt der Karte.
  assert.match(datenschutz, /Den Inhalt der Karte schicken wir dabei nicht an Apple/)
  // Tablet: Kamera nur lokal.
  assert.match(datenschutz, /<h3>Selbst-Stempeln am Tablet<\/h3>/)
  assert.match(datenschutz, /Kamerabilder werden weder gespeichert noch übertragen/)
  // Kunden bekommen keine Erinnerungen per Mail, die laufen ueber die Wallet-Karte.
  assert.doesNotMatch(datenschutz, /Bestätigung, Karte und Erinnerungen gehen per E-Mail/)
})

test('Stand 12.12. nach Pruefung: was nach dem Loeschen bleibt, keine falschen Versprechen', () => {
  // Nach dem Loeschen bleibt einiges ohne Namen beim Laden: kein pauschales "sofort weg".
  assert.doesNotMatch(datenschutz, /Gelöscht wird sofort und unwiderruflich|sind sie sofort weg/)
  assert.match(datenschutz, /bleiben bis zur Löschung der Daten des Ladens/)
  // Keine Loeschung nach Inaktivitaet. Anfragen: 12 Monate (ANFRAGEN_LOESCHUNG_AKTIV seit 14.12. an).
  assert.doesNotMatch(datenschutz, /solange du die Karte nutzt/)
  // Karte wird bei der Anmeldung sofort angelegt, Bestaetigung nur fuer den Newsletter.
  assert.doesNotMatch(datenschutz, /erst nach dem Klick wird die Karte\s+aktiv/)
  for (const teil of [/<h3>Karte ohne Anmeldung<\/h3>/, /<h3>Server-Protokolle<\/h3>/, /<h3>Bilder des Ladens<\/h3>/,
    /<h3>Daten exportieren<\/h3>/, /§ 25 Abs\. 2 Nr\. 2 TDDDG/, /g_state/, /leere, abgelaufene Hülle/]) {
    assert.match(datenschutz, teil)
  }
  const vertrauen = lies('./Vertrauen.jsx')
  assert.match(vertrauen, /so werden sie sie wieder los/)
  assert.match(vertrauen, /Ältere Einträge über abgelehnte Scans haben wir\s+gelöscht/)
  assert.match(vertrauen, /\{SERVER_REGION\}/)
})

test('Stand 12.12. nach zweiter Pruefung: Anmeldung, Anfragen, Protokolle', () => {
  assert.match(datenschutz, /auch wenn du den\s+Link in der E-Mail nicht anklickst/)
  assert.doesNotMatch(datenschutz, /du kannst die Karte gleich nutzen/)
  assert.match(datenschutz, /spätestens zwölf Monate nach\s+dem Eingang/)
  assert.match(datenschutz, /a\*\*\*@gmail\.com/)
  assert.match(datenschutz, /an welche Kartennummer der Laden welche Nachrichten geschickt hat/)
  const vertrauen = lies('./Vertrauen.jsx')
  assert.match(vertrauen, /bekommt den\s+Link zur Karte per E-Mail/)
  assert.doesNotMatch(vertrauen, /hat die Karte\s+sofort/)
})

test('Stand 15.12. (Rechtspruefung): Ort und Garantie je Dienst, gleiche Listen in Datenschutz, Vertrauen und AVV', () => {
  // Frage 7: Serverort und Garantie je Dienst, auch im AVV.
  assert.equal(SERVER_REGION, 'Oregon (USA)')
  for (const u of UNTERAUFTRAGSVERARBEITER) {
    assert.ok(u.ort && u.ort.trim(), `${u.name} ohne Ort und Garantie`)
  }
  const ort = (anfang) => UNTERAUFTRAGSVERARBEITER.find(u => u.name.startsWith(anfang)).ort
  assert.match(ort('Render'), /Oregon \(USA\)\. EU-US Data Privacy Framework, ersatzweise EU-Standardvertragsklauseln/)
  // Apple steht nicht auf der DPF-Liste (14.12.2026).
  assert.match(ort('Apple'), /EU-Standardvertragsklauseln/)
  assert.doesNotMatch(ort('Apple'), /Data Privacy Framework/)
  assert.match(lies('./RechtSeite.jsx'), /<th>Ort und Garantie<\/th>/)
  // Seit der AVV Ort und Garantie nennt, gibt es nur noch eine Liste je Sache.
  // Vorher hatte der AVV eigene, aeltere Listen (ohne Ort, Erinnerungen per Mail).
  for (const datei of ['./Datenschutz.jsx', './Vertrauen.jsx', './Avv.jsx']) {
    const seite = lies(datei)
    assert.doesNotMatch(seite, /KUNDENDATEN_DATENSCHUTZ|UAV_DATENSCHUTZ|SERVER_ORT|UavTabelle liste=/, datei)
    assert.match(seite, /<UavTabelle \/>/, datei)
    assert.match(seite, /KUNDENDATEN\.map/, datei)
  }
  // Rueckmeldungen legt der Code nicht mehr an, alte gibt es noch.
  assert.ok(KUNDENDATEN.includes('Ältere freiwillige Rückmeldungen an den Laden (Sterne, kurzer Text), die Funktion gibt es nicht mehr'))
  assert.ok(!KUNDENDATEN.some(x => x.startsWith('Freiwillige Rückmeldungen')))
})

test('Stand 15.12. (Rechtspruefung): Datenschutz zu Render, Stripe, Gratismonat und Nominatim', () => {
  assert.match(datenschutz, /Fällt er\s+weg, gelten die mit Render vereinbarten EU-Standardvertragsklauseln \(Art\. 46 Abs\. 2 lit\. c DSGVO\)/)
  assert.match(datenschutz, /in einem\s+Rechenzentrum in \{SERVER_REGION\}/)
  // Frage 22: Vertragspartner und Rolle von Stripe.
  assert.match(datenschutz, /Stripe Payments Europe, Limited, Dublin, Irland/)
  assert.match(datenschutz, /teils in unserem Auftrag, teils als eigener Verantwortlicher/)
  assert.match(datenschutz, /Stripe,\s+LLC ist nach dem EU-US Data Privacy Framework zertifiziert/)
  assert.doesNotMatch(datenschutz, /Sitz in Irland/)
  // Frage 20: Widerspruch gegen den Gratismonat-Eintrag.
  const gratis = datenschutz.split('<h3>Gratismonat nur einmal</h3>')[1]?.split('</p>')[0] ?? ''
  assert.match(gratis, /widersprechen, die sich aus deiner besonderen Situation ergeben \(Art\. 21 DSGVO\)/)
  // Frage 25: Nominatim mit Sitz und Grundlage.
  assert.match(datenschutz, /Nominatim der OpenStreetMap Foundation, Cambridge, Vereinigtes\s+Königreich/)
  assert.match(datenschutz, /Kartendaten © OpenStreetMap-Mitwirkende/)
  // Frage 21: Grundlage fuer das Protokoll eigener Zugriffe.
  assert.match(datenschutz, /Es dient dem Nachweis und der Sicherheit\s+\(Art\. 6 Abs\. 1 lit\. f DSGVO\)/)
})

test('Stand 15.12. (Rechtspruefung): AVV § 1, § 7, § 8 und Anlage 1', () => {
  const avv = lies('./Avv.jsx')
  assert.equal(STAND_AVV, '15. Dezember 2026')
  assert.match(avv, /Stand \{STAND_AVV\}/)
  // Frage 29: nur Stempelkarten.
  assert.match(avv, /Treueprogramm bereit: Stempelkarten für Apple Wallet/)
  assert.doesNotMatch(avv, /Punkte-, Mitglieds-/)
  // Frage 7: Weisung zur Uebermittlung.
  assert.match(avv, /weist der Laden Stampit an, die Daten dafür an diese\s+Dienste zu übermitteln/)
  // Frage 18: 30 Tage Export, dann 7 Tage; iPhone-Rest als Weisung.
  assert.match(avv, /Danach löscht Stampit\s+innerhalb von 7 Tagen/)
  assert.match(avv, /bis zu 90 Tage länger zu speichern/)
  assert.doesNotMatch(avv, /innerhalb von 30 Tagen/)
  // Abgelehnte Scans werden seit dem 11.12. nicht mehr gespeichert.
  assert.doesNotMatch(avv, /als Vorfall festgehalten/)
})

test('Datenschutz, Vertrauen und AVV ohne lange Striche', () => {
  for (const datei of ['./Datenschutz.jsx', './Vertrauen.jsx', './Avv.jsx', './rechtliches.js']) {
    assert.doesNotMatch(lies(datei), /–|—/, datei)
  }
})

test('Stand 15.12. nach Fable-Pruefung: keine Versprechen, die der Code nicht haelt', () => {
  const avv = lies('./Avv.jsx')
  const agb = agbVolltext()
  // Loeschen eines Kunden: nicht "alle Daten", iPhone-Rest 30 Tage.
  assert.doesNotMatch(avv, /entfernt alle seine Daten/)
  assert.match(avv, /nach dem Löschen eines einzelnen Kunden, dann\s+für bis zu 30 Tage/)
  // Wallet-Mitteilungen gehen heute an alle; nur der Newsletter braucht die Einwilligung.
  assert.doesNotMatch(avv, /Werbung nur mit Einwilligung|Werbung per E-Mail oder Mitteilung versendet der Laden nur/)
  assert.match(avv, /Mitteilungen über die Wallet-Karte gehen an alle Kunden/)
  assert.match(avv, /Lösch-Link in der Bestätigungs-Mail und in jedem Newsletter/)
  // Nichtzahler-Loeschung ist aus: AGB versprechen sie nicht.
  assert.doesNotMatch(agb, /nach dem Gratismonat keine Zahlung einrichten/)
  assert.match(agb, /bis zu 90 Tage länger auf, wie im AVV \(§ 8\)/)
  assert.match(agb, /in der Regel am nächsten Werktag auf, spätestens nach 3 Werktagen/)
  // Hinweis auf der AGB-Seite ohne langen Strich.
  assert.doesNotMatch(lies('./Agb.jsx'), /–|—|rechtlich geprüft/)
})

test('Stand 15.12. Daten-Export (ZIP): Datenschutz, AVV und Vertrauen', () => {
  assert.match(datenschutz, /alle Daten deines Ladens als ZIP-Datei herunterladen/)
  assert.match(datenschutz, /nur die Nummer des Ladens, den Zeitpunkt und Zahlen fest/)
  const avv = lies('./Avv.jsx')
  assert.match(avv, /auch während einer Sperre wegen offener Zahlung und bis zur\s+Löschung/)
  assert.match(avv, /nicht Filialen, Geräte des Personals oder\s+der Support-Zugang von Stampit/)
  assert.match(avv, /Passwörter und Schlüssel stehen nicht in der Datei/)
  assert.match(lies('./Vertrauen.jsx'), /Deine Daten gehören dir/)
})

test('Nachweis der Zustimmung zu AGB und AVV: Inhalt, Zweck, Grundlage, Frist nach §§ 195, 199 BGB', () => {
  const absatz = datenschutz.split('<h3>Zustimmung zu AGB und AVV</h3>')[1]?.split('</p>')[0] ?? ''
  // Abschnitt und Listenpunkt nur, wenn die Zustimmung scharf ist (vorher gibt es keinen Nachweis).
  assert.match(datenschutz, /\{zustimmungScharf\(\) && <> <h3>Zustimmung zu AGB und AVV<\/h3>/)
  for (const teil of [/die Nummer deines Ladens/, /E-Mail-Adresse, mit der du zugestimmt hast/,
    /Inhaber und Anschrift des Ladens/, /Sprache/, /die Fassung von AGB und AVV/, /den genauen Text des Häkchens/,
    /als Unternehmer handelst/, /Zeitpunkt/, /Zweck ist der Nachweis des Vertragsschlusses/,
    /Art\. 6 Abs\. 1 lit\. b DSGVO/, /Art\. 6 Abs\. 1 lit\. f DSGVO/,
    /Wird dein Laden gelöscht, löschen wir den Nachweis automatisch mit Ablauf des dritten Kalenderjahres nach der Löschung deines Ladens \(§§ 195, 199 BGB\)/]) {
    assert.match(absatz, teil)
  }
  // Steht auch unter dem, was nach dem Loeschen des Ladens bleibt.
  assert.match(datenschutz, /\{zustimmungScharf\(\) && <li>der Nachweis deiner Zustimmung zu AGB und AVV, wie oben beschrieben, bis zum Ablauf des dritten Kalenderjahres nach der Löschung deines Ladens \(§§ 195, 199 BGB\),<\/li>\}/)
  assert.doesNotMatch(datenschutz, /drei Jahre danach|drei Jahre lang/)
})

test('AVV: keine unterschriebene Fassung, Zustimmung per Häkchen, Kopie per Druck', () => {
  const avv = lies('./Avv.jsx')
  const vertrauen = lies('./Vertrauen.jsx')
  for (const seite of [avv, vertrauen]) {
    assert.doesNotMatch(seite, /unterschriebene Fassung erhältst|bekommst du die unterschriebene|du die unterschriebene Fassung/)
    assert.match(seite, /Der AVV gilt ab deiner Zustimmung per Häkchen, bei der Anmeldung oder, wenn du schon Kunde bist, beim nächsten Login/)
    assert.match(seite, /Deine Zustimmung speichern wir mit Fassung und Zeitpunkt als Nachweis/)
  }
  assert.match(avv, /Die jeweils gültige Fassung steht immer auf dieser Seite/)
  assert.match(avv, /Eine Kopie für deine Unterlagen bekommst du mit „Drucken oder als PDF speichern“/)
  // Den Knopf gibt es wirklich.
  assert.match(avv, /onClick=\{\(\) => window\.print\(\)\}>Drucken oder als PDF speichern</)
  // Angaben des Ladens im Ausdruck nur, wenn die Zustimmung scharf ist (useLadenAngaben).
  assert.match(avv, /Bist du eingeloggt, stehen darin schon Name, Inhaber und Anschrift deines Ladens\.<\/> : <>/)
})

test('AVV und Vertrauen: Häkchen-Text nur scharf, sonst Übergangstext ohne E-Mail-Angebot', () => {
  const UEBERGANG = 'Den AVV schließt du künftig per Häkchen in der App. Das schalten wir zusammen mit den neuen AGB '
    + 'frei und fragen dich dann beim Login. Eine Kopie bekommst du mit „Drucken oder als PDF speichern“.'
  for (const seite of [lies('./Avv.jsx'), lies('./Vertrauen.jsx')]) {
    // scharf ? Haeckchen-Text : Uebergangstext
    const [, scharf, sonst] = seite.match(/\{zustimmungScharf\(\) \? <>(.*?)<\/> : <>(.*?)<\/>\}/) ?? []
    assert.ok(scharf && sonst, 'Weiche fehlt')
    assert.match(scharf, /Der AVV gilt ab deiner Zustimmung per Häkchen/)
    assert.ok(sonst === UEBERGANG || sonst === UEBERGANG.replace('bekommst du mit', 'bekommst du auf der AVV-Seite mit'), sonst)
    assert.doesNotMatch(sonst, /E-Mail|Mail|unterschrieb/)
    // Ausserhalb der Weiche kein Satz ueber den Haken.
    assert.doesNotMatch(seite.replace(scharf, ''), /Zustimmung per Häkchen/)
  }
})

test('Guthabenkarte im Datenschutz: nur was der Code tut (Backend 5dcfa33)', () => {
  const abschnitt = datenschutz.split('<h3>Guthabenkarte und Gutscheine</h3>')[1]?.split('<h3>')[0] ?? ''
  for (const teil of [
    /Wenn ein Laden Guthabenkarten anbietet/, /Er ist auch hier Verantwortlicher/, /Wir nehmen kein Geld entgegen/,
    // Gutschein.eingeloest / neuerKassenCode: Name und Nachricht wandern aufs Konto oder werden geleert.
    /Beim Einlösen wandern Name und Nachricht auf die Karte und werden beim Gutschein gelöscht/,
    /Wird der Gutschein nie eingelöst, bleiben sie gespeichert/,
    // Der Laden kann die Kartenseite oeffnen (kartenlink), also kein "sieht der Laden nie".
    /Er kann aber deine Kartenseite öffnen/,
    // seiten/basis.js: Links und Wiederhol-Schluessel, GuthabenRegeln.WIEDERHOL_FRIST = 24 h.
    /Wiederhol-Schlüssel/, /nimmt ihn 24 Stunden lang an/, /nur als Hash/,
    // CustomerService.kartenLoeschen: Konto weg, Buchungen bleiben ohne Person.
    /bleiben beim Laden die Buchungen mit Kartennummer/, /§ 25 Abs\. 2 Nr\. 2 TDDDG/,
    // GutscheinService.ausstellen: Name ist Pflicht, Gutschein.eingeloest/stornieren leeren ihn.
    /der Name, den du an der Kasse nennst/, /Name beim Gutschein-Kauf/,
    /sobald er eingelöst oder storniert ist/, /Nimmt der Käufer ein Geschenk doch selbst, bekommt die Karte keinen/,
  ]) assert.match(abschnitt, teil)
  assert.doesNotMatch(abschnitt, /Deinen Namen und deine E-Mail-Adresse fragen wir für eine Guthabenkarte nicht ab/)
  assert.match(datenschutz, /die Adresse einer Gutschein-Seite den geheimen Link zum Gutschein/)
  assert.match(datenschutz, /Legst du sie in Google Wallet, liegen auch diese Angaben bei Google/)
})

test('Laden mit offenem Guthaben: Datenschutz und AVV versprechen keine automatische Loeschung', () => {
  // LadenLoeschService.guthabenSchutz: auch abgelaufenes Guthaben und nicht abgeholte Gutscheine schuetzen.
  assert.match(datenschutz, /Haben deine Kunden bei dir noch Guthaben, auch abgelaufenes, oder gibt es nicht abgeholte Gutscheine, löschen wir die Daten deines Ladens nicht automatisch/)
  assert.match(lies('./Avv.jsx'), /abweichend von Absatz 1 weiter zu speichern, bis kein Guthaben mehr offen ist/)
  assert.match(lies('./KontoLoeschen.jsx'), /geht das Abbuchen am Scanner weiter, und wir löschen den Laden nach den 30 Tagen nicht automatisch/)
  assert.match(datenschutz, /nach 30 Tagen \(Ausnahme bei offenem Guthaben deiner Kunden: Punkt 3\)/)
})

test('NFC-Cookie: nicht auf der Seite einer Guthabenkarte', () => {
  assert.match(datenschutz, /Auf der Seite einer Guthabenkarte setzen wir dieses Cookie nicht\./)
  assert.ok(KUNDENDATEN.some(x => /Cookie.*\(nicht bei Guthabenkarten\)/.test(x)))
})

test('Guthabenkarte steht in der gemeinsamen Liste (Datenschutz, AVV, Vertrauen)', () => {
  assert.equal(KUNDENDATEN.filter(x => x.startsWith('Wenn der Laden Guthabenkarten anbietet')).length, 2)
  assert.match(lies('./Vertrauen.jsx'), /Wenn du Guthabenkarten anbietest, führen wir für dich nur den Stand/)
})

test('Zahlcode, Standort beim Guthaben, Verlauf und Karte ersetzen: nur was der Code tut (Backend ed68544, GuthabenStandort)', () => {
  for (const satz of [
    // QrPayload.fuerGuthaben, GuthabenKonto.zahlCode und seitenCode.
    /enthält statt der Kartennummer einen zufälligen Code/, /Beide speichern wir, weil wir deine Wallet-Karte nach jeder Buchung neu erstellen\./,
    /Ihr QR-Code enthält den Code zum Bezahlen und nicht die Kartennummer\./,
    /bei einer Guthabenkarte den geheimen Code der Seite/,
    // GuthabenStandort: jede Buchung am Scanner nur im Laden, Ort nur verglichen; ohne Ladenort gesperrt.
    /geht am Scanner nur im Laden/, /wie beim Stempeln mit\s+dem Standort deines Ladens und deiner Filialen \(siehe oben\): nur verglichen, nicht gespeichert/,
    /Ist für deinen\s+Laden kein Standort hinterlegt, lässt sich am Scanner kein Guthaben buchen/,
    // GuthabenAuffaellig (7:10 Uhr, fuer gestern) und EmailService.sendGuthabenAuffaelligMail.
    /höchstens eine E-Mail am Tag, wenn es am Vortag Rücknahmen, neue Gutschein-Codes, am Gerät gezeigte oder ersetzte Karten gab oder alle Geräte abgemeldet wurden/,
    /stehen in keiner dieser E-Mails/, /Meldest du alle Geräte auf einmal ab, stehen dort der Zeitpunkt und die Anzahl/,
    // GuthabenEreignis.
    /speichern wir einen Verlauf: jeden neuen Code/, /Änderungen der früheren Tagesgrenzen \(bis 17\. Dezember 2026\) bleiben dort/, /Gutscheine und der Verlauf\./,
    // GuthabenErsetzung und Webhook balance.card_replaced.
    /speichern wir die alte und die neue Kartennummer, das Guthaben zu dieser Zeit und den Zeitpunkt/, /Gutscheine und das Ersetzen einer Karte an die Adresse/,
  ]) assert.match(datenschutz, satz)
  // Dasselbe in der gemeinsamen Liste, sie steht auch im AVV.
  assert.ok(KUNDENDATEN.some(x => /Code zum Bezahlen und der Link zur Kartenseite, bei einer ersetzten Karte die alte und die neue Kartennummer/.test(x)))
  // Das merkt sich der Scanner nicht mehr.
  assert.doesNotMatch(datenschutz, /ob dein Laden eine Guthabenkarte hat/)
  // Die Tagesgrenze und ihre E-Mails gibt es seit 17.12.2026 nicht mehr (Backend GuthabenTagesgrenze entfernt).
  assert.doesNotMatch(datenschutz, /gilt eine Tagesgrenze|seine Grenze erreicht|wenn eine Grenze erhöht wird/)
})

test('Login-Schutz: nur was der Code tut (Backend login-frist 1926a6b, LoginAttemptService)', () => {
  for (const satz of [
    // ClientIp.schluessel, kontoSchluessel: gezaehlt wird, was eingegeben wurde.
    /je IP-Adresse \(bei IPv6 je Netz\) und je eingegebener E-Mail-Adresse oder eingegebenem Benutzernamen/,
    // FENSTER_MS und RUHE_MS.
    /Ein Zähler gilt 10 Minuten, der für alle Versuche auf dasselbe Konto bis eine Stunde nach dem letzten Versuch/,
    // bekannt: Zeitpunkt der letzten erfolgreichen Anmeldung, BEKANNT_MS = 30 Tage.
    /Stimmt das Passwort, merken wir uns zum Konto auch die IP-Adresse oder das Netz und den Zeitpunkt der Anmeldung/,
    /höchstens 30 Tage nach der letzten erfolgreichen Anmeldung von dort/,
    // passwortGeaendert(): Admin fuer den Laden, Kette und Admin fuer Filial-Logins. Andere Wege gibt es nicht.
    /Bekommt das Konto ein neues Passwort, löschen wir diese Adressen sofort/,
    // aufraeumen(): @Scheduled alle 15 Minuten.
    /nur im Arbeitsspeicher unseres Servers, nicht in der Datenbank\. Abgelaufene Zähler und Adressen löschen wir alle 15 Minuten, beim nächsten Neustart des Servers ist alles weg/,
    // zaehle(): log.warn mit Adresse, ohne Konto.
    /kann die IP-Adresse oder das Netz im Protokoll unseres Servers stehen, ohne E-Mail-Adresse und Benutzernamen/,
  ]) assert.match(datenschutz, satz)
})
