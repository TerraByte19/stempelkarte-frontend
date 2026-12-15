/**
 * "In meinem Wallet testen" im Karten-Editor: der Laden legt eine Testkarte
 * mit dem aktuellen (auch ungespeicherten) Design in sein eigenes Wallet.
 * Reine Logik ohne React, damit node --test sie prueft.
 *
 * Ablauf: POST mit dem Design (Login noetig) -> der Server baut die Karte und
 * gibt einen Link zurueck, der 10 Minuten gilt und ohne Login funktioniert.
 * Den oeffnet das Handy: Apple bekommt den .pkpass (Safari zeigt dann
 * "Hinzufuegen"), Google eine Weiterleitung zu Google Wallet. Am Rechner
 * zeigt der Editor den Link als QR-Code zum Abscannen.
 */

import { installGeraet } from './installieren.js'

const STIL_FELDER = ['walletStyle', 'stampIconType', 'stampPreset', 'emptyStampStyle']
const FARB_FELDER = ['colorBackground', 'colorForeground', 'colorLabel', 'stampColor']
const BILD_FELDER = ['logoUrl', 'heroImageUrl', 'stripImageUrl']

/**
 * Bild fuer den Server: '' = entfernt, Adresse = so lassen, undefined = wie
 * gespeichert. Lokale Vorschauen (data:, blob:) kennt der Server nicht - im
 * Bearbeiten-Modus gibt es sie nicht, sicherheitshalber dann "wie gespeichert".
 */
function bild(wert) {
  if (typeof wert !== 'string') return undefined
  const w = wert.trim()
  if (/^(data|blob):/i.test(w)) return undefined
  return w
}

/**
 * Anfrage an /api/shop/cards/{id}/wallet-vorschau/{apple|google} aus dem
 * Stand des Editors. Leere Felder = wie gespeichert (wie beim Speichern).
 */
export function vorschauAnfrage({ design = {}, name, walletName, reward, stamps, sprache } = {}) {
  const body = {}
  for (const f of FARB_FELDER) {
    if (typeof design[f] === 'string' && design[f].trim()) body[f] = design[f].trim()
  }
  for (const f of STIL_FELDER) {
    if (typeof design[f] === 'string' && design[f].trim()) body[f] = design[f].trim()
  }
  for (const f of BILD_FELDER) {
    const b = bild(design[f])
    if (b !== undefined) body[f] = b
  }
  const n = (name || '').trim()
  if (n) body.name = n
  const r = (reward || '').trim()
  if (r) body.rewardText = r
  const st = parseInt(stamps, 10)
  if (st >= 1 && st <= 100) body.rewardThreshold = st
  // "" setzt wie beim Speichern auf den Ladennamen zurueck.
  if (typeof walletName === 'string') body.walletName = walletName.trim()
  if (sprache) body.sprache = sprache
  return body
}

/**
 * Geraet fuer den Knopf: wie installGeraet, aber ein iPad ist 'tablet'. Es
 * hat kein Apple Wallet, ein .pkpass liesse sich dort nicht hinzufuegen -
 * also wie am Rechner waehlen und per QR-Code aufs Handy. Erkennt auch
 * iPadOS mit Desktop-Kennung (Macintosh mit Touchscreen).
 */
export function vorschauGeraet(ua = '', touchPunkte = 0) {
  if (/iPad/.test(ua)) return 'tablet'
  if (/Macintosh/.test(ua) && touchPunkte > 1) return 'tablet'
  return installGeraet(ua, touchPunkte)
}

/**
 * Welche Wallet gehoert zu diesem Geraet? 'apple' | 'google' | null (Rechner:
 * der Laden waehlt). geraet aus installGeraet, plattform aus appPlattform.
 */
export function walletFuerGeraet(geraet, plattform = 'web') {
  // iPad, auch in der Laden-App: waehlen und QR-Code.
  if (geraet === 'tablet') return null
  if (plattform === 'ios') return 'apple'
  if (plattform === 'android') return 'google'
  if (geraet === 'ios') return 'apple'
  if (geraet === 'android' || geraet === 'samsung') return 'google'
  return null
}

/**
 * Wie der Link aufgeht.
 * 'app' = In-App-Browser der Laden-App (Safari View Controller bzw. Custom
 *   Tab, beide koennen Wallet-Karten hinzufuegen).
 * 'hier' = iPhone im Browser: im selben Tab. Safari zeigt beim Pass-Typ nur
 *   das "Hinzufuegen"-Blatt ueber dem Editor, die Seite bleibt stehen.
 * 'neuerTab' = Android im Browser: die Weiterleitung zu Google wuerde den
 *   Editor samt ungespeicherten Aenderungen verlassen. Der Tab wird noch
 *   beim Tippen geoeffnet, sonst blockiert ihn der Browser nach dem Warten.
 * 'qr' = am Rechner: QR-Code fuers Handy.
 */
export function oeffnenWie(geraet, app) {
  if (geraet === 'tablet') return 'qr'
  if (app) return 'app'
  if (geraet === 'ios') return 'hier'
  if (geraet === 'android' || geraet === 'samsung') return 'neuerTab'
  return 'qr'
}

/** Darf diese Adresse geoeffnet werden? Nur der eigene Abhol-Link. */
export function istVorschauLink(url) {
  return typeof url === 'string' && /^https?:\/\/[^/\s]+\/api\/public\/wallet-vorschau\/[A-Za-z0-9_-]{32}$/.test(url)
}

/**
 * Meldung fuer den Laden, wenn der Server ablehnt. 503 heisst "Wallet nicht
 * eingerichtet" oder "Google hat abgelehnt" - beides kommt als dieselbe
 * Antwort, deshalb ein neutraler Text. Bei 400 sagt der Server genau, was
 * falsch ist, aber nur auf Deutsch: in anderen Sprachen ein eigener Text.
 */
export function vorschauFehler(error, t, lang = 'de') {
  const status = error?.response?.status
  if (status === 429) return t('wv_zu_oft')
  if (status === 503) return t('wv_nicht_bereit')
  if (status === 400) return lang === 'de' && error.response?.data?.error ? error.response.data.error : t('wv_eingabe')
  if (status === 404) return t('wv_karte_weg')
  return t('wv_fehler')
}
