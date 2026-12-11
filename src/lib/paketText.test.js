import test from 'node:test'
import assert from 'node:assert/strict'
import { translations } from '../i18n.js'
import { paketText } from './paketText.js'

const t = lang => (key, vars) => translations[lang][key].replaceAll('{n}', vars.n)

test('Standard-Einheit kommt in der Sprache des Ladens', () => {
  assert.equal(paketText(t('de'), 10, 'Besuche'), '10 Besuche')
  assert.equal(paketText(t('en'), 10, 'Besuche'), '10 visits')
  assert.equal(paketText(t('tr'), 10, 'Besuche'), '10 ziyaret')
  assert.equal(paketText(t('ar'), 10, 'Besuche'), '10 زيارات')
  assert.equal(paketText(t('ar'), 12, 'Besuche'), '12 زيارة')
})

test('Eigene Einheit des Ladens bleibt, ohne Einheit nur die Zahl', () => {
  assert.equal(paketText(t('tr'), 10, 'ders'), '10 ders')
  assert.equal(paketText(t('de'), 10, undefined), '10')
})
