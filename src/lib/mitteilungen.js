// Mitteilungen von Stampit an den Laden (Wartung, Info), als Balken oben im
// Dashboard. Backend: GET /api/shop/mitteilungen, angelegt im Admin-Panel.
//
// Weggeklickt bleibt weggeklickt - gemerkt pro Mitteilung im localStorage
// dieses Geraets. Reine Logik ohne React, damit node --test sie prueft.

export const GESCHLOSSEN_KEY = 'sk_mitteilungen_zu'

/** Antwort absichern: nur Eintraege mit id und Text, Art WARTUNG oder INFO. */
export function mitteilungenAusAntwort(daten) {
  const liste = Array.isArray(daten?.mitteilungen) ? daten.mitteilungen : []
  return liste
    .filter(m => m && typeof m.id === 'string' && m.id && typeof m.text === 'string' && m.text.trim())
    .map(m => ({ id: m.id, text: m.text, art: m.art === 'WARTUNG' ? 'WARTUNG' : 'INFO' }))
}

/** Gemerkte IDs; kaputter oder fehlender Speicher = keine. */
export function geschlosseneLesen(speicher) {
  try {
    const roh = JSON.parse(speicher?.getItem(GESCHLOSSEN_KEY) || '[]')
    return Array.isArray(roh) ? roh.filter(x => typeof x === 'string') : []
  } catch {
    return []
  }
}

/** Was noch zu zeigen ist. */
export function offene(liste, geschlossen) {
  const zu = new Set(geschlossen)
  return liste.filter(m => !zu.has(m.id))
}

/**
 * Eine Mitteilung schliessen. Gemerkt werden nur IDs, die der Server noch
 * liefert (plus die neue) - abgelaufene fallen so von selbst raus, die
 * Liste waechst nicht ewig. Ohne Speicher (privates Fenster) bleibt sie
 * nur bis zum Neuladen zu.
 */
export function schliessen(speicher, id, aktuelle) {
  const noch = new Set(aktuelle.map(m => m.id))
  const neu = [...new Set([...geschlosseneLesen(speicher).filter(x => noch.has(x)), id])]
  try { speicher?.setItem(GESCHLOSSEN_KEY, JSON.stringify(neu)) } catch { /* nur Komfort */ }
  return neu
}

// ── Admin-Panel ─────────────────────────────────────────────────────────

/**
 * Wert aus <input type="datetime-local"> ("2026-12-10T22:00", Ortszeit des
 * Browsers) als ISO-Zeitpunkt fuers Backend. Leer oder kaputt = null.
 */
export function alsInstant(lokal) {
  if (!lokal) return null
  const d = new Date(lokal)
  return Number.isNaN(d.getTime()) ? null : d.toISOString()
}

/** GEPLANT, AKTIV oder VORBEI - fuer die Admin-Liste. */
export function zeitraumStatus(m, jetzt = new Date()) {
  const von = new Date(m?.sichtbarVon)
  const bis = new Date(m?.sichtbarBis)
  if (Number.isNaN(von.getTime()) || Number.isNaN(bis.getTime())) return 'VORBEI'
  if (jetzt < von) return 'GEPLANT'
  return jetzt < bis ? 'AKTIV' : 'VORBEI'
}
