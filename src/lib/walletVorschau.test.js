import test from 'node:test'
import assert from 'node:assert/strict'
import { istVorschauLink, oeffnenWie, vorschauAnfrage, vorschauFehler, vorschauGeraet, walletFuerGeraet } from './walletVorschau.js'

const DESIGN = {
  colorBackground: '#102030', colorForeground: ' #FFFFFF ', colorLabel: '#FAC875',
  logoUrl: 'https://res.cloudinary.com/x/logo.png', logoRing: true, heroImageUrl: '',
  walletStyle: 'number', stampIconType: 'preset', stampPreset: 'coffee', stampColor: '#6F4E37',
  emptyStampStyle: 'number', stampIconUrl: 'https://res.cloudinary.com/x/s.png', stampIconUrls: ['a'],
  logoOriginalUrl: 'https://res.cloudinary.com/x/orig.png',
}

test('Anfrage: Design aus dem Editor, nur was der Server kennt', () => {
  const body = vorschauAnfrage({ design: DESIGN, name: ' Kaffee ', walletName: ' Filiale ', reward: ' Gratis ', stamps: '8', sprache: 'tr' })
  assert.deepEqual(body, {
    colorBackground: '#102030', colorForeground: '#FFFFFF', colorLabel: '#FAC875', stampColor: '#6F4E37',
    walletStyle: 'number', stampIconType: 'preset', stampPreset: 'coffee', emptyStampStyle: 'number',
    logoUrl: 'https://res.cloudinary.com/x/logo.png', heroImageUrl: '',
    name: 'Kaffee', rewardText: 'Gratis', rewardThreshold: 8, walletName: 'Filiale', sprache: 'tr',
  })
})

test('Stempel-Bilder gehen nicht mit: sie werden beim Hochladen sofort gespeichert', () => {
  const body = vorschauAnfrage({ design: DESIGN })
  assert.equal(body.stampIconUrls, undefined)
  assert.equal(body.stampIconUrl, undefined)
  assert.equal(body.logoOriginalUrl, undefined)
})

test('leere Felder = wie gespeichert; Bild "" = entfernt', () => {
  const body = vorschauAnfrage({ design: { colorBackground: '', heroImageUrl: '', stripImageUrl: undefined }, name: '  ', reward: '', stamps: '' })
  assert.deepEqual(body, { heroImageUrl: '' })
})

test('Stempelzahl ausserhalb 1 bis 100 geht nicht mit', () => {
  assert.equal(vorschauAnfrage({ stamps: 0 }).rewardThreshold, undefined)
  assert.equal(vorschauAnfrage({ stamps: 101 }).rewardThreshold, undefined)
  assert.equal(vorschauAnfrage({ stamps: 'abc' }).rewardThreshold, undefined)
  assert.equal(vorschauAnfrage({ stamps: 100 }).rewardThreshold, 100)
})

test('Wallet-Name "" bleibt "" (zurueck auf Ladennamen), fehlt er, geht nichts mit', () => {
  assert.equal(vorschauAnfrage({ walletName: '  ' }).walletName, '')
  assert.equal('walletName' in vorschauAnfrage({}), false)
})

test('lokale Bild-Vorschau (data:, blob:) geht nie zum Server', () => {
  const body = vorschauAnfrage({ design: { logoUrl: 'data:image/png;base64,AAAA', stripImageUrl: 'blob:https://x/1' } })
  assert.equal('logoUrl' in body, false)
  assert.equal('stripImageUrl' in body, false)
})

test('Wallet je Geraet: iPhone Apple, Android Google, Rechner waehlt', () => {
  assert.equal(walletFuerGeraet('ios'), 'apple')
  assert.equal(walletFuerGeraet('android'), 'google')
  assert.equal(walletFuerGeraet('samsung'), 'google')
  assert.equal(walletFuerGeraet('desktop'), null)
  // In der Laden-App zaehlt die Plattform der App.
  assert.equal(walletFuerGeraet('desktop', 'ios'), 'apple')
  assert.equal(walletFuerGeraet('ios', 'android'), 'google')
})

