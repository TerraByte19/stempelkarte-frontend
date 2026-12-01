import { istApp } from '../plattform.js'

/**
 * 'web' = im Browser oeffnen, 'system' = mailto:/tel: an das Telefon geben,
 * 'gesperrt' = alles andere (z. B. javascript:, data:, intent:). Erlaubt wird
 * nur, was ausdruecklich in der Liste steht.
 */
export function artDesLinks(url) {
  const s = String(url || '').trim()
  if (/^https?:/i.test(s)) return 'web'
  if (/^(mailto|tel):/i.test(s)) return 'system'
  return 'gesperrt'
}

/**
 * Link ausserhalb der App. Website: neuer Tab wie bisher. App: http(s) im
 * In-App-Browser (SFSafariViewController / Custom Tab), mailto:/tel: gibt
 * Capacitor an Mail- bzw. Telefon-App weiter, alles andere wird nicht
 * geoeffnet. Wirft nie: die Aufrufer sind Klicks ohne eigenen catch, ein
 * Fehler landet in der Konsole.
 */
export async function oeffneExtern(url) {
  if (!istApp()) {
    window.open(url, '_blank', 'noopener,noreferrer')
    return
  }
  const art = artDesLinks(url)
  if (art === 'web') {
    try {
      const { Browser } = await import('@capacitor/browser')
      await Browser.open({ url })
    } catch (e) {
      console.warn('Browser', 'oeffnen', e?.message)
    }
    return
  }
  if (art === 'gesperrt') {
    // Nur das Schema, nicht den ganzen Link (koennte Daten enthalten).
    console.warn('Browser', 'gesperrt', String(url || '').trim().split(':')[0].slice(0, 20))
    return
  }
  window.location.href = url
}
