import test from 'node:test'
import assert from 'node:assert/strict'
import { istNetzFehler } from './verbindung.js'

test('axios ohne Antwort: Netzfehler', () => {
  assert.equal(istNetzFehler({ code: 'ERR_NETWORK', message: 'Network Error' }), true)
  assert.equal(istNetzFehler({ message: 'Network Error' }), true)
})

test('Antwort vom Server ist kein Netzfehler', () => {
  assert.equal(istNetzFehler({ code: 'ERR_BAD_REQUEST', response: { status: 400 } }), false)
  assert.equal(istNetzFehler({ code: 'ERR_CANCELED' }), false)
  assert.equal(istNetzFehler(null), false)
})
