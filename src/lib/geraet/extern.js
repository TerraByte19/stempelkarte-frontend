import { istApp } from '../plattform.js'

/** 'web' = im Browser oeffnen, 'system' = mailto:/tel: an das Telefon geben. */
export function artDesLinks(url) {
  return /^https?:/i.test(String(url || '')) ? 'web' : 'system'
}

/**
 * Link ausserhalb der App. Website: neuer Tab wie bisher. App: http(s) im
 * In-App-Browser (SFSafariViewController / Custom Tab), mailto:/tel: gibt
 * Capacitor an Mail- bzw. Telefon-App weiter. Wirft nie: die Aufrufer sind
 * Klicks ohne eigenen catch, ein Fehler landet in der Konsole.
 */
export async function oeffneExtern(url) {
  if (!istApp()) {
    window.open(url, '_blank', 'noopener,noreferrer')
    return
  }
  if (artDesLinks(url) === 'web') {
    try {
      const { Browser } = await import('@capacitor/browser')
      await Browser.open({ url })
    } catch (e) {
      console.warn('Browser', 'oeffnen', e?.message)
    }
    return
  }
  window.location.href = url
}
