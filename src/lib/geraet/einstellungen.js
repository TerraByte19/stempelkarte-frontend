import { istApp } from '../plattform.js'

/**
 * Oeffnet die Einstellungen DIESER App (Kamera, Standort). Ueber das
 * ML-Kit-Plugin, weil es das auf iOS und Android kann; ein eigenes Plugin
 * nur dafuer lohnt nicht.
 */
export async function einstellungenOeffnen() {
  if (!istApp()) return
  try {
    const { BarcodeScanner } = await import('@capacitor-mlkit/barcode-scanning')
    await BarcodeScanner.openSettings()
  } catch (e) {
    // Knopf bleibt ohne Wirkung; die Schritte darueber gehen auch von Hand
    console.warn('BarcodeScanner', 'openSettings', e?.message)
  }
}
