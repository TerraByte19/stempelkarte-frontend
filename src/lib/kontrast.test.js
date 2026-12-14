import test from 'node:test'
import assert from 'node:assert/strict'
import { helligkeit, kontrast, MIN_KONTRAST, mitPassenderSchrift, passendeSchrift, schwerLesbar } from './kontrast.js'

test('WCAG-Werte: schwarz auf weiss 21:1, gleiche Farbe 1:1', () => {
  assert.equal(kontrast('#000000', '#FFFFFF'), 21)
  assert.equal(kontrast('#FFFFFF', '#000000'), 21)
  assert.equal(kontrast('#3C3489', '#3C3489'), 1)
  assert.equal(helligkeit('#FFFFFF'), 1)
  assert.equal(helligkeit('#000000'), 0)
})

test('bekannte Werte: #777777 auf weiss knapp 4,5:1', () => {
  assert.ok(Math.abs(kontrast('#777777', '#FFFFFF') - 4.48) < 0.01)
  assert.ok(Math.abs(kontrast('#FAC875', '#3C3489') - 6.64) < 0.01)
})

test('kurze Schreibweise und ohne # gehen, Unsinn ergibt null', () => {
  assert.equal(kontrast('#fff', '000'), 21)
  assert.equal(kontrast('rot', '#FFFFFF'), null)
  assert.equal(kontrast('#3C34', '#FFFFFF'), null)
  assert.equal(kontrast('', '#FFFFFF'), null)
  assert.equal(kontrast(undefined, '#FFFFFF'), null)
})

test('Standard-Design ist lesbar', () => {
  assert.deepEqual(schwerLesbar({ colorBackground: '#3C3489', colorForeground: '#FFFFFF', colorLabel: '#FAC875' }), [])
})

test('Creme-Hintergrund mit weisser Schrift: schwer lesbar', () => {
  const d = { colorBackground: '#F5EBDD', colorForeground: '#FFFFFF', colorLabel: '#FAC875' }
  assert.deepEqual(schwerLesbar(d), ['colorForeground', 'colorLabel'])
  assert.ok(kontrast(d.colorBackground, d.colorForeground) < MIN_KONTRAST)
})

test('nur die Beschriftung zu schwach: nur sie wird gemeldet', () => {
  const d = { colorBackground: '#000000', colorForeground: '#FFFFFF', colorLabel: '#222222' }
  assert.deepEqual(schwerLesbar(d), ['colorLabel'])
})

test('halbfertige Eingabe beim Tippen meldet nichts', () => {
  assert.deepEqual(schwerLesbar({ colorBackground: '#F5E', colorForeground: '#FFFFFF', colorLabel: '#FFF' }), ['colorForeground', 'colorLabel'])
  assert.deepEqual(schwerLesbar({ colorBackground: '#F5EB', colorForeground: '#FFFFFF', colorLabel: '#FFFFFF' }), [])
})

test('passende Schrift: schwarz auf hell, weiss auf dunkel', () => {
  assert.equal(passendeSchrift('#F5EBDD'), '#000000')
  assert.equal(passendeSchrift('#FFFF00'), '#000000')
  assert.equal(passendeSchrift('#3C3489'), '#FFFFFF')
  assert.equal(passendeSchrift('#000000'), '#FFFFFF')
  assert.equal(passendeSchrift('kaputt'), '#FFFFFF')
})

test('Knopf "Passende Farbe": nur die schwachen Felder, Rest bleibt', () => {
  const d = { colorBackground: '#000000', colorForeground: '#FFFFFF', colorLabel: '#222222', logoUrl: 'x' }
  const neu = mitPassenderSchrift(d)
  assert.deepEqual(neu, { ...d, colorLabel: '#FFFFFF' })
  assert.notEqual(neu, d)
  assert.equal(d.colorLabel, '#222222')
  const gut = { colorBackground: '#3C3489', colorForeground: '#FFFFFF', colorLabel: '#FAC875' }
  assert.equal(mitPassenderSchrift(gut), gut)
})

test('danach immer lesbar, fuer jede Grundfarbe', () => {
  for (let r = 0; r < 256; r += 51) for (let g = 0; g < 256; g += 51) for (let b = 0; b < 256; b += 51) {
    const bg = '#' + [r, g, b].map(x => x.toString(16).padStart(2, '0')).join('')
    const neu = mitPassenderSchrift({ colorBackground: bg, colorForeground: bg, colorLabel: bg })
    assert.deepEqual(schwerLesbar(neu), [], bg)
  }
})
