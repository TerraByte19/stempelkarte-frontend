/**
 * Kleine Regeln rund um die Guthabenkarte: wer darf was, was ist sichtbar, was
 * heisst ein Status. Reine Logik ohne React. Entscheiden tut immer der Server;
 * hier geht es darum, nichts anzubieten, was er ablehnt.
 */
import { istKundengeraet } from './anzeige.js'

/**
 * Aushilfe und Kundentablet sehen hoechstens Stand und Abbuchen. Alles andere
 * (Aufladen, Gutschein verkaufen, neuer Code, Storno, Kartenlink) ist Sache
 * von Mitarbeitern und Inhaber. Das Scan-Display (ANZEIGE) bucht gar nichts.
 */
export function darfMehrAlsAbbuchen(rolle) {
  return rolle !== 'AUSHILFE' && !istKundengeraet(rolle)
}

/** Das Storno der letzten Buchung anbieten? letzte = GuthabenAntwort.letzteBuchung. */
export function stornoMoeglich(letzte, rolle) {
  return letzte?.stornierbar === true && !!letzte.id && darfMehrAlsAbbuchen(rolle)
}

/**
 * Zahlcode einer Guthabenkarte ("SG:..." im QR-Code). Wer ihn hat, kann das
 * Guthaben ausgeben: er bleibt im Speicher der offenen Maske und geht nur im
 * Rumpf an /api/guthaben, nie in localStorage, Konsole oder Adresse.
 */
export function istZahlcode(payload) {
  return typeof payload === 'string' && /^SG:/i.test(payload)
}

/** Antwort von /api/guthaben/stand in der Form von /api/scan/state, wie die Maske sie erwartet. */
export function scanStateAus(karte) {
  return { type: 'BALANCE', customerCardId: karte.customerCardId, customerName: karte.customerName, standCents: karte.standCents }
}

/**
 * Was die Guthaben-Maske gerade bucht: 'abbuchen' | 'aufladen' | null.
 *
 * Geht Aufladen nicht (mehr), ist es null und nie 'abbuchen': die Antwort mit
 * dem neuen Stand kann eintreffen, waehrend schon ein Aufladebetrag im Feld
 * steht, und der naechste Tipp zoege ihn dem Kunden sonst ab. Zurueck zum
 * Abbuchen geht es nur ueber den Knopf, und der leert das Feld.
 */
export function buchungsModus(modus, aufladbarCents, minCents) {
  if (modus !== 'aufladen') return 'abbuchen'
  return aufladbarCents >= minCents ? 'aufladen' : null
}

/**
 * Uebersicht (GET /api/shop/guthaben/uebersicht) zeigen? Aelteres Backend
 * (404) liefert nichts. Ist der Schalter aus, bleibt sie trotzdem sichtbar,
 * solange der Laden Kunden noch Geld schuldet.
 */
export function guthabenSichtbar(u) {
  if (!u || typeof u !== 'object') return false
  return u.aktiv === true || u.offenCents > 0 || u.karten > 0 || u.gutscheineOffen > 0
}

/** Gutschein noch nicht abgeholt: nur dann darf der QR-Code stehen bleiben. */
export function nochOffen(status) {
  return status === 'OFFEN'
}

/** Neuer Kassen-Code fuer bezahlte, aber nicht abgeholte Gutscheine. */
export function neuAusstellbar(status) {
  return status === 'OFFEN' || status === 'VERSCHENKT' || status === 'GESPERRT'
}

const STATUS = ['OFFEN', 'VERSCHENKT', 'EINGELOEST', 'GESPERRT', 'STORNIERT']
const ENDE = new Map([['VERSCHENKT', 'abgeholt'], ['EINGELOEST', 'abgeholt'], ['GESPERRT', 'gesperrt'], ['STORNIERT', 'storniert']])
const ARTEN = ['AUFLADUNG', 'ABBUCHUNG', 'STORNO', 'GUTSCHEIN']

