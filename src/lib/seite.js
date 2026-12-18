import { lazy } from 'react'
import { browserUmgebung, ladeMitWiederholung } from './nachladen'

/**
 * Nachgeladene Seite. Wie React.lazy, aber offline wird auf das Netz
 * gewartet und nach einem Deploy einmal neu geladen (lib/nachladen.js).
 * .vorladen() holt die Datei vorab, damit sie spaeter auch ohne Netz da ist.
 */
export function seite(importer) {
  const Seite = lazy(() => ladeMitWiederholung(importer, browserUmgebung()))
  Seite.vorladen = importer
  return Seite
}
