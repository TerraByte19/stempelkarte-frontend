import test, { afterEach } from 'node:test'
import assert from 'node:assert/strict'
import { SCHLUESSEL, VERGESSEN_MS, ablageErsetzen, merken, vergessen, wiederherstellen } from './speicher.js'

function ablageAttrappe() {
  const m = new Map()
  return { getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k) }
}

test('Website: merken und vergessen nur im localStorage', () => {
  delete globalThis.Capacitor
  globalThis.localStorage = ablageAttrappe()
  merken('token', 'abc')
  assert.equal(localStorage.getItem('token'), 'abc')
  vergessen('token', 'shop')
  assert.equal(localStorage.getItem('token'), null)
})

test('wiederherstellen ist auf der Website sofort fertig', async () => {
  delete globalThis.Capacitor
  globalThis.localStorage = ablageAttrappe()
  await wiederherstellen()
  assert.equal(localStorage.getItem('token'), null)
})

test('gesichert werden genau die Anmeldedaten', () => {
  assert.deepEqual(SCHLUESSEL, ['token', 'shop', 'staffToken', 'staffTokenLabel'])
})

// --- App-Zweig: Capacitor-Attrappe plus Preferences-Attrappe ---

/** Preferences-Attrappe. wirft: jeder Aufruf scheitert; haengt: remove kommt nie zurueck. */
function prefsAttrappe(start = {}, { wirft = false, haengt = false, getWirftFuer = null } = {}) {
  const m = new Map(Object.entries(start))
  return {
    m,
    async get({ key }) {
      if (wirft || key === getWirftFuer) throw new Error('Bruecke kaputt')
      return { value: m.has(key) ? m.get(key) : null }
    },
    async set({ key, value }) {
      if (wirft) throw new Error('Bruecke kaputt')
      m.set(key, value)
    },
    remove({ key }) {
      if (wirft) return Promise.reject(new Error('Bruecke kaputt'))
      if (haengt) return new Promise(() => {})
      // Kommt erst spaeter zurueck: vergessen() muss darauf warten.
      return new Promise(r => setTimeout(() => { m.delete(key); r() }, 20))
    },
  }
}

let warnungen
const echtesWarn = console.warn

function alsApp(prefs) {
  globalThis.Capacitor = { isNativePlatform: () => true }
  globalThis.localStorage = ablageAttrappe()
  ablageErsetzen(prefs)
  warnungen = []
  console.warn = (...args) => warnungen.push(args)
}

afterEach(() => {
  delete globalThis.Capacitor
  ablageErsetzen(null)
  console.warn = echtesWarn
})

const kurz = () => new Promise(r => setTimeout(r, 0))

test('App: merken sichert Anmeldedaten zusaetzlich, andere Schluessel nicht', async () => {
  const prefs = prefsAttrappe()
  alsApp(prefs)
  merken('token', 'abc')
  merken('lang', 'de')
  await kurz()
  assert.equal(localStorage.getItem('token'), 'abc')
  assert.equal(prefs.m.get('token'), 'abc')
  assert.equal(prefs.m.has('lang'), false)
})

test('App: vergessen ist erst erfuellt, wenn die Preferences geloescht sind', async () => {
  const prefs = prefsAttrappe({ token: 't', shop: '{}' })
  alsApp(prefs)
  localStorage.setItem('token', 't')
  const fertig = vergessen('token', 'shop')
  assert.equal(localStorage.getItem('token'), null)
  assert.equal(prefs.m.has('token'), true)
  await fertig
  assert.equal(prefs.m.has('token'), false)
  assert.equal(prefs.m.has('shop'), false)
})

test('App: vergessen mit kaputten Preferences warnt mit Schluessel, ohne Wert', async () => {
  const prefs = prefsAttrappe({ token: 'geheim' }, { wirft: true })
  alsApp(prefs)
  localStorage.setItem('token', 'geheim')
  await vergessen('token')
  assert.equal(localStorage.getItem('token'), null)
  assert.deepEqual(warnungen, [['Preferences', 'token', 'Bruecke kaputt']])
})

test('App: haengt die Bruecke, gibt vergessen nach der Frist trotzdem frei', async t => {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  alsApp(prefsAttrappe({ token: 't' }, { haengt: true }))
  let frei = false
  const fertig = vergessen('token').then(() => { frei = true })
  await Promise.resolve()
  t.mock.timers.tick(VERGESSEN_MS - 1)
  await Promise.resolve()
  assert.equal(frei, false)
  t.mock.timers.tick(1)
  await fertig
  assert.equal(frei, true)
})

test('App: wiederherstellen holt alle vier zurueck, wenn localStorage leer ist', async () => {
  alsApp(prefsAttrappe({ token: 't', shop: '{"id":1}', staffToken: 's', staffTokenLabel: 'Kasse' }))
  await wiederherstellen()
  assert.equal(localStorage.getItem('token'), 't')
  assert.equal(localStorage.getItem('shop'), '{"id":1}')
  assert.equal(localStorage.getItem('staffToken'), 's')
  assert.equal(localStorage.getItem('staffTokenLabel'), 'Kasse')
})

test('App: steht noch ein Schluessel in localStorage, wird nichts zurueckgeholt', async () => {
  alsApp(prefsAttrappe({ token: 'alt-A', shop: '{}', staffToken: 'scanner-A' }))
  localStorage.setItem('token', 'neu-B')
  await wiederherstellen()
  assert.equal(localStorage.getItem('token'), 'neu-B')
  assert.equal(localStorage.getItem('shop'), null)
  assert.equal(localStorage.getItem('staffToken'), null)
})

test('App: wiederherstellen uebersteht kaputte Preferences und verraet keinen Wert', async () => {
  alsApp(prefsAttrappe({ token: 'geheim' }, { wirft: true }))
  await wiederherstellen()
  assert.equal(localStorage.getItem('token'), null)
  assert.ok(warnungen.length > 0)
  assert.ok(warnungen.every(w => !w.includes('geheim')))
})

test('App: scheitert ein einzelner Schluessel, kommen die anderen trotzdem zurueck', async () => {
  alsApp(prefsAttrappe({ token: 't', shop: '{}' }, { getWirftFuer: 'shop' }))
  await wiederherstellen()
  assert.equal(localStorage.getItem('token'), 't')
  assert.equal(localStorage.getItem('shop'), null)
  assert.deepEqual(warnungen, [['Preferences', 'shop', 'Bruecke kaputt']])
})

test('App: haengt die Bruecke beim Start, rendert es nach der Frist ohne Sicherung', async t => {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  const antworten = []
  // haengende Attrappe: get kommt erst zurueck, wenn der Test es sagt
  alsApp({ get: ({ key }) => new Promise(r => antworten.push(() => r({ value: 'spaet-' + key }))) })
  let frei = false
  const fertig = wiederherstellen().then(() => { frei = true })
  for (let i = 0; i < 10; i++) await Promise.resolve()
  t.mock.timers.tick(VERGESSEN_MS - 1)
  for (let i = 0; i < 10; i++) await Promise.resolve()
  assert.equal(frei, false)
  t.mock.timers.tick(1)
  await fertig
  assert.equal(frei, true)
  assert.equal(localStorage.getItem('token'), null)
  assert.equal(warnungen.length, 1)
  assert.deepEqual(warnungen[0].slice(0, 2), ['Preferences', 'wiederherstellen'])
  // kommt die Antwort doch noch, wird sie verworfen
  assert.equal(antworten.length, SCHLUESSEL.length)
  antworten.forEach(f => f())
  for (let i = 0; i < 10; i++) await Promise.resolve()
  assert.equal(localStorage.getItem('token'), null)
})
