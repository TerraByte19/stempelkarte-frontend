import test from 'node:test'
import assert from 'node:assert/strict'
import { einloesenHinweis, hatEinloesenSchalter, neuerZugang } from './einloesenSchalter.js'

test('Schalter nur fuer Aushilfe, Tablet und Scan-Display', () => {
  assert.equal(hatEinloesenSchalter('AUSHILFE'), true)
  assert.equal(hatEinloesenSchalter('KIOSK'), true)
  assert.equal(hatEinloesenSchalter('ANZEIGE'), true)
  assert.equal(hatEinloesenSchalter('MITARBEITER'), false)
  assert.equal(hatEinloesenSchalter(undefined), false)
})

test('Hinweis: Kunden loesen selbst ein (Tablet/Display), Aushilfe am Scanner', () => {
  assert.equal(einloesenHinweis('KIOSK'), 'team_einloesen_hint_selbst')
  assert.equal(einloesenHinweis('ANZEIGE'), 'team_einloesen_hint_selbst')
  assert.equal(einloesenHinweis('AUSHILFE'), 'team_einloesen_hint_aushilfe')
  assert.equal(einloesenHinweis('MITARBEITER'), null)
})

test('Neuer Zugang: Schalter nur mit passender Rolle, Standard aus', () => {
  assert.deepEqual(neuerZugang(' Tablet ', 'KIOSK', 'HAUPT', true),
      { label: 'Tablet', rolle: 'KIOSK', ortId: 'HAUPT', einloesenErlaubt: true })
  assert.deepEqual(neuerZugang('Samstag', 'AUSHILFE', 'HAUPT'),
      { label: 'Samstag', rolle: 'AUSHILFE', ortId: 'HAUPT', einloesenErlaubt: false })
  // Haken von vorher, dann auf Mitarbeiter gewechselt: nichts mitschicken.
  assert.deepEqual(neuerZugang('Ana', 'MITARBEITER', 'HAUPT', true),
      { label: 'Ana', rolle: 'MITARBEITER', ortId: 'HAUPT' })
})
