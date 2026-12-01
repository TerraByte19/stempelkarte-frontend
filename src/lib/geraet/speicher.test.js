import test from 'node:test'
import assert from 'node:assert/strict'
import { SCHLUESSEL, merken, vergessen, wiederherstellen } from './speicher.js'

function ablageAttrappe() {
  const m = new Map()
  return { getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k) }
}

test('Website: merken und vergessen nur im localStorage', () => {
  delete globalThis.Capacitor
  globalThis.localStorage = ablageAttrappe()
  merken('token', 'abc')
  assert.equal(localStorage.getItem('token'), 'abc')
  vergessen('token', 'shop')
  assert.equal(localStorage.getItem('token'), null)
})

test('wiederherstellen ist auf der Website sofort fertig', async () => {
  delete globalThis.Capacitor
  globalThis.localStorage = ablageAttrappe()
  await wiederherstellen()
  assert.equal(localStorage.getItem('token'), null)
})

test('gesichert werden genau die Anmeldedaten', () => {
  assert.deepEqual(SCHLUESSEL, ['token', 'shop', 'staffToken', 'staffTokenLabel'])
})
