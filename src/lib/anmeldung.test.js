import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  passwortFehler, fehlerSchluessel, fehlerWerte, deckelAb, assistentZeigen, linkFuehrtZumLogin, linkToken, anmeldungAktiv,
  startSchritt, vorlageFuer, checkliste, adresseText, adressFehler, adressTeile, linkSprache, originalMitschicken, aushangText, farbeOk, kartenFelder, praemieFehler, SCHRITTE, BRANCHEN,
  ZUSTIMMUNG_LINKS, zustimmungTeile, anmeldenBody, bestaetigenBody, inhaberFehler, hakenText,
} from './anmeldung.js'
import { readFileSync } from 'node:fs'
import { translations } from '../i18n.js'
import { stempelAenderung } from './cardDesign.js'

/**
 * Selbst-Anmeldung: der Knopf auf der Website darf nur erscheinen, wenn das
 * Backend die Anmeldung wirklich kann (Schalter an, Endpunkt da), und die
 * Fehler des Backends muessen als verstaendlicher Text ankommen.
 */

test('Passwort: mindestens 8 Zeichen, hoechstens 72 Bytes', () => {
  assert.equal(passwortFehler('geheim12'), null)
  assert.equal(passwortFehler('kurz'), 'anm_err_pw')
  assert.equal(passwortFehler(undefined), 'anm_err_pw')
  assert.equal(passwortFehler('a'.repeat(72)), null)
  // 37 x "ä" = 74 Bytes: BCrypt wuerde still abschneiden.
  assert.equal(passwortFehler('ä'.repeat(37)), 'anm_err_pw')
})

test('Fehler des Backends werden zu Texten', () => {
  const e = (status, fehler) => ({ response: { status, data: fehler ? { fehler } : {} } })
  assert.equal(fehlerSchluessel(e(400, 'EMAIL')), 'anm_err_email')
  assert.equal(fehlerSchluessel(e(410, 'ABGELAUFEN')), 'anm_link_abgelaufen')
  assert.equal(fehlerSchluessel(e(409, 'SCHON_BESTAETIGT')), 'anm_link_schon')
  // 409 ohne Kennung (oder nur mit Text): auch "schon bestaetigt", mit Login-Knopf.
  assert.equal(fehlerSchluessel(e(409)), 'anm_link_schon')
  assert.equal(linkFuehrtZumLogin(fehlerSchluessel(e(409))), true)
  assert.equal(fehlerSchluessel(e(409, 'KONTO_GIBT_ES')), 'anm_link_konto')
  assert.equal(fehlerSchluessel(e(429)), 'anm_err_oft')
  assert.equal(fehlerSchluessel(e(503)), 'anm_err_mail')
  // Aelteres Backend ohne Endpunkt oder Schalter aus.
  assert.equal(fehlerSchluessel(e(404)), 'anm_err_aus')
  assert.equal(fehlerSchluessel(e(403)), 'anm_err_aus')
  assert.equal(fehlerSchluessel(new Error('Netz')), 'anm_err_allg')
  assert.ok(linkFuehrtZumLogin('anm_link_konto'))
  assert.ok(!linkFuehrtZumLogin('anm_link_abgelaufen'))
})

/**
 * MAIL_DECKEL (5 Links an dieselbe Adresse) kam bisher als "warte ein paar
 * Minuten" an - stimmte nicht, es geht erst wieder, wenn der letzte Link
 * abgelaufen ist. Die Uhrzeit steht nur im Text des Backends. 503 heisst:
 * Tageskontingent der Anmelde-Mails voll.
 */
test('MAIL_DECKEL mit Uhrzeit, 503 als volles Tageskontingent', () => {
  const deckel = (error, extra = {}) => ({
    response: { status: 429, data: { fehler: 'MAIL_DECKEL', error, ...extra } },
  })
  const text = 'Für diese E-Mail haben wir schon 5 Links verschickt. Nimm bitte den Link aus der neuesten Mail. '
    + 'Ab 08.12. um 14:30 Uhr kannst du dich hier neu anmelden. Kommt keine Mail an? Schreib uns an info@stampit-app.de.'
  assert.equal(fehlerSchluessel(deckel(text)), 'anm_err_deckel_ab')
  assert.deepEqual(fehlerWerte(deckel(text)), { ab: '08.12., 14:30' })
  // Eigenes Feld hat Vorrang (falls das Backend es spaeter schickt).
  assert.equal(deckelAb(deckel(text, { ab: '09.12., 08:00' })), '09.12., 08:00')
  // Ohne erkennbare Zeit: Text ohne Uhrzeit, keine Platzhalter.
  assert.equal(fehlerSchluessel(deckel('Zu viele Links.')), 'anm_err_deckel')
  assert.equal(fehlerWerte(deckel('Zu viele Links.')), undefined)
  // Andere Fehler bekommen keine Werte, normales 429 bleibt "zu oft".
  const e = (status, fehler) => ({ response: { status, data: fehler ? { fehler } : {} } })
  assert.equal(fehlerWerte(e(429, 'ZU_OFT')), undefined)
  assert.equal(fehlerSchluessel(e(429, 'ZU_OFT')), 'anm_err_oft')
  assert.equal(fehlerSchluessel(e(503, 'MAIL')), 'anm_err_mail')
  assert.equal(fehlerSchluessel(e(503)), 'anm_err_mail')
})

