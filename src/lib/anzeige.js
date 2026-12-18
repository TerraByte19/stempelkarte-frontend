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
import { MIN_KONTRAST, helligkeit, kontrast, passendeSchrift } from './kontrast.js'
import { PRESET_KEYS } from './cardDesign.js'

export const ANZEIGE = 'ANZEIGE'

/**
 * So lange bleibt ein Code nach seinem Fenster noch stehen, wenn der neue
 * nicht sofort kommt (Abruf unterwegs, kurzer WLAN-Aussetzer). Danach hat der
 * Kunde beim Server noch mindestens 40 s. Ohne diese Spanne sprang das Display
 * an jeder Minutengrenze kurz auf "keine Verbindung".
 */
export const GNADE_MS = 20_000

/** Laenge eines Code-Fensters beim Server (SelbstScanCode): Mass fuer den Ablauf-Balken. */
export const FENSTER_MS = 60_000

/** Mehr leere Stempel zeigt das Display nicht, sonst wird die Reihe zur Wand. */
export const MAX_STEMPEL_REIHE = 20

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

/**
 * Countdown bis zum naechsten Code: { sekunden, anteil }. anteil 1 = Fenster
 * hat gerade begonnen, 0 = abgelaufen (Balken leer). In der Gnadenzeit nach
 * neuAb steht 0:00 da, bis der neue Code kommt.
 */
export function restZeit(code, jetzt) {
  if (!code || !Number.isFinite(code.neuAb) || !Number.isFinite(jetzt)) return { sekunden: 0, anteil: 0 }
  const ms = Math.max(0, code.neuAb - jetzt)
  return { sekunden: Math.ceil(ms / 1000), anteil: Math.min(1, ms / FENSTER_MS) }
}

/** 42 -> '0:42', 75 -> '1:15'. */
export function zeitText(sekunden) {
  const s = Math.max(0, Math.floor(Number(sekunden) || 0))
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}

function hex(f) {
  return typeof f === 'string' && helligkeit(f) != null ? f.trim() : null
}

/**
 * Design des Displays aus einer Karte von GET /api/anzeige/karten (Server:
 * AnzeigeController#karte). Hintergrund = Kartenfarbe, Schrift = die
 * Schriftfarbe der Karte, ausser sie ist darauf schwer lesbar (unter
 * MIN_KONTRAST, wie die Warnung im Karten-Editor) - dann Schwarz oder Weiss.
 * Aelteres Backend schickt nur id und name: dann Standardfarbe, kein Logo.
 *
 *   dunkel: dunkle Schrift (heller Grund), fuer KioskBeenden und Flaechen
 *   leise:  halbdurchsichtige Flaeche in Schriftfarbe (Logo-Grund, Balken)
 *   stempel: Anzahl leerer Kreise, 0 = keine Reihe
 *   stempelArt: wie die Stempel aussehen (stempelArt unten), null = Kreise
 */
export function anzeigeDesign(karte, shopName = '') {
  const hintergrund = hex(karte?.farbe) ?? '#3C3489'
  const wunsch = hex(karte?.textFarbe)
  const lesbar = wunsch && kontrast(hintergrund, wunsch) >= MIN_KONTRAST
  const schrift = lesbar ? wunsch : (passendeSchrift(hintergrund) === '#000000' ? '#1C1C1E' : '#FFFFFF')
  const dunkel = helligkeit(schrift) < 0.5
  const n = typeof karte?.stempel === 'number' ? karte.stempel : 0
  const logo = typeof karte?.logoUrl === 'string' && /^https:\/\//i.test(karte.logoUrl.trim()) ? karte.logoUrl.trim() : ''
  return {
    hintergrund,
    schrift,
    dunkel,
    leise: dunkel ? 'rgba(0,0,0,.12)' : 'rgba(255,255,255,.18)',
    logoUrl: logo,
    kuerzel: typeof karte?.kuerzel === 'string' ? karte.kuerzel.trim().slice(0, 2) : '',
    ladenName: (typeof karte?.ladenName === 'string' && karte.ladenName.trim()) || shopName || '',
    stempel: Number.isInteger(n) && n > 0 && n <= MAX_STEMPEL_REIHE ? n : 0,
    anzahl: Number.isInteger(n) && n > 0 ? n : 0,
    praemie: typeof karte?.praemie === 'string' ? karte.praemie.trim() : '',
    stempelArt: stempelArt(karte, hintergrund, schrift),
  }
}

/**
 * Die Stempel so, wie der Laden sie fuer die Karte eingestellt hat
 * (Server: AnzeigeController#stempelDesign). Gezeichnet wie auf der
 * Kundenseite (LandingController): ein gefuellter Stempel ist eine Scheibe
 * in Schriftfarbe mit dem Symbol darin bzw. dem eigenen Bild; leer ist er
 * ein gestrichelter Ring mit Nummer ('number') oder ein blasses Symbol
 * ('faded'), wie in der Wallet-Vorschau (CardPreview).
 *
 * Die Scheibe hat die Schriftfarbe und ist damit auf jeder Kartenfarbe zu
 * sehen. Das Symbol darauf in der Stempelfarbe, ausser die hebt sich von der
 * Scheibe nicht ab (unter MIN_KONTRAST) - dann in der Kartenfarbe, wie auf
 * der Kundenseite.
 *
 * null = aelteres Backend ohne die Felder: die schlichten Kreise wie bisher.
 * bilder: nur https, in Reihenfolge, wiederholen sich (stempelBildFuer).
 */
