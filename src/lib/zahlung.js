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
 *   AUS         nichts (Zahlung nicht moeglich: fester Preis, Kette, Stripe aus)
 *   EINRICHTEN  Zahlweise waehlen und zur Bezahlseite
 *   LAEUFT      eingerichtet, naechste Abbuchung, Kundenportal
 *   FEHLER      Abbuchung fehlgeschlagen, Kundenportal
 *   KONTAKT     Frist oder Sperre wegen der Zahlung, aber online nicht
 *               einrichtbar (fester Preis, Kette): der Laden soll schreiben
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

/** ISO-Zeitpunkt -> "08.12.2026" (Berliner Datum). Leer bei Unsinn. */
export function datum(iso) {
  if (!iso) return ''
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  return new Intl.DateTimeFormat('de-DE', {
    timeZone: 'Europe/Berlin', day: '2-digit', month: '2-digit', year: 'numeric',
  }).format(d)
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
