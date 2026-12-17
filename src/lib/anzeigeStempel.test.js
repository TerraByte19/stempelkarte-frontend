import test from 'node:test'
import assert from 'node:assert/strict'
import {
  STEMPEL_ABFRAGE_MS, STEMPEL_ZEIGEN_MS, gefuellteKreise, neueStempelMeldung, stempelAbfrageArt,
} from './anzeige.js'

test('neuer Stempel: Stand des Kunden, Zeit zieht das Alter ab', () => {
  const m = neueStempelMeldung({ nr: 17, stempel: 5, von: 8, voll: false, alterMs: 1200 }, null)
  assert.deepEqual(m, { nr: 17, stempel: 5, von: 8, voll: false, zeigenMs: STEMPEL_ZEIGEN_MS - 1200 })
  assert.ok(STEMPEL_ABFRAGE_MS <= 3000)
})

test('dieselbe Nummer nur einmal', () => {
  assert.equal(neueStempelMeldung({ nr: 17, stempel: 5, von: 8, voll: false, alterMs: 0 }, 17), null)
  assert.ok(neueStempelMeldung({ nr: 18, stempel: 6, von: 8, voll: false, alterMs: 0 }, 17))
})

test('nichts da (204) oder kaputte Antwort: nichts zeigen', () => {
  assert.equal(neueStempelMeldung(null, null), null)
  assert.equal(neueStempelMeldung({}, null), null)
  assert.equal(neueStempelMeldung({ nr: 'x', stempel: 5, von: 8 }, null), null)
  assert.equal(neueStempelMeldung({ nr: 1, stempel: 5.5, von: 8 }, null), null)
  assert.equal(neueStempelMeldung({ nr: 1, stempel: -1, von: 8 }, null), null)
  assert.equal(neueStempelMeldung({ nr: 1, stempel: 1, von: 0 }, null), null)
})

test('zu alt: nicht mehr zeigen, spaet angekommen: kurz zeigen', () => {
  assert.equal(neueStempelMeldung({ nr: 1, stempel: 5, von: 8, alterMs: STEMPEL_ZEIGEN_MS }, null), null)
  assert.equal(neueStempelMeldung({ nr: 1, stempel: 5, von: 8, alterMs: 25_000 }, null), null)
  assert.equal(neueStempelMeldung({ nr: 1, stempel: 5, von: 8, alterMs: STEMPEL_ZEIGEN_MS - 100 }, null).zeigenMs, 3000)
  // Ohne oder mit unsinnigem Alter: volle Zeit.
  assert.equal(neueStempelMeldung({ nr: 1, stempel: 5, von: 8 }, null).zeigenMs, STEMPEL_ZEIGEN_MS)
  assert.equal(neueStempelMeldung({ nr: 1, stempel: 5, von: 8, alterMs: -5 }, null).zeigenMs, STEMPEL_ZEIGEN_MS)
})

test('volle Karte: alle Kreise, nie mehr Stempel als Ziel', () => {
  const voll = neueStempelMeldung({ nr: 2, stempel: 0, von: 8, voll: true, alterMs: 0 }, null)
  assert.equal(voll.voll, true)
  assert.equal(voll.stempel, 8)
  assert.equal(neueStempelMeldung({ nr: 3, stempel: 12, von: 8, alterMs: 0 }, null).stempel, 8)
  assert.equal(neueStempelMeldung({ nr: 4, stempel: 3, von: 8, voll: 'ja' }, null).voll, false)
})

test('gefuellte Kreise', () => {
  assert.equal(gefuellteKreise(null, 8), 0)
  assert.equal(gefuellteKreise({ stempel: 5, von: 8, voll: false }, 8), 5)
  assert.equal(gefuellteKreise({ stempel: 8, von: 8, voll: true }, 8), 8)
  // Mehr als 20 Stempel: keine Kreise, nur Text.
  assert.equal(gefuellteKreise({ stempel: 5, von: 30, voll: false }, 0), 0)
  // Ziel inzwischen kleiner als der Stand: nicht ueber die Reihe hinaus.
  assert.equal(gefuellteKreise({ stempel: 9, von: 10, voll: false }, 6), 6)
  assert.equal(gefuellteKreise({ stempel: 2, von: 4, voll: true }, 6), 6)
})

test('Abfrage: weiter, aus (aelteres Backend, Zugang weg) oder Netz', () => {
  assert.equal(stempelAbfrageArt(200), 'weiter')
  assert.equal(stempelAbfrageArt(204), 'weiter')
  // Aelteres Backend: Pfad nicht auf der Erlaubnisliste (403) oder unbekannt (404).
  assert.equal(stempelAbfrageArt(403), 'aus')
  assert.equal(stempelAbfrageArt(404), 'aus')
  assert.equal(stempelAbfrageArt(401), 'aus')
  assert.equal(stempelAbfrageArt(0), 'netz')
  assert.equal(stempelAbfrageArt(500), 'netz')
  assert.equal(stempelAbfrageArt(503), 'netz')
})
