import { test } from 'node:test'
import assert from 'node:assert/strict'
import { LEER, anfrageFuer, anliegenAusHash, einrichtenNachricht, ZEITEN } from './anfrage.js'

const basis = { ...LEER, name: 'Ali', shop: 'Cafe Mond', email: 'ali@example.com' }

test('Frage geht als Kontaktanfrage mit der Nachricht wie eingegeben', () => {
  const a = anfrageFuer('frage', { ...basis, message: 'Was kostet das?' }, 'de')
  assert.equal(a.pfad, '/api/public/contact')
  assert.deepEqual(a.body, { name: 'Ali', shop: 'Cafe Mond', email: 'ali@example.com', message: 'Was kostet das?', website: '' })
})

test('Einrichten markiert die Nachricht wie das alte Formular', () => {
  const a = anfrageFuer('einrichten', { ...basis, phone: ' 0176 1 ', message: '10 Kaffee, elfter gratis' }, 'de')
  assert.equal(a.pfad, '/api/public/contact')
  assert.equal(a.body.message, '[Karte einrichten lassen]\nTelefon: 0176 1\nWunsch: 10 Kaffee, elfter gratis')
})

test('Einrichten ohne Telefon und Wunsch schickt nur die Markierung', () => {
  assert.equal(einrichtenNachricht(basis), '[Karte einrichten lassen]')
})

test('Vorfuehrung geht an die Termine, Adresse nur im Laden', () => {
  const form = { ...basis, date: '2026-11-20', time: '10:00', address: 'Hauptstr. 1' }
  const imLaden = anfrageFuer('vorfuehrung', form, 'tr')
  assert.equal(imLaden.pfad, '/api/public/termin')
  assert.equal(imLaden.body.address, 'Hauptstr. 1')
  assert.equal(imLaden.body.language, 'tr')
  assert.equal(anfrageFuer('vorfuehrung', { ...form, art: 'VIDEO' }, 'de').body.address, '')
})

test('Vorfuehrung braucht Telefon oder E-Mail', () => {
  const ohne = { ...basis, email: '', phone: '  ' }
  assert.deepEqual(anfrageFuer('vorfuehrung', ohne, 'de'), { fehler: 'lp_termin_kontakt_fehlt' })
  assert.equal(anfrageFuer('vorfuehrung', { ...ohne, phone: '0176' }, 'de').pfad, '/api/public/termin')
})

test('Alte Sprungmarken waehlen das Anliegen vor, alles andere nicht', () => {
  assert.equal(anliegenAusHash('#vorfuehrung'), 'vorfuehrung')
  assert.equal(anliegenAusHash('#einrichten'), 'einrichten')
  assert.equal(anliegenAusHash('#contact'), null)
  assert.equal(anliegenAusHash(''), null)
  assert.equal(anliegenAusHash(undefined), null)
})

test('Uhrzeiten von 09:00 bis 20:00 in halben Stunden', () => {
  assert.equal(ZEITEN[0], '09:00')
  assert.equal(ZEITEN.at(-1), '20:00')
  assert.equal(ZEITEN.length, 23)
})
