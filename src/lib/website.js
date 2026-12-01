// Feste Adresse der Website. Links, die ein ANDERES Geraet oeffnet
// (Einrichtungs-Link und QR fuer Mitarbeiter-Geraete), duerfen nicht auf
// window.location.origin zeigen: in der App ist das capacitor://localhost
// bzw. https://localhost. Die App baut mit VITE_WEBSITE_URL (.env.app);
// die Website hat sie nicht und bleibt bei ihrer eigenen Adresse.
const AUS_ENV = (import.meta.env?.VITE_WEBSITE_URL || '').trim()
const RUECKFALL = 'https://www.stampit-app.de'

export function websiteUrl(env = AUS_ENV, origin = globalThis.location?.origin || '') {
  let basis = (env || '').trim()
  if (!basis) basis = /^https?:\/\//.test(origin) ? origin : RUECKFALL
  return basis.endsWith('/') ? basis.slice(0, -1) : basis
}

/** Link, mit dem ein Mitarbeiter-Geraet eingerichtet wird (Login liest token und label). */
export function einrichtungsLink(token, label, basis = websiteUrl()) {
  const params = new URLSearchParams({ token, label: label || 'Scanner' })
  return `${basis}/scanner-setup?${params.toString()}`
}