test('Oeffnen: App im In-App-Browser, iPhone im selben Tab, Android neuer Tab, Rechner per QR-Code', () => {
  assert.equal(oeffnenWie('ios', true), 'app')
  assert.equal(oeffnenWie('android', true), 'app')
  assert.equal(oeffnenWie('ios', false), 'hier')
  // Die Weiterleitung zu Google darf den Editor nicht verlassen.
  assert.equal(oeffnenWie('android', false), 'neuerTab')
  assert.equal(oeffnenWie('samsung', false), 'neuerTab')
  assert.equal(oeffnenWie('desktop', false), 'qr')
})

test('nur der eigene Abhol-Link wird geoeffnet', () => {
  const tok = 'A'.repeat(30) + '_-'
  assert.equal(istVorschauLink('https://api.stampit-app.de/api/public/wallet-vorschau/' + tok), true)
  assert.equal(istVorschauLink('http://localhost:8080/api/public/wallet-vorschau/' + tok), true)
  assert.equal(istVorschauLink('javascript:alert(1)'), false)
  assert.equal(istVorschauLink('https://evil.example/x'), false)
  assert.equal(istVorschauLink('https://api.test/api/public/wallet-vorschau/kurz'), false)
  assert.equal(istVorschauLink(undefined), false)
})

test('Fehlermeldungen: Drossel, nicht eingerichtet, Server-Text bei 400', () => {
  const t = k => k
  assert.equal(vorschauFehler({ response: { status: 429 } }, t), 'wv_zu_oft')
  assert.equal(vorschauFehler({ response: { status: 503 } }, t), 'wv_nicht_bereit')
  const falsch = { response: { status: 400, data: { error: 'Farbe muss im Format #RRGGBB sein' } } }
  // Der Server-Text ist deutsch: nur auf Deutsch zeigen, sonst eigener Text.
  assert.equal(vorschauFehler(falsch, t), 'Farbe muss im Format #RRGGBB sein')
  assert.equal(vorschauFehler(falsch, t, 'de'), 'Farbe muss im Format #RRGGBB sein')
  assert.equal(vorschauFehler(falsch, t, 'tr'), 'wv_eingabe')
  assert.equal(vorschauFehler({ response: { status: 400 } }, t), 'wv_eingabe')
  assert.equal(vorschauFehler({ response: { status: 404 } }, t), 'wv_karte_weg')
  assert.equal(vorschauFehler(new Error('Netz'), t), 'wv_fehler')
})

const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148'
const IPAD = 'Mozilla/5.0 (iPad; CPU OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148'
const IPADOS_DESKTOP = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Version/18.0 Safari/605.1.15'
const ANDROID = 'Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 Chrome/131.0 Mobile Safari/537.36'

test('iPad (auch mit Desktop-Kennung) wie Rechner: waehlen und QR-Code, nie direkt', () => {
  assert.equal(vorschauGeraet(IPAD, 5), 'tablet')
  assert.equal(vorschauGeraet(IPADOS_DESKTOP, 5), 'tablet')
  for (const plattform of ['web', 'ios']) {
    assert.equal(walletFuerGeraet('tablet', plattform), null)
  }
  assert.equal(oeffnenWie('tablet', false), 'qr')
  assert.equal(oeffnenWie('tablet', true), 'qr')
})

test('iPhone bleibt direkt, Mac ohne Touch ist Rechner, Android Google', () => {
  assert.equal(vorschauGeraet(IPHONE, 5), 'ios')
  assert.equal(walletFuerGeraet(vorschauGeraet(IPHONE, 5)), 'apple')
  assert.equal(vorschauGeraet(IPADOS_DESKTOP, 0), 'desktop')
  assert.equal(vorschauGeraet(ANDROID, 5), 'android')
  assert.equal(walletFuerGeraet(vorschauGeraet(ANDROID, 5)), 'google')
})
