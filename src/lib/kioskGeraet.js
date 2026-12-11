import { istApp } from './plattform.js'

/**
 * Was das Kundentablet vom Geraet braucht: Bildschirm an lassen und die
 * Zurueck-Taste abfangen. Beide geben eine Aufraeum-Funktion zurueck.
 */

/**
 * Bildschirm an lassen (Screen Wake Lock). Das System nimmt die Sperre weg,
 * sobald die Seite unsichtbar wird; beim Zurueckkommen wird sie neu geholt.
 * stand(true|false): haelt sie? false heisst, der Laden muss die automatische
 * Sperre am Geraet selbst ausschalten (alter Browser, Stromsparmodus).
 */
export function haltWach(stand, nav = navigator, doc = document) {
  let sperre = null
  let aus = false
  async function holen() {
    if (aus || sperre || doc.visibilityState !== 'visible') return
    if (!nav.wakeLock?.request) { stand(false); return }
    try {
      const neu = await nav.wakeLock.request('screen')
      if (aus) { neu.release().catch(() => {}); return }
      sperre = neu
      neu.addEventListener('release', () => { if (sperre === neu) sperre = null })
      stand(true)
    } catch {
      if (!aus) stand(false)
    }
  }
  doc.addEventListener('visibilitychange', holen)
  // Auch ohne Wechsel nochmal: der Akku war leer, jetzt haengt das Kabel dran.
  const takt = setInterval(holen, 30_000)
  holen()
  return () => {
    aus = true
    clearInterval(takt)
    doc.removeEventListener('visibilitychange', holen)
    sperre?.release().catch(() => {})
    sperre = null
  }
}

/**
 * Zurueck-Taste und Wischgeste bleiben auf dem Tablet-Bildschirm.
 * Website: ein zweiter Eintrag derselben Adresse im Verlauf, der nach jedem
 * Zurueck wieder angelegt wird (der Zustand des Routers wird mitkopiert,
 * fuer ihn aendert sich nichts). Browser duerfen solche Eintraege
 * ueberspringen, wenn niemand den Bildschirm beruehrt hat - dann faengt
 * Login.jsx das Tablet ueber warKiosk() wieder ein.
 * App: solange jemand auf "backButton" horcht, tut Capacitor nichts.
 */
export function sperreZurueck(win = window) {
  const halten = () => {
    try { win.history.pushState(win.history.state, '', win.location.href) } catch { /* zu viele Eintraege */ }
  }
  halten()
  win.addEventListener('popstate', halten)
  let aus = false
  let horcher = null
  if (istApp()) {
    import('@capacitor/app')
        .then(({ App }) => App.addListener('backButton', () => {}))
        .then(h => { if (aus) h.remove(); else horcher = h })
        .catch(e => console.warn('App', 'backButton', e?.message))
  }
  return () => {
    aus = true
    win.removeEventListener('popstate', halten)
    horcher?.remove()
  }
}
