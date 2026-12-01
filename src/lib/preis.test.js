import test from 'node:test'
import assert from 'node:assert/strict'
import { euro, preisZeile } from './preis.js'

test('euro: glatt ohne Komma, sonst zwei Stellen', () => {
  assert.equal(euro(3900), '39 €')
  assert.equal(euro(3950), '39,50 €')
  assert.equal(euro(0), '0 €')
})

test('ein Preis fuer alle', () => {
  const z = preisZeile({ preisArt: 'NORMAL', preisCent: 3900, karten: 430, weitereFilialen: 0 })
  assert.equal(z.art, 'NORMAL')
  assert.equal(z.betrag, '39 €')
})

test('Filialen und fester Preis', () => {
  assert.equal(preisZeile({ preisArt: 'FILIALEN', preisCent: 6800, weitereFilialen: 1 }).weitere, 1)
  assert.equal(preisZeile({ preisArt: 'FEST', preisCent: 2000 }).betrag, '20 €')
})

test('Anfrage hat keinen Betrag', () => {
  const z = preisZeile({ preisArt: 'ANFRAGE', preisCent: null, weitereFilialen: 2 })
  assert.equal(z.betrag, null)
  assert.equal(z.weitere, 2)
})

test('ohne Stand oder altes Backend: null', () => {
  assert.equal(preisZeile(null), null)
  assert.equal(preisZeile({ tarif: 'PRO' }), null)
})
