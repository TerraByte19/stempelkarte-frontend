/**
 * Ein Vorgang = eine Buchung, die genau einmal passieren soll (aufladen,
 * abbuchen, storno, Gutschein ausstellen).
 *
 * Der Server erkennt eine Wiederholung am idempotencyKey. Damit das hilft,
 * muss der Key ueberleben, solange unklar ist, ob gebucht wurde: nach einem
 * Netzfehler, nach "Abbrechen" und auch nach einem Neuladen der Seite. Deshalb
 * wird der Vorgang VOR dem Absenden auf dem Geraet gemerkt und erst nach einer
 * klaren Antwort vergessen. Wer dieselbe Karte danach wieder scannt, sieht den
 * offenen Vorgang und kann ihn noch einmal senden, ohne doppelt zu buchen.
 *
 * Reine Logik ohne React, damit node --test sie pruefen kann.
 */

const SPEICHER = 'guthabenOffen'
const TAG_MS = 24 * 60 * 60 * 1000
// Mehr offene Vorgaenge gibt es nur bei einer langen Stoerung.
const HOECHSTENS = 30

/** UUID. randomUUID fehlt auf alten Geraeten und ohne https. */
export function neuerKey(krypto = globalThis.crypto) {
  if (typeof krypto.randomUUID === 'function') return krypto.randomUUID()
  const b = krypto.getRandomValues(new Uint8Array(16))
  b[6] = (b[6] & 0x0f) | 0x40
  b[8] = (b[8] & 0x3f) | 0x80
  const hex = [...b].map(x => x.toString(16).padStart(2, '0')).join('')
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`
}

const gleich = (a, b) => a.aktion === b.aktion && a.ziel === b.ziel
  && (a.betragCents ?? null) === (b.betragCents ?? null) && (a.bookingId ?? null) === (b.bookingId ?? null)
  && (a.name ?? null) === (b.name ?? null)

/**
 * Der Vorgang zu einem Wunsch { aktion, ziel, betragCents, bookingId, name }.
 * Laeuft genau dieser schon, bleibt sein Key; anderer Betrag, anderer Name,
 * andere Karte oder andere Aktion bekommt einen neuen (der Server sagte zu
 * demselben Key mit anderem Namen 409).
 */
export function vorgangFuer(alt, wunsch, macheKey = neuerKey, jetzt = Date.now()) {
  if (alt && gleich(alt, wunsch)) return alt
  return {
    aktion: wunsch.aktion, ziel: wunsch.ziel,
    betragCents: wunsch.betragCents ?? null, bookingId: wunsch.bookingId ?? null,
    ...(wunsch.name ? { name: wunsch.name } : {}),
    key: macheKey(), seit: jetzt, unklar: false,
  }
}

/**
 * Was eine Antwort heisst: 'erfolg' | 'abgelehnt' | 'unklar'.
 *
 * antwort: { status, data }. status 0 = keine Antwort (Netz, Zeit abgelaufen),
 * data null = Antwort nicht lesbar.
 *
 * 5xx ist unklar: ein 502 kommt vom Proxy, dahinter kann laengst gebucht sein.
 * War der Vorgang schon unklar, beweist eine Absage von VOR der Key-Pruefung
 * (Anmeldung, Standort, Testphase, Drossel) nichts ueber den ersten Versuch.
 * Dann klaeren nur 400, 409 und 422, die der Server nach dem Key prueft.
 */
export function antwortArt(antwort, vorgang) {
  const status = antwort?.status ?? 0
  if (status >= 200 && status < 300) return antwort.data ? 'erfolg' : 'unklar'
  if (status < 400 || status >= 500 || status === 408) return 'unklar'
  if (vorgang?.unklar && ![400, 409, 422].includes(status)) return 'unklar'
  return 'abgelehnt'
}

/**
 * Liegt der Vorgang mehr als 24 Stunden zurueck? Dann nicht einfach nachsenden:
 * der Kunde kann laengst anders bezahlt haben, und der Betrag ginge heute ab.
 * Ohne lesbare Zeit oder mit einer aus der Zukunft (Uhr verstellt) gilt er als alt.
 */
export function istAlt(v, jetzt = Date.now()) {
  const alter = jetzt - v?.seit
  return !(alter >= -60_000 && alter < TAG_MS)
}

/**
 * Antwort auf /api/guthaben/vorgang: 'gebucht' | 'zurueckgenommen' | 'offen'
 * (der Server kennt den Schluessel nicht). null = keine verwertbare Auskunft,
 * dann nie als "nicht gebucht" behandeln.
 */
export function vorgangStand({ status, data } = {}) {
  if (status !== 200 || typeof data?.gebucht !== 'boolean') return null
  if (!data.gebucht) return 'offen'
  return data.storniert === true ? 'zurueckgenommen' : 'gebucht'
}

function lesen(speicher) {
  try {
    const liste = JSON.parse(speicher.getItem(SPEICHER) || '[]')
    return Array.isArray(liste) ? liste.filter(v => v && typeof v.key === 'string' && v.aktion && v.ziel) : []
  } catch { return [] }
}

function schreiben(speicher, liste) {
  try {
    if (liste.length === 0) speicher.removeItem(SPEICHER)
    else speicher.setItem(SPEICHER, JSON.stringify(liste.slice(-HOECHSTENS)))
  } catch { /* privat oder voll: dann gilt der Key nur, solange die Seite offen ist */ }
}

/** FNV-1a, 32 Bit. Nur zum Wiedererkennen, kein Schutz: der Token liegt ohnehin daneben. */
function kurz(text) {
  let h = 0x811c9dc5
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 0x01000193)
  return (h >>> 0).toString(16).padStart(8, '0')
}

/**
 * Wer einen Vorgang gesendet hat: Geraet und Rolle. geraet kommt vom Server
 * (/api/scan/einstellungen, bleibt nach "Alle Geraete abmelden" gleich);
 * fehlt es (aelteres Backend), zaehlt der Zugang selbst. Neu eingerichtet als
 * anderes Geraet, mit anderer Rolle oder fuer einen anderen Laden: andere Kennung.
 * null = unbekannt, dann wird nichts verglichen.
 */
export function geraetKennung({ geraet, rolle } = {}, token) {
  const wer = typeof geraet === 'string' && geraet ? `g:${geraet}` : token ? `t:${kurz(token)}` : null
  return wer ? `${wer}|${rolle || '-'}` : null
}

/**
 * Vor dem Absenden. Ohne QR-Inhalt, nur was die Wiederholung braucht. Beim
 * Gutschein gehoert der Name des Kunden dazu: ohne ihn lehnte der Server die
 * Wiederholung ab, und ein vielleicht schon bezahlter Gutschein waere
 * vergessen. Er verschwindet mit dem Vorgang.
 */
export function merkeVorgang(v, speicher = localStorage, geraet = null) {
  schreiben(speicher, [...lesen(speicher).filter(x => x.key !== v.key),
    { aktion: v.aktion, ziel: v.ziel, betragCents: v.betragCents, bookingId: v.bookingId, key: v.key, seit: v.seit,
      ...(v.name ? { name: v.name } : {}), ...(geraet ? { von: geraet } : {}) }])
}

/** Nach klarem Erfolg, klarer Ablehnung oder bewusstem Verwerfen. */
export function vergissVorgang(key, speicher = localStorage) {
  schreiben(speicher, lesen(speicher).filter(x => x.key !== key))
}

/**
 * Offener Vorgang dieser Karte (der aelteste zuerst), sonst null. Sein Ausgang
 * ist immer unklar. fremd: ein anderes Geraet oder eine andere Rolle hat ihn in
 * diesem Browser gesendet. Der wird hier nie gesendet, das klaert der Inhaber.
 * Eintraege ohne Absender (von vor diesem Feld) gelten als eigene.
 */
export function offenerVorgang(ziel, speicher = localStorage, geraet = null) {
  const v = ziel ? lesen(speicher).find(x => x.ziel === ziel) : null
  if (!v) return null
  return geraet && v.von && v.von !== geraet ? { ...v, unklar: true, fremd: true } : { ...v, unklar: true }
}

/** Pfad und Rumpf fuer POST, wie im Design festgelegt. */
export function buchungsAnfrage(v, qrPayload) {
  if (v.aktion === 'gutschein') {
    return { pfad: '/api/guthaben/gutscheine', rumpf: { amountCents: v.betragCents, name: v.name ?? null, idempotencyKey: v.key } }
  }
  if (v.aktion === 'storno') {
    return { pfad: '/api/guthaben/storno', rumpf: { qrPayload, bookingId: v.bookingId, idempotencyKey: v.key } }
  }
  return { pfad: `/api/guthaben/${v.aktion}`, rumpf: { qrPayload, amountCents: v.betragCents, idempotencyKey: v.key } }
}
