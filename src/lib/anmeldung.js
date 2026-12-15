// Selbst-Anmeldung und Einrichtungs-Assistent (Baustein 2). Reine Logik
// ohne React, damit node --test sie prueft. Spec im Backend:
// docs/specs/2026-12-07-selbst-anmeldung-design.md

import { SPRACHEN } from './sprache.js'
import { FASSUNGEN, fassungenPassen } from './agb.js'

/** Reihenfolge wie im Backend (KartenVorlage). */
export const BRANCHEN = ['CAFE', 'FRISEUR', 'DOENER', 'EISCAFE', 'SONSTIGES']

/**
 * Die Schritte des Assistenten. Nur der erste ist Pflicht. Der Stempel kommt
 * nach dem Logo (beides Bilder) und vor der Frage, wie viele Stempel es sind.
 */
export const SCHRITTE = ['adresse', 'branche', 'logo', 'stempel', 'praemie', 'farben']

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
    ZUSTIMMUNG: 'anm_err_zustimmung', UNTERNEHMER: 'anm_err_unternehmer',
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

/**
 * Seiten hinter den Links im Pflicht-Haken (AGB, AVV) und im Satz zur
 * Datenschutzerklaerung darunter. Das Backend verlangt den Haken
 * (zustimmung: true, sonst 400 ZUSTIMMUNG) und speichert ihn beim
 * Bestaetigen als Zustimmung zu AGB und AVV des neuen Ladens.
 */
export const ZUSTIMMUNG_LINKS = { agb: '/agb', avv: '/avv', datenschutz: '/datenschutz' }

/**
 * Satz des Hakens in Stuecke: Text und Links. "Ich stimme den {agb} und dem
 * {avv} zu ..." -> [{ text }, { link: 'agb' }, ...]. Die Reihenfolge steht im
 * Satz jeder Sprache, deshalb nicht im JSX. Unbekannte {x} bleiben Text.
 */
export function zustimmungTeile(satz) {
  const teile = []
  const muster = /\{(agb|avv|datenschutz)\}/g
  let rest = 0
  for (const m of String(satz ?? '').matchAll(muster)) {
    if (m.index > rest) teile.push({ text: satz.slice(rest, m.index) })
    teile.push({ link: m[1] })
    rest = m.index + m[0].length
  }
  const ende = String(satz ?? '').slice(rest)
  if (ende) teile.push({ text: ende })
  return teile
}

/** Body fuer POST /api/public/anmeldung. zustimmung nur bei echtem true. */
export function anmeldenBody({ name, email, lang, website, zustimmung }) {
  return {
    name: String(name ?? '').trim(), email: String(email ?? '').trim(), language: lang,
    website, zustimmung: zustimmung === true,
  }
}

/**
 * Body fuer POST /api/public/anmeldung/bestaetigen. Beide Haken nur bei
 * echtem true (Backend: 400 ZUSTIMMUNG bzw. UNTERNEHMER). Das Backend
 * speichert sie als Zustimmung zu AGB und AVV des neuen Ladens, mit dem
 * Haken-Text in der Sprache lang (Nachweis).
 */
export function bestaetigenBody(token, passwort, zustimmung, unternehmer, lang) {
  return {
    token, password: passwort, zustimmung: zustimmung === true,
    unternehmer: unternehmer === true, language: lang,
  }
}

/**
 * Haken-Satz mit eingesetzten Link-Woertern, so wie er auf dem Bildschirm
 * steht. Genau so speichert ihn das Backend als Nachweis (ZustimmungTexte);
 * der Test vergleicht beide Wort fuer Wort.
 */
