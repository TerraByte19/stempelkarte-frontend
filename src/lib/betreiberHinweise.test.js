import { test } from 'node:test'
import assert from 'node:assert/strict'
import { LEER, hinweiseAusAntwort, alsGelesen, alleAlsGelesen, mitServerZahl, ladenText, zeitpunkt } from './betreiberHinweise.js'

const A = { id: 'BH-1', shopName: 'Café Mond', betreff: 'Abo beendet: Café Mond', gelesen: false }
const B = { id: 'BH-2', shopName: 'Laden B', betreff: 'Abbuchung fehlgeschlagen: Laden B', gelesen: true }
const C = { id: 'BH-3', shopId: 'SHOP-3', betreff: 'Lastschrift zurückgeholt', gelesen: false }

test('Antwort wird uebernommen', () => {
  assert.deepEqual(hinweiseAusAntwort({ ungelesen: 7, hinweise: [A, B] }), { ungelesen: 7, hinweise: [A, B] })
})

test('Kaputte Antwort ergibt den Leerzustand', () => {
  for (const kaputt of [null, undefined, {}, { hinweise: 'x' }, []]) {
    assert.deepEqual(hinweiseAusAntwort(kaputt), LEER)
  }
})

test('Eintraege ohne Kennung fallen raus, fehlende Zahl wird gezaehlt', () => {
  assert.deepEqual(hinweiseAusAntwort({ hinweise: [A, null, { betreff: 'x' }, B, C] }),
    { ungelesen: 2, hinweise: [A, B, C] })
  assert.equal(hinweiseAusAntwort({ ungelesen: -1, hinweise: [A] }).ungelesen, 1)
})

test('Einer gelesen: Eintrag markiert, Zahl eins weniger', () => {
  const stand = { ungelesen: 2, hinweise: [A, B, C] }
  const neu = alsGelesen(stand, 'BH-1')
  assert.equal(neu.ungelesen, 1)
  assert.equal(neu.hinweise[0].gelesen, true)
  assert.equal(neu.hinweise[2].gelesen, false)
  // Der alte Stand bleibt unberuehrt.
  assert.equal(A.gelesen, false)
})

test('Schon gelesen oder unbekannt: nichts aendert sich', () => {
  const stand = { ungelesen: 2, hinweise: [A, B, C] }
  assert.equal(alsGelesen(stand, 'BH-2'), stand)
  assert.equal(alsGelesen(stand, 'BH-gibts-nicht'), stand)
})

test('Zahl faellt nie unter null', () => {
  assert.equal(alsGelesen({ ungelesen: 0, hinweise: [A] }, 'BH-1').ungelesen, 0)
})

test('Alle gelesen', () => {
  const neu = alleAlsGelesen({ ungelesen: 2, hinweise: [A, B, C] })
  assert.equal(neu.ungelesen, 0)
  assert.ok(neu.hinweise.every(h => h.gelesen))
  assert.equal(neu.hinweise[1], B)
})

test('Laden: Name, sonst Kennung, sonst Strich', () => {
  assert.equal(ladenText(A), 'Café Mond')
  assert.equal(ladenText(C), 'SHOP-3')
  assert.equal(ladenText({ id: 'BH-4' }), '–')
})

test('Zeitpunkt in Berliner Zeit', () => {
  assert.equal(zeitpunkt('2026-12-02T10:00:00Z'), '02.12.2026, 11:00')
  assert.equal(zeitpunkt('2026-07-01T22:30:00Z'), '02.07.2026, 00:30')
  assert.equal(zeitpunkt(null), '')
  assert.equal(zeitpunkt('quatsch'), '')
})

test('Server-Zahl nur von der zuletzt gestarteten Anfrage', () => {
  const stand = { ungelesen: 1, hinweise: [A, B, C] }
  // Anfrage 2 ist die neueste: ihre Zahl gilt.
  assert.deepEqual(mitServerZahl(stand, { ungelesen: 0 }, 2, 2), { ungelesen: 0, hinweise: [A, B, C] })
  // Anfrage 1 kommt danach an, ist aber ueberholt: nichts aendert sich.
  assert.equal(mitServerZahl(stand, { ungelesen: 5 }, 1, 2), stand)
})

test('Kaputte Server-Zahl aendert nichts', () => {
  const stand = { ungelesen: 1, hinweise: [A] }
  for (const kaputt of [null, {}, { ungelesen: 'x' }, { ungelesen: -1 }, { ungelesen: 1.5 }]) {
    assert.equal(mitServerZahl(stand, kaputt, 1, 1), stand)
  }
})
