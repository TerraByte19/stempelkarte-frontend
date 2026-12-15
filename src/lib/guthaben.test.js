import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  artenZurWahl, codeAbgelaufen, darfStornieren, gemerkterGutschein, guthabenSichtbar, kartenFuerAutomation,
  listenSeite, merkeGutschein, naechsteSeite, neuAusstellbar, nochmalLadbar, nochOffen, stornoMoeglich, vergissGutschein,
} from './guthaben.js'

test('Storno und Kartenlink nicht fuer Aushilfe und Tablet', () => {
  assert.equal(darfStornieren('MITARBEITER'), true)
  assert.equal(darfStornieren('AUSHILFE'), false)
  assert.equal(darfStornieren('KIOSK'), false)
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
  for (const s of ['VERSCHENKT', 'EINGELOEST', 'GESPERRT']) assert.equal(nochOffen(s), false)
  for (const s of ['OFFEN', 'VERSCHENKT', 'GESPERRT']) assert.equal(neuAusstellbar(s), true)
  assert.equal(neuAusstellbar('EINGELOEST'), false)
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
