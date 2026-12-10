/**
 * Kartenarten, die Laeden gerade neu anlegen koennen. Stampit bietet vorerst
 * nur Stempelkarten an.
 *
 * Wieder einschalten: 'POINTS', 'MEMBER' oder 'PACKAGE' hier ergaenzen, dann
 * stehen die Typ-Knoepfe in Karten.jsx wieder da. Die Werbetexte
 * (lp_price_f_typen, Landing/branchen.json) dann ebenfalls anpassen.
 *
 * Bestehende Karten anderer Arten haengen nicht daran: sie werden weiter
 * angezeigt, bearbeitet und gescannt.
 */
export const ANGEBOTENE_KARTENARTEN = ['STAMP']

/** Aelteres Backend ohne "type": dann ist es eine Stempelkarte. */
export function wirdAngeboten(typ) {
  return ANGEBOTENE_KARTENARTEN.includes(typ ?? 'STAMP')
}
