import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { ablaufMerken, ablaufVergessen, anmeldungStatt, loginAdresse, zielAusPfad, zielNachLogin } from './loginZiel.js'

const speicher = () => {
  const m = new Map()
  return { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, v), removeItem: k => m.delete(k) }
}

test('Inhaber landet nach dem Login auf der Seite aus dem Link', () => {
  assert.equal(loginAdresse('/profil'), '/login?ziel=profil')
  assert.equal(zielNachLogin('?ziel=profil', false), '/profil')
  assert.equal(loginAdresse('/Profil/'), '/login?ziel=profil')
})

test('Ohne Ziel oder mit unbekanntem Pfad geht es auf den Start', () => {
  for (const p of ['/', '/login', '/scanner', '/admin', '/gibtsnicht', '/profil/x', '', undefined]) {
    assert.equal(loginAdresse(p), '/login', String(p))
  }
  assert.equal(zielNachLogin('', false), '/')
  assert.equal(zielNachLogin(undefined, false), '/')
})

test('Nie auf eine fremde Adresse, auch nicht mit //, \\ oder kodiert', () => {
  for (const z of ['https://boese.de', '//boese.de', '/\\boese.de', '\\\\boese.de', '%2F%2Fboese.de', '%252F%252Fboese.de',
    'https:%2F%2Fboese.de', 'javascript:alert(1)', '/profil', 'profil/../../boese', 'profil@boese.de', 'profil%0A',
    '%09//boese.de', 'constructor', '__proto__', 'admin', 'Profil']) {
    assert.equal(zielNachLogin('?ziel=' + z, false), '/', z)
    assert.equal(zielNachLogin('?ziel=' + z, true), '/', z)
  }
  for (const p of ['//boese.de', '/\\boese.de', '/%2Fboese.de', '//profil', '/profil\n']) {
    assert.equal(zielAusPfad(p), null, p)
  }
})

test('Filiale: nur ihre eigenen Seiten, sonst ihr Start', () => {
  assert.equal(loginAdresse('/geraete'), '/login?ziel=geraete')
  assert.equal(zielNachLogin('?ziel=geraete', true), '/geraete')
  assert.equal(zielNachLogin('?ziel=profil', true), '/')
  assert.equal(zielNachLogin('?ziel=geraete', false), '/')
})

test('Ohne Login zur Anmeldung, "/" und unbekannte Pfade bleiben', () => {
  const s = speicher()
  assert.equal(anmeldungStatt('/profil', 'werbung', s), '/login?ziel=profil')
  assert.equal(anmeldungStatt('/profil', 'login', s), '/login?ziel=profil')
  assert.equal(anmeldungStatt('/', 'werbung', s), null)
  assert.equal(anmeldungStatt('/gibtsnicht', 'werbung', s), null)
  assert.equal(anmeldungStatt('/profil', 'laden', s), null)
  assert.equal(anmeldungStatt('/profil', 'filiale', s), null)
})

test('Scanner-Geraet und Kiosk bleiben im Scanner, der Browser des Inhabers nach dem Ablauf nicht', () => {
  const s = speicher()
  assert.equal(anmeldungStatt('/profil', 'scanner', s), null)
  ablaufMerken(s)
  assert.equal(anmeldungStatt('/profil', 'scanner', s), '/login?ziel=profil')
  assert.equal(anmeldungStatt('/', 'scanner', s), null)
  ablaufVergessen(s)
  assert.equal(anmeldungStatt('/profil', 'scanner', s), null)
})

test('Jede Seite des Ladens in App.jsx steht in der Liste', () => {
  const app = readFileSync(new URL('../App.jsx', import.meta.url), 'utf8')
  const kinder = app.slice(app.indexOf('{filiale ? ('), app.indexOf('{/* App: Adressen der Website'))
  const pfade = [...kinder.matchAll(/<Route path="([a-z]+)"/g)].map(m => m[1])
  assert.ok(pfade.length >= 9)
  for (const p of pfade) assert.equal(zielAusPfad('/' + p), p, p)
})
