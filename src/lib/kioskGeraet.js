import { appPlattform, istApp } from './plattform.js'

/**
 * Was das Kundentablet vom Geraet braucht: Bildschirm an lassen und die
 * Zurueck-Taste abfangen. Beide geben eine Aufraeum-Funktion zurueck.
 */

let bildschirm = null

/**
 * Eigenes kleines Plugin der iOS-App (BildschirmPlugin.swift). Wirft bei
 * App-Versionen, die es noch nicht haben.
 */
async function iosWach(an) {
  const { registerPlugin } = await import('@capacitor/core')
  bildschirm ??= registerPlugin('Bildschirm')
  await bildschirm.wachHalten({ an })
}

/**
 * Bildschirm an lassen (Screen Wake Lock). Das System nimmt die Sperre weg,
 * sobald die Seite unsichtbar wird; beim Zurueckkommen wird sie neu geholt.
 * Android-App: geht genauso, auch ohne Beruehrung (geprueft im Emulator mit
 * WebView 113); dort haelt ausserdem die laufende Kamera den Bildschirm an.
 * Safari gibt sie nur direkt nach einer Beruehrung her (WebKit, WakeLock.cpp):
 * nach einem Neuladen klappt der erste Versuch nicht, deshalb zusaetzlich bei
 * jedem Antippen. In der iOS-App beruehrt evtl. lange niemand die Seite, dort
 * haelt die native Seite den Bildschirm an.
 * stand(true|false): haelt sie? false heisst, der Laden muss die automatische
 * Sperre am Geraet selbst ausschalten (alter Browser, Stromsparmodus).
 */
export function haltWach(stand, nav = navigator, doc = document, nativ = appPlattform() === 'ios' ? iosWach : null) {
  let sperre = null
  let aus = false
  let laeuft = false
  async function holen() {
    if (aus || laeuft || sperre || doc.visibilityState !== 'visible') return
    laeuft = true
    try {
      if (nativ) {
        try {
          await nativ(true)
          if (!aus) stand(true)
          return
        } catch { nativ = null /* alte App-Version: wie im Browser */ }
      }
      if (aus) return
      if (!nav.wakeLock?.request) { stand(false); return }
      const neu = await nav.wakeLock.request('screen')
      if (aus) { neu.release().catch(() => {}); return }
      sperre = neu
      neu.addEventListener('release', () => { if (sperre === neu) sperre = null })
      stand(true)
    } catch {
      if (!aus) stand(false)
    } finally {
      laeuft = false
    }
  }
  doc.addEventListener('visibilitychange', holen)
  doc.addEventListener('pointerup', holen)
  // Auch ohne Wechsel nochmal: der Akku war leer, jetzt haengt das Kabel dran.
  const takt = setInterval(holen, 30_000)
  holen()
  return () => {
    aus = true
    clearInterval(takt)
    doc.removeEventListener('visibilitychange', holen)
    doc.removeEventListener('pointerup', holen)
    nativ?.(false).catch(() => {})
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
