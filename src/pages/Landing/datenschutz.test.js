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
