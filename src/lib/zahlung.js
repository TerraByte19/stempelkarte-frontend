import { istApp } from './plattform.js'

// Zahlung per SEPA-Lastschrift ueber Stripe: Aufbereitung des Stands aus
// GET /api/shop/tarif. Gerechnet und entschieden wird im Backend
// (service.ZahlungService); hier steht nur, was die App zeigt.

/** 4900 -> "49 €", 100800 -> "1.008 €", 3950 -> "39,50 €". */
export function betrag(cent) {
  const stellen = cent % 100 === 0 ? 0 : 2
  const zahl = new Intl.NumberFormat('de-DE', {
    minimumFractionDigits: stellen, maximumFractionDigits: stellen,
  }).format(cent / 100)
  return `${zahl} €`
}

/**
 * Was der Abschnitt "Dein Preis" zur Zahlung zeigt:
 *   AUS         nichts (Zahlung nicht moeglich: Kette/auf Anfrage, fester
 *               Preis 0 €, Stripe aus)
 *   EINRICHTEN  Zahlweise waehlen und zur Bezahlseite - auch bei festem
 *               Preis (die Zahlweisen nennen dann dessen Betraege)
 *   LAEUFT      eingerichtet, naechste Abbuchung, Kundenportal
 *   FEHLER      Abbuchung fehlgeschlagen, Kundenportal
 *   KONTAKT     Frist oder Sperre wegen der Zahlung, aber online nicht
 *               einrichtbar (Kette, auf Anfrage): der Laden soll schreiben
 */
export function zahlungAnsicht(stand) {
  if (!stand || !stand.zahlungStatus) return { modus: 'AUS' }
  // Konto wird geloescht: nichts mehr anbieten (Backend lehnt checkout ab).
  if (stand.sperrGrund === 'LOESCHUNG') return { modus: 'AUS' }
  const status = stand.zahlungStatus
  if (status === 'EINGERICHTET') {
    return {
      modus: 'LAEUFT',
      zahlweise: stand.zahlweise || null,
      naechste: stand.naechsteAbbuchung || null,
      gekuendigt: stand.zahlungGekuendigt === true,
    }
  }
  if (status === 'FEHLGESCHLAGEN') {
    return { modus: 'FEHLER', gesperrtAb: stand.schonfristBis || null, gesperrt: stand.testVorbei === true }
  }
  if (stand.zahlungMoeglich === true && Array.isArray(stand.zahlweisen) && stand.zahlweisen.length > 0) {
    return { modus: 'EINRICHTEN', beendet: status === 'BEENDET' }
  }
  // Der Hinweis auf dem Dashboard fuehrt hierher: nie ohne Weg weiter.
  if (stand.sperrGrund === 'ZAHLUNG') return { modus: 'KONTAKT' }
  return { modus: 'AUS' }
}

/**
 * Laeuft der Gratis-Monat noch? Nur dann steht beim Einrichten, dass erst
 * danach abgebucht wird. Grund TEST ohne Schonfrist und ohne Sperre heisst:
 * das Testende liegt in der Zukunft. Laeden ohne Gratis-Monat starten gleich
 * in der Schonfrist, bezahlte haben keinen Grund. Fehlt etwas: nichts behaupten.
 */
export function gratisMonatLaeuft(stand) {
  return stand?.sperrGrund === 'TEST' && stand.inSchonfrist === false && stand.testVorbei === false
}

/** Die waehlbaren Zahlweisen mit fertigen Betraegen. Leer, wenn es keine gibt. */
export function zahlweisen(stand) {
  if (!stand || !Array.isArray(stand.zahlweisen)) return []
  return stand.zahlweisen.map(z => ({
    id: z.id,
    monate: z.monate,
    monat: betrag(z.monatCent),
    zeitraum: betrag(z.zeitraumCent),
  }))
}

/** Betrag im Monat bei der Zahlweise, die der Laden gewaehlt hat. Null = unbekannt. */
export function preisDerZahlweise(stand) {
  const z = zahlweisen(stand).find(x => x.id === stand?.zahlweise)
  return z ? z.monat : null
}

/**
 * Hinweis auf dem Dashboard, wenn die Sperre von der Zahlung kommt:
 * { gesperrt, beendet, bis } oder null.
 */
export function zahlungsHinweis(stand) {
  if (!stand || stand.sperrGrund !== 'ZAHLUNG') return null
  return {
    gesperrt: stand.testVorbei === true,
    beendet: stand.zahlungStatus === 'BEENDET',
    bis: stand.schonfristBis || null,
  }
}