test('Texte zu MAIL_DECKEL und 503 in allen vier Sprachen, mit Kontaktadresse', async () => {
  const { anmeldung } = await import('../i18n.anmeldung.js')
  for (const sprache of ['de', 'en', 'tr', 'ar']) {
    for (const k of ['anm_err_deckel', 'anm_err_deckel_ab', 'anm_err_mail']) {
      assert.ok(anmeldung[sprache][k]?.includes('info@stampit-app.de'), `${sprache}.${k}`)
    }
    assert.ok(anmeldung[sprache].anm_err_deckel_ab.includes('{ab}'), `${sprache}: {ab} fehlt`)
  }
})

/**
 * Tagesgrenze je IP (Backend: 429 IP_TAG). Lief vorher als ZU_OFT mit
 * "warte ein paar Minuten" - es geht aber erst am naechsten Tag wieder.
 */
test('IP_TAG hat einen eigenen Text in allen vier Sprachen', async () => {
  const e = { response: { status: 429, data: { fehler: 'IP_TAG' } } }
  assert.equal(fehlerSchluessel(e), 'anm_err_ip_tag')
  assert.equal(fehlerWerte(e), undefined)
  const { anmeldung } = await import('../i18n.anmeldung.js')
  for (const sprache of ['de', 'en', 'tr', 'ar']) {
    assert.ok(anmeldung[sprache].anm_err_ip_tag?.includes('info@stampit-app.de'), sprache)
    assert.notEqual(anmeldung[sprache].anm_err_ip_tag, anmeldung[sprache].anm_err_oft, sprache)
  }
})

test('Token aus dem Link lesen', () => {
  assert.equal(linkToken('?token=abc_DEF-123'), 'abc_DEF-123')
  assert.equal(linkToken(''), null)
  assert.equal(linkToken('?x=1'), null)
})

test('Knopf nur bei aktiv=true, jeder Fehler heisst aus', async () => {
  const f = { agb: '2027-01', avv: '2027-01-avv' }
  const an = { aktiv: true, agbVersion: '2027-01', avvVersion: '2027-01-avv' }
  assert.equal(await anmeldungAktiv(async () => an, f), true)
  assert.equal(await anmeldungAktiv(async () => ({ ...an, aktiv: false }), f), false)
  assert.equal(await anmeldungAktiv(async () => ({}), f), false)
  assert.equal(await anmeldungAktiv(async () => { throw new Error('404') }, f), false)
})

/**
 * Rechtspruefung Frage 3 / Punkt 4: ohne geltende Fassung kein Haken. Das
 * Backend erlaubt die Anmeldung, aber der Text hier ist ein anderer (oder
 * noch Entwurf, Fassung null): dann ist sie hier aus. Ebenso ein aelteres
 * Backend, das keine Fassungen meldet.
 */
test('Anmeldung nur, wenn die Fassungen zu den Texten dieser Website passen', async () => {
  const an = { aktiv: true, agbVersion: '2027-01', avvVersion: '2027-01-avv' }
  assert.equal(await anmeldungAktiv(async () => an, { agb: null, avv: null }), false)
  assert.equal(await anmeldungAktiv(async () => an, { agb: '2027-01', avv: null }), false)
  assert.equal(await anmeldungAktiv(async () => an, { agb: '2027-07', avv: '2027-01-avv' }), false)
  assert.equal(await anmeldungAktiv(async () => ({ aktiv: true }), { agb: '2027-01', avv: '2027-01-avv' }), false)
})

test('Assistent startet ohne Adresse bei der Adresse', () => {
  assert.equal(SCHRITTE[startSchritt({ adresse: null })], 'adresse')
  assert.equal(SCHRITTE[startSchritt({ adresse: 'Weg 1, 10115 Berlin' })], 'branche')
  assert.equal(startSchritt(null), 0)
})

