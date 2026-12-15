/**
 * Wohin nach dem Anmelden. Die Mails fuehren z. B. auf /profil ("Dein
 * Preis"); wer nicht angemeldet ist, soll nach dem Login dort landen und
 * nicht auf dem Start.
 *
 * In der Adresse steht nur der Name der Seite (/login?ziel=profil), nie ein
 * Pfad. Gesprungen wird ausschliesslich zu einem Namen aus diesen Listen,
 * alles andere ergibt den Start - so kann niemand ueber einen praeparierten
 * Link auf eine fremde Seite schicken. Nichts wird gespeichert: nach dem
 * Abmelden (/login ohne ziel) ist kein altes Ziel mehr da.
 */
const INHABER = ['karten', 'kunden', 'guthaben', 'nachrichten', 'team', 'statistik', 'profil', 'einrichtung']
const FILIALE = ['geraete', 'korrektur']

/** Name der Seite zu einem Pfad ("/profil" -> "profil"), null wenn nicht in der Liste. */
export function zielAusPfad(pfad) {
  const m = /^\/([a-z]+)\/?$/i.exec(pfad || '')
  const name = m?.[1].toLowerCase()
  return INHABER.includes(name) || FILIALE.includes(name) ? name : null
}

/** Anmeldeseite, die sich den aktuellen Pfad als Ziel merkt. */
export function loginAdresse(pfad) {
  const name = zielAusPfad(pfad)
  return name ? `/login?ziel=${name}` : '/login'
}

/** Pfad nach dem Login. Seiten der anderen Rolle gibt es im eigenen Menue nicht: Start. */
export function zielNachLogin(search, filiale) {
  const name = new URLSearchParams(search || '').get('ziel')
  return (filiale ? FILIALE : INHABER).includes(name) ? `/${name}` : '/'
}

/**
 * Laeuft der Login eines Inhabers ab, bleibt sein Scanner-Zugang im Browser.
 * Das sieht danach aus wie ein Mitarbeiter-Geraet, und der Link aus der Mail
 * endete im Scanner. Der Merker trennt beides: echte Scanner-Geraete und
 * Kiosks haben ihn nicht und bleiben immer im Scanner.
 */
export const ABGELAUFEN = 'sk_login_abgelaufen'

export function ablaufMerken(speicher = localStorage) {
  try { speicher.setItem(ABGELAUFEN, '1') } catch { /* privat oder voll */ }
}

/** Bei jeder neuen Anmeldung (Laden oder Geraet). */
export function ablaufVergessen(speicher = localStorage) {
  try { speicher.removeItem(ABGELAUFEN) } catch { /* egal */ }
}

/**
 * Ohne Login eine Seite des Ladens geoeffnet: Adresse der Anmeldung, sonst
 * null (dann gilt, was auf "/" kommt). start: Ergebnis von startZiel.
 */
export function anmeldungStatt(pfad, start, speicher = localStorage) {
  if (!zielAusPfad(pfad)) return null
  if (start === 'werbung' || start === 'login') return loginAdresse(pfad)
  let abgelaufen = null
  try { abgelaufen = speicher.getItem(ABGELAUFEN) } catch { /* egal */ }
  return start === 'scanner' && abgelaufen ? loginAdresse(pfad) : null
}

/**
 * /scanner ohne jeden Zugang (kein Login, kein Geraete-Zugang), z. B. nach
 * "Tablet-Modus beenden" und erneutem Aufruf von Hand: zur Anmeldung. Vorher
 * fragte der Scanner den Server ohne Zugang, bekam 401 und zeigte "Keine
 * Verbindung zum Server" (Kiosk-Test 12.12.).
 */
export function scannerOhneZugang({ token, staffToken } = {}) {
  return !token && !staffToken
}
