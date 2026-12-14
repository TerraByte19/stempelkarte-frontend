import { useEffect, useState } from 'react'
import { useLang } from '../LangContext'
import { kioskOfflineStart } from '../lib/verbindung'

/**
 * Kundentablet ohne Netz: kleiner Hinweis fuer Kunden oben am Rand, solange
 * der Browser offline meldet. Vorher sah man auf der Website gar nichts, bis
 * jemand scannte, und in der App lag die Personal-Anzeige unsichtbar hinter
 * der Kamera (Kiosk-Test 12.12.). Die Klasse kiosk-offline bleibt in der
 * App auch waehrend der Kamera sichtbar (index.css, wie .kiosk-beenden).
 */
export default function KioskOffline() {
  const { t } = useLang()
  const [offline, setOffline] = useState(() => typeof navigator !== 'undefined' && kioskOfflineStart(navigator.onLine))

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

  if (!offline) return null
  return (
      <div className="kiosk-offline" style={s.leiste} role="status" aria-live="polite">
        {t('kiosk_offline_hinweis')}
      </div>
  )
}

const s = {
  leiste: {
    position: 'fixed', top: 'calc(env(safe-area-inset-top, 0px) + 10px)', insetInline: 12, zIndex: 1500,
    margin: '0 auto', maxWidth: 560, padding: '10px 16px', borderRadius: 12,
    background: '#FFF4CE', color: '#4A3B00', fontSize: 16, fontWeight: 600, lineHeight: 1.4,
    textAlign: 'center', boxShadow: '0 2px 10px rgba(0,0,0,0.15)',
  },
}
