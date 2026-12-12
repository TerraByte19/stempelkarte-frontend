import { useEffect, useRef, useState } from 'react'
import { Html5Qrcode, Html5QrcodeScannerState } from 'html5-qrcode'
import { useLang } from '../LangContext'
import { holeStandort } from '../lib/standort'
import { beobachteLage } from '../lib/scannerLage'
import { geraeteToken } from '../lib/tabLaden'
import { vibriere } from '../lib/geraet/haptik'
import { einstellungenOeffnen } from '../lib/geraet/einstellungen'
import { kameraStand } from '../lib/scanner/nativ'
import { istApp } from '../lib/plattform'
import { ablehnung, bildStand, bildSteht, kameraFehler, kioskKamera, kioskKameraWechseln, merkeKiosk } from '../lib/kiosk'
import { haltWach, sperreZurueck } from '../lib/kioskGeraet'
import NativScanner from '../components/NativScanner'
import KioskBeenden from '../components/KioskBeenden'
import KioskOffline from '../components/KioskOffline'
import { KioskPanne, KioskPersonal } from '../components/KioskTafel'
import { kioskStil as s } from '../lib/kioskStil'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8080'

// Wie lange das Ergebnis steht, bevor die Kamera wieder scannt.
const ERGEBNIS_MS = 4000
const FEHLER_MS = 6000
// Dieselbe Karte wird so lange nicht noch einmal angenommen: der Kunde haelt
// sie meist noch vor die Kamera, wenn die Kamera wieder anspringt.
const GLEICHE_KARTE_MS = 10_000
// Antwortet der Server so lange nicht (WLAN haengt), ist der naechste dran.
const ANFRAGE_MS = 25_000
// Kamera geht nicht an: so oft von selbst neu versuchen bzw. nachsehen, ob
// sie inzwischen erlaubt ist.
const KAMERA_NEU_MS = 15_000
const ERLAUBNIS_MS = 5000
// Zugang entzogen: so oft fragen, ob er wieder gilt.
const ZUGANG_MS = 60_000
// So oft nachsehen, ob das Kamerabild noch laeuft (Website).
const BILD_MS = 3000
// Bleibt der Bildschirm nicht an: so lange steht der Hinweis offen da, solange
// das Personal beim Einrichten noch davorsteht. Danach nur noch im Menue.
const EINRICHTEN_MS = 60_000

/**
 * Selbst-Stempeln am Tablet: ein Zugang mit Rolle KIOSK sieht statt dem
 * Scanner nur diese Seite. Kamera laeuft dauernd, der Kunde haelt seine
 * Karte davor, der Stempel geht ohne Rueckfrage raus (immer genau einer).
 * Alles andere (Praemie, Punkte, Aufladen) lehnt der Server ab; die
 * Meldungen dazu kommen in der Sprache des Kunden und werden gross gezeigt.
 *
 * ortPflicht: der Laden verlangt den Standort, dann wird er mitgeschickt.
 * Die Freigabe dafuer holt Scanner.jsx vorher ein, wie beim Personal.
 *
 * Niemand steht daneben: jede Panne (Kamera, Netz, Zugang) erholt sich von
 * selbst, sobald die Ursache weg ist, und der Kunde hat keinen Knopf, der
 * die Kamera ausmacht. Beenden kann nur das Personal (KioskBeenden).
 *
 * Kamera-Regeln: nur EINE Html5Qrcode-Instanz, start/stop warten aufeinander
 * (startLauf), und nach jedem await wird geprueft, ob die Seite noch da ist
 * (lebt). Sonst laeuft die Kamera nach dem Abmelden weiter oder haengt
 * nach einem doppelten Start (StrictMode, schneller Doppeltipp).
 */
