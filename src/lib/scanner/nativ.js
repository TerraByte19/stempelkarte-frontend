/**
 * Scanner der Laden-App mit ML Kit. Die Kamera liegt HINTER der WebView:
 * waehrend des Scans wird die Seite durchsichtig (Klasse am <html>, CSS in
 * index.css), nur NativScanner bleibt sichtbar. Auf der Website wird das
 * nie aufgerufen (html5-qrcode wie bisher).
 *
 * Kein doppeltes Vibrieren: startScan() piept und vibriert selbst nicht
 * (geprueft im Plugin 8.2.2, iOS und Android). Das Vibrieren beim Treffer
 * kommt allein von vibriere('treffer') in Scanner.jsx.
 */
const KLASSE = 'nativ-scanner-an'

/** Text des ersten Codes aus einem Ereignis des Plugins, sonst null. */
export function ersterCode(ereignis) {
  const b = ereignis?.barcode ?? ereignis?.barcodes?.[0]
  const text = b?.rawValue ?? b?.displayValue
  return typeof text === 'string' && text.length > 0 ? text : null
}

function plugin() {
  return import('@capacitor-mlkit/barcode-scanning')
}

/** Kamera-Erlaubnis; fragt einmal nach, wenn noch nicht entschieden. */
export async function kameraErlauben() {
  const { BarcodeScanner } = await plugin()
  let { camera } = await BarcodeScanner.checkPermissions()
  if (camera !== 'granted' && camera !== 'limited' && camera !== 'denied') {
    ({ camera } = await BarcodeScanner.requestPermissions())
  }
  if (camera === 'granted' || camera === 'limited') return 'granted'
  return camera === 'denied' ? 'denied' : 'prompt'
}

/**
 * Kamera an, jeder erkannte QR geht an onCode. Rueckgabe: stopp().
 * Das Plugin meldet einen Code in jedem Bild, solange er zu sehen ist:
 * die Aufrufer sperren selbst (scanningRef) oder schliessen den Scanner.
 * Ereignis 'barcodesScanned' (Liste), weil die .d.ts von 8.2.2 nur dieses
 * fuer addListener kennt.
 */
export async function starteDauerScan(onCode) {
  const { BarcodeScanner, BarcodeFormat } = await plugin()
  document.documentElement.classList.add(KLASSE)
  let aus = false
  const horcher = await BarcodeScanner.addListener('barcodesScanned', e => {
    const code = ersterCode(e)
    if (code && !aus) onCode(code)
  })
  try {
    await BarcodeScanner.startScan({ formats: [BarcodeFormat.QrCode] })
  } catch (e) {
    aus = true
    document.documentElement.classList.remove(KLASSE)
    await horcher.remove().catch(() => {})
    throw e
  }
  return async function stopp() {
    if (aus) return
    aus = true
    document.documentElement.classList.remove(KLASSE)
    await horcher.remove().catch(() => {})
    await BarcodeScanner.stopScan().catch(() => {})
  }
}
