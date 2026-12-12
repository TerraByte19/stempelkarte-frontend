import { test } from 'node:test'
import assert from 'node:assert/strict'
import { agbSchild, agbText } from './adminAgb.js'

const laden = (agb, rest = {}) => ({
  id: 'SHOP-1', tarif: 'PRO',
  agb: { pflicht: true, version: '2027-01', akzeptierteVersion: null, akzeptiertAm: null, ...agb }, ...rest,
})
const JA = { akzeptierteVersion: '2027-01', akzeptiertAm: '2027-01-05T10:00:00Z' }

test('Zugestimmt: Datum und Fassung', () => {
  assert.equal(agbText(laden(JA)), 'zugestimmt am 05.01.2027 (Fassung 2027-01)')
  assert.deepEqual(agbSchild(laden(JA)), ['AGB zugestimmt 05.01.2027', 'gruen'])
})

test('Datum nach Berliner Zeit, nicht nach UTC', () => {
  assert.match(agbText(laden({ ...JA, akzeptiertAm: '2027-01-05T23:30:00Z' })), /am 06\.01\.2027/)
})

test('Alte Fassung nennt beide Fassungen', () => {
  const s = laden({ ...JA, version: '2027-07' })
  assert.equal(agbText(s), 'alte Fassung, zugestimmt am 05.01.2027 (Fassung 2027-01), aktuell ist 2027-07')
  assert.deepEqual(agbSchild(s), ['AGB alte Fassung', 'orange'])
})

test('Noch nicht zugestimmt, Abfrage an', () => {
  assert.equal(agbText(laden({})), 'noch nicht zugestimmt')
  assert.deepEqual(agbSchild(laden({})), ['AGB noch nicht zugestimmt', 'orange'])
})

test('Abfrage aus: nie eine Warnfarbe, ohne Zustimmung gar kein Schild', () => {
  const aus = { pflicht: false, version: '' }
  assert.equal(agbText(laden(aus)), 'noch nicht zugestimmt (die Abfrage ist ausgeschaltet)')
  assert.equal(agbSchild(laden(aus)), null)
  // Frueher zugestimmt, Schalter wieder aus: ohne aktuelle Fassung nicht "alt".
  assert.equal(agbText(laden({ ...JA, ...aus })), 'zugestimmt am 05.01.2027 (Fassung 2027-01)')
  assert.equal(agbSchild(laden({ ...JA, ...aus }))[1], 'grau')
  assert.deepEqual(agbSchild(laden({ ...JA, pflicht: false, version: '2027-07' })), ['AGB alte Fassung', 'grau'])
})

test('Kette: die Zustimmung des Hauptkontos gilt fuer alle Filialen', () => {
  assert.match(agbText(laden(JA, { tarif: 'KETTE' })), /gilt für alle Filialen$/)
  assert.equal(agbText(laden({}, { tarif: 'KETTE' })), 'noch nicht zugestimmt')
})

test('Aelterer Server ohne "agb" oder kaputte Daten: nichts anzeigen, kein Absturz', () => {
  for (const s of [null, undefined, {}, { agb: null }, { agb: 'x' }]) {
    assert.equal(agbText(s), null)
    assert.equal(agbSchild(s), null)
  }
  assert.equal(agbText(laden({ ...JA, akzeptiertAm: 'quatsch' })), 'zugestimmt (Fassung 2027-01)')
  assert.deepEqual(agbSchild(laden({ ...JA, akzeptiertAm: null })), ['AGB zugestimmt', 'gruen'])
})
