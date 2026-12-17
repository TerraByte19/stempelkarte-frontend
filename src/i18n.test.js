import { test } from 'node:test'
import assert from 'node:assert/strict'
import { translations } from './i18n.js'

/**
 * Jeder sichtbare Text braucht alle vier Sprachen.
 *
 * Ein fehlender Schluessel faellt beim Build NICHT auf: t() faellt still auf
 * Deutsch zurueck und zeigt sonst den rohen Schluesselnamen. In einem
 * arabischen Laden sieht der Kunde dann "scan_points_book" auf dem
 * Bildschirm, und gemerkt wird es erst, wenn sich jemand beschwert.
 *
 * Deutsch ist die Referenz, weil dort neue Texte zuerst entstehen.
 */

const REFERENZ = 'de'

test('en hat jeden deutschen Schluessel', () => {
  const fehlt = Object.keys(translations[REFERENZ])
    .filter(k => !(k in translations.en))
  assert.deepEqual(fehlt, [], `fehlende en-Schluessel: ${fehlt.join(', ')}`)
})

test('ar hat jeden deutschen Schluessel', () => {
  const fehlt = Object.keys(translations[REFERENZ])
    .filter(k => !(k in translations.ar))
  assert.deepEqual(fehlt, [], `fehlende ar-Schluessel: ${fehlt.join(', ')}`)
})

test('tr hat jeden deutschen Schluessel', () => {
  const fehlt = Object.keys(translations[REFERENZ])
    .filter(k => !(k in translations.tr))
  assert.deepEqual(fehlt, [], `fehlende tr-Schluessel: ${fehlt.join(', ')}`)
})

test('kein Schluessel ohne deutsches Gegenstueck', () => {
  // Andersherum ebenfalls: ein Schluessel, den es nur auf Englisch gibt,
  // ist meistens ein Tippfehler im deutschen Block.
  for (const lang of ['en', 'ar', 'tr']) {
    const ueberzaehlig = Object.keys(translations[lang])
      .filter(k => !(k in translations[REFERENZ]))
    assert.deepEqual(ueberzaehlig, [],
      `${lang} hat Schluessel ohne de-Gegenstueck: ${ueberzaehlig.join(', ')}`)
  }
})

test('kein Text ist leer', () => {
  for (const [lang, texte] of Object.entries(translations)) {
    for (const [key, wert] of Object.entries(texte)) {
      assert.ok(typeof wert === 'string' && wert.trim() !== '',
        `${lang}.${key} ist leer`)
    }
  }
})

/**
 * Altlast, bewusst geduldet.
 *
 * Diese fuenf Texte tragen seit jeher einen Geviertstrich. Sie hier
 * aufzulisten statt sie stillschweigend umzuschreiben, hat einen Grund:
 * es sind ausgelieferte Texte, die Kunden und Laeden taeglich sehen, und
 * Satzzeichen in Produkttexten ungefragt zu aendern ist keine Aufraeumarbeit,
 * sondern eine Produktentscheidung. Wer sie angeht, streicht den Schluessel
 * hier - der Test faengt ihn dann ab, falls der Strich zurueckkommt.
 */
const ALTLAST_GEVIERTSTRICH = new Set([
  'dash_no_cards', 'cards_empty', 'scan_redeemed_sub',
  'scan_almost', 'stat_no_history',
])

test('keine neuen Geviertstriche in Nutzertexten', () => {
  // Hausregel aus der CLAUDE.md: normale Bindestriche. Der Geviertstrich
  // rutscht beim Schreiben leicht durch und faellt niemandem auf, bis er
  // in einer Mail oder auf einer Wallet-Karte steht.
  const treffer = []
  for (const [lang, texte] of Object.entries(translations)) {
    for (const [key, wert] of Object.entries(texte)) {
      if (ALTLAST_GEVIERTSTRICH.has(key)) continue
      if (wert.includes('—')) treffer.push(`${lang}.${key}`)
    }
  }
  assert.deepEqual(treffer, [], `Geviertstrich in: ${treffer.join(', ')}`)
})

test('die Altlast-Liste ist nicht laenger noetig als sie muss', () => {
  // Faellt ein Text von der Liste weg, weil ihn jemand bereinigt hat, soll
  // das auffallen - sonst waechst die Liste zu und niemand raeumt je auf.
  for (const key of ALTLAST_GEVIERTSTRICH) {
    assert.ok(translations.de[key]?.includes('—'),
      `${key} traegt keinen Geviertstrich mehr - bitte aus ALTLAST_GEVIERTSTRICH streichen`)
  }
})

