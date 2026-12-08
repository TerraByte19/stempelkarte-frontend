import { PREIS_PFADE } from './adressen.js'

// Was die Laden-App anders macht als die Website. Reine Regeln, damit
// node --test sie pruefen kann; App.jsx fragt hier nach.

/**
 * Seiten, die es nur auf der Website gibt: Werbung (Apple 4.2), Admin,
 * Testseiten, Rueckkehr von Stripe, Preis-Adressen und die Selbst-Anmeldung
 * (nennt den Gratis-Monat, Apple 3.1.1). /drucken druckt ueber
 * window.print(), das es in der App nicht gibt. Impressum,
 * Datenschutz und AGB oeffnet die App im System-Browser, deshalb stehen sie
 * hier auch.
 */
export const NUR_WEB = ['/demo', '/branchen', '/tools', '/admin', '/scanner-test',
  '/vertrauen', '/avv', '/impressum', '/datenschutz', '/konto-loeschen', '/agb',
  '/zahlung', '/anmelden', '/anmeldung', '/drucken', ...PREIS_PFADE]

export function nurWeb(pfad) {
  return NUR_WEB.some(p => pfad === p || pfad.startsWith(p + '/'))
}

/**
 * Was auf "/" kommt. In der App ausgeloggt immer der Login, nie die
 * Werbeseite; sonst wie bisher (installierte PWA ebenfalls Login).
 */
export function startZiel({ token, staffToken, filiale, app, standalone }) {
  const geraet = !token && staffToken && staffToken !== 'undefined' && staffToken !== 'null'
  if (geraet) return 'scanner'
  if (filiale) return 'filiale'
  if (token) return 'laden'
  if (app || standalone) return 'login'
  return 'werbung'
}
