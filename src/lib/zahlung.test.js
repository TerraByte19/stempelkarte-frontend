import test from 'node:test'
import assert from 'node:assert/strict'
import { anlageMeldung, appKontoGesperrt, testHinweis, appSperrSchluessel, appSperrText, betrag, datum, festpreisFrage, festpreisGueltig, gratisMonatLaeuft, preisDerZahlweise, promoText, rechnungsBetrag, rechnungZeilen, rueckkehrErgebnis, tagDatum, zahlungAnsicht, zahlungSchild, zahlungsHinweis, zahlweisen, zeigtRechnungen } from './zahlung.js'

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

test('rueckkehrErgebnis: nur ok, abbruch und portal', () => {
  assert.equal(rueckkehrErgebnis('ok'), 'ok')
  assert.equal(rueckkehrErgebnis('abbruch'), 'abbruch')
  assert.equal(rueckkehrErgebnis('portal'), 'portal')
  assert.equal(rueckkehrErgebnis('OK'), null)
  assert.equal(rueckkehrErgebnis(null), null)
  assert.equal(rueckkehrErgebnis('<script>'), null)
})

test('zeigtRechnungen: nur wenn je eine Lastschrift lief', () => {
  assert.equal(zeigtRechnungen(null), false)
  assert.equal(zeigtRechnungen({ zahlungStatus: 'OHNE' }), false)
  assert.equal(zeigtRechnungen({ zahlungStatus: 'EINGERICHTET' }), true)
  assert.equal(zeigtRechnungen({ zahlungStatus: 'FEHLGESCHLAGEN' }), true)
  assert.equal(zeigtRechnungen({ zahlungStatus: 'BEENDET' }), true)
})

test('rechnungsBetrag und tagDatum', () => {
  assert.equal(rechnungsBetrag(5831, 'eur'), '58,31 €')
  assert.equal(rechnungsBetrag(4900), '49,00 €')
  assert.equal(rechnungsBetrag(119952, 'EUR'), '1.199,52 €')
  assert.equal(rechnungsBetrag(1000, 'usd'), '10,00 USD')
  assert.equal(tagDatum('2026-12-01'), '01.12.2026')
  assert.equal(tagDatum('2026-12-01T10:00:00Z'), '')
  assert.equal(tagDatum(null), '')
})

test('rechnungZeilen: Status als Wort, Entwuerfe weg, nur https-Links', () => {
  const zeilen = rechnungZeilen([
    { nummer: 'A-2', datum: '2027-01-01', betragCent: 5831, waehrung: 'eur', status: 'open',
      pdfUrl: 'https://pay.stripe.com/a2.pdf', ansehenUrl: 'https://invoice.stripe.com/a2' },
    { nummer: null, datum: '2027-01-02', betragCent: 5831, waehrung: 'eur', status: 'draft' },
    { nummer: 'A-1', datum: '2026-12-01', betragCent: 5831, waehrung: 'eur', status: 'paid',
      pdfUrl: null, ansehenUrl: 'https://invoice.stripe.com/a1' },
    { nummer: 'A-0', datum: '2026-11-01', betragCent: 4900, waehrung: 'eur', status: 'uncollectible',
      pdfUrl: 'javascript:alert(1)' },
    { nummer: 'A-x', datum: '2026-10-01', betragCent: 4900, waehrung: 'eur', status: 'void' },
  ])
  assert.deepEqual(zeilen.map(z => z.nummer), ['A-2', 'A-1', 'A-0', 'A-x'])
  assert.deepEqual(zeilen.map(z => z.status), ['OFFEN', 'BEZAHLT', 'FEHLGESCHLAGEN', 'STORNIERT'])
  assert.equal(zeilen[0].datum, '01.01.2027')
  assert.equal(zeilen[0].betrag, '58,31 €')
  assert.equal(zeilen[0].pdf, 'https://pay.stripe.com/a2.pdf')
  assert.equal(zeilen[1].pdf, 'https://invoice.stripe.com/a1')
  assert.equal(zeilen[2].pdf, null)
  assert.deepEqual(rechnungZeilen(null), [])
})

