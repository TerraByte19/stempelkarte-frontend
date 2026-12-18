import { useEffect, useMemo, useRef, useState } from 'react'
import { QRCodeSVG } from 'qrcode.react'
import { useLang } from '../LangContext'
import { geraeteToken } from '../lib/tabLaden'
import { haltWach, sperreZurueck } from '../lib/kioskGeraet'
import {
  ANZEIGE, KONFETTI, STEMPEL_ABFRAGE_MS, STERNE, ablehnungArt, anzeigeDesign, anzeigeStand, gefuellteKreise, gemerkteKarte,
  karteWaehlen, merkeAnzeige, merkeCode, merkeKarte, neueStempelMeldung, restZeit, scanMeldungText, stempelAbfrageArt,
  stempelBildFuer, stempelProReihe, zeitText,
} from '../lib/anzeige'
import { PresetIcon } from '../components/CardPreview'
import KioskBeenden from '../components/KioskBeenden'
import { KioskPersonal } from '../components/KioskTafel'
import { kioskStil as s } from '../lib/kioskStil'
import './Anzeige.css'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8080'

// Antwortet der Server so lange nicht, gilt der Abruf als gescheitert.
const ANFRAGE_MS = 10_000
// Kein Netz / Panne: so oft neu versuchen.
const NOCHMAL_MS = 5000
// Der Server lehnt ab (Selbst-Scan aus, Karte pausiert): so oft nachsehen.
const PROBLEM_MS = 60_000
// Zugang entzogen: so oft fragen, ob er wieder gilt.
const ZUGANG_MS = 60_000
// Kartenliste samt Design neu holen: Aenderungen im Editor und neue oder
// pausierte Karten kommen an, ohne dass jemand das Display neu laedt.
const KARTEN_MS = 5 * 60_000
// Logo oder Stempel-Bild nicht geladen (WLAN-Aussetzer): so oft neu versuchen.
const LOGO_MS = 60_000
// Bleibt der Bildschirm nicht an: so lange steht der Hinweis offen da (wie Kiosk).
const EINRICHTEN_MS = 60_000
// Kartenwahl aus dem Menue: bleibt sie offen stehen, zeigt das Display keinen
// Code und jeder Kunde koennte waehlen. Danach wieder die bisherige Karte.
const WAHL_ZU_MS = 30_000
// Praemie eingeloest: so sieht das ganze Display kurz aus (gruen, weisse Schrift).
const EINGELOEST_FARBEN = { background: '#14704a', color: '#ffffff', '--anz-leise': 'rgba(255,255,255,.18)' }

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
 *
 * Aussehen (Anzeige.css): in der Farbe der gezeigten Stempelkarte, mit Logo,
 * Ueberschrift, kleinem Code in weisser Karte, Countdown bis zum naechsten
 * Code und der Stempelreihe samt Praemie. Das Design kommt mit der
 * Kartenliste (GET /api/anzeige/karten).
 *
 * Nach einem Selbst-Scan fuellt sich die Reihe kurz bis zum neuen Stand des
 * Kunden ("Stempel 5 von 8"), dann ist sie wieder leer: so sehen Kunde und
 * Personal, dass es geklappt hat (GET /api/anzeige/stempel, lib/anzeige).
 * Die Stempel sehen aus wie auf der Karte (Symbol oder eigenes Bild,
 * Stempelfarbe, leere Felder), siehe StempelReihe.
 */
