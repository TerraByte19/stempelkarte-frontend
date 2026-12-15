/**
 * Kleine Regeln rund um die Guthabenkarte: wer darf was, was ist sichtbar, was
 * heisst ein Status. Reine Logik ohne React. Entscheiden tut immer der Server;
 * hier geht es darum, nichts anzubieten, was er ablehnt.
 */

/** Storno und Kartenlink sind nichts fuer Aushilfe und Kundentablet. */
export function darfStornieren(rolle) {
  return rolle !== 'AUSHILFE' && rolle !== 'KIOSK'
}

/** Das Storno der letzten Buchung anbieten? letzte = GuthabenAntwort.letzteBuchung. */
export function stornoMoeglich(letzte, rolle) {
  return letzte?.stornierbar === true && !!letzte.id && darfStornieren(rolle)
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

/** Kartenarten zur Auswahl beim Anlegen: Guthaben nur freigeschaltet und hoechstens einmal je Laden. */
export function artenZurWahl(angeboten, shop, cards) {
  const frei = shop?.guthabenAktiv === true && !(cards || []).some(c => c?.type === 'BALANCE')
  return frei ? [...angeboten, 'BALANCE'] : angeboten
}
