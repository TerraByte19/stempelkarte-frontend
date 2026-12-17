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

test('§ 1 bis § 18 mit § 12a, lueckenlos und mit Titel', () => {
  const erwartet = Array.from({ length: 18 }, (_, i) => i + 1)
  erwartet.splice(12, 0, '12a')
  assert.deepEqual(AGB_ABSCHNITTE.map(a => a.nr), erwartet)
  for (const a of AGB_ABSCHNITTE) {
    assert.ok(a.titel && a.titel.trim(), `§ ${a.nr} ohne Titel`)
    assert.ok(a.absaetze.length > 0, `§ ${a.nr} ohne Absatz`)
  }
})

test('Verweise "§ x Abs. y" zeigen auf vorhandene Absaetze', () => {
  const anzahl = Object.fromEntries(AGB_ABSCHNITTE.map(a => [a.nr, a.absaetze.length]))
  const treffer = [...text.matchAll(/§ (\d+a?) Abs\. (\d+)/g)]
  assert.ok(treffer.length > 0)
  for (const [, p, abs] of treffer) {
    assert.ok(anzahl[p] >= Number(abs), `§ ${p} Abs. ${abs} gibt es nicht`)
  }
  // Auch Verweise innerhalb eines Paragraphen ("siehe Abs. 7", "regelt Abs. 7").
  for (const a of AGB_ABSCHNITTE) {
    const eigen = agbVolltext([a]).replace(/§ \d+a? Abs\. \d+/g, '')
    for (const [, abs] of eigen.matchAll(/Abs\. (\d+)/g)) {
      assert.ok(a.absaetze.length >= Number(abs), `§ ${a.nr}: Abs. ${abs} gibt es nicht`)
    }
  }
})

