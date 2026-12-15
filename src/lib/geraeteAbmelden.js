/**
 * "Alle Geraete abmelden" (POST /api/shop/team/abmelden): jedes Geraet
 * bekommt einen neuen Schluessel, der alte gilt sofort nicht mehr. Reine
 * Logik ohne React.
 */

/**
 * 'fertig' | 'unklar' | 'abgelehnt'. neu = Liste danach, null = nicht geladen.
 * Geht die Antwort verloren, verraet es die Liste: steht keiner der alten
 * Schluessel mehr drin, hat es geklappt.
 */
export function abmeldenAusgang({ status, data }, alt, neu) {
  if (status === 200 && Number.isSafeInteger(data?.abgemeldet)) return 'fertig'
  if (status >= 400 && status < 500 && status !== 408) return 'abgelehnt'
  if (!Array.isArray(neu) || neu.length === 0) return 'unklar'
  const alte = new Set(alt.map(z => z.token))
  return neu.some(z => alte.has(z.token)) ? 'unklar' : 'fertig'
}

/**
 * Neuer Schluessel fuer den Scanner in diesem Browser. Der Inhaber ist hier
 * angemeldet, der Login gaebe ihm denselben Zugang. Name, Rolle und Filiale
 * bleiben beim Abmelden gleich, daran ist das Geraet zu erkennen. null = der
 * gemerkte Zugang gehoert nicht zu dieser Liste, dann bleibt er, wie er ist.
 */
export function eigenerZugang(alt, neu, gemerkt) {
  const ich = gemerkt && alt.find(z => z.token === gemerkt)
  if (!ich || !Array.isArray(neu) || neu.some(z => z.token === gemerkt)) return null
  return neu.find(z => z.token && z.label === ich.label && z.rolle === ich.rolle && z.ortId === ich.ortId)?.token ?? null
}
