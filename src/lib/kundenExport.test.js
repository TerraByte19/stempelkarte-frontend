import { test } from 'node:test'
import assert from 'node:assert/strict'
import { exportDateiname, exportFehler, exportSprache } from './kundenExport.js'

test('Dateiname mit dem Tag in Berliner Zeit', () => {
  // 23:30 UTC am 4.12. ist in Berlin schon der 5.12.
  assert.equal(exportDateiname(new Date('2026-12-04T23:30:00Z')), 'stampit-kunden-2026-12-05.csv')
  assert.equal(exportDateiname(new Date('2026-12-04T10:00:00Z')), 'stampit-kunden-2026-12-04.csv')
})

test('Sprache: nur de, en, tr, ar - sonst Deutsch', () => {
  assert.equal(exportSprache('ar'), 'ar')
  assert.equal(exportSprache('tr'), 'tr')
  assert.equal(exportSprache('fr'), 'de')
  assert.equal(exportSprache(undefined), 'de')
})

test('404 = Backend noch alt, sonst allgemeiner Fehler', () => {
  assert.equal(exportFehler({ response: { status: 404 } }), 'alt')
  assert.equal(exportFehler({ response: { status: 500 } }), 'allgemein')
  assert.equal(exportFehler(new Error('Netz weg')), 'allgemein')
})
