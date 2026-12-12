// AGB-Zustimmung im Admin-Panel: ob, wann und welcher Fassung der Inhaber
// zugestimmt hat (shop.agb aus /api/admin/shops). Nur Anzeige, sperrt nichts.
// Die Zustimmung haengt am Laden, bei einer Kette also am Hauptkonto: Filialen
// sind nur Orte dieses Ladens und werden nie selbst gefragt.
import { datum } from './zahlung.js'

/**
 * 'OK' | 'ALT' | 'OFFEN', oder null bei aelterem Server ohne das Feld.
 * Ohne gesetzte Fassung (AGB_VERSION leer) gibt es keine neuere, eine
 * vorhandene Zustimmung ist dann nicht "alt".
 */
function stand(shop) {
  const a = shop?.agb
  if (!a || typeof a !== 'object') return null
  if (!a.akzeptierteVersion) return 'OFFEN'
  return a.version && a.version !== a.akzeptierteVersion ? 'ALT' : 'OK'
}

/** Satz fuer "Verwalten" und das Archiv, oder null (aelterer Server). */
export function agbText(shop) {
  const st = stand(shop)
  if (!st) return null
  const a = shop.agb
  if (st === 'OFFEN') {
    return a.pflicht === true ? 'noch nicht zugestimmt' : 'noch nicht zugestimmt (die Abfrage ist ausgeschaltet)'
  }
  const am = datum(a.akzeptiertAm)
  const kern = `zugestimmt${am ? ` am ${am}` : ''} (Fassung ${a.akzeptierteVersion})`
  const filialen = shop.tarif === 'KETTE' ? ', gilt für alle Filialen' : ''
  return st === 'ALT' ? `alte Fassung, ${kern}, aktuell ist ${a.version}` : `${kern}${filialen}`
}

/**
 * Schild fuer die Ladenzeile: [Text, Farbe] oder null. Solange die Abfrage aus
 * ist (AGB_PFLICHT), kann kein Laden zustimmen: dann kein Schild bei jedem
 * Laden und nie eine Warnfarbe.
 */
export function agbSchild(shop) {
  const st = stand(shop)
  if (!st) return null
  const an = shop.agb.pflicht === true
  if (st === 'OFFEN') return an ? ['AGB noch nicht zugestimmt', 'orange'] : null
  if (st === 'ALT') return ['AGB alte Fassung', an ? 'orange' : 'grau']
  const am = datum(shop.agb.akzeptiertAm)
  return [am ? `AGB zugestimmt ${am}` : 'AGB zugestimmt', an ? 'gruen' : 'grau']
}
