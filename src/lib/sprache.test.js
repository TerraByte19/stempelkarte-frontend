import test from 'node:test'
import assert from 'node:assert/strict'
import { geraetSprache, startSprache } from './sprache.js'

test('Website: gespeicherte Sprache, sonst Deutsch wie bisher', () => {
  assert.equal(startSprache({ gespeichert: 'tr', app: false, geraetListe: ['en-US'] }), 'tr')
  assert.equal(startSprache({ gespeichert: null, app: false, geraetListe: ['en-US'] }), 'de')
  assert.equal(startSprache({ gespeichert: 'xx', app: false, geraetListe: ['ar'] }), 'de')
})

test('App: Handy-Sprache, wenn sie eine der vier ist', () => {
  assert.equal(startSprache({ gespeichert: null, app: true, geraetListe: ['tr-TR', 'de-DE'] }), 'tr')
  assert.equal(startSprache({ gespeichert: null, app: true, geraetListe: ['ar_EG'] }), 'ar')
  assert.equal(startSprache({ gespeichert: null, app: true, geraetListe: ['EN-gb'] }), 'en')
})

test('App: andere Handy-Sprache ergibt Deutsch, ausser eine spaetere passt', () => {
  assert.equal(startSprache({ gespeichert: null, app: true, geraetListe: ['fr-FR'] }), 'de')
  assert.equal(startSprache({ gespeichert: null, app: true, geraetListe: ['fr-FR', 'en-US'] }), 'en')
  assert.equal(startSprache({ gespeichert: null, app: true, geraetListe: [] }), 'de')
  assert.equal(startSprache({ gespeichert: null, app: true, geraetListe: undefined }), 'de')
})

test('App: von Hand gewaehlte Sprache gewinnt', () => {
  assert.equal(startSprache({ gespeichert: 'de', app: true, geraetListe: ['tr-TR'] }), 'de')
  assert.equal(startSprache({ gespeichert: 'ar', app: true, geraetListe: ['en-US'] }), 'ar')
})

test('geraetSprache: Unsinn ergibt null', () => {
  assert.equal(geraetSprache([null, '', 'zz']), null)
  assert.equal(geraetSprache('de'), null)
})
