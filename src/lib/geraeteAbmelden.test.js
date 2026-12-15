import { test } from 'node:test'
import assert from 'node:assert/strict'
import { abmeldenAusgang, eigenerZugang } from './geraeteAbmelden.js'

const alt = [
  { token: 'a1', label: 'Theke', rolle: 'MITARBEITER', ortId: 'HAUPT' },
  { token: 'a2', label: 'Theke', rolle: 'MITARBEITER', ortId: 'o1' },
  { token: 'a3', label: 'Tablet', rolle: 'KIOSK', ortId: 'HAUPT' },
]
const neu = alt.map((z, i) => ({ ...z, token: `n${i + 1}` })).reverse()

test('Geraete abmelden: klare Antwort zaehlt, auch ohne neue Liste', () => {
  assert.equal(abmeldenAusgang({ status: 200, data: { abgemeldet: 3 } }, alt, null), 'fertig')
  for (const status of [400, 404, 409, 429]) assert.equal(abmeldenAusgang({ status }, alt, neu), 'abgelehnt', status)
})

test('Geraete abmelden: ohne Antwort entscheidet die neue Liste', () => {
  for (const status of [0, 408, 502]) {
    assert.equal(abmeldenAusgang({ status }, alt, neu), 'fertig', status)
    assert.equal(abmeldenAusgang({ status }, alt, alt), 'unklar', status)
    assert.equal(abmeldenAusgang({ status }, alt, [neu[0], alt[0]]), 'unklar', status)
    assert.equal(abmeldenAusgang({ status }, alt, null), 'unklar', status)
    assert.equal(abmeldenAusgang({ status }, alt, []), 'unklar', status)
  }
})

test('Scanner in diesem Browser: dasselbe Geraet mit neuem Schluessel', () => {
  assert.equal(eigenerZugang(alt, neu, 'a1'), 'n1')
  assert.equal(eigenerZugang(alt, neu, 'a2'), 'n2')
  // Anderer Laden, kein Zugang, nichts passiert, Liste nicht geladen: nichts anfassen.
  assert.equal(eigenerZugang(alt, neu, 'fremd'), null)
  assert.equal(eigenerZugang(alt, neu, null), null)
  assert.equal(eigenerZugang(alt, alt, 'a1'), null)
  assert.equal(eigenerZugang(alt, null, 'a1'), null)
  assert.equal(eigenerZugang(alt, [], 'a1'), null)
})
