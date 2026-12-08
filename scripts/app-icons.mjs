// Quellbilder fuer @capacitor/assets aus dem Stampit-Zeichen
// (public/favicon.svg ohne den lila Untergrund). Aufruf: node scripts/app-icons.mjs
// Wer ein gestaltetes Icon hat, legt es als assets/icon-only.png (1024 px,
// ohne Transparenz) ab und laesst diesen Schritt weg.
// ACHTUNG: Seit 08.12.2026 kommen Icon und Startbild aus dem gestalteten
// Stampit-Logo (lila Verlauf, Schriftzug StampIT). Dieses Skript wuerde sie
// mit dem alten Zeichen auf #3C3489 ueberschreiben - nicht mehr ausfuehren.
import sharp from 'sharp'
import { mkdirSync } from 'node:fs'

const LILA = '#3C3489'
const ZEICHEN = '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24">'
    + '<circle cx="12" cy="8" r="3.2" fill="#fff"/><rect x="10.7" y="10.4" width="2.6" height="3.4" fill="#fff"/>'
    + '<rect x="6.6" y="13.4" width="10.8" height="2.8" rx="1" fill="#fff"/>'
    + '<rect x="7.6" y="18" width="8.8" height="1.3" rx=".65" fill="#fff" opacity=".8"/></svg>'

mkdirSync('assets', { recursive: true })

function zeichen(groesse) {
  return sharp(Buffer.from(ZEICHEN), { density: 2400 }).resize(groesse, groesse).png().toBuffer()
}

async function aufLila(groesse, anteil, datei) {
  const bild = await sharp({ create: { width: groesse, height: groesse, channels: 3, background: LILA } })
      .composite([{ input: await zeichen(Math.round(groesse * anteil)), gravity: 'center' }])
      .png().toBuffer()
  // Ohne Alphakanal: Apple lehnt App-Icons mit Transparenz-Kanal ab, und
  // composite bringt den Kanal des Zeichens mit.
  await sharp(bild).removeAlpha().png().toFile(datei)
}

// iOS: ein Bild ohne Transparenz. Android adaptiv: Vorder- und Hintergrund,
// das Zeichen in der sicheren Mitte (66 % der Flaeche).
await aufLila(1024, 0.72, 'assets/icon-only.png')
await sharp({ create: { width: 1024, height: 1024, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
    .composite([{ input: await zeichen(560), gravity: 'center' }]).png().toFile('assets/icon-foreground.png')
await sharp({ create: { width: 1024, height: 1024, channels: 3, background: LILA } }).removeAlpha().png().toFile('assets/icon-background.png')
await aufLila(2732, 0.22, 'assets/splash.png')
await aufLila(2732, 0.22, 'assets/splash-dark.png')
console.log('assets/ fertig')
