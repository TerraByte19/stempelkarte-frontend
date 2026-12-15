import { PREIS_PFADE } from './adressen.js'

// Zoomen mit zwei Fingern: auf der oeffentlichen Website erlaubt
// (Barrierefreiheit), in der App aus. Dort wuerde ein versehentliches
// Zoomen Scanner, Knoepfe und Listen verschieben. index.html startet mit
// Zoom aus; ZoomRegel in App.jsx setzt den viewport je Seite neu.

/** Oeffentliche Seiten der Website, auf denen Zoomen erlaubt ist. */
export const ZOOM_SEITEN = ['/demo', '/branchen', '/tools', '/vertrauen', '/avv',
  '/impressum', '/datenschutz', '/agb', '/konto-loeschen', '/anmelden', '/anmeldung', ...PREIS_PFADE]

/**
 * Darf auf dieser Seite gezoomt werden?
 * pfad: location.pathname, ziel: startZiel() aus appModus.js, app: istApp().
 * "/" ist nur fuer Besucher die Startseite; eingeloggt liegt dort das Dashboard.
 */
export function zoomErlaubt({ pfad, ziel, app }) {
  if (app) return false
  if (pfad === '/' || pfad === '') return ziel === 'werbung'
  return ZOOM_SEITEN.some(p => pfad === p || pfad.startsWith(p + '/'))
}

const BASIS = 'width=device-width, initial-scale=1.0'

/** Inhalt fuer <meta name="viewport">. Ohne Zoom genau wie in index.html. */
export function viewportInhalt(zoom) {
  return zoom
    ? `${BASIS}, viewport-fit=cover`
    : `${BASIS}, maximum-scale=1.0, user-scalable=no, viewport-fit=cover`
}

/**
 * Klasse auf <html>, solange Zoomen erlaubt ist. index.css hebt damit auf
 * Touch-Geraeten die Schrift in Eingabefeldern auf mindestens 16px: kleiner
 * zoomt iOS-Safari beim Antippen in das Feld hinein.
 */
export const ZOOM_KLASSE = 'zoom-an'
