import { test } from 'node:test'
import assert from 'node:assert/strict'
import { datenExportDateiname, datenExportFehler, DATEN_EXPORT_PFAD } from './datenExport.js'

test('Dateiname mit dem Tag in Berliner Zeit', () => {
  // 23:30 UTC am 14.12. ist in Berlin schon der 15.12.
  assert.equal(datenExportDateiname(new Date('2026-12-14T23:30:00Z')), 'stampit-daten-2026-12-15.zip')
  assert.equal(datenExportDateiname(new Date('2026-12-15T10:00:00Z')), 'stampit-daten-2026-12-15.zip')
})

test('Fehler: 404 = Backend noch alt, 429 = zu oft, sonst allgemein', () => {
  assert.equal(datenExportFehler({ response: { status: 404 } }), 'daten_export_alt')
  assert.equal(datenExportFehler({ response: { status: 429 } }), 'daten_export_zu_oft')
  assert.equal(datenExportFehler({ response: { status: 500 } }), 'daten_export_fehler')
  assert.equal(datenExportFehler(new Error('Netz weg')), 'daten_export_fehler')
})

test('Pfad wie im Backend (DatenExportController)', () => {
  assert.equal(DATEN_EXPORT_PFAD, '/api/shop/daten/export')
})
