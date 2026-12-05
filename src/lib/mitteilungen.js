// Mitteilungen von Stampit an den Laden (Wartung, Info), als Balken oben im
// Dashboard und im Filial-Layout. Backend: GET /api/shop/mitteilungen bzw.
// /api/filiale/mitteilungen (gleiche Liste fuer den Laden des Logins),
// angelegt im Admin-Panel.
//
// Weggeklickt bleibt weggeklickt - gemerkt pro Mitteilung im localStorage
// dieses Geraets. Reine Logik ohne React, damit node --test sie prueft.

export const GESCHLOSSEN_KEY = 'sk_mitteilungen_zu'

export const MITTEILUNGEN_LADEN = '/api/shop/mitteilungen'
export const MITTEILUNGEN_FILIALE = '/api/filiale/mitteilungen'

/** Antwort absichern: nur Eintraege mit id und Text, Art WARTUNG oder INFO. */
export function mitteilungenAusAntwort(daten) {
  const liste = Array.isArray(daten?.mitteilungen) ? daten.mitteilungen : []
  return liste
    .filter(m => m && typeof m.id === 'string' && m.id && typeof m.text === 'string' && m.text.trim())
    .map(m => ({
      id: m.id,
      text: m.text,
      art: m.art === 'WARTUNG' ? 'WARTUNG' : 'INFO',
      sichtbarBis: typeof m.sichtbarBis === 'string' ? m.sichtbarBis : null,
    }))
}

/**
 * Gemerkte Mitteilungen als { id: sichtbarBis }. Kaputter oder fehlender
 * Speicher = keine. Die Liste aus der ersten Fassung (nur IDs, nie
 * ausgeliefert) zaehlt als leer.
 */
export function geschlosseneLesen(speicher) {
  try {
    const roh = JSON.parse(speicher?.getItem(GESCHLOSSEN_KEY) || '{}')
    if (!roh || typeof roh !== 'object' || Array.isArray(roh)) return {}
    const zu = {}
    for (const [id, bis] of Object.entries(roh)) zu[id] = typeof bis === 'string' ? bis : null
    return zu
  } catch {
    return {}
  }
}

/** Was noch zu zeigen ist. */
export function offene(liste, geschlossen) {
  return liste.filter(m => !Object.prototype.hasOwnProperty.call(geschlossen, m.id))
}

/**
 * Eine Mitteilung schliessen. Gemerkt wird ihr Ende (sichtbarBis), damit
 * aufgeraeumt werden kann: raus fliegen nur Eintraege, deren Ende vorbei
 * ist. Nicht "alles, was der Server gerade nicht liefert" - am selben
 * Geraet kann ein anderer Laden eingeloggt gewesen sein, dessen
 * Mitteilungen wir hier nicht sehen; die waeren sonst wieder offen.
 * Ohne Speicher (privates Fenster) bleibt sie nur bis zum Neuladen zu.
 */
export function schliessen(speicher, mitteilung, jetzt = new Date()) {
  const neu = {}
  for (const [id, bis] of Object.entries(geschlosseneLesen(speicher))) {
    const ende = bis ? new Date(bis) : null
    // Ohne lesbares Ende bleibt der Eintrag lieber stehen.
    if (!ende || Number.isNaN(ende.getTime()) || ende > jetzt) neu[id] = bis
  }
  neu[mitteilung.id] = mitteilung.sichtbarBis ?? null
  try { speicher?.setItem(GESCHLOSSEN_KEY, JSON.stringify(neu)) } catch { /* nur Komfort */ }
  return neu
}

// ── Admin-Panel ─────────────────────────────────────────────────────────

const BERLIN_TEILE = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Europe/Berlin', hourCycle: 'h23',
  year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit',
})

/** Abstand Berlin zu UTC in ms zum Zeitpunkt ms (+1 h im Winter, +2 h im Sommer). */
function berlinVersatz(ms) {
  const teile = BERLIN_TEILE.formatToParts(new Date(ms))
  const w = typ => Number(teile.find(p => p.type === typ)?.value)
  const wand = Date.UTC(w('year'), w('month') - 1, w('day'), w('hour'), w('minute'), w('second'))
  return wand - Math.floor(ms / 1000) * 1000
}

/**
 * Wert aus <input type="datetime-local"> ("2026-12-10T22:00") als
 * ISO-Zeitpunkt fuers Backend - gelesen als Berliner Zeit, nicht als
 * Ortszeit des Browsers. Die Liste zeigt die Zeiten auch in Berliner Zeit
 * (zeitpunkt), und die Laeden sitzen in Deutschland: wer im Urlaub eine
 * Wartung fuer "22 Uhr" anlegt, meint 22 Uhr in Deutschland.
 * Leer oder kaputt = null.
 */
export function alsInstant(lokal) {
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?$/.exec(lokal || '')
  if (!m) return null
  const [jahr, monat, tag, stunde, minute, sekunde] = m.slice(1).map(x => Number(x || 0))
  const wand = Date.UTC(jahr, monat - 1, tag, stunde, minute, sekunde)
  const probe = new Date(wand)
  // Date.UTC rechnet "13. Monat" still in den Januar um - das ist kein Datum.
  if (probe.getUTCMonth() !== monat - 1 || probe.getUTCDate() !== tag || stunde > 23 || minute > 59) return null
  // Zweimal: der Versatz am geschaetzten Zeitpunkt stimmt an den Tagen der
  // Zeitumstellung erst im zweiten Schritt.
  let ms = wand - berlinVersatz(wand)
  ms = wand - berlinVersatz(ms)
  return new Date(ms).toISOString()
}

/** GEPLANT, AKTIV oder VORBEI - fuer die Admin-Liste. */
export function zeitraumStatus(m, jetzt = new Date()) {
  const von = new Date(m?.sichtbarVon)
  const bis = new Date(m?.sichtbarBis)
  if (Number.isNaN(von.getTime()) || Number.isNaN(bis.getTime())) return 'VORBEI'
  if (jetzt < von) return 'GEPLANT'
  return jetzt < bis ? 'AKTIV' : 'VORBEI'
}
