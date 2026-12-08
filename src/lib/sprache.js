// Welche Sprache beim Start gilt. Reine Logik, damit node --test sie
// prueft; LangContext und api.js fragen hier nach.

/** Die vier Sprachen der App und der Website. */
export const SPRACHEN = ['de', 'en', 'ar', 'tr']

/**
 * Erste unterstuetzte Sprache aus der Liste des Geraets ("tr-TR",
 * "ar_EG", "en"). Null, wenn keine passt.
 */
export function geraetSprache(liste) {
  for (const tag of Array.isArray(liste) ? liste : []) {
    const kurz = String(tag || '').toLowerCase().split(/[-_]/)[0]
    if (SPRACHEN.includes(kurz)) return kurz
  }
  return null
}

/**
 * Sprache beim Start. Eine von Hand gewaehlte (gespeicherte) gewinnt immer.
 * Sonst in der App die Sprache des Handys, wenn sie eine der vier ist,
 * und Deutsch fuer alles andere. Website: Deutsch wie bisher.
 */
export function startSprache({ gespeichert, app, geraetListe }) {
  if (SPRACHEN.includes(gespeichert)) return gespeichert
  if (app) return geraetSprache(geraetListe) || 'de'
  return 'de'
}

/** Sprachen des Geraets laut WebView (navigator.languages, sonst navigator.language). */
export function geraetSprachen() {
  try {
    const n = globalThis.navigator
    if (Array.isArray(n?.languages) && n.languages.length) return n.languages
    return n?.language ? [n.language] : []
  } catch {
    return []
  }
}
