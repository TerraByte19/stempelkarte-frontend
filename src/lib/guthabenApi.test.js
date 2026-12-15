import { test } from 'node:test'
import assert from 'node:assert/strict'
import { guthabenAnfrage, serverText } from './guthabenApi.js'

const antwort = (status, json) => ({ status, json: async () => { if (json instanceof Error) throw json; return json } })
const basis = { basis: 'http://x', token: () => 'T1' }

test('POST mit Rumpf, GET ohne, immer mit Scanner-Zugang', async () => {
  const gesehen = []
  const holen = async (url, opt) => { gesehen.push([url, opt]); return antwort(200, { ok: true }) }
  assert.deepEqual(await guthabenAnfrage('/a', { ...basis, holen, rumpf: { n: 1 } }), { status: 200, data: { ok: true } })
  await guthabenAnfrage('/b', { ...basis, holen })
  assert.equal(gesehen[0][0], 'http://x/a')
  assert.equal(gesehen[0][1].method, 'POST')
  assert.equal(gesehen[0][1].body, '{"n":1}')
  assert.equal(gesehen[0][1].headers['X-Staff-Token'], 'T1')
  assert.equal(gesehen[1][1].method, 'GET')
  assert.equal(gesehen[1][1].body, undefined)
})

test('Netzfehler und Zeitablauf: status 0, kein Wurf', async () => {
  assert.equal((await guthabenAnfrage('/a', { ...basis, holen: async () => { throw new TypeError('Failed to fetch') } })).status, 0)
  const haengt = (url, { signal }) => new Promise((_, nein) => signal.addEventListener('abort', () => nein(new Error('abort'))))
  assert.equal((await guthabenAnfrage('/a', { ...basis, holen: haengt, timeoutMs: 5 })).status, 0)
})

test('nicht lesbare Antwort: Status bleibt, data null', async () => {
  assert.deepEqual(await guthabenAnfrage('/a', { ...basis, holen: async () => antwort(502, new Error('html')) }), { status: 502, data: null })
  assert.deepEqual(await guthabenAnfrage('/a', { ...basis, holen: async () => antwort(200, 'text') }), { status: 200, data: null })
})

test('Fehlertext: nur echte Saetze, keine Standardwoerter', () => {
  assert.equal(serverText({ error: 'Nur noch 5,00 € Guthaben' }), 'Nur noch 5,00 € Guthaben')
  for (const d of [null, {}, { error: '' }, { error: 7 }, { status: 404, error: 'Not Found', path: '/x' }, { error: 'Forbidden' }]) {
    assert.equal(serverText(d), null)
  }
})

test('anderer Laden im anderen Tab: nichts abgeschickt', async () => {
  let gerufen = false
  const r = await guthabenAnfrage('/a', { ...basis, token: () => { throw new Error() }, holen: async () => { gerufen = true } })
  assert.equal(r.status, -1)
  assert.equal(gerufen, false)
})