test('Inhaber: Pflicht nur, wenn das Backend inhaberPflicht meldet', () => {
  const adresse = 'Weg 1, 10115 Berlin'
  // Heute (Zustimmung Entwurf) oder aelteres Backend: wie bisher.
  assert.equal(SCHRITTE[startSchritt({ adresse, inhaber: null })], 'branche')
  assert.equal(SCHRITTE[startSchritt({ adresse, inhaber: null, inhaberPflicht: false })], 'branche')
  // Scharf: ohne Inhaber zurueck zu Schritt 1.
  assert.equal(SCHRITTE[startSchritt({ adresse, inhaber: null, inhaberPflicht: true })], 'adresse')
  assert.equal(SCHRITTE[startSchritt({ adresse, inhaber: ' ', inhaberPflicht: true })], 'adresse')
  assert.equal(SCHRITTE[startSchritt({ adresse, inhaber: 'Ali Yilmaz', inhaberPflicht: true })], 'branche')
})

test('Sechs Schritte, der Stempel zwischen Logo und Praemie, Titel nennt dieselbe Zahl', async () => {
  assert.deepEqual(SCHRITTE, ['adresse', 'branche', 'logo', 'stempel', 'praemie', 'farben'])
  const { anmeldung } = await import('../i18n.anmeldung.js')
  for (const sprache of ['de', 'en', 'tr', 'ar']) {
    assert.ok(anmeldung[sprache].einr_titel.includes(String(SCHRITTE.length)), sprache)
  }
})

test('Stempel: nur speichern, was sich aendert, und immer sichtbar auf der Karte', () => {
  assert.equal(stempelAenderung({ walletStyle: 'grid' }, null), null)
  // Karte von vor der Umstellung: "Weiter" macht die Stempel sichtbar.
  assert.deepEqual(stempelAenderung({ walletStyle: 'number' }, null), { walletStyle: 'grid' })
  assert.deepEqual(stempelAenderung({ walletStyle: 'number' }, { stampIconType: 'preset', stampPreset: 'dot' }),
    { walletStyle: 'grid', stampIconType: 'preset', stampPreset: 'dot' })
  assert.deepEqual(stempelAenderung({ walletStyle: 'grid' }, { stampIconType: 'upload' }),
    { walletStyle: 'grid', stampIconType: 'upload' })
})

test('Adresse: jedes falsche Feld hat seinen eigenen Text', () => {
  const gut = { strasse: 'Hauptstraße 5', plz: '10178', ort: 'Berlin' }
  assert.equal(adressFehler(gut), null)
  assert.equal(adressFehler({ ...gut, strasse: ' a ' }), 'einr_err_strasse')
  assert.equal(adressFehler({ ...gut, plz: '1' }), 'einr_err_plz')
  assert.equal(adressFehler({ ...gut, plz: '10178!' }), 'einr_err_plz')
  assert.equal(adressFehler({ ...gut, ort: '' }), 'einr_err_ort')
})

test('Gespeicherte Adresse kommt nach dem Neuladen zurueck in die Felder', () => {
  const teile = { strasse: 'Hauptstraße 5, Hof 2', plz: '10178', ort: 'Berlin Mitte' }
  assert.deepEqual(adressTeile(adresseText(teile.strasse, teile.plz, teile.ort)), teile)
  assert.equal(adresseText('  Weg   1 ', '10115', ' Berlin '), 'Weg 1, 10115 Berlin')
  assert.equal(adressTeile('irgendwas'), null)
  assert.equal(adressTeile(null), null)
})

test('Logo: zu grosses Original bleibt weg, sonst scheitert der ganze Upload', () => {
  assert.equal(originalMitschicken({ size: 200_000 }), true)
  assert.equal(originalMitschicken({ size: 6 * 1024 * 1024 }), false)
  assert.equal(originalMitschicken(null), false)
})

test('Sprache aus dem Mail-Link nur, wenn das Geraet keine gespeichert hat', () => {
  assert.equal(linkSprache('?lang=ar&token=x', null), 'ar')
  assert.equal(linkSprache('?lang=ar&token=x', 'tr'), null)
  assert.equal(linkSprache('?lang=xx&token=x', null), null)
  assert.equal(linkSprache('?token=x', null), null)
})

test('Honigtopf liegt nicht weit ausserhalb der Seite (Arabisch: sonst seitlich scrollbar)', async () => {
  const { s } = await import('../pages/anmeldungStil.js')
  for (const k of ['left', 'right', 'insetInlineStart', 'insetInlineEnd']) assert.equal(s.honig[k], undefined, k)
  assert.equal(s.honig.opacity, 0)
})

