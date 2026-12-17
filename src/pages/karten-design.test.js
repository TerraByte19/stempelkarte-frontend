import { test } from 'node:test'
import assert from 'node:assert/strict'
import { designDerStempelkarte, istGeerbt, unveraendert } from '../lib/guthaben.js'

const stempel = { type: null, colorBackground: '#112233', colorForeground: '#F0F0F0', colorLabel: '#AABBCC', logoUrl: 'https://b/l.png' }

test('Guthaben-Vorschau: nimmt Farben und Logo der Stempelkarte', () => {
  assert.deepEqual(designDerStempelkarte([{ type: 'BALANCE', colorBackground: '#000000' }, stempel]),
    { colorBackground: '#112233', colorForeground: '#F0F0F0', colorLabel: '#AABBCC', logoUrl: 'https://b/l.png' })
})

test('Guthaben-Vorschau: ohne Stempelkarte nichts', () => {
  assert.equal(designDerStempelkarte([{ type: 'POINTS' }]), null)
  assert.equal(designDerStempelkarte(undefined), null)
})

test('Guthaben-Vorschau: erkennt die Vorbelegung, aber nicht eigene Farben', () => {
  const shop = { colorBackground: '#0a0a0a', colorForeground: '#FFFFFF', colorLabel: '#CCCCCC', logoUrl: 'https://b/laden.png' }
  assert.equal(unveraendert({ colorBackground: '#0A0A0A', colorForeground: '#FFFFFF', colorLabel: '#CCCCCC', logoUrl: 'https://b/laden.png' }, shop), true)
  assert.equal(unveraendert({ colorBackground: '#3C3489', colorForeground: '#FFFFFF', colorLabel: '#FAC875', logoUrl: '' }, null), true)
  assert.equal(unveraendert({ colorBackground: '#004D40', colorForeground: '#FFFFFF', colorLabel: '#CCCCCC', logoUrl: 'https://b/laden.png' }, shop), false)
})

test('Guthaben-Vorschau: Standard nach "zurueck zur Liste" gilt als unveraendert', () => {
  const shop = { colorBackground: '#0A0A0A', colorForeground: '#FFFFFF', colorLabel: '#CCCCCC', logoUrl: 'https://b/laden.png' }
  assert.equal(unveraendert({ colorBackground: '#3C3489', colorForeground: '#FFFFFF', colorLabel: '#FAC875', logoUrl: '' }, shop), true)
})

test('Guthaben-Vorschau: geerbtes Design wird erkannt', () => {
  const v = designDerStempelkarte([stempel])
  assert.equal(istGeerbt({ ...v }, v), true)
  assert.equal(istGeerbt({ ...v, colorLabel: '#000000' }, v), false)
  assert.equal(istGeerbt({ ...v }, null), false)
})
