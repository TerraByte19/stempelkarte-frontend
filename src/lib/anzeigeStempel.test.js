import test from 'node:test'
import assert from 'node:assert/strict'
import {
  KONFETTI, NACHRICHT_FELDER, STEMPEL_ABFRAGE_MS, STEMPEL_ZEIGEN_MS, STERNE, anzeigeDesign, gefuellteKreise, neueStempelMeldung,
  nachrichtenBody, nachrichtenFormular, scanMeldungText, scanMoment, scanNachrichten, stempelAbfrageArt, stempelArt, stempelBildFuer,
} from './anzeige.js'
import { MIN_KONTRAST, kontrast } from './kontrast.js'

test('neuer Stempel: Stand des Kunden, Zeit zieht das Alter ab', () => {
  const m = neueStempelMeldung({ nr: 17, stempel: 5, von: 8, voll: false, alterMs: 1200 }, null)
  assert.deepEqual(m, { nr: 17, stempel: 5, von: 8, voll: false, eingeloest: false, zeigenMs: STEMPEL_ZEIGEN_MS - 1200 })
  assert.ok(STEMPEL_ABFRAGE_MS <= 3000)
})

test('dieselbe Nummer nur einmal', () => {
  assert.equal(neueStempelMeldung({ nr: 17, stempel: 5, von: 8, voll: false, alterMs: 0 }, 17), null)
  assert.ok(neueStempelMeldung({ nr: 18, stempel: 6, von: 8, voll: false, alterMs: 0 }, 17))
})

test('nichts da (204) oder kaputte Antwort: nichts zeigen', () => {
  assert.equal(neueStempelMeldung(null, null), null)
  assert.equal(neueStempelMeldung({}, null), null)
  assert.equal(neueStempelMeldung({ nr: 'x', stempel: 5, von: 8 }, null), null)
  assert.equal(neueStempelMeldung({ nr: 1, stempel: 5.5, von: 8 }, null), null)
  assert.equal(neueStempelMeldung({ nr: 1, stempel: -1, von: 8 }, null), null)
  assert.equal(neueStempelMeldung({ nr: 1, stempel: 1, von: 0 }, null), null)
})

test('zu alt: nicht mehr zeigen, spaet angekommen: kurz zeigen', () => {
  assert.equal(neueStempelMeldung({ nr: 1, stempel: 5, von: 8, alterMs: STEMPEL_ZEIGEN_MS }, null), null)
  assert.equal(neueStempelMeldung({ nr: 1, stempel: 5, von: 8, alterMs: 25_000 }, null), null)
  assert.equal(neueStempelMeldung({ nr: 1, stempel: 5, von: 8, alterMs: STEMPEL_ZEIGEN_MS - 100 }, null).zeigenMs, 3000)
  // Ohne oder mit unsinnigem Alter: volle Zeit.
  assert.equal(neueStempelMeldung({ nr: 1, stempel: 5, von: 8 }, null).zeigenMs, STEMPEL_ZEIGEN_MS)
  assert.equal(neueStempelMeldung({ nr: 1, stempel: 5, von: 8, alterMs: -5 }, null).zeigenMs, STEMPEL_ZEIGEN_MS)
})

test('volle Karte: alle Kreise, nie mehr Stempel als Ziel', () => {
  const voll = neueStempelMeldung({ nr: 2, stempel: 0, von: 8, voll: true, alterMs: 0 }, null)
  assert.equal(voll.voll, true)
  assert.equal(voll.stempel, 8)
  assert.equal(neueStempelMeldung({ nr: 3, stempel: 12, von: 8, alterMs: 0 }, null).stempel, 8)
  assert.equal(neueStempelMeldung({ nr: 4, stempel: 3, von: 8, voll: 'ja' }, null).voll, false)
})

test('gefuellte Kreise', () => {
  assert.equal(gefuellteKreise(null, 8), 0)
  assert.equal(gefuellteKreise({ stempel: 5, von: 8, voll: false }, 8), 5)
  assert.equal(gefuellteKreise({ stempel: 8, von: 8, voll: true }, 8), 8)
  // Mehr als 20 Stempel: keine Kreise, nur Text.
  assert.equal(gefuellteKreise({ stempel: 5, von: 30, voll: false }, 0), 0)
  // Ziel inzwischen kleiner als der Stand: nicht ueber die Reihe hinaus.
  assert.equal(gefuellteKreise({ stempel: 9, von: 10, voll: false }, 6), 6)
  assert.equal(gefuellteKreise({ stempel: 2, von: 4, voll: true }, 6), 6)
})

