import { istApp } from '../plattform.js'

/** Capacitor-Position in die Form von navigator.geolocation (nur was wir lesen). */
export function alsPosition(p) {
  return { coords: { latitude: p.coords.latitude, longitude: p.coords.longitude, accuracy: p.coords.accuracy } }
}

/** Gibt es hier einen Standort? App: immer (Plugin), Website: navigator.geolocation. */
export function ortVerfuegbar() {
  return istApp() || (typeof navigator !== 'undefined' && !!navigator.geolocation)
}

/**
 * Wie navigator.geolocation.getCurrentPosition(erfolg, fehler, optionen).
 * In der App ueber @capacitor/geolocation: sonst fragt iOS zweimal
 * ("Stampit Business" und "localhost" moechte deinen Standort verwenden).
 * fehler bekommt die Codes des Browsers: 1 verweigert, 2 kein Ort, 3 Zeit um.
 */
export function ortAbfragen(erfolg, fehler, optionen = {}) {
  if (!istApp()) {
    navigator.geolocation.getCurrentPosition(erfolg, fehler, optionen)
    return
  }
  import('@capacitor/geolocation').then(async ({ Geolocation }) => {
    let stand = await Geolocation.checkPermissions()
    if (stand.location !== 'granted') stand = await Geolocation.requestPermissions({ permissions: ['location'] })
    if (stand.location !== 'granted') return { fehler: { code: 1, message: 'verweigert' } }
    const pos = await Geolocation.getCurrentPosition({
      enableHighAccuracy: !!optionen.enableHighAccuracy,
      timeout: optionen.timeout ?? 10000,
      maximumAge: optionen.maximumAge ?? 0,
    })
    return { pos: alsPosition(pos) }
  }).then(
      // Rueckrufe erst hier und mit zwei Argumenten: wirft erfolg, darf
      // nicht zusaetzlich noch fehler laufen (der Browser tut das auch nicht).
      ergebnis => (ergebnis.pos ? erfolg(ergebnis.pos) : fehler?.(ergebnis.fehler)),
      e => {
        // z. B. Ortungsdienste am Geraet ganz aus oder Zeit abgelaufen
        console.warn('Geolocation', 'abfragen', e?.message)
        fehler?.({ code: fehlerCode(e), message: String(e?.message || e) })
      })
}

/**
 * Plugin-Fehler auf die Codes von GeolocationPositionError abbilden
 * (Codes laut README von @capacitor/geolocation 8).
 */
export function fehlerCode(e) {
  if (e?.code === 'OS-PLUG-GLOC-0010') return 3
  if (e?.code === 'OS-PLUG-GLOC-0003') return 1
  return 2
}

/** Erlaubnis in der App: 'granted' | 'denied' | 'prompt'. Website: null. */
export async function ortErlaubnisApp() {
  if (!istApp()) return null
  try {
    const { Geolocation } = await import('@capacitor/geolocation')
    const { location } = await Geolocation.checkPermissions()
    return location === 'granted' ? 'granted' : location === 'denied' ? 'denied' : 'prompt'
  } catch (e) {
    // ohne Status klaert die Abfrage selbst, woran wir sind (wie im Browser ohne Permissions-API)
    console.warn('Geolocation', 'erlaubnis', e?.message)
    return null
  }
}
