/**
 * Feste Angaben fuer Impressum, Datenschutz, Vertrauensseite und AVV.
 * An EINER Stelle, damit sich nichts widerspricht.
 *
 * Seit 15.12.2026 nutzen Datenschutz, Vertrauensseite und AVV dieselben
 * Listen (Kundendaten, Dienste mit Ort und Garantie). Vorher hatte der AVV
 * eigene, aeltere Listen.
 */
export const BETREIBER = {
  marke: 'Stampit',
  inhaber: 'Adham Khalil',
  adresszusatz: 'c/o Block Services',   // Impressum-Service anschrift.net, Zeile muss mit in die Anschrift
  strasse: 'Stuttgarter Str. 106',
  plzOrt: '70736 Fellbach',
  land: 'Deutschland',
  email: 'info@stampit-app.de',
  website: 'https://www.stampit-app.de',
  ustId: null,                 // z. B. 'DE123456789' oder null (Kleinunternehmer)
}

/**
 * Region des Render-Dienstes und der Datenbank. Am 12.12.2026 bei Render
 * nachgesehen: Dienst und Datenbank in Oregon. Steht in Datenschutz,
 * Vertrauensseite und AVV.
 *
 * Beim Umzug (z. B. 'Frankfurt (EU)') nicht nur hier aendern: auch die
 * Garantie bei Render in UNTERAUFTRAGSVERARBEITER und den Absatz zu Render
 * in Datenschutz.jsx Punkt 5 (USA, Data Privacy Framework) anpassen.
 */
export const SERVER_REGION = 'Oregon (USA)'

/** Stand des AVV. Beim Aendern des AVV auf den Tag setzen. */
export const STAND_AVV = '15. Dezember 2026'
// Kennung der geltenden AVV-Fassung: AVV_FASSUNG in src/legal/fassungen.js.

/** Datenschutzerklaerung und Vertrauensseite. Beim Veroeffentlichen auf den Tag setzen. */
export const STAND_DATENSCHUTZ = '15. Dezember 2026'

/**
 * Unterauftragsverarbeiter: wer ausser uns Daten sieht, wofuer, wo.
 * ort = wo der Dienst die Daten verarbeitet und auf welcher Grundlage sie
 * die EU verlassen (Art. 13 Abs. 1 lit. f, Art. 28 Abs. 3 lit. a DSGVO).
 * DPF-Liste am 14.12.2026 geprueft: Render, Vercel, Cloudflare, Cloudinary
 * Inc., Google LLC stehen darauf, Apple nicht.
 */
const DPF = 'EU-US Data Privacy Framework'
export const UNTERAUFTRAGSVERARBEITER = [
  { name: 'Render Services, Inc.', sitz: 'San Francisco, USA', zweck: 'Server und Datenbank',
    ort: `${SERVER_REGION}. ${DPF}, ersatzweise EU-Standardvertragsklauseln` },
  { name: 'Vercel Inc.', sitz: 'San Francisco, USA', zweck: 'Auslieferung der Website und der App-Oberfläche',
    ort: `USA. ${DPF}` },
  { name: 'Cloudflare, Inc.', sitz: 'San Francisco, USA', zweck: 'Netz vor dem Server (über Render), Schutz vor Angriffen',
    ort: `USA. ${DPF}` },
  { name: 'Apple Inc. / Apple Distribution International Ltd.', sitz: 'Cupertino, USA / Cork, Irland', zweck: 'Apple-Wallet-Karte, Push-Aktualisierung der Karte, „Mit Apple anmelden“',
    ort: 'Irland und USA. Für die USA EU-Standardvertragsklauseln' },
  { name: 'Google Ireland Ltd. / Google LLC', sitz: 'Dublin, Irland / Mountain View, USA', zweck: 'Google-Wallet-Karte, „Mit Google anmelden“, Ladensuche im Gratis-Tool Bewertungslink',
    ort: `Irland und USA. Für die USA ${DPF} (Google LLC)` },
  { name: 'Brevo (Sendinblue SAS)', sitz: 'Paris, Frankreich', zweck: 'Versand von E-Mails (an Kunden: Bestätigung, Löschen, Newsletter; Hinweise an Läden)',
    ort: 'Frankreich (EU). Keine Übermittlung außerhalb der EU nötig' },
  { name: 'Cloudinary Ltd.', sitz: 'Petach Tikwa, Israel / USA', zweck: 'Speichern und Zuschneiden von Bildern (Logos, Hintergründe)',
    ort: `Israel und USA. Für Israel Angemessenheitsbeschluss der EU-Kommission, für die USA ${DPF} (Cloudinary Inc.)` },
]

/** Was zu einem Kunden eines Ladens gespeichert wird. */
export const KUNDENDATEN = [
  'Name und E-Mail-Adresse (zur Anmeldung, Bestätigung und Zustellung der Karte)',
  'Stempel, Punkte oder Besuche mit Zeitpunkt und, bei mehreren Standorten, an welchem Standort gescannt wurde; eingelöste Prämien',
  'Welche Nachrichten der Laden an die Karte geschickt hat',
  'Gewählte Sprache (Deutsch, Englisch, Arabisch, Türkisch)',
  'Einwilligungen mit Zeitpunkt (E-Mail-Bestätigung, Newsletter)',
  'Geburtstag und Telefonnummer nur, wenn der Laden diese Felder abfragt und der Kunde sie ausfüllt',
  'Ältere freiwillige Rückmeldungen an den Laden (Sterne, kurzer Text), die Funktion gibt es nicht mehr',
  'Bei Punktekarten der Einkaufsbetrag, aus dem die Punkte berechnet werden',
  'Technische Kennungen der Wallet-Karte (Seriennummer, bei Apple eine Gerätekennung und eine Push-Kennung für Aktualisierungen)',
  'Ein Cookie mit der Kundennummer im Browser des Kunden, damit das Stempeln per NFC-Karte im Laden die Karte erkennt (nicht bei Guthabenkarten)',
  'Wenn der Laden Guthabenkarten anbietet: Guthabenstand und Gültigkeit, ein zufälliger Code zum Bezahlen und der Link zur Kartenseite, bei einer ersetzten Karte die alte und die neue Kartennummer mit Zeitpunkt, neue Gutschein-Codes und am Gerät gezeigte Karten mit Zeitpunkt, Gerät und Betrag, jede Buchung mit Betrag, Zeitpunkt, Gerät und Standort, verkaufte Gutscheine und, beim Verschenken, Name und Nachricht, wenn der Käufer sie einträgt',
  'Wenn der Laden Guthabenkarten anbietet: im Browser des Kunden die Links zu Gutschein und Karte und ein Wiederhol-Schlüssel, damit bei einer abgerissenen Verbindung nichts verloren geht',
]

export const NICHT_GESPEICHERT = [
  'Keine Zahlungsdaten, keine Bankkarten',
  'Kein Standort des Kunden, keine Bewegungsprofile',
  'Keine Werbe-Tracker, keine Analyse-Dienste auf der Website',
]
