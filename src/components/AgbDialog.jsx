import { useEffect, useRef, useState } from 'react'
import api from '../api'
import { useLang } from '../LangContext'
import { agbDialogNoetig, agbFehlertext, agbNeueFassung } from '../lib/agb'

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

  useEffect(() => {
    if (support) return
    let aktiv = true
    api.get('/api/shop/me')
      .then(r => { if (aktiv) setMe(r.data) })
      .catch(() => {})   // ohne Antwort kein Dialog - nichts blockieren
    return () => { aktiv = false }
  }, [support])

  const offen = !fertig && agbDialogNoetig(me, { support })

  useEffect(() => {
    if (!offen) return
    hakenRef.current?.focus()
    // Hintergrund nicht scrollen, solange der Dialog steht.
    const alt = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = alt }
  }, [offen])

  if (!offen) return null

  async function weiter() {
    if (!haken || sendet) return
    setSendet(true)
    setFehler('')
    try {
      await api.post('/api/shop/agb', { version: me.agb.version })
      setFertig(true)
    } catch (err) {
      setFehler(agbFehlertext(err, t('agb_dialog_fehler')))
      // Fassung inzwischen geaendert (409): neu laden, dann zeigt der Dialog die neue.
      if (err?.response?.status === 409) {
        api.get('/api/shop/me').then(r => { setMe(r.data); setHaken(false) }).catch(() => {})
      }
    } finally {
      setSendet(false)
    }
  }

  return (
    <div style={s.overlay} role="dialog" aria-modal="true" aria-labelledby="agb-titel"
         onKeyDown={e => { if (e.key === 'Escape') e.preventDefault() }}>
      <div style={s.karte}>
        <h2 id="agb-titel" style={s.titel}>{t('agb_dialog_titel')}</h2>
        <p style={s.text}>{t(agbNeueFassung(me) ? 'agb_dialog_text_neu' : 'agb_dialog_text')}</p>
        <p style={s.text}>
          <a href="/agb" target="_blank" rel="noopener" style={s.link}>{t('agb_dialog_link')}</a>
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
    display: 'grid', placeItems: 'center', padding: 16,
  },
  karte: {
    background: 'white', color: '#1a1a1a', borderRadius: 16,
    padding: '22px 22px 20px', width: 440, maxWidth: '94vw',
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