export function stempelArt(karte, hintergrund, schrift) {
  if (typeof karte?.stempelSymbol !== 'string') return null
  const symbol = PRESET_KEYS.includes(karte.stempelSymbol) ? karte.stempelSymbol : 'coffee'
  const bilder = Array.isArray(karte.stempelBilder)
      ? karte.stempelBilder.filter(u => typeof u === 'string' && /^https:\/\//i.test(u.trim())).map(u => u.trim())
      : []
  const farbe = hex(karte.stempelFarbe)
  const lesbar = farbe && kontrast(farbe, schrift) >= MIN_KONTRAST
  return {
    symbol,
    bilder,
    symbolFarbe: lesbar ? farbe : hintergrund,
    leer: karte.leereStempel === 'faded' ? 'faded' : 'number',
  }
}

/** Bild fuer Feld i (ab 0): Bild 1, Bild 2, ... dann wieder von vorn, wie im Pass. '' = Symbol. */
export function stempelBildFuer(art, i) {
  const bilder = art?.bilder
  if (!Array.isArray(bilder) || bilder.length === 0 || !(i >= 0)) return ''
  return bilder[i % bilder.length]
}

/** Kreise je Reihe: bis 10 eine Reihe, darueber zwei gleich lange. */
export function stempelProReihe(n) {
  if (!(n > 0)) return 0
  return n <= 10 ? n : Math.ceil(n / 2)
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

/*
 * Nach einem Selbst-Scan fuellt das Display kurz seine Stempelreihe bis zum
 * neuen Stand des Kunden (GET /api/anzeige/stempel, Server:
 * AnzeigeController#stempel). Der Server merkt sich nur Zahlen und nur 30 s.
 */

/** So oft fragt das Display, solange ein Code steht. */
export const STEMPEL_ABFRAGE_MS = 2000
/** So lange steht die gefuellte Reihe nach dem Scan da. */
export const STEMPEL_ZEIGEN_MS = 8000
/** Kommt die Meldung spaet an (Netz langsam), steht sie trotzdem so lange. */
const STEMPEL_MINDESTENS_MS = 3000

/**
 * Antwort von GET /api/anzeige/stempel -> was jetzt zu zeigen ist, oder null.
 * null bei 204 (data null), kaputter Antwort, schon gezeigter Nummer und
 * bei einer Meldung, deren Zeit schon um ist (Display war weg, Karte
 * gewechselt). zeigenMs = wie lange ab jetzt.
 */
export function neueStempelMeldung(data, letzteNr) {
  if (!data || typeof data !== 'object') return null
  const { nr, stempel, von, alterMs } = data
  if (!Number.isFinite(nr) || nr === letzteNr) return null
  if (!Number.isInteger(stempel) || !Number.isInteger(von) || stempel < 0 || von <= 0) return null
  const alter = Number.isFinite(alterMs) && alterMs > 0 ? alterMs : 0
  if (alter >= STEMPEL_ZEIGEN_MS) return null
  const voll = data.voll === true
  return {
    nr,
    stempel: voll ? von : Math.min(stempel, von),
    von,
    voll,
    zeigenMs: Math.max(STEMPEL_MINDESTENS_MS, STEMPEL_ZEIGEN_MS - alter),
  }
}

/**
 * Wie viele der kreise leeren Kreise gefuellt werden. Volle Karte: alle.
 * Hat die Karte inzwischen ein anderes Ziel als in der Kartenliste, nie mehr
 * als Kreise da sind.
 */
export function gefuellteKreise(meldung, kreise) {
  if (!meldung || !(kreise > 0)) return 0
  if (meldung.voll) return kreise
  return Math.max(0, Math.min(meldung.stempel, kreise))
}

/**
 * Zeile unter der Stempelreihe nach einem Selbst-Scan: { key, vars } fuer t().
 * Volle Karte: "Karte voll", fehlen noch 2 oder 1: "nur noch 2/1", sonst
 * "Stempel 5 von 8". Ohne Meldung null.
 */
export function stempelZeile(meldung) {
  if (!meldung) return null
  if (meldung.voll) return { key: 'anzeige_gestempelt_voll', vars: {} }
  const vars = { n: meldung.stempel, von: meldung.von }
  const fehlen = meldung.von - meldung.stempel
  // Ziel 2 ohne Stempel: "noch 2" waere die ganze Karte.
  if (fehlen === 2 && meldung.stempel > 0) return { key: 'anzeige_noch_zwei', vars }
  if (fehlen === 1) return { key: 'anzeige_noch_eins', vars }
  return { key: 'anzeige_gestempelt', vars }
}

/** Konfetti am Display: so viele Schnipsel, feste Streuung (wie die Kundenseite). */
export const KONFETTI = Array.from({ length: 36 }, (_, i) => ({
  links: (i * 37 + 7) % 100,
  x: ((i * 53) % 160) - 80,
  r: (i % 2 ? -1 : 1) * (360 + (i * 97) % 540),
  verzug: (i * 71) % 800,
  dauer: 2400 + (i * 131) % 1400,
  farbe: ['#ffffff', '#ffd54a', '#ff7a7a', '#7ad3ff', '#9be59b', '#ffb3ec'][i % 6],
  rund: i % 3 === 0,
}))

/**
 * Was eine Antwort fuer die Abfrage heisst.
 *   'weiter': 200 oder 204, im Takt weiter fragen
 *   'aus':    4xx - aelteres Backend ohne den Pfad (403/404), Zugang weg
 *             (das merkt der Code-Abruf selbst): nicht mehr fragen
 *   'netz':   kein Netz oder Serverpanne, seltener weiter fragen
 */
export function stempelAbfrageArt(status) {
  if (status === 200 || status === 204) return 'weiter'
  if (status >= 400 && status < 500) return 'aus'
  return 'netz'
}
