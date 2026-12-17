import { test } from 'node:test'
import assert from 'node:assert/strict'
import { antwortArt, buchungsAnfrage, geraetKennung, istAlt, merkeVorgang, neuerKey, offenerVorgang, vergissVorgang, vorgangFuer, vorgangStand } from './guthabenVorgang.js'

function speicher(start = {}) {
  const m = new Map(Object.entries(start))
  return { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, v), removeItem: k => m.delete(k), m }
}
let n = 0
const key = () => `key-${++n}`
const wunsch = { aktion: 'abbuchen', ziel: 'CC-1', betragCents: 1350 }

test('gleicher Wunsch behaelt den Key, jede Aenderung bekommt einen neuen', () => {
  const v = vorgangFuer(null, wunsch, key, 1)
  assert.equal(vorgangFuer(v, { ...wunsch }, key), v)
  for (const anders of [{ betragCents: 1351 }, { ziel: 'CC-2' }, { aktion: 'aufladen' }, { bookingId: 'B1' }]) {
    assert.notEqual(vorgangFuer(v, { ...wunsch, ...anders }, key).key, v.key, JSON.stringify(anders))
  }
})

test('neuerKey liefert UUIDs, auch ohne randomUUID', () => {
  const muster = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/
  assert.match(neuerKey(), muster)
  assert.match(neuerKey({ getRandomValues: a => globalThis.crypto.getRandomValues(a) }), muster)
  assert.notEqual(neuerKey(), neuerKey())
})

test('erster Versuch: 2xx Erfolg, 4xx Ablehnung, alles andere unklar', () => {
  const v = { unklar: false }
  assert.equal(antwortArt({ status: 200, data: {} }, v), 'erfolg')
  for (const s of [400, 401, 402, 403, 404, 409, 422, 429]) assert.equal(antwortArt({ status: s, data: {} }, v), 'abgelehnt', s)
  for (const s of [0, 302, 408, 500, 502, 503, 504]) assert.equal(antwortArt({ status: s, data: null }, v), 'unklar', s)
  assert.equal(antwortArt(undefined, v), 'unklar')
})

test('200 ohne lesbare Antwort ist unklar, nicht fehlgeschlagen', () => {
  assert.equal(antwortArt({ status: 200, data: null }, { unklar: false }), 'unklar')
})

test('Wiederholung: eine Absage vor der Key-Pruefung klaert den ersten Versuch nicht', () => {
  const v = { unklar: true }
  for (const s of [401, 402, 403, 404, 429]) assert.equal(antwortArt({ status: s, data: {} }, v), 'unklar', s)
  for (const s of [400, 409, 422]) assert.equal(antwortArt({ status: s, data: {} }, v), 'abgelehnt', s)
  assert.equal(antwortArt({ status: 200, data: {} }, v), 'erfolg')
})

test('offener Vorgang uebersteht das Neuladen, mit demselben Key und als unklar', () => {
  const sp = speicher()
  const v = vorgangFuer(null, wunsch, key, 42)
  merkeVorgang(v, sp)
  assert.deepEqual(offenerVorgang('CC-1', sp), { ...v, unklar: true })
  assert.equal(offenerVorgang('CC-2', sp), null)
  assert.equal(offenerVorgang(undefined, sp), null)
  // Der geladene Vorgang gilt fuer denselben Wunsch weiter.
  assert.equal(vorgangFuer(offenerVorgang('CC-1', sp), wunsch, key).key, v.key)
  merkeVorgang(v, sp)
  assert.equal(JSON.parse(sp.m.get('guthabenOffen')).length, 1)
  vergissVorgang(v.key, sp)
  assert.equal(offenerVorgang('CC-1', sp), null)
  assert.equal(sp.m.has('guthabenOffen'), false)
})

test('nach 24 Stunden gilt ein offener Vorgang als alt, sein Key bleibt', () => {
  const h = 3_600_000, sp = speicher()
  const v = vorgangFuer(null, wunsch, key, 100 * h)
  merkeVorgang(v, sp)
  const offen = offenerVorgang('CC-1', sp)
  assert.equal(istAlt(offen, 100 * h), false)
  assert.equal(istAlt(offen, 124 * h - 1), false)
  assert.equal(istAlt(offen, 124 * h), true)
  assert.equal(offen.key, v.key)
  // Uhr verstellt oder Zeit fehlt: lieber fragen.
  assert.equal(istAlt(offen, 99 * h), true)
  for (const seit of [undefined, null, NaN, 'x']) assert.equal(istAlt({ ...offen, seit }, 100 * h), true, String(seit))
})

test('kaputter oder gesperrter Speicher wirft nicht', () => {
  assert.equal(offenerVorgang('CC-1', speicher({ guthabenOffen: '{kaputt' })), null)
  assert.equal(offenerVorgang('CC-1', speicher({ guthabenOffen: '[null,{"ziel":"CC-1"}]' })), null)
  const zu = { getItem() { throw new Error() }, setItem() { throw new Error() }, removeItem() { throw new Error() } }
  merkeVorgang(vorgangFuer(null, wunsch, key), zu)
  assert.equal(offenerVorgang('CC-1', zu), null)
})

test('gespeichert wird nichts ueber den Kunden', () => {
  const sp = speicher()
  merkeVorgang({ ...vorgangFuer(null, wunsch, key), qrPayload: 'geheim', customerName: 'Mia' }, sp)
  assert.doesNotMatch(sp.m.get('guthabenOffen'), /geheim|Mia/)
})

