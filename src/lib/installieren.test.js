import test from 'node:test'
import assert from 'node:assert/strict'
import { installGeraet, installMerker, SCHRITTE } from './installieren.js'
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
