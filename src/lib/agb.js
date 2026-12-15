/**
 * AGB-Zustimmung: reine Logik ohne React, damit node --test sie pruefen kann.
 *
 * Der Schalter liegt im Backend (AGB_PFLICHT + AGB_VERSION). Das Frontend
 * fragt ihn ab - im Dashboard ueber GET /api/shop/me ("agb"), auf der
 * oeffentlichen Seite /agb und im Footer ueber GET /api/public/agb.
 * So gibt es nur EINEN Schalter (Render), nicht zusaetzlich einen bei Vercel.
 *
 * Gesperrt wird nichts: fehlt die Zustimmung, zeigt das Dashboard nur den
 * Dialog. Scanner, Filial-Logins und der Support-Zugang werden nie gefragt.
 *
 * Fassungen (Rechtspruefung Frage 3 und 4): AGB_FASSUNG und AVV_FASSUNG
 * (src/legal/fassungen.js) nennen die Fassung, deren
 * Text auf dieser Website steht. null = Entwurf. Zugestimmt werden darf nur,
 * wenn beide gesetzt sind und genau zu AGB_VERSION / AVV_VERSION im Backend
 * passen - sonst wuerde ein Laden einem Text zustimmen, der nicht der ist,
 * den das Backend als Fassung speichert (oder einem Entwurf).
 *
 * App (Capacitor): dort ist der Build eingefroren (App 1.1 hat AGB_FASSUNG
 * und AVV_FASSUNG = null), die Texte kommen aber immer von der Website
 * (der Dialog oeffnet /agb und /avv im System-Browser). Darum zaehlt in der
 * App nur das Backend: Schalter an und beide Fassungen gesetzt. Die
 * Konstanten im Build spielen dort keine Rolle (backendScharf).
 */

import { AGB_FASSUNG, AVV_FASSUNG } from '../legal/fassungen.js'
import { istApp } from './plattform.js'

/** Die Fassungen, deren Text diese Website zeigt. */
export const FASSUNGEN = { agb: AGB_FASSUNG, avv: AVV_FASSUNG }

/**
 * Ist die Zustimmung auf dieser Website scharf, also beide Fassungen
 * gesetzt (nicht mehr Entwurf)? Davor zeigt das Dashboard nichts Neues.
 */
export function zustimmungScharf(fassungen = FASSUNGEN) {
  const gut = wert => typeof wert === 'string' && wert.trim() !== ''
  return gut(fassungen?.agb) && gut(fassungen?.avv)
}

const gesetzt = wert => typeof wert === 'string' && wert.trim() !== ''

/**
 * Scharf laut Backend allein (fuer die App): Schalter an (pflicht) und
 * beide Fassungen gesetzt. stand = me.agb aus GET /api/shop/me.
 */
export function backendScharf(stand) {
  return stand?.pflicht === true && gesetzt(stand?.version) && gesetzt(stand?.avvVersion)
}

/**
 * Ist die Zustimmung fuer diesen Laden scharf (Vertragsangaben im Profil)?
 * App: nur das Backend (backendScharf). Website: die Fassungen im Text
 * (zustimmungScharf), wie bisher.
 */
export function vertragScharf(me, { app = istApp(), fassungen = FASSUNGEN } = {}) {
  return app ? backendScharf(me?.agb) : zustimmungScharf(fassungen)
}

/**
 * Passen die Fassungen vom Backend zu den Texten dieser Website?
 * stand: { agbVersion|version, avvVersion } aus GET /api/public/anmeldung oder me.agb.
 * Fehlt eine Seite (Entwurf, aelteres Backend), heisst es nein.
 */
export function fassungenPassen(stand, fassungen = FASSUNGEN) {
  const agb = stand?.agbVersion ?? stand?.version
  const avv = stand?.avvVersion
  const gut = wert => typeof wert === 'string' && wert.trim() !== ''
  return gut(fassungen?.agb) && gut(fassungen?.avv)
    && agb === fassungen.agb && avv === fassungen.avv
}

/**
 * Dialog zeigen? Nur fuer den Inhaber selbst, wenn das Backend
 * zustimmungNoetig meldet. Im Support-Zugang nie: der Betreiber darf nicht
 * fuer den Laden zustimmen (das Backend lehnt es auch ab).
 * Website: nur, wenn die Fassungen zu den Texten dieser Website passen
 * (fassungenPassen): sonst kommt erst der Deploy mit den neuen Texten,
 * dann der Dialog.
 * App: nur das Backend (backendScharf). Die Texte oeffnet der Dialog auf der
 * Website, die Konstanten im App-Build sind eingefroren und zaehlen nicht.
 * Zugestimmt wird in beiden Faellen den Fassungen vom Backend (agbZustimmungBody).
 */
export function agbDialogNoetig(me, { support = false, fassungen = FASSUNGEN, app = istApp() } = {}) {
  if (support) return false
  if (me?.agb?.zustimmungNoetig !== true || !gesetzt(me.agb.version)) return false
  return app ? backendScharf(me.agb) : fassungenPassen(me.agb, fassungen)
}

/**
 * "Später" im Dialog: nur im Speicher, je Anmeldung (Token). Ein neuer Login
 * (neues Token) oder ein Neustart der App/Seite fragt wieder. Gespeichert
 * wird keine Ablehnung, das Backend sperrt nichts.
 */
let spaeterFuer = null

export function agbSpaeterMerken(token) {
  spaeterFuer = token || null
}

export function agbSpaeterGilt(token) {
  return !!token && spaeterFuer === token
}

