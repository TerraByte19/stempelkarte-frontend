import test from 'node:test'
import assert from 'node:assert/strict'
import { haltWach, sperreZurueck } from './kioskGeraet.js'

const kurz = () => new Promise(r => setTimeout(r, 0))

function seite() {
  const z = new EventTarget()
  z.visibilityState = 'visible'
  return z
}

test('Bildschirm: geholt, nach dem Aufwachen neu geholt, am Ende freigegeben', async () => {
  const doc = seite()
  const sperren = []
  const nav = { wakeLock: { async request() {
    const s = new EventTarget()
    s.frei = 0
    s.release = async () => { s.frei++ }
    sperren.push(s)
    return s
  } } }
  const stand = []
  const ende = haltWach(w => stand.push(w), nav, doc)
  await kurz()
  assert.equal(sperren.length, 1)
  doc.dispatchEvent(new Event('visibilitychange'))
  await kurz()
  assert.equal(sperren.length, 1, 'haelt noch, kein zweites Mal')
  sperren[0].dispatchEvent(new Event('release'))
  doc.dispatchEvent(new Event('visibilitychange'))
  await kurz()
  assert.equal(sperren.length, 2)
  ende()
  assert.equal(sperren[1].frei, 1)
  assert.deepEqual(stand, [true, true])
})

test('Bildschirm: nicht unterstuetzt oder abgelehnt wird gemeldet', async () => {
  for (const nav of [{}, { wakeLock: { request: async () => { throw new Error('Stromsparmodus') } } }]) {
    const stand = []
    const ende = haltWach(w => stand.push(w), nav, seite())
    await kurz()
    ende()
    assert.deepEqual(stand, [false])
  }
})

test('Bildschirm: Safari lehnt ohne Beruehrung ab, beim Antippen klappt es', async () => {
  const doc = seite()
  let beruehrt = false
  const nav = { wakeLock: { request: async () => {
    if (!beruehrt) throw new Error('NotAllowedError')
    return Object.assign(new EventTarget(), { release: async () => {} })
  } } }
  const stand = []
  const ende = haltWach(w => stand.push(w), nav, doc)
  await kurz()
  beruehrt = true
  doc.dispatchEvent(new Event('pointerup'))
  await kurz()
  ende()
  assert.deepEqual(stand, [false, true])
})

test('Bildschirm: iOS-App haelt ihn nativ an und gibt ihn am Ende frei', async () => {
  const rufe = []
  const stand = []
  const nav = { wakeLock: { request: async () => assert.fail('Wake Lock nicht gebraucht') } }
  const ende = haltWach(w => stand.push(w), nav, seite(), async an => { rufe.push(an) })
  await kurz()
  ende()
  assert.deepEqual(rufe, [true, false])
  assert.deepEqual(stand, [true])
})

test('Bildschirm: iOS-App ohne das Plugin faellt auf den Wake Lock zurueck', async () => {
  let geholt = 0
  const stand = []
  const nav = { wakeLock: { request: async () => {
    geholt++
    return Object.assign(new EventTarget(), { release: async () => {} })
  } } }
  const ende = haltWach(w => stand.push(w), nav, seite(), async () => { throw new Error('UNIMPLEMENTED') })
  await kurz()
  ende()
  assert.equal(geholt, 1)
  assert.deepEqual(stand, [true])
})

test('Zurueck: legt den Eintrag jedes Mal neu an, mit dem Zustand des Routers', () => {
  const win = new EventTarget()
  const eintraege = []
  win.location = { href: 'http://x/scanner' }
  win.history = { state: { idx: 3 }, pushState: (z, _, url) => eintraege.push([z, url]) }
  const ende = sperreZurueck(win)
  assert.deepEqual(eintraege, [[{ idx: 3 }, 'http://x/scanner']])
  win.dispatchEvent(new Event('popstate'))
  assert.equal(eintraege.length, 2)
  ende()
  win.dispatchEvent(new Event('popstate'))
  assert.equal(eintraege.length, 2)
})
