import { test } from 'node:test'
import assert from 'node:assert/strict'
import { loginFehlerText, warteText } from './loginFehler.js'
import { translations } from '../i18n.js'

const t = (k, w) => (w ? `${k}|${w.dauer}` : k)
const text = (status, data) => loginFehlerText({ response: { status, data } }, t, 'de-DE')

test('429: Wartezeit, nie "Passwort falsch"', () => {
  assert.equal(text(429, { error: 'x', wartenSekunden: 45 }), 'login_warten|45 Sekunden')
  assert.equal(text(429, { wartenSekunden: 1 }), 'login_warten|1 Sekunde')
  assert.equal(text(429, { wartenSekunden: 60 }), 'login_warten|1 Minute')
  // Aufrunden: wer zu frueh kommt, wird wieder abgewiesen.
  assert.equal(text(429, { wartenSekunden: 61 }), 'login_warten|2 Minuten')
})

test('429 ohne brauchbare Zahl (aelteres Backend): Text ohne Zeit', () => {
  for (const data of [undefined, null, '', { error: 'x' }, { wartenSekunden: '45' }, { wartenSekunden: 0 }, { wartenSekunden: -3 }, { wartenSekunden: null }]) {
    assert.equal(text(429, data), 'login_warten_ohne_zeit')
  }
})

test('keine Verbindung und Serverfehler sind kein falsches Passwort', () => {
  assert.equal(loginFehlerText({ code: 'ERR_NETWORK', message: 'Network Error' }, t), 'login_keine_verbindung')
  for (const s of [404, 408, 500, 502, 503]) assert.equal(text(s, { error: 'x' }), 'login_server')
  // HTML statt JSON (api.js) und Antwort ohne Zugang.
  assert.equal(loginFehlerText(new Error('API antwortet mit HTML'), t), 'login_server')
  assert.equal(loginFehlerText(null, t), 'login_server')
})

test('falsche Zugangsdaten wie bisher', () => {
  for (const s of [400, 401, 403]) assert.equal(text(s, { error: 'E-Mail oder Passwort falsch' }), 'login_error')
})

test('richtiges Passwort, aber kein Zugang: eigener Text je Grund', () => {
  for (const code of ['KONTO_DEAKTIVIERT', 'LOGIN_GESPERRT', 'FILIALE_AUS']) {
    assert.equal(text(400, { error: 'x', code }), `login_${code}`)
    assert.equal(text(500, { code }), 'login_server')
  }
})

test('ohne oder mit unbekanntem code bleibt es beim allgemeinen Text', () => {
  for (const data of [undefined, null, '', {}, { error: 'Account ist deaktiviert' }, { code: null }, { code: 'NEU' }, { code: 'konto_deaktiviert' }, { code: ['FILIALE_AUS'] }]) {
    assert.equal(text(400, data), 'login_error')
  }
})

test('alle Sprachen: Platzhalter da, kein Wort ueber das Passwort', () => {
  const passwort = { de: /passwort/i, en: /password/i, ar: /كلمة المرور/, tr: /şifre/i }
  for (const lang of ['de', 'en', 'ar', 'tr']) {
    const x = translations[lang]
    assert.match(x.login_warten, /\{dauer\}/, lang)
    for (const k of ['login_warten', 'login_warten_ohne_zeit', 'login_keine_verbindung', 'login_server',
      'login_KONTO_DEAKTIVIERT', 'login_LOGIN_GESPERRT', 'login_FILIALE_AUS']) {
      assert.ok(x[k], `${lang}.${k}`)
      assert.doesNotMatch(x[k], passwort[lang], `${lang}.${k}`)
    }
    assert.ok(warteText(45, lang).length > 2)
  }
})
