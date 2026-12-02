/**
 * Adressen, die es als eigene Seite nicht gibt.
 *
 * Reine Logik ohne React, damit node --test sie pruefen kann.
 *
 * Hintergrund: Vercel liefert fuer jeden Pfad index.html aus (vercel.json),
 * entschieden wird erst im Router. Ohne Auffang-Route fand React Router fuer
 * /preise nichts und zeichnete gar nichts - eine leere weisse Seite.
 */

/**
 * Die Preise stehen auf der Startseite. Wer /preise tippt oder einen alten
 * Link hat, soll dort landen statt auf "nicht gefunden". Klein geschrieben:
 * React Router vergleicht ohne Gross/Klein, /Preise trifft also auch.
 */
export const PREIS_PFADE = ['/preise', '/preis', '/pricing', '/prices', '/price', '/tarife', '/kosten']

/** Ziel fuer Navigate: Startseite, Abschnitt mit id="pricing" (Pricing.jsx). */
export const PREIS_ZIEL = { pathname: '/', hash: '#pricing' }

/**
 * Sprungziel aus location.hash ("#pricing" -> "pricing"), null wenn keins.
 * Kaputte Prozent-Kodierung bleibt roh stehen: decodeURIComponent wirft
 * sonst, und dann waere die Startseite wieder weiss.
 */
export function ankerAusHash(hash) {
  const roh = String(hash ?? '').replace(/^#/, '')
  if (!roh) return null
  try {
    return decodeURIComponent(roh)
  } catch {
    return roh
  }
}

/** Texte der Seite "nicht gefunden" - der Test prueft, dass jede Sprache sie hat. */
export const NICHT_GEFUNDEN_TEXTE = ['nf_eyebrow', 'nf_title', 'nf_body', 'nf_home', 'nf_contact']

/**
 * Kundenadresse (Backend, Render: APP_KUNDEN_URL). Steht im Frontend sonst
 * nirgends, weil Kundenseiten komplett vom Backend kommen.
 */
export const KUNDEN_URL = 'https://karte.stampit-app.de'

// Dieselben Pfade, die das Backend auf der Kundenadresse bedient
// (KundenLink.KURZ_MUSTER, /karte-neu/..., NFC-Tag /t/...).
const KUNDEN_PFAD = /^\/(CARD-[A-Za-z0-9]+\/?|karte-neu\/.+|t\/.+)$/

// Nur die Website selbst. Lokal und in Vercel-Vorschauen nicht umleiten:
// dort wuerde man ungefragt auf echte Kundenkarten im Live-Betrieb springen,
// und beim Testen ist "nicht gefunden" die ehrlichere Antwort.
const WEBSITE_HOSTS = ['stampit-app.de', 'www.stampit-app.de']

/**
 * Kundenlink auf der falschen Domain (stampit-app.de/CARD-... statt
 * karte.stampit-app.de/CARD-...): volle Zieladresse mit Query, sonst null.
 */
export function kundenZiel(pathname, search, host) {
  if (!WEBSITE_HOSTS.includes(String(host || '').toLowerCase())) return null
  if (!KUNDEN_PFAD.test(pathname || '')) return null
  return KUNDEN_URL + pathname + (search || '')
}
