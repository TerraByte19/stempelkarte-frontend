// Konto loeschen: der Inhaber tippt den Satz in seiner Sprache und sein
// Passwort. Erst dann geht der Knopf an, und das Frontend schickt
// {"bestaetigung":"LOESCHEN","passwort":"..."}. Das Backend prueft das Wort
// und das Passwort, der Satz ist die Huerde fuer Menschen.
export const SATZ = {
  de: 'Ja, ich will löschen',
  en: 'Yes, I want to delete',
  ar: 'نعم، أريد الحذف',
  tr: 'Evet, silmek istiyorum',
}

export function satzFuer(lang) {
  return SATZ[lang] || SATZ.de
}

// toLowerCase statt toLocaleLowerCase: auf einem tuerkischen Geraet wuerde
// aus "I" sonst ein punktloses "ı" und der deutsche Satz passte nie.
function glatt(text) {
  return String(text || '').normalize('NFC').replace(/،/g, ',').trim().replace(/\s+/g, ' ').toLowerCase()
}

/** Satz der Sprache oder der deutsche; Gross/klein und doppelte Leerzeichen egal. */
export function satzRichtig(eingabe, lang) {
  const e = glatt(eingabe)
  if (!e) return false
  return e === glatt(satzFuer(lang)) || e === glatt(SATZ.de)
}

/** Knopf an: Satz richtig und ein Passwort eingetippt (geprueft wird es im Backend). */
export function loeschenBereit(eingabe, passwort, lang) {
  return satzRichtig(eingabe, lang) && typeof passwort === 'string' && passwort.length > 0
}

/**
 * Attribute der beiden Felder. Browser und Passwort-Manager hielten das
 * Satz-Feld vor dem Passwort fuer den Benutzernamen und fuellten E-Mail und
 * Passwort von selbst ein - dann fehlte nur noch der Satz zum Loeschen.
 * Deshalb: kein Name mit "email"/"user"/"password", autoComplete off bzw.
 * one-time-code (gespeicherte Passwoerter fuellt der Browser dort nicht ein)
 * und die Abschalter der gaengigen Passwort-Manager (LastPass, 1Password,
 * Bitwarden, Dashlane). Das Passwort wird trotzdem von Hand getippt und vom
 * Backend geprueft.
 */
const OHNE_MANAGER = {
  'data-lpignore': 'true',
  'data-1p-ignore': 'true',
  'data-bwignore': 'true',
  'data-form-type': 'other',
}

export const SATZ_FELD = {
  name: 'konto-loeschen-satz',
  autoComplete: 'off',
  autoCorrect: 'off',
  autoCapitalize: 'off',
  spellCheck: 'false',
  ...OHNE_MANAGER,
}

export const PASSWORT_FELD = {
  name: 'konto-loeschen-bestaetigung',
  type: 'password',
  // one-time-code statt new-password: bei new-password boten Safari und
  // Chrome "Starkes Passwort vorschlagen" an (Fable-Pruefung 12.12.).
  // Gespeicherte Passwoerter fuellen beide in ein one-time-code-Feld nicht ein.
  autoComplete: 'one-time-code',
  ...OHNE_MANAGER,
}

/** Body fuer POST /api/shop/konto/loeschen. guthabenCents: bestaetigtes offenes Guthaben der Kunden. */
export function loeschenBody(passwort, guthabenCents) {
  return { bestaetigung: 'LOESCHEN', passwort, ...(guthabenCents > 0 ? { guthabenCents } : {}) }
}

/**
 * Haben Kunden noch Guthaben, lehnt das Backend mit 409 GUTHABEN_OFFEN ab und
 * nennt den Betrag. Den bestaetigt der Inhaber, dann geht es damit nochmal.
 * Sonst null.
 */
export function offenesGuthaben(status, data) {
  const cents = data?.offenCents
  return status === 409 && data?.code === 'GUTHABEN_OFFEN' && Number.isSafeInteger(cents) && cents > 0 ? cents : null
}

/**
 * Text-Schluessel fuer eine Ablehnung des Backends: 400 mit code
 * KONTO_GESCHUETZT = Demo-, Intern- oder geschuetzter Laden (laesst sich
 * nicht selbst loeschen), sonst 400 = Passwort falsch (den Satz prueft
 * schon der Knopf), 429 = zu viele Fehlversuche. Sonst null (dann die
 * Meldung des Backends oder der allgemeine Text).
 */
export function loeschFehlerSchluessel(status, code) {
  if (status === 400 && code === 'KONTO_GESCHUETZT') return 'konto_loeschen_geschuetzt'
  if (status === 400) return 'konto_loeschen_passwort_falsch'
  if (status === 429) return 'konto_loeschen_zu_viele'
  return null
}
