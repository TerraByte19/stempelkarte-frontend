// Einheit, die der Server schickt, wenn der Laden keine eigene eingetragen hat
// (Backend Card.PAKET_EINHEIT_STANDARD).
const STANDARD = 'Besuche'

/**
 * "10 Kurse" bei der 10er-Karte. Eigene Woerter des Ladens bleiben stehen, nur
 * das Standardwort wird uebersetzt - sonst stand es auch auf Tuerkisch und
 * Arabisch auf Deutsch da. Arabisch braucht nach 3 bis 10 eine andere Form als
 * ab 11, deshalb zwei Texte.
 */
export function paketText(t, n, einheit) {
  if (!einheit) return String(n)
  if (einheit !== STANDARD) return `${n} ${einheit}`
  const ende = n % 100
  return t(ende >= 3 && ende <= 10 ? 'paket_besuche' : 'paket_besuche_viele', { n })
}
