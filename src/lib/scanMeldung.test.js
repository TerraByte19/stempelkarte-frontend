import test from 'node:test'
import assert from 'node:assert/strict'
import { scanMeldung, scanPraemie } from './scanMeldung.js'
import { translations } from '../i18n.js'

const tIn = lang => (key, vars = {}) =>
  Object.entries(vars).reduce((s, [k, v]) => s.replaceAll(`{${k}}`, String(v)), translations[lang][key] ?? key)

const stempel = { action: 'stamped', message: 'Stempel hinzugefuegt (3/10)', stamps: 3, rewardThreshold: 10 }

test('Stempel: eigener Text in der Sprache des Geraets, nicht die Server-Meldung', () => {
  assert.equal(scanMeldung(tIn('de'), stempel), 'Stempel hinzugefügt (3/10)')
  assert.equal(scanMeldung(tIn('en'), stempel), 'Stamp added (3/10)')
  assert.equal(scanMeldung(tIn('tr'), stempel), 'Damga eklendi (3/10)')
  assert.ok(scanMeldung(tIn('ar'), stempel).includes('3/10'))
})

test('ohne Zahlen (altes Backend) bleibt die Meldung des Servers', () => {
  assert.equal(scanMeldung(tIn('en'), { action: 'stamped', message: 'Stempel hinzugefügt (1/5)' }), 'Stempel hinzugefügt (1/5)')
  assert.equal(scanMeldung(tIn('en'), { action: 'debited', message: '1 Besuch abgebucht' }), '1 Besuch abgebucht')
  assert.equal(scanMeldung(tIn('en'), null), '')
})

test('Besuch auf der Mitgliedskarte: uebersetzter Titel', () => {
  assert.equal(scanMeldung(tIn('en'), { action: 'visited', message: 'Besuch erfasst (4)', stamps: 4 }), 'Visit recorded')
})

test('Praemie: rewardText, sonst praemie, sonst leer', () => {
  assert.equal(scanPraemie({ rewardText: 'Kaffee', praemie: 'Kaffee' }), 'Kaffee')
  assert.equal(scanPraemie({ rewardText: null, praemie: 'Kuchen' }), 'Kuchen')
  assert.equal(scanPraemie({}), '')
  assert.equal(scanPraemie(null), '')
})
