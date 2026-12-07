import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  passwortFehler, fehlerSchluessel, assistentZeigen, linkFuehrtZumLogin, linkToken, anmeldungAktiv,
  startSchritt, vorlageFuer, checkliste, farbeOk, SCHRITTE, BRANCHEN,
} from './anmeldung.js'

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

test('Token aus dem Link lesen', () => {
  assert.equal(linkToken('?token=abc_DEF-123'), 'abc_DEF-123')
  assert.equal(linkToken(''), null)
  assert.equal(linkToken('?x=1'), null)
})

test('Knopf nur bei aktiv=true, jeder Fehler heisst aus', async () => {
  assert.equal(await anmeldungAktiv(async () => ({ aktiv: true })), true)
  assert.equal(await anmeldungAktiv(async () => ({ aktiv: false })), false)
  assert.equal(await anmeldungAktiv(async () => ({})), false)
  assert.equal(await anmeldungAktiv(async () => { throw new Error('404') }), false)
})

test('Assistent startet ohne Adresse bei der Adresse', () => {
  assert.equal(SCHRITTE[startSchritt({ adresse: null })], 'adresse')
  assert.equal(SCHRITTE[startSchritt({ adresse: 'Weg 1, 10115 Berlin' })], 'branche')
  assert.equal(startSchritt(null), 0)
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
