import { test } from 'node:test'
import assert from 'node:assert/strict'
import { guthaben } from './i18n.guthaben.js'
import { translations } from './i18n.js'

const SPRACHEN = ['de', 'en', 'ar', 'tr']

test('Guthaben: alle Sprachen haben dieselben Schluessel und stehen in translations', () => {
  const de = Object.keys(guthaben.de).sort()
  for (const l of SPRACHEN) {
    assert.deepEqual(Object.keys(guthaben[l]).sort(), de, l)
    for (const k of de) assert.equal(translations[l][k], guthaben[l][k], `${l}.${k}`)
  }
})

test('Guthaben: dieselben Platzhalter in allen Sprachen', () => {
  const felder = text => [...text.matchAll(/\{(\w+)\}/g)].map(m => m[1]).sort()
  for (const l of SPRACHEN) for (const [k, de] of Object.entries(guthaben.de)) {
    assert.deepEqual(felder(guthaben[l][k]), felder(de), `${l}.${k}`)
  }
})

// Stampit fuehrt nur den Stand und ist keine Kasse (Design, "Grenzen, die Absicht sind").
test('Guthaben: kein Wort, das nach Kasse klingt, und kein Geviertstrich', () => {
  const verboten = {
    de: /beleg|rechnung|quittung|bon\b|ersetzt|fehlgeschlagen|mwst/i,
    en: /receipt|invoice|replaces|failed|vat\b/i,
    ar: /إيصال|فاتورة|فشل/,
    tr: /makbuz|fatura|fiş|başarısız/i,
  }
  for (const l of SPRACHEN) for (const [k, text] of Object.entries(guthaben[l])) {
    assert.doesNotMatch(text, verboten[l], `${l}.${k}`)
    assert.ok(!text.includes('—'), `${l}.${k}`)
  }
})
