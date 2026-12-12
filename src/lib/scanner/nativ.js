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

const echtesPlugin = () => import('@capacitor-mlkit/barcode-scanning')
let plugin = echtesPlugin

/** Nur fuer Tests: Attrappe { BarcodeScanner, BarcodeFormat } (null = echtes Plugin). */
export function pluginErsetzen(attrappe) {
  plugin = attrappe ? () => Promise.resolve(attrappe) : echtesPlugin
}

// Nummer der juengsten Sitzung, die noch laeuft (null = keine). Laeuft eine
// neuere, darf eine alte weder die Klasse am <html> entfernen noch die Kamera
// stoppen noch Codes melden: ein altes Fenster, dessen Start oder Stopp spaet
// zurueckkommt, wuerde sonst den neuen Scanner abschalten.
let zaehler = 0
let aktuelle = null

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

/** Nur nachsehen, nie fragen (Kundentablet): 'granted' | 'denied' | 'prompt'. */
export async function kameraStand() {
  const { BarcodeScanner } = await plugin()
  const { camera } = await BarcodeScanner.checkPermissions()
  return camera === 'limited' ? 'granted' : camera
}

/**
 * Kamera an, jeder erkannte QR geht an onCode. Rueckgabe: stopp().
 * Das Plugin meldet einen Code in jedem Bild, solange er zu sehen ist:
 * die Aufrufer sperren selbst (scanningRef) oder schliessen den Scanner.
 * Ereignis 'barcodesScanned' (Liste), weil die .d.ts von 8.2.2 nur dieses
 * fuer addListener kennt.
 *
 * onFehler(meldung): das Plugin meldet 'scanError' waehrend des Scans. Der
 * Scan ist dann schon gestoppt (Seite wieder sichtbar), bevor onFehler kommt.
 *
 * vorne: vordere Kamera (Kundentablet), sonst wie immer die hintere.
 *
 * Die Seite wird erst durchsichtig, wenn die Horcher stehen; scheitert
 * irgendein Schritt, wird sie im catch wieder sichtbar.
 */
export async function starteDauerScan(onCode, onFehler, { vorne = false } = {}) {
  const { BarcodeScanner, BarcodeFormat } = await plugin()
  const meine = ++zaehler
  aktuelle = meine
  const html = document.documentElement
  const horcher = []
  let aus = false

  async function beenden(kameraStoppen) {
    if (aus) return
    aus = true
    // synchron entscheiden, bevor ein await einen neueren Start durchlaesst
    const neuererLaeuft = aktuelle !== null && aktuelle !== meine
    if (!neuererLaeuft) {
      aktuelle = null
      html.classList.remove(KLASSE)
    }
    await Promise.all(horcher.map(h => h.remove().catch(() => {})))
    if (!neuererLaeuft && kameraStoppen) await BarcodeScanner.stopScan().catch(() => {})
  }
  const aktiv = () => !aus && aktuelle === meine

  try {
    horcher.push(await BarcodeScanner.addListener('barcodesScanned', e => {
      const code = ersterCode(e)
      if (code && aktiv()) onCode(code)
    }))
    horcher.push(await BarcodeScanner.addListener('scanError', e => {
      if (!aktiv()) return
      beenden(true).finally(() => onFehler?.(e?.message || 'scanError'))
    }))
    if (aktuelle !== meine) throw new Error('von neuerem Scanner abgeloest')
    html.classList.add(KLASSE)
    await BarcodeScanner.startScan({ formats: [BarcodeFormat.QrCode], ...(vorne && { lensFacing: 'FRONT' }) })
  } catch (e) {
    await beenden(false)
    throw e
  }
  return () => beenden(true)
}
