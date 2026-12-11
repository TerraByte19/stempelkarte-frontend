import test, { afterEach, beforeEach } from 'node:test'
import assert from 'node:assert/strict'
import { ersterCode, kameraStand, pluginErsetzen, starteDauerScan } from './nativ.js'

test('Ereignis mit einem Code', () => {
  assert.equal(ersterCode({ barcode: { rawValue: 'STK:abc', displayValue: 'STK:abc' } }), 'STK:abc')
})

test('aeltere Form mit Liste', () => {
  assert.equal(ersterCode({ barcodes: [{ rawValue: 'STK:xyz' }] }), 'STK:xyz')
})

test('leer oder kaputt: null', () => {
  assert.equal(ersterCode(null), null)
  assert.equal(ersterCode({ barcode: { rawValue: '' } }), null)
  assert.equal(ersterCode({ barcodes: [] }), null)
})

// --- starteDauerScan mit Plugin-Attrappe ---

function klassenAttrappe() {
  const s = new Set()
  return { add: k => s.add(k), remove: k => s.delete(k), contains: k => s.has(k) }
}

/**
 * Attrappe des ML-Kit-Plugins. addListenerWirft: addListener scheitert.
 * startHaengt: startScan kommt erst zurueck, wenn der Test starts[i]() ruft.
 */
function scannerAttrappe({ addListenerWirft = false, startHaengt = false, startWirft = false } = {}) {
  const horcher = []   // { name, fn, weg }
  const p = {
    stopps: 0,
    starts: [],
    horcher,
    senden(name, e) { horcher.filter(h => h.name === name && !h.weg).forEach(h => h.fn(e)) },
    BarcodeFormat: { QrCode: 'QR_CODE' },
    BarcodeScanner: {
      async addListener(name, fn) {
        if (addListenerWirft) throw new Error('Bruecke kaputt')
        const h = { name, fn, weg: false }
        horcher.push(h)
        return { remove: async () => { h.weg = true } }
      },
      startScan() {
        if (startWirft) return Promise.reject(new Error('keine Kamera'))
        if (!startHaengt) return Promise.resolve()
        return new Promise(r => p.starts.push(r))
      },
      async stopScan() { p.stopps++ },
    },
  }
  return p
}

let html
beforeEach(() => {
  html = klassenAttrappe()
  globalThis.document = { documentElement: { classList: html } }
})
afterEach(() => {
  pluginErsetzen(null)
  delete globalThis.document
})

const kurz = () => new Promise(r => setTimeout(r, 0))

test('Start und Stopp: Seite durchsichtig, danach wieder sichtbar', async () => {
  const p = scannerAttrappe()
  pluginErsetzen(p)
  const codes = []
  const stopp = await starteDauerScan(c => codes.push(c))
  assert.equal(html.contains('nativ-scanner-an'), true)
  p.senden('barcodesScanned', { barcodes: [{ rawValue: 'STK:1' }] })
  assert.deepEqual(codes, ['STK:1'])
  await stopp()
  assert.equal(html.contains('nativ-scanner-an'), false)
  assert.equal(p.stopps, 1)
  p.senden('barcodesScanned', { barcodes: [{ rawValue: 'STK:2' }] })
  assert.deepEqual(codes, ['STK:1'])
})

test('addListener scheitert: Seite bleibt sichtbar', async () => {
  pluginErsetzen(scannerAttrappe({ addListenerWirft: true }))
  await assert.rejects(starteDauerScan(() => {}), /Bruecke kaputt/)
  assert.equal(html.contains('nativ-scanner-an'), false)
})

test('startScan scheitert: Seite wieder sichtbar, Horcher weg', async () => {
  const p = scannerAttrappe({ startWirft: true })
  pluginErsetzen(p)
  await assert.rejects(starteDauerScan(() => {}), /keine Kamera/)
  assert.equal(html.contains('nativ-scanner-an'), false)
  assert.ok(p.horcher.every(h => h.weg))
})

test('altes Fenster startet spaet: stoppt den neuen Scanner nicht, meldet keine Codes', async () => {
  const p = scannerAttrappe({ startHaengt: true })
  pluginErsetzen(p)
  const alteCodes = []
  const neueCodes = []
  const alt = starteDauerScan(c => alteCodes.push(c))
  await kurz()
  const neu = starteDauerScan(c => neueCodes.push(c))
  await kurz()
  p.starts[1]()            // neuer Scanner laeuft
  const stoppNeu = await neu
  p.starts[0]()            // alter Start kommt spaet zurueck
  const stoppAlt = await alt
  await stoppAlt()         // das alte Fenster ist laengst weg und raeumt auf
  assert.equal(html.contains('nativ-scanner-an'), true)
  assert.equal(p.stopps, 0)
  p.senden('barcodesScanned', { barcodes: [{ rawValue: 'STK:9' }] })
  assert.deepEqual(alteCodes, [])
  assert.deepEqual(neueCodes, ['STK:9'])
  await stoppNeu()
  assert.equal(html.contains('nativ-scanner-an'), false)
  assert.equal(p.stopps, 1)
})

test('altes Fenster startet spaet, neuer Scanner schon zu: alter Stopp schaltet die Kamera ab', async () => {
  const p = scannerAttrappe({ startHaengt: true })
  pluginErsetzen(p)
  const alt = starteDauerScan(() => {})
  await kurz()
  const neu = starteDauerScan(() => {})
  await kurz()
  p.starts[1]()
  await (await neu)()      // neuer Scanner wieder zu
  p.starts[0]()
  await (await alt)()
  assert.equal(html.contains('nativ-scanner-an'), false)
  assert.equal(p.stopps, 2)
})

test('scanError: Scan gestoppt, Seite sichtbar, onFehler mit Meldung', async () => {
  const p = scannerAttrappe()
  pluginErsetzen(p)
  const fehler = []
  const codes = []
  const stopp = await starteDauerScan(c => codes.push(c), m => fehler.push(m))
  p.senden('scanError', { message: 'Kamera weg' })
  await kurz()
  assert.deepEqual(fehler, ['Kamera weg'])
  assert.equal(html.contains('nativ-scanner-an'), false)
  assert.equal(p.stopps, 1)
  p.senden('barcodesScanned', { barcodes: [{ rawValue: 'STK:1' }] })
  assert.deepEqual(codes, [])
  await stopp()            // zweiter Stopp tut nichts
  assert.equal(p.stopps, 1)
})

test('Kundentablet: vordere Kamera nur auf Wunsch', async () => {
  const p = scannerAttrappe()
  const optionen = []
  p.BarcodeScanner.startScan = async o => { optionen.push(o) }
  pluginErsetzen(p)
  await (await starteDauerScan(() => {}))()
  await (await starteDauerScan(() => {}, null, { vorne: true }))()
  assert.deepEqual(optionen, [{ formats: ['QR_CODE'] }, { formats: ['QR_CODE'], lensFacing: 'FRONT' }])
})

test('kameraStand fragt nie nach', async () => {
  const p = scannerAttrappe()
  let gefragt = 0
  p.BarcodeScanner.requestPermissions = async () => { gefragt++; return { camera: 'granted' } }
  pluginErsetzen(p)
  for (const [roh, erwartet] of [['denied', 'denied'], ['prompt', 'prompt'], ['limited', 'granted'], ['granted', 'granted']]) {
    p.BarcodeScanner.checkPermissions = async () => ({ camera: roh })
    assert.equal(await kameraStand(), erwartet)
  }
  assert.equal(gefragt, 0)
})
