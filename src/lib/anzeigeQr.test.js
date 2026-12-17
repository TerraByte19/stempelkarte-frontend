import test from 'node:test'
import assert from 'node:assert/strict'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { QRCodeSVG } from 'qrcode.react'

// Wie im Scan-Display (pages/Anzeige.jsx): Stufe M, ohne eigenen Rand
// (die Ruhezone ist die weisse Karte drumherum). viewBox = Module je Seite.
function module(url) {
  const svg = renderToStaticMarkup(createElement(QRCodeSVG, { value: url, size: 512, level: 'M' }))
  return Number(/viewBox="0 0 (\d+) \d+"/.exec(svg)[1])
}

test('kurzer Code in Grossbuchstaben: QR Version 3 (29 x 29) bei Stufe M', () => {
  // So liefert ihn der Server (KundenLink.selbstScanKurz): 31 + 29 = 60 Zeichen.
  const url = 'HTTPS://KARTE.STAMPIT-APP.DE/S/CEAMHQAYXGEOGJTWMO6YB6X5TCXQ4'
  assert.equal(url.length, 60)
  assert.equal(module(url), 29)
})

test('dieselbe Adresse in Kleinbuchstaben waere groesser (Byte-Modus)', () => {
  assert.ok(module('https://karte.stampit-app.de/s/ceamhqayxgeogjtwmo6yb6x5tcxq4') > 29)
})

test('altes langes Format: deutlich mehr Module', () => {
  const alt = 'https://karte.stampit-app.de/s/U0hPUC0xQjdGQUU1RnxhYmNkZWYwMTIzNDU2Nzg5fENBUkQtMUEyQjNDNER8Mjk5ODEzNjA.' +
    'q3KZr2d1c4nX9bWm0oTqvPz8YkLhJgFeDcBaS7Ri5uE'
  assert.ok(module(alt) >= 49, `alt: ${module(alt)}`)
})
