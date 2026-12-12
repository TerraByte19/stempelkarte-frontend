import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { kioskOfflineStart, personalAnzeigeZeigen } from './verbindung.js'
import { scannerOhneZugang } from './loginZiel.js'
import { kiosk } from '../i18n.kiosk.js'

// Kiosk-Test 12.12.: (1) /scanner ohne Zugang zeigte "Keine Verbindung" statt
// zur Anmeldung zu fuehren, ein 401 sah aus wie ein Netzproblem. (2) Ohne Netz
// sah der Kunde am Tablet nichts, in der App lag die Personal-Anzeige hinter
// der Kamera und danach 6 s ueber dem Kiosk-Ergebnis.
const lies = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8')

test('/scanner ohne Login und ohne Geraete-Zugang: zur Anmeldung', () => {
  assert.equal(scannerOhneZugang({}), true)
  assert.equal(scannerOhneZugang({ token: null, staffToken: null }), true)
  assert.equal(scannerOhneZugang({ staffToken: 'T1' }), false)
  assert.equal(scannerOhneZugang({ token: 'inhaber' }), false)
})

test('App.jsx leitet /scanner ohne Zugang auf /login', () => {
  const app = lies('App.jsx')
  assert.match(app, /path="\/scanner" element=\{scannerOhneZugang\(\{ token, staffToken \}\)\s*\? <Navigate to="\/login" replace \/>/)
})

test('Scanner: 401/403 zeigt "Zugang fehlt", nicht "Keine Verbindung"', () => {
  const s = lies('pages/Scanner.jsx')
  const zugang = s.indexOf("kiosk === 'fehler' && zugangWeg")
  const verbindung = s.indexOf("t('scan_settings_error')")
  assert.ok(zugang > 0 && zugang < verbindung, 'Zugang-Zweig muss vor dem Verbindungsfehler stehen')
})

test('Personal-Vollbild nie auf dem Kundentablet', () => {
  assert.equal(personalAnzeigeZeigen(true, false), true)
  assert.equal(personalAnzeigeZeigen(true, true), false)
  assert.equal(personalAnzeigeZeigen(false, false), false)
})

test('Kiosk-Hinweis startet nur, wenn der Browser offline meldet', () => {
  assert.equal(kioskOfflineStart(false), true)
  assert.equal(kioskOfflineStart(true), false)
  assert.equal(kioskOfflineStart(undefined), false)
})

test('Kiosk-Hinweis bleibt in der App waehrend der Kamera sichtbar', () => {
  const css = lies('index.css')
  assert.match(css, /html\.nativ-scanner-an \.kiosk-offline \{ visibility: visible; \}|html\.nativ-scanner-an \.kiosk-offline[,\s]/)
  assert.match(lies('components/KioskOffline.jsx'), /className="kiosk-offline"/)
  assert.match(lies('pages/Kiosk.jsx'), /<KioskOffline \/>/)
})

test('Texte in allen Sprachen, ohne Gedankenstrich', () => {
  for (const lang of ['de', 'en', 'ar', 'tr']) {
    for (const k of ['kiosk_offline_hinweis', 'scan_zugang_weg_title', 'scan_zugang_weg_text', 'scan_zugang_weg_btn']) {
      assert.ok(kiosk[lang][k], `${lang}.${k}`)
      assert.ok(!kiosk[lang][k].includes('—'), `${lang}.${k} hat Gedankenstrich`)
    }
  }
})
