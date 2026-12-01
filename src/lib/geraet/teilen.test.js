import test from 'node:test'
import assert from 'node:assert/strict'
import { dateiNameSicher, istAbbruch } from './teilen.js'

test('Dateiname ohne Zeichen, die das Teilen-Blatt stoeren', () => {
  assert.equal(dateiNameSicher('qr-Café / Nord?.png'), 'qr-Café-Nord-.png')
  assert.equal(dateiNameSicher(''), 'datei')
  assert.equal(dateiNameSicher('a'.repeat(200)).length, 80)
})

test('Schliessen des Teilen-Blatts ist kein Fehler', () => {
  // @capacitor/share lehnt beim Abbrechen mit "Share canceled" ab (iOS und Android)
  assert.equal(istAbbruch(new Error('Share canceled')), true)
  assert.equal(istAbbruch(new Error('Bild nicht geladen (500)')), false)
  assert.equal(istAbbruch(undefined), false)
})
