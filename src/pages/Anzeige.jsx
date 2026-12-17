import { useEffect, useMemo, useRef, useState } from 'react'
import { QRCodeSVG } from 'qrcode.react'
import { useLang } from '../LangContext'
import { geraeteToken } from '../lib/tabLaden'
import { haltWach, sperreZurueck } from '../lib/kioskGeraet'
import {
  ANZEIGE, ablehnungArt, anzeigeStand, gemerkteKarte, karteWaehlen, merkeAnzeige, merkeCode, merkeKarte,
} from '../lib/anzeige'
import KioskBeenden from '../components/KioskBeenden'
import { KioskPersonal } from '../components/KioskTafel'
import { kioskStil as s } from '../lib/kioskStil'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8080'

// Antwortet der Server so lange nicht, gilt der Abruf als gescheitert.
const ANFRAGE_MS = 10_000
// Kein Netz / Panne: so oft neu versuchen.
const NOCHMAL_MS = 5000
// Der Server lehnt ab (Selbst-Scan aus, Karte pausiert): so oft nachsehen.
const PROBLEM_MS = 60_000
// Zugang entzogen: so oft fragen, ob er wieder gilt.
const ZUGANG_MS = 60_000
// Bleibt der Bildschirm nicht an: so lange steht der Hinweis offen da (wie Kiosk).
const EINRICHTEN_MS = 60_000
// Kartenwahl aus dem Menue: bleibt sie offen stehen, zeigt das Display keinen
// Code und jeder Kunde koennte waehlen. Danach wieder die bisherige Karte.
const WAHL_ZU_MS = 30_000

/** GET mit dem Geraete-Zugang. { status, data }; status 0 = kein Netz. */
async function holen(pfad) {
  const abbruch = new AbortController()
  const uhr = setTimeout(() => abbruch.abort(), ANFRAGE_MS)
  try {
    const res = await fetch(`${API_URL}${pfad}`, {
      headers: { 'X-Staff-Token': geraeteToken() },
      cache: 'no-store',
      signal: abbruch.signal,
    })
    const data = await res.json().catch(() => null)
    return { status: res.status, data }
  } catch {
    return { status: 0, data: null }
  } finally {
    clearTimeout(uhr)
  }
}

/**
 * Scan-Display (Selbst-Scan): ein Zugang mit Rolle ANZEIGE sieht statt dem
 * Scanner nur diese Seite. Sie zeigt einen QR-Code, der jede Minute wechselt;
 * der Kunde scannt ihn mit der Handy-Kamera und bekommt ueber /s/<code> den
 * Stempel. Gueltig ist ein Code nur beim Server, hier wird er nur gezeigt.
 *
 * Wie beim Tablet steht niemand daneben: keine Links, kein "Abmelden" fuer
 * Kunden, Zurueck-Taste gesperrt, jede Panne erholt sich von selbst. Ohne
 * Netz steht nach Ablauf "keine Verbindung" da, nie ein alter Code
 * (lib/anzeige). Beenden und Karte wechseln nur ueber KioskBeenden.
 */
