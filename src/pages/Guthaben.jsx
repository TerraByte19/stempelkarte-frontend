import { useEffect, useState } from 'react'
import { Navigate } from 'react-router-dom'
import api from '../api'
import { localeTag, useLang } from '../LangContext'
import BestaetigenDialog from '../components/BestaetigenDialog'
import GuthabenSection from '../components/GuthabenSection'
import { GrosserQr } from '../components/GuthabenTeile'
import { g } from '../components/guthabenStil'
import { guthabenNeuLaden, useGuthaben } from '../guthabenUebersicht'
import { deltaText, euroText } from '../lib/guthabenBetrag'
import { listenSeite, neuAusstellbar } from '../lib/guthaben'

const REITER = ['buchungen', 'gutscheine']

/** Alles zum Guthaben des Ladens: offener Betrag, Buchungen, Gutscheine. */
export default function Guthaben() {
  const { t } = useLang()
  const stand = useGuthaben()
  const [reiter, setReiter] = useState('buchungen')

  // Aelteres Backend oder Laden ohne Guthaben: die Seite gibt es nicht.
  if (stand === null) return <Navigate to="/" replace />

  return (
      <div style={{ maxWidth: 820 }}>
        <h1 style={s.title}>{t('guth_title')}</h1>
        <p style={s.subtitle}>{t('guth_subtitle')}</p>
        <GuthabenSection link={false} />
        {stand && (
            <div style={s.card}>
              <div style={s.reiter}>
                {REITER.map(r => (
                    <button key={r} type="button" aria-pressed={reiter === r} onClick={() => setReiter(r)}
                            style={{ ...s.reiterKnopf, ...(reiter === r ? s.reiterAn : {}) }}>
                      {t(`guth_tab_${r}`)}
                    </button>
                ))}
              </div>
              <Liste key={reiter} art={reiter} />
            </div>
        )}
      </div>
  )
}

