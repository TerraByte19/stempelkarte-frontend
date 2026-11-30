import test from 'node:test'
import assert from 'node:assert/strict'
import { euro, preisZeile } from './preis.js'

const HEUTE = new Date('2026-11-29T12:00:00Z')

test('euro: glatt ohne Komma, sonst zwei Stellen', () => {
  assert.equal(euro(2900), '29 €')
  assert.equal(euro(3950), '39,50 €')
  assert.equal(euro(0), '0 €')
})

test('kleiner Preis mit Balken', () => {
  const z = preisZeile({ preisArt: 'KLEIN', preisCent: 2900, karten: 143, kartenGrenze: 200, weitereFilialen: 0 }, HEUTE)
  assert.equal(z.art, 'KLEIN')
  assert.equal(z.betrag, '29 €')
  assert.equal(z.karten, 143)
  assert.equal(z.grenze, 200)
  assert.equal(z.anteil, 0.715)
  assert.equal(z.hoeherAb, null)
})

test('Datum in der Zukunft wird gezeigt, vergangenes nicht', () => {
  const basis = { preisArt: 'KLEIN', preisCent: 2900, karten: 230, kartenGrenze: 200, weitereFilialen: 0 }
  assert.equal(preisZeile({ ...basis, preisHoeherAb: '2026-12-01' }, HEUTE).hoeherAb, '2026-12-01')
  assert.equal(preisZeile({ ...basis, preisArt: 'GROSS', preisCent: 4900, preisHoeherAb: '2026-11-01' }, HEUTE).hoeherAb, null)
  assert.equal(preisZeile({ ...basis, preisHoeherAb: '2026-12-01' }, HEUTE).anteil, 1)
})

test('Anfrage hat keinen Betrag', () => {
  const z = preisZeile({ preisArt: 'ANFRAGE', preisCent: null, karten: 50, kartenGrenze: 200, weitereFilialen: 2 }, HEUTE)
  assert.equal(z.betrag, null)
  assert.equal(z.weitere, 2)
})

test('ohne Stand oder altes Backend: null', () => {
  assert.equal(preisZeile(null, HEUTE), null)
  assert.equal(preisZeile({ tarif: 'PRO' }, HEUTE), null)
})