test('fester Preis: einrichtbar wie der Listenpreis, mit den Betraegen des festen Preises', () => {
  const FEST = [
    { id: 'MONAT', monate: 1, monatCent: 3900, zeitraumCent: 3900 },
    { id: 'JAHR', monate: 12, monatCent: 3500, zeitraumCent: 42000 },
    { id: 'ZWEI_JAHRE', monate: 24, monatCent: 3400, zeitraumCent: 81600 },
  ]
  const stand = { preisArt: 'FEST', preisCent: 3900, zahlungStatus: 'OHNE', zahlungMoeglich: true, zahlweisen: FEST }
  assert.equal(zahlungAnsicht(stand).modus, 'EINRICHTEN')
  assert.deepEqual(zahlweisen(stand).map(z => [z.id, z.monat, z.zeitraum]), [
    ['MONAT', '39 €', '39 €'], ['JAHR', '35 €', '420 €'], ['ZWEI_JAHRE', '34 €', '816 €'],
  ])
  assert.equal(preisDerZahlweise({ ...stand, zahlweise: 'JAHR' }), '35 €')
  // Kette / auf Anfrage bleibt ohne Selbstzahlen.
  assert.equal(zahlungAnsicht({ preisArt: 'ANFRAGE', zahlungStatus: 'OHNE', zahlungMoeglich: false, zahlweisen: [] }).modus, 'AUS')
})

test('promoText: Code des Ladens fuers Admin-Panel', () => {
  assert.equal(promoText({ promoCode: 'HERBST20' }), 'Code: HERBST20')
  assert.equal(promoText({ promoCode: '  ' }), null)
  assert.equal(promoText({ promoCode: null }), null)
  assert.equal(promoText({}), null)
  assert.equal(promoText(null), null)
})

test('festpreisFrage: nennt Laden, Dauer und ab wann', () => {
  const f = festpreisFrage('Café Test')
  assert.match(f, /"Café Test"/)
  assert.match(f, /dauerhaft/)
  assert.match(f, /ab der nächsten Abbuchung/)
  assert.match(f, /Leer lassen/)
  // Sonderpreis 0 €: Abo endet mit dem bezahlten Zeitraum, Laden bleibt frei (Backend).
  assert.match(f, /0 € = dauerhaft frei/)
  assert.match(f, /Ende des bezahlten Zeitraums gekündigt/)
})

test('festpreisGueltig: leer, 0 oder ab 1 € bis 1000 €', () => {
  assert.equal(festpreisGueltig(null), true)
  assert.equal(festpreisGueltig(0), true)
  assert.equal(festpreisGueltig(100), true)
  assert.equal(festpreisGueltig(3950), true)
  assert.equal(festpreisGueltig(100000), true)
  assert.equal(festpreisGueltig(50), false)
  assert.equal(festpreisGueltig(99), false)
  assert.equal(festpreisGueltig(-100), false)
  assert.equal(festpreisGueltig(100001), false)
  assert.equal(festpreisGueltig(Number.NaN), false)
})

test('fester Preis mit Cent: Betrag centgenau (39,50 €)', () => {
  const stand = { preisArt: 'FEST', preisCent: 3950, zahlungStatus: 'OHNE', zahlungMoeglich: true,
    zahlweisen: [{ id: 'MONAT', monate: 1, monatCent: 3950, zeitraumCent: 3950 },
      { id: 'JAHR', monate: 12, monatCent: 3600, zeitraumCent: 43200 }] }
  assert.deepEqual(zahlweisen(stand).map(z => [z.monat, z.zeitraum]), [['39,50 €', '39,50 €'], ['36 €', '432 €']])
})

test('anlageMeldung: ohne Gratis-Monat steht der Hinweis des Backends dabei', () => {
  assert.equal(anlageMeldung({ name: 'Café', maxTokens: 3, gratisMonat: true }), 'Laden "Café" erstellt! Max Tokens: 3')
  assert.equal(anlageMeldung({ name: 'Café', maxTokens: 3 }), 'Laden "Café" erstellt! Max Tokens: 3')
  assert.equal(anlageMeldung({ name: 'Café', maxTokens: 3, gratisMonat: false, hinweis: 'Schon gehabt.' }),
    'Laden "Café" erstellt! Max Tokens: 3\n\nSchon gehabt.')
})

