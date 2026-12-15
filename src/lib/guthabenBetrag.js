/**
 * Betraege der Guthabenkarte: lesen, pruefen, anzeigen. Ueberall nur
 * Ganzzahlen in Cent. Aus "13,50" wird nie 13.5, sondern sofort 1350.
 *
 * Eigene Funktion statt centsAusEingabe (pointsOf.js): die schneidet mehr als
 * zwei Nachkommastellen ab. Bei Guthaben ist das Geld des Kunden, da wird ein
 * Vertipper abgelehnt und nicht still zurechtgebogen.
 *
 * Reine Logik ohne React, damit node --test sie pruefen kann.
 */

const ARABISCH = '٠١٢٣٤٥٦٧٨٩'
const PERSISCH = '۰۱۲۳۴۵۶۷۸۹'
// Unsichtbare Richtungszeichen, die beim Einfuegen auf Arabisch mitkommen.
const RICHTUNG = /[‎‏؜‪-‮⁦-⁩]/g

/** Arabische und persische Ziffern und das arabische Komma auf "0-9" und ",". */
function normiere(text) {
  return text
    .replace(RICHTUNG, '')
    .replace(/[٠-٩]/g, z => String(ARABISCH.indexOf(z)))
    .replace(/[۰-۹]/g, z => String(PERSISCH.indexOf(z)))
    .replace(/[٫،]/g, ',')
    .replace(/€/g, '')
    .trim()
}

/**
 * Betragsfeld lesen: { cents, grund }. grund ist null, wenn alles passt, sonst
 * 'leer' | 'unlesbar' | 'stellen' (mehr als zwei Nachkommastellen). Komma und
 * Punkt sind beide das Dezimalzeichen; "1.000" ist deshalb kein Tausender,
 * sondern abgelehnt. "5," gilt als 5 Euro, das Komma ist nur noch nicht zu Ende
 * getippt.
 */
export function leseBetrag(text) {
  const sauber = typeof text === 'string' ? normiere(text) : ''
  if (sauber === '') return { cents: null, grund: 'leer' }
  const m = /^(\d{1,7})(?:[.,](\d*))?$/.exec(sauber)
  if (!m) return { cents: null, grund: 'unlesbar' }
  const nach = m[2] ?? ''
  if (nach.length > 2) return { cents: null, grund: 'stellen' }
  return { cents: Number(m[1]) * 100 + Number(nach.padEnd(2, '0')), grund: null }
}

/**
 * Wie leseBetrag, dazu die Grenzen: 'klein' (unter min) und 'gross' (ueber
 * max). cents gibt es nur, wenn der Betrag gebucht werden darf.
 */
export function pruefeBetrag(text, { min = 1, max = Infinity } = {}) {
  const { cents, grund } = leseBetrag(text)
  if (grund) return { cents: null, grund }
  if (cents < min) return { cents: null, grund: 'klein' }
  if (cents > max) return { cents: null, grund: 'gross' }
  return { cents, grund: null }
}

/** 1350 wird "13,50", fuer das Betragsfeld (Knoepfe 10/20/50): runde Betraege ohne Cent. */
export function feldText(cents) {
  const rest = cents % 100
  return rest === 0 ? String(Math.trunc(cents / 100)) : `${Math.trunc(cents / 100)},${String(rest).padStart(2, '0')}`
}

/**
 * Betrag zum Anzeigen: "1.234,50 €", auf Englisch "€1,234.50". Von Hand
 * zusammengesetzt statt ueber cents / 100, damit nirgends gerundet wird. Auf
 * Arabisch in Richtungszeichen: sonst springen Eurozeichen und Minus um.
 */
export function euroText(cents, lang = 'de') {
  if (!Number.isSafeInteger(cents)) return '-'
  const betrag = Math.abs(cents)
  const minus = cents < 0 ? '-' : ''
  const ganz = String(Math.trunc(betrag / 100)).replace(/\B(?=(\d{3})+$)/g, lang === 'en' ? ',' : '.')
  const rest = String(betrag % 100).padStart(2, '0')
  if (lang === 'en') return `${minus}€${ganz}.${rest}`
  const text = `${minus}${ganz},${rest}\u00a0€`
  return lang === 'ar' ? `⁦${text}⁩` : text
}

/** Buchung mit Vorzeichen: "+20,00 €", "-13,50 €". */
export function deltaText(cents, lang = 'de') {
  const text = euroText(cents, lang)
  if (!(cents > 0)) return text
  return text.startsWith('⁦') ? `⁦+${text.slice(1)}` : `+${text}`
}

/** Knoepfe fuer schnelle Betraege, nur die erlaubten. */
export function schnellBetraege({ min = 1, max = Infinity } = {}) {
  return [1000, 2000, 5000].filter(c => c >= min && c <= max)
}
