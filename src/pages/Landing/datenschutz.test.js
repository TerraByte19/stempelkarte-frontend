import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { agbVolltext } from '../../legal/agb.de.js'

/**
 * Datenschutz, AVV, AGB und die Seite "Konto löschen" nennen dieselbe
 * Löschfrist. Bis 09.12.2026 stand im Datenschutz noch sechs Monate.
 * Die Seiten sind JSX und werden hier nur als Text gelesen.
 */

const lies = (datei) => readFileSync(new URL(datei, import.meta.url), 'utf8').replace(/\s+/g, ' ')
const datenschutz = lies('./Datenschutz.jsx')

test('Loeschfrist 30 Tage nach Vertragsende steht ueberall gleich', () => {
  assert.match(datenschutz, /löschen wir die Daten deines Ladens 30 Tage nach Ende des Vertrags/)
  assert.match(lies('./Avv.jsx'), /löscht Stampit alle Kundendaten des Ladens innerhalb von 30 Tagen/)
  assert.match(lies('./KontoLoeschen.jsx'), /Nach 30 Tagen: Wir löschen/)
  assert.match(agbVolltext(), /30 Tage nach Vertragsende/)
  assert.doesNotMatch(datenschutz, /sechs Monate|6 Monate/)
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
  // Keine Loeschung nach Inaktivitaet, keine 12-Monats-Zusage bei abgeschaltetem Schalter.
  assert.doesNotMatch(datenschutz, /solange du die Karte nutzt|spätestens nach zwölf Monaten/)
  // Karte wird bei der Anmeldung sofort angelegt, Bestaetigung nur fuer den Newsletter.
  assert.doesNotMatch(datenschutz, /erst nach dem Klick wird die Karte\s+aktiv/)
  for (const teil of [/<h3>Karte ohne Anmeldung<\/h3>/, /<h3>Server-Protokolle<\/h3>/, /<h3>Bilder des Ladens<\/h3>/,
    /<h3>Kundendaten exportieren<\/h3>/, /§ 25 Abs\. 2 Nr\. 2 TDDDG/, /g_state/, /leere, abgelaufene Hülle/]) {
    assert.match(datenschutz, teil)
  }
  const vertrauen = lies('./Vertrauen.jsx')
  assert.match(vertrauen, /so werden sie sie wieder los/)
  assert.match(vertrauen, /Ältere Einträge über abgelehnte Scans mit Standort sind noch gespeichert/)
  assert.match(vertrauen, /\{SERVER_ORT\}/)
  // Der AVV bleibt unveraendert: eigene Listen nur fuer Datenschutz und Vertrauen.
  assert.doesNotMatch(lies('./Avv.jsx'), /KUNDENDATEN_DATENSCHUTZ|UAV_DATENSCHUTZ|SERVER_ORT/)
})

test('Stand 12.12. nach zweiter Pruefung: Anmeldung, Anfragen, Protokolle', () => {
  assert.match(datenschutz, /auch wenn du den\s+Link in der E-Mail nicht anklickst/)
  assert.doesNotMatch(datenschutz, /du kannst die Karte gleich nutzen/)
  assert.match(datenschutz, /Eine feste Frist gibt es derzeit nicht/)
  assert.match(datenschutz, /a\*\*\*@gmail\.com/)
  assert.match(datenschutz, /an welche Kartennummer der Laden welche Nachrichten geschickt hat/)
  const vertrauen = lies('./Vertrauen.jsx')
  assert.match(vertrauen, /bekommt den\s+Link zur Karte per E-Mail/)
  assert.doesNotMatch(vertrauen, /hat die Karte\s+sofort/)
})
