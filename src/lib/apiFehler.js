// Wann der Fehler einer API-Anfrage zum Ausloggen fuehrt. Reine Logik ohne
// axios, damit node --test sie prueft (api.js nutzt sie im Interceptor).

/**
 * Anfrage-Option fuer Nebensachen wie den Mitteilungs-Balken: ein Fehler
 * (403 von einem aelteren Backend ohne Endpunkt, 404, Netz) wird still
 * geschluckt und loggt NICHT aus. Ist das Login wirklich abgelaufen,
 * merkt das die eigentliche Seite mit ihren eigenen Anfragen.
 */
export const STILL_BEI_FEHLER = { stillBeiFehler: true }

/** true = Token wegwerfen und zum Login. Nur bei 401/403 und nicht beim Login selbst. */
export function sollAbmelden(error) {
  const status = error?.response?.status
  if (status !== 401 && status !== 403) return false
  // Login/Register: 401 heisst falsches Passwort, nicht "Sitzung vorbei".
  if (error.config?.url?.includes('/api/auth/')) return false
  if (error.config?.stillBeiFehler) return false
  return true
}
