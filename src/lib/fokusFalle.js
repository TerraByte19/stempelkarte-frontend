// Fokus-Falle fuer eigene Dialoge (BestaetigenDialog, AdminLadenLoeschen,
// AdminArchivieren). Reine Logik ohne DOM, damit node --test sie pruefen
// kann; das Anmelden der Tasten macht hooks/useDialogFokus.js.

/** Alles, was mit Tab erreichbar ist (gesperrte Knoepfe/Felder nicht). */
export const FOKUSSIERBAR = [
  'a[href]', 'button:not([disabled])', 'input:not([disabled])', 'select:not([disabled])',
  'textarea:not([disabled])', '[tabindex]:not([tabindex="-1"])',
].join(', ')

/**
 * Wohin springt Tab bzw. Shift+Tab? null = Browser machen lassen (der Fokus
 * bleibt ohnehin im Dialog). Sonst das Element, das den Fokus bekommt:
 * vom letzten zurueck zum ersten, vom ersten (rueckwaerts) zum letzten, und
 * von ausserhalb (Fokus war auf einem Knopf, der gerade gesperrt wurde)
 * hinein.
 */
export function naechsterFokus(liste, aktiv, rueckwaerts) {
  if (!liste.length) return 'dialog'
  const erst = liste[0]
  const letzt = liste[liste.length - 1]
  if (!liste.includes(aktiv)) return rueckwaerts ? letzt : erst
  if (rueckwaerts && aktiv === erst) return letzt
  if (!rueckwaerts && aktiv === letzt) return erst
  return null
}
