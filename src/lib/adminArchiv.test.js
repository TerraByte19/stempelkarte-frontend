import { test } from 'node:test'
import assert from 'node:assert/strict'
import { archivAusAntwort, ohneArchivierte, archivDatum, archivPunkte, archivAktionFehler } from './adminArchiv.js'

test('Archiv-Antwort: Liste, 404/405 = Backend noch alt, sonst Fehler', () => {
  assert.deepEqual(archivAusAntwort(200, [{ id: 'A' }]), { liste: [{ id: 'A' }], fehler: '' })
  assert.deepEqual(archivAusAntwort(200, { kaputt: true }), { liste: [], fehler: '' })
  const alt = archivAusAntwort(404, null)
  assert.deepEqual(alt.liste, [])
  assert.match(alt.fehler, /Backend-Deploy/)
  // Der alte Server antwortet auf GET /shops/archiviert mit 405.
  const alt405 = archivAusAntwort(405, null)
  assert.deepEqual(alt405.liste, [])
  assert.match(alt405.fehler, /Backend-Deploy/)
  assert.match(alt405.fehler, /405/)
  assert.match(archivAusAntwort(500, null).fehler, /500/)
})

test('ohneArchivierte: nur Laeden ohne archiviertAm', () => {
  const shops = [{ id: 1 }, { id: 2, archiviertAm: '2026-12-07T10:00:00Z' }, { id: 3, archiviertAm: null }]
  assert.deepEqual(ohneArchivierte(shops).map(s => s.id), [1, 3])
  assert.deepEqual(ohneArchivierte(null), [])
})

test('archivDatum: deutsches Datum in Berliner Zeit, leer ohne Wert', () => {
  assert.equal(archivDatum('2026-12-03T10:00:00Z'), '03.12.2026')
  // 23:30 UTC ist in Berlin schon der naechste Tag.
  assert.equal(archivDatum('2026-12-03T23:30:00Z'), '04.12.2026')
  assert.equal(archivDatum(null), '')
  assert.equal(archivDatum('kein Datum'), '')
})

test('archivPunkte: sagt, dass am Laden nichts passiert, ohne Geviertstrich', () => {
  const t = archivPunkte().join(' ')
  assert.match(t, /Am Laden ändert sich nichts/)
  assert.match(t, /zurückholen/)
  assert.ok(!t.includes('—'))
})

test('archivAktionFehler: 404/405 = Backend alt, sonst Meldung vom Server', () => {
  assert.match(archivAktionFehler(true, 404, {}), /^Archivieren hat nicht geklappt\..*Backend-Deploy/)
  assert.match(archivAktionFehler(false, 405, null), /^Zurückholen.*\(405\).*Backend-Deploy/)
  assert.equal(archivAktionFehler(true, 404, { error: 'Laden nicht gefunden' }),
      'Archivieren hat nicht geklappt. Laden nicht gefunden')
  assert.equal(archivAktionFehler(true, 500, {}), 'Archivieren hat nicht geklappt. Fehler 500')
})
