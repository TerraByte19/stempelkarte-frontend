// Selbst-Anmeldung und Einrichtungs-Assistent (Baustein 2). Reine Logik
// ohne React, damit node --test sie prueft. Spec im Backend:
// docs/specs/2026-12-07-selbst-anmeldung-design.md

/** Reihenfolge wie im Backend (KartenVorlage). */
export const BRANCHEN = ['CAFE', 'FRISEUR', 'DOENER', 'EISCAFE', 'SONSTIGES']

/** Die fuenf Schritte des Assistenten. Nur der erste ist Pflicht. */
export const SCHRITTE = ['adresse', 'branche', 'logo', 'praemie', 'farben']

export const PASSWORT_MIN = 8
// BCrypt schneidet nach 72 Bytes still ab - Umlaute zaehlen doppelt.
export const PASSWORT_MAX_BYTES = 72

/** Merkt sich im Browser, dass der Aushang haengt (wie sk_setup_nachrichten). */
export const AUSHANG_ERLEDIGT = 'sk_setup_aushang'

/** null = in Ordnung, sonst der i18n-Schluessel der Meldung. */
export function passwortFehler(pw) {
  const p = String(pw ?? '')
  if (p.length < PASSWORT_MIN) return 'anm_err_pw'
  if (new TextEncoder().encode(p).length > PASSWORT_MAX_BYTES) return 'anm_err_pw'
  return null
}

/**
 * Fehler einer Anfrage -> i18n-Schluessel. Das Backend schickt die Kennung
 * in "fehler"; ein aelteres Backend ohne die Endpunkte antwortet 404 oder
 * 403 - dann ist die Anmeldung schlicht nicht da.
 */
export function fehlerSchluessel(error) {
  const status = error?.response?.status
  const code = error?.response?.data?.fehler
  // Deckel fuer Mails an eine Adresse: eigener Text mit Uhrzeit, ab wann es
  // wieder geht - "warte ein paar Minuten" (ZU_OFT) stimmte hier nicht.
  if (code === 'MAIL_DECKEL') return deckelAb(error) ? 'anm_err_deckel_ab' : 'anm_err_deckel'
  const nachCode = {
    NAME: 'anm_err_name', EMAIL: 'anm_err_email', PASSWORT: 'anm_err_pw',
    ZU_OFT: 'anm_err_oft', MAIL: 'anm_err_mail', AUS: 'anm_err_aus',
    // Tagesgrenze je IP: geht erst morgen wieder, nicht "in ein paar Minuten".
    IP_TAG: 'anm_err_ip_tag',
    UNGUELTIG: 'anm_link_ungueltig', ABGELAUFEN: 'anm_link_abgelaufen',
    SCHON_BESTAETIGT: 'anm_link_schon', KONTO_GIBT_ES: 'anm_link_konto',
  }
  if (code && nachCode[code]) return nachCode[code]
  if (status === 429) return 'anm_err_oft'
  if (status === 503) return 'anm_err_mail'
  if (status === 404 || status === 403) return 'anm_err_aus'
  if (status === 410) return 'anm_link_abgelaufen'
  // 409 ohne bekannte Kennung: der Link wurde schon benutzt (zweiter Klick,
  // Mail-Scanner hat ihn vorher geoeffnet). Dann hilft nur der Login.
  if (status === 409) return 'anm_link_schon'
  return 'anm_err_allg'
}

/**
 * Ab wann geht die Anmeldung nach MAIL_DECKEL wieder? Das Backend schickt
 * die Zeit nur im deutschen Text ("Ab 08.12. um 14:30 Uhr kannst du ...");
 * ein eigenes Feld "ab" hat Vorrang, falls es spaeter dazukommt. Liefert
 * "08.12., 14:30" oder null.
 */
export function deckelAb(error) {
  const data = error?.response?.data
  if (typeof data?.ab === 'string' && data.ab.trim()) return data.ab.trim()
  const m = /(\d{1,2}\.\d{1,2}\.)\s*um\s*(\d{1,2}:\d{2})/.exec(String(data?.error ?? ''))
  return m ? `${m[1]}, ${m[2]}` : null
}

/** Platzhalter fuer t() zum Schluessel aus fehlerSchluessel, sonst undefined. */
export function fehlerWerte(error) {
  const ab = deckelAb(error)
  return error?.response?.data?.fehler === 'MAIL_DECKEL' && ab ? { ab } : undefined
}

/** Bei diesen Link-Fehlern hilft nur der Login, nicht eine neue Anmeldung. */
export function linkFuehrtZumLogin(schluessel) {
  return schluessel === 'anm_link_schon' || schluessel === 'anm_link_konto'
}

/** ?token=... aus der Adresse der Seite hinter dem Link. */
export function linkToken(search) {
  try {
    return new URLSearchParams(search || '').get('token')?.trim() || null
  } catch {
    return null
  }
}

/**
 * Ist die Selbst-Anmeldung an? holen() liefert die Antwort von
 * GET /api/public/anmeldung. Jeder Fehler (aelteres Backend, Netz) heisst
 * "aus": lieber kein Knopf als einer, hinter dem nichts kommt.
 */
export async function anmeldungAktiv(holen) {
  try {
    const daten = await holen()
    return daten?.aktiv === true
  } catch {
    return false
  }
}

/** fetch-Variante fuer anmeldungAktiv, ohne den Login-Interceptor von api.js. */
export function standHolen(basis) {
  return async () => {
    const res = await fetch(`${basis}/api/public/anmeldung`)
    if (!res.ok) throw new Error(String(res.status))
    return res.json()
  }
}

/**
 * Assistent zeigen? Nur wenn das Backend ihn ausdruecklich offen meldet
 * (aelteres Backend ohne Feld: nein) und es kein Support-Zugang aus dem
 * Admin-Panel ist - der Betreiber soll dem Laden nicht versehentlich eine
 * Vorlage ueber die Karte legen. Dashboard und /einrichtung fragen beide
 * hier, sonst schicken sie sich im Support-Zugang gegenseitig hin und her.
 */
export function assistentZeigen(stand, support) {
  return !support && stand?.assistentOffen === true
}

/** Erster offener Schritt: ohne Adresse immer die Adresse. */
export function startSchritt(stand) {
  return stand?.adresse ? 1 : 0
}

/** Vorlage einer Branche aus GET /api/shop/me/einrichtung, sonst null. */
export function vorlageFuer(vorlagen, branche) {
  return (Array.isArray(vorlagen) ? vorlagen : []).find(v => v.branche === branche) || null
}

/**
 * Die zwei zusaetzlichen Punkte der Einrichtungs-Liste im Dashboard, nur
 * fuer selbst angemeldete Laeden. Teststempel ist erledigt, sobald die
 * Statistik einen Stempel kennt.
 */
export function checkliste({ selbstAngemeldet, aushangErledigt, statistik }) {
  if (selbstAngemeldet !== true) return []
  const gestempelt = (Array.isArray(statistik) ? statistik : []).some(s => (s?.totalStamps ?? 0) > 0)
  const liste = []
  if (!aushangErledigt) liste.push('aushang')
  if (!gestempelt) liste.push('test')
  return liste
}

/** #RRGGBB, sonst null - so speichert das Backend Farben. */
export function farbeOk(wert) {
  return /^#[0-9A-Fa-f]{6}$/.test(String(wert ?? '').trim())
}

/**
 * Text des Checklisten-Punkts "Aushang": auf der Website ausdrucken
 * (/drucken), in der App den QR-Code teilen - dort gibt es kein Druckfenster.
 */
export function aushangText(app) {
  return app ? 'setup_aushang_text_app' : 'setup_aushang_text'
}
