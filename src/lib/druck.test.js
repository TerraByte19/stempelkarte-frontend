import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  FORMATE, SPRACHEN, QR_MIN_MM, qrGroesse, aufstellerQr, zeilen, seitenRegel, namenFaktor, textIn,
  startSprache, druckTexte, druckFarben, dunkelGenug,
} from './druck.js'

test('QR-Code ist in jedem Format mindestens 3 cm gross', () => {
  for (const format of Object.keys(FORMATE)) {
    for (const rund of [false, true]) {
      assert.ok(qrGroesse(format, rund) >= QR_MIN_MM, `${format} rund=${rund}`)
    }
  }
  assert.ok(QR_MIN_MM >= 30)
})

test('runder Aufkleber hat einen kleineren QR als der eckige', () => {
  assert.ok(qrGroesse('aufkleber8', true) < qrGroesse('aufkleber8', false))
})

test('Aufkleber passen mit Abstand auf ein A4-Blatt (mit 10 mm Rand)', () => {
  for (const id of ['aufkleber8', 'aufkleber12']) {
    const f = FORMATE[id]
    const breite = f.spalten * f.groesse + (f.spalten - 1) * f.abstand
    const hoehe = f.zeilen * f.groesse + (f.zeilen - 1) * f.abstand
    assert.ok(breite <= 210 - 20, `${id} Breite ${breite}`)
    // unten bleibt Platz fuer die 5-cm-Kontrolllinie
    assert.ok(hoehe <= 297 - 20 - 12, `${id} Hoehe ${hoehe}`)
  }
})

test('Aufsteller fuellen das A4-Blatt genau', () => {
  const a5 = FORMATE.a5
  assert.equal(a5.spalten * a5.breite, 297)
  assert.equal(a5.hoehe, 210)
  const a6 = FORMATE.a6
  assert.equal(a6.spalten * a6.breite, 210)
  assert.equal(a6.zeilen * a6.hoehe, 297)
  assert.equal(FORMATE.zelt.hoehe * 2, 297)
})

test('@page je Format', () => {
  assert.equal(seitenRegel('a5'), '@page { size: A4 landscape; margin: 0; }')
  assert.equal(seitenRegel('aufkleber8'), '@page { size: A4 portrait; margin: 0; }')
  assert.equal(seitenRegel('gibtsnicht'), '@page { size: A4 portrait; margin: 0; }')
})

test('lange Ladennamen werden kleiner gesetzt', () => {
  assert.equal(namenFaktor('Café Rose'), 1)
  assert.ok(namenFaktor('Friseursalon Bella Capelli am Marktplatz') < namenFaktor('Barber Ali'))
  assert.equal(namenFaktor(''), 1)
  assert.equal(namenFaktor(null), 1)
  // Zeichen zaehlen, nicht UTF-16-Einheiten
  assert.equal(namenFaktor('مقهى الورد'), 1)
})

test('Texte in der Sprache des Drucks, nicht des Panels', () => {
  assert.equal(textIn('de', 'druck_p_titel'), 'Scan mich!')
  assert.notEqual(textIn('tr', 'druck_p_titel'), textIn('de', 'druck_p_titel'))
  assert.equal(textIn('de', 'druck_p_belohnung', { n: 10, reward: 'Kaffee' }), 'Nach 10 Stempeln: Kaffee')
})

test('Startsprache: Laden vor Panel, sonst Deutsch', () => {
  assert.equal(startSprache('tr', 'de'), 'tr')
  assert.equal(startSprache(undefined, 'ar'), 'ar')
  assert.equal(startSprache('fr', 'xx'), 'de')
})

test('Belohnung nur bei Stempelkarte mit Ziel und Text', () => {
  assert.equal(druckTexte('de', { type: 'STAMP', rewardThreshold: 10, rewardText: 'Kaffee gratis' }).belohnung,
    'Nach 10 Stempeln: Kaffee gratis')
  assert.equal(druckTexte('de', { rewardThreshold: 8, rewardText: 'Haarschnitt' }).belohnung,
    'Nach 8 Stempeln: Haarschnitt')
  assert.equal(druckTexte('de', { type: 'STAMP', rewardThreshold: 10, rewardText: '  ' }).belohnung, null)
  assert.equal(druckTexte('de', { type: 'STAMP', rewardThreshold: 0, rewardText: 'x' }).belohnung, null)
  assert.equal(druckTexte('de', { type: 'POINTS', rewardThreshold: 10, rewardText: 'x' }).belohnung, null)
  assert.equal(druckTexte('de', null).belohnung, null)
})