/** Fragt der Dialog Inhaber und Anschrift mit ab? */
export function agbAngabenNoetig(me) {
  return me?.agb?.angabenFehlen === true
}

/**
 * Body fuer POST /api/shop/agb. Inhaber und Anschrift nur, wenn der Dialog
 * sie abgefragt hat - sonst wuerde er nichts ueberschreiben, aber auch nichts
 * zu tun haben.
 */
export function agbZustimmungBody(me, lang, angaben, unternehmer = false) {
  // unternehmer: eigener Haken "als Unternehmer" (Frage 27). Das Backend
  // nimmt die Zustimmung ohne ihn nicht an (400).
  const body = { version: me?.agb?.version, avvVersion: me?.agb?.avvVersion, language: lang,
    unternehmer: unternehmer === true }
  if (angaben) {
    body.inhaber = String(angaben.inhaber ?? '').trim()
    body.strasse = String(angaben.strasse ?? '').trim()
    body.plz = String(angaben.plz ?? '').trim()
    body.ort = String(angaben.ort ?? '').trim()
  }
  return body
}

/** Neue Fassung (es gab schon eine Zustimmung zu einer aelteren)? */
export function agbNeueFassung(me) {
  const a = me?.agb
  return (!!a?.akzeptierteVersion && a.akzeptierteVersion !== a.version)
    || (!!a?.akzeptierteAvvVersion && a.akzeptierteAvvVersion !== a.avvVersion)
}

/** Sind die AGB in Kraft? Ohne Antwort (Fehler, noch am Laden) = nein. */
export function agbInKraft(oeffentlich) {
  return oeffentlich?.inKraft === true
}

/**
 * Zeile "Fassung" auf /agb.
 * - nicht in Kraft: der Entwurfs-Stand (nie eine Kennung).
 * - in Kraft: die Kennung vom Backend (AGB_VERSION), denn ihr hat der Laden
 *   zugestimmt. abweichung = sie passt nicht zu AGB_FASSUNG in der Textdatei,
 *   d. h. Text und Backend-Kennung laufen auseinander.
 * - Text noch Entwurf (AGB_FASSUNG null): immer der Entwurfs-Stand, auch wenn
 *   das Backend schon eine Fassung meldet. Ein Entwurf darf nie mit einer
 *   Kennung erscheinen, als gelte er (abweichung = true, die Seite warnt).
 */
export function agbFassungsAnzeige(oeffentlich, fassungImText, entwurfStand) {
  if (!agbInKraft(oeffentlich)) return { text: entwurfStand, abweichung: false }
  const version = oeffentlich.version || ''
  if (fassungImText == null) return { text: entwurfStand, abweichung: true }
  return { text: `Fassung ${version}`, abweichung: version !== fassungImText }
}

/** Steht auf /agb "in Kraft"? Nur mit Backend-Fassung UND einer Fassung im Text. */
export function agbSeiteInKraft(oeffentlich, fassungImText) {
  return agbInKraft(oeffentlich) && fassungImText != null
}

/**
 * Hinweis auf der Seite /agb bei anderer Oberflaechen-Sprache. Die AGB
 * selbst gibt es nur auf Deutsch. null bei Deutsch.
 */
const NUR_DEUTSCH = {
  en: 'These terms apply in their German version.',
  tr: 'Bu Genel İş Koşulları Almanca metniyle geçerlidir.',
  ar: 'تسري الشروط والأحكام العامة بنسختها الألمانية.',
}

export function agbSprachHinweis(lang) {
  return NUR_DEUTSCH[lang] || null
}

/** Fehlertext aus der Antwort des Backends, sonst der Standardtext. */
export function agbFehlertext(err, standard) {
  const text = err?.response?.data?.error
  return typeof text === 'string' && text.trim() ? text : standard
}

/**
 * GET /api/public/agb, einmal je Seitenaufruf (Footer und Seite /agb teilen
 * sich die Antwort). Fehler = nicht in Kraft, ohne Ausnahme nach aussen.
 *
 * holen(pfad) liefert die JSON-Daten oder null. Bewusst NICHT ueber die
 * axios-Instanz aus api.js: die meldet bei 401/403 ab. Ein Backend ohne
 * diese Adresse (Frontend vor dem Backend live) koennte 403 liefern, und ein
 * angemeldeter Inhaber, der die Startseite ansieht, waere ausgeloggt.
 */
let geladen = null

export function ladeAgbOeffentlich(holen) {
  if (!geladen) {
    geladen = Promise.resolve()
      .then(() => holen('/api/public/agb'))
      .then(d => (d && typeof d === 'object' ? d : null))
      .catch(() => { geladen = null; return null })
  }
  return geladen
}

/** holen() fuer ladeAgbOeffentlich mit fetch, ohne Anmeldung. */
export function oeffentlichHolen(basis) {
  return pfad => fetch(`${basis}${pfad}`, { headers: { Accept: 'application/json' } })
    .then(r => (r.ok ? r.json() : null))
}

/** Nur fuer Tests. */
export function agbZwischenspeicherLeeren() {
  geladen = null
}

/**
 * Kasten "Verantwortlicher" auf /avv: eingeloggt die Angaben des Ladens,
 * sonst (oder wenn eine fehlt) der Platzhalter wie im Muster.
 */
export function avvLadenZeilen(laden) {
  const wert = (v, platzhalter) => (typeof v === 'string' && v.trim() ? v.trim() : platzhalter)
  return {
    name: wert(laden?.name, '[Name des Ladens]'),
    inhaber: wert(laden?.inhaber, '[Inhaber]'),
    adresse: wert(laden?.adresse, '[Anschrift]'),
  }
}
