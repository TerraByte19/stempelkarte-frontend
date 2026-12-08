import { test } from 'node:test'
import assert from 'node:assert/strict'
import { einzelLinkAbschalten, einzelLinkLaden } from './einzelLink.js'

const http = (status, data) => { const e = new Error('http'); e.response = { status, data }; return e }

test('laden: richtiger Endpunkt, meldet vorhanden oder nicht', async () => {
  const aufrufe = []
  const api = { get: async url => { aufrufe.push(url); return { data: { vorhanden: true } } } }
  assert.equal(await einzelLinkLaden(api, 'CARD 1'), true)
  assert.deepEqual(aufrufe, ['/api/shop/cards/CARD%201/nfc-tags/einzel-link'])

  assert.equal(await einzelLinkLaden({ get: async () => ({ data: { vorhanden: false } }) }, 'C'), false)
})

test('laden: aelteres Backend oder Fehler heisst unbekannt, kein Knopf', async () => {
  // 404 waehrend des Render-Deploys: den Weg gibt es noch nicht.
  assert.equal(await einzelLinkLaden({ get: async () => { throw http(404) } }, 'C'), null)
  assert.equal(await einzelLinkLaden({ get: async () => { throw new Error('Network Error') } }, 'C'), null)
  // Antwort ohne das Feld (z. B. HTML-Fehlerseite) zaehlt nicht als "vorhanden".
  assert.equal(await einzelLinkLaden({ get: async () => ({ data: '<html>' }) }, 'C'), null)
  assert.equal(await einzelLinkLaden({ get: async () => ({ data: { vorhanden: 'ja' } }) }, 'C'), null)
})

test('abschalten: DELETE auf den richtigen Endpunkt', async () => {
  const aufrufe = []
  const api = { delete: async url => { aufrufe.push(url); return { data: { vorhanden: false } } } }
  assert.deepEqual(await einzelLinkAbschalten(api, 'CARD-1'), { aus: true })
  assert.deepEqual(aufrufe, ['/api/shop/cards/CARD-1/nfc-tags/einzel-link'])
})

test('abschalten: Antwort verloren, Server hat aber abgeschaltet', async () => {
  const api = {
    delete: async () => { throw new Error('timeout') },
    get: async () => ({ data: { vorhanden: false } }),
  }
  assert.deepEqual(await einzelLinkAbschalten(api, 'C'), { aus: true })
})

test('abschalten: echter Fehler mit Meldung des Backends', async () => {
  const api = {
    delete: async () => { throw http(400, { error: 'Das gibt es nur im Tarif Kette.' }) },
    get: async () => ({ data: { vorhanden: true } }),
  }
  assert.deepEqual(await einzelLinkAbschalten(api, 'C'),
    { aus: false, meldung: 'Das gibt es nur im Tarif Kette.' })
})

test('abschalten: Fehler und Stand unbekannt bleibt ein Fehler', async () => {
  const api = {
    delete: async () => { throw new Error('Network Error') },
    get: async () => { throw new Error('Network Error') },
  }
  assert.deepEqual(await einzelLinkAbschalten(api, 'C'), { aus: false, meldung: null })
})
