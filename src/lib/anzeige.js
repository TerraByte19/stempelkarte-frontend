/**
 * Scan-Display (Selbst-Scan, Rolle ANZEIGE), alles ohne Anzeige: welcher
 * Code gerade gezeigt werden darf, Merker des Geraets, Kartenwahl. Die Seite
 * dazu ist pages/Anzeige.jsx.
 *
 * Der Server gibt je Abruf eine Kunden-URL und restSekunden bis zum naechsten
 * Zeitfenster (60 s). Gueltig ist ein Code bis zum Ende des FOLGENDEN
 * Fensters - das Display zeigt ihn aber nur bis kurz nach seinem eigenen
 * Fenster. Kommt bis dahin kein neuer, steht "keine Verbindung" da, nie ein
 * Code, der beim Kunden schon abgelaufen waere.
 */
import { merkeKiosk, warKiosk } from './kiosk.js'

export const ANZEIGE = 'ANZEIGE'

/**
 * So lange bleibt ein Code nach seinem Fenster noch stehen, wenn der neue
 * nicht sofort kommt (Abruf unterwegs, kurzer WLAN-Aussetzer). Danach hat der
 * Kunde beim Server noch mindestens 40 s. Ohne diese Spanne sprang das Display
 * an jeder Minutengrenze kurz auf "keine Verbindung".
 */
export const GNADE_MS = 20_000

const MERKER = 'anzeigeModus'
const KARTE = 'anzeigeKarte'

/**
 * Geraete, die offen beim Kunden stehen: Tablet (KIOSK) und Scan-Display
 * (ANZEIGE). Ihr Zugang ist nie der Scanner des Personals oder des Inhabers.
 */
export function istKundengeraet(rolle) {
  return rolle === 'KIOSK' || rolle === ANZEIGE
}

/**
 * Zugang fuer den Scanner auf dem Handy des Inhabers: der erste, der kein
 * Kundengeraet ist, sonst null (dann lieber keiner als einer, mit dem das
 * Handy zum Tablet oder Display wuerde). Aelteres Backend schickt keine
 * Rolle, dann gilt der erste.
 */
export function personalZugang(liste) {
  if (!Array.isArray(liste)) return null
  return liste.find(z => z?.token && !istKundengeraet(z.rolle)) ?? null
}

/** Antwort von GET /api/anzeige/code, jetzt = Date.now() beim Eintreffen. */
export function merkeCode({ url, restSekunden }, jetzt) {
  // restSekunden ist ganzzahlig und aufgerundet: der naechste Abruf liegt damit
  // immer hinter der Fenstergrenze des Servers. Unsinnige Werte begrenzen.
  const rest = Number.isFinite(restSekunden) ? Math.min(Math.max(restSekunden, 1), 60) : 1
  const neuAb = jetzt + rest * 1000
  return { url, neuAb, gueltigBis: neuAb + GNADE_MS }
}

/** Was der Bildschirm zeigt: nie einen Code, dessen Fenster ohne Nachfolger abgelaufen ist. */
export function anzeigeStand(code, jetzt) {
  if (!code?.url || jetzt >= code.gueltigBis) return { art: 'offline' }
  return { art: 'code', url: code.url }
}

/**
 * Was eine nicht erfolgreiche Antwort heisst.
 *   'gesperrt': Zugang gilt nicht (mehr) oder hat eine andere Rolle
 *   'problem':  der Server lehnt ab und sagt warum (Selbst-Scan aus, Karte
 *               pausiert, gilt nicht in der Filiale, geloescht)
 *   'netz':     keine oder kaputte Antwort, gleich nochmal versuchen
 */
export function ablehnungArt(status, data) {
  if (status === 401 || (status === 403 && !data?.error)) return 'gesperrt'
  if ((status === 400 || status === 404 || status === 403) && data?.error) return 'problem'
  return 'netz'
}

/**
 * Welche Karte zeigen: die gemerkte, wenn es sie noch gibt; bei genau einer
 * Karte diese; sonst null (das Personal waehlt).
 */
export function karteWaehlen(karten, gemerkt) {
  if (!Array.isArray(karten) || karten.length === 0) return null
  if (gemerkt && karten.some(k => k.id === gemerkt)) return gemerkt
  return karten.length === 1 ? karten[0].id : null
}

export function gemerkteKarte(speicher = localStorage) {
  try { return speicher.getItem(KARTE) } catch { return null }
}

export function merkeKarte(id, speicher = localStorage) {
  try { speicher.setItem(KARTE, id) } catch { /* privat oder voll: gilt bis zum Neuladen */ }
}

/**
 * Merker "dieses Geraet ist ein Scan-Display". Setzt auch den Merker des
 * Tablets: Neuladen ohne Netz, Zurueck-Taste und Offline-Anzeige verhalten
 * sich dann genau wie beim Tablet (kein "Abmelden" fuer Kunden).
 */
export function merkeAnzeige(speicher = localStorage) {
  merkeKiosk(speicher)
  try { speicher.setItem(MERKER, '1') } catch { /* privat oder voll */ }
}

export function vergissAnzeige(speicher = localStorage) {
  try { speicher.removeItem(MERKER) } catch { /* egal */ }
}

/** Wie warKiosk, und das Geraet war zuletzt ein Display (fuer die Texte beim Warten). */
export function warAnzeige(speicher = localStorage) {
  try {
    return warKiosk(speicher) && speicher.getItem(MERKER) === '1'
  } catch { return false }
}