/**
 * Hinweis zur Testphase auf dem Dashboard (Daten aus GET /api/shop/me):
 * { titel, text }, je [Schluessel, Werte] fuer t(). selbst = der Laden kann
 * die Zahlung selbst einrichten; preis = preisZeile(tarif).
 *
 * "Dein Gratis-Monat ist vorbei" nur, wenn das Backend gratisMonat === true
 * meldet. Ohne Gratis-Monat (E-Mail hatte schon einen) und beim alten
 * Backend ohne das Feld steht der neutrale Text.
 */
export function testHinweis(standort, { selbst = false, preis = null } = {}) {
  const gesperrt = standort.testVorbei === true
  const schon = !gesperrt && standort.testTage === 0
  const gratis = standort.gratisMonat === true
  const titel = gesperrt ? ['test_vorbei_title']
      : schon ? [gratis ? 'test_schon_title' : 'test_ohne_title']
      : standort.testTage > 1 ? ['test_tage_title', { tage: standort.testTage }]
      : ['test_letzter_title']
  const text = gesperrt
      ? [gratis ? (selbst ? 'test_vorbei_text_zahlung' : 'test_vorbei_text')
          : (selbst ? 'test_ohne_vorbei_text_zahlung' : 'test_ohne_vorbei_text')]
      : schon ? (standort.schonfristTage > 1
          ? [selbst ? 'test_schon_text_zahlung' : 'test_schon_text', { tage: standort.schonfristTage }]
          : [selbst ? 'test_schon_text_1_zahlung' : 'test_schon_text_1'])
      : preis?.betrag ? [selbst ? 'test_tage_text_zahlung' : 'test_tage_text', { preis: preis.betrag }]
      // Preis noch nicht geladen oder Abruf fehlgeschlagen: nichts behaupten.
      : preis ? ['test_tage_text_anfrage']
      : ['test_tage_text_ohne']
  return { titel, text }
}

/** ISO-Zeitpunkt -> "08.12.2026" (Berliner Datum). Leer bei Unsinn. */
export function datum(iso) {
  if (!iso) return ''
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  return new Intl.DateTimeFormat('de-DE', {
    timeZone: 'Europe/Berlin', day: '2-digit', month: '2-digit', year: 'numeric',
  }).format(d)
}

/**
 * Promo-Code (oder Gutschein) am Abo des Ladens fuer das Admin-Panel:
 * "Code: HERBST20" oder null. Angelegt werden die Codes im Stripe-Dashboard.
 */
export function promoText(shop) {
  const code = typeof shop?.promoCode === 'string' ? shop.promoCode.trim() : ''
  return code ? `Code: ${code}` : null
}

/** Frage beim Setzen des festen Preises im Admin-Panel. */
export function festpreisFrage(name) {
  return `Fester Monatspreis für "${name}" in Euro (netto), 0 oder ab 1 €. Gilt dauerhaft.

Zahlt der Laden per Lastschrift, gilt der neue Preis ab der nächsten Abbuchung (keine anteilige Verrechnung).

0 € = dauerhaft frei, nie gesperrt. Eine laufende Lastschrift wird zum Ende des bezahlten Zeitraums gekündigt.

Leer lassen = Preis nach Regel (49 €, Filialen extra).`
}

/**
 * Fester Preis in Cent: null (Regel gilt wieder), 0 oder 1 bis 1000 €.
 * Centbetraege unter 1 € lehnt auch das Backend ab.
 */
export function festpreisGueltig(cent) {
  if (cent === null) return true
  return Number.isInteger(cent) && (cent === 0 || (cent >= 100 && cent <= 100000))
}

/**
 * Meldung nach "Laden erstellen" im Admin-Panel. Hatte die E-Mail schon
 * einmal den Gratis-Monat, startet der Laden ohne (Backend, ShopService);
 * dann steht der Hinweis des Backends dabei.
 */
export function anlageMeldung(data) {
  const basis = `Laden "${data?.name}" erstellt! Max Tokens: ${data?.maxTokens}`
  if (data?.gratisMonat === false && data?.hinweis) return `${basis}\n\n${data.hinweis}`
  return basis
}