export default function Anzeige({ shopName }) {
  const { t } = useLang()
  // null = laedt, 'fehler' = nicht geladen, sonst [{ id, name }]
  const [karten, setKarten] = useState(null)
  const [karte, setKarte] = useState(null)
  // Das Personal hat im Menue "Andere Stempelkarte zeigen" gewaehlt.
  const [waehlen, setWaehlen] = useState(false)
  const [code, setCode] = useState(null)
  // Der erste Abruf zur Karte laeuft noch: "Einen Moment" statt "keine Verbindung".
  const [ersterAbruf, setErsterAbruf] = useState(true)
  // null | { art: 'gesperrt' } | { art: 'problem', text }
  const [problem, setProblem] = useState(null)
  // Wird im Takt und bei jeder Antwort gesetzt; 0 = noch kein Code da.
  const [jetzt, setJetzt] = useState(0)
  const [wach, setWach] = useState(true)
  const [einrichten, setEinrichten] = useState(true)
  // Was das Menue und die Kartenwahl beim Ablauf unten ausloesen.
  const steuer = useRef(null)

  // Der ganze Ablauf in einem Effekt: Kartenliste, Code im Minutentakt,
  // Zugang entzogen. Alles, was er braucht, lebt in seiner Closure; ein
  // zweiter Lauf (StrictMode, neu einhaengen) faengt sauber von vorn an.
  useEffect(() => {
    let lebt = true
    let karteJetzt = null
    let codeUhr = null
    let kartenUhr = null
    // Zaehlt die Abrufe: eine verspaetete Antwort zaehlt nicht mehr.
    let runde = 0

    function setzeKarte(id) {
      if (id === karteJetzt) return
      karteJetzt = id
      clearTimeout(codeUhr)
      runde++
      setKarte(id)
      setCode(null)
      setErsterAbruf(true)
      if (id) abrufen(id)
    }

    async function ladeKarten() {
      clearTimeout(kartenUhr)
      const a = await holen('/api/anzeige/karten')
      if (!lebt) return
      if (a.status === 200 && Array.isArray(a.data)) {
        const liste = a.data.filter(k => k && typeof k.id === 'string')
        setKarten(liste)
        const id = karteWaehlen(liste, karteJetzt || gemerkteKarte())
        if (id) merkeKarte(id)
        setzeKarte(id)
        // Noch keine Stempelkarte: nachsehen, ob der Laden eine anlegt oder einschaltet.
        if (liste.length === 0) kartenUhr = setTimeout(ladeKarten, PROBLEM_MS)
        return
      }
      if (ablehnungArt(a.status, a.data) === 'gesperrt') {
        gesperrt()
        return
      }
      setKarten(k => (Array.isArray(k) ? k : 'fehler'))
      kartenUhr = setTimeout(ladeKarten, NOCHMAL_MS)
    }

    function planen(ms, id) {
      clearTimeout(codeUhr)
      codeUhr = setTimeout(() => abrufen(id), Math.max(0, ms))
    }

    async function abrufen(id) {
      // Uhr einer vorigen Karte: darf den laufenden Abruf der neuen nicht ungueltig machen.
      if (!lebt || !id || id !== karteJetzt) return
      clearTimeout(codeUhr)
      const meine = ++runde
      const a = await holen(`/api/anzeige/code?cardId=${encodeURIComponent(id)}`)
      if (!lebt || meine !== runde || id !== karteJetzt) return
      const da = Date.now()
      setJetzt(da)
      setErsterAbruf(false)
      if (a.status === 200 && typeof a.data?.url === 'string') {
        const neu = merkeCode(a.data, da)
        setCode(neu)
        setProblem(null)
        planen(neu.neuAb - da, id)
        return
      }
      const art = ablehnungArt(a.status, a.data)
      if (art === 'gesperrt') {
        setCode(null)
        gesperrt()
        return
      }
      if (art === 'problem') {
        // Selbst-Scan aus, Karte pausiert/geloescht/nicht in dieser Filiale:
        // Code weg, Liste neu (vielleicht ist die Karte raus), spaeter nochmal.
        setCode(null)
        setProblem({ art: 'problem', text: a.data.error })
        planen(PROBLEM_MS, id)
        ladeKarten()
        return
      }
      // Kein Netz: der alte Code steht bis gueltigBis, dann "keine Verbindung".
      planen(NOCHMAL_MS, id)
    }

    function gesperrt() {
      clearTimeout(codeUhr)
      setProblem({ art: 'gesperrt' })
      clearTimeout(kartenUhr)
      kartenUhr = setTimeout(zugangPruefen, ZUGANG_MS)
    }

    /**
     * Zugang entzogen oder Rolle geaendert. Gilt er wieder als Display, geht
     * es weiter; hat er eine andere Rolle, entscheidet ein Neuladen, was das
     * Geraet ist (Scanner.jsx fragt die Rolle neu ab).
     */
    async function zugangPruefen() {
      const a = await holen('/api/scan/einstellungen')
      if (!lebt) return
      if (a.status === 200 && a.data?.rolle === ANZEIGE) {
        setProblem(null)
        ladeKarten()
        if (karteJetzt) abrufen(karteJetzt)
        return
      }
      if (a.status === 200) { window.location.reload(); return }
      kartenUhr = setTimeout(zugangPruefen, ZUGANG_MS)
    }

    // Aus dem Hintergrund zurueck (Timer standen) oder Netz wieder da: sofort neu.
    const sofort = () => {
      if (document.visibilityState !== 'visible') return
      setJetzt(Date.now())
      if (karteJetzt) abrufen(karteJetzt)
    }

    steuer.current = {
      waehle(id) {
        merkeKarte(id)
        setzeKarte(id)
      },
    }
    merkeAnzeige()
    const wachEnde = haltWach(setWach)
    const zurueckEnde = sperreZurueck()
    const einrichtenUhr = setTimeout(() => setEinrichten(false), EINRICHTEN_MS)
    const takt = setInterval(() => setJetzt(Date.now()), 1000)
    document.addEventListener('visibilitychange', sofort)
    window.addEventListener('online', sofort)
    ladeKarten()
    return () => {
      lebt = false
      steuer.current = null
      wachEnde()
      zurueckEnde()
      clearTimeout(einrichtenUhr)
      clearInterval(takt)
      clearTimeout(codeUhr)
      clearTimeout(kartenUhr)
      document.removeEventListener('visibilitychange', sofort)
      window.removeEventListener('online', sofort)
    }
  }, [])

  useEffect(() => {
    if (!waehlen) return
    const zu = setTimeout(() => setWaehlen(false), WAHL_ZU_MS)
    return () => clearTimeout(zu)
  }, [waehlen])

  function karteSetzen(id) {
    setWaehlen(false)
    steuer.current?.waehle(id)
  }

  const stand = anzeigeStand(code, jetzt)
  // Das SVG nur neu bauen, wenn sich der Code aendert, nicht bei jedem Takt.
  const qrUrl = stand.art === 'code' ? stand.url : null
  const qrTitel = t('anzeige_scannen')
  const qr = useMemo(() => (qrUrl
      ? <QRCodeSVG value={qrUrl} size={512} level="M" style={q.svg} title={qrTitel} />
      : null), [qrUrl, qrTitel])
  const kartenListe = Array.isArray(karten) ? karten : []
  const kartenName = kartenListe.find(k => k.id === karte)?.name || ''

  let inhalt
  if (problem?.art === 'gesperrt') {
    inhalt = <Panne t={t} personal={t('anzeige_gesperrt_personal')} />
  } else if (karten === null || (karten === 'fehler' && !karte)) {
    inhalt = karten === null
        ? <div style={s.box}><h1 style={s.titel}>{t('kiosk_wait')}</h1></div>
        : <Panne t={t} titel={t('anzeige_offline_title')} text={t('anzeige_offline_text')} personal={t('anzeige_offline_personal')} />
  } else if (Array.isArray(karten) && karten.length === 0) {
    inhalt = <Panne t={t} personal={problem?.text || t('anzeige_keine_karten')} />
  } else if (!karte || waehlen) {
    inhalt = (
        <div style={s.box}>
          <h1 style={{ ...s.titel, fontSize: 26 }}>{t('anzeige_karte_waehlen')}</h1>
          <div style={q.liste}>
            {kartenListe.map(k => (
                <button key={k.id} type="button" style={k.id === karte ? { ...s.btn, ...q.wahl, outline: '3px solid white' } : { ...s.btn, ...q.wahl }}
                        onClick={() => karteSetzen(k.id)} dir="auto">
                  {k.name}
                </button>
            ))}
          </div>
          {waehlen && karte && <button type="button" style={s.btnLeise} onClick={() => setWaehlen(false)}>{t('anzeige_weiter')}</button>}
        </div>
    )
  } else if (problem?.art === 'problem') {
    inhalt = <Panne t={t} personal={problem.text} />
  } else if (stand.art === 'code') {
    inhalt = (
        <>
          <div style={q.rahmen}>{qr}</div>
          <h1 style={s.prompt}>{t('anzeige_scannen')}</h1>
          <p style={q.unter} dir="auto">{kartenName ? `${t('anzeige_scannen_sub')} · ${kartenName}` : t('anzeige_scannen_sub')}</p>
          {einrichten && !wach && <KioskPersonal t={t} text={t('kiosk_wach_hinweis')} />}
        </>
    )
  } else if (ersterAbruf) {
    inhalt = <div style={s.box}><h1 style={s.titel}>{t('kiosk_wait')}</h1></div>
  } else {
    inhalt = <Panne t={t} titel={t('anzeige_offline_title')} text={t('anzeige_offline_text')} personal={t('anzeige_offline_personal')} />
  }

  return (
      <div className="kiosk-seite" style={s.seite}>
        <div style={s.kopf} dir="auto">{shopName}</div>
        {inhalt}
        <KioskBeenden anzeige
                      onKarte={kartenListe.length > 1 && karte && !waehlen ? () => setWaehlen(true) : undefined}
                      hinweis={wach ? null : t('kiosk_wach_hinweis')} />
      </div>
  )
}

/** Gerade kein Code: ein Satz fuer den Kunden, einer fuer den Laden. */
function Panne({ t, titel, text, personal }) {
  return (
      <div style={s.box} role="status">
        <h1 style={s.titel}>{titel || t('anzeige_pause_title')}</h1>
        <p style={s.text}>{text || t('anzeige_pause_text')}</p>
        {personal && <KioskPersonal t={t} text={personal} />}
      </div>
  )
}

const q = {
  // Weisser Rand um den Code (Ruhezone), so gross wie der Bildschirm hergibt.
  rahmen: { width: 'min(82vw, 60dvh, calc(100dvh - 190px))', aspectRatio: '1 / 1', background: 'white', borderRadius: 20, padding: 'min(4vw, 24px)', boxSizing: 'border-box' },
  svg: { width: '100%', height: '100%', display: 'block' },
  unter: { fontSize: 20, margin: '8px 0 0', opacity: .8, textAlign: 'center' },
  liste: { display: 'flex', flexDirection: 'column', gap: 12, width: '100%', maxWidth: 420, marginTop: 8 },
  wahl: { marginTop: 0, width: '100%' },
}