test('Anfragen genau wie im Design', () => {
  const v = { key: 'K', betragCents: 1350, bookingId: 'B1' }
  assert.deepEqual(buchungsAnfrage({ ...v, aktion: 'abbuchen' }, 'QR'),
    { pfad: '/api/guthaben/abbuchen', rumpf: { qrPayload: 'QR', amountCents: 1350, idempotencyKey: 'K' } })
  assert.deepEqual(buchungsAnfrage({ ...v, aktion: 'aufladen' }, 'QR'),
    { pfad: '/api/guthaben/aufladen', rumpf: { qrPayload: 'QR', amountCents: 1350, idempotencyKey: 'K' } })
  assert.deepEqual(buchungsAnfrage({ ...v, aktion: 'storno' }, 'QR'),
    { pfad: '/api/guthaben/storno', rumpf: { qrPayload: 'QR', bookingId: 'B1', idempotencyKey: 'K' } })
  assert.deepEqual(buchungsAnfrage({ ...v, aktion: 'gutschein', name: 'Anna' }),
    { pfad: '/api/guthaben/gutscheine', rumpf: { amountCents: 1350, name: 'Anna', idempotencyKey: 'K' } })
})

test('alter Vorgang: "nicht gebucht" nur, wenn der Server das sagt', () => {
  const leer = { gebucht: false, art: null, id: null, amountCents: null, createdAt: null, storniert: false }
  assert.equal(vorgangStand({ status: 200, data: leer }), 'offen')
  assert.equal(vorgangStand({ status: 200, data: { ...leer, gebucht: true, art: 'ABBUCHUNG', amountCents: -500 } }), 'gebucht')
  assert.equal(vorgangStand({ status: 200, data: { ...leer, gebucht: true, storniert: true } }), 'zurueckgenommen')
  for (const a of [undefined, { status: 0, data: null }, { status: 200, data: null }, { status: 200, data: {} }, { status: 404, data: leer }, { status: 502, data: null }]) {
    assert.equal(vorgangStand(a), null)
  }
})

test('Geraet-Kennung: Server-Kennung vor Zugang, Rolle zaehlt mit, Token steht nicht drin', () => {
  assert.equal(geraetKennung({ geraet: 'Z1', rolle: 'MITARBEITER' }, 'TOKEN-A'), 'g:Z1|MITARBEITER')
  // "Alle Geraete abmelden": neuer Token, dieselbe Server-Kennung.
  assert.equal(geraetKennung({ geraet: 'Z1', rolle: 'MITARBEITER' }, 'TOKEN-B'), geraetKennung({ geraet: 'Z1', rolle: 'MITARBEITER' }, 'TOKEN-A'))
  assert.notEqual(geraetKennung({ geraet: 'Z1', rolle: 'AUSHILFE' }, 'T'), geraetKennung({ geraet: 'Z1', rolle: 'MITARBEITER' }, 'T'))
  // Aelteres Backend ohne Kennung: der Zugang selbst, nur gekuerzt.
  const ohne = geraetKennung({ rolle: 'MITARBEITER' }, 'geheimer-token-123')
  assert.match(ohne, /^t:[0-9a-f]{8}\|MITARBEITER$/)
  assert.ok(!ohne.includes('geheimer'))
  assert.notEqual(ohne, geraetKennung({ rolle: 'MITARBEITER' }, 'anderer-token-456'))
  assert.equal(geraetKennung({ rolle: 'MITARBEITER' }, null), null)
  assert.equal(geraetKennung(undefined, undefined), null)
})

test('offener Vorgang eines anderen Geraets oder einer anderen Rolle ist fremd', () => {
  const sp = speicher()
  const v = vorgangFuer(null, wunsch, key, 42)
  merkeVorgang(v, sp, 'g:Z1|MITARBEITER')
  assert.equal(JSON.parse(sp.m.get('guthabenOffen'))[0].von, 'g:Z1|MITARBEITER')
  assert.equal(offenerVorgang('CC-1', sp, 'g:Z1|MITARBEITER').fremd, undefined)
  assert.equal(offenerVorgang('CC-1', sp, 'g:Z1|AUSHILFE').fremd, true)
  assert.equal(offenerVorgang('CC-1', sp, 'g:Z2|MITARBEITER').fremd, true)
  // Kennung unbekannt: nichts vergleichen, wie bisher.
  assert.equal(offenerVorgang('CC-1', sp, null).fremd, undefined)
  // Eintraege von vor diesem Feld gelten als eigene.
  const alt = speicher()
  merkeVorgang(v, alt)
  assert.equal(JSON.parse(alt.m.get('guthabenOffen'))[0].von, undefined)
  assert.equal(offenerVorgang('CC-1', alt, 'g:Z2|MITARBEITER').fremd, undefined)
})

test('Gutschein: anderer Name bekommt einen neuen Key, der Name ueberlebt das Neuladen', () => {
  const gs = { aktion: 'gutschein', ziel: 'gutschein:K1', betragCents: 2500, name: 'Anna' }
  const v = vorgangFuer(null, gs, key, 1)
  assert.equal(vorgangFuer(v, { ...gs }, key), v)
  assert.notEqual(vorgangFuer(v, { ...gs, name: 'Ali' }, key).key, v.key)
  const sp = speicher()
  merkeVorgang(v, sp)
  const wieder = offenerVorgang('gutschein:K1', sp)
  assert.equal(wieder.name, 'Anna')
  assert.equal(buchungsAnfrage(wieder).rumpf.name, 'Anna')
  vergissVorgang(v.key, sp)
  assert.equal(offenerVorgang('gutschein:K1', sp), null)
  // Buchungen an der Karte tragen keinen Namen.
  merkeVorgang(vorgangFuer(null, wunsch, key, 1), sp)
  assert.equal('name' in offenerVorgang('CC-1', sp), false)
})
