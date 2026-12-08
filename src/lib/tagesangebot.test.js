import test from 'node:test'
import assert from 'node:assert/strict'
import { bisAnzeige, angebotReichweite } from './tagesangebot.js'

test('Mitternacht vom Server wird als 23:59 des Tages angezeigt', () => {
  const mitternacht = new Date(2026, 11, 9, 0, 0, 0)   // Ortszeit
  const d = bisAnzeige(mitternacht.toISOString())
  assert.equal(d.getDate(), 8)
  assert.equal(d.getHours(), 23)
  assert.equal(d.getMinutes(), 59)
})

test('andere Uhrzeiten bleiben, Unsinn gibt null', () => {
  const d = bisAnzeige(new Date(2026, 11, 8, 18, 30).toISOString())
  assert.equal(d.getHours(), 18)
  assert.equal(d.getMinutes(), 30)
  assert.equal(bisAnzeige(null), null)
  assert.equal(bisAnzeige('kaputt'), null)
})

test('nach dem Setzen: Empfaenger des Angebots zaehlen nicht als "hatten schon eine"', () => {
  // Der gemeldete Fall: "Geht an 0 Kunden. 22 hatten heute schon eine Nachricht"
  assert.deepEqual(angebotReichweite({ gruppe: 'ALLE', empfaenger: 0, heuteSchon: 22, heuteAngebot: 22 }),
    { empfaenger: 0, angebot: 22, andere: 0 })
  assert.deepEqual(angebotReichweite({ gruppe: 'ALLE', empfaenger: 3, heuteSchon: 25, heuteAngebot: 22 }),
    { empfaenger: 3, angebot: 22, andere: 3 })
})

test('vor dem Setzen und mit altem Backend: wie bisher', () => {
  assert.deepEqual(angebotReichweite({ empfaenger: 30, heuteSchon: 4, heuteAngebot: 0 }),
    { empfaenger: 30, angebot: 0, andere: 4 })
  assert.deepEqual(angebotReichweite({ empfaenger: 30, heuteSchon: 4 }),
    { empfaenger: 30, angebot: 0, andere: 4 })
  assert.equal(angebotReichweite(null), null)
})
