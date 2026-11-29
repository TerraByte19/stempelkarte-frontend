// Abo im Admin-Panel: "bezahlt bis" (shop.paidUntil, JJJJ-MM-TT) anzeigen.
// Nur eine Markierung - ein überschrittenes Datum sperrt nichts.

/** "2026-12-31" -> "31.12." (mit Jahr, wenn es nicht das laufende ist). */
export function datumKurz(iso, heute = new Date()) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || '')
  if (!m) return ''
  const jahr = Number(m[1]) === heute.getFullYear() ? '' : m[1]
  return `${m[3]}.${m[2]}.${jahr}`
}

/**
 * Schild für die Ladenzeile: [Text, Farbe] oder null (Laden ohne Datum:
 * Tester, Demo, kostenlos).
 */
export function aboSchild(shop, heute = new Date()) {
  if (!shop || !shop.paidUntil) return null
  const tage = Number(shop.ueberfaelligTage) || 0
  if (tage > 0) return [`überfällig seit ${tage} T`, 'rot']
  return [`bezahlt bis ${datumKurz(shop.paidUntil, heute)}`, 'gruen']
}

/** Eindeutige Referenz für eine Verlängerung per Knopf (ein Klick = eine Referenz). */
export function aboReferenz(shopId, jetzt = Date.now()) {
  return `ADMIN-${shopId}-${jetzt}`
}