test('Abfrage: weiter, aus (aelteres Backend, Zugang weg) oder Netz', () => {
  assert.equal(stempelAbfrageArt(200), 'weiter')
  assert.equal(stempelAbfrageArt(204), 'weiter')
  // Aelteres Backend: Pfad nicht auf der Erlaubnisliste (403) oder unbekannt (404).
  assert.equal(stempelAbfrageArt(403), 'aus')
  assert.equal(stempelAbfrageArt(404), 'aus')
  assert.equal(stempelAbfrageArt(401), 'aus')
  assert.equal(stempelAbfrageArt(0), 'netz')
  assert.equal(stempelAbfrageArt(500), 'netz')
  assert.equal(stempelAbfrageArt(503), 'netz')
})

// ── Stempel im Design der Karte (GET /api/anzeige/karten) ──────────────

const KARTE = {
  id: 'C', name: 'Kaffee', farbe: '#5B3A29', textFarbe: '#FFFFFF', stempel: 8,
  stempelSymbol: 'heart', stempelBilder: [], stempelFarbe: '#E74C3C', leereStempel: 'faded',
}

test('Stempel-Design: Symbol, Farbe und leere Felder wie auf der Karte', () => {
  const d = anzeigeDesign(KARTE)
  assert.deepEqual(d.stempelArt, { symbol: 'heart', bilder: [], symbolFarbe: '#E74C3C', leer: 'faded' })
  assert.equal(anzeigeDesign({ ...KARTE, leereStempel: 'number' }).stempelArt.leer, 'number')
})

test('Stempel-Design: aelteres Backend ohne die Felder = schlichte Kreise', () => {
  assert.equal(anzeigeDesign({ id: 'C', name: 'Kaffee', stempel: 8 }).stempelArt, null)
  assert.equal(anzeigeDesign(null).stempelArt, null)
  assert.equal(stempelArt(undefined, '#000000', '#FFFFFF'), null)
})

test('Stempel-Design: Unsinn faellt auf die Vorgaben zurueck', () => {
  const a = anzeigeDesign({ ...KARTE, stempelSymbol: '<script>', stempelBilder: 'https://b.test/x.png',
    stempelFarbe: 'rot', leereStempel: 'bunt' }).stempelArt
  assert.equal(a.symbol, 'coffee')
  assert.deepEqual(a.bilder, [])
  // Kaputte Stempelfarbe: die Kartenfarbe, die hebt sich von der Scheibe ab.
  assert.equal(a.symbolFarbe, '#5B3A29')
  assert.equal(a.leer, 'number')
})

test('Stempel-Design: eigene Bilder nur https, in Reihenfolge, wiederholt', () => {
  const a = anzeigeDesign({ ...KARTE, stempelBilder: [
    ' https://b.test/1.png ', 'http://b.test/2.png', 'javascript:alert(1)', null, 'https://b.test/3.png',
  ] }).stempelArt
  assert.deepEqual(a.bilder, ['https://b.test/1.png', 'https://b.test/3.png'])
  assert.equal(stempelBildFuer(a, 0), 'https://b.test/1.png')
  assert.equal(stempelBildFuer(a, 1), 'https://b.test/3.png')
  assert.equal(stempelBildFuer(a, 2), 'https://b.test/1.png')
  // Ohne Bilder oder ohne Design: Symbol bzw. Kreis.
  assert.equal(stempelBildFuer({ ...a, bilder: [] }, 0), '')
  assert.equal(stempelBildFuer(null, 0), '')
  assert.equal(stempelBildFuer(a, -1), '')
})

