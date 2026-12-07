import { test } from 'node:test'
import assert from 'node:assert/strict'
import { resetText } from './resetFrage.js'

// Schluessel plus Variablen sichtbar machen, statt echte Texte zu laden.
const t = (key, vars) => vars ? `${key}(${Object.entries(vars).map(([k, v]) => `${k}=${v}`).join(',')})` : key

test('mit Namen und Stand', () => {
  assert.equal(resetText(t, { customerName: 'Anna', stamps: 4, rewardThreshold: 10 }),
    'scan_reset_stand(n=4,total=10) scan_reset_text_name(name=Anna)')
})

test('Stand ueber dem Ziel wird gekappt', () => {
  assert.equal(resetText(t, { customerName: 'Anna', stamps: 12, rewardThreshold: 10 }),
    'scan_reset_stand(n=10,total=10) scan_reset_text_name(name=Anna)')
})

test('aelteres Backend ohne scanState: Satz ohne Namen und Stand', () => {
  assert.equal(resetText(t, null), 'scan_reset_text')
  assert.equal(resetText(t, undefined), 'scan_reset_text')
})

test('leerer Name zaehlt als kein Name', () => {
  assert.equal(resetText(t, { customerName: '  ' }), 'scan_reset_text')
})
