/**
 * Tagesangebot: Anzeige-Logik ohne React (node --test).
 */

/**
 * Ende des Angebots fuer die Anzeige. Der Server schickt den Beginn des
 * naechsten Tages (Mitternacht); der Hinweis sagt "gilt bis 23:59". Faellt
 * die Zeit auf 00:00 Ortszeit, wird eine Minute frueher angezeigt - an der
 * Bedeutung (gilt bis Mitternacht) aendert das nichts. null bei Unsinn.
 */
export function bisAnzeige(iso) {
  if (!iso) return null
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return null
  if (d.getHours() === 0 && d.getMinutes() === 0) return new Date(d.getTime() - 60 * 1000)
  return d
}

/**
 * Zahlen der Gruppe ALLE fuer die Tagesangebot-Box. heuteSchon enthaelt
 * auch die, deren Nachricht heute das Tagesangebot selbst war (heuteAngebot,
 * neu im Backend). Die sollen nicht als "hatten schon eine Nachricht"
 * erscheinen. Ein aelteres Backend ohne heuteAngebot: wie bisher.
 */
export function angebotReichweite(gruppe) {
  if (!gruppe) return null
  const zahl = v => (Number.isFinite(v) && v > 0 ? v : 0)
  const empfaenger = zahl(gruppe.empfaenger)
  const heuteSchon = zahl(gruppe.heuteSchon)
  const angebot = Math.min(zahl(gruppe.heuteAngebot), heuteSchon)
  return { empfaenger, angebot, andere: heuteSchon - angebot }
}
