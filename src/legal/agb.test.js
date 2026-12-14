import { test } from 'node:test'
import assert from 'node:assert/strict'
import { AGB_ABSCHNITTE, AGB_ENTWURF_STAND, AGB_FASSUNG, agbVolltext } from './agb.de.js'
import { ANGEBOTENE_KARTENARTEN } from '../lib/kartenarten.js'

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

const absatz = (nr, abs) => agbVolltext([{ ...AGB_ABSCHNITTE.find(a => a.nr === nr), titel: '', absaetze: [AGB_ABSCHNITTE.find(a => a.nr === nr).absaetze[abs - 1]] }])

test('Stand 15.12. (Rechtspruefung): Zahlung und Kuendigung', () => {
  // Frage 22: Vertragspartner bei Stripe.
  assert.match(absatz(10, 1), /Stripe Payments Europe, Limited, Dublin, Irland/)
  // Frage 14: das Stripe-Mandat sagt 2 Tage, nicht 1.
  assert.match(absatz(10, 4), /spätestens 2 Kalendertage vor der Abbuchung/)
  assert.doesNotMatch(text, /1 Kalendertag/)
  // Frage 5: Auf der Stripe-Bezahlseite gibt es kein AGB-Haekchen (keine consent_collection).
  assert.doesNotMatch(text, /Ich akzeptiere die AGB/)
  // Z4: Den Bereich „Dein Preis“ gibt es nur auf der Website, nicht in der iPhone-App.
  assert.doesNotMatch(text, /in der App unter „Dein Preis“/)
  assert.equal(text.match(/im Bereich „Dein Preis“ auf www\.stampit-app\.de/gi)?.length, 4)
  // Frage 10: Kuendigung auch per E-Mail.
  assert.match(absatz(12, 3), /oder per E-Mail an info@stampit-app\.de/)
  // Frage 11: Sonderpreis nur mit Zustimmung; § 9 nennt Preis, Tag und Kuendigungsrecht.
  assert.match(absatz(8, 1), /Einen vereinbarten Sonderpreis ändert Stampit nur mit Zustimmung des Kunden/)
  assert.match(absatz(9, 1), /nennt dabei den neuen Preis, den Tag, ab dem er gilt, und das Kündigungsrecht/)
  // Frage 12 und 9: Rueckstand von zwei Monatsentgelten, anteilige Erstattung bei wichtigem Grund.
  assert.match(absatz(12, 6), /Zahlungsrückstand in Höhe von mindestens zwei Monatsentgelten/)
  assert.match(absatz(12, 5), /aus wichtigem Grund früher, erstattet Stampit gezahlte Entgelte für die Zeit danach anteilig/)
})

test('Stand 15.12. (Rechtspruefung): Leistung, Haftung, Aenderungen', () => {
  // Frage 29: die AGB beschreiben nur die Kartenarten, die Laeden neu anlegen koennen.
  if (ANGEBOTENE_KARTENARTEN.length === 1 && ANGEBOTENE_KARTENARTEN[0] === 'STAMP') {
    assert.ok(text.includes('Kartenart: Stempelkarte'))
    assert.doesNotMatch(text, /Mitgliedskarte|10er-Karte/)
  }
  assert.match(absatz(3, 3), /Einigen sich beide nicht innerhalb von 4 Wochen/)
  assert.match(absatz(3, 7), /triftigen Grund/)
  // Frage 6 und 28: kein Hoechstbetrag, kein Gerichtsstand.
  assert.doesNotMatch(text, /Höchstbetrag|letzten 12 Monate|Gerichtsstand/)
  assert.match(absatz(15, 3), /haftet Stampit wie für eigenes Verschulden/)
  // Frage 30: Freistellung nur bei Verschulden.
  assert.match(absatz(13, 3), /soweit er die Rechtsverletzung zu vertreten hat/)
  // Frage 16: Wichtiges nur mit ausdruecklicher Zustimmung.
  assert.match(absatz(17, 2), /nur mit ausdrücklicher Zustimmung des Kunden/)
  assert.match(absatz(17, 5), /gilt die alte Fassung weiter/)
  // Frage 17: Komplettsperre mit Vorwarnung.
  assert.match(absatz(11, 9), /Vorher informiert Stampit den Kunden per E-Mail über den Grund/)
})
