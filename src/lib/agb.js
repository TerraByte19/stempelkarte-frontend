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
 */

/**
 * Dialog zeigen? Nur fuer den Inhaber selbst, wenn das Backend
 * zustimmungNoetig meldet. Im Support-Zugang nie: der Betreiber darf nicht
 * fuer den Laden zustimmen (das Backend lehnt es auch ab).
 */
export function agbDialogNoetig(me, { support = false } = {}) {
  if (support) return false
  return me?.agb?.zustimmungNoetig === true && typeof me.agb.version === 'string' && me.agb.version !== ''
}

/** Neue Fassung (es gab schon eine Zustimmung zu einer aelteren)? */
export function agbNeueFassung(me) {
  const a = me?.agb
  return !!a?.akzeptierteVersion && a.akzeptierteVersion !== a.version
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
 */
export function agbFassungsAnzeige(oeffentlich, fassungImText, entwurfStand) {
  if (!agbInKraft(oeffentlich)) return { text: entwurfStand, abweichung: false }
  const version = oeffentlich.version || ''
  return { text: `Fassung ${version}`, abweichung: version !== fassungImText }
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
