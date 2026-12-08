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
 * `art`: 'alt' oder 'fehler'.
 *
 * 401/403 tauchen hier nie auf: der Interceptor in api.js meldet vorher ab
 * und leitet auf /login.
 */
export async function neuerNfcLink(api, cardId) {
  let r
  try {
    r = await api.post(`/api/shop/cards/${encodeURIComponent(cardId)}/nfc/neu`)
  } catch (e) {
    throw fehler(serverKenntWegNicht(e) ? 'alt' : 'fehler')
  }
  const url = r?.data?.url
  if (typeof url !== 'string' || !url) throw fehler('fehler')
  return url
}

/**
 * 404 ohne Meldung = den Weg gibt es auf dem Server (noch) nicht, meist
 * laeuft gerade ein Backend-Deploy. Ein 404 MIT Meldung kommt vom Backend
 * selbst (z. B. Karte inzwischen geloescht) und ist ein normaler Fehler.
 */
function serverKenntWegNicht(e) {
  if (e?.response?.status !== 404) return false
  const d = e.response.data
  return !(d && typeof d === 'object' && (d.error || d.message))
}

/**
 * Erneuern mit Abgleich. Bei Netzfehler oder Zeitueberschreitung kann der
 * Server den Schluessel schon getauscht haben, nur die Antwort kam nicht an.
 * Deshalb nach jedem Fehler den aktuellen Link per GET nachladen: weicht er
 * vom alten ab, hat das Erneuern geklappt. (Das GET legt nur dann einen
 * Schluessel an, wenn keiner da ist - hier ist immer einer da.)
 *
 * Ergebnis: { url, erneuert, art }. url ist null, wenn der aktuelle Link
 * unbekannt ist - dann darf kein moeglicherweise toter Link im Feld stehen.
 */
export async function nfcLinkErneuern(api, cardId, alteUrl) {
  try {
    return { url: await neuerNfcLink(api, cardId), erneuert: true }
  } catch (e) {
    let aktuell = null
    try {
      const r = await api.get(`/api/shop/cards/${encodeURIComponent(cardId)}/nfc`)
      if (typeof r?.data?.url === 'string' && r.data.url) aktuell = r.data.url
    } catch {
      // Auch das GET klappt nicht: Stand unbekannt.
    }
    if (aktuell && aktuell !== alteUrl) return { url: aktuell, erneuert: true }
    return { url: aktuell, erneuert: false, art: e.art || 'fehler' }
  }
}

export function nfcNeuFehlerKey(art) {
  return art === 'alt' ? 'nfc_neu_err_alt' : 'nfc_neu_err'
}

function fehler(art) {
  const e = new Error(`nfc-neu: ${art}`)
  e.art = art
  return e
}
