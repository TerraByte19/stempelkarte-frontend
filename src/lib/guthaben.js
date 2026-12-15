/**
 * Kleine Regeln rund um die Guthabenkarte: wer darf was, was ist sichtbar, was
 * heisst ein Status. Reine Logik ohne React. Entscheiden tut immer der Server;
 * hier geht es darum, nichts anzubieten, was er ablehnt.
 */

/**
 * Aushilfe und Kundentablet sehen hoechstens Stand und Abbuchen. Alles andere
 * (Aufladen, Gutschein verkaufen, neuer Code, Storno, Kartenlink) ist Sache
 * von Mitarbeitern und Inhaber.
 */
export function darfMehrAlsAbbuchen(rolle) {
  return rolle !== 'AUSHILFE' && rolle !== 'KIOSK'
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
  return typeof payload === 'string' && payload.startsWith('SG:')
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

/**
 * /api/scan/state ohne brauchbare Antwort: lohnt ein neuer Versuch? Ja bei
 * Netzfehler (0) und Serverfehler. Ein 4xx ist eine Antwort (Karte unbekannt,
 * aelteres Backend) und kaeme genauso wieder.
 */
export function nochmalLadbar(status) {
  return status === 0 || status >= 500
}

const LADEN_KARTE = 'guthabenKarte'
// Das Ende des Geraete-Zugangs genuegt, um nach einem neuen Login nicht den
// vorigen Laden zu meinen.
const kennung = zugang => (zugang ? String(zugang).slice(-8) : '')

/**
 * Hat dieser Laden eine Guthabenkarte? Laut /api/guthaben/info: cardId bleibt
 * gefuellt, wenn Verkaufen aus ist (aktiv: false), und eine Karte mit offenem
 * Guthaben laesst sich nicht loeschen. null = der Server sagt es gerade nicht
 * (kein Netz, Fehler, aelteres Backend).
 */
export function hatGuthabenkarte(antwort) {
  if (antwort?.status !== 200 || !antwort.data) return null
  return !!antwort.data.cardId
}

/** Letzte klare Antwort merken: faellt das Netz aus, kommt auch /info nicht an. */
export function merkeGuthabenkarte(speicher, zugang, hat) {
  try {
    if (hat && kennung(zugang)) speicher.setItem(LADEN_KARTE, kennung(zugang))
    else speicher.removeItem(LADEN_KARTE)
  } catch { /* privat oder voll */ }
}

export function guthabenkarteGemerkt(speicher, zugang) {
  try {
    return !!kennung(zugang) && speicher.getItem(LADEN_KARTE) === kennung(zugang)
  } catch { return false }
}

/** Kartenarten zur Auswahl beim Anlegen: Guthaben nur freigeschaltet und hoechstens einmal je Laden. */
export function artenZurWahl(angeboten, shop, cards) {
  const frei = shop?.guthabenAktiv === true && !(cards || []).some(c => c?.type === 'BALANCE')
  return frei ? [...angeboten, 'BALANCE'] : angeboten
}
