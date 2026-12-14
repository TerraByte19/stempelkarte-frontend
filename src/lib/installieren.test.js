import test from 'node:test'
import assert from 'node:assert/strict'
import { installGeraet, installMerker, SCHRITTE, platzFuerBanner, setzeBannerPlatz } from './installieren.js'
import { translations } from '../i18n.js'

test('Geraet aus der Browserkennung', () => {
  const samsung = 'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) SamsungBrowser/28.0 Chrome/130.0.0.0 Mobile Safari/537.36'
  assert.equal(installGeraet(samsung, 5), 'samsung')
  assert.equal(installGeraet('Mozilla/5.0 (Linux; Android 14; SM-S911B) Chrome/130.0 Mobile Safari/537.36', 5), 'android')
  assert.equal(installGeraet('Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) Safari/604.1', 5), 'ios')
  assert.equal(installGeraet('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Safari/605.1.15', 5), 'ios')
  assert.equal(installGeraet('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Safari/605.1.15', 0), 'desktop')
  assert.equal(installGeraet('Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/130.0', 0), 'desktop')
  assert.equal(installGeraet(undefined), 'desktop')
})

function fenster({ offen = false } = {}) {
  const h = {}
  return {
    addEventListener: (n, f) => { h[n] = f },
    matchMedia: () => ({ matches: offen }),
    melden: (n, e) => h[n](e),
  }
}
const ereignis = outcome => ({ preventDefault() {}, prompt() { this.gefragt = true }, userChoice: Promise.resolve({ outcome }) })

test('Ereignis vor dem Banner geht nicht verloren', async () => {
  const f = fenster()
  const m = installMerker(f)
  const e = ereignis('accepted')
  f.melden('beforeinstallprompt', e)
  assert.equal(m.stand().prompt, e)
  assert.equal(await m.installieren(), true)
  assert.equal(e.gefragt, true)
  assert.deepEqual(m.stand(), { prompt: null, installiert: true })
})

test('abgelehnt: nicht installiert, Ereignis verbraucht', async () => {
  const f = fenster()
  const m = installMerker(f)
  let gerufen = 0
  const ende = m.abonnieren(() => { gerufen++ })
  f.melden('beforeinstallprompt', ereignis('dismissed'))
  assert.equal(await m.installieren(), false)
  assert.deepEqual(m.stand(), { prompt: null, installiert: false })
  assert.equal(await m.installieren(), false)
  assert.equal(gerufen, 2)
  ende()
  f.melden('appinstalled')
  assert.equal(gerufen, 2)
  assert.equal(m.stand().installiert, true)
})

test('schon als App offen, und ohne Browser kein Absturz', () => {
  assert.equal(installMerker(fenster({ offen: true })).stand().installiert, true)
  assert.equal(installMerker(undefined).stand().installiert, false)
})

test('alle Schritte gibt es in allen Sprachen', () => {
  const alle = [...Object.values(SCHRITTE).flat(), 'inst_menu', 'inst_intro', 'inst_jetzt', 'inst_oder', 'inst_tipp_samsung', 'inst_tipp_ios', 'inst_so_gehts', 'inst_zu']
  for (const [lang, texte] of Object.entries(translations)) {
    for (const k of alle) assert.ok(texte[k], `${lang}: ${k}`)
  }
})

function wurzel() {
  const klassen = new Set()
  const stil = {}
  return {
    klassen, stil,
    classList: { add: k => klassen.add(k), remove: k => klassen.delete(k) },
    style: { setProperty: (n, w) => { stil[n] = w }, removeProperty: n => { delete stil[n] } },
  }
}

test('Balken sichtbar: Seite bekommt unten Platz in Hoehe des Balkens samt Abstand', () => {
  // 64 hoch, 80 + 34 (Home-Leiste) ueber dem Rand, 12 Luft
  assert.equal(platzFuerBanner(64, 114), 190)
  assert.equal(platzFuerBanner(63.2, 80), 156)
  const w = wurzel()
  setzeBannerPlatz(w, platzFuerBanner(64, 80))
  assert.ok(w.klassen.has('install-banner-an'))
  assert.equal(w.stil['--install-banner-platz'], '156px')
})

test('Nach x (oder per CSS ausgeblendet) ist der Platz wieder weg', () => {
  const w = wurzel()
  setzeBannerPlatz(w, 156)
  setzeBannerPlatz(w, 0)
  assert.equal(w.klassen.has('install-banner-an'), false)
  assert.equal(w.stil['--install-banner-platz'], undefined)
  // display:none am Rechner / am Kundentablet: Hoehe 0, kein Platz
  assert.equal(platzFuerBanner(0, 80), 0)
  setzeBannerPlatz(w, platzFuerBanner(0, 80))
  assert.equal(w.klassen.has('install-banner-an'), false)
  setzeBannerPlatz(null, 100) // ohne Wurzel kein Absturz
})