/** Text-Schluessel zum Status. Ein neueres Backend kann Werte schicken, die es hier noch nicht gibt. */
export function statusText(status) {
  return `guth_gs_status_${STATUS.includes(status) ? status : 'unbekannt'}`
}

/** Text-Schluessel zur Art einer Buchung, unbekannte wie bei statusText. */
export function artText(art) {
  return `guth_art_${ARTEN.includes(art) ? art : 'unbekannt'}`
}

// Tagesgrenze je Geraet und fuer den ganzen Laden, wie im Backend erlaubt.
export const TAGESGRENZE_MIN = 5_000
export const TAGESGRENZE_MAX = 500_000
export const LADENGRENZE_MAX = 2_000_000

/** 409 wegen einer Tagesgrenze: { cents, laden }, cents = was heute noch geht. Sonst null. */
export function tagesgrenzeRest({ status, data } = {}) {
  const laden = data?.code === 'TAGESGRENZE_LADEN'
  if (status !== 409 || (!laden && data?.code !== 'TAGESGRENZE')) return null
  return { cents: Number.isSafeInteger(data.restCents) ? Math.max(0, data.restCents) : 0, laden }
}

/**
 * Neuer Code am Scanner abgelehnt, den gibt es nur beim Inhaber. Der Status
 * allein verraet das nicht: auch ein OFFENER Gutschein kann schon einem Kunden
 * gehoert haben oder aelter als 24 Stunden sein.
 */
export function nurInhaber({ status, data } = {}) {
  return status === 409 && data?.code === 'NUR_INHABER'
}

const EREIGNISSE = ['NEUER_CODE', 'KARTENLINK', 'KARTE_ERSETZT', 'GRENZE_GERAET', 'GRENZE_LADEN', 'GERAETE_ABGEMELDET']

/** Text-Schluessel zu einer Zeile im Verlauf, unbekannte wie bei statusText. */
export function ereignisText(art) {
  return `guth_verlauf_${EREIGNISSE.includes(art) ? art : 'unbekannt'}`
}

/** Neuer Code fuer einen Gutschein, den vorher schon ein Kunde hatte: dessen Link ist tot. Das soll auffallen. */
export function warVergeben(statusVorher) {
  return statusVorher === 'VERSCHENKT' || statusVorher === 'GESPERRT'
}

/**
 * Auffaelliges der letzten sieben Tage aus der Uebersicht, je Geraet:
 * { geraet, teile: [[Text-Teil, Anzahl, Cents]] }. Leer, wenn nichts war oder
 * ein aelteres Backend es nicht kennt. Reihenfolge wie vom Server.
 */
export function auffaelligeGeraete(stand) {
  if (!Array.isArray(stand?.auffaellig) || !/^\d{4}-\d{2}-\d{2}$/.test(stand.auffaelligAb)) return []
  return stand.auffaellig.map(x => ({
    geraet: x.geraet,
    teile: [
      ['ruecknahmen', x.ruecknahmen, x.ruecknahmenCents],
      ['neueCodes', x.neueCodes, x.neueCodesCents],
      ['kartenlinks', x.kartenlinks, 0],
      ['ersetzteKarten', x.ersetzteKarten, x.ersetzteKartenCents],
      ['abmeldungen', x.abmeldungen, 0],
    ].filter(([, n]) => n > 0),
  })).filter(x => x.teile.length > 0)
}

/** Kennzeichen an einer Buchung oder einem Gutschein: RUECKNAHME oder NEUER_CODE. */
export function istAuffaellig(zeile, was) {
  return Array.isArray(zeile?.auffaellig) && zeile.auffaellig.includes(was)
}

/** Begrenzt gerade eine Tagesgrenze und nicht die Karte, was sich aufladen laesst? */
export function geraetBegrenzt(karte) {
  return Number.isSafeInteger(karte?.tagesRestCents) && karte.aufladbarCents >= karte.tagesRestCents
}

