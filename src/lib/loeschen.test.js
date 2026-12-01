import test from 'node:test'
import assert from 'node:assert/strict'
import { SATZ, satzFuer, satzRichtig } from './loeschen.js'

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
