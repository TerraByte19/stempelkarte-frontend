// Offline-Anzeige der App: ein Aufruf kam gar nicht beim Server an.
export const OFFLINE_EREIGNIS = 'stampit:offline'

export function istNetzFehler(error) {
  if (!error || error.response) return false
  return error.code === 'ERR_NETWORK' || error.message === 'Network Error'
}

// Ab so vielen Netzfehlern innerhalb des Fensters kommt die Anzeige, auch
// wenn der Browser sich fuer online haelt.
export const NETZFEHLER_GRENZE = 2
export const NETZFEHLER_FENSTER_MS = 10_000

/**
 * Entscheidet, ob ein Netzfehler die Vollbild-Anzeige ausloest. Ein
 * einzelner reicht nicht, solange navigator.onLine true ist: ein 502 ohne
 * CORS-Kopfzeilen waehrend eines Render-Deploys sieht genauso aus. Erst
 * NETZFEHLER_GRENZE Fehler innerhalb von NETZFEHLER_FENSTER_MS. Meldet der
 * Browser offline, sofort.
 */
export function netzfehlerZaehler({ grenze = NETZFEHLER_GRENZE, fensterMs = NETZFEHLER_FENSTER_MS } = {}) {
  let zeiten = []
  return {
    /** true = Anzeige zeigen. */
    fehler(jetzt, online) {
      if (online === false) return true
      zeiten = zeiten.filter(z => jetzt - z < fensterMs)
      zeiten.push(jetzt)
      return zeiten.length >= grenze
    },
    zuruecksetzen() { zeiten = [] },
  }
}

/**
 * "Erneut versuchen": haelt sich der Browser fuer online, nur die Anzeige
 * weg (Eingaben auf der Seite bleiben, der naechste Aufruf entscheidet neu).
 * Sonst als Rueckfall neu laden; die Seiten liegen im App-Paket.
 */
export function nachErneutVersuchen(online) {
  return online === true ? 'ausblenden' : 'neu_laden'
}

/**
 * Vollbild "Stampit Business braucht Internet" ist fuers Personal. Auf dem
 * Kundentablet legte es sich 6 s ueber das Kiosk-Ergebnis (Kiosk-Test 12.12.);
 * dort zeigt KioskOffline einen kleinen Hinweis fuer Kunden.
 */
export function personalAnzeigeZeigen(offline, kiosk) {
  return offline === true && !kiosk
}

/** Kundentablet: Hinweis an, solange der Browser offline meldet (online/offline-Ereignisse). */
export function kioskOfflineStart(online) {
  return online === false
}
