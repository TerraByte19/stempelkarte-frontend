// CSV-Export der Kundendaten (Backend: GET /api/shop/kunden/export).
//
// Reine Logik ohne React, damit node --test sie pruefen kann. Den
// Dateinamen bauen wir hier selbst: der aus Content-Disposition kaeme ueber
// CORS nur an, wenn das Backend den Kopf freigibt.

/** "stampit-kunden-2026-12-04.csv" - Datum in Berliner Zeit, wie im Backend. */
export function exportDateiname(jetzt = new Date()) {
  const teile = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Europe/Berlin', year: 'numeric', month: '2-digit', day: '2-digit',
  }).formatToParts(jetzt)
  const wert = typ => teile.find(p => p.type === typ)?.value
  return `stampit-kunden-${wert('year')}-${wert('month')}-${wert('day')}.csv`
}

/** Nur die vier Sprachen des Backends, sonst Deutsch. */
export function exportSprache(lang) {
  return ['de', 'en', 'tr', 'ar'].includes(lang) ? lang : 'de'
}

/**
 * Fehlerart fuer die Meldung: 404 heisst fast immer, dass das Backend den
 * Endpunkt noch nicht hat (Render deployt langsamer als Vercel).
 */
export function exportFehler(err) {
  return err?.response?.status === 404 ? 'alt' : 'allgemein'
}

/** Blob als Datei speichern (unsichtbarer Link, danach aufraeumen). */
export function herunterladen(blob, name) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = name
  document.body.appendChild(a)
  a.click()
  a.remove()
  // Spaeter freigeben: manche Browser lesen die Adresse erst nach click().
  setTimeout(() => URL.revokeObjectURL(url), 10_000)
}
