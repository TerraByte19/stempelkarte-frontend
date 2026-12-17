import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useLang } from '../LangContext'
import useDialogFokus from '../hooks/useDialogFokus'
import { HALTEN_MS, vergissKiosk } from '../lib/kiosk'
import { vergissAnzeige } from '../lib/anzeige'
import { vergessen } from '../lib/geraet/speicher'

// Bleibt das Menue offen stehen, waere das Tablet fuer jeden zu beenden.
const MENUE_ZU_MS = 15_000

/**
 * Ausgang des Kundentablets, nur fuers Personal: kleiner, blasser Knopf
 * unten rechts, der auf Antippen nichts tut und erst nach langem Druecken
 * (HALTEN_MS) das Menue zeigt. Liegt ueber allem, auch ueber der Kamera der
 * App (index.css: .kiosk-beenden bleibt sichtbar, waehrend die Seite fuer
 * ML Kit unsichtbar ist) und ueber der Offline-Anzeige.
 *
 * onMenue(offen): Kiosk.jsx nimmt solange keine Karten an.
 * dunkel: dunkler Text fuer hellen Grund.
 * onKamera: "Kamera wechseln" anbieten. vorher: vor dem Abmelden (Kamera aus).
 * anzeige: Texte des Scan-Displays (pages/Anzeige.jsx) statt "Tablet-Modus".
 * onKarte: "Andere Stempelkarte zeigen" anbieten (Scan-Display).
 */
export default function KioskBeenden({ onMenue, onKamera, onKarte, vorher, hinweis, anzeige = false, dunkel = false }) {
  const { t } = useLang()
  const navigate = useNavigate()
  const [offen, setOffen] = useState(false)
  const uhr = useRef(null)
  const menueRef = useRef(onMenue)
  useEffect(() => { menueRef.current = onMenue })

  useEffect(() => () => clearTimeout(uhr.current), [])
  useEffect(() => {
    menueRef.current?.(offen)
    if (!offen) return
    const zu = setTimeout(() => setOffen(false), MENUE_ZU_MS)
    return () => clearTimeout(zu)
  }, [offen])

  function start() {
    clearTimeout(uhr.current)
    uhr.current = setTimeout(() => setOffen(true), HALTEN_MS)
  }
  function ende() { clearTimeout(uhr.current) }

  async function beenden() {
    await vorher?.()
    vergissKiosk()
    vergissAnzeige()
    await vergessen('staffToken', 'staffTokenLabel')
    navigate('/login', { replace: true })
  }

  return (
      <div className="kiosk-beenden">
        {/* title erst nach dem Zeigen mit der Maus; am Tablet sieht ihn niemand. */}
        <button type="button" style={dunkel ? { ...s.knopf, color: 'rgba(0,0,0,.4)' } : s.knopf} title={t('kiosk_exit_hint')}
                onPointerDown={start} onPointerUp={ende} onPointerLeave={ende} onPointerCancel={ende}
                onContextMenu={e => e.preventDefault()}>
          {t(anzeige ? 'anzeige_exit' : 'kiosk_exit')}
        </button>
        {offen && (
            <Menue t={t} hinweis={hinweis} anzeige={anzeige} onZu={() => setOffen(false)} onBeenden={beenden}
                   onKamera={onKamera && (() => { setOffen(false); onKamera() })}
                   onKarte={onKarte && (() => { setOffen(false); onKarte() })} />
        )}
      </div>
  )
}

function Menue({ t, hinweis, anzeige, onZu, onBeenden, onKamera, onKarte }) {
  const zurueckRef = useRef(null)
  const dialogRef = useDialogFokus({ startRef: zurueckRef, onEscape: onZu })
  return (
      <div style={s.huelle}>
        <div ref={dialogRef} tabIndex={-1} style={s.karte} role="alertdialog" aria-modal="true" aria-labelledby="kiosk-menue">
          <div id="kiosk-menue" style={s.titel}>{t(anzeige ? 'anzeige_exit_confirm' : 'kiosk_exit_confirm')}</div>
          {hinweis && <p style={s.hinweis}>{hinweis}</p>}
          <button type="button" style={s.gefahr} onClick={onBeenden}>{t(anzeige ? 'anzeige_exit' : 'kiosk_exit')}</button>
          {onKamera && <button type="button" style={s.zweit} onClick={onKamera}>{t('kiosk_kamera_wechseln')}</button>}
          {onKarte && <button type="button" style={s.zweit} onClick={onKarte}>{t('anzeige_karte_wechseln')}</button>}
          <button ref={zurueckRef} type="button" style={s.zweit} onClick={onZu}>{t(anzeige ? 'anzeige_weiter' : 'kiosk_weiter_scannen')}</button>
        </div>
      </div>
  )
}

const s = {
  // Grosse Flaeche um den kleinen Text, sonst rutscht der Finger beim Halten
  // herunter. touchAction: sonst bricht der Browser das Halten als Wischen ab.
  knopf: {
    position: 'fixed', zIndex: 2100,
    bottom: 'env(safe-area-inset-bottom)', right: 'env(safe-area-inset-right)',
    minHeight: 48, padding: '12px 16px', background: 'transparent', border: 0,
    color: 'rgba(255,255,255,.35)', fontSize: 12, cursor: 'pointer',
    touchAction: 'none', userSelect: 'none', WebkitUserSelect: 'none', WebkitTouchCallout: 'none',
  },
  huelle: { position: 'fixed', inset: 0, zIndex: 2101, background: 'rgba(0,0,0,.6)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 },
  karte: { outline: 'none', background: 'white', color: '#1A1A2E', borderRadius: 16, padding: 22, maxWidth: 380, width: '100%', maxHeight: '100%', overflowY: 'auto', boxSizing: 'border-box', display: 'flex', flexDirection: 'column', gap: 10 },
  titel: { fontSize: 18, fontWeight: 700, marginBottom: 6 },
  hinweis: { margin: '0 0 6px', fontSize: 14, lineHeight: 1.45, color: '#7A4B00', background: '#FFF4E5', borderRadius: 10, padding: 10 },
  gefahr: { background: '#b3261e', color: 'white', border: 0, borderRadius: 12, padding: 14, fontSize: 16, fontWeight: 600, cursor: 'pointer' },
  zweit: { background: '#f3f1fa', color: '#3C3489', border: 0, borderRadius: 12, padding: 14, fontSize: 16, fontWeight: 600, cursor: 'pointer' },
}
