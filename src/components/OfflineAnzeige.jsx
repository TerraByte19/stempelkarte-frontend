import { useEffect, useState } from 'react'
import { useLang } from '../LangContext'
import { OFFLINE_EREIGNIS } from '../lib/verbindung'

/**
 * App: eigene Anzeige statt leerer Seiten oder Browser-Fehler, wenn das
 * Handy kein Netz hat oder der Server nicht antwortet. "Erneut versuchen"
 * laedt neu - die Seiten liegen im App-Paket, das geht auch offline.
 */
export default function OfflineAnzeige() {
  const { t } = useLang()
  const [offline, setOffline] = useState(() => typeof navigator !== 'undefined' && navigator.onLine === false)

  useEffect(() => {
    const weg = () => setOffline(true)
    const da = () => setOffline(false)
    window.addEventListener('offline', weg)
    window.addEventListener('online', da)
    window.addEventListener(OFFLINE_EREIGNIS, weg)
    return () => {
      window.removeEventListener('offline', weg)
      window.removeEventListener('online', da)
      window.removeEventListener(OFFLINE_EREIGNIS, weg)
    }
  }, [])

  if (!offline) return null
  return (
      <div style={s.huelle} role="alert">
        <div style={s.karte}>
          <h1 style={s.titel}>{t('offline_title')}</h1>
          <p style={s.text}>{t('offline_text')}</p>
          <button type="button" style={s.knopf} onClick={() => window.location.reload()}>{t('offline_retry')}</button>
        </div>
      </div>
  )
}

const s = {
  huelle: { position: 'fixed', inset: 0, zIndex: 2000, background: '#F6F5FB', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24 },
  karte: { background: 'white', borderRadius: 16, padding: 24, maxWidth: 360, width: '100%', textAlign: 'center', boxShadow: '0 2px 12px rgba(0,0,0,0.08)' },
  titel: { fontSize: 20, margin: '0 0 8px', color: '#1A1A2E' },
  text: { fontSize: 15, color: '#5B5B73', margin: '0 0 20px', lineHeight: 1.5 },
  knopf: { width: '100%', padding: 14, borderRadius: 12, border: 'none', background: '#3C3489', color: 'white', fontWeight: 600, fontSize: 15 },
}