function Liste({ art }) {
  const { t, lang } = useLang()
  const [seite, setSeite] = useState(0)
  const [daten, setDaten] = useState(null)
  const [fehler, setFehler] = useState(false)
  // Zaehlt hoch, um dieselbe Seite neu zu laden.
  const [runde, setRunde] = useState(0)

  useEffect(() => {
    let aktiv = true
    api.get(`/api/shop/guthaben/${art}`, { params: { seite } })
        .then(r => { if (aktiv) { setDaten(listenSeite(r.data)); setFehler(false) } })
        .catch(() => { if (aktiv) setFehler(true) })
    return () => { aktiv = false }
  }, [art, seite, runde])

  const zeit = iso => (iso ? new Date(iso).toLocaleString(localeTag(lang), { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '')
  const neuLaden = () => setRunde(n => n + 1)

  if (fehler) return (
      <div style={g.fehler}>
        {t('guth_liste_fehler')}
        <button type="button" style={{ ...g.neben, margin: '10px 0 0' }} onClick={neuLaden}>{t('guth_nochmal_laden')}</button>
      </div>
  )
  if (!daten) return <p style={s.leer}>{t('guth_laden')}</p>
  if (daten.items.length === 0 && seite === 0) return <p style={s.leer}>{t(art === 'buchungen' ? 'guth_keine_buchungen' : 'guth_keine_gutscheine')}</p>

  return (
      <>
        {daten.items.map(x => (art === 'buchungen'
            ? <Buchung key={x.id} b={x} zeit={zeit} />
            : <Gutschein key={x.id} gs={x} zeit={zeit} onNeu={() => { neuLaden(); guthabenNeuLaden() }} />))}
        {daten.totalPages > 1 && (
            <div style={s.seiten}>
              <button type="button" style={{ ...s.seitenBtn, opacity: seite === 0 ? 0.4 : 1 }} disabled={seite === 0} onClick={() => setSeite(n => n - 1)}>{t('guth_zurueck')}</button>
              <span style={s.klein}>{t('guth_seite', { n: seite + 1, total: daten.totalPages })}</span>
              <button type="button" style={{ ...s.seitenBtn, opacity: seite + 1 >= daten.totalPages ? 0.4 : 1 }} disabled={seite + 1 >= daten.totalPages} onClick={() => setSeite(n => n + 1)}>{t('guth_weiter')}</button>
            </div>
        )}
      </>
  )
}

function Buchung({ b, zeit }) {
  const { t, lang } = useLang()
  const weg = !!b.storniertAm
  return (
      <div style={s.zeile}>
        <div style={{ minWidth: 0, flex: 1 }}>
          <div style={s.name}>
            {t(`guth_art_${b.art}`)}
            {weg && <span style={s.weg}>{t('guth_storniert')}</span>}
          </div>
          <div style={s.klein}>{[b.customerName, b.staffLabel].filter(Boolean).join(', ')}</div>
          <div style={s.klein}>{zeit(b.createdAt)}</div>
        </div>
        <div style={{ textAlign: 'end', flexShrink: 0 }}>
          <div style={{ ...s.betrag, color: b.deltaCents > 0 ? '#1e7a4c' : '#1a1a1a', textDecoration: weg ? 'line-through' : 'none' }}>
            {deltaText(b.deltaCents, lang)}
          </div>
          {Number.isSafeInteger(b.standDanachCents) && <div style={s.klein}>{t('guth_stand_danach', { betrag: euroText(b.standDanachCents, lang) })}</div>}
        </div>
      </div>
  )
}

const STATUS_FARBE = {
  OFFEN: { background: '#f0eeff', color: '#3C3489' },
  VERSCHENKT: { background: '#fbecd2', color: '#8a5000' },
  EINGELOEST: { background: '#ddf2e6', color: '#1e6b43' },
  GESPERRT: { background: '#f4e1e1', color: '#8a3b3b' },
}

/**
 * Ein verkaufter Gutschein. Solange ihn niemand abgeholt hat, kann der Laden
 * ihn neu ausstellen: so geht bezahltes Geld nicht verloren, wenn der Kaeufer
 * den Link verliert.
 */
function Gutschein({ gs, zeit, onNeu }) {
  const { t, lang } = useLang()
  const [frage, setFrage] = useState(false)
  const [laeuft, setLaeuft] = useState(false)
  const [fehler, setFehler] = useState(null)
  const [neu, setNeu] = useState(null)

  async function neuAusstellen() {
    setLaeuft(true)
    setFehler(null)
    try {
      const r = await api.post(`/api/shop/guthaben/gutscheine/${encodeURIComponent(gs.id)}/neuer-code`)
      setNeu(r.data)
      onNeu()
    } catch (e) {
      // Ohne Antwort kann der neue Code trotzdem entstanden sein. Nochmal
      // ausstellen ist harmlos: es bleibt ein Gutschein mit einem Betrag.
      const status = e.response?.status
      setFehler(!status || status >= 500 ? t('guth_gs_neuer_code_unklar') : (e.response.data?.error || t('guth_abgelehnt')))
    } finally {
      setLaeuft(false)
      setFrage(false)
    }
  }

  return (
      <div style={{ ...s.zeile, flexWrap: 'wrap' }}>
        <div style={{ minWidth: 0, flex: 1 }}>
          <span style={{ ...s.status, ...STATUS_FARBE[gs.status] }}>{t(`guth_gs_status_${gs.status}`)}</span>
          <div style={s.klein}>{[zeit(gs.createdAt), gs.staffLabel].filter(Boolean).join(', ')}</div>
          {gs.eingeloestAm && <div style={s.klein}>{t('guth_gs_status_EINGELOEST')}: {zeit(gs.eingeloestAm)}</div>}
        </div>
        <div style={s.betrag}>{euroText(gs.betragCents, lang)}</div>
        {(neu || fehler || neuAusstellbar(gs.status)) && (
            <div style={{ flexBasis: '100%' }}>
              {fehler && <div style={{ ...g.fehler, marginTop: 8 }} role="alert">{fehler}</div>}
              {neu?.url ? (
                  <div style={{ textAlign: 'center', marginTop: 12 }}>
                    <GrosserQr url={neu.url} />
                    <p style={g.klein}>{t('guth_gs_scannen_text')}</p>
                    {neu.codeBis && <p style={g.klein}>{t('guth_gs_bis', { zeit: zeit(neu.codeBis) })}</p>}
                    <button type="button" style={g.neben} onClick={() => { setNeu(null); onNeu() }}>{t('guth_gs_schliessen')}</button>
                  </div>
              ) : neuAusstellbar(gs.status) && (
                  <button type="button" style={s.neuBtn} disabled={laeuft} onClick={() => setFrage(true)}>{t('guth_gs_neu_ausstellen')}</button>
              )}
            </div>
        )}
        {frage && (
            <BestaetigenDialog id="guth-neu" laeuft={laeuft} titel={t('guth_gs_neu_frage')} text={t('guth_gs_neu_text')}
                               ja={laeuft ? t('scan_processing') : t('guth_gs_neu_ja')} nein={t('scan_cancel')}
                               onJa={neuAusstellen} onNein={() => setFrage(false)} />
        )}
      </div>
  )
}

const s = {
  title: { fontSize: 24, fontWeight: 700, color: '#1a1a1a', margin: '0 0 4px' },
  subtitle: { fontSize: 14, color: '#666', margin: '0 0 20px' },
  card: { background: 'white', borderRadius: 12, padding: 20, boxShadow: '0 2px 8px rgba(0,0,0,0.06)' },
  reiter: { display: 'flex', gap: 8, marginBottom: 8 },
  reiterKnopf: { flex: 1, minHeight: 44, borderRadius: 10, border: 'none', background: '#f3f3f7', color: '#444', fontSize: 15, fontWeight: 600, fontFamily: 'inherit', cursor: 'pointer' },
  reiterAn: { background: '#3C3489', color: 'white' },
  leer: { fontSize: 14, color: '#666', padding: '16px 0', margin: 0 },
  zeile: { borderTop: '1px solid #f0f0f0', padding: '14px 0', display: 'flex', alignItems: 'flex-start', gap: 12 },
  name: { fontSize: 15, fontWeight: 600, color: '#1a1a1a', overflowWrap: 'anywhere' },
  klein: { fontSize: 13, color: '#666', marginTop: 2, overflowWrap: 'anywhere' },
  betrag: { fontSize: 16, fontWeight: 700, color: '#1a1a1a', fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' },
  weg: { fontSize: 12, fontWeight: 600, color: '#8a3b3b', background: '#f4e1e1', borderRadius: 6, padding: '2px 8px', marginInlineStart: 8 },
  status: { display: 'inline-block', fontSize: 13, fontWeight: 600, borderRadius: 6, padding: '3px 9px' },
  neuBtn: { marginTop: 8, minHeight: 40, padding: '8px 14px', background: '#f0eeff', color: '#3C3489', border: 'none', borderRadius: 8, fontSize: 14, fontWeight: 600, fontFamily: 'inherit', cursor: 'pointer' },
  seiten: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 14 },
  seitenBtn: { minHeight: 40, background: '#f0eeff', color: '#3C3489', border: 'none', borderRadius: 8, padding: '8px 14px', fontSize: 14, fontWeight: 600, fontFamily: 'inherit', cursor: 'pointer' },
}
