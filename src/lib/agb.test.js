import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  agbDialogNoetig, agbNeueFassung, agbInKraft, agbSprachHinweis, agbFehlertext,
  ladeAgbOeffentlich, agbZwischenspeicherLeeren, agbFassungsAnzeige,
} from './agb.js'

test('Fassungs-Zeile: Entwurf ohne Kennung, in Kraft mit Backend-Kennung', () => {
  const ENTWURF = 'Entwurf, Stand Dezember 2026'
  assert.deepEqual(agbFassungsAnzeige(null, null, ENTWURF), { text: ENTWURF, abweichung: false })
  assert.deepEqual(agbFassungsAnzeige({ inKraft: false }, '2027-01', ENTWURF), { text: ENTWURF, abweichung: false })
  // Schalter an: nie "Entwurf", sondern die Kennung, der der Laden zustimmt.
  assert.deepEqual(agbFassungsAnzeige({ inKraft: true, version: '2027-01' }, '2027-01', ENTWURF),
    { text: 'Fassung 2027-01', abweichung: false })
  // Text-Datei und Backend laufen auseinander -> Warnung.
  assert.equal(agbFassungsAnzeige({ inKraft: true, version: '2027-07' }, '2027-01', ENTWURF).abweichung, true)
  // Text noch Entwurf (AGB_FASSUNG null): nie eine Kennung zeigen, auch wenn das Backend eine meldet.
  assert.deepEqual(agbFassungsAnzeige({ inKraft: true, version: '2027-01' }, null, ENTWURF), { text: ENTWURF, abweichung: true })
})

const me = agb => ({ id: 'SHOP-1', agb: agb && { avvVersion: '2027-01-avv', ...agb } })
// Fassungen, deren Text diese Website zeigt (in Wirklichkeit src/legal/fassungen.js).
const F = { fassungen: { agb: '2027-01', avv: '2027-01-avv' } }

test('Dialog nur, wenn das Backend zustimmungNoetig meldet', () => {
  assert.equal(agbDialogNoetig(me({ pflicht: true, version: '2027-01', zustimmungNoetig: true }), F), true)
  assert.equal(agbDialogNoetig(me({ pflicht: true, version: '2027-01', zustimmungNoetig: false }), F), false)
  // Schalter aus (Standard): nie.
  assert.equal(agbDialogNoetig(me({ pflicht: false, version: '', zustimmungNoetig: false })), false)
})

test('Altes Backend ohne "agb" oder keine Antwort: kein Dialog', () => {
  assert.equal(agbDialogNoetig({ id: 'SHOP-1' }), false)
  assert.equal(agbDialogNoetig(null), false)
  assert.equal(agbDialogNoetig(undefined), false)
})

test('Ohne Fassung kein Dialog (es gaebe nichts zuzustimmen)', () => {
  assert.equal(agbDialogNoetig(me({ zustimmungNoetig: true, version: '' })), false)
  assert.equal(agbDialogNoetig(me({ zustimmungNoetig: true })), false)
})

test('Support-Zugang sieht den Dialog nie', () => {
  assert.equal(agbDialogNoetig(me({ pflicht: true, version: '2027-01', zustimmungNoetig: true }),
    { ...F, support: true }), false)
})

test('Neue Fassung erkennt eine alte Zustimmung', () => {
  assert.equal(agbNeueFassung(me({ version: '2027-07', akzeptierteVersion: '2027-01' })), true)
  assert.equal(agbNeueFassung(me({ version: '2027-07', akzeptierteVersion: null })), false)
  assert.equal(agbNeueFassung(me({ version: '2027-07', akzeptierteVersion: '2027-07' })), false)
})

test('In Kraft nur bei ausdruecklichem inKraft=true', () => {
  assert.equal(agbInKraft({ inKraft: true, version: '2027-01' }), true)
  assert.equal(agbInKraft({ inKraft: false }), false)
  assert.equal(agbInKraft(null), false)
  assert.equal(agbInKraft({ inKraft: 'true' }), false)
})

test('Hinweis "gelten in deutscher Fassung" in EN, TR, AR, nicht auf Deutsch', () => {
  assert.equal(agbSprachHinweis('de'), null)
  for (const l of ['en', 'tr', 'ar']) {
    const s = agbSprachHinweis(l)
    assert.ok(typeof s === 'string' && s.length > 10, l)
  }
  assert.match(agbSprachHinweis('en'), /German/)
  assert.match(agbSprachHinweis('tr'), /Almanca/)
  assert.match(agbSprachHinweis('ar'), /الألمانية/)
})

test('Fehlertext: Meldung des Backends, sonst Standard', () => {
  assert.equal(agbFehlertext({ response: { data: { error: 'Geaendert' } } }, 'Std'), 'Geaendert')
  assert.equal(agbFehlertext({ response: { data: {} } }, 'Std'), 'Std')
  assert.equal(agbFehlertext(new Error('x'), 'Std'), 'Std')
})

test('Oeffentlicher Stand: einmal laden, Fehler = null und spaeter neu versuchen', async () => {
  agbZwischenspeicherLeeren()
  let aufrufe = 0
  const holen = async pfad => { aufrufe++; assert.equal(pfad, '/api/public/agb'); return { inKraft: true, version: '2027-01' } }
  const a = await ladeAgbOeffentlich(holen)
  const b = await ladeAgbOeffentlich(holen)
  assert.deepEqual(a, { inKraft: true, version: '2027-01' })
  assert.equal(b, a)
  assert.equal(aufrufe, 1)

  agbZwischenspeicherLeeren()
  assert.equal(await ladeAgbOeffentlich(async () => { throw new Error('offline') }), null)
  assert.equal(await ladeAgbOeffentlich(async () => null), null)   // neuer Versuch nach dem Fehler
  agbZwischenspeicherLeeren()
  assert.equal(await ladeAgbOeffentlich(async () => '<!doctype html>'), null)
  agbZwischenspeicherLeeren()
})