/**
 * Antwort auf "Karte ersetzen": 'ersetzt' | 'unklar' | 'abgelehnt'. Nach
 * 'unklar' mit demselben idempotencyKey noch einmal.
 */
export function ersetzenAusgang({ status, data }) {
  if (status === 200 && typeof data?.url === 'string' && data.url) return 'ersetzt'
  return status === 0 || status === 408 || status >= 500 || (status >= 200 && status < 300) ? 'unklar' : 'abgelehnt'
}

/**
 * Was mit einem Gutschein passiert ist, der nicht mehr OFFEN ist:
 * 'abgeholt' | 'gesperrt' | 'storniert' | 'unbekannt'. Bei unbekannt nie
 * behaupten, das Geld sei angekommen.
 */
export function gutscheinEnde(status) {
  return ENDE.get(status) ?? 'unbekannt'
}

/**
 * Was die Antwort auf ein Gutschein-Storno heisst: 'storniert' | 'vergeben'
 * (409 mit code = Status: der Kaeufer war schneller) | 'unklar' | 'abgelehnt'.
 * Nach 'unklar' darf man einfach nochmal: der Server storniert nur einmal.
 */
export function stornoAusgang({ status, data }) {
  if (status === 200 && data?.status === 'STORNIERT') return 'storniert'
  if (status === 409 && typeof data?.code === 'string') return 'vergeben'
  if (status === 0 || status === 408 || status >= 500 || (status >= 200 && status < 300)) return 'unklar'
  return 'abgelehnt'
}

/** Kassen-Code abgelaufen? Ohne lesbares Datum: nein, der Server entscheidet. */
export function codeAbgelaufen(codeBis, jetzt = Date.now()) {
  const bis = codeBis ? new Date(codeBis).getTime() : NaN
  return Number.isFinite(bis) && bis <= jetzt
}

/** Wie Gutschein.KUNDEN_NAME_MAX im Backend. */
export const KUNDEN_NAME_MAX = 40

/**
 * Name des Kunden beim Gutschein-Verkauf, wie er gesendet wird: gekuerzt,
 * Leerraum zusammengefasst. null = (noch) nicht verkaufen. Was der Server
 * sonst ablehnt (nur Satzzeichen, "Stampit"), sagt er mit code.
 */
export function kundenName(text) {
  const n = String(text ?? '').replace(/\s+/g, ' ').trim()
  return n && n.length <= KUNDEN_NAME_MAX ? n : null
}

/** Knopf "QR-Code zeigen": erst mit gueltigem Betrag UND Namen. */
export function verkaufBereit(cents, nameText) {
  return cents !== null && cents !== undefined && kundenName(nameText) !== null
}

/** Absage wegen des Namens: Schluessel des Texts, sonst null. */
export function nameFehler({ status, data } = {}) {
  if (status !== 400) return null
  return { NAME_FEHLT: 'guth_gs_name_fehlt', NAME_ZU_LANG: 'guth_gs_name_lang', NAME_UNGUELTIG: 'guth_gs_name_ungueltig' }[data?.code] ?? null
}

const GUTSCHEIN = 'guthabenGutschein'

/**
 * Zuletzt ausgestellter, noch nicht abgeholter Gutschein dieses Geraets. Er
 * ist bezahlt: laedt die Seite neu oder kommt ein Anruf dazwischen, holt das
 * Personal damit einen neuen QR-Code. Ohne Link und Code, nur die Nummer.
 */
export function merkeGutschein(g, cardId, speicher = localStorage) {
  try { speicher.setItem(GUTSCHEIN, JSON.stringify({ id: g.id, betragCents: g.betragCents, cardId })) } catch { /* nur Komfort */ }
}

export function vergissGutschein(speicher = localStorage) {
  try { speicher.removeItem(GUTSCHEIN) } catch { /* egal */ }
}

