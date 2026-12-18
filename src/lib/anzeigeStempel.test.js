import test from 'node:test'
import assert from 'node:assert/strict'
import {
  STEMPEL_ABFRAGE_MS, STEMPEL_ZEIGEN_MS, anzeigeDesign, gefuellteKreise, neueStempelMeldung, stempelAbfrageArt, stempelZeile,
  stempelArt, stempelBildFuer,
} from './anzeige.js'
import { MIN_KONTRAST, kontrast } from './kontrast.js'

test('neuer Stempel: Stand des Kunden, Zeit zieht das Alter ab', () => {
  const m = neueStempelMeldung({ nr: 17, stempel: 5, von: 8, voll: false, alterMs: 1200 }, null)
  assert.deepEqual(m, { nr: 17, stempel: 5, von: 8, voll: false, zeigenMs: STEMPEL_ZEIGEN_MS - 1200 })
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

test('stempelZeile: noch 2, noch 1, voll, sonst Stand', () => {
  assert.equal(stempelZeile(null), null)
  assert.deepEqual(stempelZeile({ stempel: 6, von: 8, voll: false }), { key: 'anzeige_noch_zwei', vars: { n: 6, von: 8 } })
  assert.equal(stempelZeile({ stempel: 7, von: 8, voll: false }).key, 'anzeige_noch_eins')
  assert.equal(stempelZeile({ stempel: 5, von: 8, voll: false }).key, 'anzeige_gestempelt')
  assert.equal(stempelZeile({ stempel: 8, von: 8, voll: true }).key, 'anzeige_gestempelt_voll')
  // Ziel 2: erster Stempel = noch 1, "noch 2" gibt es nicht
  assert.equal(stempelZeile({ stempel: 0, von: 2, voll: false }).key, 'anzeige_gestempelt')
  assert.equal(stempelZeile({ stempel: 1, von: 2, voll: false }).key, 'anzeige_noch_eins')
})
