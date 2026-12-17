import test from 'node:test'
import assert from 'node:assert/strict'
import { ablehnung, bildSteht, ergebnis, bildStand, kameraFehler, kioskKamera, kioskKameraWechseln, merkeKiosk, vergissKiosk, warKiosk } from './kiosk.js'

function speicher(start = {}) {
  const m = new Map(Object.entries(start))
  return { getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k) }
}
const t = k => `[${k}]`

test('Merker gilt nur mit Scanner-Zugang und ohne Login des Inhabers', () => {
  const s = speicher({ staffToken: 'T1' })
  assert.equal(warKiosk(s), false)
  merkeKiosk(s)
  assert.equal(warKiosk(s), true)
  s.setItem('token', 'inhaber')
  assert.equal(warKiosk(s), false)
  s.removeItem('token')
  s.removeItem('staffToken')
  assert.equal(warKiosk(s), false)
  s.setItem('staffToken', 'T1')
  vergissKiosk(s)
  assert.equal(warKiosk(s), false)
})

test('Speicher gesperrt: kein Absturz', () => {
  const zu = { getItem() { throw new Error('zu') }, setItem() { throw new Error('zu') }, removeItem() { throw new Error('zu') } }
  merkeKiosk(zu)
  vergissKiosk(zu)
  assert.equal(warKiosk(zu), false)
  assert.equal(kioskKamera(zu), 'vorne')
  assert.equal(kioskKameraWechseln(zu), 'hinten')
})

test('Kamera: vorne als Standard, Wechsel bleibt gemerkt', () => {
  const s = speicher()
  assert.equal(kioskKamera(s), 'vorne')
  assert.equal(kioskKameraWechseln(s), 'hinten')
  assert.equal(kioskKamera(s), 'hinten')
  assert.equal(kioskKameraWechseln(s), 'vorne')
})

test('Kamera-Fehler: html5-qrcode wirft Texte', () => {
  assert.equal(kameraFehler('Error getting userMedia, error = NotAllowedError: Permission denied'), 'verweigert')
  assert.equal(kameraFehler({ name: 'NotAllowedError', message: '' }), 'verweigert')
  assert.equal(kameraFehler('Error getting userMedia, error = NotReadableError: Could not start video source'), 'fehler')
  assert.equal(kameraFehler(undefined), 'fehler')
})

test('stehendes Bild: Spur zu Ende, stumm, pausiert oder keine neue Zeit', () => {
  const video = (spur, rest) => ({ currentTime: 5, paused: false, srcObject: { getVideoTracks: () => [spur] }, ...rest })
  const gut = bildStand(video({ readyState: 'live', muted: false }))
  assert.equal(bildSteht(null, gut), false)
  assert.equal(bildSteht({ zeit: 2, lebt: true }, gut), false)
  assert.equal(bildSteht({ zeit: 5, lebt: true }, gut), true)
  assert.equal(bildSteht(null, bildStand(video({ readyState: 'ended', muted: false }))), true)
  assert.equal(bildSteht(null, bildStand(video({ readyState: 'live', muted: true }))), true)
  assert.equal(bildSteht(null, bildStand(video({ readyState: 'live', muted: false }, { paused: true }))), true)
  assert.equal(bildSteht(null, bildStand(null)), true)
})

test('Meldung fuer den Kunden: Text des Servers, ohne Sprache der Text des Tablets', () => {
  assert.deepEqual(ablehnung(400, { error: 'Kartın doldu!' }, t, false), { art: 'fehler', titel: '', text: 'Kartın doldu!' })
  assert.equal(ablehnung(400, { error: 'Das ist eine Guthabenkarte. Bitte Scanner oder App neu laden.' }, t, false).text, '[kiosk_guthaben]')
  assert.equal(ablehnung(400, { error: 'deutsch', code: 'KIOSK_FREMD' }, t, false).text, '[kiosk_fremd]')
  assert.equal(ablehnung(400, { error: 'deutsch', code: 'KIOSK_UNLESBAR' }, t, false).text, '[kiosk_unlesbar]')
  assert.equal(ablehnung(400, { error: 'deutsch', code: 'KIOSK_FILIALE' }, t, false).text, '[kiosk_filiale]')
})

test('Zugang weg: gesperrt statt jedem Kunden eine Fehlermeldung', () => {
  assert.equal(ablehnung(401, {}, t, false).art, 'gesperrt')
  assert.equal(ablehnung(403, {}, t, false).art, 'gesperrt')
})

test('Sache des Ladens: Kunde zum Personal, Meldung des Servers klein dazu', () => {
  const geo = ablehnung(403, { error: 'Scan abgelehnt: 300 m' }, t, false)
  assert.deepEqual(geo, { art: 'fehler', titel: '[kiosk_error]', text: '[kiosk_personal]', personal: 'Scan abgelehnt: 300 m' })
  assert.equal(ablehnung(500, null, t, false).personal, '')
  // In der App nie "Zahlung" und "Preis" (Apple 3.1.1)
  assert.equal(ablehnung(402, { error: 'Zahlung offen', code: 'TEST_VORBEI' }, t, true).personal, '[app_gesperrt_text]')
})

test('Ergebnis: eingeloest, voll mit und ohne Schalter, Stempel', () => {
  const tv = (k, v) => (v ? `[${k}:${JSON.stringify(v)}]` : `[${k}]`)
  assert.deepEqual(ergebnis({ action: 'redeemed', praemie: 'Gratis-Dessert', stamps: 0, rewardThreshold: 10 }, tv, true),
      { titel: '[kiosk_redeemed:{"praemie":"Gratis-Dessert"}]', text: '[kiosk_redeemed_sub]' })
  assert.deepEqual(ergebnis({ action: 'redeemed', stamps: 0, rewardThreshold: 10 }, tv, true),
      { titel: '[kiosk_redeemed_ohne]', text: '[kiosk_redeemed_sub]' })
  const voll = { action: 'full', rewardEarned: true, stamps: 10, rewardThreshold: 10 }
  assert.deepEqual(ergebnis(voll, tv, false), { titel: '[kiosk_full]', text: '[kiosk_full_sub]' })
  assert.deepEqual(ergebnis(voll, tv, true), { titel: '[kiosk_full]', text: '[kiosk_full_sub_selbst]' })
  assert.deepEqual(ergebnis({ action: 'stamped', stamps: 3, rewardThreshold: 10 }, tv, true),
      { titel: '[kiosk_stamped:{"n":3,"m":10}]', text: '[kiosk_thanks]' })
})
