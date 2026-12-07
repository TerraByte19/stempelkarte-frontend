// Kampagnen-Vorlagen (kamp_tpl_*) enthalten Luecken in eckigen Klammern:
// "Nur bis [Datum]: [Angebot]." Bleibt so eine Luecke stehen, landet sie
// woertlich auf dem Sperrbildschirm der Kunden - und eine Kampagne laesst
// sich nicht zuruecknehmen.
//
// Nicht gemeint sind die Platzhalter, die der Server je Karte fuellt
// (Backend Platzhalter.java: {name}, {offen}, {praemie}, {stufe}). Die
// stehen in geschweiften Klammern und werden hier nie gemeldet.

// Inhalt: 1 bis 40 Zeichen, keine Klammern, kein Zeilenumbruch, mindestens
// ein Buchstabe (jede Schrift: [Datum], [Tarih], [التاريخ]). "[20%]" oder
// "[]" sind keine Vorlagen-Luecken.
const LUECKE = /\[([^[\]\n\r]{1,40})\]/g
const BUCHSTABE = /\p{L}/u

/**
 * Alle noch offenen [Luecken] im Text, ohne Doppelte, in der Reihenfolge
 * ihres Auftretens. Leeres Array = alles ersetzt.
 */
export function offenePlatzhalter(text) {
  if (typeof text !== 'string' || !text.includes('[')) return []
  const gefunden = []
  for (const m of text.matchAll(LUECKE)) {
    if (!BUCHSTABE.test(m[1]) || !m[1].trim()) continue
    if (!gefunden.includes(m[0])) gefunden.push(m[0])
  }
  return gefunden
}
