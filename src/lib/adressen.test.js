import { test } from 'node:test'
import assert from 'node:assert/strict'
import { PREIS_PFADE, PREIS_ZIEL, ankerAusHash, NICHT_GEFUNDEN_TEXTE, KUNDEN_URL, kundenZiel } from './adressen.js'
import { translations, languages } from '../i18n.js'

test('/preise und die ueblichen Varianten fuehren zum Preisbereich', () => {
  for (const p of ['/preise', '/preis', '/pricing', '/prices']) {
    assert.ok(PREIS_PFADE.includes(p), `${p} fehlt`)
  }
  assert.deepEqual(PREIS_ZIEL, { pathname: '/', hash: '#pricing' })
})

test('Preis-Pfade: klein geschrieben, mit / am Anfang, ohne Doppel (Tippfehler-Pruefung)', () => {
  // Kein Abgleich mit den echten Seiten: App.jsx legt die echten Routen vor
  // den Preis-Pfaden an, bei gleichem Pfad gewinnt dort die echte Seite.
  for (const p of PREIS_PFADE) {
    assert.match(p, /^\/[a-z-]+$/, `${p}: klein und mit /`)
  }
  assert.equal(new Set(PREIS_PFADE).size, PREIS_PFADE.length)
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

test('Kundenlinks auf der falschen Domain gehen zur Kundenadresse, Pfad und Query bleiben', () => {
  assert.equal(KUNDEN_URL, 'https://karte.stampit-app.de')
  assert.equal(kundenZiel('/CARD-04C2BFD8', '', 'stampit-app.de'), 'https://karte.stampit-app.de/CARD-04C2BFD8')
  assert.equal(kundenZiel('/CARD-04C2BFD8', '?lang=en', 'www.stampit-app.de'), 'https://karte.stampit-app.de/CARD-04C2BFD8?lang=en')
  assert.equal(kundenZiel('/karte-neu/CARD-1', '', 'stampit-app.de'), 'https://karte.stampit-app.de/karte-neu/CARD-1')
  assert.equal(kundenZiel('/t/abc123', '', 'WWW.Stampit-App.de'), 'https://karte.stampit-app.de/t/abc123')
})

test('Kundenlinks: nur echte Kundenpfade, nur auf der Website-Domain', () => {
  for (const pfad of ['/', '/preise', '/CARD-', '/card-abc', '/CARD-AB/x', '/karte-neu/', '/t/', '/tools/bewertungslink', '/team']) {
    assert.equal(kundenZiel(pfad, '', 'stampit-app.de'), null, pfad)
  }
  // Lokal und in Vercel-Vorschauen nicht: dort wuerde man ungefragt auf
  // echte Kundendaten im Live-Betrieb springen.
  for (const host of ['localhost', 'localhost:5173', 'stempelkarte-frontend-git-x.vercel.app', 'karte.stampit-app.de', '']) {
    assert.equal(kundenZiel('/CARD-04C2BFD8', '', host), null, host)
  }
})
