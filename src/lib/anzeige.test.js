import test from 'node:test'
import assert from 'node:assert/strict'
import {
  FENSTER_MS, GNADE_MS, ablehnungArt, anzeigeDesign, anzeigeStand, gemerkteKarte, istKundengeraet, karteWaehlen,
  merkeAnzeige, merkeCode, merkeKarte, personalZugang, restZeit, stempelProReihe, vergissAnzeige, warAnzeige,
  zeitText,
} from './anzeige.js'
import { vergissKiosk, warKiosk } from './kiosk.js'

function speicher(start = {}) {
  const m = new Map(Object.entries(start))
  return { getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k) }
}
const zu = { getItem() { throw new Error('zu') }, setItem() { throw new Error('zu') }, removeItem() { throw new Error('zu') } }

test('Code steht bis kurz nach seinem Fenster, dann "offline"', () => {
  const c = merkeCode({ url: 'https://x/s/abc', restSekunden: 45 }, 1000)
  assert.equal(c.neuAb, 46_000)
  assert.deepEqual(anzeigeStand(c, 1000), { art: 'code', url: 'https://x/s/abc' })
  assert.equal(anzeigeStand(c, 46_000 + GNADE_MS - 1).art, 'code')
  assert.equal(anzeigeStand(c, 46_000 + GNADE_MS).art, 'offline')
  // Der Server laesst den Code bis Ende des Folgefensters gelten: beim Kunden bleibt Zeit.
  assert.ok(GNADE_MS <= 30_000)
})

test('ohne Code oder mit kaputter Antwort: offline bzw. sofort neu', () => {
  assert.equal(anzeigeStand(null, 0).art, 'offline')
  assert.equal(anzeigeStand({ gueltigBis: 10 }, 0).art, 'offline')
  assert.equal(merkeCode({ url: 'u', restSekunden: undefined }, 0).neuAb, 1000)
  assert.equal(merkeCode({ url: 'u', restSekunden: 0 }, 0).neuAb, 1000)
  assert.equal(merkeCode({ url: 'u', restSekunden: 9999 }, 0).neuAb, 60_000)
})

test('Ablehnungen', () => {
  assert.equal(ablehnungArt(401, { error: 'Kein gueltiger Anzeige-Zugang' }), 'gesperrt')
  assert.equal(ablehnungArt(403, null), 'gesperrt')
  assert.equal(ablehnungArt(403, {}), 'gesperrt')
  assert.equal(ablehnungArt(400, { error: 'Selbst-Scan ist ausgeschaltet.' }), 'problem')
  assert.equal(ablehnungArt(404, { error: 'Karte nicht gefunden' }), 'problem')
  // 404 ohne "error": Adresse unbekannt (aelteres Backend) - kein Text fuers Personal.
  assert.equal(ablehnungArt(404, { code: 'ADRESSE_UNBEKANNT' }), 'netz')
  assert.equal(ablehnungArt(0, null), 'netz')
  assert.equal(ablehnungArt(502, null), 'netz')
})

test('Tablet und Display sind nie der Zugang des Personals', () => {
  assert.equal(istKundengeraet('KIOSK'), true)
  assert.equal(istKundengeraet('ANZEIGE'), true)
  assert.equal(istKundengeraet('MITARBEITER'), false)
  assert.equal(istKundengeraet(undefined), false)
  const liste = [
    { token: 'k', rolle: 'KIOSK' },
    { token: 'a', rolle: 'ANZEIGE' },
    { token: 'm', rolle: 'AUSHILFE' },
  ]
  assert.equal(personalZugang(liste).token, 'm')
  assert.equal(personalZugang(liste.slice(0, 2)), null)
  assert.equal(personalZugang([{ token: 'alt' }]).token, 'alt')
  assert.equal(personalZugang(null), null)
  assert.equal(personalZugang([]), null)
})

test('Kartenwahl', () => {
  const k = [{ id: 'A', name: 'Kaffee' }, { id: 'B', name: 'Kuchen' }]
  assert.equal(karteWaehlen(k, 'B'), 'B')
  assert.equal(karteWaehlen(k, 'weg'), null)
  assert.equal(karteWaehlen(k, null), null)
  assert.equal(karteWaehlen([k[0]], 'weg'), 'A')
  assert.equal(karteWaehlen([], 'A'), null)
  assert.equal(karteWaehlen('fehler', 'A'), null)
  const s = speicher()
  merkeKarte('B', s)
  assert.equal(gemerkteKarte(s), 'B')
  merkeKarte('B', zu)
  assert.equal(gemerkteKarte(zu), null)
})

