import { test } from 'node:test'
import assert from 'node:assert/strict'
import { offenePlatzhalter } from './platzhalter.js'
import { translations } from '../i18n.js'

test('leerer oder fertiger Text: nichts offen', () => {
  assert.deepEqual(offenePlatzhalter(''), [])
  assert.deepEqual(offenePlatzhalter(undefined), [])
  assert.deepEqual(offenePlatzhalter('Nur bis Freitag: 2 Croissants zum Preis von 1.'), [])
})

test('findet die Luecken der Vorlage, jede nur einmal', () => {
  assert.deepEqual(
    offenePlatzhalter('Am [Datum] feiern wir [Anlass]. Ab [Uhrzeit] Musik. Bis [Datum]!'),
    ['[Datum]', '[Anlass]', '[Uhrzeit]'])
})

test('Server-Platzhalter in geschweiften Klammern sind kein Fehler', () => {
  assert.deepEqual(offenePlatzhalter('Hallo {name}, noch {offen} Stempel bis {praemie}. Du bist {stufe}.'), [])
  assert.deepEqual(offenePlatzhalter('Hallo {name}, nur bis [Datum]!'), ['[Datum]'])
})

test('andere Schriften: Tuerkisch und Arabisch', () => {
  assert.deepEqual(offenePlatzhalter('Sadece [Tarih] tarihine kadar: [Fırsat].'), ['[Tarih]', '[Fırsat]'])
  assert.deepEqual(offenePlatzhalter('فقط حتى [التاريخ]: [العرض].'), ['[التاريخ]', '[العرض]'])
})

test('keine Luecke: leer, nur Zahlen/Zeichen, zu lang, ueber Zeilen', () => {
  assert.deepEqual(offenePlatzhalter('Heute [] alles [20%] [ ] billiger'), [])
  assert.deepEqual(offenePlatzhalter('[' + 'x'.repeat(41) + ']'), [])
  assert.deepEqual(offenePlatzhalter('Nur [heute\nund morgen]'), [])
  assert.deepEqual(offenePlatzhalter('Nur ein [ offenes Ende'), [])
})

test('verschachtelt: nur die innere Klammer zaehlt', () => {
  assert.deepEqual(offenePlatzhalter('[[Produkt]]'), ['[Produkt]'])
})

test('jede Kampagnen-Vorlage in jeder Sprache hat mindestens eine Luecke ausser Happy Hour', () => {
  // Haelt Vorlagen und Erkennung zusammen: bekommt eine Vorlage andere
  // Klammern, faellt das hier auf statt erst beim Kunden.
  for (const [lang, texte] of Object.entries(translations)) {
    for (const v of ['neu', 'event', 'angebot']) {
      assert.ok(offenePlatzhalter(texte[`kamp_tpl_${v}`]).length > 0, `${lang}.kamp_tpl_${v}`)
    }
    assert.deepEqual(offenePlatzhalter(texte.kamp_tpl_happy), [], `${lang}.kamp_tpl_happy`)
  }
})
