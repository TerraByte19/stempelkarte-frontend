import { useEffect, useRef, useState } from 'react'
import api from '../api'
import { useLang } from '../LangContext'
import { istApp } from '../lib/plattform'
import { oeffneExtern } from '../lib/geraet/extern'
import { websiteUrl } from '../lib/website'
import { agbDialogNoetig, agbFehlertext, agbNeueFassung } from '../lib/agb'
import { STILL_BEI_FEHLER } from '../lib/apiFehler'

/**
 * Alles ausser dem Dialog wird inert: nicht fokussierbar, nicht klickbar,
 * fuer Screenreader weg. Von der Dialog-Flaeche aus nach oben bis <body>
 * bekommt jedes Geschwister-Element inert. Gibt die Aufhebung zurueck.
 */
function hintergrundSperren(el) {
  const gesetzt = []
  for (let knoten = el; knoten && knoten.parentElement; knoten = knoten.parentElement) {
    for (const geschwister of knoten.parentElement.children) {
      if (geschwister === knoten || geschwister.hasAttribute('inert')) continue
      if (geschwister.tagName === 'SCRIPT' || geschwister.tagName === 'STYLE') continue
      geschwister.setAttribute('inert', '')
      gesetzt.push(geschwister)
    }
    if (knoten.parentElement === document.body) break
  }
  return () => gesetzt.forEach(g => g.removeAttribute('inert'))
}

/**
 * AGB-Zustimmung nach dem Login (nur Inhaber, nur im Layout des Inhabers).
 *
 * Erscheint, wenn das Backend in GET /api/shop/me "agb.zustimmungNoetig"
 * meldet - also nur bei eingeschaltetem AGB_PFLICHT. Nicht wegklickbar:
 * kein Schliessen-Knopf, Escape und Klick daneben tun nichts. Sperrt aber
 * nichts im Backend; Scanner und API laufen weiter.
 *
 * Im Support-Zugang erscheint er nie: der Betreiber stimmt nicht fuer den Laden zu.
 */
export default function AgbDialog({ support = false }) {
  const { t } = useLang()
  const [me, setMe] = useState(null)
  const [haken, setHaken] = useState(false)
  const [sendet, setSendet] = useState(false)
  const [fehler, setFehler] = useState('')
  const [fertig, setFertig] = useState(false)
  const hakenRef = useRef(null)

  const flaecheRef = useRef(null)

  useEffect(() => {
    if (support) return
    let aktiv = true
    // STILL_BEI_FEHLER: der Dialog ist eine Nebensache. Ein Fehler hier
    // (Netz, aelteres Backend) darf den Inhaber nicht ausloggen.
    api.get('/api/shop/me', STILL_BEI_FEHLER)
      .then(r => { if (aktiv) setMe(r.data) })
      .catch(() => {})   // ohne Antwort kein Dialog - nichts blockieren
    return () => { aktiv = false }
  }, [support])

  const offen = !fertig && agbDialogNoetig(me, { support })

  useEffect(() => {
    if (!offen) return
    hakenRef.current?.focus()
    // Hintergrund nicht scrollen und nicht per Tastatur erreichbar (inert),
    // solange der Dialog steht: der Fokus bleibt im Dialog.
    const alt = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const freigeben = hintergrundSperren(flaecheRef.current)
    return () => {
      document.body.style.overflow = alt
      freigeben()
    }
  }, [offen])

  if (!offen) return null

  async function weiter() {
    if (!haken || sendet) return
    setSendet(true)
    setFehler('')
    try {
      await api.post('/api/shop/agb', { version: me.agb.version }, STILL_BEI_FEHLER)
      setFertig(true)
    } catch (err) {
      setFehler(agbFehlertext(err, t('agb_dialog_fehler')))
      // Fassung inzwischen geaendert (409): neu laden, dann zeigt der Dialog die neue.
      if (err?.response?.status === 409) {
        api.get('/api/shop/me', STILL_BEI_FEHLER).then(r => { setMe(r.data); setHaken(false) }).catch(() => {})
      }
    } finally {
      setSendet(false)
    }
  }

  return (
    <div ref={flaecheRef} style={s.overlay} role="dialog" aria-modal="true"
         aria-labelledby="agb-titel" aria-describedby="agb-text">
      <div style={s.karte}>
        <h2 id="agb-titel" style={s.titel}>{t('agb_dialog_titel')}</h2>
        <p id="agb-text" style={s.text}>{t(agbNeueFassung(me) ? 'agb_dialog_text_neu' : 'agb_dialog_text')}</p>
        <p style={s.text}>
          {/* App: /agb gibt es dort nicht, die AGB oeffnen im System-Browser ohne Website-Rahmen. */}
          <a href="/agb" target="_blank" rel="noopener" style={s.link}
             onClick={istApp() ? e => { e.preventDefault(); oeffneExtern(`${websiteUrl()}/agb?app=1`) } : undefined}>
            {t('agb_dialog_link')}
          </a>
        </p>
        <label style={s.haken}>
          <input ref={hakenRef} type="checkbox" checked={haken}
                 onChange={e => setHaken(e.target.checked)} style={s.box} />
          <span>{t('agb_dialog_haken')}</span>
        </label>
        {fehler && <p role="alert" style={s.fehler}>{fehler}</p>}
        <button type="button" onClick={weiter} disabled={!haken || sendet}
                style={{ ...s.weiter, opacity: !haken || sendet ? 0.5 : 1, cursor: !haken || sendet ? 'not-allowed' : 'pointer' }}>
          {sendet ? t('agb_dialog_speichert') : t('agb_dialog_weiter')}
        </button>
      </div>
    </div>
  )
}

const s = {
  overlay: {
    position: 'fixed', inset: 0, zIndex: 5000,
    background: 'rgba(10,12,14,0.6)', backdropFilter: 'blur(2px)',
    display: 'grid', placeItems: 'center', padding: 'max(16px, env(safe-area-inset-top)) max(16px, env(safe-area-inset-right)) max(16px, env(safe-area-inset-bottom)) max(16px, env(safe-area-inset-left))',
    overflowY: 'auto',   // kleines Handy, grosse Schrift: trotzdem bis "Weiter" scrollen
  },
  karte: {
    background: 'white', color: '#1a1a1a', borderRadius: 16,
    padding: '22px 22px 20px', width: 440, maxWidth: '94vw',
    maxHeight: 'calc(100dvh - 32px)', overflowY: 'auto', boxSizing: 'border-box',
    boxShadow: '0 24px 70px rgba(0,0,0,0.35)',
  },
  titel: { fontSize: 20, fontWeight: 700, margin: '0 0 10px' },
  text: { fontSize: 15, lineHeight: 1.5, margin: '0 0 12px' },
  link: { color: '#3C3489', fontWeight: 600 },
  haken: { display: 'flex', alignItems: 'flex-start', gap: 10, fontSize: 15, lineHeight: 1.4, margin: '6px 0 14px', cursor: 'pointer' },
  box: { width: 20, height: 20, marginTop: 1, flexShrink: 0, accentColor: '#3C3489', cursor: 'pointer' },
  fehler: { color: '#c0392b', fontSize: 14, margin: '0 0 12px' },
  weiter: {
    width: '100%', background: '#3C3489', color: 'white', border: 'none', borderRadius: 10,
    padding: '12px 16px', fontSize: 15, fontWeight: 600, fontFamily: 'inherit',
  },
}