test('Kernpunkte aus dem Entwurf sind drin', () => {
  for (const muss of [
    'Unternehmern im Sinne von § 14 BGB',
    'stimmt der Kunde diesen AGB und dem AVV (§ 14) per Häkchen zu',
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

test('Stand 15.12. Daten-Export: § 12a Anbieterwechsel, § 15 Abs. 4, § 12 Abs. 7 und 8', () => {
  // Frage 8 (Data Act): Wechsel mit hoechstens 2 Monaten Frist, 30 Tage Uebergang, kostenlos.
  assert.match(absatz('12a', 1), /Abweichend von § 12 Abs\. 2 kann der Kunde jederzeit in Textform verlangen/)
  assert.match(absatz('12a', 1), /höchstens 2 Monate/)
  assert.match(absatz('12a', 2), /höchstens 30 Tagen\. Der Kunde kann sie einmal verlängern/)
  assert.match(absatz('12a', 4), /mindestens 30 Tage herunterladen/)
  // Umfang = Inhalt der ZIP (Backend DatenExportService), ohne Passwoerter und Schluessel.
  assert.match(absatz('12a', 5), /„Alle Daten herunterladen“ im Profil der App/)
  assert.match(absatz('12a', 5), /Nicht enthalten sind Passwörter, Zugangsschlüssel und Zahlungen an Stampit/)
  assert.match(absatz('12a', 5), /auch während einer Sperre nach § 11 Abs\. 3/)
  assert.equal(absatz('12a', 6).split('\n')[1], 'Der Wechsel kostet nichts.')
  assert.match(absatz('12a', 7), /nicht genutzten vollen Monate/)
  assert.match(absatz(12, 5), /Bei einem Wechsel nach § 12a gilt § 12a Abs\. 7/)
  assert.match(absatz(12, 7), /alle Daten seines Ladens \(§ 12a Abs\. 5\) noch 30 Tage/)
  assert.match(absatz(12, 8), /Der Kunde lädt seine Daten selbst herunter \(§ 12a Abs\. 5\)/)
  // Frage 6: Datensicherung ueber den Export, Verjaehrung rueckt auf Abs. 6.
  assert.match(absatz(15, 4), /sichert die Daten seines Ladens regelmäßig über „Alle Daten herunterladen“/)
  assert.match(absatz(15, 6), /verjähren in einem Jahr/)
})

test('Zustimmung per Häkchen: nur Unternehmer, Selbst-Anmeldung und Einrichtung durch Stampit, neue Fassungen', () => {
  // Kein Haken "beim Vertragsschluss" (der ist auf der Bezahlseite von Stripe, dort gibt es keinen).
  assert.doesNotMatch(text, /Häkchen beim Vertragsschluss/)
  assert.doesNotMatch(text, /Eine Selbst-Anmeldung auf der Website gibt es derzeit nicht/)
  assert.match(absatz(1, 3), /Mit Verbrauchern \(§ 13 BGB\) schließt Stampit keine Verträge/)
  // Eigener Haken (Frage 27): bei der Anmeldung und im Dialog nach dem Login.
  assert.match(absatz(1, 3), /Der Kunde bestätigt mit einem eigenen Häkchen, dass er in Ausübung/)
  assert.match(absatz(5, 2), /soweit Stampit das dort anbietet, oder über das Kontaktformular/)
  assert.match(absatz(5, 2), /Bei der Selbst-Anmeldung stimmt der Kunde diesen AGB und dem AVV \(§ 14\) per Häkchen zu und bestätigt mit einem eigenen Häkchen, dass er als Unternehmer handelt/)
  assert.match(absatz(5, 2), /gibt er beide Erklärungen auf dieselbe Weise nach dem ersten Anmelden in der App/)
  assert.match(absatz(17, 6), /Jede neue Fassung zeigt die App nach dem Anmelden mit einem Häkchen zur Zustimmung an, bis der Kunde zugestimmt hat/)
  // Passt zum Haken im Dialog: "Sie gelten ab heute für meinen Laden."
  assert.match(absatz(17, 6), /gilt die neue Fassung ab diesem Tag/)
})

test('§ 5 Abs. 4 (Frage 11): Preis der Bezahlseite, kein Umstellen danach', () => {
  assert.match(absatz(5, 4), /Es gilt der Preis, den die Bezahlseite zeigt\. Ändert Stampit den Preis des Kunden, während die Seite offen ist, wird sie ungültig, und der Kunde beginnt neu\./)
  assert.doesNotMatch(text, /stellt Stampit das neue Abo automatisch auf den aktuellen Preis um/)
})

test('§ 11 Abs. 4 (Frage 18): keine Loeschung waehrend der Sperre, erst nach Vertragsende', () => {
  assert.match(absatz(11, 4), /Während der Sperre löscht Stampit keine Daten\. Gelöscht wird erst nach dem Ende des Vertrags \(§ 12 Abs\. 7\)\./)
  // § 6 Abs. 5 und § 12 Abs. 7 bleiben, solange die Nichtzahler-Loeschung aus ist
  // (kein Vertragsende nach 2 Monaten Sperre, keine Mail dazu im Code).
  assert.doesNotMatch(text, /2 Monate nach der Sperre/)
})

test('Guthabenkarte in § 3, § 11 und § 12: freigeschaltet, Sperre, keine automatische Loeschung', () => {
  assert.match(absatz(3, 2), /Guthabenkarte und Gutscheine mit Guthabenstand, wenn Stampit sie für den Kunden einzeln freischaltet\. Ein Anspruch auf die Freischaltung besteht nicht/)
  // Backend: nur aufladen und ausstellen rufen GuthabenSchalter.pruefeVerkauf (402 bei Sperre).
  const sperre = absatz(11, 4)
  assert.match(sperre, /auch während der Sperre am Scanner Guthaben abbuchen, den Stand ansehen und Buchungen zurücknehmen/)
  assert.match(sperre, /schon verkaufte Gutscheine weiter einlösen\. Guthaben aufladen und neue Gutscheine verkaufen kann er nicht\./)
  // LadenLoeschService.guthabenSchutz, von Hand nur mit bestaetigtem Betrag.
  assert.match(absatz(12, 7), /auch abgelaufenes, oder gibt es nicht abgeholte Gutscheine, löscht Stampit die Daten nicht automatisch\. Stampit löscht sie erst, wenn kein Guthaben mehr offen ist, oder von Hand, wenn der Kunde die Löschung trotzdem verlangt\./)
})

test('§ 13 Abs. 7 Guthabenkarte: nur der Stand, kein Geld, kein Kassensystem', () => {
  const a = absatz(13, 7)
  for (const satz of [
    'führt Stampit für ihn nur den Stand des Guthabens.',
    'Aussteller und Schuldner des Guthabens ist allein der Kunde.',
    'Stampit nimmt dafür kein Geld entgegen.',
    'Stampit ist kein Kassensystem; Kassenführung, Belege und Steuern sind Sache des Kunden.',
  ]) assert.ok(a.includes(satz), satz)
})

test('§ 3 Guthaben nur im Laden, keine Tagesgrenze (Backend GuthabenStandort, 17.12.)', () => {
  const abs = AGB_ABSCHNITTE.find(a => a.nr === 3).absaetze.map((_, i) => absatz(3, i + 1)).find(x => x.includes('technisch begrenzen'))
  assert.ok(abs, 'Absatz zur technischen Begrenzung in § 3')
  assert.match(abs, /Ist die Standort-Pflicht für den Laden aktiv, kann der Scanner nur innerhalb von 100 Metern um den hinterlegten Ladenstandort stempeln\./)
  assert.match(abs, /Guthaben bucht der Scanner nur im Laden: Aufladen, Abbuchen, Zurücknehmen und das Verkaufen von Gutscheinen gehen nur innerhalb von 100 Metern um den hinterlegten Standort des Ladens oder einer Filiale/)
  assert.match(abs, /Ohne hinterlegten Ladenstandort lässt sich am Scanner kein Guthaben buchen\. Eine Ausnahme kann nur Stampit einrichten\./)
  assert.match(abs, /Ein Tageslimit für den Verkauf von Guthaben gibt es nicht\./)
  assert.doesNotMatch(text, /Tagesgrenze/)
})
