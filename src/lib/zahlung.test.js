import test from 'node:test'
import assert from 'node:assert/strict'
import { appKontoGesperrt, appSperrSchluessel, appSperrText, betrag, datum, preisDerZahlweise, zahlungAnsicht, zahlungSchild, zahlungsHinweis, zahlweisen } from './zahlung.js'

const LISTE = [
  { id: 'MONAT', monate: 1, monatCent: 4900, zeitraumCent: 4900 },
  { id: 'JAHR', monate: 12, monatCent: 4400, zeitraumCent: 52800 },
  { id: 'ZWEI_JAHRE', monate: 24, monatCent: 4200, zeitraumCent: 100800 },
]

test('betrag: Tausenderpunkt und Cent nur wenn noetig', () => {
  assert.equal(betrag(4900), '49 €')
  assert.equal(betrag(100800), '1.008 €')
  assert.equal(betrag(3950), '39,50 €')
})

test('ohne Stand oder ohne Status: nichts zeigen', () => {
  assert.equal(zahlungAnsicht(null).modus, 'AUS')
  assert.equal(zahlungAnsicht({ preisArt: 'NORMAL' }).modus, 'AUS')
})

test('einrichten nur, wenn das Backend es erlaubt und Zahlweisen nennt', () => {
  assert.equal(zahlungAnsicht({ zahlungStatus: 'OHNE', zahlungMoeglich: true, zahlweisen: LISTE }).modus, 'EINRICHTEN')
  assert.equal(zahlungAnsicht({ zahlungStatus: 'OHNE', zahlungMoeglich: false, zahlweisen: LISTE }).modus, 'AUS')
  assert.equal(zahlungAnsicht({ zahlungStatus: 'OHNE', zahlungMoeglich: true, zahlweisen: [] }).modus, 'AUS')
})

test('beendetes Abo: neu einrichten, mit Hinweis', () => {
  const a = zahlungAnsicht({ zahlungStatus: 'BEENDET', zahlungMoeglich: true, zahlweisen: LISTE })
  assert.equal(a.modus, 'EINRICHTEN')
  assert.equal(a.beendet, true)
})

test('Sperre wegen Zahlung, aber online nicht einrichtbar: Kontakt statt Sackgasse', () => {
  assert.equal(zahlungAnsicht({ zahlungStatus: 'BEENDET', zahlungMoeglich: false, sperrGrund: 'ZAHLUNG' }).modus, 'KONTAKT')
  assert.equal(zahlungAnsicht({ zahlungStatus: 'BEENDET', zahlungMoeglich: true, zahlweisen: [], sperrGrund: 'ZAHLUNG' }).modus, 'KONTAKT')
  assert.equal(zahlungAnsicht({ zahlungStatus: 'BEENDET', zahlungMoeglich: false, sperrGrund: null }).modus, 'AUS')
})

test('eingerichtet: naechste Abbuchung und Kuendigung', () => {
  const a = zahlungAnsicht({ zahlungStatus: 'EINGERICHTET', zahlweise: 'JAHR', naechsteAbbuchung: '2027-01-01T10:00:00Z' })
  assert.deepEqual(a, { modus: 'LAEUFT', zahlweise: 'JAHR', naechste: '2027-01-01T10:00:00Z', gekuendigt: false })
  assert.equal(zahlungAnsicht({ zahlungStatus: 'EINGERICHTET', zahlungGekuendigt: true }).gekuendigt, true)
})

test('eingerichtet geht vor: auch wenn das Backend "nicht moeglich" meldet', () => {
  assert.equal(zahlungAnsicht({ zahlungStatus: 'EINGERICHTET', zahlungMoeglich: false }).modus, 'LAEUFT')
})

test('fehlgeschlagen: Frist und Sperre', () => {
  const a = zahlungAnsicht({ zahlungStatus: 'FEHLGESCHLAGEN', schonfristBis: '2026-12-08T10:00:00Z', testVorbei: false })
  assert.deepEqual(a, { modus: 'FEHLER', gesperrtAb: '2026-12-08T10:00:00Z', gesperrt: false })
})

test('zahlweisen: fertige Betraege', () => {
  assert.deepEqual(zahlweisen({ zahlweisen: LISTE }).map(z => [z.id, z.monat, z.zeitraum]), [
    ['MONAT', '49 €', '49 €'], ['JAHR', '44 €', '528 €'], ['ZWEI_JAHRE', '42 €', '1.008 €'],
  ])
  assert.deepEqual(zahlweisen(null), [])
  assert.deepEqual(zahlweisen({}), [])
})

test('preisDerZahlweise', () => {
  assert.equal(preisDerZahlweise({ zahlweise: 'JAHR', zahlweisen: LISTE }), '44 €')
  assert.equal(preisDerZahlweise({ zahlweise: null, zahlweisen: LISTE }), null)
  assert.equal(preisDerZahlweise(null), null)
})

