import { euroText, leseBetrag } from './guthabenBetrag.js'

// "Laden löschen" im Admin-Panel: der Knopf wird erst scharf, wenn der
// Betreiber den Namen (oder die ID) des Ladens abgetippt hat. Zwei
// confirm()-Klicks waren zu leicht weggeklickt, und die Loeschung ist
// endgueltig.

/** Leerzeichen zusammenfassen, Gross/klein egal, gleiche Umlaut-Schreibweise. */
function norm(text) {
  return String(text ?? '').normalize('NFC').trim().replace(/\s+/g, ' ').toLocaleLowerCase('de')
}

/**
 * true, wenn die Eingabe den Laden eindeutig benennt: sein Name (Gross-/
 * Kleinschreibung und doppelte Leerzeichen egal) oder seine ID (genau).
 */
export function loeschenFreigegeben(eingabe, shop) {
  if (!shop) return false
  const e = String(eingabe ?? '').trim()
  if (!e) return false
  if (shop.id != null && e === String(shop.id)) return true
  const name = norm(shop.name)
  return name !== '' && norm(e) === name
}

/**
 * Offenes Guthaben ist Geld der Kunden. Hat der Laden welches, muss der
 * Betreiber den genauen Betrag zusaetzlich abtippen. Ohne offenes Guthaben
 * (oder aelteres Backend ohne Feld) ist nichts zu bestaetigen. Auch genau so
 * getippt, wie der Dialog ihn zeigt (1.200,00 €).
 */
export function guthabenBestaetigt(eingabe, offenCents) {
  if (!(offenCents > 0)) return true
  const ohneZeichen = text => String(text ?? '').replace(/[\s€]/g, '')
  return leseBetrag(eingabe).cents === offenCents || ohneZeichen(eingabe) === ohneZeichen(euroText(offenCents))
}

/**
 * Laeuft fuer den Laden noch eine Lastschrift bei Stripe? Dann bucht Stripe
 * nach dem Loeschen weiter ab, bis das Abo dort gekuendigt ist - die
 * Loeschung kuendigt es nicht. FEHLGESCHLAGEN zaehlt mit: Stripe versucht
 * die Abbuchung dann noch einmal.
 */
export function aboLaeuftNoch(shop) {
  if (!shop || shop.zahlungGekuendigt) return false
  return shop.zahlungStatus === 'EINGERICHTET' || shop.zahlungStatus === 'FEHLGESCHLAGEN'
}
