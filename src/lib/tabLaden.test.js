import { test, beforeEach } from 'node:test'
import assert from 'node:assert/strict'
import { Buffer } from 'node:buffer'
import { tabBinden, tabLoesen, tabLage, tabNamen, tabFremd, brauchtLaden, pruefeAnfrage, geraeteToken } from './tabLaden.js'
import { supportStarten, supportBeenden } from './supportZugang.js'

function token(payload) {
  const b64 = o => Buffer.from(JSON.stringify(o)).toString('base64url')
  return `${b64({ alg: 'HS256' })}.${b64(payload)}.unterschrift`
}

function speicher(start = {}) {
  const daten = { ...start }
  return {
    daten,
    setItem: (k, v) => { daten[k] = String(v) },
    getItem: k => (k in daten ? daten[k] : null),
    removeItem: k => { delete daten[k] },
  }
}

const inhaber = (id, mehr) => token({ sub: id, role: 'SHOP', ...mehr })
const filiale = (id, shop) => token({ sub: id, role: 'FILIALE', shop, ver: 0 })
const laden = (id, name, staff) => speicher({
  token: inhaber(id), shop: JSON.stringify({ id, name }), ...(staff ? { staffToken: staff } : {}),
})
const ANDERER = { code: 'ANDERER_LADEN' }

beforeEach(tabLoesen)

test('Support-Zugang auf Laden B: Tab von Laden A schickt nichts mehr', () => {
  const s = laden('A', 'Café A', 'STAFF-A')
  tabBinden(s)
  pruefeAnfrage('/api/shop/me', s)
  assert.equal(geraeteToken(s), 'STAFF-A')

  supportStarten(s, { token: inhaber('B', { support: true }), shopId: 'B', name: 'Café B' })
  assert.equal(tabLage(s), 'fremd')
  assert.throws(() => pruefeAnfrage('/api/shop/me', s), ANDERER)
  assert.throws(() => geraeteToken(s), ANDERER)
  assert.deepEqual(tabNamen(s), { alt: 'Café A', neu: 'Café B' })
})

test('zweites tabBinden aendert nichts: der Tab bleibt bei seinem Laden', () => {
  const s = laden('A', 'A')
  tabBinden(s)
  s.setItem('token', inhaber('B'))
  tabBinden(s)
  assert.equal(tabLage(s), 'fremd')
})

test('neues Token desselben Ladens ist kein Wechsel', () => {
  const s = laden('A', 'A', 'STAFF-1')
  tabBinden(s)
  s.setItem('token', inhaber('A', { iat: 2 }))
  s.setItem('staffToken', 'STAFF-2')
  assert.equal(tabLage(s), 'gleich')
  assert.equal(geraeteToken(s), 'STAFF-2')
  s.setItem('token', inhaber('A', { support: true }))
  assert.equal(tabLage(s), 'gleich')
})

test('abgemeldet in einem anderen Tab: keine Meldung, der Server lehnt ab', () => {
  const s = laden('A', 'A', 'STAFF-A')
  tabBinden(s)
  supportBeenden(s)
  assert.equal(tabLage(s), 'leer')
  assert.doesNotThrow(() => pruefeAnfrage('/api/shop/me', s))
  assert.equal(geraeteToken(s), null)
})

test('abgemeldet und danach als anderer Laden angemeldet wird erkannt, zurueck zu A geht es weiter', () => {
  const s = laden('A', 'A')
  tabBinden(s)
  supportBeenden(s)
  s.setItem('token', inhaber('B'))
  assert.equal(tabLage(s), 'fremd')
  s.setItem('token', inhaber('A'))
  assert.equal(tabLage(s), 'gleich')
})

test('zwei Filialen derselben Kette und der Inhaber sind verschiedene Logins', () => {
  const s = speicher({ token: filiale('FZ-1', 'K'), shop: JSON.stringify({ id: 'K', name: 'Kette', ortLabel: 'Nord' }) })
  tabBinden(s)
  s.setItem('token', filiale('FZ-2', 'K'))
  s.setItem('shop', JSON.stringify({ id: 'K', name: 'Kette', ortLabel: 'Süd' }))
  assert.equal(tabLage(s), 'fremd')
  assert.deepEqual(tabNamen(s), { alt: 'Kette, Nord', neu: 'Kette, Süd' })
  s.setItem('token', inhaber('K'))
  assert.equal(tabLage(s), 'fremd')
  s.setItem('token', filiale('FZ-1', 'K'))
  assert.equal(tabLage(s), 'gleich')
})

test('Mitarbeiter-Geraet ohne Login: es zaehlt der Scanner-Zugang', () => {
  const s = speicher({ staffToken: 'GERAET-1' })
  tabBinden(s)
  assert.equal(geraeteToken(s), 'GERAET-1')
  // Inhaber meldet sich daneben an, gleicher Zugang: der Scanner laeuft weiter.
  s.setItem('token', inhaber('A'))
  assert.equal(geraeteToken(s), 'GERAET-1')
  s.setItem('staffToken', 'GERAET-2')
  assert.throws(() => geraeteToken(s), ANDERER)
  assert.equal(tabNamen(s), null)
})

test('Inhaber abgemeldet, Browser wird zum Geraet eines anderen Ladens', () => {
  const s = laden('A', 'A', 'STAFF-A')
  tabBinden(s)
  supportBeenden(s)
  s.setItem('staffToken', 'STAFF-B')
  assert.throws(() => geraeteToken(s), ANDERER)
})

test('Login-Seite loest den Tab: der neue Login wird nicht aufgehalten', () => {
  const s = laden('A', 'A')
  tabBinden(s)
  tabLoesen()
  s.setItem('token', inhaber('B'))
  assert.doesNotThrow(() => pruefeAnfrage('/api/shop/staff-tokens', s))
  tabBinden(s)
  assert.equal(tabLage(s), 'gleich')
})

test('ohne Anmeldung wird nichts gemerkt (Login, Werbeseite, "undefined")', () => {
  const s = speicher({ token: 'undefined', staffToken: 'null' })
  tabBinden(s)
  s.setItem('token', inhaber('B'))
  assert.equal(tabLage(s), 'gleich')
})

test('kaputter Laden-Eintrag oder gesperrter Speicher wirft nicht', () => {
  const s = laden('A', 'A')
  s.setItem('shop', '{kaputt')
  tabBinden(s)
  s.setItem('token', inhaber('B'))
  assert.equal(tabNamen(s), null)
  assert.equal(tabFremd(s), true)
  assert.equal(tabLage({ getItem() { throw new Error('gesperrt') } }), 'leer')
})

test('nur Anfragen mit Laden-Login werden geprueft', () => {
  for (const url of ['/api/shop', '/api/shop/me', '/api/filiale/geraete']) assert.equal(brauchtLaden(url), true, url)
  for (const url of ['/api/auth/login', '/api/public/anmeldung', '/api/shopping', undefined]) assert.equal(brauchtLaden(url), false, String(url))
  const s = laden('A', 'A')
  tabBinden(s)
  s.setItem('token', inhaber('B'))
  assert.doesNotThrow(() => pruefeAnfrage('/api/auth/login', s))
})
