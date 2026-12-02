import { rolleAusToken } from './rolle.js'

/**
 * Neuer NFC-Link einer Stempelkarte. Ist der alte Link nach aussen gelangt
 * (jemand stempelt von zu Hause), erzeugt der Server einen neuen Schluessel;
 * der alte stempelt ab sofort nicht mehr.
 *
 * Reine Logik ohne React, damit node --test sie pruefen kann.
 */

/**
 * Der Endpunkt liegt unter /api/shop/** und das Backend laesst dort nur
 * Tokens mit Rolle SHOP durch. Unterkonten (FILIALE) und Mitarbeitergeraete
 * (nur staffToken, kein Inhaber-Token) bekommen den Knopf deshalb gar nicht
 * erst zu sehen. Nur Anzeige - entscheiden tut das Backend.
 */
export function darfNfcErneuern(token) {
  return rolleAusToken(token) === 'SHOP'
}

/**
 * Fordert den neuen Link an und gibt die Adresse zurueck. Fehler tragen
 * `art`: 'alt' (404, Backend-Deploy laeuft noch), 'verboten' (401/403)
 * oder 'fehler' (alles andere, auch kein Netz).
 */
export async function neuerNfcLink(api, cardId) {
  let r
  try {
    r = await api.post(`/api/shop/cards/${encodeURIComponent(cardId)}/nfc/neu`)
  } catch (e) {
    const status = e?.response?.status
    throw fehler(status === 404 ? 'alt' : status === 401 || status === 403 ? 'verboten' : 'fehler')
  }
  const url = r?.data?.url
  if (typeof url !== 'string' || !url) throw fehler('fehler')
  return url
}

export function nfcNeuFehlerKey(art) {
  if (art === 'alt') return 'nfc_neu_err_alt'
  if (art === 'verboten') return 'nfc_neu_err_verboten'
  return 'nfc_neu_err'
}

function fehler(art) {
  const e = new Error(`nfc-neu: ${art}`)
  e.art = art
  return e
}
