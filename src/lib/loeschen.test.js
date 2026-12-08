import test from 'node:test'
import assert from 'node:assert/strict'
import { SATZ, loeschenBereit, loeschenBody, loeschFehlerSchluessel, satzFuer, satzRichtig } from './loeschen.js'

test('der Satz der gewaehlten Sprache schaltet frei', () => {
  for (const lang of ['de', 'en', 'ar', 'tr']) assert.equal(satzRichtig(SATZ[lang], lang), true, lang)
})

test('Gross/klein und Leerzeichen zaehlen nicht', () => {
  assert.equal(satzRichtig('  ja,  ICH will löschen ', 'de'), true)
})

test('Deutsch geht immer, auch bei anderer Sprache', () => {
  assert.equal(satzRichtig('Ja, ich will löschen', 'tr'), true)
})

test('arabisches Komma oder normales Komma', () => {
  assert.equal(satzRichtig(SATZ.ar.replace('،', ','), 'ar'), true)
})

test('falscher oder leerer Satz: Knopf bleibt grau', () => {
  assert.equal(satzRichtig('', 'de'), false)
  assert.equal(satzRichtig('ja', 'de'), false)
  assert.equal(satzRichtig('Ja, ich will', 'de'), false)
})

test('unbekannte Sprache: deutscher Satz', () => {
  assert.equal(satzFuer('fr'), SATZ.de)
})

test('Knopf erst mit Satz und Passwort', () => {
  assert.equal(loeschenBereit(SATZ.de, 'geheim', 'de'), true)
  assert.equal(loeschenBereit(SATZ.de, '', 'de'), false)
  assert.equal(loeschenBereit(SATZ.de, undefined, 'de'), false)
  assert.equal(loeschenBereit('falsch', 'geheim', 'de'), false)
})

test('Body mit Bestaetigung und Passwort', () => {
  assert.deepEqual(loeschenBody('pw 1'), { bestaetigung: 'LOESCHEN', passwort: 'pw 1' })
})

test('Ablehnung: 400 Passwort falsch, 429 zu viele, sonst null', () => {
  assert.equal(loeschFehlerSchluessel(400), 'konto_loeschen_passwort_falsch')
  assert.equal(loeschFehlerSchluessel(429), 'konto_loeschen_zu_viele')
  assert.equal(loeschFehlerSchluessel(500), null)
  assert.equal(loeschFehlerSchluessel(undefined), null)
})

test('geschuetzter Laden (Demo, Intern, Liste): eigener Text statt "Passwort falsch"', () => {
  assert.equal(loeschFehlerSchluessel(400, 'KONTO_GESCHUETZT'), 'konto_loeschen_geschuetzt')
  assert.equal(loeschFehlerSchluessel(400, 'ANDERS'), 'konto_loeschen_passwort_falsch')
})
