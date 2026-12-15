import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  artenZurWahl, artText, buchungsModus, codeAbgelaufen, darfMehrAlsAbbuchen, gemerkterGutschein, gutscheinEnde, guthabenkarteGemerkt, guthabenSichtbar,
  hatGuthabenkarte, istZahlcode, kartenFuerAutomation, listenSeite, merkeGuthabenkarte, merkeGutschein, naechsteSeite, neuAusstellbar, nochmalLadbar, nochOffen,
  scanStateAus, statusText, stornoAusgang, stornoMoeglich, vergissGutschein,
} from './guthaben.js'
import { guthaben } from '../i18n.guthaben.js'

test('spaete Antwort: ein Aufladebetrag wird nie zur Abbuchung', () => {
  assert.equal(buchungsModus('abbuchen', 0, 100), 'abbuchen')
  assert.equal(buchungsModus('abbuchen', 5000, 100), 'abbuchen')
  assert.equal(buchungsModus('aufladen', 5000, 100), 'aufladen')
  assert.equal(buchungsModus('aufladen', 100, 100), 'aufladen')
  // Waehrend des Tippens kommt: Aufladen aus, oder kaum noch Platz auf der Karte.
  for (const platz of [0, 99, undefined, null, NaN]) assert.equal(buchungsModus('aufladen', platz, 100), null, String(platz))
})

test('Zahlcode erkennen, und er steht nicht im Zustand der Maske', () => {
  assert.equal(istZahlcode('SG:abc'), true)
  for (const x of ['SK:CC-1', 'sg:abc', ' SG:abc', 'https://x/SG:abc', '', null, undefined]) assert.equal(istZahlcode(x), false, String(x))
  assert.deepEqual(scanStateAus({ customerCardId: 'CC-1', customerName: 'Mia', standCents: 2500, zahlcode: 'SG:geheim' }),
    { type: 'BALANCE', customerCardId: 'CC-1', customerName: 'Mia', standCents: 2500 })
})

test('Aufladen, Verkauf, Storno und Kartenlink nicht fuer Aushilfe und Tablet', () => {
  assert.equal(darfMehrAlsAbbuchen('MITARBEITER'), true)
  assert.equal(darfMehrAlsAbbuchen('AUSHILFE'), false)
  assert.equal(darfMehrAlsAbbuchen('KIOSK'), false)
  const letzte = { id: 'B1', stornierbar: true }
  assert.equal(stornoMoeglich(letzte, 'MITARBEITER'), true)
  assert.equal(stornoMoeglich(letzte, 'AUSHILFE'), false)
  assert.equal(stornoMoeglich({ ...letzte, stornierbar: false }, 'MITARBEITER'), false)
  assert.equal(stornoMoeglich(null, 'MITARBEITER'), false)
})

test('Uebersicht: aus und leer unsichtbar, Geld der Kunden bleibt sichtbar', () => {
  for (const u of [null, undefined, '', 'x', {}, { aktiv: false, offenCents: 0, karten: 0, gutscheineOffen: 0 }]) {
    assert.equal(guthabenSichtbar(u), false)
  }
  assert.equal(guthabenSichtbar({ aktiv: true }), true)
  assert.equal(guthabenSichtbar({ aktiv: false, offenCents: 100 }), true)
  assert.equal(guthabenSichtbar({ aktiv: false, gutscheineOffen: 1 }), true)
})

test('Gutschein: QR nur solange OFFEN, neu ausstellen bis er abgeholt ist', () => {
  assert.equal(nochOffen('OFFEN'), true)
  for (const s of ['VERSCHENKT', 'EINGELOEST', 'GESPERRT', 'STORNIERT', 'NEU', undefined]) assert.equal(nochOffen(s), false)
  for (const s of ['OFFEN', 'VERSCHENKT', 'GESPERRT']) assert.equal(neuAusstellbar(s), true)
  for (const s of ['EINGELOEST', 'STORNIERT', 'NEU', undefined]) assert.equal(neuAusstellbar(s), false)
})