export function hakenText(satz, linkWort) {
  return zustimmungTeile(satz).map(teil => (teil.link ? linkWort(teil.link) : teil.text)).join('')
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
 * ?lang=... aus dem Link der Mail: die Sprache der Anmeldung. Die Mail wird
 * oft auf einem anderen Geraet oder im Browser der Mail-App geoeffnet, dort
 * ist keine Sprache gespeichert. Eine gespeicherte gewinnt (dann null).
 */
export function linkSprache(search, gespeichert) {
  if (SPRACHEN.includes(gespeichert)) return null
  const l = new URLSearchParams(search || '').get('lang')
  return SPRACHEN.includes(l) ? l : null
}

/**
 * Ist die Selbst-Anmeldung an? holen() liefert die Antwort von
 * GET /api/public/anmeldung. Jeder Fehler (aelteres Backend, Netz) heisst
 * "aus": lieber kein Knopf als einer, hinter dem nichts kommt.
 *
 * Zusaetzlich muessen die Fassungen von AGB und AVV zu den Texten dieser
 * Website passen (fassungenPassen): solange AGB_FASSUNG oder AVV_FASSUNG
 * null ist (Entwurf), ist die Anmeldung hier aus - auch wenn das Backend sie
 * schon erlaubt. So stimmt kein Laden einem Entwurf zu.
 */
export async function anmeldungAktiv(holen, fassungen = FASSUNGEN) {
  try {
    const daten = await holen()
    return daten?.aktiv === true && fassungenPassen(daten, fassungen)
  } catch {
    return false
  }
}

/** Grenzen des Inhaber-Namens wie im Backend (LadenAngaben.inhaber). */
export const INHABER_MAX = 100

/** null = gut, sonst der i18n-Schluessel. Mindestens ein Buchstabe, wie im Backend. */
export function inhaberFehler(name) {
  const n = String(name ?? '').replace(/\s+/g, ' ').trim()
  if (n.length < 2 || n.length > INHABER_MAX || !/\p{L}/u.test(n)) return 'zust_err_inhaber'
  return null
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

/**
 * Erster offener Schritt: ohne Adresse immer die Adresse. Ist der Inhaber
 * Pflicht (Backend inhaberPflicht, erst mit scharfer Zustimmung) und fehlt
 * er, ebenfalls Schritt 1 - sonst lehnt "Fertig" am Ende ab.
 */
export function startSchritt(stand) {
  if (!stand?.adresse) return 0
  if (inhaberPflicht(stand) && !String(stand.inhaber ?? '').trim()) return 0
  return 1
}

/**
 * Fragt der Assistent den Inhaber ab? Nur wenn das Backend es verlangt
 * (inhaberPflicht: AGB_VERSION und AVV_VERSION gesetzt). Aelteres Backend
 * ohne Feld oder Zustimmung noch Entwurf: nein, alles wie bisher.
 */
export function inhaberPflicht(stand) {
  return stand?.inhaberPflicht === true
}

/** Grenzen der Adressfelder wie im Backend (EinrichtungService.adresse). */
export const ADRESSE_MAX = { strasse: 100, plz: 10, ort: 60 }

const sauber = wert => String(wert ?? '').replace(/\s+/g, ' ').trim()

/**
 * Welches Adressfeld stimmt nicht? null = alles gut, sonst der
 * i18n-Schluessel. Das Backend prueft dasselbe, schickt den Grund aber nur
 * auf Deutsch - vorher stand deshalb nur "Das hat nicht geklappt" da.
 */
export function adressFehler({ strasse, plz, ort }) {
  const s = sauber(strasse), p = sauber(plz), o = sauber(ort)
  if (s.length < 3 || s.length > ADRESSE_MAX.strasse) return 'einr_err_strasse'
  if (!/^[0-9A-Za-z -]{4,10}$/.test(p)) return 'einr_err_plz'
  if (o.length < 2 || o.length > ADRESSE_MAX.ort) return 'einr_err_ort'
  return null
}

/** So speichert das Backend die Adresse: "Strasse Nr, PLZ Ort". */
export function adresseText(strasse, plz, ort) {
  return `${sauber(strasse)}, ${sauber(plz)} ${sauber(ort)}`
}

/** Gespeicherte Adresse zurueck in die drei Felder, null wenn das nicht eindeutig geht. */
export function adressTeile(adresse) {
  const m = /^(.+), (?=\S*\d)([0-9A-Za-z-]{4,10}) (.+)$/.exec(String(adresse ?? ''))
  return m ? { strasse: m[1], plz: m[2], ort: m[3] } : null
}

/** Grenze des Praemien-Textes wie im Backend (EinrichtungService.PRAEMIE_MAX). */
export const PRAEMIE_MAX = 25

/** Nur Leerzeichen: das Feld ist fuer den Browser "ausgefuellt", das Backend lehnt ab. */
export function praemieFehler(text) {
  const n = sauber(text).length
  return n < 1 || n > PRAEMIE_MAX ? 'einr_err_praemie' : null
}

/**
 * Felder der Schritte 4 und 5 zum gespeicherten Stand. Ohne Karte (Branche
 * uebersprungen) die Startwerte, damit "Spaeter machen" auch dann verwirft,
 * was nur getippt war.
 */
export function kartenFelder(karte) {
  return {
    stempel: karte?.rewardThreshold || 10,
    praemie: karte?.rewardText || '',
    farben: {
      colorBackground: karte?.colorBackground || '#3C3489',
      colorForeground: karte?.colorForeground || '#FFFFFF',
      colorLabel: karte?.colorLabel || '#FAC875',
    },
  }
}

// CloudinaryService nimmt hoechstens 5 MB je Bild, mit etwas Luft.
const ORIGINAL_MAX_BYTES = 5_000_000

/**
 * Das unbeschnittene Original ist nur fuer spaeteres Zuschneiden da. Ist es
 * zu gross (Foto vom Handy), lehnt das Backend sonst den ganzen Upload ab,
 * obwohl der fertige Ausschnitt klein genug ist.
 */
export function originalMitschicken(datei) {
  return !!datei && datei.size <= ORIGINAL_MAX_BYTES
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
 * (Knopf am QR-Code im Dashboard), in der App den QR-Code teilen - dort gibt es kein Druckfenster.
 */
export function aushangText(app) {
  return app ? 'setup_aushang_text_app' : 'setup_aushang_text'
}
