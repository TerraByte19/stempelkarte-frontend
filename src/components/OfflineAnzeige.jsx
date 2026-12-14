import { useEffect, useRef, useState } from 'react'
import { useLang } from '../LangContext'
import { OFFLINE_EREIGNIS, nachErneutVersuchen, netzfehlerZaehler, personalAnzeigeZeigen } from '../lib/verbindung'
import { warKiosk } from '../lib/kiosk'

/**
 * App: eigene Anzeige statt leerer Seiten oder Browser-Fehler, wenn das
 * Handy kein Netz hat oder der Server nicht antwortet. Kommt beim
 * 'offline'-Ereignis des Browsers sofort, bei Netzfehlern von api.js erst
 * ab dem zweiten innerhalb von 10 s (lib/verbindung). "Erneut versuchen"
 * blendet nur aus, wenn der Browser online ist (Eingaben bleiben), sonst
 * wird neu geladen - die Seiten liegen im App-Paket.
 */
export default function OfflineAnzeige() {
  const { t } = useLang()
  const [offline, setOffline] = useState(() => typeof navigator !== 'undefined' && navigator.onLine === false)
  const zaehlerRef = useRef(null)

  useEffect(() => {
    const zaehler = netzfehlerZaehler()
    zaehlerRef.current = zaehler
    const weg = () => setOffline(true)
    const da = () => { zaehler.zuruecksetzen(); setOffline(false) }
    const netzfehler = () => { if (zaehler.fehler(Date.now(), navigator.onLine)) setOffline(true) }
    window.addEventListener('offline', weg)
    window.addEventListener('online', da)
    window.addEventListener(OFFLINE_EREIGNIS, netzfehler)
    return () => {
      window.removeEventListener('offline', weg)
      window.removeEventListener('online', da)
      window.removeEventListener(OFFLINE_EREIGNIS, netzfehler)
    }
  }, [])

  function erneutVersuchen() {
    if (nachErneutVersuchen(navigator.onLine) === 'ausblenden') {
      zaehlerRef.current?.zuruecksetzen()
      setOffline(false)
      return
    }
    window.location.reload()
  }

  // Kundentablet: dort steht KioskOffline, das Vollbild fuers Personal nicht.
  const kiosk = warKiosk() || (typeof document !== 'undefined' && !!document.querySelector('.kiosk-seite'))
  if (!personalAnzeigeZeigen(offline, kiosk)) return null
  return (
      <div style={s.huelle} role="alert">
        <div style={s.karte}>
          <h1 style={s.titel}>{t('offline_title')}</h1>
          <p style={s.text}>{t('offline_text')}</p>
          <button type="button" style={s.knopf} onClick={erneutVersuchen}>{t('offline_retry')}</button>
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
