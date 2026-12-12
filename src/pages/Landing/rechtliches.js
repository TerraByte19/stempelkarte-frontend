/**
 * Feste Angaben fuer Impressum, Datenschutz, Vertrauensseite und AVV.
 * An EINER Stelle, damit sich nichts widerspricht.
 *
 * Eckige Klammern = noch vom Betreiber auszufuellen, bevor die Seiten live
 * gehen. Die Server-Region steht im Render-Dashboard beim Dienst (Frankfurt
 * oder Oregon) - sie entscheidet, ob die Kundendaten in der EU liegen.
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

/** Region des Render-Dienstes und der Datenbank (z. B. 'Frankfurt (EU)'). null = noch nicht geprueft, dann ohne Ortsangabe. */
export const SERVER_REGION = null

/**
 * Ort fuer Datenschutz und Vertrauensseite. Am 12.12.2026 bei Render
 * nachgesehen: Dienst und Datenbank in Oregon. Der AVV nennt (noch) keinen
 * Ort und bleibt unveraendert; mit SERVER_REGION gilt der neue Ort ueberall.
 */
export const SERVER_ORT = SERVER_REGION ?? 'Oregon (USA)'

export const STAND = '1. Dezember 2026'

/** Datenschutzerklaerung und Vertrauensseite. Beim Veroeffentlichen auf den Tag setzen. */
export const STAND_DATENSCHUTZ = '12. Dezember 2026'

/** Unterauftragsverarbeiter: wer ausser uns Daten sieht, wofuer, wo. */
export const UNTERAUFTRAGSVERARBEITER = [
  { name: 'Render Services, Inc.', sitz: 'San Francisco, USA', zweck: SERVER_REGION ? `Server und Datenbank (Rechenzentrum ${SERVER_REGION})` : 'Server und Datenbank' },
  { name: 'Vercel Inc.', sitz: 'San Francisco, USA', zweck: 'Auslieferung der Website und der App-Oberfläche' },
  { name: 'Cloudflare, Inc.', sitz: 'San Francisco, USA', zweck: 'Netz vor dem Server (über Render), Schutz vor Angriffen' },
  { name: 'Apple Inc. / Apple Distribution International Ltd.', sitz: 'Cupertino, USA / Cork, Irland', zweck: 'Apple-Wallet-Karte, Push-Aktualisierung der Karte, „Mit Apple anmelden“' },
  { name: 'Google Ireland Ltd. / Google LLC', sitz: 'Dublin, Irland / Mountain View, USA', zweck: 'Google-Wallet-Karte, „Mit Google anmelden“, Ladensuche im Gratis-Tool Bewertungslink' },
  { name: 'Brevo (Sendinblue SAS)', sitz: 'Paris, Frankreich', zweck: 'Versand von E-Mails (Bestätigung, Karte, Newsletter, Erinnerungen)' },
  { name: 'Cloudinary Ltd.', sitz: 'Petach Tikwa, Israel / USA', zweck: 'Speichern und Zuschneiden von Bildern (Logos, Hintergründe)' },
]

/**
 * Tabelle fuer Datenschutz und Vertrauensseite: wie oben, Brevo mit den
 * Mails an Laeden. Der AVV zeigt weiter UNTERAUFTRAGSVERARBEITER.
 */
export const UAV_DATENSCHUTZ = UNTERAUFTRAGSVERARBEITER.map(u => u.name.startsWith('Brevo')
  ? { ...u, zweck: 'Versand von E-Mails (an Kunden: Bestätigung, Löschen, Newsletter; Hinweise an Läden)' }
  : u)

/** Was zu einem Kunden eines Ladens gespeichert wird. */
export const KUNDENDATEN = [
  'Name und E-Mail-Adresse (zur Anmeldung, Bestätigung und Zustellung der Karte)',
  'Stempel, Punkte oder Besuche mit Zeitpunkt, eingelöste Prämien',
  'Gewählte Sprache (Deutsch, Englisch, Arabisch, Türkisch)',
  'Einwilligungen mit Zeitpunkt (E-Mail-Bestätigung, Newsletter)',
  'Geburtstag und Telefonnummer nur, wenn der Laden diese Felder abfragt und der Kunde sie ausfüllt',
  'Technische Kennungen der Wallet-Karte (Seriennummer, bei Apple eine Gerätekennung für Aktualisierungen)',
  'Freiwillige Rückmeldungen an den Laden (Sterne, kurzer Text)',
]

export const NICHT_GESPEICHERT = [
  'Keine Zahlungsdaten, keine Bankkarten',
  'Kein Standort des Kunden, keine Bewegungsprofile',
  'Keine Werbe-Tracker, keine Analyse-Dienste auf der Website',
]

/**
 * Kundendaten fuer Datenschutz und Vertrauensseite: wie KUNDENDATEN, dazu der
 * Einkaufsbetrag bei Punktekarten und die Push-Kennung bei Apple. Der AVV
 * zeigt weiter KUNDENDATEN.
 */
export const KUNDENDATEN_DATENSCHUTZ = [
  ...KUNDENDATEN.filter(x => !x.startsWith('Technische Kennungen der Wallet-Karte')),
  'Bei Punktekarten der Einkaufsbetrag, aus dem die Punkte berechnet werden',
  'Technische Kennungen der Wallet-Karte (Seriennummer, bei Apple eine Gerätekennung und eine Push-Kennung für Aktualisierungen)',
]
