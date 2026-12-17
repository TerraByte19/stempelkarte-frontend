import { geraeteToken } from './tabLaden.js'

// Nach so langer Stille gilt eine Buchung als unklar. Grosszuegig, weil der
// Server nach einem Deploy kalt startet.
export const BUCHUNG_MS = 25_000
export const ABFRAGE_MS = 10_000

// Standardantwort von Spring ohne eigenen Text, z. B. wenn es die Route noch nicht gibt.
const OHNE_TEXT = /^(Bad Request|Unauthorized|Forbidden|Not Found|Method Not Allowed|Conflict|Gone|Unprocessable Entity|Internal Server Error)$/

/** Fehlertext des Servers fuer Menschen. Englische Standardwoerter wie "Not Found" zaehlen nicht: null. */
/**
 * 401: der Geraete-Zugang gilt nicht mehr (abgemeldet, geloescht). Dann nie
 * den Servertext zeigen, sondern sagen, dass das Geraet neu angemeldet werden muss.
 * 403 heisst etwas anderes (Rolle, Standort) und bleibt beim Servertext.
 */
export const geraetAbgemeldet = antwort => antwort?.status === 401

export function serverText(data) {
  const text = data?.error
  return typeof text === 'string' && text && !OHNE_TEXT.test(text) ? text : null
}

/**
 * Anfrage des Scanners an /api/guthaben (Zugang: X-Staff-Token). Wirft nie:
 *   { status, data }     Antwort; data null = kein lesbares JSON
 *   { status: 0 }        keine Antwort, der Server kann trotzdem gebucht haben
 *   { status: -1 }       gar nicht abgeschickt (anderer Laden in anderem Tab)
 * Den Unterschied braucht lib/guthabenVorgang.js: nur was abgeschickt wurde,
 * kann unklar sein.
 */
export async function guthabenAnfrage(pfad, {
  rumpf, timeoutMs = ABFRAGE_MS, holen = fetch, token = geraeteToken, basis = import.meta.env?.VITE_API_URL || 'http://localhost:8080',
} = {}) {
  let zugang
  try { zugang = token() } catch { return { status: -1, data: null } }
  const abbruch = new AbortController()
  const wecker = setTimeout(() => abbruch.abort(), timeoutMs)
  try {
    const res = await holen(basis + pfad, {
      method: rumpf ? 'POST' : 'GET',
      headers: { 'X-Staff-Token': zugang, ...(rumpf ? { 'Content-Type': 'application/json' } : {}) },
      ...(rumpf ? { body: JSON.stringify(rumpf) } : {}),
      signal: abbruch.signal,
    })
    // Bricht die Verbindung mitten in der Antwort ab, ist sie nicht lesbar.
    const data = await res.json().catch(() => null)
    return { status: res.status, data: data && typeof data === 'object' ? data : null }
  } catch {
    return { status: 0, data: null }
  } finally {
    clearTimeout(wecker)
  }
}
