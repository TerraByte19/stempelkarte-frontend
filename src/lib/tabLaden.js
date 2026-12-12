import { kontoAusToken } from './rolle.js'

/**
 * Alle Tabs eines Browsers teilen sich einen Login (localStorage). Oeffnet
 * ein anderer Tab einen anderen Laden (zweiter Login oder "Laden oeffnen" im
 * Admin-Panel), zeigt dieser Tab weiter Laden A, seine Anfragen gingen aber
 * mit dem Token von Laden B raus - und speicherten dort.
 *
 * Deshalb merkt sich der Tab, fuer welchen Login er geladen wurde
 * (tabBinden, aus TabWaechter). Vor jeder Anfrage wird verglichen: api.js
 * fuer /api/shop und /api/filiale, geraeteToken() fuer Scanner und Kiosk.
 * Passt es nicht, geht nichts raus und TabWaechter zeigt die Meldung.
 *
 * Eine zweite Pruefung im Backend braucht es nicht: der Laden steht im
 * Token, und verglichen wird genau das Token, das mitgeschickt wird.
 *
 * Nur in den Tabs der Website moeglich; die App hat eine einzige WebView.
 */
export const TAB_EREIGNIS = 'stampit:anderer-laden'

// { konto, geraet, name } oder null = zeigt noch keinen Laden (Login, Werbeseite).
let tab = null

function lesen(speicher, key) {
  try {
    const wert = speicher.getItem(key)
    return wert && wert !== 'undefined' && wert !== 'null' ? wert : null
  } catch { return null }
}

/** "Laden" oder "Kette, Filiale" - nur fuer die Meldung. */
function ladenName(speicher) {
  try {
    const shop = JSON.parse(lesen(speicher, 'shop') || '{}')
    return [shop.name, shop.ortLabel].filter(Boolean).join(', ')
  } catch { return '' }
}

function jetzt(speicher) {
  return {
    konto: kontoAusToken(lesen(speicher, 'token')),
    geraet: lesen(speicher, 'staffToken'),
    name: ladenName(speicher),
  }
}

/** Beim ersten Zeigen eines Ladens. Danach bleibt der Tab dabei, bis tabLoesen(). */
export function tabBinden(speicher = localStorage) {
  if (tab) return
  const stand = jetzt(speicher)
  if (stand.konto || stand.geraet) tab = stand
}

/** Anmeldeseite: hier ist kein Laden mehr zu sehen, der naechste Login zaehlt neu. */
export function tabLoesen() { tab = null }

/**
 * 'gleich' | 'fremd' | 'leer' (abgemeldet).
 *
 * Mit Login auf beiden Seiten zaehlt nur das Konto: ein neues Token
 * desselben Ladens oder ein anderer Scanner-Zugang darin ist kein Wechsel.
 * Sonst (Mitarbeiter-Geraet, kein Login) gibt es nur den Scanner-Zugang zu
 * vergleichen. 'leer' wird nicht aufgehalten: ohne Anmeldung lehnt der
 * Server ab, und api.js fuehrt wie immer zum Login.
 */
export function tabLage(speicher = localStorage) {
  if (!tab) return 'gleich'
  const stand = jetzt(speicher)
  if (tab.konto && stand.konto) return tab.konto === stand.konto ? 'gleich' : 'fremd'
  if (!stand.geraet) return 'leer'
  return tab.geraet === stand.geraet ? 'gleich' : 'fremd'
}

/** { alt, neu } fuer die Meldung. null, wenn ein Name fehlt oder beide gleich heissen. */
export function tabNamen(speicher = localStorage) {
  const neu = jetzt(speicher)
  if (!tab?.konto || !neu.konto || !tab.name || !neu.name || tab.name === neu.name) return null
  return { alt: tab.name, neu: neu.name }
}

/** true = dieser Tab gehoert zu einem anderen Laden. Holt dann auch die Meldung hervor. */
export function tabFremd(speicher = localStorage) {
  if (tabLage(speicher) !== 'fremd') return false
  if (typeof window !== 'undefined') window.dispatchEvent(new Event(TAB_EREIGNIS))
  return true
}

/** Nur diese Anfragen haengen am Login des Ladens (Rollen SHOP und FILIALE im Backend). */
export function brauchtLaden(url) {
  return /^\/api\/(shop|filiale)(\/|$)/.test(url || '')
}

function andererLaden() {
  const e = new Error('In einem anderen Tab ist ein anderer Laden offen')
  e.code = 'ANDERER_LADEN'
  return e
}

/** Fuer api.js: wirft, wenn die Anfrage beim falschen Laden landen wuerde. */
export function pruefeAnfrage(url, speicher = localStorage) {
  if (brauchtLaden(url) && tabFremd(speicher)) throw andererLaden()
}

/**
 * Scanner-Zugang fuer X-Staff-Token. Scanner und Kiosk holen ihn direkt vor
 * jeder Anfrage hier statt aus localStorage. Wirft wie pruefeAnfrage.
 */
export function geraeteToken(speicher = localStorage) {
  if (tabFremd(speicher)) throw andererLaden()
  return speicher.getItem('staffToken')
}
