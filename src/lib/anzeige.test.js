import test from 'node:test'
import assert from 'node:assert/strict'
import {
  GNADE_MS, ablehnungArt, anzeigeStand, gemerkteKarte, istKundengeraet, karteWaehlen,
  merkeAnzeige, merkeCode, merkeKarte, personalZugang, vergissAnzeige, warAnzeige,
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
