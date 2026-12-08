import test from 'node:test'
import assert from 'node:assert/strict'
import { nurWeb, startZiel } from './appModus.js'

const leer = { token: null, staffToken: null, filiale: false, app: false, standalone: false }

test('Website, ausgeloggt: Werbeseite wie bisher', () => {
  assert.equal(startZiel(leer), 'werbung')
})

test('installierte PWA, ausgeloggt: Login wie bisher', () => {
  assert.equal(startZiel({ ...leer, standalone: true }), 'login')
})

test('App, ausgeloggt: immer Login, nie die Werbeseite', () => {
  assert.equal(startZiel({ ...leer, app: true }), 'login')
})

test('Inhaber, Filiale, Scanner-Geraet: wie bisher, in App und Web', () => {
  for (const app of [true, false]) {
    assert.equal(startZiel({ ...leer, app, token: 'x' }), 'laden')
    assert.equal(startZiel({ ...leer, app, token: 'x', filiale: true }), 'filiale')
    assert.equal(startZiel({ ...leer, app, staffToken: 'abc12345' }), 'scanner')
    assert.equal(startZiel({ ...leer, app, staffToken: 'undefined' }), app ? 'login' : 'werbung')
  }
})

test('Nur-Web-Routen: Werbung, Admin, Testseiten, Rechtstexte', () => {
  for (const p of ['/demo', '/branchen/cafe', '/admin', '/scanner-test', '/tools/bewertungslink', '/impressum', '/datenschutz', '/konto-loeschen', '/agb', '/zahlung/fertig', '/preise', '/pricing', '/anmelden', '/anmeldung/bestaetigen', '/drucken']) {
    assert.equal(nurWeb(p), true, p)
  }
  for (const p of ['/', '/login', '/scanner', '/karten', '/profil', '/scanner-setup', '/demonstration', '/druckerei', '/einrichtung']) {
    assert.equal(nurWeb(p), false, p)
  }
})
