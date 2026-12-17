import { useEffect } from 'react'
import { useLang } from '../LangContext'
import { sperreZurueck } from '../lib/kioskGeraet'
import { kioskStil as s } from '../lib/kioskStil'
import KioskBeenden from './KioskBeenden'

/**
 * Was der Laden wissen muss, klein unter dem Satz fuer den Kunden.
 * onWeg: der Hinweis ist ein Knopf, Antippen blendet ihn aus.
 */
export function KioskPersonal({ t, text, onWeg }) {
  if (onWeg) {
    return (
        <button type="button" onClick={onWeg} dir="auto"
                style={{ font: 'inherit', ...s.personal, background: 'none', border: 'none', padding: 0, color: 'inherit', cursor: 'pointer', display: 'block', marginInline: 'auto' }}>
          <b>{t('kiosk_fuers_personal')}</b> {text} <u>{t('kiosk_tipp_weg')}</u>
        </button>
    )
  }
  return <p style={s.personal} dir="auto"><b>{t('kiosk_fuers_personal')}</b> {text}</p>
}

/** Das Tablet (anzeige: das Scan-Display) kann gerade nicht stempeln: ein Satz fuer den Kunden, einer fuer den Laden. */
export function KioskPanne({ t, personal, anzeige = false, children }) {
  return (
      <div style={s.box} role="status">
        <h1 style={s.titel}>{t(anzeige ? 'anzeige_pause_title' : 'kiosk_gesperrt_title')}</h1>
        <p style={s.text}>{t(anzeige ? 'anzeige_pause_text' : 'kiosk_personal')}</p>
        <KioskPersonal t={t} text={personal} />
        {children}
      </div>
  )
}

/**
 * Scanner.jsx zeigt das auf einem bekannten Tablet, solange die
 * Einstellungen fehlen (Neuladen ohne Netz, Zugang entzogen): kein
 * "Abmelden" fuer den Kunden, den Ausgang hat nur das Personal.
 * personal = null: wird gerade geladen. anzeige: Scan-Display (Texte des Ausgangs).
 */
export default function KioskWarten({ personal, onNochmal, anzeige = false }) {
  const { t } = useLang()
  useEffect(() => sperreZurueck(), [])
  return (
      <div className="kiosk-seite" style={s.seite}>
        {personal
            ? <KioskPanne t={t} personal={personal} anzeige={anzeige}>
                <button style={s.btnLeise} onClick={onNochmal}>{t('scan_geo_retry')}</button>
              </KioskPanne>
            : <div style={s.box}><h1 style={s.titel}>{t('kiosk_wait')}</h1></div>}
        <KioskBeenden anzeige={anzeige} />
      </div>
  )
}
