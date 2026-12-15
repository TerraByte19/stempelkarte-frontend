import { test } from 'node:test'
import assert from 'node:assert/strict'
import { deltaText, euroText, feldText, leseBetrag, pruefeBetrag, schnellBetraege } from './guthabenBetrag.js'

const cents = text => leseBetrag(text).cents
const grund = text => leseBetrag(text).grund

test('Komma und Punkt sind beide das Dezimalzeichen', () => {
  assert.equal(cents('13,50'), 1350)
  assert.equal(cents('13.50'), 1350)
  assert.equal(cents('13,5'), 1350)
  assert.equal(cents('13'), 1300)
  assert.equal(cents('0,05'), 5)
  assert.equal(cents(' 20 € '), 2000)
  assert.equal(cents('5,'), 500)
})

test('jeder Betrag von 0,00 bis 250,99 kommt auf den Cent genau an', () => {
  // Mit Gleitkomma waere z. B. 1.15 * 100 = 114.99999999999999.
  for (let c = 0; c <= 25099; c++) {
    const text = `${Math.trunc(c / 100)},${String(c % 100).padStart(2, '0')}`
    assert.equal(cents(text), c, text)
    assert.ok(Number.isInteger(cents(text)))
  }
})

test('arabische und persische Ziffern, auch mit arabischem Komma', () => {
  assert.equal(cents('١٣٫٥٠'), 1350)
  assert.equal(cents('١٣،٥٠'), 1350)
  assert.equal(cents('٢٠'), 2000)
  assert.equal(cents('۱۳٫۵۰'), 1350)
  assert.equal(cents('‏١٣٫٥٠‏'), 1350)
})

test('Unsinn wird abgelehnt, nicht zurechtgebogen', () => {
  for (const t of ['abc', '-5', '+5', '1e3', '1,2,3', '1.000,50', '12 50', ',50', '.', ',', 'CARD-1:CUST-2', '0x10', '12345678', '½', 'NaN', 'Infinity']) {
    assert.equal(cents(t), null, t)
    assert.equal(grund(t), 'unlesbar', t)
  }
  for (const t of ['', '   ', null, undefined, 5, {}]) assert.equal(grund(t), 'leer')
})

test('mehr als zwei Nachkommastellen werden abgelehnt, nicht abgeschnitten', () => {
  assert.deepEqual(leseBetrag('13,505'), { cents: null, grund: 'stellen' })
  // Tausenderpunkt: waere sonst still 1 Euro.
  assert.deepEqual(leseBetrag('1.000'), { cents: null, grund: 'stellen' })
  assert.equal(grund('١٫٢٣٤'), 'stellen')
})

test('Grenzen: genau auf der Grenze geht, ein Cent daneben nicht', () => {
  assert.deepEqual(pruefeBetrag('13,50', { max: 1350 }), { cents: 1350, grund: null })
  assert.deepEqual(pruefeBetrag('13,51', { max: 1350 }), { cents: null, grund: 'gross' })
  assert.deepEqual(pruefeBetrag('1', { min: 100 }), { cents: 100, grund: null })
  assert.deepEqual(pruefeBetrag('0,99', { min: 100 }), { cents: null, grund: 'klein' })
  assert.deepEqual(pruefeBetrag('0'), { cents: null, grund: 'klein' })
  assert.deepEqual(pruefeBetrag('x', { max: 10 }), { cents: null, grund: 'unlesbar' })
})

test('Anzeige: Sprache, Tausender, Vorzeichen', () => {
  assert.equal(euroText(1350), '13,50 €')
  assert.equal(euroText(5), '0,05 €')
  assert.equal(euroText(0), '0,00 €')
  assert.equal(euroText(123456789, 'tr'), '1.234.567,89 €')
  assert.equal(euroText(123450, 'en'), '€1,234.50')
  assert.equal(euroText(-1350), '-13,50 €')
  assert.equal(euroText(1350, 'ar'), '⁦13,50 €⁩')
  for (const x of [undefined, null, NaN, 13.5, '1350']) assert.equal(euroText(x), '-')
  assert.equal(deltaText(2000), '+20,00 €')
  assert.equal(deltaText(-1350), '-13,50 €')
  assert.equal(deltaText(2000, 'ar'), '⁦+20,00 €⁩')
})

test('was ins Feld geschrieben wird, liest das Feld wieder gleich', () => {
  for (const c of [1000, 1350, 1305, 5, 25000]) assert.equal(cents(feldText(c)), c)
  assert.equal(feldText(1000), '10')
})

test('Schnellbetraege nur im erlaubten Bereich', () => {
  assert.deepEqual(schnellBetraege({ max: 25000 }), [1000, 2000, 5000])
  assert.deepEqual(schnellBetraege({ max: 2000 }), [1000, 2000])
  assert.deepEqual(schnellBetraege({ max: 0 }), [])
})