test('Praemie: nur Leerzeichen hat einen eigenen Text in allen vier Sprachen', async () => {
  assert.equal(praemieFehler('1 Kaffee gratis'), null)
  assert.equal(praemieFehler('   '), 'einr_err_praemie')
  assert.equal(praemieFehler(''), 'einr_err_praemie')
  assert.equal(praemieFehler('x'.repeat(26)), 'einr_err_praemie')
  const { anmeldung } = await import('../i18n.anmeldung.js')
  for (const sprache of ['de', 'en', 'tr', 'ar']) assert.ok(anmeldung[sprache].einr_err_praemie, sprache)
})

test('Ohne Karte gehen die Felder auf die Startwerte zurueck, mit Karte auf ihren Stand', () => {
  assert.deepEqual(kartenFelder(null), {
    stempel: 10, praemie: '',
    farben: { colorBackground: '#3C3489', colorForeground: '#FFFFFF', colorLabel: '#FAC875' },
  })
  const k = { rewardThreshold: 8, rewardText: '1 Eis', colorBackground: '#111111', colorForeground: '#222222', colorLabel: '#333333' }
  assert.deepEqual(kartenFelder(k), {
    stempel: 8, praemie: '1 Eis',
    farben: { colorBackground: '#111111', colorForeground: '#222222', colorLabel: '#333333' },
  })
})

test('Vorlage je Branche', () => {
  const v = [{ branche: 'CAFE', rewardText: '1 Kaffee gratis' }]
  assert.equal(vorlageFuer(v, 'CAFE').rewardText, '1 Kaffee gratis')
  assert.equal(vorlageFuer(v, 'FRISEUR'), null)
  assert.equal(vorlageFuer(undefined, 'CAFE'), null)
  assert.deepEqual(BRANCHEN.slice(-1), ['SONSTIGES'])
})

test('Checkliste nur fuer selbst angemeldete Laeden', () => {
  assert.deepEqual(checkliste({ selbstAngemeldet: false, statistik: [] }), [])
  // Aelteres Backend: Feld fehlt -> nichts zeigen.
  assert.deepEqual(checkliste({ statistik: [] }), [])
  assert.deepEqual(checkliste({ selbstAngemeldet: true, aushangErledigt: false, statistik: [] }), ['aushang', 'test'])
  assert.deepEqual(checkliste({ selbstAngemeldet: true, aushangErledigt: true,
    statistik: [{ totalStamps: 0 }, { totalStamps: 1 }] }), [])
})

test('Farben nur als #RRGGBB', () => {
  assert.ok(farbeOk('#3C3489'))
  assert.ok(!farbeOk('red'))
  assert.ok(!farbeOk('#fff'))
})

test('assistentZeigen: nur wenn offen gemeldet und kein Support-Zugang', () => {
  assert.equal(assistentZeigen({ assistentOffen: true }, null), true)
  assert.equal(assistentZeigen({ assistentOffen: false }, null), false)
  // Aelteres Backend ohne Feld, oder gar keine Antwort: nein.
  assert.equal(assistentZeigen({}, null), false)
  assert.equal(assistentZeigen(null, null), false)
  // Support-Zugang aus dem Admin-Panel: nie, auch wenn offen.
  assert.equal(assistentZeigen({ assistentOffen: true }, { bis: Date.now() + 1000 }), false)
})

test('Aushang-Punkt: Website druckt, App teilt den QR-Code', () => {
  assert.equal(aushangText(false), 'setup_aushang_text')
  assert.equal(aushangText(true), 'setup_aushang_text_app')
})

// ── Pflicht-Haken AGB / AVV / Datenschutz ──────────────────────────────

test('Haken: Satz jeder Sprache hat AGB und AVV als Links, Datenschutz steht im Hinweis darunter', () => {
  const links = satz => zustimmungTeile(satz).filter(t => t.link).map(t => t.link).sort()
  for (const lang of ['de', 'en', 'ar', 'tr']) {
    assert.deepEqual(links(translations[lang].anm_zustimmung), ['agb', 'avv'], lang)
    assert.deepEqual(links(translations[lang].agb_dialog_haken), ['agb', 'avv'], `${lang} Dialog`)
    assert.deepEqual(links(translations[lang].zust_datenschutz_hinweis), ['datenschutz'], `${lang} Hinweis`)
    for (const l of ['agb', 'avv', 'datenschutz']) assert.ok(translations[lang][`anm_zustimmung_${l}`], `${lang} anm_zustimmung_${l}`)
    assert.ok(translations[lang].anm_err_zustimmung, lang)
    assert.ok(translations[lang].anm_err_unternehmer, lang)
  }
  assert.deepEqual(ZUSTIMMUNG_LINKS, { agb: '/agb', avv: '/avv', datenschutz: '/datenschutz' })
  const app = readFileSync(new URL('../App.jsx', import.meta.url), 'utf8')
  for (const pfad of Object.values(ZUSTIMMUNG_LINKS)) assert.match(app, new RegExp(`path="${pfad}"`), pfad)
})

