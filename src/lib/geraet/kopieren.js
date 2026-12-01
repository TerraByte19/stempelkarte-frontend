import { istApp } from '../plattform.js'

/**
 * In die Zwischenablage. Website: navigator.clipboard wie bisher. App:
 * Plugin, weil die WebView die Zwischenablage nicht immer freigibt. Wirft
 * bei Fehler - die Aufrufer haben dafuer schon ihren catch.
 */
export async function kopiere(text) {
  if (istApp()) {
    try {
      const { Clipboard } = await import('@capacitor/clipboard')
      await Clipboard.write({ string: String(text) })
    } catch (e) {
      // nur die Meldung: der Text kann ein Schluessel oder Zugangslink sein
      console.warn('Clipboard', 'schreiben', e?.message)
      throw e
    }
    return
  }
  await navigator.clipboard.writeText(text)
}