test('Status und Art: jeder Wert hat einen Text, auch unbekannte', () => {
  for (const s of ['OFFEN', 'VERSCHENKT', 'EINGELOEST', 'GESPERRT', 'STORNIERT', 'NEU', 'constructor', null, undefined]) {
    assert.ok(guthaben.de[statusText(s)], String(s))
    assert.ok(guthaben.de[`guth_gs_${gutscheinEnde(s)}`] && guthaben.de[`guth_gs_${gutscheinEnde(s)}_text`], String(s))
  }
  for (const a of ['AUFLADUNG', 'ABBUCHUNG', 'STORNO', 'GUTSCHEIN', 'NEU', undefined]) assert.ok(guthaben.de[artText(a)], String(a))
  assert.equal(statusText('NEU'), 'guth_gs_status_unbekannt')
  // Nur wer das Geld wirklich hat, gilt als abgeholt.
  assert.equal(gutscheinEnde('EINGELOEST'), 'abgeholt')
  assert.equal(gutscheinEnde('STORNIERT'), 'storniert')
  for (const s of ['NEU', 'constructor', undefined]) assert.equal(gutscheinEnde(s), 'unbekannt')
})

test('Gutschein-Storno: was die Antwort heisst', () => {
  assert.equal(stornoAusgang({ status: 200, data: { id: 'G1', status: 'STORNIERT', betragCents: 2000 } }), 'storniert')
  for (const code of ['VERSCHENKT', 'GESPERRT', 'EINGELOEST', 'NEU']) assert.equal(stornoAusgang({ status: 409, data: { code } }), 'vergeben')
  for (const status of [0, 408, 500, 502]) assert.equal(stornoAusgang({ status, data: null }), 'unklar')
  // 200 ohne lesbares STORNIERT beweist nichts.
  assert.equal(stornoAusgang({ status: 200, data: null }), 'unklar')
  // 404 = aelteres Backend, 400 = aelter als 24 Stunden, 403 = Rolle oder Ort, -1 = nicht gesendet.
  for (const status of [-1, 400, 403, 404, 409]) assert.equal(stornoAusgang({ status, data: {} }), 'abgelehnt')
})

test('Kassen-Code abgelaufen', () => {
  const jetzt = Date.parse('2026-12-15T12:00:00Z')
  assert.equal(codeAbgelaufen('2026-12-15T11:59:59Z', jetzt), true)
  assert.equal(codeAbgelaufen('2026-12-16T11:00:00Z', jetzt), false)
  assert.equal(codeAbgelaufen(null, jetzt), false)
  assert.equal(codeAbgelaufen('quatsch', jetzt), false)
})

test('gemerkter Gutschein: ohne Link, nur fuer dieselbe Karte', () => {
  const m = new Map()
  const sp = { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, v), removeItem: k => m.delete(k) }
  merkeGutschein({ id: 'G1', betragCents: 2000, url: 'https://geheim' }, 'CARD-1', sp)
  assert.doesNotMatch([...m.values()].join(), /geheim/)
  assert.equal(gemerkterGutschein('CARD-1', sp).id, 'G1')
  assert.equal(gemerkterGutschein('CARD-2', sp), null)
  vergissGutschein(sp)
  assert.equal(gemerkterGutschein('CARD-1', sp), null)
})

test('Liste ohne Felder ergibt eine leere Seite', () => {
  assert.deepEqual(listenSeite(undefined), { items: [], page: 0, totalPages: 1 })
  assert.deepEqual(listenSeite({ items: [1], page: 2, totalPages: 5 }), { items: [1], page: 2, totalPages: 5 })
})

