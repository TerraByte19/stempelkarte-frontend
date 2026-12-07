import { test } from 'node:test'
import assert from 'node:assert/strict'
import { naechsterFokus } from './fokusFalle.js'

const a = { n: 'a' }, b = { n: 'b' }, c = { n: 'c' }

test('Tab am Ende springt zum Anfang, Shift+Tab am Anfang zum Ende', () => {
  assert.equal(naechsterFokus([a, b, c], c, false), a)
  assert.equal(naechsterFokus([a, b, c], a, true), c)
})

test('in der Mitte macht der Browser weiter', () => {
  assert.equal(naechsterFokus([a, b, c], b, false), null)
  assert.equal(naechsterFokus([a, b, c], b, true), null)
  assert.equal(naechsterFokus([a, b, c], a, false), null)
})

test('Fokus ausserhalb (z.B. Knopf gerade gesperrt): zurueck in den Dialog', () => {
  assert.equal(naechsterFokus([a, b], { n: 'body' }, false), a)
  assert.equal(naechsterFokus([a, b], { n: 'body' }, true), b)
})

test('nichts fokussierbar: der Dialog selbst haelt den Fokus', () => {
  assert.equal(naechsterFokus([], a, false), 'dialog')
})

test('ein einziges Element: Tab bleibt darauf', () => {
  assert.equal(naechsterFokus([a], a, false), a)
  assert.equal(naechsterFokus([a], a, true), a)
})
