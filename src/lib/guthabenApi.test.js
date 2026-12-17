import { test } from 'node:test'
import assert from 'node:assert/strict'
import { geraetAbgemeldet, guthabenAnfrage, serverText } from './guthabenApi.js'
import { istZahlcode } from './guthaben.js'
import { buchungsAnfrage } from './guthabenVorgang.js'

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

test('Zahlcode: nur der Vorsatz gilt gross und klein, gesendet wird Zeichen fuer Zeichen', async () => {
  const rest = 'aBcDeFgHiJkLmNoPqRsTuVwXyZ-_0123456789AbCdE'
  for (const code of [`SG:${rest}`, `sg:${rest}`, `Sg:${rest}`]) {
    assert.equal(istZahlcode(code), true)
    const anfragen = [
      { pfad: '/api/guthaben/stand', rumpf: { qrPayload: code } },
      ...['abbuchen', 'aufladen', 'storno'].map(aktion => buchungsAnfrage({ aktion, betragCents: 500, bookingId: 'B1', key: 'K' }, code)),
    ]
    for (const { pfad, rumpf } of anfragen) {
      let gesendet = null
      await guthabenAnfrage(pfad, { ...basis, rumpf, holen: async (url, opt) => { gesendet = { url, body: opt.body }; return antwort(200, {}) } })
      assert.equal(JSON.parse(gesendet.body).qrPayload, code, pfad)
      // Und nie in der Adresse.
      assert.equal(gesendet.url, `http://x${pfad}`)
    }
  }
})

test('Nur 401 heisst: Geraet abgemeldet', () => {
  assert.equal(geraetAbgemeldet({ status: 401, data: { error: 'Kein gueltiger Staff-Token' } }), true)
  for (const status of [0, -1, 200, 400, 403, 404, 409, 500]) assert.equal(geraetAbgemeldet({ status }), false)
  assert.equal(geraetAbgemeldet(null), false)
})