test('Gutschein suchen: weiter nach hinten, nach der letzten Seite von vorn', () => {
  assert.equal(naechsteSeite(0, 3), 1)
  assert.equal(naechsteSeite(2, 3), 0)
  assert.equal(naechsteSeite(0, 1), 0)
  assert.equal(naechsteSeite(4, 0), 0)
})

test('Automation: Guthabenkarte nur, wenn sie schon gespeichert ist', () => {
  const karten = [{ id: 'S', type: 'STAMP' }, { id: 'B', type: 'BALANCE' }, { id: 'ALT' }]
  const ids = gespeichert => kartenFuerAutomation(karten, gespeichert).map(k => k.id)
  assert.deepEqual(ids(undefined), ['S', 'ALT'])
  assert.deepEqual(ids(''), ['S', 'ALT'])
  assert.deepEqual(ids('S'), ['S', 'ALT'])
  assert.deepEqual(ids('B'), ['S', 'B', 'ALT'])
  assert.deepEqual(kartenFuerAutomation(null, 'B'), [])
})

test('Karte nochmal laden nur bei Netz- und Serverfehler', () => {
  for (const s of [0, 500, 502, 503]) assert.equal(nochmalLadbar(s), true)
  for (const s of [200, 400, 401, 403, 404]) assert.equal(nochmalLadbar(s), false)
})

test('Guthabenkarte nur freigeschaltet und nur einmal waehlbar', () => {
  assert.deepEqual(artenZurWahl(['STAMP'], {}, []), ['STAMP'])
  assert.deepEqual(artenZurWahl(['STAMP'], null, []), ['STAMP'])
  assert.deepEqual(artenZurWahl(['STAMP'], { guthabenAktiv: true }, [{ type: 'STAMP' }]), ['STAMP', 'BALANCE'])
  assert.deepEqual(artenZurWahl(['STAMP'], { guthabenAktiv: true }, [{ type: 'BALANCE' }]), ['STAMP'])
})

test('Hinweis auf Guthabenkarte: cardId zaehlt, nicht der Schalter', () => {
  assert.equal(hatGuthabenkarte({ status: 200, data: { aktiv: true, cardId: 'C1' } }), true)
  assert.equal(hatGuthabenkarte({ status: 200, data: { aktiv: false, cardId: 'C1' } }), true)
  assert.equal(hatGuthabenkarte({ status: 200, data: { aktiv: false, cardId: null } }), false)
  // Keine klare Antwort: das Gemerkte bleibt stehen.
  for (const status of [0, 403, 404, 500, 503]) assert.equal(hatGuthabenkarte({ status, data: null }), null)
  assert.equal(hatGuthabenkarte(undefined), null)
})

test('Guthabenkarte merken: nur fuer denselben Geraete-Zugang', () => {
  const m = new Map()
  const speicher = { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, v), removeItem: k => m.delete(k) }
  assert.equal(guthabenkarteGemerkt(speicher, 'zugang-laden-a-11111111'), false)
  merkeGuthabenkarte(speicher, 'zugang-laden-a-11111111', true)
  assert.equal(guthabenkarteGemerkt(speicher, 'zugang-laden-a-11111111'), true)
  assert.equal(guthabenkarteGemerkt(speicher, 'zugang-laden-b-22222222'), false)
  assert.equal(guthabenkarteGemerkt(speicher, null), false)
  assert.ok(![...m.values()].some(v => v.includes('zugang')))
  merkeGuthabenkarte(speicher, 'zugang-laden-a-11111111', false)
  assert.equal(guthabenkarteGemerkt(speicher, 'zugang-laden-a-11111111'), false)
  merkeGuthabenkarte(speicher, null, true)
  assert.equal(guthabenkarteGemerkt(speicher, null), false)
  const kaputt = { getItem() { throw new Error('x') }, setItem() { throw new Error('x') }, removeItem() { throw new Error('x') } }
  merkeGuthabenkarte(kaputt, 'z', true)
  assert.equal(guthabenkarteGemerkt(kaputt, 'z'), false)
})