export default function Anzeige({ shopName }) {
  const { t } = useLang()
  // null = laedt, 'fehler' = nicht geladen, sonst [{ id, name, farbe, ... }]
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
  // Gerade gezeigter Stempel nach einem Selbst-Scan: { nr, stempel, von, voll, eingeloest } oder null.
  const [meldung, setMeldung] = useState(null)
  // Zuletzt gesehene Nummer: jeder Stempel nur einmal, auch nach Kartenwechsel.
  const letzteNr = useRef(null)

  // Der ganze Ablauf in einem Effekt: Kartenliste, Code im Minutentakt,
  // Zugang entzogen. Alles, was er braucht, lebt in seiner Closure; ein
  // zweiter Lauf (StrictMode, neu einhaengen) faengt sauber von vorn an.
  useEffect(() => {
    let lebt = true
    let karteJetzt = null
    let codeUhr = null
    let kartenUhr = null
    // Zugang gesperrt: kartenUhr gehoert dann allein zugangPruefen.
    let zugangWeg = false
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
      if (zugangWeg) return
      clearTimeout(kartenUhr)
      const a = await holen('/api/anzeige/karten')
      // Waehrend des Abrufs gesperrt: nicht die Uhr der Zugangspruefung ueberschreiben.
      if (!lebt || zugangWeg) return
      if (a.status === 200 && Array.isArray(a.data)) {
        const liste = a.data.filter(k => k && typeof k.id === 'string')
        setKarten(liste)
        const id = karteWaehlen(liste, karteJetzt || gemerkteKarte())
        if (id) merkeKarte(id)
        setzeKarte(id)
        // Noch keine Stempelkarte: oefter nachsehen, ob der Laden eine anlegt oder einschaltet.
        kartenUhr = setTimeout(ladeKarten, liste.length === 0 ? PROBLEM_MS : KARTEN_MS)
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
      zugangWeg = true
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
        zugangWeg = false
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
  // Wie codeAnsicht unten: nur dann nach Stempeln fragen.
  const zeigtCode = !!karte && !waehlen && !problem && Array.isArray(karten) && karten.length > 0
      && stand.art === 'code'

  // Solange ein Code steht: alle 2 s fragen, ob gerade jemand gestempelt hat.
  // Im Hintergrund nicht; aelteres Backend ohne den Pfad (403/404) oder
  // Zugang weg: still aufhoeren (den Zugang prueft der Code-Abruf oben).
  useEffect(() => {
    if (!zeigtCode) return undefined
    let lebt = true
    let aus = false
    let unterwegs = false
    let uhr = null
    let zeigUhr = null

    async function fragen() {
      clearTimeout(uhr)
      if (!lebt || aus || unterwegs || document.visibilityState !== 'visible') return
      unterwegs = true
      const a = await holen(`/api/anzeige/stempel?karte=${encodeURIComponent(karte)}`)
      unterwegs = false
      if (!lebt) return
      const art = stempelAbfrageArt(a.status)
      if (art === 'aus') { aus = true; return }
      if (a.status === 200) {
        const neu = neueStempelMeldung(a.data, letzteNr.current)
        if (Number.isFinite(a.data?.nr)) letzteNr.current = a.data.nr
        if (neu) {
          setMeldung(neu)
          clearTimeout(zeigUhr)
          zeigUhr = setTimeout(() => { if (lebt) setMeldung(null) }, neu.zeigenMs)
        }
      }
      uhr = setTimeout(fragen, art === 'netz' ? NOCHMAL_MS : STEMPEL_ABFRAGE_MS)
    }

    // Wieder sichtbar: gleich fragen (im Hintergrund lief keine Uhr weiter).
    const sichtbar = () => { if (document.visibilityState === 'visible') fragen() }
    document.addEventListener('visibilitychange', sichtbar)
    fragen()
    return () => {
      lebt = false
      clearTimeout(uhr)
      clearTimeout(zeigUhr)
      document.removeEventListener('visibilitychange', sichtbar)
      setMeldung(null)
    }
  }, [zeigtCode, karte])

  // Das SVG nur neu bauen, wenn sich der Code aendert, nicht bei jedem Takt.
  const qrUrl = stand.art === 'code' ? stand.url : null
  const qrTitel = t('anzeige_scannen')
  const qr = useMemo(() => (qrUrl
      ? <QRCodeSVG value={qrUrl} size={512} level="M" title={qrTitel} />
      : null), [qrUrl, qrTitel])
  const kartenListe = Array.isArray(karten) ? karten : []
  const aktiv = kartenListe.find(k => k.id === karte)
  // Kartenfarbe auch fuer Warten und Pannen, sobald eine Karte feststeht.
  const design = anzeigeDesign(aktiv, shopName)
  const farben = aktiv ? { background: design.hintergrund, color: design.schrift, '--anz-leise': design.leise } : null
  const box = aktiv ? { ...s.box, background: design.leise } : s.box

  let inhalt
  let codeAnsicht = false
  if (problem?.art === 'gesperrt') {
    inhalt = <Panne t={t} box={box} personal={t('anzeige_gesperrt_personal')} />
  } else if (karten === null || (karten === 'fehler' && !karte)) {
    inhalt = karten === null
        ? <div style={box}><h1 style={s.titel}>{t('kiosk_wait')}</h1></div>
        : <Panne t={t} box={box} titel={t('anzeige_offline_title')} text={t('anzeige_offline_text')} personal={t('anzeige_offline_personal')} />
  } else if (Array.isArray(karten) && karten.length === 0) {
    inhalt = <Panne t={t} box={box} personal={problem?.text || t('anzeige_keine_karten')} />
  } else if (!karte || waehlen) {
    inhalt = (
        <div style={box}>
          <h1 style={{ ...s.titel, fontSize: 26 }}>{t('anzeige_karte_waehlen')}</h1>
          <div style={q.liste}>
            {kartenListe.map(k => (
                <button key={k.id} type="button" style={k.id === karte
                    ? { ...s.btn, ...q.wahl, outline: `3px solid ${farben ? design.schrift : 'white'}`, outlineOffset: 3 }
                    : { ...s.btn, ...q.wahl }}
                        onClick={() => karteSetzen(k.id)} dir="auto">
                  {k.name}
                </button>
            ))}
          </div>
          {waehlen && karte && <button type="button" style={s.btnLeise} onClick={() => setWaehlen(false)}>{t('anzeige_weiter')}</button>}
        </div>
    )
  } else if (problem?.art === 'problem') {
    inhalt = <Panne t={t} box={box} personal={problem.text} />
  } else if (stand.art === 'code') {
    codeAnsicht = true
  } else if (ersterAbruf) {
    inhalt = <div style={box}><h1 style={s.titel}>{t('kiosk_wait')}</h1></div>
  } else {
    inhalt = <Panne t={t} box={box} titel={t('anzeige_offline_title')} text={t('anzeige_offline_text')} personal={t('anzeige_offline_personal')} />
  }

  const eingeloest = codeAnsicht && !!meldung?.eingeloest
  const beenden = (
      <KioskBeenden anzeige dunkel={!!farben && design.dunkel && !eingeloest}
                    onKarte={kartenListe.length > 1 && karte && !waehlen ? () => setWaehlen(true) : undefined}
                    hinweis={wach ? null : t('kiosk_wach_hinweis')} />
  )

  if (codeAnsicht) {
    const rest = restZeit(code, jetzt)
    return (
        <div className="kiosk-seite anz" style={eingeloest
            ? EINGELOEST_FARBEN
            : { background: design.hintergrund, color: design.schrift, '--anz-leise': design.leise }}>
          <CodeAnsicht t={t} design={design} qr={qr} qrUrl={qrUrl} rest={rest} meldung={meldung}
                       hinweis={einrichten && !wach ? <KioskPersonal t={t} text={t('kiosk_wach_hinweis')} onWeg={() => setEinrichten(false)} /> : null} />
          {beenden}
        </div>
    )
  }

  return (
      <div className="kiosk-seite" style={farben ? { ...s.seite, ...farben } : s.seite}>
        <div style={s.kopf} dir="auto">{aktiv ? design.ladenName : shopName}</div>
        {inhalt}
        {beenden}
      </div>
  )
}

/**
 * Der Code samt Ladendesign. Neuer Code: die weisse Karte haengt am Code
 * (key), blendet also kurz ein, und der Balken faengt ohne Ruecklauf wieder
 * voll an. Bei prefers-reduced-motion beides ohne Bewegung (Anzeige.css).
 *
 * meldung (nach einem Selbst-Scan): die ersten Kreise fuellen sich
 * nacheinander, statt der Praemie steht "Stempel 5 von 8" - oder bei den
 * vier Momenten (lib/anzeige scanMoment) ein Kasten mit Ueberschrift und
 * Text des Ladens (sonst Standard):
 *   noch 2 / noch 1: weisser Kasten, Schrift in Kartenfarbe
 *   voll:            gelber Kasten, leuchtet, viel Konfetti von oben
 *   eingeloest:      ganzes Display gruen (Seite oben), Kreise gold,
 *                    goldene Sterne platzen aus der Mitte
 * Konfetti und Sterne nur, wenn der Laden sie nicht abgeschaltet hat (feier).
 * Die Reihe haengt an der Nummer (key): jeder Stempel faengt neu an.
 * Ueber 20 Stempel gibt es keine Kreise, dann nur Zeile bzw. Kasten.
 */
function CodeAnsicht({ t, design, qr, qrUrl, rest, hinweis, meldung }) {
  const n = design.anzahl
  // Text des Ladens isoliert (FSI ... PDI): ein deutscher Praemientext im
  // arabischen Satz zerfiel sonst in "Kaffee gratis 1 = 10".
  const praemie = design.praemie
      ? (n ? t('anzeige_praemie', { n, praemie: `\u2068${design.praemie}\u2069` }) : design.praemie)
      : (n ? t('anzeige_stempel', { n }) : '')
  const gefuellt = gefuellteKreise(meldung, design.stempel)
  const nachricht = scanMeldungText(meldung, design, t)
  const kasten = nachricht && nachricht.moment !== 'stand' ? nachricht : null
  const zeile = nachricht?.moment === 'stand' ? nachricht.text : ''
  return (
      <>
        <header className="anz-kopf" dir="auto">
          <Logo key={design.logoUrl} design={design} />
          {design.ladenName && <span className="anz-kopf-name">{design.ladenName}</span>}
        </header>
        <div className="anz-block anz-titelblock">
          <h1 className="anz-titel">{t('anzeige_titel')}</h1>
          <p className="anz-unter">{t('anzeige_unter')}</p>
        </div>
        <div className="anz-block anz-qrblock">
          <div key={qrUrl} className="anz-qrkarte">{qr}</div>
          <div className="anz-zeit">{t('anzeige_neu_in', { zeit: zeitText(rest.sekunden) })}</div>
          <div className="anz-balken" aria-hidden="true">
            <div key={qrUrl} className="anz-balken-lauf" style={{ transform: `scaleX(${rest.anteil})` }} />
          </div>
          {hinweis && <div className="anz-hinweis">{hinweis}</div>}
        </div>
        {(design.stempel > 0 || praemie || nachricht) && (
            <div className="anz-block anz-stempelblock" style={{ gap: 'calc(var(--u) * 3)' }}>
              {design.stempel > 0 && (
                  <StempelReihe key={design.stempelArt ? design.stempelArt.bilder.join('\n') : ''}
                                design={design} gefuellt={gefuellt} nr={meldung ? meldung.nr : null}
                                gold={kasten?.moment === 'eingeloest'} />
              )}
              {(nachricht || praemie) && (
                  <div className="anz-meldung" role="status" aria-live="polite">
                    {kasten
                        ? (
                            <div key={meldung.nr} className={`anz-kasten anz-kasten-${kasten.moment}`} dir="auto"
                                 style={kasten.moment === 'noch2' || kasten.moment === 'noch1' ? { color: design.kastenSchrift } : undefined}>
                              <p className="anz-kasten-titel">{kasten.titel}</p>
                              {kasten.text && <p className="anz-kasten-text">{kasten.text}</p>}
                            </div>
                        )
                        : zeile
                            ? <p key={meldung.nr} className="anz-praemie anz-gestempelt" dir="auto">{zeile}</p>
                            : <p className="anz-praemie" dir="auto">{praemie}</p>}
                  </div>
              )}
            </div>
        )}
        {design.feier && kasten?.moment === 'voll' && <Konfetti key={meldung.nr} />}
        {design.feier && kasten?.moment === 'eingeloest' && <Sterne key={meldung.nr} />}
      </>
  )
}

/**
 * Volle Karte: einmal viele bunte Schnipsel von oben (Kreise, Rechtecke,
 * Streifen), ueber allem, aber ohne Klicks abzufangen. Haengt an der Nummer
 * (key), jede volle Karte faengt neu an. Bei "weniger Bewegung" unsichtbar
 * (Anzeige.css).
 */
function Konfetti() {
  return (
      <div className="anz-konfetti" aria-hidden="true">
        {KONFETTI.map((k, i) => (
            <i key={i} className={k.form} style={{
              left: `${k.links}%`, background: k.farbe, '--x': `${k.x}px`, '--r': `${k.r}deg`,
              animationDelay: `${k.verzug}ms`, animationDuration: `${k.dauer}ms`,
            }} />
        ))}
      </div>
  )
}

/**
 * Praemie eingeloest: goldene Sterne platzen einmal aus der Mitte nach
 * aussen. Wie Konfetti: keine Klicks, bei "weniger Bewegung" unsichtbar.
 */
function Sterne() {
  return (
      <div className="anz-sterne" aria-hidden="true">
        {STERNE.map((st, i) => {
          const w = (st.winkel * Math.PI) / 180
          return (
              <i key={i} style={{
                width: st.groesse, height: st.groesse, background: st.farbe,
                '--dx': `${(Math.cos(w) * st.weit).toFixed(1)}vmin`, '--dy': `${(Math.sin(w) * st.weit).toFixed(1)}vmin`,
                '--r': `${st.r}deg`, animationDelay: `${st.verzug}ms`,
              }} />
          )
        })}
      </div>
  )
}

/**
 * Die Stempelreihe. Ohne Stempel-Design (aelteres Backend) schlichte Kreise,
 * sonst wie auf der Karte (lib/anzeige stempelArt): gefuellt eine Scheibe in
 * Schriftfarbe mit Symbol oder eigenem Bild, leer immer der schlichte Ring
 * (nicht blass, nicht mit Nummer - so will es Adham). Das Symbol zeichnet PresetIcon wie in der
 * Wallet-Vorschau.
 *
 * Laedt ein eigenes Bild nicht, stehen bis zum naechsten Versuch die
 * schlichten Kreise da - nie ein kaputtes Bild. Die Bilder werden vorab
 * geladen, damit sie beim Stempeln schon da sind (und ein Fehler vorher
 * auffaellt). Die Reihe haengt an der Nummer (key): jeder Stempel faengt
 * neu an. Der Aufrufer haengt sie an die Bilder: neue Bilder, neuer Versuch.
 *
 * gold (Praemie eingeloest): alle Kreise als goldene Punkte, ohne Symbol.
 */
function StempelReihe({ design, gefuellt, nr, gold }) {
  const [kaputt, setKaputt] = useState(false)
  const bilder = design.stempelArt ? design.stempelArt.bilder : []
  const bilderSchluessel = bilder.join('\n')
  useEffect(() => {
    if (kaputt) {
      const nochmal = setTimeout(() => setKaputt(false), LOGO_MS)
      return () => clearTimeout(nochmal)
    }
    if (!bilderSchluessel) return undefined
    const vorab = bilderSchluessel.split('\n').map(url => {
      const b = new Image()
      b.referrerPolicy = 'no-referrer'
      b.onerror = () => setKaputt(true)
      b.src = url
      return b
    })
    return () => vorab.forEach(b => { b.onerror = null })
  }, [kaputt, bilderSchluessel])

  const art = kaputt || gold ? null : design.stempelArt
  return (
      <div key={nr ?? 'leer'} className={gold ? 'anz-reihe anz-gold' : 'anz-reihe'} style={{ '--pro-reihe': stempelProReihe(design.stempel) }} aria-hidden="true">
        {Array.from({ length: design.stempel }, (_, i) => {
          const voll = i < gefuellt
          if (!art) {
            return voll ? <i key={i} className="anz-st anz-st-voll" style={{ '--i': i }} /> : <i key={i} className="anz-st" />
          }
          if (!voll) return <i key={i} className="anz-st" />
          const bild = stempelBildFuer(art, i)
          const inhalt = bild
              ? <img className="anz-st-bild" src={bild} alt="" referrerPolicy="no-referrer" onError={() => setKaputt(true)} />
              : (
                  <svg className="anz-st-symbol" viewBox="0 0 24 24" aria-hidden="true">
                    <PresetIcon preset={art.symbol} cx={12} cy={12} size={17} color={art.symbolFarbe} />
                  </svg>
              )
          return <i key={i} className="anz-st anz-st-mit anz-st-voll" style={{ '--i': i }}><span className="anz-st-scheibe">{inhalt}</span></i>
        })}
      </div>
  )
}

/** Rundes Logo der Karte (sonst des Ladens); fehlt es oder laedt nicht: die Anfangsbuchstaben. */
function Logo({ design }) {
  const [kaputt, setKaputt] = useState(false)
  useEffect(() => {
    if (!kaputt) return
    const nochmal = setTimeout(() => setKaputt(false), LOGO_MS)
    return () => clearTimeout(nochmal)
  }, [kaputt])
  if (design.logoUrl && !kaputt) {
    return <img className="anz-logo" src={design.logoUrl} alt="" referrerPolicy="no-referrer" onError={() => setKaputt(true)} />
  }
  if (!design.kuerzel) return null
  return <span className="anz-logo anz-logo-text" aria-hidden="true">{design.kuerzel}</span>
}

/** Gerade kein Code: ein Satz fuer den Kunden, einer fuer den Laden. */
function Panne({ t, titel, text, personal, box = s.box }) {
  return (
      <div style={box} role="status">
        <h1 style={s.titel}>{titel || t('anzeige_pause_title')}</h1>
        <p style={s.text}>{text || t('anzeige_pause_text')}</p>
        {personal && <KioskPersonal t={t} text={personal} />}
      </div>
  )
}

const q = {
  liste: { display: 'flex', flexDirection: 'column', gap: 12, width: '100%', maxWidth: 420, marginTop: 8 },
  wahl: { marginTop: 0, width: '100%' },
}
