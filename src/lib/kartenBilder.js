// Bilder im Karten-Editor: was zum Server geht und was danach gilt. Reine
// Logik ohne React, damit node --test sie prueft.
import { blobZuBase64 } from './bild.js'
import { originalMitschicken } from './anmeldung.js'

/**
 * Die vier Bilder einer Karte: Endpunkt unter /api/shop/cards/{id}/, Felder
 * im Design und Vorgabe fuer den Zuschnitt. Streifen im Apple-Pass: 375x144.
 */
export const BILD_ARTEN = {
  logo: { pfad: 'logo', bild: 'logoUrl', original: 'logoOriginalUrl', zuschnitt: { form: 'kreis', ausgabe: 600 } },
  hero: { pfad: 'hero', bild: 'heroImageUrl', original: 'heroOriginalUrl', zuschnitt: { form: 'breit', ratio: 3, ausgabe: 1200 } },
  strip: { pfad: 'strip', bild: 'stripImageUrl', original: 'stripOriginalUrl', zuschnitt: { form: 'breit', ratio: 375 / 144, ausgabe: 1125 } },
  stamp: { pfad: 'stamp-icon', bild: 'stampIconUrl', original: 'stampIconOriginalUrl', zuschnitt: { form: 'kreis', ausgabe: 600 } },
}

/**
 * Anfrage fuer einen Bild-Upload. originalUrl: Adresse des an der Karte
 * gespeicherten Originals, aus dem neu zugeschnitten wurde - dann behaelt der
 * Server es, statt es noch einmal zu bekommen. Sonst geht das Original mit,
 * ausser es ist zu gross (siehe originalMitschicken).
 */
export async function bildAnfrage(blob, original, originalUrl) {
  const body = { base64: await blobZuBase64(blob), extension: blob.name ? blob.name.split('.').pop() : 'png' }
  if (originalUrl) body.originalUrl = originalUrl
  else if (originalMitschicken(original)) body.originalBase64 = await blobZuBase64(original)
  return body
}

/**
 * Design nach einem Upload. Das alte Original gilt nur weiter, wenn daraus
 * zugeschnitten wurde. Nennt der Server keines (aelterer Server, Original zu
 * gross), faellt es weg - "Bearbeiten" oeffnete sonst das alte Bild.
 */
export function designNachUpload(design, art, antwort, originalUrl) {
  // Der einzelne Stempel-Upload ersetzt das erste Bild. Den Knopf gibt es nur
  // bei hoechstens einem Bild - die Liste ist danach genau dieses.
  const liste = art === 'stamp' && antwort.stampIconUrl ? { stampIconUrls: [antwort.stampIconUrl] } : {}
  return { ...design, [BILD_ARTEN[art].original]: originalUrl || '', ...antwort, ...liste }
}

/** Beim Anlegen steht bis zum Upload nur eine lokale Vorschau im Design. */
export function istVorschau(url) {
  return String(url ?? '').startsWith('data:')
}

/**
 * Soll das Logo einer neuen Karte auch das Logo des Ladens werden? Das Logo
 * des Ladens steht in den Mails und ist die Vorgabe fuer neue Karten. Nur wenn
 * der Laden keines hat und keine andere Karte ohne eigenes Logo da ist - die
 * zeigt das Logo des Ladens und saehe sonst ploetzlich anders aus.
 */
export function ladenLogoFehlt(shop, karten) {
  return !!shop && !shop.logoUrl && (karten || []).every(k => !!k.logoUrl)
}