test('zahlungsHinweis: nur wenn die Sperre von der Zahlung kommt', () => {
  assert.equal(zahlungsHinweis({ sperrGrund: 'TEST', testVorbei: true }), null)
  assert.equal(zahlungsHinweis({ sperrGrund: null }), null)
  assert.deepEqual(
      zahlungsHinweis({ sperrGrund: 'ZAHLUNG', testVorbei: false, zahlungStatus: 'FEHLGESCHLAGEN', schonfristBis: 'x' }),
      { gesperrt: false, beendet: false, bis: 'x' })
  assert.deepEqual(
      zahlungsHinweis({ sperrGrund: 'ZAHLUNG', testVorbei: true, zahlungStatus: 'BEENDET' }),
      { gesperrt: true, beendet: true, bis: null })
})

test('datum: Berliner Tag', () => {
  assert.equal(datum('2026-12-08T10:00:00Z'), '08.12.2026')
  // 23:30 UTC ist in Berlin schon der naechste Tag.
  assert.equal(datum('2026-12-31T23:30:00Z'), '01.01.2027')
  assert.equal(datum(null), '')
  assert.equal(datum('kaputt'), '')
})

test('zahlungSchild im Admin-Panel', () => {
  assert.equal(zahlungSchild({ zahlungStatus: 'OHNE' }), null)
  assert.equal(zahlungSchild({}), null)
  assert.deepEqual(zahlungSchild({ zahlungStatus: 'EINGERICHTET', zahlweise: 'JAHR' }), ['Lastschrift jährlich', 'gruen'])
  assert.deepEqual(zahlungSchild({ zahlungStatus: 'EINGERICHTET', zahlweise: 'MONAT', zahlungGekuendigt: true }),
      ['Lastschrift monatlich, gekündigt', 'orange'])
  assert.deepEqual(zahlungSchild({ zahlungStatus: 'FEHLGESCHLAGEN' }), ['Lastschrift fehlgeschlagen', 'rot'])
  assert.deepEqual(zahlungSchild({ zahlungStatus: 'BEENDET' }), ['Lastschrift beendet', 'rot'])
})

test('Konto wird geloescht: keine Zahlung anbieten', () => {
  assert.equal(zahlungAnsicht({ zahlungStatus: 'FEHLGESCHLAGEN', sperrGrund: 'LOESCHUNG' }).modus, 'AUS')
  assert.equal(zahlungAnsicht({ zahlungStatus: 'OHNE', zahlungMoeglich: true, zahlweisen: LISTE, sperrGrund: 'LOESCHUNG' }).modus, 'AUS')
})

test('App: gesperrt nur nach Test/Zahlung, nicht bei Loeschung', () => {
  assert.equal(appKontoGesperrt({ testVorbei: true, sperrGrund: 'ZAHLUNG' }), true)
  assert.equal(appKontoGesperrt({ testVorbei: true, sperrGrund: 'TEST' }), true)
  assert.equal(appKontoGesperrt({ testVorbei: true, sperrGrund: 'LOESCHUNG' }), false)
  assert.equal(appKontoGesperrt({ testVorbei: false, sperrGrund: 'ZAHLUNG' }), false)
  assert.equal(appKontoGesperrt(null), false)
})

test('App: Sperr-Meldungen des Servers bekommen den neutralen Text', () => {
  assert.equal(appSperrSchluessel({ code: 'TEST_VORBEI', error: 'Die Zahlung für Stampit ist offen…' }), 'app_gesperrt_text')
  assert.equal(appSperrSchluessel({ code: 'TARIF' }), 'app_gesperrt_text')
  assert.equal(appSperrSchluessel({ code: 'MAILS_AUS' }), null)
  assert.equal(appSperrSchluessel({ error: 'x' }), null)
  assert.equal(appSperrSchluessel(undefined), null)
})

test('App: Sperr-Text nur in der App und nur fuer Sperr-Codes', () => {
  const t = k => `T:${k}`
  assert.equal(appSperrText({ code: 'TEST_VORBEI' }, t, true), 'T:app_gesperrt_text')
  assert.equal(appSperrText({ code: 'TARIF' }, t, true), 'T:app_gesperrt_text')
  assert.equal(appSperrText({ code: 'TEST_VORBEI' }, t, false), null)
  assert.equal(appSperrText({ code: 'MAILS_AUS' }, t, true), null)
  assert.equal(appSperrText(undefined, t, true), null)
  // Ohne drittes Argument fragt die Funktion istApp(): in node keine App.
  assert.equal(appSperrText({ code: 'TARIF' }, t), null)
})
