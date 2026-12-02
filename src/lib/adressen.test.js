import { test } from 'node:test'
import assert from 'node:assert/strict'
import { PREIS_PFADE, PREIS_ZIEL, ankerAusHash, NICHT_GEFUNDEN_TEXTE } from './adressen.js'
import { translations, languages } from '../i18n.js'

test('/preise und die ueblichen Varianten fuehren zum Preisbereich', () => {
  for (const p of ['/preise', '/preis', '/pricing', '/prices']) {
    assert.ok(PREIS_PFADE.includes(p), `${p} fehlt`)
  }
  assert.deepEqual(PREIS_ZIEL, { pathname: '/', hash: '#pricing' })
})

test('Preis-Pfade ueberdecken keine echte Seite', () => {
  // Diese Pfade bedient App.jsx selbst; ein Preis-Umweg darf sie nie schlucken.
  const echte = ['/', '/login', '/register', '/scanner', '/scanner-login', '/admin', '/demo',
    '/impressum', '/datenschutz', '/vertrauen', '/avv', '/scanner-test', '/dashboard',
    '/karten', '/kunden', '/nachrichten', '/team', '/statistik', '/profil',
    '/geraete', '/korrektur']
  for (const p of PREIS_PFADE) {
    assert.ok(p.startsWith('/') && p === p.toLowerCase(), `${p}: klein und mit /`)
    assert.ok(!echte.includes(p), `${p} ist eine echte Seite`)
  }
})

test('ankerAusHash liest das Sprungziel aus dem Hash', () => {
  assert.equal(ankerAusHash('#pricing'), 'pricing')
  assert.equal(ankerAusHash('pricing'), 'pricing')
  assert.equal(ankerAusHash('#contact'), 'contact')
  assert.equal(ankerAusHash('#caf%C3%A9'), 'café')
})

test('ankerAusHash: leer oder kaputt ergibt null statt Absturz', () => {
  assert.equal(ankerAusHash(''), null)
  assert.equal(ankerAusHash('#'), null)
  assert.equal(ankerAusHash(undefined), null)
  assert.equal(ankerAusHash(null), null)
  // Kaputte Prozent-Kodierung: decodeURIComponent wirft, die Seite darf das nicht.
  assert.equal(ankerAusHash('#%E0%A4%A'), '%E0%A4%A')
})

test('Seite "nicht gefunden" hat ihre Texte in jeder Sprache', () => {
  for (const { code } of languages) {
    for (const key of NICHT_GEFUNDEN_TEXTE) {
      const wert = translations[code][key]
      assert.ok(typeof wert === 'string' && wert.trim() !== '', `${code}.${key} fehlt`)
    }
  }
})
