import { useEffect, useRef, useState } from 'react'
import { Navigate } from 'react-router-dom'
import api from '../api'
import { localeTag, useLang } from '../LangContext'
import BestaetigenDialog from '../components/BestaetigenDialog'
import GuthabenAuffaellig from '../components/GuthabenAuffaellig'
import GuthabenSection from '../components/GuthabenSection'
import KarteErsetzen from '../components/KarteErsetzen'
import Tagesgrenze from '../components/Tagesgrenze'
import { GrosserQr } from '../components/GuthabenTeile'
import { g } from '../components/guthabenStil'
import { guthabenNeuLaden, useGuthaben } from '../guthabenUebersicht'
import { deltaText, euroText } from '../lib/guthabenBetrag'
import { serverText } from '../lib/guthabenApi'
import { supportAusToken } from '../lib/supportZugang'
import { artText, codeAbgelaufen, ereignisText, gutscheinEnde, istAuffaellig, listenSeite, naechsteSeite, neuAusstellbar, nochOffen, statusText, stornoAusgang, warVergeben } from '../lib/guthaben'
import { absageText } from '../hooks/useGuthabenVorgang'

const REITER = ['buchungen', 'gutscheine', 'verlauf']
const LEER = { buchungen: 'guth_keine_buchungen', gutscheine: 'guth_keine_gutscheine', verlauf: 'guth_kein_verlauf' }
const FRAGE_ALLE_MS = 3000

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
        {stand && <GuthabenAuffaellig stand={stand} />}
        {stand && (
            <div style={s.card}>
              <div style={s.reiter}>
                {/* Verlauf: erst seit es die Grenze fuer den Laden gibt. */}
                {REITER.filter(r => r !== 'verlauf' || Number.isSafeInteger(stand.tagesgrenzeLadenCents)).map(r => (
                    <button key={r} type="button" aria-pressed={reiter === r} onClick={() => setReiter(r)}
                            style={{ ...s.reiterKnopf, ...(reiter === r ? s.reiterAn : {}) }}>
                      {t(`guth_tab_${r}`)}
                    </button>
                ))}
              </div>
              <Liste key={reiter} art={reiter} />
            </div>
        )}
        {stand && <Tagesgrenze stand={stand} />}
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

  // Steht schon eine Liste da, bleibt sie beim Fehler stehen: sonst waere ein
  // gerade gezeigter QR-Code weg.
  const fehlerBox = fehler && (
      <div style={g.fehler} role="alert">
        {t('guth_liste_fehler')}
        <button type="button" style={{ ...g.neben, margin: '10px 0 0' }} onClick={neuLaden}>{t('guth_nochmal_laden')}</button>
      </div>
  )
  if (!daten) return fehlerBox || <p style={s.leer}>{t('guth_laden')}</p>
  if (daten.items.length === 0 && seite === 0) return <p style={s.leer}>{t(LEER[art])}</p>

  return (
      <>
        {fehlerBox}
        {daten.items.map((x, i) => (art === 'buchungen'
            ? <Buchung key={x.id} b={x} zeit={zeit} onErsetzt={() => { neuLaden(); guthabenNeuLaden() }}
                       ersetzbar={!!x.customerCardId && daten.items.findIndex(y => y.customerCardId === x.customerCardId) === i} />
            : art === 'verlauf' ? <Ereignis key={x.id} e={x} zeit={zeit} />
                : <Gutschein key={x.id} gs={x} seite={seite} zeit={zeit} onNeu={() => { neuLaden(); guthabenNeuLaden() }} />))}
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

/** ersetzbar: nur an der neuesten Buchung jeder Karte, sonst stuende der Knopf an jeder Zeile. */
function Buchung({ b, zeit, ersetzbar, onErsetzt }) {
  const { t, lang } = useLang()
  const weg = !!b.storniertAm
  const zurueck = istAuffaellig(b, 'RUECKNAHME')
  return (
      <div style={{ ...s.zeile, flexWrap: 'wrap' }}>
        <div style={{ minWidth: 0, flex: 1 }}>
          <div style={s.name}>
            {t(artText(b.art))}
            {weg && <span style={s.weg}>{t('guth_storniert')}</span>}
          </div>
          {/* Ruecknahme: das Geraet steht hervorgehoben, nicht neben dem Namen des Kunden. */}
          <div style={s.klein}>{[b.customerName, !zurueck && b.staffLabel].filter(Boolean).join(', ')}</div>
          {zurueck && b.staffLabel && <div style={s.auffaellig}>{b.staffLabel}</div>}
          {istAuffaellig(b, 'NEUER_CODE') && <div style={s.auffaellig}>{[t('guth_verlauf_NEUER_CODE'), b.neuerCodeVon].filter(Boolean).join(': ')}</div>}
          <div style={s.klein}>{zeit(b.createdAt)}</div>
        </div>
        <div style={{ textAlign: 'end', flexShrink: 0 }}>
          <div style={{ ...s.betrag, color: b.deltaCents > 0 ? '#1e7a4c' : '#1a1a1a', textDecoration: weg ? 'line-through' : 'none' }}>
            {deltaText(b.deltaCents, lang)}
          </div>
          {Number.isSafeInteger(b.standDanachCents) && <div style={s.klein}>{t('guth_stand_danach', { betrag: euroText(b.standDanachCents, lang) })}</div>}
        </div>
        {ersetzbar && <div style={{ flexBasis: '100%' }}><KarteErsetzen key={b.customerCardId} customerCardId={b.customerCardId} onFertig={onErsetzt} stil={s.neuBtn} /></div>}
      </div>
  )
}

/** Was keine Buchung ist, aber Geld betrifft: neue Codes, gezeigte Karten, geaenderte Grenzen. */
function Ereignis({ e, zeit }) {
  const { t, lang } = useLang()
  const grenze = Number.isSafeInteger(e.vorherCents) && Number.isSafeInteger(e.nachherCents)
  return (
      <div style={s.zeile}>
        <div style={{ minWidth: 0, flex: 1 }}>
          <div style={s.name}>
            {t(ereignisText(e.art))}
            {warVergeben(e.statusVorher) && <span style={s.weg}>{t('guth_verlauf_vergeben')}</span>}
          </div>
          {grenze && <div style={s.klein}>{t('guth_verlauf_grenze', { vorher: euroText(e.vorherCents, lang), nachher: euroText(e.nachherCents, lang) })}</div>}
          {Number.isSafeInteger(e.anzahl) && <div style={s.klein}>{t('guth_verlauf_anzahl', { n: e.anzahl })}</div>}
          <div style={s.klein}>{[zeit(e.createdAt), e.von].filter(Boolean).join(', ')}</div>
        </div>
        {Number.isSafeInteger(e.betragCents) && <div style={s.betrag}>{euroText(e.betragCents, lang)}</div>}
      </div>
  )
}

const STATUS_FARBE = {
  OFFEN: { background: '#f0eeff', color: '#3C3489' },
  VERSCHENKT: { background: '#fbecd2', color: '#8a5000' },
  EINGELOEST: { background: '#ddf2e6', color: '#1e6b43' },
  GESPERRT: { background: '#f4e1e1', color: '#8a3b3b' },
  STORNIERT: { background: '#ececf0', color: '#555' },
}

/**
 * Ein verkaufter Gutschein. Solange ihn niemand abgeholt hat, kann der Laden
 * ihn neu ausstellen: so geht bezahltes Geld nicht verloren, wenn der Kaeufer
 * den Link verliert. Versehentlich verkauft: stornieren. Ist er eingeloest, zeigt der Laden dem Kunden die Karte
 * noch einmal.
 */
function Gutschein({ gs, seite, zeit, onNeu }) {
  const { t, lang } = useLang()
  // Offene Rueckfrage: 'neu' | 'storno' | null
  const [frage, setFrage] = useState(null)
  const [laeuft, setLaeuft] = useState(false)
  const [fehler, setFehler] = useState(null)
  const [neu, setNeu] = useState(null)
  // Status, mit dem der gezeigte Code verbraucht wurde.
  const [weg, setWeg] = useState(null)
  const [karte, setKarte] = useState(null)
  // Im Support-Zugang nur lesen: Codes und Karten sind Geld der Kunden (Backend: 409).
  const nurLesen = !!supportAusToken(localStorage.getItem('token'))

  async function karteZeigen() {
    setLaeuft(true)
    setFehler(null)
    try {
      const r = await api.post(`/api/shop/guthaben/gutscheine/${encodeURIComponent(gs.id)}/kartenlink`)
      if (r.data?.url) setKarte(r.data.url)
      else setFehler(t('guth_gs_karte_fehler'))
    } catch (e) {
      const status = e.response?.status
      setFehler(status === 404 ? t('guth_gs_karte_weg')
          : (status >= 400 && status < 500 && serverText(e.response.data)) || t('guth_gs_karte_fehler'))
    } finally {
      setLaeuft(false)
    }
  }

  function codeWeg(status) {
    setNeu(null)
    setWeg(status)
    onNeu()
  }

  async function neuAusstellen() {
    setLaeuft(true)
    setFehler(null)
    setWeg(null)
    try {
      const r = await api.post(`/api/shop/guthaben/gutscheine/${encodeURIComponent(gs.id)}/neuer-code`)
      setNeu(r.data)
      onNeu()
    } catch (e) {
      // Ohne Antwort kann der neue Code trotzdem entstanden sein. Nochmal
      // ausstellen ist harmlos: es bleibt ein Gutschein mit einem Betrag.
      const status = e.response?.status
      setFehler(!status || status >= 500 ? t('guth_gs_neuer_code_unklar') : (serverText(e.response.data) || t('guth_abgelehnt')))
    } finally {
      setLaeuft(false)
      setFrage(null)
    }
  }

  async function stornieren() {
    setLaeuft(true)
    setFehler(null)
    setWeg(null)
    const antwort = await api.post(`/api/shop/guthaben/gutscheine/${encodeURIComponent(gs.id)}/storno`)
        .catch(e => ({ status: e.response?.status ?? 0, data: e.response?.data }))
    const ausgang = stornoAusgang(antwort)
    if (ausgang === 'storniert') setWeg('STORNIERT')
    else {
      setFehler(ausgang === 'vergeben' ? t('guth_gs_storno_zu_spaet')
          : ausgang === 'unklar' ? t('guth_gs_storno_unklar') : absageText(antwort, t))
    }
    setLaeuft(false)
    setFrage(null)
    // Ausser bei klarer Absage kann sich der Status geaendert haben.
    if (ausgang !== 'abgelehnt') onNeu()
  }

  return (
      <div style={{ ...s.zeile, flexWrap: 'wrap' }}>
        <div style={{ minWidth: 0, flex: 1 }}>
          <span style={{ ...s.status, ...(STATUS_FARBE[gs.status] || STATUS_FARBE.STORNIERT) }}>{t(statusText(gs.status))}</span>
          <div style={s.klein}>{[zeit(gs.createdAt), gs.staffLabel].filter(Boolean).join(', ')}</div>
          {gs.eingeloestAm && <div style={s.klein}>{t('guth_gs_status_EINGELOEST')}: {zeit(gs.eingeloestAm)}</div>}
          {/* Jeder neue Code macht den alten Link tot: zeigen, wer das war. */}
          {(gs.neuausstellungen || []).map((n, i) => (
              <div key={`${n.am}-${i}`} style={istAuffaellig(gs, 'NEUER_CODE') ? s.auffaellig : s.klein}>
                {t('guth_verlauf_NEUER_CODE')}: {[zeit(n.am), n.von].filter(Boolean).join(', ')}
                {warVergeben(n.statusVorher) && <span style={s.weg}>{t('guth_verlauf_vergeben')}</span>}
              </div>
          ))}
          {gs.storniertAm && <div style={istAuffaellig(gs, 'RUECKNAHME') ? s.auffaellig : s.klein}>{t('guth_gs_status_STORNIERT')}: {[zeit(gs.storniertAm), gs.storniertVon].filter(Boolean).join(', ')}</div>}
        </div>
        <div style={{ ...s.betrag, textDecoration: gs.status === 'STORNIERT' ? 'line-through' : 'none' }}>{euroText(gs.betragCents, lang)}</div>
        <div style={{ flexBasis: '100%' }}>
              {fehler && <div style={{ ...g.fehler, marginTop: 8 }} role="alert">{fehler}</div>}
              {weg && <div style={{ ...(gutscheinEnde(weg) === 'abgeholt' ? g.vorschau : g.warnung), marginTop: 8 }} role="status">{wegText(weg, t, euroText(gs.betragCents, lang))}</div>}
              {neu?.url ? (
                  <NeuerCode neu={neu} seite={seite} zeit={zeit} onWeg={codeWeg} onZu={() => { setNeu(null); onNeu() }} />
              ) : karte ? (
                  <div style={{ textAlign: 'center', marginTop: 12 }}>
                    <GrosserQr url={karte} />
                    <div style={g.warnung}>{t('guth_gs_karte_text')}</div>
                    <button type="button" style={g.neben} onClick={() => setKarte(null)}>{t('guth_gs_schliessen')}</button>
                  </div>
              ) : nurLesen ? null : neuAusstellbar(gs.status) ? (
                  <div style={s.knoepfe}>
                    <button type="button" style={s.neuBtn} disabled={laeuft} onClick={() => setFrage('neu')}>{t('guth_gs_neu_ausstellen')}</button>
                    {nochOffen(gs.status) && (
                        <button type="button" style={{ ...s.neuBtn, ...s.stornoBtn }} disabled={laeuft} onClick={() => setFrage('storno')}>{t('guth_gs_storno')}</button>
                    )}
                  </div>
              ) : gs.status === 'EINGELOEST' && (
                  <div style={s.knoepfe}>
                    <button type="button" style={{ ...s.neuBtn, opacity: laeuft ? 0.5 : 1 }} disabled={laeuft} onClick={karteZeigen}>{t('guth_gs_karte')}</button>
                    {gs.customerCardId && <KarteErsetzen key={gs.customerCardId} customerCardId={gs.customerCardId} onFertig={onNeu} stil={s.neuBtn} />}
                  </div>
              )}
        </div>
        {frage === 'neu' && (
            <BestaetigenDialog id="guth-neu" laeuft={laeuft} titel={t('guth_gs_neu_frage')} text={t('guth_gs_neu_text')}
                               ja={laeuft ? t('scan_processing') : t('guth_gs_neu_ja')} nein={t('scan_cancel')}
                               onJa={neuAusstellen} onNein={() => setFrage(null)} />
        )}
        {frage === 'storno' && (
            <BestaetigenDialog id="guth-gs-storno" laeuft={laeuft} titel={t('guth_gs_storno_frage')}
                               text={t('guth_gs_storno_text', { betrag: euroText(gs.betragCents, lang) })}
                               ja={laeuft ? t('scan_processing') : t('guth_gs_storno')} nein={t('guth_zurueck')}
                               onJa={stornieren} onNein={() => setFrage(null)} />
        )}
      </div>
  )
}

/** Warum der gezeigte Code weg ist. OFFEN heisst hier: nur der Code ist abgelaufen. */
function wegText(status, t, betrag) {
  if (status === 'OFFEN') return t('guth_gs_code_weg')
  const ende = gutscheinEnde(status)
  return ende === 'storniert' ? `${t('guth_gs_storniert')}. ${t('guth_gs_storniert_text', { betrag })}` : t(`guth_gs_${ende}`)
}

/**
 * Frisch ausgestellter Kassen-Code. Verschwindet wie im Scanner, sobald der
 * Gutschein nicht mehr OFFEN ist. Den Status gibt es mit dem Laden-Login nur
 * in der Liste; gefragt wird nur, solange der Code zu sehen ist.
 */
function NeuerCode({ neu, seite, zeit, onWeg, onZu }) {
  const { t } = useLang()
  const [offline, setOffline] = useState(false)
  const wegRef = useRef(null)
  useEffect(() => { wegRef.current = onWeg })

  useEffect(() => {
    let aktiv = true
    let uhr = null
    let wo = seite
    async function nachsehen() {
      let ohneNetz = false
      try {
        const r = await api.get('/api/shop/guthaben/gutscheine', { params: { seite: wo }, timeout: 10_000 })
        const { items, totalPages } = listenSeite(r.data)
        const fund = items.find(x => x.id === neu.id)
        if (aktiv && fund && !nochOffen(fund.status)) { wegRef.current(fund.status); return }
        if (!fund) wo = naechsteSeite(wo, totalPages)
      } catch { ohneNetz = true }
      if (!aktiv) return
      if (codeAbgelaufen(neu.codeBis)) { wegRef.current('OFFEN'); return }
      setOffline(ohneNetz)
      // Erst nach der Antwort neu planen: bei zaehem Netz stauen sich sonst Anfragen.
      uhr = setTimeout(nachsehen, FRAGE_ALLE_MS)
    }
    uhr = setTimeout(nachsehen, FRAGE_ALLE_MS)
    return () => { aktiv = false; clearTimeout(uhr) }
  }, [neu.id, neu.codeBis, seite])

  return (
      <div style={{ textAlign: 'center', marginTop: 12 }}>
        <GrosserQr url={neu.url} />
        <p style={g.klein}>{t('guth_gs_scannen_text')}</p>
        <p style={g.klein} role="status">{t(offline ? 'guth_gs_offline' : 'guth_gs_wartet')}</p>
        {neu.codeBis && <p style={g.klein}>{t('guth_gs_bis', { zeit: zeit(neu.codeBis) })}</p>}
        <button type="button" style={g.neben} onClick={onZu}>{t('guth_gs_schliessen')}</button>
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
  auffaellig: { width: 'fit-content', maxWidth: '100%', boxSizing: 'border-box', fontSize: 13, fontWeight: 600, color: '#8a4b00', background: '#FFF4E5', borderRadius: 6, padding: '3px 8px', marginTop: 4, overflowWrap: 'anywhere' },
  status: { display: 'inline-block', fontSize: 13, fontWeight: 600, borderRadius: 6, padding: '3px 9px' },
  neuBtn: { marginTop: 8, minHeight: 40, padding: '8px 14px', background: '#f0eeff', color: '#3C3489', border: 'none', borderRadius: 8, fontSize: 14, fontWeight: 600, fontFamily: 'inherit', cursor: 'pointer' },
  knoepfe: { display: 'flex', flexWrap: 'wrap', columnGap: 8 },
  stornoBtn: { background: '#fbeaea', color: '#8a3b3b' },
  seiten: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 14 },
  seitenBtn: { minHeight: 40, background: '#f0eeff', color: '#3C3489', border: 'none', borderRadius: 8, padding: '8px 14px', fontSize: 14, fontWeight: 600, fontFamily: 'inherit', cursor: 'pointer' },
}
