// Anzeige des Monatspreises (GET /api/shop/tarif). Gerechnet wird im
// Backend (service.Preis); hier wird nur aufbereitet.

export function euro(cent) {
  if (cent % 100 === 0) return `${cent / 100} €`
  return `${Math.floor(cent / 100)},${String(cent % 100).padStart(2, '0')} €`
}

/**
 * "49 €" in einem Text mit festem Leerzeichen: auf schmalen Handys rutschte
 * das Eurozeichen sonst allein in die naechste Zeile.
 */
export function betragZusammen(text) {
  return String(text).replace(/(\d) €/g, '$1\u00a0€')
}

/**
 * null, solange der Stand fehlt oder das Backend den Preis noch nicht
 * liefert. betrag ist null bei "auf Anfrage".
 */
export function preisZeile(stand) {
  if (!stand || !stand.preisArt) return null
  return {
    art: stand.preisArt,
    betrag: stand.preisCent == null ? null : euro(stand.preisCent),
    weitere: stand.weitereFilialen ?? 0,
  }
}
