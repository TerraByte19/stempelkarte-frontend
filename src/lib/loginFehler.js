// Was der Login nach einem Fehlschlag sagt (Inhaber, Filial-Login und
// Laden-App nutzen dieselbe Seite). "Passwort falsch" nur, wenn der Server
// das wirklich gesagt hat: sonst aendert jemand sein richtiges Passwort, weil
// gerade das WLAN weg ist.
import { istNetzFehler } from './verbindung.js'

/** "45 Sekunden", "2 Minuten" in der Sprache der Seite. Ab einer Minute aufgerundet, nie zu frueh. */
export function warteText(sekunden, gebiet) {
  const minuten = sekunden >= 60
  return new Intl.NumberFormat(gebiet, { style: 'unit', unit: minuten ? 'minute' : 'second', unitDisplay: 'long' })
      .format(minuten ? Math.ceil(sekunden / 60) : Math.ceil(sekunden))
}

// Gruende, die der Server nur bei richtigem Passwort nennt (AnmeldungAbgelehnt).
const GRUENDE = ['KONTO_DEAKTIVIERT', 'LOGIN_GESPERRT', 'FILIALE_AUS']

/**
 * fehler: der axios-Fehler, oder null, wenn die Antwort keinen Zugang enthielt.
 * 429 sagt nichts darueber, ob das Passwort stimmt: der Server hat es nicht
 * geprueft. wartenSekunden fehlt bei einem aelteren Backend.
 */
export function loginFehlerText(fehler, t, gebiet) {
  if (istNetzFehler(fehler)) return t('login_keine_verbindung')
  const { status, data } = fehler?.response ?? {}
  if (status === 429) {
    const warten = data?.wartenSekunden
    return Number.isFinite(warten) && warten > 0
      ? t('login_warten', { dauer: warteText(warten, gebiet) })
      : t('login_warten_ohne_zeit')
  }
  // Fehlt der Grund oder ist er neu, bleibt es beim allgemeinen Text: der verraet nicht, ob es das Konto gibt.
  if (status === 400 && GRUENDE.includes(data?.code)) return t(`login_${data.code}`)
  // Das Backend antwortet bei falschen Zugangsdaten mit 400.
  return t([400, 401, 403].includes(status) ? 'login_error' : 'login_server')
}
