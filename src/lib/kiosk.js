/**
 * Tablet am Tresen (Rolle KIOSK), alles ohne Anzeige: Merker des Geraets,
 * Kamera-Wahl, was eine Antwort des Servers fuer den Kunden heisst.
 * Die Seite dazu ist pages/Kiosk.jsx.
 */
import { appSperrText } from './zahlung.js'

// So lange muss das Personal den kleinen Knopf halten (Texte: "3 Sekunden").
export const HALTEN_MS = 2500

const MERKER = 'kioskModus'
const KAMERA = 'kioskKamera'

/**
 * Merker "dieses Geraet ist ein Kundentablet". Nach einem Neuladen ohne Netz
 * weiss der Scanner sonst nicht, welche Rolle der Zugang hat, und zeigte dem
 * Kunden "Abmelden". Auch die Anmeldeseite (Zurueck-Taste) liest ihn.
 */
export function merkeKiosk(speicher = localStorage) {
  try { speicher.setItem(MERKER, '1') } catch { /* privat oder voll */ }
}

export function vergissKiosk(speicher = localStorage) {
  try { speicher.removeItem(MERKER) } catch { /* egal */ }
}

/** Nur mit Scanner-Zugang und ohne Login des Inhabers: sonst gilt der Merker nicht. */
export function warKiosk(speicher = localStorage) {
  try {
    return speicher.getItem(MERKER) === '1' && !!speicher.getItem('staffToken') && !speicher.getItem('token')
  } catch { return false }
}

/**
 * 'vorne' | 'hinten'. Vorne ist Standard: das Tablet steht mit dem Bildschirm
 * zum Kunden, die hintere Kamera sieht dann nur den Tresen. Umschalten kann
 * das Personal im Menue hinter dem langen Druecken; das Geraet merkt es sich.
 */
export function kioskKamera(speicher = localStorage) {
  try { return speicher.getItem(KAMERA) === 'hinten' ? 'hinten' : 'vorne' } catch { return 'vorne' }
}

export function kioskKameraWechseln(speicher = localStorage) {
  const neu = kioskKamera(speicher) === 'vorne' ? 'hinten' : 'vorne'
  try { speicher.setItem(KAMERA, neu) } catch { /* gilt dann bis zum Neuladen nicht */ }
  return neu
}

/** Warum ging die Web-Kamera nicht an? html5-qrcode wirft Texte statt Fehler. */
export function kameraFehler(e) {
  const text = `${e?.name || ''} ${e?.message || ''} ${typeof e === 'string' ? e : ''}`
  return /NotAllowedError|SecurityError|Permission/i.test(text) ? 'verweigert' : 'fehler'
}

/**
 * Laeuft das Bild noch? Nach dem Aufwachen meldet html5-qrcode weiter
 * "scannt", das Bild steht aber. vorher/jetzt sind Aufnahmen aus bildStand.
 */
export function bildStand(video) {
  const spur = video?.srcObject?.getVideoTracks?.()[0]
  return { zeit: video?.currentTime ?? null, lebt: !!spur && spur.readyState === 'live' && !spur.muted && !video.paused }
}

export function bildSteht(vorher, jetzt) {
  return !jetzt.lebt || (vorher != null && vorher.zeit === jetzt.zeit)
}

// Ablehnungen, bei denen der Server den Kunden nicht kennt: Text in der
// Sprache des Tablets.
const CODES = {
  KIOSK_UNLESBAR: 'kiosk_unlesbar',
  KIOSK_FREMD: 'kiosk_fremd',
  KIOSK_FILIALE: 'kiosk_filiale',
}

/**
 * Was eine abgelehnte Anfrage fuer den Bildschirm heisst.
 *   art 'gesperrt': der Zugang gilt nicht mehr, Scannen ist sinnlos
 *   art 'fehler':   titel und text fuer den Kunden, personal (klein) mit
 *                   der Meldung des Servers fuer den Laden
 * 400 kommt vom KioskService und ist fuer den Kunden (voll, Sperrzeit,
 * falsche Karte). Alles andere (Standort, Filiale aus, Testphase, Panne)
 * kann nur der Laden loesen.
 */
export function ablehnung(status, data, t, app) {
  const d = data || {}
  if (status === 401 || (status === 403 && !d.error)) return { art: 'gesperrt' }
  if (status === 400 && CODES[d.code]) return { art: 'fehler', titel: '', text: t(CODES[d.code]) }
  // "Bitte Scanner oder App neu laden" hilft dem Kunden nicht: Guthaben gibt
  // es am Tablet nicht, das bucht das Personal.
  if (status === 400 && d.error?.includes('Guthabenkarte')) return { art: 'fehler', titel: '', text: t('kiosk_guthaben') }
  if (status === 400 && d.error) return { art: 'fehler', titel: '', text: d.error }
  return {
    art: 'fehler',
    titel: t('kiosk_error'),
    text: t('kiosk_personal'),
    personal: appSperrText(d, t, app) || d.error || d.message || '',
  }
}

/**
 * Was das Tablet nach einem erfolgreichen Scan zeigt ({ titel, text }).
 * action "redeemed": der Zugang hat den Schalter "Darf Prämien einlösen",
 * die volle Karte wurde eingeloest - der Kunde zeigt das dem Personal.
 * selbstEinloesen: bei voller Karte nicht "zeig sie dem Personal", sondern
 * "beim naechsten Scan hier einloesen".
 */
export function ergebnis(data, t, selbstEinloesen) {
  const d = data || {}
  if (d.action === 'redeemed') {
    return {
      titel: d.praemie ? t('kiosk_redeemed', { praemie: d.praemie }) : t('kiosk_redeemed_ohne'),
      text: t('kiosk_redeemed_sub'),
    }
  }
  const voll = d.rewardEarned || (d.rewardThreshold && d.stamps >= d.rewardThreshold)
  if (voll) return { titel: t('kiosk_full'), text: t(selbstEinloesen ? 'kiosk_full_sub_selbst' : 'kiosk_full_sub') }
  return { titel: t('kiosk_stamped', { n: d.stamps, m: d.rewardThreshold }), text: t('kiosk_thanks') }
}