test('Merker: Display gilt auch als Tablet, beides faellt mit dem Inhaber-Login weg', () => {
  const s = speicher({ staffToken: 'T1' })
  assert.equal(warAnzeige(s), false)
  merkeAnzeige(s)
  assert.equal(warAnzeige(s), true)
  assert.equal(warKiosk(s), true)
  s.setItem('token', 'inhaber')
  assert.equal(warAnzeige(s), false)
  s.removeItem('token')
  // Beenden loescht den Tablet-Merker: dann gilt auch der des Displays nicht mehr.
  vergissKiosk(s)
  assert.equal(warAnzeige(s), false)
  merkeAnzeige(s)
  vergissAnzeige(s)
  assert.equal(warAnzeige(s), false)
  assert.equal(warKiosk(s), true)
  merkeAnzeige(zu)
  vergissAnzeige(zu)
  assert.equal(warAnzeige(zu), false)
})

test('Countdown und Ablauf-Balken aus restSekunden', () => {
  const code = merkeCode({ url: 'https://k/s/a', restSekunden: 42 }, 1000)
  assert.deepEqual(restZeit(code, 1000), { sekunden: 42, anteil: 42_000 / FENSTER_MS })
  assert.equal(restZeit(code, 1000 + 41_500).sekunden, 1)
  // In der Gnadenzeit: 0:00 und leerer Balken, nie negativ.
  assert.deepEqual(restZeit(code, 1000 + 50_000), { sekunden: 0, anteil: 0 })
  assert.deepEqual(restZeit(null, 1000), { sekunden: 0, anteil: 0 })
  // Voller Balken hoechstens 1, auch wenn der Server mehr meldet.
  assert.equal(restZeit({ neuAb: 1000 + 90_000 }, 1000).anteil, 1)
  assert.equal(zeitText(42), '0:42')
  assert.equal(zeitText(5), '0:05')
  assert.equal(zeitText(75), '1:15')
  assert.equal(zeitText(-3), '0:00')
  assert.equal(zeitText(undefined), '0:00')
})

test('Design: Kartenfarbe, lesbare Schrift, Logo, Stempel', () => {
  const d = anzeigeDesign({
    id: 'C', name: 'Kaffee', farbe: '#5B3A29', textFarbe: '#FFFFFF', logoUrl: 'https://b.test/l.png',
    kuerzel: 'SC', ladenName: 'StampIT coffee', stempel: 10, praemie: ' 1 Kaffee gratis ',
  }, 'Laden')
  assert.equal(d.hintergrund, '#5B3A29')
  assert.equal(d.schrift, '#FFFFFF')
  assert.equal(d.dunkel, false)
  assert.equal(d.logoUrl, 'https://b.test/l.png')
  assert.equal(d.ladenName, 'StampIT coffee')
  assert.equal(d.stempel, 10)
  assert.equal(d.praemie, '1 Kaffee gratis')
})

test('Design: helle Karte mit weisser Schrift wird dunkel lesbar', () => {
  const d = anzeigeDesign({ farbe: '#FFF4D6', textFarbe: '#FFFFFF' })
  assert.equal(d.schrift, '#1C1C1E')
  assert.equal(d.dunkel, true)
  // Gewaehlte dunkle Schrift auf hellem Grund bleibt wie sie ist.
  assert.equal(anzeigeDesign({ farbe: '#FFF4D6', textFarbe: '#3A2A10' }).schrift, '#3A2A10')
})

test('Design: altes Backend (nur id, name) und kaputte Werte', () => {
  const d = anzeigeDesign({ id: 'C', name: 'Kaffee' }, 'Laden A')
  assert.equal(d.hintergrund, '#3C3489')
  assert.equal(d.schrift, '#FFFFFF')
  assert.equal(d.logoUrl, '')
  assert.equal(d.kuerzel, '')
  assert.equal(d.ladenName, 'Laden A')
  assert.equal(d.stempel, 0)
  assert.equal(d.praemie, '')
  const k = anzeigeDesign({ farbe: 'rot', textFarbe: 7, logoUrl: 'javascript:alert(1)', stempel: '10', praemie: null })
  assert.equal(k.hintergrund, '#3C3489')
  assert.equal(k.logoUrl, '')
  assert.equal(k.stempel, 0)
  assert.equal(anzeigeDesign({ logoUrl: 'http://b.test/l.png' }).logoUrl, '')
  // Sehr viele Stempel: keine Kreise, aber die Zahl fuer den Text bleibt.
  const viel = anzeigeDesign({ stempel: 30 })
  assert.equal(viel.stempel, 0)
  assert.equal(viel.anzahl, 30)
  assert.equal(anzeigeDesign(null).hintergrund, '#3C3489')
})

test('Stempelreihe: bis 10 eine Reihe, darueber zwei', () => {
  assert.equal(stempelProReihe(0), 0)
  assert.equal(stempelProReihe(8), 8)
  assert.equal(stempelProReihe(10), 10)
  assert.equal(stempelProReihe(12), 6)
  assert.equal(stempelProReihe(15), 8)
})
