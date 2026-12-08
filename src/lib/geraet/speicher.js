import { istApp } from '../plattform.js'

/**
 * Anmeldedaten des Geraets. Die Seiten lesen weiter synchron aus
 * localStorage. In der App wird jede Aenderung zusaetzlich in den
 * Preferences (UserDefaults/SharedPreferences) gesichert: iOS raeumt den
 * Speicher der WebView auf, wenn das Handy knapp wird - ein
 * Mitarbeiter-Geraet waere dann ploetzlich abgemeldet. main.jsx holt die
 * Werte vor dem ersten Rendern zurueck.
 */
export const SCHLUESSEL = ['token', 'shop', 'staffToken', 'staffTokenLabel']

// So lange wartet vergessen() hoechstens auf die Preferences. Haengt die
// Bruecke, darf das Abmelden nicht stehen bleiben.
export const VERGESSEN_MS = 1500

/**
 * Nie das Plugin selbst aus einem Promise liefern: Capacitor-Plugins sind
 * ein Proxy, der fuer JEDE Eigenschaft eine Methode hergibt, auch fuer
 * "then". Promise.resolve(plugin) haelt es dann fuer ein Promise, ruft ein
 * natives "then" auf, das es nicht gibt, und wird nie erfuellt (Sicherung
 * fehlte, Start und Abmelden warteten immer VERGESSEN_MS). Darum ein
 * schlichtes Objekt mit genau den Methoden, die hier gebraucht werden.
 */
export function ablageAus(plugin) {
  return {
    get: o => plugin.get(o),
    set: o => plugin.set(o),
    remove: o => plugin.remove(o),
  }
}

const echteAblage = () => import('@capacitor/preferences').then(m => ablageAus(m.Preferences))
let ablage = echteAblage

/**
 * Nur fuer Tests: Attrappe statt @capacitor/preferences (null = echtes
 * Plugin). Geht durch dieselbe Huelle wie das echte Plugin.
 */
export function ablageErsetzen(attrappe) {
  ablage = attrappe ? () => Promise.resolve().then(() => ablageAus(attrappe)) : echteAblage
}

// Nur Schluessel und Fehlertext, nie den Wert: das waere ein Token.
function warnen(key, e) {
  console.warn('Preferences', key, e?.message)
}

export function merken(key, wert) {
  try { localStorage.setItem(key, wert) } catch { /* privat oder voll */ }
  if (istApp() && SCHLUESSEL.includes(key)) {
    ablage().then(p => p.set({ key, value: String(wert) })).catch(e => warnen(key, e))
  }
}

/**
 * Loescht sofort aus localStorage. Das Promise ist erfuellt, wenn auch die
 * Preferences fertig sind (hoechstens VERGESSEN_MS). Wer danach die Seite
 * verlaesst (window.location), wartet darauf: sonst bricht der Seitenwechsel
 * das Loeschen ab und ein abgemeldetes Konto kommt nach dem naechsten
 * Aufraeumen der WebView wieder. Auf der Website sofort erfuellt.
 */
export function vergessen(...keys) {
  const offen = []
  for (const key of keys) {
    try { localStorage.removeItem(key) } catch { /* egal */ }
    if (istApp() && SCHLUESSEL.includes(key)) {
      offen.push(ablage().then(p => p.remove({ key })).catch(e => warnen(key, e)))
    }
  }
  if (offen.length === 0) return Promise.resolve()
  let uhr
  const frist = new Promise(resolve => { uhr = setTimeout(resolve, VERGESSEN_MS) })
  return Promise.race([Promise.all(offen), frist]).then(() => clearTimeout(uhr))
}

/**
 * Vor dem ersten Rendern. Auf der Website sofort fertig.
 * iOS raeumt den Speicher der WebView als Ganzes auf. Steht also noch
 * irgendein Schluessel in localStorage, gab es kein Aufraeumen, und es wird
 * nichts zurueckgeholt - sonst koennten Reste zweier Konten zusammenkommen
 * (Token von Laden B, Scanner-Zugang von Laden A).
 */
export async function wiederherstellen() {
  if (!istApp()) return
  // Haengt die Bruecke, bliebe der Startbildschirm weiss. Nach VERGESSEN_MS
  // wird ohne Sicherung gerendert; was danach noch kommt, wird verworfen
  // (sonst koennte es eine inzwischen neue Anmeldung ueberschreiben).
  let vorbei = false
  let uhr
  const frist = new Promise(resolve => {
    uhr = setTimeout(() => {
      vorbei = true
      console.warn('Preferences', 'wiederherstellen', `keine Antwort nach ${VERGESSEN_MS} ms, Start ohne Sicherung`)
      resolve()
    }, VERGESSEN_MS)
  })
  const holen = (async () => {
    try {
      if (SCHLUESSEL.some(key => localStorage.getItem(key) != null)) return
      const p = await ablage()
      const werte = await Promise.all(SCHLUESSEL.map(key =>
        Promise.resolve().then(() => p.get({ key })).catch(e => { warnen(key, e); return null })))
      if (vorbei) return
      werte.forEach((w, i) => {
        if (w?.value != null) localStorage.setItem(SCHLUESSEL[i], w.value)
      })
    } catch (e) {
      // ohne Sicherung: wie die Website
      warnen('wiederherstellen', e)
    }
  })()
  await Promise.race([holen, frist])
  clearTimeout(uhr)
}
