import test from 'node:test'
import assert from 'node:assert/strict'
import { istNetzFehler, nachErneutVersuchen, netzfehlerZaehler, NETZFEHLER_FENSTER_MS } from './verbindung.js'

test('axios ohne Antwort: Netzfehler', () => {
  assert.equal(istNetzFehler({ code: 'ERR_NETWORK', message: 'Network Error' }), true)
  assert.equal(istNetzFehler({ message: 'Network Error' }), true)
})

test('Antwort vom Server ist kein Netzfehler', () => {
  assert.equal(istNetzFehler({ code: 'ERR_BAD_REQUEST', response: { status: 400 } }), false)
  assert.equal(istNetzFehler({ code: 'ERR_CANCELED' }), false)
  assert.equal(istNetzFehler(null), false)
})

test('online: ein einzelner Netzfehler zeigt die Anzeige nicht', () => {
  const z = netzfehlerZaehler()
  assert.equal(z.fehler(1000, true), false)
})

test('online: der zweite Netzfehler innerhalb von 10 s zeigt sie', () => {
  const z = netzfehlerZaehler()
  assert.equal(z.fehler(1000, true), false)
  assert.equal(z.fehler(1000 + NETZFEHLER_FENSTER_MS - 1, true), true)
})

test('online: zwei Netzfehler weiter als 10 s auseinander zeigen sie nicht', () => {
  const z = netzfehlerZaehler()
  assert.equal(z.fehler(1000, true), false)
  assert.equal(z.fehler(1000 + NETZFEHLER_FENSTER_MS, true), false)
  assert.equal(z.fehler(1000 + NETZFEHLER_FENSTER_MS + 5, true), true)
})

test('Browser meldet offline: sofort', () => {
  const z = netzfehlerZaehler()
  assert.equal(z.fehler(1000, false), true)
})

test('nach zuruecksetzen zaehlt es von vorn', () => {
  const z = netzfehlerZaehler()
  z.fehler(1000, true)
  z.zuruecksetzen()
  assert.equal(z.fehler(1001, true), false)
})

test('Erneut versuchen: online nur ausblenden, sonst neu laden', () => {
  assert.equal(nachErneutVersuchen(true), 'ausblenden')
  assert.equal(nachErneutVersuchen(false), 'neu_laden')
  assert.equal(nachErneutVersuchen(undefined), 'neu_laden')
})
