// Konto loeschen: der Inhaber tippt den Satz in seiner Sprache. Erst dann
// geht der Knopf an, und das Frontend schickt {"bestaetigung":"LOESCHEN"}.
// Das Backend prueft nur dieses Wort, der Satz ist die Huerde fuer Menschen.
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