test('Aufruf passt zum Kartentyp, Arabisch von rechts', () => {
  assert.equal(druckTexte('de', { type: 'STAMP' }).cta, 'Hol dir deine Stempelkarte')
  assert.notEqual(druckTexte('de', { type: 'POINTS' }).cta, druckTexte('de', { type: 'STAMP' }).cta)
  assert.equal(druckTexte('ar', {}).dir, 'rtl')
  assert.equal(druckTexte('tr', {}).dir, 'ltr')
})

test('Farben: Karte vor Laden, kaputte Werte fallen auf Stampit-Lila', () => {
  assert.deepEqual(druckFarben({ colorBackground: '#112233', colorForeground: '#FFFFFF' }, {}, false),
    { hintergrund: '#112233', schrift: '#FFFFFF', akzent: '#FFFFFF' })
  assert.equal(druckFarben({ colorBackground: '' }, { colorBackground: '#445566' }, false).hintergrund, '#445566')
  assert.equal(druckFarben({ colorBackground: 'rot' }, null, false).hintergrund, '#3C3489')
})

test('Farbe sparen: weisser Grund, helle Kartenfarbe nicht als Schrift', () => {
  const dunkel = druckFarben({ colorBackground: '#3C3489' }, null, true)
  assert.equal(dunkel.hintergrund, '#FFFFFF')
  assert.equal(dunkel.akzent, '#3C3489')
  assert.equal(druckFarben({ colorBackground: '#FAE36B' }, null, true).akzent, '#1A1A1A')
  assert.equal(dunkelGenug('#000000'), true)
  assert.equal(dunkelGenug('#FFFFFF'), false)
  assert.equal(dunkelGenug('kaputt'), false)
})

test('zeilen: leer 0, kurz 1, lang hoechstens max', () => {
  assert.equal(zeilen('', 5, 80), 0)
  assert.equal(zeilen(null, 5, 80), 0)
  assert.equal(zeilen('Kaffee', 5, 80), 1)
  assert.equal(zeilen('x'.repeat(500), 5, 80), 2)
  assert.equal(zeilen('x'.repeat(500), 5, 80, 3), 3)
})

test('aufstellerQr: kurze Texte = volle Groesse, lange = kleiner, nie unter 3 cm', () => {
  for (const format of ['a5', 'a6']) {
    for (const lang of SPRACHEN) {
      const kurz = druckTexte(lang, { type: 'MEMBER' })
      assert.equal(aufstellerQr(format, { name: 'Rose', texte: kurz }), qrGroesse(format), `${format} ${lang} kurz`)
      const lang2 = druckTexte(lang, { type: 'STAMP', rewardThreshold: 10, rewardText: 'Ein großer Cappuccino nach Wahl und ein Stück hausgemachter Kuchen aus der Vitrine' })
      const q = aufstellerQr(format, { name: 'Friseursalon Bella Capelli am Marktplatz Nord', logo: true, texte: lang2 })
      assert.ok(q < qrGroesse(format), `${format} ${lang} lang wird kleiner`)
      assert.ok(q >= QR_MIN_MM, `${format} ${lang} lang >= 30 mm`)
    }
    // Schlimmster Fall (alles zweizeilig, riesige Texte): QR bleibt bei mindestens 30 mm.
    const riesig = { titel: 'x'.repeat(300), cta: 'x'.repeat(300), belohnung: 'x'.repeat(300), wallet: 'x'.repeat(300) }
    assert.ok(aufstellerQr(format, { name: 'x'.repeat(300), logo: true, texte: riesig }) >= QR_MIN_MM)
  }
  // Andere Formate: wie bisher
  assert.equal(aufstellerQr('zelt', {}), qrGroesse('zelt'))
  assert.equal(aufstellerQr('gibtsnicht'), QR_MIN_MM)
})