test('Haken: Satz in Text und Links zerlegt, Reihenfolge bleibt', () => {
  assert.deepEqual(zustimmungTeile('Ich stimme den {agb} und dem {avv} zu und habe die {datenschutz} gelesen.'), [
    { text: 'Ich stimme den ' }, { link: 'agb' }, { text: ' und dem ' }, { link: 'avv' },
    { text: ' zu und habe die ' }, { link: 'datenschutz' }, { text: ' gelesen.' },
  ])
  assert.deepEqual(zustimmungTeile('{agb}'), [{ link: 'agb' }])
  assert.deepEqual(zustimmungTeile('ohne {x}'), [{ text: 'ohne {x}' }])
  assert.deepEqual(zustimmungTeile(undefined), [])
})

test('Haken: beide Anfragen schicken zustimmung, nur echtes true zaehlt', () => {
  assert.deepEqual(anmeldenBody({ name: ' Laden ', email: ' a@b.de ', lang: 'tr', website: '', zustimmung: true }),
    { name: 'Laden', email: 'a@b.de', language: 'tr', website: '', zustimmung: true })
  assert.equal(anmeldenBody({ name: 'L', email: 'e', zustimmung: 'ja' }).zustimmung, false)
  assert.deepEqual(bestaetigenBody('tok', 'geheim123', true, true, 'ar'),
    { token: 'tok', password: 'geheim123', zustimmung: true, unternehmer: true, language: 'ar' })
  assert.equal(bestaetigenBody('tok', 'geheim123', undefined, true).zustimmung, false)
  assert.equal(bestaetigenBody('tok', 'geheim123', true, 'ja').unternehmer, false)
})

test('Haken: Backend-Kennungen ZUSTIMMUNG und UNTERNEHMER werden zum eigenen Text', () => {
  assert.equal(fehlerSchluessel({ response: { status: 400, data: { fehler: 'ZUSTIMMUNG' } } }), 'anm_err_zustimmung')
  assert.equal(fehlerSchluessel({ response: { status: 400, data: { fehler: 'UNTERNEHMER' } } }), 'anm_err_unternehmer')
})

test('Inhaber: Vor- und Nachname, mindestens ein Buchstabe, wie im Backend', () => {
  assert.equal(inhaberFehler('Ali Yilmaz'), null)
  assert.equal(inhaberFehler('  علي  '), null)
  for (const schlecht of ['', ' ', 'A', '--', '12', 'x'.repeat(101), null]) {
    assert.equal(inhaberFehler(schlecht), 'zust_err_inhaber', String(schlecht))
  }
})

test('Haken-Text: Links werden zu ihren Woertern', () => {
  assert.equal(hakenText('A {agb} B {avv}.', l => l.toUpperCase()), 'A AGB B AVV.')
})

test('Haken: steht im Formular und hinter dem Link, beide Anfragen nutzen die Bodies', () => {
  const anmelden = readFileSync(new URL('../pages/Anmelden.jsx', import.meta.url), 'utf8')
  const best = readFileSync(new URL('../pages/AnmeldungBestaetigen.jsx', import.meta.url), 'utf8')
  assert.match(anmelden, /<ZustimmungHaken /)
  assert.match(anmelden, /anmeldenBody\(/)
  assert.match(best, /<ZustimmungHaken /)
  assert.match(best, /<UnternehmerHaken /)
  assert.match(best, /<NurUnternehmen /)
  assert.match(anmelden, /<NurUnternehmen /)
  assert.match(best, /bestaetigenBody\(token, passwort, zustimmung, unternehmer, lang\)/)
  // Beide Haken direkt vor dem Knopf "Konto oeffnen".
  const ab = best.indexOf('<ZustimmungHaken ')
  assert.ok(ab < best.indexOf('<UnternehmerHaken ') && best.indexOf('<UnternehmerHaken ') < best.indexOf('anm_best_btn'))
})