test('Adressen: nur info@stampit-app.de, nie die fremde Domain stampit.de', () => {
  for (const [lang, t] of Object.entries(translations)) {
    for (const [key, wert] of Object.entries(t)) {
      assert.ok(!wert.includes('@stampit.de'), `${lang}.${key} nennt stampit.de`)
    }
    assert.ok(t.lp_contact_err.includes('info@stampit-app.de'), `${lang}.lp_contact_err`)
  }
})

test('Zahlungs-Hinweise nennen die echten Knoepfe', () => {
  // Die Hinweise nach einer geplatzten Abbuchung erklaeren den Weg zum
  // Nachzahlen ("Dein Preis" -> "Zahlung pruefen" -> "Jetzt zahlen" bei
  // Stripe). Wird ein Knopf umbenannt, muss der Hinweis mitziehen.
  for (const [lang, t] of Object.entries(translations)) {
    for (const key of ['zahlung_fehlgeschlagen_text', 'zahlung_fehlgeschlagen_gesperrt',
      'zahlung_fehlgeschlagen_ohne', 'zahlung_dash_frist_text']) {
      assert.ok(t[key].includes(t.zahlung_pruefen), `${lang}.${key} nennt "${t.zahlung_pruefen}" nicht`)
    }
    assert.ok(t.zahlung_dash_frist_text.includes(t.preis_title), `${lang}.zahlung_dash_frist_text nennt "${t.preis_title}" nicht`)
    for (const key of ['zahlung_fehlgeschlagen_text', 'zahlung_dash_frist_text']) {
      assert.ok(t[key].includes('{datum}'), `${lang}.${key} ohne {datum}`)
    }
  }
})

/**
 * Sprachpruefung Arabisch/Tuerkisch: Fehler, die schon einmal live standen
 * und die beim Lesen des deutschen Textes niemandem auffallen.
 */
test('ar sagt fuer den Stempel immer ختم, nie طابع (Briefmarke)', () => {
  for (const [key, wert] of Object.entries(translations.ar)) {
    // "الطابعة" ist der Drucker und bleibt erlaubt.
    assert.doesNotMatch(wert, /طوابع|طابع(?!ة)/, `ar.${key}`)
  }
})

test('ar und tr benutzen keine deutschen Anfuehrungszeichen', () => {
  for (const lang of ['ar', 'tr']) {
    for (const [key, wert] of Object.entries(translations[lang])) {
      assert.doesNotMatch(wert, /„/, `${lang}.${key}`)
    }
  }
})

test('ar: Masse und Minusbetraege stehen nicht verkehrt herum', () => {
  // Nach arabischen Buchstaben dreht der Browser "480×150" zu "150×480" und
  // schiebt das Minus hinter die Zahl. Das unsichtbare Zeichen U+200E davor
  // verhindert das.
  for (const [key, wert] of Object.entries(translations.ar)) {
    assert.doesNotMatch(wert, /(?<![\d\u200e])\d+[×x]\d/, `ar.${key}`)
    assert.doesNotMatch(wert, /(^|[^\d\u200e])-\d/, `ar.${key}`)
    assert.doesNotMatch(wert, /(^|[^\u200e])\+[\d{]/, `ar.${key}`)
  }
})

test('ar: nach einer Zahl steht kein Wort, das nur bei 3 bis 10 stimmt', () => {
  // "3 أختام" ist richtig, "12 أختام" falsch. Deshalb "الأختام: {n}".
  for (const [key, wert] of Object.entries(translations.ar)) {
    assert.doesNotMatch(wert, /\{\w+\} (أختام|فروع|أسطر|مواقع|آراء|عمليات)/, `ar.${key}`)
  }
})

test('jeder feste t()-Schluessel im Code hat einen deutschen Text', async () => {
  // Fehlt er, steht der rohe Schluesselname in der Oberflaeche. Die Pruefung
  // oben vergleicht nur die Sprachen untereinander, nicht mit dem Code.
  // Zusammengesetzte Schluessel (t('einr_b_' + b)) prueft das nicht.
  const fs = await import('node:fs')
  const path = await import('node:path')
  const { fileURLToPath } = await import('node:url')
  const wurzel = path.dirname(fileURLToPath(import.meta.url))
  const fehlt = []
  const lies = ordner => {
    for (const e of fs.readdirSync(ordner, { withFileTypes: true })) {
      const p = path.join(ordner, e.name)
      if (e.isDirectory()) lies(p)
      else if (/\.jsx?$/.test(e.name) && !e.name.includes('.test.')) {
        for (const m of fs.readFileSync(p, 'utf8').matchAll(/\bt\(\s*['"]([A-Za-z0-9_]+)['"]\s*[,)]/g)) {
          if (!(m[1] in translations.de)) fehlt.push(`${m[1]} (${path.relative(wurzel, p)})`)
        }
      }
    }
  }
  lies(wurzel)
  assert.deepEqual(fehlt, [], `Schluessel ohne Text: ${fehlt.join(', ')}`)
})
