import test from 'node:test'
import assert from 'node:assert/strict'
import { createElement as h } from 'react'
import { renderToString } from 'react-dom/server'
import { MemoryRouter, Routes, Route } from 'react-router-dom'
import ScannerZugang from './ScannerZugang.js'

// Fable-Pruefung 12.12.: App.jsx las token/staffToken nur beim ersten Zeichnen.
// Nach dem Login eines Mitarbeiters (navigate, kein Neuladen) schickte
// /scanner deshalb zurueck auf /login. Hier: derselbe Baum, erst ohne Zugang,
// dann mit - die Route muss den neuen Zugang sehen.
function speicher(start = {}) {
  const m = new Map(Object.entries(start))
  return { getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k) }
}

function baum(s) {
  return h(MemoryRouter, { initialEntries: ['/scanner'] },
    h(Routes, null,
      h(Route, { path: '/login', element: h('p', null, 'ANMELDUNG') }),
      h(Route, { path: '/scanner', element: h(ScannerZugang, { speicher: s }, h('p', null, 'SCANNER')) })))
}

test('Zugang erst nach dem Start gesetzt (Login ohne Neuladen): Scanner wird gezeigt', () => {
  const s = speicher()
  const app = baum(s)
  // Ohne Zugang: Weiterleitung (Navigate zeichnet nichts), kein Scanner.
  assert.doesNotMatch(renderToString(app), /SCANNER/)
  // Mitarbeiter meldet sich an (Login.jsx setzt staffToken, dann navigate).
  s.setItem('staffToken', 'T1')
  assert.match(renderToString(app), /SCANNER/)
})

test('Inhaber mit Login sieht den Scanner, nach dem Abmelden nicht mehr', () => {
  const s = speicher({ token: 'inhaber' })
  const app = baum(s)
  assert.match(renderToString(app), /SCANNER/)
  s.removeItem('token')
  assert.doesNotMatch(renderToString(app), /SCANNER/)
})
