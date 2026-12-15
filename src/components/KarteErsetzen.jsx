import { useRef, useState } from 'react'
import api from '../api'
import { useLang } from '../LangContext'
import BestaetigenDialog from './BestaetigenDialog'
import { GrosserQr } from './GuthabenTeile'
import { g } from './guthabenStil'
import { absageText } from '../hooks/useGuthabenVorgang'
import { euroText } from '../lib/guthabenBetrag'
import { ersetzenAusgang } from '../lib/guthaben'
import { neuerKey } from '../lib/guthabenVorgang'

/**
 * Inhaber: Guthabenkarte ersetzen (Handy weg, Code in fremden Haenden). Das
 * Guthaben wandert auf eine neue Karte, mit der alten laesst sich nicht mehr
 * bezahlen. Die neue Adresse ist der Zugang zum Geld: nur als QR-Code zeigen,
 * nicht als Text oder Link, und nirgends ablegen.
 *
 * onFertig erst beim Schliessen: die Karte hat danach eine andere Kennung, und
 * beim Neuladen der Liste verschwindet diese Zeile samt QR-Code.
 */
export default function KarteErsetzen({ customerCardId, onFertig, stil }) {
  const { t, lang } = useLang()
  const [frage, setFrage] = useState(false)
  const [laeuft, setLaeuft] = useState(false)
  const [fehler, setFehler] = useState(null)
  const [neu, setNeu] = useState(null)
  // Derselbe Key bis zur klaren Antwort: ein zweiter Versuch ersetzt nicht noch einmal.
  const keyRef = useRef(null)

  async function ersetzen() {
    setLaeuft(true)
    setFehler(null)
    keyRef.current ??= neuerKey()
    const antwort = await api.post(`/api/shop/guthaben/karten/${encodeURIComponent(customerCardId)}/ersetzen`, { idempotencyKey: keyRef.current })
        .catch(e => ({ status: e.response?.status ?? 0, data: e.response?.data }))
    const ausgang = ersetzenAusgang(antwort)
    if (ausgang !== 'unklar') keyRef.current = null
    if (ausgang === 'ersetzt') setNeu(antwort.data)
    else setFehler(ausgang === 'unklar' ? t('guth_ersetzen_unklar') : absageText(antwort, t))
    setLaeuft(false)
    setFrage(false)
  }

  if (neu) return (
      <div style={{ textAlign: 'center', marginTop: 12, flexBasis: '100%' }} role="status">
        <div style={g.vorschau}>{t('guth_ersetzen_fertig', { betrag: euroText(neu.standCents, lang) })}</div>
        <GrosserQr url={neu.url} />
        <div style={g.warnung}>{t('guth_ersetzen_scannen')}</div>
        <button type="button" style={g.neben} onClick={() => { setNeu(null); onFertig() }}>{t('guth_gs_schliessen')}</button>
      </div>
  )

  return (
      <>
        {fehler && <div style={{ ...g.fehler, marginTop: 8, flexBasis: '100%' }} role="alert">{fehler}</div>}
        <button type="button" style={{ ...stil, opacity: laeuft ? 0.5 : 1 }} disabled={laeuft} onClick={() => setFrage(true)}>{t('guth_ersetzen')}</button>
        {frage && (
            <BestaetigenDialog id="guth-ersetzen" laeuft={laeuft} titel={t('guth_ersetzen_frage')} text={t('guth_ersetzen_text')}
                               ja={laeuft ? t('scan_processing') : t('guth_ersetzen')} nein={t('scan_cancel')}
                               onJa={ersetzen} onNein={() => setFrage(false)} />
        )}
      </>
  )
}
