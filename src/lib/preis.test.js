import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { betragZusammen, euro, preisZeile } from './preis.js'

test('euro: glatt ohne Komma, sonst zwei Stellen', () => {
  assert.equal(euro(4900), '49 €')
  assert.equal(euro(3950), '39,50 €')
  assert.equal(euro(0), '0 €')
})

test('betragZusammen: Zahl und Eurozeichen trennen sich nie', () => {
  assert.equal(betragZusammen('44 € statt 49 €, 1.008 € gesamt'), '44\u00a0€ statt 49\u00a0€, 1.008\u00a0€ gesamt')
  assert.equal(betragZusammen('€49 per month'), '€49 per month')
})

// ".lp p { margin: 0 }" ist staerker als eine einzelne Klasse: ohne ".lp p"
// im Selektor wirkt der Abstand unter "Alle Funktionen ansehen" nicht.
test('Preis-Fusszeile schlaegt die Absatz-Regel der Startseite', () => {
  const css = readFileSync(new URL('../pages/Landing/Landing.css', import.meta.url), 'utf8')
  assert.match(css, /\.lp p\.lp-price-foot \{[^}]*margin-top: 14px/)
})

test('ein Preis fuer alle', () => {
  const z = preisZeile({ preisArt: 'NORMAL', preisCent: 4900, karten: 430, weitereFilialen: 0 })
  assert.equal(z.art, 'NORMAL')
  assert.equal(z.betrag, '49 €')
})

test('Filialen und fester Preis', () => {
  assert.equal(preisZeile({ preisArt: 'FILIALEN', preisCent: 7800, weitereFilialen: 1 }).weitere, 1)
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