export default function Kiosk({ shopName, ortPflicht }) {
  const { t } = useLang()
  // 'kamera' | 'sende' | 'ok' | 'fehler' | 'aus' | 'gesperrt'
  const [zustand, setZustand] = useState('aus')
  const [meldung, setMeldung] = useState(null)   // { titel, text, personal }
  // Warum ist die Kamera aus? null (noch nicht gestartet) | 'verweigert' | 'fehler'
  const [kameraArt, setKameraArt] = useState(null)
  const [kamera, setKamera] = useState(() => kioskKamera())
  const [wach, setWach] = useState(true)
  const [einrichten, setEinrichten] = useState(true)
  const qrRef = useRef(null)
  const startLauf = useRef(Promise.resolve())
  const lebt = useRef(false)
  const scanningRef = useRef(false)
  const timerRef = useRef(null)
  const letzte = useRef({ payload: null, bis: 0 })
  const menueOffen = useRef(false)
  // Fuer Horcher und Takte, die nur einmal angelegt werden.
  const zustandRef = useRef(zustand)
  const kameraRef = useRef(kamera)
  useEffect(() => { zustandRef.current = zustand })

  useEffect(() => {
    lebt.current = true
    merkeKiosk()
    starteKamera()
    // Tablet hoch oder quer in der Halterung, auch nach dem Umdrehen: die
    // Leseflaeche folgt dem Kamerafenster (lib/scannerLage). Der Behaelter
    // bleibt die ganze Zeit stehen, deshalb reicht ein Beobachter.
    const lageEnde = beobachteLage(document.getElementById('kiosk-reader'), () => qrRef.current)
    const wachEnde = haltWach(setWach)
    const einrichtenUhr = setTimeout(() => setEinrichten(false), EINRICHTEN_MS)
    const zurueckEnde = sperreZurueck()
    const bildEnde = beobachteBild()
    return () => {
      lebt.current = false
      lageEnde()
      wachEnde()
      clearTimeout(einrichtenUhr)
      zurueckEnde()
      bildEnde()
      clearTimeout(timerRef.current)
      stoppeKamera()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Kamera aus: von selbst wieder an. Bei verweigerter Erlaubnis nur
  // nachsehen, nicht neu fragen - sonst springt dem Kunden alle paar
  // Sekunden die Abfrage des Browsers ins Gesicht.
  useEffect(() => {
    if (zustand !== 'aus' || !kameraArt) return
    if (kameraArt === 'fehler') {
      const uhr = setTimeout(kameraNeu, KAMERA_NEU_MS)
      return () => clearTimeout(uhr)
    }
    const takt = setInterval(async () => {
      if (await kameraErlaubt() && zustandRef.current === 'aus') kameraNeu()
    }, ERLAUBNIS_MS)
    return () => clearInterval(takt)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [zustand, kameraArt])

  // Zugang entzogen: gilt er wieder, geht es ohne Zutun weiter.
  useEffect(() => {
    if (zustand !== 'gesperrt') return
    const takt = setInterval(async () => {
      try {
        const res = await fetch(`${API_URL}/api/scan/einstellungen`, { headers: { 'X-Staff-Token': geraeteToken() } })
        if (res.ok && lebt.current) weiter()
      } catch { /* kein Netz: beim naechsten Mal */ }
    }, ZUGANG_MS)
    return () => clearInterval(takt)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [zustand])

  function kameraZustand() {
    try { return qrRef.current ? qrRef.current.getState() : null } catch { return null }
  }

  async function kameraErlaubt() {
    try {
      if (istApp()) return await kameraStand() === 'granted'
      return (await navigator.permissions.query({ name: 'camera' })).state === 'granted'
    } catch { return false }
  }

  function gescannt(text) {
    if (scanningRef.current || menueOffen.current) return
    scanningRef.current = true
    stempeln(text)
  }

  async function starteKamera() {
    setZustand('kamera')
    scanningRef.current = false
    if (istApp()) return   // NativScanner laeuft, solange zustand === 'kamera'
    // Nacheinander, nie parallel: ein zweiter Start waehrend der erste
    // laeuft, wirft in html5-qrcode und laesst die Kamera verwaist laufen.
    startLauf.current = startLauf.current.then(async () => {
      if (!lebt.current) return
      const st = kameraZustand()
      if (st === Html5QrcodeScannerState.SCANNING) return
      if (st === Html5QrcodeScannerState.PAUSED) { qrRef.current.resume(); return }
      const facingMode = kameraRef.current === 'hinten' ? 'environment' : 'user'
      try {
        if (!qrRef.current) qrRef.current = new Html5Qrcode('kiosk-reader')
        await qrRef.current.start(
            { facingMode },
            { fps: 15, videoConstraints: { facingMode, width: { ideal: 1280 }, height: { ideal: 720 } } },
            gescannt,
            () => {}
        )
      } catch (e) {
        console.error(e)
        kameraAus(kameraFehler(e))
      }
    }).catch(() => {})
    await startLauf.current
    // Waehrend des Starts abgemeldet: sofort wieder aus. Erst hier, nicht im
    // startLauf selbst: stoppeKamera wartet auf ihn.
    if (!lebt.current) await stoppeKamera()
  }

  /** Kamera ging nicht an oder ist ausgefallen (Website und NativScanner). */
  function kameraAus(art) {
    if (!lebt.current) return
    setKameraArt(art)
    setZustand('aus')
  }

  /** Ganz aus und wieder an. App: NativScanner kurz weg, dann neu. */
  async function kameraNeu() {
    setZustand('sende')
    await stoppeKamera()
    if (istApp()) await new Promise(fertig => setTimeout(fertig, 600))
    if (lebt.current) starteKamera()
  }

  function kameraWechseln() {
    kameraRef.current = kioskKameraWechseln()
    setKamera(kameraRef.current)
    clearTimeout(timerRef.current)
    setMeldung(null)
    kameraNeu()
  }

  // Tablet war aus oder eine andere App hatte die Kamera: html5-qrcode merkt
  // davon nichts, das Bild bleibt einfach stehen. Zweimal hintereinander
  // schlecht = neu starten. In der App gibt es kein Bild zum Nachsehen,
  // dort nach dem Aufwachen immer neu.
  function beobachteBild() {
    let vorher = null
    let schlecht = 0
    const takt = setInterval(() => {
      if (istApp() || document.hidden || zustandRef.current !== 'kamera' ||
          kameraZustand() !== Html5QrcodeScannerState.SCANNING) { vorher = null; schlecht = 0; return }
      const jetzt = bildStand(document.querySelector('#kiosk-reader video'))
      schlecht = bildSteht(vorher, jetzt) ? schlecht + 1 : 0
      vorher = jetzt
      if (schlecht >= 2) { vorher = null; schlecht = 0; kameraNeu() }
    }, BILD_MS)
    const sichtbar = () => {
      if (istApp() && !document.hidden && zustandRef.current === 'kamera') kameraNeu()
    }
    document.addEventListener('visibilitychange', sichtbar)
    return () => { clearInterval(takt); document.removeEventListener('visibilitychange', sichtbar) }
  }

  function pausieren() {
    if (istApp()) return
    try {
      if (kameraZustand() === Html5QrcodeScannerState.SCANNING) qrRef.current.pause(true)
    } catch { /* lief nicht */ }
  }

  function weiter() {
    clearTimeout(timerRef.current)
    if (!lebt.current) return
    setMeldung(null)
    starteKamera()
  }

  async function stoppeKamera() {
    if (istApp()) return
    await startLauf.current.catch(() => {})
    const q = qrRef.current
    qrRef.current = null
    if (!q) return
    try {
      if (q.getState() !== Html5QrcodeScannerState.NOT_STARTED) await q.stop()
      q.clear()
    } catch { /* schon aus */ }
  }

  function zeige(zustandNeu, inhalt, ms) {
    if (!lebt.current) return
    vibriere(zustandNeu === 'ok' ? 'erfolg' : 'fehler')
    setMeldung(inhalt)
    setZustand(zustandNeu)
    clearTimeout(timerRef.current)
    timerRef.current = setTimeout(weiter, ms)
  }

  async function stempeln(payload) {
    // Dieselbe Karte kurz nach dem letzten Ergebnis: nicht noch einmal
    // schicken, der Server wuerde nur mit der Sperrzeit antworten. Ohne
    // setState einfach ignorieren, die Kamera laeuft weiter: der Code kommt
    // in jedem Bild, solange der Kunde die Karte hinhaelt.
    if (payload === letzte.current.payload && Date.now() < letzte.current.bis) {
      scanningRef.current = false
      return
    }
    pausieren()
    setZustand('sende')
    const abbruch = new AbortController()
    let wecker
    try {
      const ort = ortPflicht ? await holeStandort(10_000) : null
      if (!lebt.current) return
      if (ortPflicht && !ort) {
        zeige('fehler', { titel: t('kiosk_error'), text: t('kiosk_personal'), personal: t('scan_geo_none') }, FEHLER_MS)
        return
      }
      wecker = setTimeout(() => abbruch.abort(), ANFRAGE_MS)
      const res = await fetch(`${API_URL}/api/scan`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Staff-Token': geraeteToken() },
        // kiosk: der Server wendet die Tablet-Regeln (Sperrzeit, ein Stempel)
        // auch an, wenn der Zugang inzwischen eine andere Rolle hat.
        body: JSON.stringify({ qrPayload: payload, count: 1, kiosk: true, ...(ort || {}) }),
        signal: abbruch.signal,
      })
      const data = await res.json().catch(() => ({}))
      if (!lebt.current) return
      letzte.current = { payload, bis: Date.now() + GLEICHE_KARTE_MS }
      if (!res.ok) {
        const a = ablehnung(res.status, data, t)
        if (a.art === 'gesperrt') {
          await stoppeKamera()
          if (lebt.current) setZustand('gesperrt')
        } else {
          zeige('fehler', a, FEHLER_MS)
        }
        return
      }
      const voll = data.rewardEarned || (data.rewardThreshold && data.stamps >= data.rewardThreshold)
      zeige('ok', {
        titel: voll ? t('kiosk_full') : t('kiosk_stamped', { n: data.stamps, m: data.rewardThreshold }),
        text: voll ? t('kiosk_full_sub') : t('kiosk_thanks'),
      }, ERGEBNIS_MS)
    } catch {
      zeige('fehler', { titel: t('kiosk_error'), text: t('kiosk_offline') }, FEHLER_MS)
    } finally {
      clearTimeout(wecker)
    }
  }

  async function vorBeenden() {
    lebt.current = false
    clearTimeout(timerRef.current)
    await stoppeKamera()
  }

  return (
      <div className="kiosk-seite" style={s.seite}>
        {/* Vordere Kamera gespiegelt zeigen, sonst bewegt der Kunde die Karte in
            die falsche Richtung. Gelesen wird das Originalbild. */}
        {kamera === 'vorne' && <style>{'#kiosk-reader video { transform: scaleX(-1) }'}</style>}
        <div style={s.kopf}>{shopName}</div>

        <div id="kiosk-reader" style={{ ...s.kamera, display: zustand === 'kamera' ? 'block' : 'none' }} />
        {istApp() && zustand === 'kamera' && (
            <NativScanner kiosk vorne={kamera === 'vorne'} hinweis={t('kiosk_prompt')} onCode={gescannt} onProblem={kameraAus} />
        )}

        {zustand === 'kamera' && <h1 style={s.prompt}>{t('kiosk_prompt')}</h1>}
        {zustand === 'kamera' && einrichten && !wach && <KioskPersonal t={t} text={t('kiosk_wach_hinweis')} />}
        {zustand === 'aus' && !kameraArt && <div style={s.box} />}
        {zustand === 'aus' && kameraArt && (
            <KioskPanne t={t} personal={t(kameraArt === 'verweigert' ? 'kiosk_kamera_verweigert' : 'kiosk_kamera_fehler')}>
              {istApp() && kameraArt === 'verweigert' && (
                  <button style={s.btn} onClick={einstellungenOeffnen}>{t('app_einstellungen_oeffnen')}</button>
              )}
              <button style={s.btn} onClick={kameraNeu}>{t('kiosk_camera_start')}</button>
            </KioskPanne>
        )}
        {zustand === 'gesperrt' && <KioskPanne t={t} personal={t('kiosk_gesperrt_personal')} />}
        {zustand === 'sende' && <div style={s.box}><h1 style={{ ...s.prompt, color: 'white' }}>{t('kiosk_wait')}</h1></div>}
        {(zustand === 'ok' || zustand === 'fehler') && meldung && (
            <div style={{ ...s.box, background: zustand === 'ok' ? '#e8f5ec' : '#fff4e5', color: '#1A1A2E' }} role="status" aria-live="polite">
              <div style={s.symbol} aria-hidden="true">{zustand === 'ok' ? '✓' : '!'}</div>
              {meldung.titel && <h1 style={s.titel}>{meldung.titel}</h1>}
              {/* Der Server antwortet in der Sprache des Kunden, nicht des Tablets. */}
              <p style={s.text} dir="auto">{meldung.text}</p>
              {meldung.personal && <KioskPersonal t={t} text={meldung.personal} />}
              <button style={s.btnLeise} onClick={weiter}>{t('kiosk_next')}</button>
            </div>
        )}

        <KioskOffline />
        <KioskBeenden onMenue={offen => { menueOffen.current = offen }} onKamera={kameraWechseln} vorher={vorBeenden}
                      hinweis={wach ? null : t('kiosk_wach_hinweis')} />
      </div>
  )
}
