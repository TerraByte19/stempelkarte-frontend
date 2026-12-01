/**
 * Ein Formular fuer alles, was ein Laden von uns will (2026-11-09). Vorher
 * standen "Vorfuehrung buchen", "Wir richten deine Karte ein" und "Kontakt"
 * als drei Formulare auf der Seite, zwei davon direkt untereinander.
 *
 * Reine Logik ohne React, damit node --test sie pruefen kann. Das Backend
 * bleibt unveraendert: Frage und Einrichten gehen an /api/public/contact,
 * die Vorfuehrung an /api/public/termin und landet im Admin bei den Terminen.
 */

export const ANLIEGEN = ['frage', 'einrichten', 'vorfuehrung']
export const ARTEN = ['IM_LADEN', 'TELEFON', 'VIDEO']

export const LEER = {
  name: '', shop: '', email: '', phone: '', message: '',
  art: 'IM_LADEN', date: '', time: '', address: '', website: '',
}

/**
 * Alte Sprungmarken (#vorfuehrung, #einrichten) waehlen das passende
 * Anliegen vor. So bleiben Links von anderen Seiten gueltig.
 */
export function anliegenAusHash(hash) {
  const h = String(hash || '').replace(/^#/, '')
  return h === 'vorfuehrung' || h === 'einrichten' ? h : null
}

/** Was die alte Einrichten-Seite als Nachricht schickte, gleiche Form. */
export function einrichtenNachricht(form) {
  return ['[Karte einrichten lassen]',
    form.phone.trim() ? `Telefon: ${form.phone.trim()}` : null,
    form.message.trim() ? `Wunsch: ${form.message.trim()}` : null,
  ].filter(Boolean).join('\n')
}

/**
 * Wohin und was geschickt wird. { fehler } statt Anfrage, wenn eine Regel
 * fehlt, die das Browser-Pflichtfeld nicht abdeckt (Telefon ODER E-Mail).
 */
export function anfrageFuer(anliegen, form, lang) {
  if (anliegen === 'vorfuehrung') {
    if (!form.phone.trim() && !form.email.trim()) return { fehler: 'lp_termin_kontakt_fehlt' }
    return {
      pfad: '/api/public/termin',
      body: {
        name: form.name, shop: form.shop, email: form.email, phone: form.phone, art: form.art,
        date: form.date, time: form.time, address: form.art === 'IM_LADEN' ? form.address : '',
        message: form.message, language: lang, website: form.website,
      },
    }
  }
  const message = anliegen === 'einrichten' ? einrichtenNachricht(form) : form.message
  return {
    pfad: '/api/public/contact',
    body: { name: form.name, shop: form.shop, email: form.email, message, website: form.website },
  }
}

/** Datum als YYYY-MM-DD in Ortszeit, ohne UTC-Sprung um Mitternacht. */
export function iso(d) {
  const p = n => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}

/** 09:00 bis 20:00 in halben Stunden. */
export const ZEITEN = (() => {
  const out = []
  for (let h = 9; h <= 20; h++) {
    out.push(`${String(h).padStart(2, '0')}:00`)
    if (h < 20) out.push(`${String(h).padStart(2, '0')}:30`)
  }
  return out
})()
