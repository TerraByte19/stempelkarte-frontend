import { test } from 'node:test'
import assert from 'node:assert/strict'
import { datumKurz, aboSchild, aboReferenz } from './adminAbo.js'

const heute = new Date(2026, 11, 10)

test('Datum kurz: ohne Jahr im laufenden Jahr, sonst mit', () => {
  assert.equal(datumKurz('2026-12-31', heute), '31.12.')
  assert.equal(datumKurz('2027-01-05', heute), '05.01.2027')
  assert.equal(datumKurz(null, heute), '')
  assert.equal(datumKurz('kaputt', heute), '')
})

test('Laden ohne Datum bekommt kein Schild', () => {
  assert.equal(aboSchild({ paidUntil: null, ueberfaelligTage: null }, heute), null)
  assert.equal(aboSchild({}, heute), null)
  assert.equal(aboSchild(null, heute), null)
})

test('bezahlt: grünes Schild mit Datum', () => {
  assert.deepEqual(aboSchild({ paidUntil: '2026-12-31', ueberfaelligTage: 0 }, heute), ['bezahlt bis 31.12.', 'gruen'])
})

test('überfällig: rotes Schild mit Tagen', () => {
  assert.deepEqual(aboSchild({ paidUntil: '2026-12-05', ueberfaelligTage: 5 }, heute), ['überfällig seit 5 T', 'rot'])
})

test('Referenz enthält Laden und ist je Klick anders', () => {
  assert.equal(aboReferenz('SHOP-1', 1000), 'ADMIN-SHOP-1-1000')
  assert.notEqual(aboReferenz('SHOP-1', 1000), aboReferenz('SHOP-1', 1001))
  assert.ok(aboReferenz('SHOP-12345678').length <= 100)
})
