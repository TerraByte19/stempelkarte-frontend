import test from 'node:test'
import assert from 'node:assert/strict'
import { appPlattform, istApp } from './plattform.js'

test('ohne Capacitor: Website', () => {
  delete globalThis.Capacitor
  assert.equal(istApp(), false)
  assert.equal(appPlattform(), 'web')
})

test('Capacitor-Objekt im Browser (Plugin geladen): trotzdem Website', () => {
  globalThis.Capacitor = { isNativePlatform: () => false, getPlatform: () => 'web' }
  assert.equal(istApp(), false)
  assert.equal(appPlattform(), 'web')
  delete globalThis.Capacitor
})

test('native Huelle: App mit Plattform', () => {
  globalThis.Capacitor = { isNativePlatform: () => true, getPlatform: () => 'android' }
  assert.equal(istApp(), true)
  assert.equal(appPlattform(), 'android')
  delete globalThis.Capacitor
})
