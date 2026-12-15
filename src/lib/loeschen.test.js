import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { PASSWORT_FELD, SATZ, SATZ_FELD, loeschenBereit, loeschenBody, loeschFehlerSchluessel, loeschOffen, loeschTermin, loeschText, OFFEN_UNBEKANNT, offenesGuthaben, satzFuer, satzRichtig } from './loeschen.js'

test('der Satz der gewaehlten Sprache schaltet frei', () => {
  for (const lang of ['de', 'en', 'ar', 'tr']) assert.equal(satzRichtig(SATZ[lang], lang), true, lang)
})

test('Gross/klein und Leerzeichen zaehlen nicht', () => {
  assert.equal(satzRichtig('  ja,  ICH will löschen ', 'de'), true)
})

test('Deutsch geht immer, auch bei anderer Sprache', () => {
  assert.equal(satzRichtig('Ja, ich will löschen', 'tr'), true)
})

test('arabisches Komma oder normales Komma', () => {
  assert.equal(satzRichtig(SATZ.ar.replace('،', ','), 'ar'), true)
})

test('falscher oder leerer Satz: Knopf bleibt grau', () => {
  assert.equal(satzRichtig('', 'de'), false)
  assert.equal(satzRichtig('ja', 'de'), false)
  assert.equal(satzRichtig('Ja, ich will', 'de'), false)
})

test('unbekannte Sprache: deutscher Satz', () => {
  assert.equal(satzFuer('fr'), SATZ.de)
})

test('Knopf erst mit Satz und Passwort', () => {
  assert.equal(loeschenBereit(SATZ.de, 'geheim', 'de'), true)
  assert.equal(loeschenBereit(SATZ.de, '', 'de'), false)
  assert.equal(loeschenBereit(SATZ.de, undefined, 'de'), false)
  assert.equal(loeschenBereit('falsch', 'geheim', 'de'), false)
})

test('Body mit Bestaetigung und Passwort', () => {
  assert.deepEqual(loeschenBody('pw 1'), { bestaetigung: 'LOESCHEN', passwort: 'pw 1' })
})

test('offenes Guthaben: Betrag nur aus der passenden 409, im Body nur bestaetigt', () => {
  const data = { error: 'x', code: 'GUTHABEN_OFFEN', offenCents: 120000 }
  assert.equal(offenesGuthaben(409, data), 120000)
  assert.equal(offenesGuthaben(400, data), null)
  assert.equal(offenesGuthaben(409, { ...data, code: 'ANDERS' }), null)
  for (const c of [0, -1, 1.5, '120000', undefined]) assert.equal(offenesGuthaben(409, { ...data, offenCents: c }), null)
  assert.equal(offenesGuthaben(409, undefined), null)
  assert.deepEqual(loeschenBody('pw', 120000), { bestaetigung: 'LOESCHEN', passwort: 'pw', guthabenCents: 120000 })
  assert.equal('guthabenCents' in loeschenBody('pw', null), false)
})

test('offen: Betrag aus der Uebersicht, bei Ausfall entscheidet die Guthabenkarte', () => {
  const balance = [{ type: 'STAMP' }, { type: 'BALANCE' }]
  assert.equal(loeschOffen(undefined, balance), undefined)
  assert.equal(loeschOffen({ offenCents: 120000 }), 120000)
  // Gelesen und nichts offen: auch mit Guthabenkarte die alten Texte.
  assert.equal(loeschOffen({ offenCents: 0 }, balance), 0)
  assert.equal(loeschOffen(null, undefined), undefined)
  assert.equal(loeschOffen(null, balance), OFFEN_UNBEKANNT)
  assert.equal(loeschOffen({}, balance), OFFEN_UNBEKANNT)
  assert.equal(loeschOffen(null, [{ type: 'STAMP' }]), 0)
  assert.equal(loeschOffen(null, []), 0)
})

test('Texte: ohne Guthaben die bisherigen, mit Guthaben ohne festes Datum', () => {
  for (const art of ['text', 'ok', 'beantragt']) {
    for (const offen of [0, null, undefined]) assert.equal(loeschText(art, offen), 'konto_loeschen_' + art)
    for (const offen of [1, OFFEN_UNBEKANNT]) assert.equal(loeschText(art, offen), 'guth_konto_' + art)
  }
})

test('Admin: festes Datum nur ohne offenes Guthaben', () => {
  for (const c of [undefined, null, 0]) assert.equal(loeschTermin('14.01.2027', c), 'am 14.01.2027')
  assert.equal(loeschTermin('14.01.2027', 1), 'frühestens am 14.01.2027, erst wenn kein Guthaben mehr offen ist')
})

test('Ablehnung: 400 Passwort falsch, 429 zu viele, sonst null', () => {
  assert.equal(loeschFehlerSchluessel(400), 'konto_loeschen_passwort_falsch')
  assert.equal(loeschFehlerSchluessel(429), 'konto_loeschen_zu_viele')
  assert.equal(loeschFehlerSchluessel(500), null)
  assert.equal(loeschFehlerSchluessel(undefined), null)
})

test('geschuetzter Laden (Demo, Intern, Liste): eigener Text statt "Passwort falsch"', () => {
  assert.equal(loeschFehlerSchluessel(400, 'KONTO_GESCHUETZT'), 'konto_loeschen_geschuetzt')
  assert.equal(loeschFehlerSchluessel(400, 'ANDERS'), 'konto_loeschen_passwort_falsch')
})

// Browser und Passwort-Manager fuellten E-Mail und Passwort von selbst ein:
// dann fehlte zum Loeschen des ganzen Ladens nur noch der Satz.
test('Felder: kein Ausfuellen durch Browser oder Passwort-Manager', () => {
  assert.equal(SATZ_FELD.autoComplete, 'off')
  // Kein new-password: das loeste "Starkes Passwort vorschlagen" aus.
  assert.equal(PASSWORT_FELD.autoComplete, 'one-time-code')
  assert.equal(PASSWORT_FELD.type, 'password')
  for (const feld of [SATZ_FELD, PASSWORT_FELD]) {
    assert.doesNotMatch(feld.name, /mail|user|login|pass/i, feld.name)
    assert.equal(feld['data-lpignore'], 'true')
    assert.equal(feld['data-1p-ignore'], 'true')
    assert.equal(feld['data-bwignore'], 'true')
  }
  assert.notEqual(SATZ_FELD.name, PASSWORT_FELD.name)
})

test('KontoLoeschenSection nutzt die Feld-Attribute und kein current-password', () => {
  const quelle = readFileSync(new URL('../components/KontoLoeschenSection.jsx', import.meta.url), 'utf8')
  assert.match(quelle, /\{\.\.\.SATZ_FELD\}/)
  assert.match(quelle, /\{\.\.\.PASSWORT_FELD\}/)
  assert.doesNotMatch(quelle, /current-password|autoComplete="(email|username)"/)
})
