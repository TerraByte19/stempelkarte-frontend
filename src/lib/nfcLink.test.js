import { test } from 'node:test'
import assert from 'node:assert/strict'
import { darfNfcErneuern, neuerNfcLink, nfcLinkErneuern, nfcNeuFehlerKey } from './nfcLink.js'

function token(payload) {
  const b64 = o => btoa(JSON.stringify(o)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
  return `${b64({ alg: 'HS256' })}.${b64(payload)}.unterschrift`
}

const http = (status, data) => { const e = new Error('http'); e.response = { status, data }; return e }

test('nur der Inhaber darf den NFC-Link erneuern', () => {
  assert.equal(darfNfcErneuern(token({ sub: 'SHOP-1', role: 'SHOP' })), true)
  // Support-Zugang aus dem Admin-Panel ist ein Inhaber-Token.
  assert.equal(darfNfcErneuern(token({ sub: 'SHOP-1', role: 'SHOP', support: true })), true)
})

test('Unterkonto, Mitarbeitergeraet und kaputter Token duerfen nicht', () => {
  assert.equal(darfNfcErneuern(token({ sub: 'FZ-1', role: 'FILIALE' })), false)
  // Mitarbeitergeraete haben gar keinen Inhaber-Token, nur den staffToken.
  assert.equal(darfNfcErneuern(null), false)
  assert.equal(darfNfcErneuern(''), false)
  assert.equal(darfNfcErneuern('kein.token'), false)
  // Ohne Rolle laesst das Backend die Anfrage anonym - also kein Knopf.
  assert.equal(darfNfcErneuern(token({ sub: 'SHOP-1' })), false)
})

test('neuer Link: richtiger Endpunkt, gibt die neue Adresse zurueck', async () => {
  const aufrufe = []
  const api = {
    post: async (url) => {
      aufrufe.push(url)
      return { data: { url: 'https://x.de/t/neu123', token: 'neu123' } }
    },
  }
  const url = await neuerNfcLink(api, 'CARD-1')
  assert.equal(url, 'https://x.de/t/neu123')
  assert.deepEqual(aufrufe, ['/api/shop/cards/CARD-1/nfc/neu'])
})

test('neuer Link: Antwort ohne Adresse ist ein Fehler, kein leeres Feld', async () => {
  const api = { post: async () => ({ data: {} }) }
  await assert.rejects(() => neuerNfcLink(api, 'CARD-1'), e => e.art === 'fehler')
})

test('404 ohne Meldung = Server kennt den Weg noch nicht, 404 mit Meldung = normaler Fehler', async () => {
  const wirft = err => ({ post: async () => { throw err } })
  await assert.rejects(() => neuerNfcLink(wirft(http(404)), 'C'), e => e.art === 'alt')
  await assert.rejects(() => neuerNfcLink(wirft(http(404, '')), 'C'), e => e.art === 'alt')
  // Karte inzwischen geloescht: das Backend sagt es selbst.
  await assert.rejects(() => neuerNfcLink(wirft(http(404, { error: 'Karte nicht gefunden' })), 'C'),
    e => e.art === 'fehler')
  await assert.rejects(() => neuerNfcLink(wirft(http(500, { error: 'x' })), 'C'), e => e.art === 'fehler')
  // Kein Netz: axios liefert gar keine response.
  await assert.rejects(() => neuerNfcLink(wirft(new Error('Network Error')), 'C'), e => e.art === 'fehler')
})

test('Erneuern klappt: neuer Link, kein Nachladen', async () => {
  let gets = 0
  const api = { post: async () => ({ data: { url: 'https://x.de/t/neu' } }), get: async () => { gets++ } }
  assert.deepEqual(await nfcLinkErneuern(api, 'C', 'https://x.de/t/alt'),
    { url: 'https://x.de/t/neu', erneuert: true })
  assert.equal(gets, 0)
})

test('Zeitueberschreitung, Server hat aber getauscht: gilt als erneuert', async () => {
  const aufrufe = []
  const api = {
    post: async () => { throw new Error('timeout of 10000ms exceeded') },
    get: async url => { aufrufe.push(url); return { data: { url: 'https://x.de/t/neu' } } },
  }
  assert.deepEqual(await nfcLinkErneuern(api, 'C', 'https://x.de/t/alt'),
    { url: 'https://x.de/t/neu', erneuert: true })
  assert.deepEqual(aufrufe, ['/api/shop/cards/C/nfc'])
})

test('Fehler, Server hat nicht getauscht: alter Link bleibt, Fehler wird gemeldet', async () => {
  const api = {
    post: async () => { throw http(500, { error: 'x' }) },
    get: async () => ({ data: { url: 'https://x.de/t/alt' } }),
  }
  assert.deepEqual(await nfcLinkErneuern(api, 'C', 'https://x.de/t/alt'),
    { url: 'https://x.de/t/alt', erneuert: false, art: 'fehler' })
})

test('Fehler und Nachladen klappt auch nicht: kein Link im Feld', async () => {
  const api = {
    post: async () => { throw http(404) },
    get: async () => { throw new Error('Network Error') },
  }
  assert.deepEqual(await nfcLinkErneuern(api, 'C', 'https://x.de/t/alt'),
    { url: null, erneuert: false, art: 'alt' })
})

test('jede Fehlerart hat einen Text', () => {
  assert.equal(nfcNeuFehlerKey('alt'), 'nfc_neu_err_alt')
  assert.equal(nfcNeuFehlerKey('fehler'), 'nfc_neu_err')
  assert.equal(nfcNeuFehlerKey(undefined), 'nfc_neu_err')
})
