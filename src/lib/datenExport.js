// "Alle Daten herunterladen" als ZIP (Backend: GET /api/shop/daten/export).
//
// Reine Logik ohne React, damit node --test sie pruefen kann. Den
// Dateinamen bauen wir selbst wie beim CSV-Export (kundenExport.js): der
// aus Content-Disposition kaeme ueber CORS nur an, wenn das Backend den
// Kopf freigibt.

export const DATEN_EXPORT_PFAD = '/api/shop/daten/export'

/** Anker im Profil, auf den die Hinweise im Dashboard zeigen. */
export const DATEN_EXPORT_ANKER = 'daten-export'

/** "stampit-daten-2026-12-15.zip" - Datum in Berliner Zeit, wie im Backend. */
export function datenExportDateiname(jetzt = new Date()) {
  const teile = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Europe/Berlin', year: 'numeric', month: '2-digit', day: '2-digit',
  }).formatToParts(jetzt)
  const wert = typ => teile.find(p => p.type === typ)?.value
  return `stampit-daten-${wert('year')}-${wert('month')}-${wert('day')}.zip`
}

/**
 * "grund" aus der JSON-Fehlerantwort (DatenExportController). Bei
 * responseType 'blob' kommt auch der Fehler als Blob an und muss erst
 * gelesen werden; null, wenn es keinen gibt (alter Server, kein JSON).
 */
async function fehlerGrund(data) {
  try {
    if (data && typeof data.text === 'function') return JSON.parse(await data.text())?.grund ?? null
    if (typeof data === 'string') return JSON.parse(data)?.grund ?? null
    return data?.grund ?? null
  } catch {
    return null
  }
}

/**
 * Text-Schluessel fuer die Fehlermeldung:
 * 404 = Backend kennt den Endpunkt noch nicht (Render deployt langsamer als
 * Vercel), 429 = gerade laeuft schon ein Export (grund BESCHAEFTIGT) oder
 * schon zu oft in der letzten Stunde, sonst allgemein.
 */
export async function datenExportFehler(err) {
  const status = err?.response?.status
  if (status === 404) return 'daten_export_alt'
  if (status === 429) {
    const grund = await fehlerGrund(err.response.data)
    return grund === 'BESCHAEFTIGT' ? 'daten_export_beschaeftigt' : 'daten_export_zu_oft'
  }
  return 'daten_export_fehler'
}
