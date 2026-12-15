import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { zoomErlaubt, viewportInhalt } from './zoom.js'

const web = (pfad, ziel = 'werbung') => zoomErlaubt({ pfad, ziel, app: false })

test('Startseite fuer Besucher: Zoom erlaubt', () => {
  assert.equal(web('/'), true)
})

test('"/" mit Login ist das Dashboard: kein Zoom', () => {
  for (const ziel of ['laden', 'filiale', 'scanner', 'login']) assert.equal(web('/', ziel), false, ziel)
})

test('Rechtstexte, Preise, Branchen, Anmeldung: Zoom erlaubt', () => {
  for (const p of ['/impressum', '/datenschutz', '/agb', '/avv', '/vertrauen', '/konto-loeschen',
    '/preise', '/branchen/cafe', '/tools/bewertungslink', '/demo', '/anmelden', '/anmeldung/bestaetigen']) {
    assert.equal(web(p), true, p)
    // Auch mit Login: die Seite bleibt oeffentlich.
    assert.equal(web(p, 'laden'), true, p)
  }
})

test('App-Bereich: kein Zoom', () => {
  for (const p of ['/karten', '/kunden', '/nachrichten', '/team', '/statistik', '/profil', '/einrichtung',
    '/scanner', '/scanner-test', '/login', '/admin', '/geraete', '/korrektur', '/zahlung/fertig']) {
    assert.equal(web(p, 'laden'), false, p)
  }
})

test('kein Treffer ueber Praefix ohne Schraegstrich', () => {
  assert.equal(web('/agbx'), false)
  assert.equal(web('/demo-laden'), false)
})

test('Laden-App (Capacitor): nie Zoom, auch nicht auf der Startseite', () => {
  for (const p of ['/', '/datenschutz', '/agb', '/branchen/cafe']) {
    assert.equal(zoomErlaubt({ pfad: p, ziel: 'werbung', app: true }), false, p)
  }
})

test('viewport: ohne Zoom genau wie index.html, mit Zoom ohne Sperre', () => {
  const html = readFileSync(new URL('../../index.html', import.meta.url), 'utf8')
  const m = html.match(/<meta name="viewport" content="([^"]+)"/)
  assert.ok(m, 'viewport fehlt in index.html')
  assert.equal(viewportInhalt(false), m[1])
  const an = viewportInhalt(true)
  assert.doesNotMatch(an, /user-scalable|maximum-scale/)
  assert.match(an, /width=device-width/)
  assert.match(an, /viewport-fit=cover/)
})

test('index.css: mit Zoom mindestens 16px in Feldern auf Touch-Geraeten (kein iOS-Zoom beim Antippen)', async () => {
  const { ZOOM_KLASSE } = await import('./zoom.js')
  const css = readFileSync(new URL('../index.css', import.meta.url), 'utf8')
  const block = css.match(/@media \(hover: none\) and \(pointer: coarse\) \{([^}]*)\}/)
  assert.ok(block, 'Media-Block fuer Touch fehlt')
  for (const feld of ['input', 'select', 'textarea']) {
    assert.match(block[1], new RegExp(`html\\.${ZOOM_KLASSE} ${feld}`), feld)
  }
  assert.match(block[1], /font-size: max\(16px, 1em\)/)
})
