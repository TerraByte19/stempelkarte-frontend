/**
 * Schalter "Darf Prämien einlösen" je Zugang (Team-Einstellungen, Backend
 * StaffToken.einloesenErlaubt). Mitarbeiter duerfen immer einloesen, dort
 * gibt es keinen Schalter. Aushilfe, Tablet (KIOSK) und Scan-Display
 * (ANZEIGE) standardmaessig nicht.
 */
const MIT_SCHALTER = ['AUSHILFE', 'KIOSK', 'ANZEIGE']

/** Hat diese Rolle den Schalter? */
export function hatEinloesenSchalter(rolle) {
  return MIT_SCHALTER.includes(rolle)
}

/** Einzeiliger Hinweis unter dem Schalter (i18n-Schluessel), null ohne Schalter. */
export function einloesenHinweis(rolle) {
  if (!hatEinloesenSchalter(rolle)) return null
  return rolle === 'AUSHILFE' ? 'team_einloesen_hint_aushilfe' : 'team_einloesen_hint_selbst'
}

/**
 * Body fuer POST /api/shop/team: einloesenErlaubt nur bei Rollen mit
 * Schalter - sonst bliebe ein Haken von einer vorher gewaehlten Rolle haengen.
 */
export function neuerZugang(label, rolle, ortId, einloesen) {
  const body = { label: label.trim(), rolle, ortId }
  if (hatEinloesenSchalter(rolle)) body.einloesenErlaubt = einloesen === true
  return body
}
