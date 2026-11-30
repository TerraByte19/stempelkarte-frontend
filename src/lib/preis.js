// Anzeige des Monatspreises (GET /api/shop/tarif). Gerechnet wird im
// Backend (service.Preis); hier wird nur aufbereitet.

export function euro(cent) {
  if (cent % 100 === 0) return `${cent / 100} €`
  return `${Math.floor(cent / 100)},${String(cent % 100).padStart(2, '0')} €`
}

/**
 * null, solange der Stand fehlt oder das Backend den Preis noch nicht
 * liefert. hoeherAb nur, wenn das Datum noch in der Zukunft liegt.
 */
export function preisZeile(stand, jetzt = new Date()) {
  if (!stand || !stand.preisArt) return null
  const grenze = stand.kartenGrenze ?? 200
  const karten = stand.karten ?? 0
  const heute = jetzt.toISOString().slice(0, 10)
  const hoeherAb = stand.preisHoeherAb && stand.preisHoeherAb > heute ? stand.preisHoeherAb : null
  return {
    art: stand.preisArt,
    betrag: stand.preisCent == null ? null : euro(stand.preisCent),
    karten,
    grenze,
    anteil: Math.min(1, Math.round((karten / grenze) * 1000) / 1000),
    hoeherAb,
    weitere: stand.weitereFilialen ?? 0,
  }
}

const GROSS_CENT = 4900

/**
 * Preis, der nach dem Test gilt (Text) oder null ohne Betrag. Ist das
 * Datum fuer den hoeheren Preis schon gesetzt, aber noch nicht erreicht
 * (KLEIN mit hoeherAb), gilt danach der grosse Preis.
 */
export function preisDanach(zeile) {
  if (!zeile || !zeile.betrag) return null
  if (zeile.art === 'KLEIN' && zeile.hoeherAb) return euro(GROSS_CENT)
  return zeile.betrag
}
