import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { STILL_BEI_FEHLER, sollAbmelden } from './apiFehler.js'

const fehler = (status, config = {}) => ({ response: status ? { status } : undefined, config })

test('401 und 403 loggen aus - wie bisher', () => {
  assert.equal(sollAbmelden(fehler(401, { url: '/api/shop/me' })), true)
  assert.equal(sollAbmelden(fehler(403, { url: '/api/filiale/statistik' })), true)
})

test('andere Fehler und der Login selbst loggen nicht aus', () => {
  assert.equal(sollAbmelden(fehler(404, { url: '/api/shop/me' })), false)
  assert.equal(sollAbmelden(fehler(500, { url: '/api/shop/me' })), false)
  assert.equal(sollAbmelden(fehler(null, { url: '/api/shop/me' })), false)   // Netz weg
  assert.equal(sollAbmelden(fehler(401, { url: '/api/auth/login' })), false)
  assert.equal(sollAbmelden(undefined), false)
})

test('stille Anfragen (Mitteilungen) loggen auch bei 401/403 nicht aus', () => {
  for (const status of [401, 403, 404]) {
    assert.equal(sollAbmelden(fehler(status, { url: '/api/filiale/mitteilungen', ...STILL_BEI_FEHLER })), false)
  }
})

test('api.js entscheidet ueber sollAbmelden', () => {
  const quelle = readFileSync(new URL('../api.js', import.meta.url), 'utf8')
  assert.ok(quelle.includes('sollAbmelden(error)'), 'api.js nutzt sollAbmelden nicht')
})