// Fehler: "Läuft dein Gratis-Monat noch ..." stand auch bei Laeden, die keinen haben.
test('gratisMonatLaeuft: nur solange die Testphase wirklich laeuft', () => {
  const laeuft = { sperrGrund: 'TEST', inSchonfrist: false, testVorbei: false }
  assert.equal(gratisMonatLaeuft(laeuft), true)
  // Ohne Gratis-Monat angelegt: startet gleich in der Schonfrist. Abgelaufen: ebenso, dann gesperrt.
  assert.equal(gratisMonatLaeuft({ ...laeuft, inSchonfrist: true }), false)
  assert.equal(gratisMonatLaeuft({ ...laeuft, testVorbei: true }), false)
  // Bezahlt, Bestandsladen: keine Frist. Frist wegen der Zahlung: auch kein Gratis-Monat.
  assert.equal(gratisMonatLaeuft({ ...laeuft, sperrGrund: null }), false)
  assert.equal(gratisMonatLaeuft({ ...laeuft, sperrGrund: 'ZAHLUNG', inSchonfrist: true }), false)
  // Nichts geladen oder Felder fehlen: nichts behaupten.
  assert.equal(gratisMonatLaeuft(null), false)
  assert.equal(gratisMonatLaeuft({}), false)
})

// ── Hinweis zur Testphase (Dashboard) ───────────────────────────────

test('testHinweis: mit Gratis-Monat in der Schonfrist "Dein Gratis-Monat ist vorbei"', () => {
  const h = testHinweis({ testTage: 0, testVorbei: false, schonfristTage: 5, gratisMonat: true }, { selbst: true })
  assert.deepEqual(h.titel, ['test_schon_title'])
  assert.deepEqual(h.text, ['test_schon_text_zahlung', { tage: 5 }])
})

test('testHinweis: mit Gratis-Monat gesperrt nennt den Gratis-Monat', () => {
  const h = testHinweis({ testTage: 0, testVorbei: true, gratisMonat: true }, { selbst: true })
  assert.deepEqual(h.titel, ['test_vorbei_title'])
  assert.deepEqual(h.text, ['test_vorbei_text_zahlung'])
  assert.deepEqual(testHinweis({ testTage: 0, testVorbei: true, gratisMonat: true }).text, ['test_vorbei_text'])
})

// Fehler: ein Laden ohne Gratis-Monat (E-Mail hatte schon einen) sah "Dein Gratis-Monat ist vorbei".
test('testHinweis: ohne Gratis-Monat neutral, in der Schonfrist und gesperrt', () => {
  const schon = testHinweis({ testTage: 0, testVorbei: false, schonfristTage: 1, gratisMonat: false }, { selbst: true })
  assert.deepEqual(schon.titel, ['test_ohne_title'])
  assert.deepEqual(schon.text, ['test_schon_text_1_zahlung'])
  const zu = testHinweis({ testTage: 0, testVorbei: true, gratisMonat: false }, { selbst: true })
  assert.deepEqual(zu.titel, ['test_vorbei_title'])
  assert.deepEqual(zu.text, ['test_ohne_vorbei_text_zahlung'])
  assert.deepEqual(testHinweis({ testTage: 0, testVorbei: true, gratisMonat: false }).text, ['test_ohne_vorbei_text'])
})

// Altes Backend kennt das Feld nicht: lieber neutral als falsch.
test('testHinweis: ohne Angabe gratisMonat (altes Backend) neutral', () => {
  assert.deepEqual(testHinweis({ testTage: 0, testVorbei: false, schonfristTage: 3 }).titel, ['test_ohne_title'])
  assert.deepEqual(testHinweis({ testTage: 0, testVorbei: true }, { selbst: true }).text, ['test_ohne_vorbei_text_zahlung'])
})

test('testHinweis: laufende Testphase wie bisher, mit Preis, auf Anfrage, ohne Preis', () => {
  const preis = { art: 'LISTE', betrag: '49 €', weitere: 0 }
  assert.deepEqual(testHinweis({ testTage: 12 }, { selbst: true, preis }),
      { titel: ['test_tage_title', { tage: 12 }], text: ['test_tage_text_zahlung', { preis: '49 €' }] })
  assert.deepEqual(testHinweis({ testTage: 1 }, { preis: { art: 'ANFRAGE', betrag: null } }),
      { titel: ['test_letzter_title'], text: ['test_tage_text_anfrage'] })
  assert.deepEqual(testHinweis({ testTage: 3 }).text, ['test_tage_text_ohne'])
})

test('testHinweis: alle Schluessel gibt es in allen vier Sprachen', async () => {
  const { translations } = await import('../i18n.js')
  for (const k of ['test_ohne_title', 'test_ohne_vorbei_text', 'test_ohne_vorbei_text_zahlung']) {
    for (const lang of ['de', 'en', 'ar', 'tr']) {
      assert.ok(translations[lang][k], `${lang}.${k} fehlt`)
      assert.doesNotMatch(translations[lang][k], /gratis|free|مجاني|ücretsiz/i, `${lang}.${k}`)
    }
  }
})
