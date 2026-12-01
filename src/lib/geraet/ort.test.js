import test from 'node:test'
import assert from 'node:assert/strict'
import { alsPosition, ortVerfuegbar } from './ort.js'

test('Capacitor-Position in Browser-Form', () => {
  const p = alsPosition({ coords: { latitude: 52.5, longitude: 13.4, accuracy: 12, altitude: null }, timestamp: 1 })
  assert.deepEqual(p, { coords: { latitude: 52.5, longitude: 13.4, accuracy: 12 } })
})

test('Website ohne Geolocation: nicht verfuegbar', () => {
  delete globalThis.Capacitor
  const alt = globalThis.navigator
  Object.defineProperty(globalThis, 'navigator', { value: {}, configurable: true })
  assert.equal(ortVerfuegbar(), false)
  Object.defineProperty(globalThis, 'navigator', { value: alt, configurable: true })
})

test('App: immer verfuegbar (Plugin)', () => {
  globalThis.Capacitor = { isNativePlatform: () => true, getPlatform: () => 'ios' }
  assert.equal(ortVerfuegbar(), true)
  delete globalThis.Capacitor
})
