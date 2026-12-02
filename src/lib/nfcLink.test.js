import { test } from 'node:test'
import assert from 'node:assert/strict'
import { darfNfcErneuern, neuerNfcLink, nfcNeuFehlerKey } from './nfcLink.js'

function token(payload) {
  const b64 = o => btoa(JSON.stringify(o)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
  return `${b64({ alg: 'HS256' })}.${b64(payload)}.unterschrift`
}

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

test('neuer Link: 404 = Server noch nicht so weit, 403 = keine Berechtigung', async () => {
  const mit = status => ({ post: async () => { throw { response: { status } } } })
  await assert.rejects(() => neuerNfcLink(mit(404), 'C'), e => e.art === 'alt')
  await assert.rejects(() => neuerNfcLink(mit(403), 'C'), e => e.art === 'verboten')
  await assert.rejects(() => neuerNfcLink(mit(401), 'C'), e => e.art === 'verboten')
  await assert.rejects(() => neuerNfcLink(mit(500), 'C'), e => e.art === 'fehler')
  // Kein Netz: axios liefert gar keine response.
  const offline = { post: async () => { throw new Error('Network Error') } }
  await assert.rejects(() => neuerNfcLink(offline, 'C'), e => e.art === 'fehler')
})

test('jede Fehlerart hat einen eigenen Text', () => {
  assert.equal(nfcNeuFehlerKey('alt'), 'nfc_neu_err_alt')
  assert.equal(nfcNeuFehlerKey('verboten'), 'nfc_neu_err_verboten')
  assert.equal(nfcNeuFehlerKey('fehler'), 'nfc_neu_err')
  assert.equal(nfcNeuFehlerKey(undefined), 'nfc_neu_err')
})

test('alle Texte des Knopfs gibt es auf Deutsch (die anderen Sprachen prueft i18n.test)', async () => {
  const { translations } = await import('../i18n.js')
  const keys = ['nfc_neu', 'nfc_neu_frage', 'nfc_neu_wann', 'nfc_neu_ja', 'nfc_neu_abbrechen',
    'nfc_neu_ok', nfcNeuFehlerKey('fehler'), nfcNeuFehlerKey('alt'), nfcNeuFehlerKey('verboten')]
  const fehlt = keys.filter(k => !(k in translations.de))
  assert.deepEqual(fehlt, [])
})