test('Stempel-Design: Symbol auf der Scheibe bleibt sichtbar, helle wie dunkle Karte', () => {
  // Dunkle Karte, weisse Schrift = weisse Scheibe: weisses Symbol waere unsichtbar -> Kartenfarbe.
  const dunkel = anzeigeDesign({ ...KARTE, stempelFarbe: '#FFFFFF' })
  assert.equal(dunkel.schrift, '#FFFFFF')
  assert.equal(dunkel.stempelArt.symbolFarbe, '#5B3A29')
  // Helle Karte, dunkle Schrift = dunkle Scheibe: dunkles Symbol -> Kartenfarbe.
  const hell = anzeigeDesign({ ...KARTE, farbe: '#FFF4D6', textFarbe: '#FFFFFF', stempelFarbe: '#1A1A1A' })
  assert.equal(hell.schrift, '#1C1C1E')
  assert.equal(hell.stempelArt.symbolFarbe, '#FFF4D6')
  // Helle Karte, gelbe Stempelfarbe auf dunkler Scheibe: bleibt gelb.
  assert.equal(anzeigeDesign({ ...KARTE, farbe: '#FFF4D6', stempelFarbe: '#FFD700' }).stempelArt.symbolFarbe, '#FFD700')
  // Was auch kommt: Scheibe hebt sich vom Grund ab, Symbol von der Scheibe.
  for (const farbe of ['#000000', '#FFFFFF', '#3C3489', '#FFD700', '#808080', '#2ECC71']) {
    for (const stempelFarbe of ['#000000', '#FFFFFF', '#6F4E37', '#FFD700', '#808080']) {
      const d = anzeigeDesign({ ...KARTE, farbe, textFarbe: '#FFFFFF', stempelFarbe })
      assert.ok(kontrast(d.schrift, d.hintergrund) >= MIN_KONTRAST, `${farbe}: Scheibe`)
      assert.ok(kontrast(d.schrift, d.stempelArt.symbolFarbe) >= MIN_KONTRAST, `${farbe}/${stempelFarbe}: Symbol`)
    }
  }
})

test('Moment nach dem Scan: noch 2, noch 1, voll, eingeloest, sonst Stand', () => {
  assert.equal(scanMoment(null), null)
  assert.equal(scanMoment({ stempel: 6, von: 8, voll: false }), 'noch2')
  assert.equal(scanMoment({ stempel: 7, von: 8, voll: false }), 'noch1')
  assert.equal(scanMoment({ stempel: 5, von: 8, voll: false }), 'stand')
  assert.equal(scanMoment({ stempel: 8, von: 8, voll: true }), 'voll')
  assert.equal(scanMoment({ stempel: 8, von: 8, voll: true, eingeloest: true }), 'eingeloest')
  // Ziel 2: erster Stempel = noch 1, "noch 2" gibt es nicht
  assert.equal(scanMoment({ stempel: 0, von: 2, voll: false }), 'stand')
  assert.equal(scanMoment({ stempel: 1, von: 2, voll: false }), 'noch1')
  assert.equal(scanMoment({ stempel: 0, von: 1, voll: false }), 'noch1')
})

test('eingeloest kommt aus der Antwort und heisst immer voll; fehlt es: nein', () => {
  const e = neueStempelMeldung({ nr: 5, stempel: 0, von: 8, eingeloest: true, alterMs: 0 }, null)
  assert.equal(e.eingeloest, true)
  assert.equal(e.voll, true)
  assert.equal(e.stempel, 8)
  assert.equal(neueStempelMeldung({ nr: 6, stempel: 8, von: 8, voll: true }, null).eingeloest, false)
  assert.equal(neueStempelMeldung({ nr: 7, stempel: 3, von: 8, eingeloest: 'ja' }, null).eingeloest, false)
})

// t() wie in LangContext, mit deutschen Texten.
const TEXTE = {
  anzeige_gestempelt: 'Stempel {n} von {von}',
  anzeige_noch2_titel: 'Noch 2 Stempel!', anzeige_noch2_text: 'Dann gibt es {praemie}.',
  anzeige_noch1_titel: 'Nur noch 1 Stempel!', anzeige_noch1_text: 'Beim nächsten Mal gibt es {praemie}.',
  anzeige_voll_titel: 'Karte voll!', anzeige_voll_text: 'Löse deine Prämie beim nächsten Besuch ein.',
  anzeige_eingeloest_titel: 'Prämie eingelöst', anzeige_eingeloest_text: 'Viel Spaß mit {praemie}! Bitte dem Personal zeigen.',
  anzeige_praemie_wort: 'Prämie',
}
const t = (key, vars) => Object.entries(vars || {}).reduce((s, [k, v]) => s.replaceAll(`{${k}}`, v), TEXTE[key] ?? key)
const iso = x => `\u2068${x}\u2069`

