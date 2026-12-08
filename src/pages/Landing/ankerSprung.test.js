import { test } from 'node:test'
import assert from 'node:assert/strict'
import { ankerFesthalten, NUTZER_EREIGNISSE } from './ankerSprung.js'

/** Kleine Attrappen statt Browser: zaehlen Spruenge, loesen Ereignisse aus. */
function aufbau() {
  const ziel = { spruenge: 0, scrollIntoView() { this.spruenge++ } }
  const hoerer = new Map()
  let frist = null
  const fenster = {
    addEventListener: (typ, fn) => hoerer.set(typ, fn),
    removeEventListener: (typ, fn) => { if (hoerer.get(typ) === fn) hoerer.delete(typ) },
    setTimeout: (fn) => { frist = fn; return 1 },
    clearTimeout: () => { frist = null },
  }
  const beobachter = []
  class RO {
    constructor(cb) { this.cb = cb; this.aktiv = false; beobachter.push(this) }
    observe() { this.aktiv = true }
    disconnect() { this.aktiv = false }
    feuere() { if (this.aktiv) this.cb() }
  }
  return { ziel, hoerer, fenster, RO, beobachter, frist: () => frist }
}

test('springt sofort zum Anker', () => {
  const a = aufbau()
  ankerFesthalten(a.ziel, { fenster: a.fenster, ResizeObs: a.RO, beobachtet: {} })
  assert.equal(a.ziel.spruenge, 1)
})

test('waechst die Seite darueber (Stimmen geladen), springt er erneut', () => {
  const a = aufbau()
  ankerFesthalten(a.ziel, { fenster: a.fenster, ResizeObs: a.RO, beobachtet: {} })
  a.beobachter[0].feuere()
  a.beobachter[0].feuere()
  assert.equal(a.ziel.spruenge, 3)
})

test('hat der Nutzer selbst gescrollt, bleibt die Seite, wo sie ist', () => {
  for (const typ of NUTZER_EREIGNISSE) {
    const a = aufbau()
    ankerFesthalten(a.ziel, { fenster: a.fenster, ResizeObs: a.RO, beobachtet: {} })
    a.hoerer.get(typ)()
    a.beobachter[0].feuere()
    assert.equal(a.ziel.spruenge, 1, typ)
    assert.equal(a.hoerer.size, 0, `${typ}: Hoerer abgemeldet`)
  }
})

test('nach Ablauf der Frist kein Nachspringen mehr', () => {
  const a = aufbau()
  ankerFesthalten(a.ziel, { fenster: a.fenster, ResizeObs: a.RO, beobachtet: {} })
  a.frist()()
  a.beobachter[0].feuere()
  assert.equal(a.ziel.spruenge, 1)
})

test('Aufraeumen meldet alles ab', () => {
  const a = aufbau()
  const aus = ankerFesthalten(a.ziel, { fenster: a.fenster, ResizeObs: a.RO, beobachtet: {} })
  aus()
  a.beobachter[0].feuere()
  assert.equal(a.ziel.spruenge, 1)
  assert.equal(a.hoerer.size, 0)
  assert.equal(a.frist(), null)
})

test('ohne ResizeObserver (alter Browser): einmal springen, kein Absturz', () => {
  const a = aufbau()
  const aus = ankerFesthalten(a.ziel, { fenster: a.fenster, ResizeObs: undefined, beobachtet: {} })
  assert.equal(a.ziel.spruenge, 1)
  aus()
})
