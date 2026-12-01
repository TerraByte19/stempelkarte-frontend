import test from 'node:test'
import assert from 'node:assert/strict'
import { hapticArt, vibriere } from './haptik.js'

test('Ergebnis des Scanners: Erfolg oder Fehler', () => {
  assert.equal(hapticArt({ success: true }), 'erfolg')
  assert.equal(hapticArt({ success: false }), 'fehler')
  assert.equal(hapticArt(null), null)
})

test('Website: vibriere tut nichts und wirft nicht', () => {
  delete globalThis.Capacitor
  assert.doesNotThrow(() => vibriere('erfolg'))
})
