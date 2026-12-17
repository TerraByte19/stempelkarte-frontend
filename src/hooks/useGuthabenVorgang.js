import { useRef, useState } from 'react'
import { holeStandort } from '../lib/standort'
import { appSperrText } from '../lib/zahlung'
import { vibriere } from '../lib/geraet/haptik'
import { BUCHUNG_MS, geraetAbgemeldet, guthabenAnfrage, serverText } from '../lib/guthabenApi'
import { euroText } from '../lib/guthabenBetrag'
import { nameFehler, nurInhaber, tagesgrenzeRest } from '../lib/guthaben'
import { antwortArt, buchungsAnfrage, istAlt, merkeVorgang, offenerVorgang, vergissVorgang, vorgangFuer } from '../lib/guthabenVorgang'

/** Meldung zu einer klaren Absage. Ohne Text vom Server: 404 = Deploy laeuft, sonst allgemein. */
export function absageText(antwort, t, lang) {
  if (antwort.status === -1) return t('guth_nicht_gesendet')
  if (geraetAbgemeldet(antwort)) return t('scan_zugang_weg_text')
  const rest = tagesgrenzeRest(antwort)
  if (rest) return t(rest.laden ? 'guth_tagesgrenze_laden' : 'guth_tagesgrenze', { betrag: euroText(rest.cents, lang) })
  if (nurInhaber(antwort)) return t('guth_gs_nur_inhaber')
  const name = nameFehler(antwort)
  if (name) return t(name)
  return appSperrText(antwort.data, t) || serverText(antwort.data)
      || t(antwort.status === 404 ? 'guth_server_alt' : 'guth_abgelehnt')
}

/**
 * Meldung, wenn blosses Nachsehen nicht klappt. Nie "es wurde nichts
 * gebucht": nach einer unklaren Buchung waere das eine falsche Auskunft.
 */
export function leseText(antwort, t, sonst) {
  if (antwort.status === -1) return t('guth_nicht_gesendet')
  if (geraetAbgemeldet(antwort)) return t('scan_zugang_weg_text')
  const text = antwort.status >= 400 && antwort.status < 500 && serverText(antwort.data)
  if (text) return text
  return t(antwort.status === 404 ? 'guth_server_alt' : sonst)
}

/**
 * Eine Buchung senden, ohne sie je doppelt zu buchen (Regeln in
 * lib/guthabenVorgang.js). Fuer Guthabenkarte und Gutschein-Verkauf.
 *
 * ziel: woran ein offener Vorgang haengt (Kundenkarte bzw. Verkauf).
 * unklar: der Vorgang, dessen Ausgang nicht feststeht, sonst null. Solange er
 * da ist, zeigt die Ansicht nur "nochmal senden" oder verwerfen.
 * alt: der unklare Vorgang ist ueber 24 Stunden her. nochmal() sendet ihn dann
 * nur mit { bestaetigt: true }, also nach Blick in den Verlauf und Rueckfrage.
 * senden(wunsch): liefert die Antwort des Servers oder null.
 */
export default function useGuthabenVorgang({ ziel, qrPayload, ortPflicht, t, lang, geraet = null }) {
  const [unklar, setUnklar] = useState(() => offenerVorgang(ziel, localStorage, geraet))
  const [alt, setAlt] = useState(() => !!unklar && !unklar.fremd && istAlt(unklar))
  const [laeuft, setLaeuft] = useState(false)
  const [fehler, setFehler] = useState(null)
  // Behaelt den Key auch, wenn gar nicht gesendet wurde (kein Standort).
  const vorgangRef = useRef(unklar)
  // Sperrt sofort; der State sperrt erst nach dem naechsten Zeichnen, und
  // dazwischen passt ein zweiter Tipp.
  const sperreRef = useRef(false)

  async function senden(wunsch) {
    // Fremder Vorgang: hier nie senden, auch nicht ueber einen Umweg.
    if (sperreRef.current || vorgangRef.current?.fremd) return null
    sperreRef.current = true
    setLaeuft(true)
    setFehler(null)
    const v = vorgangFuer(vorgangRef.current, wunsch)
    vorgangRef.current = v
    try {
      const ort = ortPflicht ? await holeStandort() : null
      if (ortPflicht && !ort) { setFehler(t('scan_geo_none')); return null }
      const { pfad, rumpf } = buchungsAnfrage(v, qrPayload)
      merkeVorgang(v, localStorage, geraet)
      const antwort = await guthabenAnfrage(pfad, { rumpf: { ...rumpf, ...(ort || {}) }, timeoutMs: BUCHUNG_MS })
      if (antwort.status === -1) {
        if (!v.unklar) vergissVorgang(v.key)
        setFehler(absageText(antwort, t, lang))
        return null
      }
      const art = antwortArt(antwort, v)
      if (art === 'unklar') {
        vorgangRef.current = { ...v, unklar: true }
        setUnklar(vorgangRef.current)
        setAlt(istAlt(v))
        // Absage beim Wiederholen (z. B. ausserhalb des Ladens): sagen, warum.
        if (antwort.status >= 400 && antwort.status < 500 && antwort.data?.error) setFehler(absageText(antwort, t, lang))
        vibriere('fehler')
        return null
      }
      vergissVorgang(v.key)
      vorgangRef.current = null
      setUnklar(null)
      vibriere(art === 'erfolg' ? 'erfolg' : 'fehler')
      if (art === 'erfolg') return antwort.data
      setFehler(absageText(antwort, t, lang))
      return null
    } finally {
      sperreRef.current = false
      setLaeuft(false)
    }
  }

  function verwerfen() {
    if (vorgangRef.current) vergissVorgang(vorgangRef.current.key)
    vorgangRef.current = null
    setUnklar(null)
    setFehler(null)
  }

  async function nochmal({ bestaetigt = false } = {}) {
    // Erst hier pruefen: die Maske kann ueber Nacht offen gestanden haben.
    if (!bestaetigt && istAlt(unklar)) { setAlt(true); return null }
    return senden(unklar)
  }

  return { unklar, alt, laeuft, fehler, senden, nochmal, verwerfen, fehlerWeg: () => setFehler(null) }
}