test('Text nach dem Scan: Standard mit Praemie, isoliert', () => {
  const d = anzeigeDesign({ ...KARTE, praemie: 'Kaffee gratis' })
  assert.deepEqual(scanMeldungText({ stempel: 6, von: 8, voll: false }, d, t),
    { moment: 'noch2', titel: 'Noch 2 Stempel!', text: `Dann gibt es ${iso('Kaffee gratis')}.` })
  assert.equal(scanMeldungText({ stempel: 7, von: 8 }, d, t).text, `Beim nächsten Mal gibt es ${iso('Kaffee gratis')}.`)
  assert.deepEqual(scanMeldungText({ stempel: 8, von: 8, voll: true }, d, t),
    { moment: 'voll', titel: 'Karte voll!', text: 'Löse deine Prämie beim nächsten Besuch ein.' })
  assert.equal(scanMeldungText({ stempel: 8, von: 8, voll: true, eingeloest: true }, d, t).text,
    `Viel Spaß mit ${iso('Kaffee gratis')}! Bitte dem Personal zeigen.`)
  assert.deepEqual(scanMeldungText({ stempel: 3, von: 8 }, d, t), { moment: 'stand', titel: '', text: 'Stempel 3 von 8' })
  assert.equal(scanMeldungText(null, d, t), null)
  // Ohne Praemientext: das Wort "Praemie".
  assert.equal(scanMeldungText({ stempel: 6, von: 8 }, anzeigeDesign(KARTE), t).text, `Dann gibt es ${iso('Prämie')}.`)
})

test('Text nach dem Scan: eigener Text des Ladens vor Standard, {praemie} ueberall', () => {
  const d = anzeigeDesign({ ...KARTE, praemie: 'Eis $& mehr', nachrichten: {
    noch2Titel: '  Fast geschafft  ', noch2Text: '', vollText: 'Gleich gibt es {praemie}, und nochmal {praemie}',
    eingeloestTitel: '   ',
  } })
  const n2 = scanMeldungText({ stempel: 6, von: 8 }, d, t)
  assert.equal(n2.titel, 'Fast geschafft')
  // Leer = Standard; "$&" im Praemientext bleibt, wie es ist.
  assert.equal(n2.text, `Dann gibt es ${iso('Eis $& mehr')}.`)
  const v = scanMeldungText({ stempel: 8, von: 8, voll: true }, d, t)
  assert.equal(v.titel, 'Karte voll!')
  assert.equal(v.text, `Gleich gibt es ${iso('Eis $& mehr')}, und nochmal ${iso('Eis $& mehr')}`)
  assert.equal(scanMeldungText({ stempel: 8, von: 8, voll: true, eingeloest: true }, d, t).titel, 'Prämie eingelöst')
})

test('eigene Texte: aelteres Backend ohne nachrichten/feier = Standard und Feier an', () => {
  const alt = anzeigeDesign({ id: 'C', name: 'Kaffee', stempel: 8 })
  assert.equal(alt.feier, true)
  for (const f of NACHRICHT_FELDER) assert.equal(alt.nachrichten[f], null)
  assert.equal(anzeigeDesign({ ...KARTE, feier: false }).feier, false)
  assert.equal(anzeigeDesign({ ...KARTE, feier: 'nein' }).feier, true)
  assert.deepEqual(scanNachrichten('Unsinn'), scanNachrichten(null))
  assert.equal(scanNachrichten({ vollTitel: 42 }).vollTitel, null)
})

test('weisser Kasten: Schrift in Kartenfarbe, auf heller Karte lesbar', () => {
  assert.equal(anzeigeDesign(KARTE).kastenSchrift, '#5B3A29')
  const hell = anzeigeDesign({ ...KARTE, farbe: '#FFF4D6' })
  assert.ok(kontrast(hell.kastenSchrift, '#FFFFFF') >= MIN_KONTRAST)
})

test('Konfetti und Sterne: Menge, Formen, Farben, Zeiten', () => {
  assert.equal(KONFETTI.length, 80)
  assert.deepEqual(new Set(KONFETTI.map(k => k.form)), new Set(['kreis', 'rechteck', 'streifen']))
  assert.equal(new Set(KONFETTI.map(k => k.farbe)).size, 7)
  assert.ok(KONFETTI.every(k => k.verzug >= 0 && k.verzug <= 1800 && k.links >= 0 && k.links < 100))
  assert.equal(STERNE.length, 40)
  assert.ok(STERNE.every(s => s.groesse >= 10 && s.groesse <= 25))
})

test('Editor: Formular aus der Antwort und Body fuers Speichern', () => {
  const f = nachrichtenFormular({ moeglich: true, feier: false, noch2Titel: 'Fast!', vollText: null })
  assert.equal(f.feier, false)
  assert.equal(f.noch2Titel, 'Fast!')
  assert.equal(f.vollText, '')
  assert.equal(nachrichtenFormular({}).feier, true)
  const b = nachrichtenBody({ ...f, noch1Text: '  Gleich {praemie}  ', noch2Titel: '   ' })
  assert.equal(b.feier, false)
  assert.equal(b.noch1Text, 'Gleich {praemie}')
  assert.equal(b.noch2Titel, null)
  assert.deepEqual(Object.keys(b).sort(), ['feier', ...NACHRICHT_FELDER].sort())
})
