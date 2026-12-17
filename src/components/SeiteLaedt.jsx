import { Component, useEffect, useState } from 'react'
import { useLang } from '../LangContext'
import { WARTET_EREIGNIS } from '../lib/nachladen'

/** Platzhalter waehrend des Ladens. Ohne Netz sagt er, worauf er wartet. */
export function Ladeanzeige() {
  const { t } = useLang()
  const [offline, setOffline] = useState(() => typeof navigator !== 'undefined' && navigator.onLine === false)

  useEffect(() => {
    const weg = () => setOffline(true)
    const da = () => setOffline(false)
    window.addEventListener('offline', weg)
    window.addEventListener('online', da)
    return () => {
      window.removeEventListener('offline', weg)
      window.removeEventListener('online', da)
    }
  }, [])

  return (
    <div className="route-loading" role="status" aria-live="polite">
      {offline ? t('nachladen_offline') : t('nachladen_laedt')}
    </div>
  )
}

/**
 * Leiste unten, solange eine angetippte Seite auf das Netz wartet. Der
 * Router laesst bis dahin die alte Seite stehen, ohne Leiste saehe es aus,
 * als reagiere der Link nicht.
 */
export function NachladeHinweis() {
  const { t } = useLang()
  const [wartet, setWartet] = useState(false)

  useEffect(() => {
    const neu = e => setWartet(e.detail > 0)
    window.addEventListener(WARTET_EREIGNIS, neu)
    return () => window.removeEventListener(WARTET_EREIGNIS, neu)
  }, [])

  if (!wartet) return null
  return <div style={s.leiste} role="status" aria-live="polite">{t('nachladen_offline')}</div>
}

function Fehleranzeige() {
  const { t } = useLang()
  return (
    <div style={s.huelle} role="alert">
      <h1 style={s.titel}>{t('nachladen_fehler_title')}</h1>
      <p style={s.text}>{t('nachladen_fehler_text')}</p>
      <button type="button" style={s.knopf} onClick={() => window.location.reload()}>
        {t('nachladen_fehler_btn')}
      </button>
    </div>
  )
}

/**
 * Faengt den Fehler einer Seite, die sich auch nach dem Neuladen nicht
 * holen liess. Ohne Grenze haengt React den ganzen Baum ab: weisse Seite.
 */
export class NachladeGrenze extends Component {
  constructor(props) {
    super(props)
    this.state = { fehler: null }
  }

  static getDerivedStateFromError(fehler) {
    return { fehler }
  }

  // Wechselt der Nutzer die Seite, bekommt die neue Seite ihre Chance.
  componentDidUpdate(vorher) {
    if (this.state.fehler && vorher.schluessel !== this.props.schluessel) this.setState({ fehler: null })
  }

  render() {
    if (this.state.fehler) return <Fehleranzeige />
    return this.props.children
  }
}

const s = {
  leiste: { position: 'fixed', insetInline: 12, bottom: 'calc(12px + env(safe-area-inset-bottom))', zIndex: 1900, background: '#1A1A2E', color: 'white', borderRadius: 12, padding: '12px 16px', fontSize: 14, lineHeight: 1.4, textAlign: 'center', boxShadow: '0 4px 16px rgba(0,0,0,0.2)' },
  huelle: { minHeight: '60vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: 24, textAlign: 'center' },
  titel: { fontSize: 20, margin: '0 0 8px', color: '#1A1A2E' },
  text: { fontSize: 15, color: '#5B5B73', margin: '0 0 20px', lineHeight: 1.5, maxWidth: 360 },
  knopf: { padding: '12px 24px', borderRadius: 12, border: 'none', background: '#3C3489', color: 'white', fontWeight: 600, fontSize: 15, cursor: 'pointer' },
}
