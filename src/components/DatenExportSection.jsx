import { useEffect, useRef, useState } from 'react'
import api from '../api'
import { useLang } from '../LangContext'
import { istApp } from '../lib/plattform'
import { teileDatei } from '../lib/geraet/teilen'
import { herunterladen } from '../lib/kundenExport'
import { supportAusToken } from '../lib/supportZugang'
import { DATEN_EXPORT_ANKER, DATEN_EXPORT_PFAD, datenExportDateiname, datenExportFehler } from '../lib/datenExport'

/**
 * "Deine Daten": alle Daten des Ladens als ZIP (EU Data Act, Anbieterwechsel).
 * Steht im Profil und bleibt dort auch, wenn der Laden gesperrt ist oder
 * die Loeschung beantragt hat - das Backend prueft keine Sperre.
 *
 * Website: Download. App: Datei in den Cache und das Teilen-Blatt oeffnen
 * (In Dateien sichern, Mail ...), genau wie der CSV-Export der Kundenliste.
 *
 * Im Support-Zugang ausgeblendet: das Backend lehnt dort ab (409), den
 * Export holt der Laden selbst.
 */
export default function DatenExportSection() {
  const { t } = useLang()
  const [laeuft, setLaeuft] = useState(false)
  const [fehler, setFehler] = useState('')
  const karte = useRef(null)

  // Aus den Hinweisen im Dashboard: /profil#daten-export springt hierher.
  useEffect(() => {
    if (window.location.hash === `#${DATEN_EXPORT_ANKER}`) karte.current?.scrollIntoView({ block: 'start' })
  }, [])

  async function herunterladenZip() {
    setLaeuft(true)
    setFehler('')
    try {
      const r = await api.get(DATEN_EXPORT_PFAD, { responseType: 'blob' })
      if (istApp()) await teileDatei(r.data, datenExportDateiname())
      else herunterladen(r.data, datenExportDateiname())
    } catch (e) {
      setFehler(await datenExportFehler(e))
    } finally {
      setLaeuft(false)
    }
  }

  if (supportAusToken(localStorage.getItem('token'))) return null

  return (
      <div style={s.card} id={DATEN_EXPORT_ANKER} ref={karte}>
        <h2 style={s.titel}>{t('daten_export_title')}</h2>
        <p style={s.text}>{t('daten_export_text')}</p>
        <button type="button" style={{ ...s.knopf, ...(laeuft ? s.knopfAus : null) }}
                disabled={laeuft} onClick={herunterladenZip}>
          {laeuft ? t('daten_export_laeuft') : t('daten_export_btn')}
        </button>
        {fehler && <p style={s.fehler} role="alert">{t(fehler)}</p>}
        <p style={s.hinweis}>{t('daten_export_hinweis')}</p>
      </div>
  )
}

const s = {
  card: { background: 'white', borderRadius: 12, padding: 20, marginBottom: 16, boxShadow: '0 2px 8px rgba(0,0,0,0.06)', scrollMarginTop: 16 },
  titel: { fontSize: 16, fontWeight: 600, margin: '0 0 12px', color: '#1a1a1a' },
  text: { fontSize: 14, color: '#444', lineHeight: 1.5, margin: '0 0 12px' },
  knopf: { width: '100%', background: '#3C3489', color: 'white', border: 'none', borderRadius: 10, padding: '12px 20px', fontSize: 14, fontWeight: 600, cursor: 'pointer' },
  knopfAus: { opacity: 0.6, cursor: 'wait' },
  fehler: { fontSize: 13, color: '#c0392b', margin: '10px 0 0' },
  hinweis: { fontSize: 13, color: '#888', lineHeight: 1.5, margin: '10px 0 0' },
}
