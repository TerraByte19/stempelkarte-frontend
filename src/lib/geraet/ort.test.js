import test from 'node:test'
import assert from 'node:assert/strict'
import { alsPosition, fehlerCode, ortVerfuegbar } from './ort.js'

test('Capacitor-Position in Browser-Form', () => {
  const p = alsPosition({ coords: { latitude: 52.5, longitude: 13.4, accuracy: 12, altitude: null }, timestamp: 1 })
  assert.deepEqual(p, { coords: { latitude: 52.5, longitude: 13.4, accuracy: 12 } })
})

test('Website ohne Geolocation: nicht verfuegbar', () => {
  delete globalThis.Capacitor
  const alt = globalThis.navigator
  Object.defineProperty(globalThis, 'navigator', { value: {}, configurable: true })
  try {
    assert.equal(ortVerfuegbar(), false)
  } finally {
    Object.defineProperty(globalThis, 'navigator', { value: alt, configurable: true })
  }
})

test('Plugin-Fehler bekommen die Codes des Browsers', () => {
  assert.equal(fehlerCode({ code: 'OS-PLUG-GLOC-0010' }), 3)
  assert.equal(fehlerCode({ code: 'OS-PLUG-GLOC-0003' }), 1)
  assert.equal(fehlerCode({ code: 'OS-PLUG-GLOC-0007' }), 2)
  assert.equal(fehlerCode(new Error('weg')), 2)
  assert.equal(fehlerCode(undefined), 2)
})

test('App: immer verfuegbar (Plugin)', () => {
  globalThis.Capacitor = { isNativePlatform: () => true, getPlatform: () => 'ios' }
  assert.equal(ortVerfuegbar(), true)
  delete globalThis.Capacitor
})
