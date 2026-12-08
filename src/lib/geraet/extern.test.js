import test, { afterEach } from 'node:test'
import assert from 'node:assert/strict'
import { artDesLinks, oeffneExtern } from './extern.js'

test('http(s) im Browser, mailto/tel an das Telefon', () => {
  assert.equal(artDesLinks('https://www.stampit-app.de/impressum'), 'web')
  assert.equal(artDesLinks('http://x.de'), 'web')
  assert.equal(artDesLinks('mailto:info@stampit-app.de'), 'system')
  assert.equal(artDesLinks('tel:+4930123'), 'system')
  assert.equal(artDesLinks('TEL:+4930123'), 'system')
})

test('alles andere ist gesperrt', () => {
  assert.equal(artDesLinks('javascript:alert(1)'), 'gesperrt')
  assert.equal(artDesLinks('  JavaScript:alert(1)'), 'gesperrt')
  assert.equal(artDesLinks('java\nscript:alert(1)'), 'gesperrt')
  assert.equal(artDesLinks('data:text/html,<b>x</b>'), 'gesperrt')
  assert.equal(artDesLinks('intent://x#Intent;end'), 'gesperrt')
  assert.equal(artDesLinks('file:///etc/passwd'), 'gesperrt')
  assert.equal(artDesLinks('/relativ'), 'gesperrt')
  assert.equal(artDesLinks(''), 'gesperrt')
  assert.equal(artDesLinks(null), 'gesperrt')
})

const echtesWarn = console.warn
afterEach(() => {
  delete globalThis.Capacitor
  delete globalThis.window
  console.warn = echtesWarn
})

function alsApp() {
  globalThis.Capacitor = { isNativePlatform: () => true }
  globalThis.window = { location: { href: 'capacitor://localhost/profil' } }
  const warnungen = []
  console.warn = (...args) => warnungen.push(args)
  return warnungen
}

test('App: javascript:-Link wird nicht geoeffnet, nur gewarnt', async () => {
  const warnungen = alsApp()
  await oeffneExtern('javascript:alert(document.cookie)')
  assert.equal(window.location.href, 'capacitor://localhost/profil')
  assert.deepEqual(warnungen, [['Browser', 'gesperrt', 'javascript']])
})

test('App: mailto: geht an das Telefon', async () => {
  const warnungen = alsApp()
  await oeffneExtern('mailto:info@stampit-app.de')
  assert.equal(window.location.href, 'mailto:info@stampit-app.de')
  assert.deepEqual(warnungen, [])
})

test('Website: unveraendert neuer Tab, auch ohne Pruefung', async () => {
  const geoeffnet = []
  globalThis.window = { open: (...a) => geoeffnet.push(a) }
  await oeffneExtern('mailto:info@stampit-app.de')
  assert.deepEqual(geoeffnet, [['mailto:info@stampit-app.de', '_blank', 'noopener,noreferrer']])
})
