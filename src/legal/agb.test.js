import { test } from 'node:test'
import assert from 'node:assert/strict'
import { AGB_ABSCHNITTE, AGB_ENTWURF_STAND, AGB_FASSUNG, agbVolltext } from './agb.de.js'

/**
 * Der AGB-Text auf /agb kommt aus dem Entwurf im Vault. Dort stehen
 * interne Notizen, Entscheidungsvermerke und offene Fragen - die duerfen
 * nicht auf die oeffentliche Seite.
 */

const text = agbVolltext()

test('keine internen Notizen, Entscheidungen oder offenen Fragen', () => {
  const verboten = [
    /\[/, /\]/,                      // [OFFEN: ...], [vom Anwalt pruefen]
    /OFFEN/, /Entscheidung/, /Anwalt/, /Kanzlei/, /prüfen lassen/,
    /Koordinator/, /Sandbox/, /Testmodus/, /Live-Modus/, /Render-Variable/,
    /STRIPE_/, /consent_collection/, /Branch/, /im Code/i, /noch nicht gebaut/i,
    /von Hand eingetragen|trägt ihn von Hand/, /Zur Einordnung/, /Widerspruch/,
    /Daily\//, /Projects\//, /\.java/, /\.jsx?\b/,
  ]
  for (const muster of verboten) {
    assert.doesNotMatch(text, muster, `verbotenes Muster ${muster}`)
  }
})

test('§ 1 bis § 18, lueckenlos und mit Titel', () => {
  assert.deepEqual(AGB_ABSCHNITTE.map(a => a.nr), Array.from({ length: 18 }, (_, i) => i + 1))
  for (const a of AGB_ABSCHNITTE) {
    assert.ok(a.titel && a.titel.trim(), `§ ${a.nr} ohne Titel`)
    assert.ok(a.absaetze.length > 0, `§ ${a.nr} ohne Absatz`)
  }
})

test('Verweise "§ x Abs. y" zeigen auf vorhandene Absaetze', () => {
  const anzahl = Object.fromEntries(AGB_ABSCHNITTE.map(a => [a.nr, a.absaetze.length]))
  const treffer = [...text.matchAll(/§ (\d+) Abs\. (\d+)/g)]
  assert.ok(treffer.length > 0)
  for (const [, p, abs] of treffer) {
    assert.ok(anzahl[p] >= Number(abs), `§ ${p} Abs. ${abs} gibt es nicht`)
  }
  // Auch Verweise innerhalb eines Paragraphen ("siehe Abs. 7", "regelt Abs. 7").
  for (const a of AGB_ABSCHNITTE) {
    const eigen = agbVolltext([a]).replace(/§ \d+ Abs\. \d+/g, '')
    for (const [, abs] of eigen.matchAll(/Abs\. (\d+)/g)) {
      assert.ok(a.absaetze.length >= Number(abs), `§ ${a.nr}: Abs. ${abs} gibt es nicht`)
    }
  }
})

test('Kernpunkte aus dem Entwurf sind drin', () => {
  for (const muss of [
    'Unternehmern im Sinne von § 14 BGB',
    'Beim ersten Anmelden in der App stimmt der Kunde diesen AGB per Häkchen zu',
    '49 € im Monat',
    'SEPA-Basislastschrift',
    'https://www.stampit-app.de/avv',
    'https://www.stampit-app.de/agb',
    'UN-Kaufrechts',
  ]) {
    assert.ok(text.includes(muss), `fehlt: ${muss}`)
  }
})

test('keine Geviertstriche (Hausregel)', () => {
  assert.doesNotMatch(text, /—/)
})

test('Fassung: Kennung passt in die Backend-Spalte, Entwurfs-Stand ist gesetzt', () => {
  // null = Entwurf. Sonst dieselbe Kennung wie AGB_VERSION (max. 40 Zeichen).
  assert.ok(AGB_FASSUNG === null || (typeof AGB_FASSUNG === 'string'
    && AGB_FASSUNG.trim() === AGB_FASSUNG && AGB_FASSUNG.length > 0 && AGB_FASSUNG.length <= 40))
  assert.ok(typeof AGB_ENTWURF_STAND === 'string' && AGB_ENTWURF_STAND.includes('Entwurf'))
})