/** Schild fuer die Ladenzeile im Admin-Panel: [Text, Farbe] oder null. */
export function zahlungSchild(shop) {
  if (!shop || !shop.zahlungStatus || shop.zahlungStatus === 'OHNE') return null
  if (shop.zahlungStatus === 'FEHLGESCHLAGEN') return ['Lastschrift fehlgeschlagen', 'rot']
  if (shop.zahlungStatus === 'BEENDET') return ['Lastschrift beendet', 'rot']
  const wie = { MONAT: 'monatlich', JAHR: 'jährlich', ZWEI_JAHRE: '2 Jahre' }[shop.zahlweise]
  const text = wie ? `Lastschrift ${wie}` : 'Lastschrift'
  return [shop.zahlungGekuendigt ? `${text}, gekündigt` : text, shop.zahlungGekuendigt ? 'orange' : 'gruen']
}

/**
 * Laden-App (Apple 3.1.1): kein Preis, keine Zahlung. Ist der Laden nach
 * Testphase oder wegen der Zahlung gesperrt, zeigt die App nur "gesperrt,
 * wende dich an Stampit". Bei einer Loeschung zeigt das Dashboard deren Kasten.
 */
export function appKontoGesperrt(stand) {
  return !!stand && stand.testVorbei === true && stand.sperrGrund !== 'LOESCHUNG'
}

/**
 * Sperr-Meldungen des Servers (402 TEST_VORBEI/TARIF) nennen "Zahlung" und
 * "Dein Preis". In der App steht stattdessen dieser Text-Schluessel; null =
 * Meldung unveraendert lassen.
 */
export function appSperrSchluessel(data) {
  return data && (data.code === 'TEST_VORBEI' || data.code === 'TARIF') ? 'app_gesperrt_text' : null
}

/**
 * Text fuer eine Sperr-Meldung des Servers, die Scanner und Kiosk per fetch
 * selbst lesen: in der App der neutrale Text, sonst null (= data.error wie
 * bisher). t ist die Uebersetzung aus useLang().
 */
export function appSperrText(data, t, app = istApp()) {
  const schluessel = app ? appSperrSchluessel(data) : null
  return schluessel ? t(schluessel) : null
}

// ── Rueckkehr von Stripe ────────────────────────────────────────────

/**
 * Stripe schickt den Laden nach der Bezahlseite oder dem Kundenportal auf
 * /zahlung/fertig?ergebnis=ok|abbruch|portal. Alles andere: null.
 */
export function rueckkehrErgebnis(wert) {
  return wert === 'ok' || wert === 'abbruch' || wert === 'portal' ? wert : null
}

// ── Rechnungen ──────────────────────────────────────────────────────

/** Eine Rechnungsliste gibt es nur, wenn je eine Lastschrift lief. */
export function zeigtRechnungen(stand) {
  const s = stand?.zahlungStatus
  return s === 'EINGERICHTET' || s === 'FEHLGESCHLAGEN' || s === 'BEENDET'
}

const RECHNUNG_STATUS = {
  paid: 'BEZAHLT',
  open: 'OFFEN',
  uncollectible: 'FEHLGESCHLAGEN',
  void: 'STORNIERT',
}

/** 5831, 'eur' -> "58,31 €". Rechnungsbetraege immer mit Cent. */
export function rechnungsBetrag(cent, waehrung = 'eur') {
  const zahl = new Intl.NumberFormat('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
      .format((Number(cent) || 0) / 100)
  const w = String(waehrung || 'eur').toLowerCase()
  return w === 'eur' ? `${zahl} €` : `${zahl} ${w.toUpperCase()}`
}

/** "2026-12-01" -> "01.12.2026". Leer bei Unsinn. */
export function tagDatum(iso) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || '')
  return m ? `${m[3]}.${m[2]}.${m[1]}` : ''
}

/** Nur Adressen von Stripe ueber https in einen Link. */
function sicher(url) {
  return typeof url === 'string' && url.startsWith('https://') ? url : null
}

/**
 * Antwort von GET /api/shop/zahlung/rechnungen fuer die Anzeige:
 * [{ key, datum, betrag, status (BEZAHLT|OFFEN|FEHLGESCHLAGEN|STORNIERT|null), pdf }].
 * Entwuerfe fallen weg (das Backend filtert sie schon).
 */
export function rechnungZeilen(liste) {
  if (!Array.isArray(liste)) return []
  return liste
      .filter(r => r && r.status !== 'draft')
      .map((r, i) => ({
        key: r.nummer || `${r.datum}-${i}`,
        nummer: r.nummer || '',
        datum: tagDatum(r.datum),
        betrag: rechnungsBetrag(r.betragCent, r.waehrung),
        status: RECHNUNG_STATUS[r.status] || null,
        pdf: sicher(r.pdfUrl) || sicher(r.ansehenUrl),
      }))
}
