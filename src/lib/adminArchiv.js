// Archiv im Admin-Panel: ein archivierter Laden verschwindet aus allen Listen
// und Zahlen des Admin-Panels und steht nur noch unter "Archiviert". Am Laden
// selbst aendert sich nichts (Login, Stempeln, Wallet, Zahlung laufen weiter).
// Gespeichert ist das im Backend (Shop.archiviertAm); /api/admin/shops liefert
// archivierte gar nicht erst, /api/admin/shops/archiviert nur sie.

/**
 * Antwort von GET /api/admin/shops/archiviert lesen.
 * 404 oder 405 heisst fast immer: das Backend kennt das Archiv noch nicht
 * (Deploy laeuft noch). 405, weil der alte Server "/shops/archiviert" als
 * "/shops/{id}" liest und dort kein GET hat. Das ist kein Fehler im Panel
 * und wird auch so gesagt.
 */
export function archivAusAntwort(status, data) {
  if (status === 404 || status === 405) {
    return { liste: [], fehler: `Der Server kennt das Archiv noch nicht (${status}). Das Backend-Deploy ist noch nicht durch.` }
  }
  if (status < 200 || status >= 300) {
    return { liste: [], fehler: `Archiv konnte nicht geladen werden (Fehler ${status}).` }
  }
  return { liste: Array.isArray(data) ? data : [], fehler: '' }
}

/** Sicherheitsnetz: sollte ein Server archivierte doch mitschicken, fliegen sie hier raus. */
export function ohneArchivierte(shops) {
  return Array.isArray(shops) ? shops.filter(s => !s?.archiviertAm) : []
}

/** "03.12.2026" aus einem ISO-Zeitpunkt; leer, wenn keiner da ist. */
export function archivDatum(iso) {
  if (!iso) return ''
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  return d.toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'Europe/Berlin' })
}

/** Rueckfrage vor dem Archivieren: sagt, was passiert und was nicht. */
export function archivFrage(shop) {
  return `Laden "${shop?.name ?? ''}" archivieren?\n\n`
    + '- Er verschwindet aus allen Listen und Zahlen im Admin-Panel und steht nur noch unter „Archiviert“.\n'
    + '- Am Laden ändert sich nichts: Login, Stempeln, Wallet und Zahlung laufen normal weiter.\n'
    + '- Die automatische Löschung nach Vertragsende gilt weiter.\n'
    + '- Unter „Archiviert“ jederzeit zurückholen.'
}
