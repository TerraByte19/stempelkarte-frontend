import { useState } from 'react'
import api from '../api'
import { useLang } from '../LangContext'
import BestaetigenDialog from './BestaetigenDialog'
import { g } from './guthabenStil'
import { listeHolen, scannerNeuVerbinden } from '../lib/geraete'
import { abmeldenAusgang } from '../lib/geraeteAbmelden'
import { serverText } from '../lib/guthabenApi'

/**
 * Inhaber: alle Geraete des Ladens auf einmal abmelden, etwa wenn ein Handy
 * weg ist. onListe(neu) bekommt die Liste danach, null = nicht geladen: die
 * alten Links sind dann womoeglich tot und duerfen nicht stehen bleiben.
 */
export default function GeraeteAbmelden({ zugaenge, onListe }) {
  const { t } = useLang()
  const [frage, setFrage] = useState(false)
  const [laeuft, setLaeuft] = useState(false)
  const [meldung, setMeldung] = useState(null)

  async function abmelden() {
    setLaeuft(true)
    setMeldung(null)
    const antwort = await api.post('/api/shop/team/abmelden')
        .catch(e => ({ status: e.response?.status ?? 0, data: e.response?.data }))
    const neu = await listeHolen()
    const ausgang = abmeldenAusgang(antwort, zugaenge, neu)
    const hier = scannerNeuVerbinden(zugaenge, neu)
    setMeldung(ausgang === 'fertig'
        ? { gut: true, text: [t('team_abmelden_fertig', { n: antwort.data?.abgemeldet ?? zugaenge.length }), hier && t('team_abmelden_hier')].filter(Boolean).join(' ') }
        : { text: ausgang === 'unklar' ? t('team_abmelden_unklar') : serverText(antwort.data) || t('profil_staff_error') })
    setLaeuft(false)
    setFrage(false)
    if (ausgang !== 'abgelehnt' || neu) onListe(neu)
  }

  return (
      <div style={s.block}>
        {meldung && <div style={meldung.gut ? g.vorschau : g.fehler} role={meldung.gut ? 'status' : 'alert'}>{meldung.text}</div>}
        {zugaenge.length > 0 && (
            <>
              <p style={s.hint}>{t('team_abmelden_hint')}</p>
              <button type="button" style={{ ...s.knopf, opacity: laeuft ? 0.5 : 1 }} disabled={laeuft} onClick={() => setFrage(true)}>{t('team_abmelden')}</button>
            </>
        )}
        {frage && (
            <BestaetigenDialog id="team-abmelden" laeuft={laeuft} titel={t('team_abmelden_frage')} text={t('team_abmelden_text')}
                               ja={laeuft ? t('scan_processing') : t('team_abmelden')} nein={t('scan_cancel')}
                               onJa={abmelden} onNein={() => setFrage(false)} />
        )}
      </div>
  )
}

const s = {
  block: { marginTop: 18, paddingTop: 14, borderTop: '1px solid #eee' },
  hint: { fontSize: 13, color: '#666', margin: '0 0 10px', lineHeight: 1.5 },
  knopf: { minHeight: 44, background: '#fff0f0', color: '#b3261e', border: 'none', borderRadius: 10, padding: '10px 16px', fontSize: 14, fontWeight: 600, fontFamily: 'inherit', cursor: 'pointer' },
}
