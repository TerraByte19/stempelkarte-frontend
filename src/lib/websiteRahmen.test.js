import test from 'node:test'
import assert from 'node:assert/strict'
import { ohneWebsiteRahmen } from './websiteRahmen.js'

function speicher() {
  const m = new Map()
  return { getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)) }
}

test('Website: ohne ?app=1 bleibt Kopf und Fuss', () => {
  assert.equal(ohneWebsiteRahmen('', speicher()), false)
  assert.equal(ohneWebsiteRahmen('?app=0', speicher()), false)
  assert.equal(ohneWebsiteRahmen('?x=1', speicher()), false)
})

test('Aus der App (?app=1): ohne Rahmen, auch auf der naechsten Rechtsseite im selben Tab', () => {
  const s = speicher()
  assert.equal(ohneWebsiteRahmen('?app=1', s), true)
  assert.equal(ohneWebsiteRahmen('', s), true)
})

test('Ohne Speicher (gesperrt) wirkt nur der Parameter', () => {
  const kaputt = { getItem() { throw new Error('x') }, setItem() { throw new Error('x') } }
  assert.equal(ohneWebsiteRahmen('?app=1', kaputt), true)
  assert.equal(ohneWebsiteRahmen('', kaputt), false)
  assert.equal(ohneWebsiteRahmen('', undefined), false)
})
