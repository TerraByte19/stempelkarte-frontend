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
