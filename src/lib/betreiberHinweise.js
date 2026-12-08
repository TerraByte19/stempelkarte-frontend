// Zahlungs-Hinweise an den Betreiber im Admin-Panel: Abbuchung
// fehlgeschlagen, Lastschrift zurueckgeholt, Abo beendet. Gespeichert im
// Backend (service.BetreiberHinweisService), geholt ueber GET /api/admin/hinweise.
//
// Reine Logik ohne React, damit node --test sie pruefen kann.

export const LEER = { ungelesen: 0, hinweise: [] }

/** Antwort des Backends absichern: kaputte Eintraege fallen raus, die Zahl stimmt. */
export function hinweiseAusAntwort(daten) {
  const hinweise = Array.isArray(daten?.hinweise) ? daten.hinweise.filter(h => h && h.id) : []
  const zahl = daten?.ungelesen
  const ungelesen = Number.isInteger(zahl) && zahl >= 0 ? zahl : hinweise.filter(h => !h.gelesen).length
  return { ungelesen, hinweise }
}

/** Einen als gelesen markieren - sofort sichtbar, bevor der Server antwortet. */
export function alsGelesen(stand, id) {
  const treffer = stand.hinweise.find(h => h.id === id)
  if (!treffer || treffer.gelesen) return stand
  return {
    ungelesen: Math.max(0, stand.ungelesen - 1),
    hinweise: stand.hinweise.map(h => (h.id === id ? { ...h, gelesen: true } : h)),
  }
}

/** Alle als gelesen markieren. */
export function alleAlsGelesen(stand) {
  return { ungelesen: 0, hinweise: stand.hinweise.map(h => (h.gelesen ? h : { ...h, gelesen: true })) }
}

/**
 * Ungelesen-Zahl aus der Server-Antwort auf "gelesen" uebernehmen - aber nur
 * von der zuletzt gestarteten Anfrage. Kommen Antworten in anderer
 * Reihenfolge an, wuerde sonst eine aeltere die neuere Zahl ueberschreiben.
 */
export function mitServerZahl(stand, antwort, anfrage, letzteAnfrage) {
  if (anfrage !== letzteAnfrage) return stand
  const zahl = antwort?.ungelesen
  return Number.isInteger(zahl) && zahl >= 0 ? { ...stand, ungelesen: zahl } : stand
}

/** Was als Laden dasteht: Name, sonst Kennung, sonst Strich. */
export function ladenText(h) {
  return h?.shopName || h?.shopId || '–'
}

const ZEIT = new Intl.DateTimeFormat('de-DE', {
  timeZone: 'Europe/Berlin', day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit',
})

/** "2026-12-02T10:00:00Z" -> "02.12.2026, 11:00" (Berliner Zeit). Kaputt -> leer. */
export function zeitpunkt(iso) {
  const d = new Date(iso)
  return iso && !Number.isNaN(d.getTime()) ? ZEIT.format(d) : ''
}
