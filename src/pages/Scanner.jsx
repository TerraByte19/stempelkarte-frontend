import { useState, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { Html5Qrcode, Html5QrcodeScannerState } from 'html5-qrcode'
import { useLang, localeTag } from '../LangContext'
import Icon from '../components/Icon'
import BestaetigenDialog from '../components/BestaetigenDialog'
import { punkteFuer, formatierePunkte, centsAusEingabe } from '../lib/pointsOf'
import { holeStandort, erlaubnisStatus, warSchonFreigegeben, merkeFreigabe, plattform, alsAppInstalliert } from '../lib/standort'
import Kiosk from './Kiosk'
import Anzeige from './Anzeige'
import KioskWarten from '../components/KioskTafel'
import { vergissKiosk, warKiosk } from '../lib/kiosk'
import { ANZEIGE, vergissAnzeige, warAnzeige } from '../lib/anzeige'
import { lade as ladeWahl, speichere as speichereWahl, rundeHinzu, naechsterGegner, messenJetzt, statusText } from '../lib/scannerWahl'
import { starteLeser, verfuegbareLeser } from '../lib/scannerLeser'
import { beobachteLage, lageDaten } from '../lib/scannerLage'
import { neueSperre } from '../lib/scanSperre'
import { resetText } from '../lib/resetFrage'
import { paketText } from '../lib/paketText'
import { websiteUrl } from '../lib/website'
import { vergessen } from '../lib/geraet/speicher'
import { geraeteToken, tabFremd } from '../lib/tabLaden'
import { istApp, appPlattform } from '../lib/plattform'
import { appSperrText } from '../lib/zahlung'
import { scanMeldung, scanPraemie } from '../lib/scanMeldung'
import { hapticArt, vibriere } from '../lib/geraet/haptik'
import { einstellungenOeffnen } from '../lib/geraet/einstellungen'
import NativScanner from '../components/NativScanner'
import KioskBeenden from '../components/KioskBeenden'
import GuthabenKarte from '../components/GuthabenKarte'
import GutscheinVerkaufen from '../components/GutscheinVerkaufen'
import { BUCHUNG_MS, geraetAbgemeldet, guthabenAnfrage } from '../lib/guthabenApi'
import { darfMehrAlsAbbuchen, istZahlcode, scanStateAus } from '../lib/guthaben'
import { geraetKennung } from '../lib/guthabenVorgang'
import { leseText } from '../hooks/useGuthabenVorgang'
import AppAnleitung from '../components/AppAnleitung'
import { useInstallPrompt } from '../hooks/useInstallPrompt'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8080'

// Ueber 500 Euro wird nachgefragt. Billigste Abwehr gegen den Vertipper,
// wegen dem es die Korrektur ueberhaupt gibt: 1450 statt 145 ist schneller
// getippt, als man denkt.
const NACHFRAGE_AB_CENTS = 50_000

// Stille Scanner-Messung (lib/scannerWahl) ist aus. Sie liess die Kamera
// nach dem Treffer noch bis 1,5 s laufen, damit der zweite Leser seine Zeit
// melden kann - das Personal sah Kamera und Stempelmaske gleichzeitig. Die
// Kamera geht jetzt beim Treffer sofort aus, damit laesst sich der zweite
// Leser nicht mehr messen. Die Daten bis 18.11.2026 waren ohnehin verzerrt:
// der Herausforderer las sofort nach resume(), und nach seinem Treffer wurde
// "alt" nicht mehr gezaehlt (daher immer "+1500 ms"). Wieder einschalten nur
// mit neuer Messmethode. Geraete, die schon umgeschaltet haben, behalten
// ihren Leser (stand.aktiv).
const MESSUNG_AN = false

export default function Scanner() {
  const { t, lang } = useLang()
  const [qrInput, setQrInput] = useState('')
  const [result, setResult] = useState(null)
  const [loading, setLoading] = useState(false)
  const [cameraActive, setCameraActive] = useState(false)
  const [pendingScan, setPendingScan] = useState(null)
  const [selectedCount, setSelectedCount] = useState(1)
  // Rueckfrage vor "Karte zuruecksetzen": der Knopf sitzt direkt unter
  // "Stempel bestaetigen", ein Fehltipp loeschte sonst alle Stempel.
  const [resetFrage, setResetFrage] = useState(false)

  // Punktekarten: was der Server nach dem Scan ueber die Karte sagt.
  const [scanState, setScanState] = useState(null)
  // Letzter gescannter QR, fuer "Paket aufladen" aus dem Ergebnis "leer".
  const letzterQr = useRef(null)
  const [betrag, setBetrag] = useState('')
  const [pointsError, setPointsError] = useState(null)
  const [korrekturOffen, setKorrekturOffen] = useState(false)
  const [korrekturBetrag, setKorrekturBetrag] = useState('')
  // Laeuft die Typ-Abfrage noch? Solange keine der beiden Masken zeigen.
  const [typPruefung, setTypPruefung] = useState(false)
  // Zaehlt jede Abfrage des Kartentyps. Eine verspaetete Antwort zur vorigen
  // Karte darf nicht Name und Stand der naechsten ueberschreiben.
  const typRunde = useRef(0)
  const inputRef = useRef()
  const html5QrRef = useRef(null)
  const scanningRef = useRef(false)
  // Stille Scanner-Messung (lib/scannerWahl): neben dem heutigen Scanner
  // liest je Stempel ein Herausforderer mit. Der erste Treffer stempelt.
  const wahlRef = useRef(ladeWahl(localStorage))
  const rundeRef = useRef(null)
  // Hoch- und Querformat: haelt die Leseflaeche des alten Lesers aktuell,
  // solange die Kamera laeuft (lib/scannerLage). Wert = Aufraeum-Funktion.
  const lageRef = useRef(null)
  // Code des Kunden davor: nach Weiter/Abbrechen erst wieder angenommen,
  // wenn er kurz aus dem Bild war (lib/scanSperre).
  const letzterTrefferRef = useRef(null)
  const sperreRef = useRef(neueSperre())
  const [wahlStatus, setWahlStatus] = useState(() => statusText(wahlRef.current))
  const navigate = useNavigate()

  // Standort-Freigabe: gescannt wird erst, wenn der Browser den Ort hergibt.
  // Die Abfrage kommt beim Oeffnen, nicht erst nach dem Scan - dort liess sie
  // sich wegklicken, und der Stempel ging trotzdem raus.
  // 'pruefe' | 'frei' | 'offen' | 'verweigert'
  const [ortStatus, setOrtStatus] = useState('pruefe')
  // Vom Admin befreite Laeden scannen ohne Standort.
  const [ortPflicht, setOrtPflicht] = useState(true)
  // Zugang mit Rolle KIOSK: Tablet, der Kunde stempelt selbst (Kiosk.jsx).
  // Rolle ANZEIGE (Scan-Display, Anzeige.jsx) gilt hier genauso als
  // Kundengeraet, mit anzeige: true.
  // null = noch nicht bekannt, 'fehler' = Einstellungen nicht geladen.
  // Solange nicht klar ist, ob das ein Tablet ist, gibt es keine
  // Personal-Masken - auf einem Kundentablet waere "Karte zuruecksetzen"
  // fuer jeden erreichbar (der Server lehnt ab, aber zeigen muss man es nicht).
  const [kiosk, setKiosk] = useState(null)
  // Dieses Geraet war schon ein Kundentablet (lib/kiosk): dann bekommt der
  // Kunde auch beim Laden, ohne Netz und bei entzogenem Zugang kein "Abmelden".
  const [kioskGemerkt] = useState(() => warKiosk())
  // Und es war zuletzt ein Scan-Display: Texte beim Warten passend dazu.
  const [anzeigeGemerkt] = useState(() => warAnzeige())
  const [zugangWeg, setZugangWeg] = useState(false)
  // Rolle dieses Zugangs: was der Server einer Aushilfe verbietet, zeigt die
  // Guthaben-Maske gar nicht erst an.
  const [rolle, setRolle] = useState(null)
  // Wer offene Guthaben-Vorgaenge gesendet hat (lib/guthabenVorgang.js geraetKennung).
  const [absender, setAbsender] = useState(null)
  // Zahlcode gescannt, aber der Stand kam nicht, oder der Server lehnt den Code ab (400): Meldung.
  const [zahlcodeFehler, setZahlcodeFehler] = useState(null)
  // Antwort von /api/guthaben/info, nur wenn der Laden Guthaben verkauft.
  const [guthabenInfo, setGuthabenInfo] = useState(null)
  const [gutscheinOffen, setGutscheinOffen] = useState(false)

  // Besitzer (mit token) → Zurück-Pfeil zum Dashboard.
  // Mitarbeiter (nur staffToken) → Abmelden-Button zurück zum Login.
  const isScannerDevice = !localStorage.getItem('token')

  // Mitarbeiter-Geraet: "App aufs Handy" steht hier, es hat kein Menue. Besitzer
  // und Filiale finden es in ihrem. Nicht am Rechner, dort fehlt auch das Banner.
  const [anleitung, setAnleitung] = useState(false)
  const { installiert, geraet } = useInstallPrompt()
  const zeigeAnleitung = isScannerDevice && !istApp() && !installiert && geraet !== 'desktop'

  function logout() {
    vergessen('staffToken', 'staffTokenLabel')
    navigate('/login')
  }

  useEffect(() => () => stopCamera(), [])

  useEffect(() => {
    let status = null
    let aktiv = true
    standortPflicht().then(pflicht => {
      if (!aktiv) return null
      if (!pflicht) {
        setOrtPflicht(false)
        setOrtStatus('frei')
        return null
      }
      return erlaubnisStatus().then(pruefeErlaubnis)
    })
    function pruefeErlaubnis(s) {
      if (!aktiv) return
      status = s
      if (s) {
        // Erlaubnis in den Einstellungen geaendert: sofort nachziehen.
        s.onchange = () => {
          if (s.state === 'granted') setOrtStatus('frei')
          else if (s.state === 'denied') setOrtStatus('verweigert')
        }
        if (s.state === 'granted') { setOrtStatus('frei'); return }
        if (s.state === 'denied') { setOrtStatus('verweigert'); return }
      }
      // Noch nicht entschieden. Schon einmal freigegeben: gleich fragen.
      // Sonst erst erklaeren und auf den Knopf warten.
      if (warSchonFreigegeben()) ortFreigeben()
      else setOrtStatus('offen')
    }
    return () => {
      aktiv = false
      if (status) status.onchange = null
    }
  }, [])

  // Ein USB- oder Bluetooth-Scanner tippt in das versteckte Feld. Immer wenn es
  // (wieder) da ist, bekommt es den Fokus: am Anfang, nach "Kamera stoppen" und
  // nach der Anleitung. Sonst geht der naechste Scan verloren, und sein Enter
  // oeffnet die Anleitung noch einmal. Laeuft nach dem Aufraeumen von
  // useDialogFokus, das den Fokus auf den Knopf zuruecklegt.
  const feldBereit = kiosk === false && ortStatus === 'frei' && !pendingScan && !result && !cameraActive && !anleitung && !gutscheinOffen
  useEffect(() => {
    if (feldBereit) inputRef.current?.focus()
  }, [feldBereit])

  // Fragt den Server, ob dieser Laden einen Standort braucht. Geht das
  // schief (alter Server, kein Netz), gilt die Pflicht - sicherer Rueckfall.
  async function standortPflicht() {
    try {
      const res = await fetch(`${API_URL}/api/scan/einstellungen`, {
        headers: { 'X-Staff-Token': geraeteToken() },
      })
      setZugangWeg(res.status === 401 || res.status === 403)
      if (!res.ok) { setKiosk('fehler'); return true }
      const data = await res.json()
      // Scan-Display: zeigt nur einen Code, stempelt selbst nichts - kein Standort.
      const anzeige = data.rolle === ANZEIGE
      if (data.kiosk !== true && !anzeige) vergissKiosk()
      if (!anzeige) vergissAnzeige()
      setRolle(data.rolle || null)
      setAbsender(geraetKennung(data, geraeteToken()))
      // selbstEinloesen: Schalter "Darf Prämien einlösen" - das Tablet sagt dann
      // bei voller Karte, dass der naechste Scan die Praemie einloest.
      setKiosk(data.kiosk === true || anzeige
          ? { shopName: data.shopName || '', anzeige, selbstEinloesen: data.selbstEinloesen === true }
          : false)
      return !anzeige && data.standortPflicht !== false
    } catch {
      setKiosk('fehler')
      return true
    }
  }

  // "Gutschein verkaufen" nur, wenn der Laden freigeschaltet ist. Aelteres
  // Backend (404) oder kein Netz: kein Knopf. Scannen und Abbuchen haengen
  // nicht daran.
  useEffect(() => {
    if (kiosk !== false) return
    let aktiv = true
    guthabenAnfrage('/api/guthaben/info').then(a => {
      if (!aktiv) return
      setGuthabenInfo(a.status === 200 && a.data?.aktiv === true && a.data.cardId ? a.data : null)
    })
    return () => { aktiv = false }
  }, [kiosk])

  async function gutscheinVerkaufen() {
    // Erst die Kamera aus, sonst liest sie hinter dem QR-Code weiter Karten.
    await stopCamera()
    setGutscheinOffen(true)
  }

  function einstellungenNochmal() {
    setKiosk(null)
    standortPflicht().then(p => { if (!p) { setOrtPflicht(false); setOrtStatus('frei') } })
  }

  // Kundentablet ohne Aufsicht: Server oder Standort nicht da - von selbst
  // weiter versuchen. Verweigerter Standort wird nur nachgesehen, nicht neu
  // gefragt; beim allerersten Mal drueckt das Personal den Knopf.
  const tablet = isScannerDevice && kiosk !== false && (kioskGemerkt || (!!kiosk && kiosk !== 'fehler'))
  useEffect(() => {
    if (!tablet) return
    if (kiosk === 'fehler') {
      const uhr = setTimeout(einstellungenNochmal, 10_000)
      window.addEventListener('online', einstellungenNochmal)
      return () => { clearTimeout(uhr); window.removeEventListener('online', einstellungenNochmal) }
    }
    if (!kiosk || ortStatus === 'frei' || ortStatus === 'pruefe') return
    const takt = setInterval(async () => {
      const erlaubnis = await erlaubnisStatus()
      if (erlaubnis?.state === 'granted') setOrtStatus('frei')
      else if (erlaubnis?.state !== 'denied' && warSchonFreigegeben()) ortFreigeben()
    }, 10_000)
    return () => clearInterval(takt)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tablet, kiosk, ortStatus])

  async function ortFreigeben() {
    setOrtStatus('pruefe')
    const ort = await holeStandort(15_000)
    if (ort) { merkeFreigabe(); setOrtStatus('frei'); return }
    const s = await erlaubnisStatus()
    setOrtStatus(s?.state === 'denied' ? 'verweigert' : 'offen')
  }

  useEffect(() => {
    if (!qrInput.trim()) return
    if (scanningRef.current) return
    const timer = setTimeout(() => {
      scanningRef.current = true
      handleQrScanned(qrInput.trim())
    }, 300)
    return () => clearTimeout(timer)
  }, [qrInput])

  // App: Ergebnis spuerbar machen (Stempel gebucht oder abgelehnt).
  useEffect(() => {
    const art = hapticArt(result)
    if (art) vibriere(art)
  }, [result])

  async function handleQrScanned(payload) {
    vibriere('treffer')
    letzterTrefferRef.current = payload
    setQrInput('')
    // Kamera sofort aus: das Personal soll nicht Kamera und Stempelmaske
    // gleichzeitig sehen (siehe MESSUNG_AN).
    kameraPausieren()
    setPendingScan(payload)
    setSelectedCount(1)
    punkteZustandZuruecksetzen()

    // Solange der Typ nicht feststeht, wird KEINE der beiden Masken
    // gezeigt. Vorher rutschte hier immer erst die Stempelmaske ins Bild
    // und sprang dann um - bei einem Render-Kaltstart sekundenlang. Das
    // Personal haette in der Zeit schon auf "Stempel vergeben" tippen
    // koennen.
    setTypPruefung(true)

    const runde = ++typRunde.current
    if (istZahlcode(payload)) { ladeGuthabenkarte(payload, runde); return }
    // Welcher Kartentyp? Steht nicht im QR, sondern hinter der cardId.
    try {
      const token = geraeteToken()
      const res = await fetch(`${API_URL}/api/scan/state`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Staff-Token': token },
        body: JSON.stringify({ qrPayload: payload }),
      })
      const data = res.ok || res.status === 400 ? await res.json() : null
      if (runde !== typRunde.current) return
      if (res.ok) setScanState(data)
      // 400: der Code gilt nicht, zum Beispiel der alte einer Guthabenkarte.
      // Stempeln ginge damit auch nicht, also gleich den Grund zeigen.
      else if (data?.error) setZahlcodeFehler(leseText({ status: 400, data }, t, 'guth_lade_fehler'))
      // Sonst kein ok: entweder kennt der Server die Route noch nicht (Deploy
      // laeuft) oder die Karte ist unbekannt. Beides faellt auf die
      // Stempelmaske zurueck; der eigentliche Fehler kommt dann beim Buchen
      // mit einer brauchbaren Meldung.
    } catch {
      // Netzfehler: ebenfalls Stempelmaske. Kein Abbruch, das Personal
      // steht am Kunden.
    } finally {
      if (runde === typRunde.current) setTypPruefung(false)
    }
  }

  /**
   * Zahlcode: das ist sicher eine Guthabenkarte. Klappt es nicht, nie auf die
   * Stempelmaske zurueckfallen, sondern sagen, warum.
   */
  async function ladeGuthabenkarte(payload, runde) {
    const antwort = await guthabenAnfrage('/api/guthaben/stand', { rumpf: { qrPayload: payload }, timeoutMs: BUCHUNG_MS })
    if (runde !== typRunde.current) return
    if (antwort.status === 200 && antwort.data) setScanState(scanStateAus(antwort.data))
    // Geraet abgemeldet: derselbe Hinweis samt Weg zur Anmeldung wie beim Start.
    else if (geraetAbgemeldet(antwort)) { setZugangWeg(true); setKiosk('fehler') }
    else setZahlcodeFehler(leseText(antwort, t, 'guth_lade_fehler'))
    setTypPruefung(false)
  }

  function zahlcodeNochmal() {
    setZahlcodeFehler(null)
    setTypPruefung(true)
    ladeGuthabenkarte(pendingScan, ++typRunde.current)
  }

  // ── Scanner-Messung ──────────────────────────────────────────────────

  function rundeStarten() {
    rundeBeenden(false)
    const stand = wahlRef.current
    const runde = { start: performance.now(), gegner: null, messen: false, leser: null, alt: null, gegnerMs: null, timer: null, pausiert: false }
    rundeRef.current = runde
    const video = document.querySelector('#qr-reader video')
    if (!video) return
    const messen = MESSUNG_AN && messenJetzt(stand)
    const gegner = messen ? naechsterGegner(stand, verfuegbareLeser()) : stand.aktiv
    if (!gegner) return
    runde.gegner = gegner
    runde.messen = messen
    runde.leser = starteLeser(gegner, video, text => treffer(gegner, text), {
      // Erst lesen, wenn html5-qrcode selbst wieder scannt. Nach resume()
      // ist video.paused sofort false, im Video steht aber noch das
      // eingefrorene Bild mit dem QR des Kunden davor. html5-qrcode wartet
      // deshalb 200 ms nach "playing" (camera/core-impl.js), der
      // Herausforderer las sofort - und der vorige Kunde bekam den Stempel
      // des naechsten (Meldung aus einem Laden, 18.11.2026). Nebenbei kommen Treffer
      // so nur noch im Zustand SCANNING; vorher griff pause() in
      // kameraPausieren bei einem so fruehen Treffer nicht.
      bereit: () => html5QrRef.current?.getState() === Html5QrcodeScannerState.SCANNING,
    })
  }

  function treffer(art, text) {
    // Code des Kunden davor, noch im Bild: verwerfen, der Leser liest
    // weiter. Nur fuer einen neuen Scan - der zweite Leser einer Messrunde
    // (scanningRef schon true) soll seine Zeit weiter melden.
    if (!scanningRef.current && sperreRef.current.verwirft(text, performance.now())) return false
    const r = rundeRef.current
    const ms = r ? performance.now() - r.start : 0
    if (r) {
      if (art === 'alt') { if (r.alt == null) r.alt = ms } else if (r.gegnerMs == null) r.gegnerMs = ms
    }
    // Der erste Treffer stempelt, egal von welchem Leser.
    if (!scanningRef.current) {
      scanningRef.current = true
      handleQrScanned(text)
    }
    if (!r) return
    if (!r.messen || (r.alt != null && r.gegnerMs != null)) rundeBeenden(true)
    else if (!r.timer) r.timer = setTimeout(() => rundeBeenden(true), 1500)
  }

  function rundeBeenden(werten) {
    const r = rundeRef.current
    if (!r) return
    rundeRef.current = null
    clearTimeout(r.timer)
    r.leser?.stop()
    if (r.messen && scanningRef.current) kameraPausieren()
    if (!werten || !r.messen || !r.gegner || (r.alt == null && r.gegnerMs == null)) return
    // Hat der alte Leser nach dem Herausforderer 1,5 s lang nichts gefunden,
    // zaehlt er mit dieser Wartezeit als Untergrenze.
    const alt = Math.round(r.alt != null ? r.alt : r.gegnerMs + 1500)
    const gegnerMs = r.gegnerMs == null ? null : Math.round(r.gegnerMs)
    wahlRef.current = rundeHinzu(wahlRef.current, { gegner: r.gegner, alt, gegnerMs })
    speichereWahl(localStorage, wahlRef.current)
    setWahlStatus(statusText(wahlRef.current))
    // Fuer die Uebersicht im Admin, ohne Kundendaten. Fehler sind egal.
    if (tabFremd()) return
    fetch(`${API_URL}/api/scan/messung`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Staff-Token': localStorage.getItem('staffToken') },
      body: JSON.stringify({ gegner: r.gegner, altMs: alt, gegnerMs, aktiv: wahlRef.current.aktiv,
        plattform: plattform(), geraet: (navigator.userAgent || '').slice(0, 200),
        // Hoch oder quer gehalten, und passt das Kamerabild dazu?
        ...lageDaten(document.querySelector('#qr-reader video')), app: alsAppInstalliert() === true }),
    }).catch(() => {})
  }

  function punkteZustandZuruecksetzen() {
    setScanState(null)
    setZahlcodeFehler(null)
    setBetrag('')
    setPointsError(null)
    setKorrekturOffen(false)
    setKorrekturBetrag('')
  }

  /**
   * Gemeinsamer Weg fuer buchen, einloesen, korrigieren und zuruecknehmen.
   * Alle vier schicken denselben QR mit, bekommen dieselbe Antwort und enden
   * im selben Ergebnisfenster.
   */
  async function punkteAufruf(pfad, rumpf) {
    setLoading(true)
    setPointsError(null)
    try {
      // Bei jeder Buchung: der Server prueft auch Korrektur, Einloesen und
      // Zuruecknehmen.
      const ort = ortPflicht ? await holeStandort() : null
      if (ortPflicht && !ort) {
        setPointsError(t('scan_geo_none'))
        return
      }
      const token = geraeteToken()
      const res = await fetch(`${API_URL}${pfad}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Staff-Token': token },
        body: JSON.stringify({ qrPayload: pendingScan, ...rumpf, ...(ort || {}) }),
      })
      const data = await res.json().catch(() => ({}))
      if (res.ok) {
        setResult({ success: true, points: true, data })
        setPendingScan(null)
      } else if (res.status === 404) {
        // Meistens kein Fehler im Panel, sondern ein laufender Deploy.
        setPointsError(t('scan_points_backend_old'))
      } else {
        setPointsError(appSperrText(data, t) || data.error || t('scan_server_error'))
      }
    } catch {
      setPointsError(t('scan_server_error'))
    } finally {
      setLoading(false)
    }
  }

  async function buchen(cents) {
    if (cents === null) return
    if (cents >= NACHFRAGE_AB_CENTS) {
      const text = t('scan_points_confirm_big', { betrag: euroText(cents) })
      if (!confirm(text)) return
    }
    await punkteAufruf('/api/points/earn', { amountCents: cents })
  }

  async function korrigieren() {
    // Vorzeichen selbst lesen: centsAusEingabe weist negative Eingaben ab,
    // weil beim normalen Buchen nichts Negatives gemeint sein kann.
    const text = korrekturBetrag.trim()
    const negativ = text.startsWith('-')
    const cents = centsAusEingabe(negativ ? text.slice(1) : text)
    if (cents === null) return
    await punkteAufruf('/api/points/correct', { amountCents: negativ ? -cents : cents })
  }

  function euroText(cents) {
    return (cents / 100).toFixed(2).replace('.', ',')
  }

  /** Eine Buchung in einer Zeile, wie sie ueber dem Zuruecknehmen steht. */
  function buchungText(b) {
    const uhr = new Date(b.createdAt)
      .toLocaleTimeString(localeTag(lang), { hour: '2-digit', minute: '2-digit' })
    const praemie = b.rewardName ? ` (${b.rewardName})` : ''
    return `${b.deltaText} ${t('cards_catalog_cost')}${praemie} - ${uhr}`
  }

  async function confirmScan() {
    if (!pendingScan) return
    letzterQr.current = pendingScan
    setLoading(true)
    setResult(null)
    try {
      // Ohne Ort kein Stempel - der Server wuerde ihn ohnehin ablehnen.
      const ort = ortPflicht ? await holeStandort() : null
      if (ortPflicht && !ort) {
        setResult({ success: false, message: t('scan_geo_none') })
        return
      }
      const token = geraeteToken()
      const res = await fetch(`${API_URL}/api/scan`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Staff-Token': token },
        body: JSON.stringify({ qrPayload: pendingScan, count: selectedCount, ...(ort || {}) }),
      })
      // Antwort darf auch kein JSON sein (Proxy-Fehlerseite) - dann leeres Objekt.
      const data = await res.json().catch(() => ({}))
      if (res.ok) {
        setResult({ success: true, data })
      } else {
        // Meldung vom Server zeigen. Vorher stand hier immer "Ungueltiger
        // QR-Code" - abgelaufenes Token, unbekannte Karte und Serverfehler
        // sahen damit alle gleich aus und waren im Laden nicht zu unterscheiden.
        setResult({ success: false, message: appSperrText(data, t) || data.error || t('scan_invalid_qr') })
      }
    } catch {
      setResult({ success: false, message: t('scan_server_error') })
    } finally {
      setLoading(false)
      setPendingScan(null)
    }
  }

  // Willkommensgeschenk einloesen. Gleiche Standort-Regel wie beim Stempel:
  // der Server lehnt ohne Ort ohnehin ab.
  async function willkommenEinloesen() {
    if (!pendingScan) return
    setLoading(true)
    setResult(null)
    try {
      const ort = ortPflicht ? await holeStandort() : null
      if (ortPflicht && !ort) {
        setResult({ success: false, message: t('scan_geo_none') })
        return
      }
      const token = geraeteToken()
      const res = await fetch(`${API_URL}/api/scan/willkommen`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Staff-Token': token },
        body: JSON.stringify({ qrPayload: pendingScan, ...(ort || {}) }),
      })
      const data = await res.json().catch(() => ({}))
      if (res.ok) {
        setResult({ success: true, welcome: true, data })
      } else {
        // z.B. "schon eingeloest" - genau das soll das Personal lesen.
        setResult({ success: false, message: appSperrText(data, t) || data.error || t('scan_server_error') })
      }
    } catch {
      setResult({ success: false, message: t('scan_server_error') })
    } finally {
      setLoading(false)
      setPendingScan(null)
    }
  }

  // 10er-Karte: neues Paket laden. Geht aus der Maske vor dem Scan und aus
  // dem Ergebnis "Paket leer" (dann ist pendingScan schon weg - der letzte
  // QR bleibt dafuer gemerkt). Gleiche Standort-Regel wie beim Stempel.
  async function aufladen() {
    const qr = pendingScan || letzterQr.current
    if (!qr) return
    const groesse = scanState?.rewardThreshold ?? result?.data?.rewardThreshold ?? ''
    if (!confirm(t('scan_topup_confirm', { n: groesse }))) return
    setLoading(true)
    setResult(null)
    try {
      const ort = ortPflicht ? await holeStandort() : null
      if (ortPflicht && !ort) {
        setResult({ success: false, message: t('scan_geo_none') })
        return
      }
      const token = geraeteToken()
      const res = await fetch(`${API_URL}/api/scan/aufladen`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Staff-Token': token },
        body: JSON.stringify({ qrPayload: qr, ...(ort || {}) }),
      })
      const data = await res.json().catch(() => ({}))
      if (res.ok) {
        setResult({ success: true, data })
      } else {
        setResult({ success: false, message: appSperrText(data, t) || data.error || t('scan_server_error') })
      }
    } catch {
      setResult({ success: false, message: t('scan_server_error') })
    } finally {
      setLoading(false)
      setPendingScan(null)
    }
  }

  async function resetCard() {
    setResetFrage(false)
    if (!pendingScan) return
    setLoading(true)
    setResult(null)
    try {
      const token = geraeteToken()
      const res = await fetch(`${API_URL}/api/scan/reset`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Staff-Token': token },
        body: JSON.stringify({ qrPayload: pendingScan }),
      })
      const data = await res.json().catch(() => ({}))
      if (res.ok) {
        setResult({ success: true, data })
      } else {
        setResult({ success: false, message: appSperrText(data, t) || data.error || t('scan_invalid_qr') })
      }
    } catch {
      setResult({ success: false, message: t('scan_server_error') })
    } finally {
      setLoading(false)
      setPendingScan(null)
    }
  }

  // Dauer-Autofokus/-Belichtung/-Weissabgleich: hilft vor allem iPhone-Safari,
  // das die Kamera im Web-Scanner sonst auf einem Wert "einfriert" -> heller
  // QR (z.B. auf einem Kunden-Display) wird ueberbelichtet und verschwindet.
  // Nicht unterstuetzte Felder ignoriert der Browser still - kein Risiko.
  const KAMERA_FEINSCHLIFF = [
    { focusMode: 'continuous' },
    { exposureMode: 'continuous' },
    { whiteBalanceMode: 'continuous' },
  ]

  async function startCamera() {
    if (istApp()) { setCameraActive(true); return }   // NativScanner (unten) startet die Kamera
    setCameraActive(true)
    await new Promise(resolve => setTimeout(resolve, 300))
    try {
      html5QrRef.current = new Html5Qrcode('qr-reader')
      await html5QrRef.current.start(
          { facingMode: 'environment' },
          {
            fps: 20,
            // Kein qrbox mehr: das GANZE Kamerabild wird gescannt (wie die
            // iPhone-Kamera-App) - kein enger Rahmen, in den man treffen muss.
            videoConstraints: {
              facingMode: 'environment',
              width: { ideal: 1280 },
              height: { ideal: 720 },
              advanced: KAMERA_FEINSCHLIFF,
            },
          },
          (decodedText) => {
            if (!scanningRef.current) treffer('alt', decodedText)
          },
          () => {}
      )
      // Ab jetzt folgt die Leseflaeche dem Kamerafenster - auch wenn das
      // Geraet mitten im Scannen gedreht wird.
      lageRef.current?.()
      lageRef.current = beobachteLage(document.getElementById('qr-reader'), () => html5QrRef.current)
      rundeStarten()
    } catch (e) {
      console.error(e)
      setCameraActive(false)
    }
  }

  // Aufs Kamerabild tippen -> Fokus/Belichtung neu einpendeln lassen.
  // Rettungsanker, wenn die iPhone-Kamera bei starker Helligkeit haengt.
  async function fokusAntippen() {
    try {
      await html5QrRef.current?.applyVideoConstraints({ advanced: KAMERA_FEINSCHLIFF })
    } catch { /* Geraet unterstuetzt das nicht - egal */ }
  }

  // Zwischen zwei Kunden nur pausieren, nicht ausschalten: jedes neue
  // Einschalten ist fuer das iPhone eine neue Kamera-Anfrage, und in der
  // installierten App fragt es dann jedes Mal nach der Erlaubnis.
  function kameraPausieren() {
    if (istApp()) { setCameraActive(false); return }  // Fenster weg = Kamera aus
    try {
      if (html5QrRef.current?.getState() === Html5QrcodeScannerState.SCANNING) {
        html5QrRef.current.pause(true)
      }
    } catch { /* Kamera lief gar nicht - egal */ }
    setCameraActive(false)
  }

  async function kameraWeiter() {
    if (istApp()) { setCameraActive(true); return }
    try {
      if (html5QrRef.current?.getState() === Html5QrcodeScannerState.PAUSED) {
        setCameraActive(true)
        html5QrRef.current.resume()
        rundeStarten()
        return
      }
    } catch {
      // Fortsetzen ging schief: alte Kamera sauber freigeben, dann neu.
      await stopCamera()
    }
    startCamera()
  }

  async function stopCamera() {
    if (istApp()) { setCameraActive(false); return }
    // Messrunde ohne Wertung abbrechen (bewusst nicht ueber rundeBeenden,
    // das haengt an State und wuerde den Aufraeum-Effekt oben verkomplizieren).
    const runde = rundeRef.current
    rundeRef.current = null
    if (runde) { clearTimeout(runde.timer); runde.leser?.stop() }
    lageRef.current?.()
    lageRef.current = null
    if (html5QrRef.current) {
      try {
        await html5QrRef.current.stop()
        html5QrRef.current.clear()
        html5QrRef.current = null
      } catch {
        html5QrRef.current = null
      }
    }
    setCameraActive(false)
  }

  function nextCustomer() {
    setResult(null)
    punkteZustandZuruecksetzen()
    sperreRef.current.setze(letzterTrefferRef.current, performance.now())
    scanningRef.current = false
    kameraWeiter()
  }

  function cancelScan() {
    setResetFrage(false)
    setPendingScan(null)
    punkteZustandZuruecksetzen()
    sperreRef.current.setze(letzterTrefferRef.current, performance.now())
    scanningRef.current = false
    kameraWeiter()
  }

  const kopf = (
        <div style={styles.header}>
          {/* Besitzer: Pfeil zum Dashboard. Mitarbeiter: Abmelden zurück zum Login. */}
          {isScannerDevice ? (
              <button style={styles.backBtn} onClick={logout}>{t('nav_logout')}</button>
          ) : (
              <button style={styles.backBtn} onClick={() => navigate('/')}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M19 12H5M12 5l-7 7 7 7"/>
                </svg>
              </button>
          )}
          <h1 style={styles.title}>{t('scan_title')}</h1>
        </div>
  )

  if (tablet && (kiosk === null || kiosk === 'fehler')) return (
      <KioskWarten onNochmal={einstellungenNochmal} anzeige={anzeigeGemerkt}
                   personal={kiosk === null ? null : t(zugangWeg
                       ? (anzeigeGemerkt ? 'anzeige_gesperrt_personal' : 'kiosk_gesperrt_personal')
                       : (anzeigeGemerkt ? 'anzeige_offline_personal' : 'kiosk_verbindung_personal'))} />
  )

  // Server hat geantwortet, aber der Zugang gilt nicht (401/403): kein
  // "Keine Verbindung", sondern ehrlich "Zugang fehlt" und der Weg zur Anmeldung.
  if (kiosk === 'fehler' && zugangWeg) return (
      <div style={styles.seite}>
        {kopf}
        <div style={styles.popup}>
          <h2 style={styles.popupTitle}>{t('scan_zugang_weg_title')}</h2>
          <p style={styles.popupSubtitle}>{t('scan_zugang_weg_text')}</p>
          <button style={styles.confirmBtn} onClick={logout}>{t('scan_zugang_weg_btn')}</button>
        </div>
      </div>
  )

  // Einstellungen noch nicht da (Render-Kaltstart, kein Netz): warten und
  // neu versuchen, nicht raten.
  if (kiosk === null || kiosk === 'fehler') return (
      <div style={styles.seite}>
        {kopf}
        <div style={styles.popup}>
          <h2 style={styles.popupTitle}>{kiosk === 'fehler' ? t('scan_settings_error') : t('scan_settings_loading')}</h2>
          {kiosk === 'fehler' && (
              <button style={styles.confirmBtn} onClick={einstellungenNochmal}>
                {t('scan_geo_retry')}
              </button>
          )}
        </div>
      </div>
  )

  // Zugang eines Kundentablets, aber der Laden ist hier noch angemeldet:
  // ueber "/" oder die Zurueck-Taste stuende der Kunde im Dashboard.
  if (kiosk && !isScannerDevice) return (
      <div style={styles.seite}>
        {kopf}
        <div style={styles.popup}>
          <h2 style={styles.popupTitle}>{t(kiosk.anzeige ? 'anzeige_inhaber_title' : 'kiosk_inhaber_title')}</h2>
          <p style={styles.popupSubtitle}>{t(kiosk.anzeige ? 'anzeige_inhaber_text' : 'kiosk_inhaber_text')}</p>
          <button style={styles.confirmBtn} onClick={async () => { await vergessen('token', 'shop'); window.location.reload() }}>
            {t(kiosk.anzeige ? 'anzeige_inhaber_btn' : 'kiosk_inhaber_btn')}
          </button>
        </div>
      </div>
  )

  // Scan-Display: eigene Oberflaeche, braucht keinen Standort und keine
  // Masken fuers Personal. Vor der Standort-Abfrage, sonst blitzt sie auf.
  if (kiosk.anzeige) return <Anzeige shopName={kiosk.shopName} />

  if (ortStatus !== 'frei') return (
      <div className={tablet ? 'kiosk-seite' : undefined} style={styles.seite}>
        {/* Kundentablet: Ladenname statt "Abmelden", der Ausgang wie ueberall dort. */}
        {tablet ? (
            <>
              <div style={styles.header}><h1 style={styles.title}>{kiosk.shopName}</h1></div>
              <KioskBeenden dunkel anzeige={anzeigeGemerkt} />
            </>
        ) : kopf}
        <div style={styles.popup}>
          <div style={{ ...styles.popupIcon, display: 'flex', justifyContent: 'center', color: ortStatus === 'verweigert' ? '#c0392b' : '#3C3489' }}>
            <svg width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z"/>
              <circle cx="12" cy="9.5" r="2.5"/>
            </svg>
          </div>
          {ortStatus === 'pruefe' && (
              <h2 style={styles.popupTitle}>{t('scan_geo_checking')}</h2>
          )}
          {ortStatus === 'offen' && (
              <>
                <h2 style={styles.popupTitle}>{t('scan_geo_title')}</h2>
                <p style={styles.popupSubtitle}>{t('scan_geo_text')}</p>
                <p style={styles.hinweis}>{t(istApp() ? (appPlattform() === 'ios' ? 'scan_geo_once_app_ios' : 'scan_geo_once_app_android') : 'scan_geo_once')}</p>
                <button style={styles.confirmBtn} onClick={ortFreigeben}>{t('scan_geo_btn')}</button>
              </>
          )}
          {ortStatus === 'verweigert' && (
              <>
                <h2 style={styles.popupTitle}>{t('scan_geo_denied_title')}</h2>
                <p style={styles.popupSubtitle}>{t('scan_geo_denied_text')}</p>
                <AnleitungStandort t={t} />
                <button style={styles.confirmBtn} onClick={ortFreigeben}>{t('scan_geo_retry')}</button>
              </>
          )}
        </div>
      </div>
  )

  // Tablet-Zugang: eigene Oberflaeche, keine Masken fuers Personal.
  if (kiosk) return <Kiosk shopName={kiosk.shopName} ortPflicht={ortPflicht} selbstEinloesen={kiosk.selbstEinloesen} />

  // Erst wenn die Rolle feststeht: sonst blitzt der Knopf bei der Aushilfe auf.
  const gutscheinKnopf = guthabenInfo && rolle && darfMehrAlsAbbuchen(rolle) && (
      <button type="button" style={styles.btnGutschein} onClick={gutscheinVerkaufen}>
        <Icon name="gift" size={20} />
        {t('guth_gs_verkaufen')}
      </button>
  )

  return (
      <div style={styles.seite}>
        {kopf}

        {/* Volle Breite wie am Anfang, nur die Hoehe etwas gekuerzt -> das Video
            wird oben/unten leicht beschnitten (object-fit:cover, siehe index.css).
            Gescannt wird trotzdem das volle Kamerabild, nicht nur der Ausschnitt. */}
        <div id="qr-reader" onClick={fokusAntippen} title={t('scan_cam_tap_focus')} style={{ display: cameraActive ? 'block' : 'none', width: '100%', height: '520px', maxHeight: '70vh', marginBottom: '8px', borderRadius: '16px', overflow: 'hidden', cursor: 'pointer' }} />
        {istApp() && cameraActive && (
            <NativScanner onCode={text => { if (!scanningRef.current) treffer('nativ', text) }} onAbbruch={stopCamera} />
        )}

        {cameraActive && !istApp() && (
            <>
              <p style={styles.camHint}>{t('scan_cam_hint')}</p>
              {MESSUNG_AN && (
                  <p style={{ ...styles.camHint, opacity: .6 }} title={t('scan_wahl_hint')}>{t('scan_wahl_status', { status: wahlStatus })}</p>
              )}
              <button style={styles.btnStop} onClick={stopCamera}>{t('scan_stop_camera')}</button>
              {gutscheinKnopf}
            </>
        )}

        {result && (() => {
          if (result.welcome) {
            return (
              <div style={{ ...styles.resultBox, background: '#FFF8EC', borderColor: '#B35309' }}>
                <div style={styles.hero}>
                  <div style={{ ...styles.heroIcon, color: '#B35309', display: 'flex', justifyContent: 'center' }}>
                    <Icon name="gift" size={56} strokeWidth={1.5} />
                  </div>
                  <div style={{ ...styles.heroTitle, color: '#1a1a1a' }}>{t('scan_welcome_done_title')}</div>
                  <div style={{ ...styles.heroSub, color: '#5a4600' }}>{t('scan_welcome_done_sub')}</div>
                </div>
                <button style={{ ...styles.btnNext, background: '#3C3489', color: '#fff' }}
                        onClick={nextCustomer}>{t('scan_next')}</button>
              </div>
            )
          }
          if (result.points) {
            const d = result.data
            return (
              <div style={{ ...styles.resultBox, background: '#F0FFF4', borderColor: '#2C5F2E' }}>
                <div style={{ ...styles.resultIcon, display: 'flex', justifyContent: 'center', color: '#2C5F2E' }}>
                  <Icon name="check" size={34} strokeWidth={2.4} />
                </div>
                <div style={styles.resultMessage}>
                  {t('scan_points_balance')}: {d.pointsText}
                </div>
                <div style={styles.resultStamps}>
                  {d.zielName
                    ? `${t('scan_points_next_goal')}: ${d.zielName} - ${t('scan_points_missing', { n: d.fehlendText })}`
                    : t('scan_points_no_goal')}
                </div>
                <button style={{ ...styles.btnNext, background: '#3C3489', color: '#fff' }}
                        onClick={nextCustomer}>{t('scan_next')}</button>
              </div>
            )
          }
          const d = result.success ? result.data : null
          // Mitglieds- und 10er-Karte: Besuch, Abbuchen, leer, aufgeladen.
          // Dort gibt es kein "voll" - die Schwelle ist dort Paketgroesse
          // bzw. 1 und darf nicht als volle Karte gelesen werden.
          const sonder = !!d && ['visited', 'debited', 'empty', 'topup'].includes(d.action)
          const isEmpty = !!d && d.action === 'empty'
          const isRedeemed = !!d && d.action === 'redeemed'
          const isFull = !!d && !isRedeemed && !sonder && (
              d.action === 'full' || d.rewardEarned ||
              (d.rewardThreshold > 0 && d.stamps >= d.rewardThreshold)
          )
          const left = d ? (d.rewardThreshold - d.stamps) : 0
          const isAlmost = !!d && !isFull && !isRedeemed && !sonder && d.rewardThreshold > 0 && left > 0 && left <= 2

          const box = !result.success
              ? { bg: '#FFF0F0', border: '#D00' }
              : isEmpty ? { bg: '#FFF4E5', border: '#B35309' }
              : isRedeemed ? { bg: '#0B7A34', border: '#0B7A34' }
              : isFull ? { bg: '#F4B400', border: '#F4B400' }
              : { bg: '#F0FFF4', border: '#2C5F2E' }

          return (
            <div style={{ ...styles.resultBox, background: box.bg, borderColor: box.border }}>
              {isRedeemed && (
                  <div style={styles.hero}>
                    <div style={{ ...styles.heroIcon, color: '#fff', display: 'flex', justifyContent: 'center' }}><Icon name="gift" size={56} strokeWidth={1.5} /></div>
                    <div style={{ ...styles.heroTitle, color: '#fff' }}>{t('scan_redeemed_title')}</div>
                    <div style={{ ...styles.heroSub, color: 'rgba(255,255,255,0.92)' }}>
                      {t('scan_redeemed_sub', { reward: scanPraemie(d) })}
                    </div>
                  </div>
              )}

              {isFull && (
                  <div style={styles.hero}>
                    <div style={{ ...styles.heroIcon, color: '#1a1a1a', display: 'flex', justifyContent: 'center' }}><Icon name="award" size={56} strokeWidth={1.5} /></div>
                    <div style={{ ...styles.heroTitle, color: '#1a1a1a' }}>{t('scan_full_title')}</div>
                    <div style={{ ...styles.heroSub, color: '#5a4600' }}>
                      {t('scan_full_sub', { reward: scanPraemie(d) })}
                    </div>
                  </div>
              )}

              {!isRedeemed && !isFull && (
                  <>
                    <div style={{ ...styles.resultIcon, display: 'flex', justifyContent: 'center', color: result.success ? '#2C5F2E' : '#D00' }}>
                      <Icon name={result.success ? 'check' : 'x'} size={34} strokeWidth={2.4} />
                    </div>
                    <div style={styles.resultMessage}>
                      {result.success ? scanMeldung(t, result.data) : result.message}
                    </div>
                  </>
              )}

              {result.success && !sonder && (
                  <div style={{
                    ...styles.resultStamps,
                    color: isRedeemed ? 'rgba(255,255,255,0.92)' : isFull ? '#5a4600' : '#666',
                  }}>
                    {t('scan_new_state', { n: d.stamps, total: d.rewardThreshold })}
                    {d.stampsAdded > 1 && <span style={styles.badge}>+{d.stampsAdded}</span>}
                  </div>
              )}

              {sonder && (
                  <div style={{ ...styles.resultStamps, color: isEmpty ? '#B35309' : '#666' }}>
                    {d.action === 'visited'
                        ? t('scan_visits', { n: d.stamps })
                        : t('scan_rest', { n: d.paketRest ?? 0 })}
                  </div>
              )}

              {isEmpty && (
                  <button style={{ ...styles.btnNext, background: '#B35309', color: '#fff', marginBottom: 8 }}
                          onClick={aufladen} disabled={loading}>
                    {loading ? t('scan_processing') : t('scan_topup', { n: d.rewardThreshold })}
                  </button>
              )}

              {isAlmost && (
                  <div style={{ ...styles.almostHint, display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                    <Icon name="bolt" size={15} strokeWidth={2} />
                    {t('scan_almost', { left, reward: scanPraemie(d) })}
                  </div>
              )}

              <button style={{
                ...styles.btnNext,
                background: isFull ? '#1a1a1a' : isRedeemed ? '#fff' : '#3C3489',
                color: isRedeemed ? '#0B7A34' : '#fff',
              }} onClick={nextCustomer}>{t('scan_next')}</button>
            </div>
          )
        })()}

        {pendingScan && !result && (() => {
          // Die Weiche. Ohne Antwort vom Server (alter Stand, Netzfehler)
          // bleibt es bei der Stempelmaske - die ist der Weg, der in echten
          // Laeden laeuft.
          // Erst warten, bis der Typ feststeht. Sonst blitzt die falsche
          // Maske auf und das Personal tippt womoeglich schon darauf.
          if (typPruefung) return (
            <div style={styles.popup}>
              <div style={{ ...styles.popupIcon, display: 'flex', justifyContent: 'center', color: '#3C3489' }}>
                <Icon name="check-circle" size={44} strokeWidth={1.8} />
              </div>
              <h2 style={styles.popupTitle}>{t('scan_detected')}</h2>
              <p style={styles.popupSubtitle}>{t('scan_checking_card')}</p>
              <button style={styles.cancelBtn} onClick={cancelScan}>{t('scan_cancel')}</button>
            </div>
          )

          if (zahlcodeFehler) return (
            <div style={styles.popup}>
              <div style={{ ...styles.popupIcon, display: 'flex', justifyContent: 'center', color: '#B35309' }}>
                <Icon name="warning" size={44} strokeWidth={1.8} />
              </div>
              {istZahlcode(pendingScan) && <h2 style={styles.popupTitle}>{t('cards_type_balance')}</h2>}
              <p style={styles.popupSubtitle} role="alert">{zahlcodeFehler}</p>
              {/* Andere Codes: der Server hat klar abgelehnt, nochmal hilft nicht. */}
              {istZahlcode(pendingScan) && <button style={styles.confirmBtn} onClick={zahlcodeNochmal}>{t('guth_nochmal_laden')}</button>}
              <button style={styles.cancelBtn} onClick={cancelScan}>{t('scan_cancel')}</button>
            </div>
          )

          // Gesperrte Karte: statt Stempeln das Geschenk einloesen. Strikt
          // auf true pruefen - ein aelteres Backend liefert das Feld nicht,
          // dann bleibt alles wie bisher.
          if (scanState?.willkommenOffen === true) return (
            <div style={styles.popup}>
              <div style={{ ...styles.popupIcon, display: 'flex', justifyContent: 'center', color: '#B35309' }}>
                <Icon name="gift" size={44} strokeWidth={1.8} />
              </div>
              <h2 style={styles.popupTitle}>{t('scan_welcome_title')}</h2>
              <p style={styles.popupSubtitle}>{scanState.customerName}</p>
              <div style={styles.standBox}>
                <div style={{ fontSize: '18px', fontWeight: '700', color: '#1a1a1a' }}>
                  {scanState.willkommenText}
                </div>
              </div>
              <p style={styles.popupSubtitle}>{t('scan_welcome_hint')}</p>
              <button style={styles.confirmBtn} onClick={willkommenEinloesen} disabled={loading}>
                {loading ? t('scan_processing') : t('scan_welcome_confirm')}
              </button>
              <button style={styles.cancelBtn} onClick={cancelScan}>{t('scan_cancel')}</button>
            </div>
          )

          const typ = scanState?.type ?? 'STAMP'
          const istPunkte = typ === 'POINTS'
          const cents = centsAusEingabe(betrag)

          // Guthabenkarte: eigene Maske, auch wenn der Laden gerade nichts Neues
          // verkauft. Was auf der Karte ist, muss sich immer abbuchen lassen.
          if (typ === 'BALANCE') return (
            <GuthabenKarte key={pendingScan} qrPayload={pendingScan} scanState={scanState} rolle={rolle} geraet={absender}
                           ortPflicht={ortPflicht} minCents={guthabenInfo?.minCents}
                           onFertig={cancelScan} onAbbrechen={cancelScan} />
          )

          // Mitgliedskarte: ein Tipp = ein Besuch. Keine Anzahl, kein Reset.
          if (typ === 'MEMBER') return (
            <div style={styles.popup}>
              <div style={{ ...styles.popupIcon, display: 'flex', justifyContent: 'center', color: '#3C3489' }}><Icon name="check-circle" size={44} strokeWidth={1.8} /></div>
              <h2 style={styles.popupTitle}>{t('scan_member')}</h2>
              <p style={{ ...styles.popupSubtitle, fontWeight: 700, color: '#1a1a1a' }}>
                {scanState.customerName}
                {Number.isInteger(scanState.stamps) && ` · ${t('scan_visits', { n: scanState.stamps })}`}
              </p>
              <button style={styles.confirmBtn} onClick={confirmScan} disabled={loading}>
                {loading ? t('scan_processing') : t('scan_visit_confirm')}
              </button>
              <button style={styles.cancelBtn} onClick={cancelScan}>{t('scan_cancel')}</button>
            </div>
          )

          // 10er-Karte: abbuchen (Anzahl = Personen auf einer Karte) oder aufladen.
          if (typ === 'PACKAGE') {
            const rest = scanState.paketRest ?? 0
            return (
              <div style={styles.popup}>
                <div style={{ ...styles.popupIcon, display: 'flex', justifyContent: 'center', color: rest > 0 ? '#3C3489' : '#B35309' }}><Icon name="check-circle" size={44} strokeWidth={1.8} /></div>
                <h2 style={styles.popupTitle}>{scanState.customerName}</h2>
                <p style={{ ...styles.popupSubtitle, fontWeight: 700, color: rest > 0 ? '#1a1a1a' : '#B35309' }}>
                  {t('scan_package_stand', { n: rest, paket: paketText(t, scanState.rewardThreshold, scanState.paketEinheit) })}
                </p>
                {rest > 0 && (
                    <>
                      <div style={styles.countButtons}>
                        {[1,2,3,4,5].map(n => (
                            <button key={n} style={{ ...styles.countBtn, background: selectedCount === n ? '#3C3489' : '#f0f0f0', color: selectedCount === n ? 'white' : '#333' }} onClick={() => setSelectedCount(n)}>{n}</button>
                        ))}
                      </div>
                      <button style={styles.confirmBtn} onClick={confirmScan} disabled={loading}>
                        {loading ? t('scan_processing') : `${selectedCount} ${t('scan_debit_confirm')}`}
                      </button>
                    </>
                )}
                <button style={{ ...(rest > 0 ? styles.resetBtn : styles.confirmBtn), ...(rest > 0 ? {} : { background: '#B35309' }) }}
                        onClick={aufladen} disabled={loading}>
                  {loading ? t('scan_processing') : t('scan_topup', { n: scanState.rewardThreshold })}
                </button>
                <button style={styles.cancelBtn} onClick={cancelScan}>{t('scan_cancel')}</button>
              </div>
            )
          }

          if (!istPunkte) return (
            <div style={styles.popup}>
              <div style={{ ...styles.popupIcon, display: 'flex', justifyContent: 'center', color: '#3C3489' }}><Icon name="check-circle" size={44} strokeWidth={1.8} /></div>
              <h2 style={styles.popupTitle}>{t('scan_detected')}</h2>
              {/* Wer steht da: Name und Stand, wie beim Punkte-Fenster. Ein
                  aelteres Backend liefert keinen scanState - dann wie bisher. */}
              {scanState?.customerName && (
                  <p style={{ ...styles.popupSubtitle, fontWeight: 700, color: '#1a1a1a' }}>
                    {scanState.customerName}
                    {Number.isInteger(scanState.stamps) && Number.isInteger(scanState.rewardThreshold)
                        && ` · ${t('scan_stand', { n: Math.min(scanState.stamps, scanState.rewardThreshold), total: scanState.rewardThreshold })}`}
                  </p>
              )}
              <p style={styles.popupSubtitle}>{t('scan_how_many')}</p>
              <div style={styles.countButtons}>
                {[1,2,3,4,5,6,7,8,9,10].map(n => (
                    <button key={n} style={{ ...styles.countBtn, background: selectedCount === n ? '#3C3489' : '#f0f0f0', color: selectedCount === n ? 'white' : '#333' }} onClick={() => setSelectedCount(n)}>{n}</button>
                ))}
              </div>
              <button style={styles.confirmBtn} onClick={confirmScan} disabled={loading}>
                {loading ? t('scan_processing') : `${selectedCount} ${t('scan_confirm')}`}
              </button>
              <button style={styles.resetBtn} onClick={() => setResetFrage(true)} disabled={loading}>
                {t('scan_reset')}
              </button>
              <button style={styles.cancelBtn} onClick={cancelScan}>{t('scan_cancel')}</button>
              {resetFrage && (
                  <BestaetigenDialog id="reset-frage" laeuft={loading}
                                     titel={t('scan_reset_frage')}
                                     text={resetText(t, scanState)}
                                     ja={t('scan_reset_ja')} nein={t('scan_cancel')}
                                     onJa={resetCard} onNein={() => setResetFrage(false)} />
              )}
            </div>
          )

          return (
            <div style={styles.popup}>
              <h2 style={styles.popupTitle}>{t('scan_points_title')}</h2>
              <p style={styles.popupSubtitle}>{scanState.customerName}</p>

              <div style={styles.standBox}>
                <div style={styles.standLabel}>{t('scan_points_balance')}</div>
                <div style={styles.standWert}>{scanState.pointsText}</div>
                <div style={styles.zielZeile}>
                  {scanState.ziel
                    ? `${t('scan_points_next_goal')}: ${scanState.ziel.name} - ${t('scan_points_missing', { n: scanState.fehlendText })}`
                    : t('scan_points_no_goal')}
                </div>
              </div>

              <label style={styles.feldLabel}>{t('scan_points_amount')}</label>
              <input style={styles.betragFeld} type="text" inputMode="decimal"
                     placeholder={t('scan_points_amount_ph')} value={betrag}
                     onChange={e => setBetrag(e.target.value)} autoFocus/>

              {/* Live, was die Buchung ergibt. Der Grund, warum die Rechnung
                  auch im Frontend liegt: das Personal soll das Ergebnis
                  sehen, BEVOR es bestaetigt - nicht danach. */}
              {cents !== null && (
                <div style={styles.vorschau}>
                  {t('scan_points_preview', {
                    betrag: euroText(cents),
                    punkte: formatierePunkte(punkteFuer(
                      cents, scanState.pointsPerEuroX100, scanState.pointsRounding)),
                  })}
                </div>
              )}

              {pointsError && <div style={styles.fehlerBanner}>{pointsError}</div>}

              <button style={{ ...styles.confirmBtn, opacity: cents === null ? 0.5 : 1 }}
                      onClick={() => buchen(cents)} disabled={loading || cents === null}>
                {loading ? t('scan_processing') : t('scan_points_book')}
              </button>

              {scanState.katalog?.length > 0 && (
                <div style={styles.katalog}>
                  <div style={styles.katalogTitel}>{t('scan_points_redeem')}</div>
                  {scanState.katalog.map(r => (
                    <button key={r.id}
                            style={{ ...styles.praemie,
                              opacity: r.bezahlbar ? 1 : 0.45,
                              cursor: r.bezahlbar ? 'pointer' : 'default' }}
                            disabled={!r.bezahlbar || loading}
                            onClick={() => punkteAufruf('/api/points/redeem', { rewardId: r.id })}>
                      <span style={styles.praemieName}>{r.name}</span>
                      <span style={styles.praemieKosten}>
                        {r.bezahlbar
                          ? r.costText
                          : t('scan_points_missing', { n: formatierePunkte(r.fehlendX100) })}
                      </span>
                    </button>
                  ))}
                </div>
              )}

              {!korrekturOffen ? (
                <button style={styles.nebenKnopf} onClick={() => setKorrekturOffen(true)}>
                  {t('scan_points_correct')}
                </button>
              ) : (
                <div style={styles.korrekturBox}>
                  <div style={styles.hinweis}>{t('scan_points_correct_hint')}</div>
                  {/* inputMode text statt decimal: die Dezimaltastatur
                      mancher Geraete hat kein Minus. */}
                  <input style={styles.betragFeld} type="text" inputMode="text"
                         value={korrekturBetrag}
                         onChange={e => setKorrekturBetrag(e.target.value)} autoFocus/>
                  <button style={styles.confirmBtn} onClick={korrigieren} disabled={loading}>
                    {t('scan_points_correct')}
                  </button>
                </div>
              )}

              {/* Der Server liefert hier nur eine Buchung, die noch nicht
                  zurueckgenommen ist und selbst keine Gegenbuchung ist -
                  deshalb genuegt die Pruefung auf Vorhandensein. */}
              {scanState.letzteBuchung && (
                <div style={styles.letzteBox}>
                  <div style={styles.hinweis}>
                    {t('scan_points_last', { text: buchungText(scanState.letzteBuchung) })}
                  </div>
                  <button style={styles.nebenKnopf} disabled={loading}
                          onClick={() => punkteAufruf('/api/points/undo',
                            { bookingId: scanState.letzteBuchung.id })}>
                    {t('scan_points_undo')}
                  </button>
                </div>
              )}

              <button style={styles.cancelBtn} onClick={cancelScan}>{t('scan_cancel')}</button>
            </div>
          )
        })()}

        {gutscheinOffen && (
            <GutscheinVerkaufen info={guthabenInfo} rolle={rolle} geraet={absender} ortPflicht={ortPflicht} onZu={() => setGutscheinOffen(false)} />
        )}

        {!pendingScan && !result && !cameraActive && !gutscheinOffen && (
            <>
              <p style={styles.subtitle}>{t('scan_ready')}</p>
              {/* inputMode none: auf dem Handy keine Bildschirmtastatur, der Scanner tippt trotzdem. */}
              <input ref={inputRef} style={styles.hiddenInput} type="text" inputMode="none" value={qrInput} onChange={e => setQrInput(e.target.value)} disabled={loading} autoComplete="off" autoCorrect="off" autoCapitalize="off" spellCheck="false" />
              <div style={styles.scanArea} onClick={() => inputRef.current?.focus()}>
                <div style={styles.scanIcon}>
                  <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="#3C3489" strokeWidth="1.5">
                    <rect x="3" y="3" width="5" height="5"/><rect x="16" y="3" width="5" height="5"/>
                    <rect x="3" y="16" width="5" height="5"/><path d="M16 16h2v2h-2z"/>
                    <path d="M18 16h2v2h-2z"/><path d="M16 18h2v2h-2z"/><path d="M18 18h2v2h-2z"/>
                  </svg>
                </div>
                <div style={styles.scanText}>{t('scan_ready')}</div>
                <div style={styles.scanHint}>{t('scan_hint')}</div>
              </div>
              <button style={styles.btnCamera} onClick={startCamera}>{t('scan_camera')}</button>
              {gutscheinKnopf}
              {zeigeAnleitung && (
                  <button type="button" style={styles.btnHandy} onClick={() => setAnleitung(true)}>
                    <Icon name="download" size={18} />
                    {t('inst_menu')}
                  </button>
              )}
            </>
        )}
        {anleitung && <AppAnleitung onZu={() => setAnleitung(false)} />}
      </div>
  )
}

/**
 * Wie man den Standort nach einem "Ablehnen" wieder freigibt. Nur die
 * Schritte fuer dieses Geraet: in der installierten App liegt der Schalter
 * woanders als im Browser, und eine Liste fuer alle Faelle liest niemand.
 */
function AnleitungStandort({ t }) {
  const inApp = istApp()
  const os = inApp ? appPlattform() : plattform()
  const schluessel = inApp
      ? (os === 'ios' ? 'scan_geo_steps_app_ios' : 'scan_geo_steps_app_android')
      : os === 'ios'
          ? (alsAppInstalliert() ? 'scan_geo_steps_ios_app' : 'scan_geo_steps_ios_web')
          : os === 'android'
              ? 'scan_geo_steps_android'
              : 'scan_geo_steps_desktop'
  return (
      <>
        <ol style={{ textAlign: 'start', fontSize: '14px', color: '#333', lineHeight: 1.5, margin: '0 0 16px', paddingInlineStart: '20px' }}>
          {t(schluessel, { adresse: new URL(websiteUrl()).host }).split('|').map((schritt, i) => <li key={i} style={{ marginBottom: '6px' }}>{schritt}</li>)}
        </ol>
        {inApp && (
            <button type="button" onClick={einstellungenOeffnen}
                    style={{ width: '100%', padding: '12px', marginBottom: '12px', borderRadius: '12px', border: '1.5px solid #3C3489', background: 'white', color: '#3C3489', fontWeight: 600, fontSize: '15px' }}>
              {t('app_einstellungen_oeffnen')}
            </button>
        )}
      </>
  )
}

const styles = {
  // /scanner liegt ausserhalb des Layouts: eigener Rand wie .main-content
  // (Handy 16px), auf dem iPad mittig mit begrenzter Breite (wie Kiosk).
  // Seitliche und untere Safe-Area fuer iPhone quer / Home-Leiste.
  seite: {
    maxWidth: '720px', margin: '0 auto', boxSizing: 'border-box',
    paddingTop: '16px',
    paddingLeft: 16,
    paddingRight: 16,
    paddingBottom: 'calc(24px + env(safe-area-inset-bottom))',
  },
  standBox: { background: '#f8f8ff', borderRadius: '14px', padding: '16px', marginBottom: '16px' },
  standLabel: { fontSize: '12px', fontWeight: '600', color: '#888', textTransform: 'uppercase', letterSpacing: '0.5px' },
  standWert: { fontSize: '36px', fontWeight: '900', color: '#3C3489', lineHeight: 1.1, margin: '4px 0' },
  zielZeile: { fontSize: '13px', color: '#666' },
  // textAlign 'start' statt 'left': auf Arabisch laeuft die Oberflaeche
  // von rechts nach links.
  feldLabel: { display: 'block', fontSize: '13px', fontWeight: '600', color: '#555', marginBottom: '6px', textAlign: 'start' },
  betragFeld: { width: '100%', padding: '16px', fontSize: '22px', fontWeight: '700', textAlign: 'center', border: '1.5px solid #e0e0e0', borderRadius: '12px', marginBottom: '8px', boxSizing: 'border-box' },
  vorschau: { fontSize: '14px', fontWeight: '600', color: '#2C5F2E', background: '#F0FFF4', borderRadius: '10px', padding: '10px', marginBottom: '14px' },
  fehlerBanner: { fontSize: '13px', fontWeight: '600', color: '#c0392b', background: '#fff0f0', border: '1.5px solid #f5c6cb', borderRadius: '10px', padding: '10px', marginBottom: '12px' },
  katalog: { marginTop: '8px', marginBottom: '12px' },
  katalogTitel: { fontSize: '12px', fontWeight: '700', color: '#888', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '8px', textAlign: 'start' },
  praemie: { width: '100%', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', padding: '14px', background: '#f8f8f8', border: '1.5px solid #e8e8e8', borderRadius: '12px', marginBottom: '6px', fontSize: '15px' },
  praemieName: { fontWeight: '700', color: '#1a1a1a' },
  praemieKosten: { fontSize: '13px', color: '#666' },
  nebenKnopf: { width: '100%', padding: '12px', background: 'transparent', color: '#3C3489', border: '1.5px solid #ddd', borderRadius: '12px', fontSize: '14px', fontWeight: '600', cursor: 'pointer', marginBottom: '10px' },
  korrekturBox: { background: '#fffdf5', border: '1.5px solid #f0e0b0', borderRadius: '12px', padding: '12px', marginBottom: '10px' },
  letzteBox: { borderTop: '1px solid #eee', paddingTop: '12px', marginTop: '4px' },
  hinweis: { fontSize: '12px', color: '#888', marginBottom: '8px', textAlign: 'start' },
  header: { display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '16px' },
  backBtn: { background: 'white', border: '1.5px solid #e0e0e0', borderRadius: '8px', padding: '8px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: '24px', fontWeight: '700', color: '#1a1a1a' },
  subtitle: { fontSize: '14px', color: '#888', margin: '0 0 20px' },
  popup: { background: 'white', borderRadius: '20px', padding: '32px 24px', textAlign: 'center', boxShadow: '0 8px 32px rgba(0,0,0,0.12)', border: '2px solid #e0e0e0', marginBottom: '20px' },
  popupIcon: { fontSize: '48px', marginBottom: '12px' },
  popupTitle: { fontSize: '22px', fontWeight: '700', color: '#1a1a1a', margin: '0 0 6px' },
  popupSubtitle: { fontSize: '14px', color: '#666', margin: '0 0 20px' },
  countButtons: { display: 'flex', flexWrap: 'wrap', gap: '8px', justifyContent: 'center', marginBottom: '20px' },
  countBtn: { width: '52px', height: '52px', borderRadius: '12px', border: 'none', fontSize: '18px', fontWeight: '700', cursor: 'pointer', transition: 'all 0.15s' },
  confirmBtn: { width: '100%', padding: '14px', background: '#3C3489', color: 'white', border: 'none', borderRadius: '12px', fontSize: '16px', fontWeight: '700', cursor: 'pointer', marginBottom: '10px' },
  resetBtn: { width: '100%', padding: '12px', background: '#fff0f0', color: '#c0392b', border: '1.5px solid #f5c6cb', borderRadius: '12px', fontSize: '14px', fontWeight: '600', cursor: 'pointer', marginBottom: '10px' },
  cancelBtn: { width: '100%', padding: '12px', background: 'transparent', color: '#999', border: 'none', borderRadius: '12px', fontSize: '14px', cursor: 'pointer' },
  badge: { background: '#3C3489', color: 'white', borderRadius: '20px', padding: '2px 10px', fontSize: '12px', marginLeft: '8px' },
  resultBox: { borderRadius: '16px', padding: '24px', marginBottom: '20px', textAlign: 'center', border: '3px solid' },
  resultIcon: { fontSize: '36px', marginBottom: '8px' },
  resultMessage: { fontSize: '18px', fontWeight: '600', color: '#1a1a1a', marginBottom: '4px' },
  resultStamps: { fontSize: '15px', fontWeight: '600', color: '#666', marginBottom: '16px' },
  // Grosser, unuebersehbarer Hinweis bei "Karte voll" / "Belohnung eingeloest"
  hero: { padding: '8px 0 14px' },
  heroIcon: { fontSize: '64px', lineHeight: 1, marginBottom: '10px' },
  heroTitle: { fontSize: '30px', fontWeight: '900', letterSpacing: '0.5px', lineHeight: 1.1, marginBottom: '8px' },
  heroSub: { fontSize: '16px', fontWeight: '600', marginBottom: '14px' },
  almostHint: { fontSize: '14px', fontWeight: '700', color: '#B8860B', background: '#FFF8E1', borderRadius: '10px', padding: '8px 12px', marginBottom: '14px' },
  btnNext: { border: 'none', borderRadius: '12px', padding: '14px 24px', fontSize: '16px', fontWeight: '800', cursor: 'pointer', width: '100%' },
  // 16px: unter dieser Schriftgroesse zoomt iPhone-Safari beim Fokus in die Seite.
  hiddenInput: { position: 'fixed', top: '-1000px', left: '-1000px', opacity: 0, width: '1px', height: '1px', fontSize: '16px' },
  scanArea: { borderRadius: '16px', padding: '60px 24px', textAlign: 'center', cursor: 'pointer', border: '2px dashed #e0e0e0', background: '#f8f8f8', transition: 'all 0.2s', marginBottom: '16px' },
  scanIcon: { marginBottom: '16px', display: 'flex', justifyContent: 'center' },
  scanText: { fontSize: '18px', fontWeight: '600', color: '#1a1a1a', marginBottom: '8px' },
  scanHint: { fontSize: '13px', color: '#aaa' },
  camHint: { fontSize: '12px', color: '#999', textAlign: 'center', margin: '0 0 12px' },
  btnStop: { width: '100%', padding: '12px', background: '#ff4444', color: 'white', border: 'none', borderRadius: '12px', fontSize: '14px', fontWeight: '600', cursor: 'pointer', marginBottom: '16px' },
  btnHandy: { width: '100%', marginTop: '12px', padding: '12px', background: 'transparent', color: '#3C3489', border: 'none', borderRadius: '12px', fontSize: '14px', fontWeight: '600', fontFamily: 'inherit', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' },
  btnGutschein: { width: '100%', minHeight: '50px', marginTop: '12px', padding: '13px', background: 'white', color: '#3C3489', border: '1.5px solid #3C3489', borderRadius: '12px', fontSize: '15px', fontWeight: '600', fontFamily: 'inherit', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' },
  btnCamera: { width: '100%', padding: '14px', background: '#f0eeff', color: '#3C3489', border: 'none', borderRadius: '12px', fontSize: '15px', fontWeight: '600', cursor: 'pointer' },
}