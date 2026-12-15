import { test } from 'node:test'
import assert from 'node:assert/strict'
import { aboLaeuftNoch, guthabenBestaetigt, loeschenFreigegeben } from './ladenLoeschen.js'

const laden = { id: 'a1b2c3', name: 'Café  Müller' }

test('offenes Guthaben: nur der genaue Betrag gibt frei', () => {
  assert.equal(guthabenBestaetigt('123,45', 12345), true)
  assert.equal(guthabenBestaetigt('123.45 €', 12345), true)
  assert.equal(guthabenBestaetigt('123,44', 12345), false)
  assert.equal(guthabenBestaetigt('1.200,00 €', 120000), true)
  assert.equal(guthabenBestaetigt('1200', 120000), true)
  assert.equal(guthabenBestaetigt('1.200', 120000), false)
  assert.equal(guthabenBestaetigt('', 12345), false)
  for (const c of [0, undefined, null]) assert.equal(guthabenBestaetigt('', c), true)
})

test('leere Eingabe gibt nichts frei', () => {
  assert.equal(loeschenFreigegeben('', laden), false)
  assert.equal(loeschenFreigegeben('   ', laden), false)
  assert.equal(loeschenFreigegeben(undefined, laden), false)
})

test('Name gibt frei, Gross/klein und Leerzeichen egal', () => {
  assert.equal(loeschenFreigegeben('Café Müller', laden), true)
  assert.equal(loeschenFreigegeben('  café müller ', laden), true)
  assert.equal(loeschenFreigegeben('CAFÉ  MÜLLER', laden), true)
})

test('Umlaut in zerlegter Schreibweise zaehlt wie der fertige', () => {
  // "u" + Trema (macOS-Tastatur, Kopieren aus PDFs)
  assert.equal(loeschenFreigegeben('Café Müller', laden), true)
})

test('Teil des Namens oder Tippfehler gibt nicht frei', () => {
  assert.equal(loeschenFreigegeben('Café', laden), false)
  assert.equal(loeschenFreigegeben('Cafe Müller', laden), false)
  assert.equal(loeschenFreigegeben('Café Müller!', laden), false)
})

test('ID gibt frei, aber nur genau', () => {
  assert.equal(loeschenFreigegeben('a1b2c3', laden), true)
  assert.equal(loeschenFreigegeben(' a1b2c3 ', laden), true)
  assert.equal(loeschenFreigegeben('A1B2C3', laden), false)
  assert.equal(loeschenFreigegeben('a1b2c', laden), false)
})

test('Laden ohne Namen: nur die ID gibt frei', () => {
  const ohne = { id: 7, name: '' }
  assert.equal(loeschenFreigegeben('7', ohne), true)
  assert.equal(loeschenFreigegeben('', ohne), false)
})

test('ohne Laden nie frei', () => {
  assert.equal(loeschenFreigegeben('x', null), false)
})

test('laufendes Abo bei eingerichteter oder fehlgeschlagener, nicht gekuendigter Lastschrift', () => {
  assert.equal(aboLaeuftNoch({ zahlungStatus: 'EINGERICHTET' }), true)
  assert.equal(aboLaeuftNoch({ zahlungStatus: 'FEHLGESCHLAGEN' }), true)
  assert.equal(aboLaeuftNoch({ zahlungStatus: 'EINGERICHTET', zahlungGekuendigt: true }), false)
  assert.equal(aboLaeuftNoch({ zahlungStatus: 'BEENDET' }), false)
  assert.equal(aboLaeuftNoch({ zahlungStatus: 'OHNE' }), false)
  assert.equal(aboLaeuftNoch({}), false)
  assert.equal(aboLaeuftNoch(null), false)
})
