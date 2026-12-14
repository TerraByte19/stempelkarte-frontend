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
 * Welche Wallet gehoert zu diesem Geraet? 'apple' | 'google' | null (Rechner:
 * der Laden waehlt). geraet aus installGeraet, plattform aus appPlattform.
 */
export function walletFuerGeraet(geraet, plattform = 'web') {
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
  if (app) return 'app'
  if (geraet === 'ios') return 'hier'
  if (geraet === 'android' || geraet === 'samsung') return 'neuerTab'
  return 'qr'
}

/** Darf diese Adresse geoeffnet werden? Nur der eigene Abhol-Link. */
export function istVorschauLink(url) {
  return typeof url === 'string' && /^https?:\/\/[^/\s]+\/api\/public\/wallet-vorschau\/[A-Za-z0-9_-]{32}$/.test(url)
}

/** Meldung fuer den Laden, wenn der Server ablehnt. */
export function vorschauFehler(error, t) {
  const status = error?.response?.status
  if (status === 429) return t('wv_zu_oft')
  if (status === 503) return t('wv_nicht_bereit')
  if (status === 400 && error.response?.data?.error) return error.response.data.error
  if (status === 404) return t('wv_karte_weg')
  return t('wv_fehler')
}