/** Nur fuer dieselbe Guthabenkarte: am Geraet kann inzwischen ein anderer Laden angemeldet sein. */
export function gemerkterGutschein(cardId, speicher = localStorage) {
  try {
    const g = JSON.parse(speicher.getItem(GUTSCHEIN) || 'null')
    return g?.id && Number.isInteger(g.betragCents) && g.cardId === cardId ? g : null
  } catch { return null }
}

/**
 * Seite einer Liste (Buchungen, Gutscheine) lesen. Form wie /api/shop/kunden:
 * { items, page, totalPages, totalItems }.
 */
export function listenSeite(data) {
  const items = Array.isArray(data?.items) ? data.items : []
  return { items, page: data?.page ?? 0, totalPages: data?.totalPages ?? 1 }
}

/**
 * Suche nach einem Gutschein in der Liste: auf welcher Seite als Naechstes
 * nachsehen? Neuere Gutscheine schieben ihn nach hinten; nach der letzten
 * Seite geht es vorne wieder los.
 */
export function naechsteSeite(seite, totalPages) {
  return seite + 1 < totalPages ? seite + 1 : 0
}

/**
 * Karten zur Auswahl in einer Automation. Guthabenkarten stehen nicht zur
 * Wahl. Eine frueher gespeicherte bleibt waehlbar, sonst stuende die Auswahl
 * auf "alle Karten", obwohl etwas anderes gespeichert ist.
 */
export function kartenFuerAutomation(karten, gespeichert) {
  return (karten || []).filter(k => k.type !== 'BALANCE' || k.id === gespeichert)
}

/** Kartenarten zur Auswahl beim Anlegen: Guthaben nur freigeschaltet und hoechstens einmal je Laden. */
export function artenZurWahl(angeboten, shop, cards) {
  const frei = shop?.guthabenAktiv === true && !(cards || []).some(c => c?.type === 'BALANCE')
  return frei ? [...angeboten, 'BALANCE'] : angeboten
}

/** Farben und Logo der ersten aktiven Stempelkarte, oder null. */
export function designDerStempelkarte(cards) {
  const k = (cards || []).find(c => !c.type || c.type === 'STAMP')
  if (!k) return null
  const v = { colorBackground: k.colorBackground || '#3C3489', colorForeground: k.colorForeground || '#FFFFFF', colorLabel: k.colorLabel || '#FAC875' }
  if (k.logoUrl) v.logoUrl = k.logoUrl
  return v
}

/** Design noch wie vorbelegt (Ladenfarben bzw. Stampit, Ladenlogo)? */
export function unveraendert(d, shop) {
  const gleich = (a, b) => String(a || '').toUpperCase() === String(b || '').toUpperCase()
  return gleich(d.colorBackground, shop?.colorBackground || '#3C3489')
    && gleich(d.colorForeground, shop?.colorForeground || '#FFFFFF')
    && gleich(d.colorLabel, shop?.colorLabel || '#FAC875')
    && (d.logoUrl || '') === (shop?.logoUrl || '')
    // Nach "zurueck zur Liste" steht das Formular auf dem Stampit-Standard ohne Logo.
    || (gleich(d.colorBackground, '#3C3489') && gleich(d.colorForeground, '#FFFFFF')
      && gleich(d.colorLabel, '#FAC875') && !d.logoUrl)
}

/** Steht noch genau das geerbte Design der Stempelkarte drin? */
export function istGeerbt(d, vorbild) {
  if (!vorbild) return false
  const gleich = (a, b) => String(a || '').toUpperCase() === String(b || '').toUpperCase()
  return gleich(d.colorBackground, vorbild.colorBackground) && gleich(d.colorForeground, vorbild.colorForeground)
    && gleich(d.colorLabel, vorbild.colorLabel) && (d.logoUrl || '') === (vorbild.logoUrl || '')
}
