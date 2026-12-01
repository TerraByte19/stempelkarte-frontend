/**
 * Einrichtungs-Link eines Mitarbeiter-Geraets: /scanner-setup?token=…&label=…
 * leitet auf /login weiter (App.jsx), Login.jsx meldet das Geraet damit an.
 * Null, wenn kein Schluessel drinsteht oder er offensichtlich zu kurz ist.
 */
export function tokenAusLink(search) {
  const p = new URLSearchParams(search || '')
  const token = (p.get('token') || '').trim()
  if (token.length < 8) return null
  const label = (p.get('label') || '').trim()
  return { token, label: label || 'Scanner' }
}
