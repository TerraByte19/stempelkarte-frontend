/**
 * Kette: der alte Einzel-Link einer Stempelkarte (/t/<token> aus der Zeit
 * vor den Filial-NFC-Karten). Er stempelt weiter und zaehlt als
 * Hauptstandort, steht aber in keiner Liste. Hier: nachsehen, ob es ihn
 * noch gibt, und ihn abschalten.
 *
 * Reine Logik ohne React, damit node --test sie pruefen kann.
 */

function pfad(cardId) {
  return `/api/shop/cards/${encodeURIComponent(cardId)}/nfc-tags/einzel-link`
}

/**
 * true = es gibt ihn, false = es gibt ihn nicht, null = unbekannt.
 *
 * Null heisst: keinen Hinweis zeigen. Das Frontend ist oft neuer als das
 * Backend (Vercel ist schneller als Render) - ein 404 ist dann der noch
 * laufende Deploy, kein Grund fuer eine Fehlermeldung. Nur ein echtes
 * `vorhanden: true` zeigt den Knopf; ein fehlendes Feld zaehlt als unbekannt.
 */
export async function einzelLinkLaden(api, cardId) {
  try {
    const r = await api.get(pfad(cardId))
    const v = r?.data?.vorhanden
    return typeof v === 'boolean' ? v : null
  } catch {
    return null
  }
}

/**
 * Schaltet ab. Ergebnis: { aus: true } oder { aus: false, meldung }.
 *
 * Bei Netzfehler oder Zeitueberschreitung kann der Server schon
 * abgeschaltet haben, nur die Antwort kam nicht an. Deshalb nach einem
 * Fehler nachsehen: meldet der Server dann `vorhanden: false`, hat es
 * geklappt. `meldung` ist der Klartext des Backends, falls es einen gab.
 */
export async function einzelLinkAbschalten(api, cardId) {
  try {
    await api.delete(pfad(cardId))
    return { aus: true }
  } catch (e) {
    const d = e?.response?.data
    const meldung = d && typeof d === 'object' && typeof d.error === 'string' ? d.error : null
    if (await einzelLinkLaden(api, cardId) === false) return { aus: true }
    return { aus: false, meldung }
  }
}
