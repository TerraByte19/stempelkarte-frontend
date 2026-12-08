import { useEffect, useRef, useState } from 'react'
import api from '../api'
import { useTarifGeladen } from '../tarif'
import NfcSettings from './NfcSettings'
import { kopiere } from '../lib/geraet/kopieren'
import { einzelLinkAbschalten, einzelLinkLaden } from '../lib/einzelLink'

/**
 * NFC im Karten-Editor. Tarif Kette: NFC-Karten je Filiale, jede mit eigenem
 * Link und Namen - so steht jeder NFC-Stempel in der richtigen Filiale.
 * Alle anderen Laeden: der eine Link je Stempelkarte wie bisher (NfcSettings).
 */
export default function NfcFilialen({ cardId, t }) {
  const tarif = useTarifGeladen()
  // Erst entscheiden, wenn der Tarif da ist: sonst saehe ein Kettenladen im
  // ersten Moment (oder bei einem Fehler) den Einzel-Link, und "Link anzeigen"
  // legte einen Schluessel an, den die Kette gar nicht nutzen soll.
  if (tarif === undefined || tarif === null) {
    return (
        <div style={s.card}>
          <div style={s.titel}>📶 {t('nfc_title')}</div>
          <p style={{ ...s.hint, margin: 0, ...(tarif === null ? { color: '#b3261e' } : null) }}>
            {tarif === null ? t('nfc_err') : t('common_loading')}
          </p>
        </div>
    )
  }
  if (tarif.tarif !== 'KETTE') return <NfcSettings cardId={cardId} t={t} />
  return <Liste cardId={cardId} t={t} />
}

function Liste({ cardId, t }) {
  const [tags, setTags] = useState(null)
  const [orte, setOrte] = useState(null)
  const [name, setName] = useState('')
  const [ort, setOrt] = useState('')
  const [fehler, setFehler] = useState('')
  const [laeuft, setLaeuft] = useState(false)
  const [kopiert, setKopiert] = useState(null)
  // Alter Einzel-Link: true/false/null (null = unbekannt, dann kein Hinweis).
  const [einzel, setEinzel] = useState(null)
  const [frage, setFrage] = useState(false)
  const [einzelLaeuft, setEinzelLaeuft] = useState(false)
  const [einzelFehler, setEinzelFehler] = useState('')
  const [einzelFertig, setEinzelFertig] = useState(false)

  useEffect(() => {
    let aktuell = true
    einzelLinkLaden(api, cardId).then(v => { if (aktuell) setEinzel(v) })
    api.get(`/api/shop/cards/${cardId}/nfc-tags`)
        .then(r => { if (aktuell) setTags(Array.isArray(r.data) ? r.data : []) })
        .catch(() => { if (aktuell) { setTags([]); setFehler(t('kette_nfc_ladefehler')) } })
    api.get('/api/shop/me/orte')
        .then(r => { if (aktuell) setOrte(r.data) })
        .catch(() => {})
    return () => { aktuell = false }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cardId])

  const waehlbar = orte ? [
    ...(orte.hauptIstFiliale ? [{ id: 'HAUPT', label: t('kette_karte_haupt') }] : []),
    ...(Array.isArray(orte.orte) ? orte.orte : []).map(o => ({ id: o.id, label: o.label })),
  ] : []
  const gewaehlt = ort || waehlbar[0]?.id || ''

  const meldung = e => e?.response?.data?.error || t('kette_fehler')

  async function anlegen(e) {
    e.preventDefault()
    if (!name.trim() || !gewaehlt || laeuft) return
    setLaeuft(true); setFehler('')
    try {
      const r = await api.post(`/api/shop/cards/${cardId}/nfc-tags`, { label: name.trim(), ortId: gewaehlt })
      setTags(liste => [...(liste || []), r.data])
      setName('')
    } catch (err) {
      setFehler(meldung(err))
    } finally {
      setLaeuft(false)
    }
  }

  async function sperre(tag) {
    setFehler('')
    try {
      const r = await api.put(`/api/shop/cards/${cardId}/nfc-tags/${tag.id}/sperre`, { gesperrt: !tag.gesperrt })
      setTags(liste => liste.map(x => x.id === tag.id ? r.data : x))
    } catch (err) {
      setFehler(meldung(err))
    }
  }

  async function entfernen(tag) {
    if (!confirm(t('kette_nfc_loeschen_frage', { name: tag.label }))) return
    setFehler('')
    try {
      await api.delete(`/api/shop/cards/${cardId}/nfc-tags/${tag.id}`)
      setTags(liste => liste.filter(x => x.id !== tag.id))
    } catch (err) {
      setFehler(meldung(err))
    }
  }

  async function einzelAbschalten() {
    if (einzelLaeuft) return
    setEinzelLaeuft(true); setEinzelFehler('')
    const r = await einzelLinkAbschalten(api, cardId)
    setEinzelLaeuft(false)
    setFrage(false)
    if (r.aus) {
      setEinzel(false)
      setEinzelFertig(true)
    } else {
      setEinzelFehler(r.meldung || t('kette_einzel_fehler'))
    }
  }

  async function kopieren(tag) {
    try {
      await kopiere(tag.url)
      setKopiert(tag.id)
      setTimeout(() => setKopiert(null), 2500)
    } catch {
      // Zwischenablage gesperrt: der Link steht im Feld und laesst sich markieren.
    }
  }

  return (
      <div style={s.card}>
        <div style={s.titel}>📶 {t('kette_nfc_title')}</div>
        <p style={s.hint}>{t('kette_nfc_hint')}</p>

        {tags === null ? <p style={s.hint}>{t('common_loading')}</p>
            : tags.length === 0 ? <p style={s.hint}>{t('kette_nfc_leer')}</p>
            : tags.map(tag => (
                <div key={tag.id} style={{ ...s.zeile, opacity: tag.gesperrt ? 0.6 : 1 }}>
                  <div style={s.kopf}>
                    <span>
                      <span style={s.name}>{tag.label}</span>
                      <span style={s.ort}>{tag.ortLabel}{tag.gesperrt ? ` · ${t('kette_nfc_gesperrt')}` : ''}</span>
                    </span>
                    <span style={{ display: 'flex', gap: 6, flexShrink: 0 }}>
                      <button type="button" style={s.klein} onClick={() => kopieren(tag)}>
                        {kopiert === tag.id ? t('nfc_copied') : t('nfc_copy')}
                      </button>
                      <button type="button" style={s.klein} onClick={() => sperre(tag)}>
                        {tag.gesperrt ? t('kette_nfc_freigeben') : t('kette_nfc_sperren')}
                      </button>
                      <button type="button" style={{ ...s.klein, color: '#b3261e' }} onClick={() => entfernen(tag)}>
                        {t('common_delete')}
                      </button>
                    </span>
                  </div>
                  <input style={s.input} value={tag.url} readOnly dir="ltr" onFocus={e => e.target.select()} />
                </div>
            ))}

        <form onSubmit={anlegen} style={s.form}>
          <input style={{ ...s.input, flex: '2 1 160px' }} value={name} maxLength={40}
                 placeholder={t('kette_nfc_name')} onChange={e => setName(e.target.value)} />
          <select style={{ ...s.input, flex: '1 1 140px' }} value={gewaehlt} onChange={e => setOrt(e.target.value)}>
            {waehlbar.map(o => <option key={o.id} value={o.id}>{o.label}</option>)}
          </select>
          <button type="submit" style={{ ...s.btn, opacity: !name.trim() || !gewaehlt || laeuft ? 0.5 : 1 }}
                  disabled={!name.trim() || !gewaehlt || laeuft}>
            {t('kette_nfc_anlegen')}
          </button>
        </form>
        {fehler && <p style={{ ...s.hint, color: '#b3261e', margin: '8px 0 0' }}>{fehler}</p>}
        <p style={{ ...s.hint, margin: '12px 0 0' }}>{t('nfc_steps')}</p>

        {/* Nur wenn der Server sicher meldet, dass es ihn gibt. */}
        {einzel === true && (
            <div style={s.einzel}>
              <p style={{ ...s.hint, color: '#5f4b00', margin: '0 0 10px' }}>{t('kette_einzel_hinweis')}</p>
              <button type="button" style={s.gefahr} onClick={() => { setEinzelFehler(''); setFrage(true) }}>
                {t('kette_einzel_aus')}
              </button>
            </div>
        )}
        {einzelFertig && <p style={{ ...s.hint, color: '#1b6e3a', margin: '12px 0 0' }}>{t('kette_einzel_fertig')}</p>}
        {einzelFehler && <p style={{ ...s.hint, color: '#b3261e', margin: '8px 0 0' }}>{einzelFehler}</p>}

        {frage && (
            <EinzelDialog t={t} laeuft={einzelLaeuft} onJa={einzelAbschalten}
                          onNein={() => { if (!einzelLaeuft) setFrage(false) }} />
        )}
      </div>
  )
}

/**
 * Eigener Bestaetigungsdialog statt window.confirm: der Hinweis, dass
 * Aufkleber mit dem alten Link danach nicht mehr stempeln, soll gut lesbar
 * in der Sprache des Ladens dastehen. confirm() setzt je nach Browser den
 * Seitennamen davor, kennt kein RTL und wird in manchen App-Ansichten
 * (PWA, eingebettete Browser) gar nicht angezeigt.
 */
function EinzelDialog({ t, laeuft, onJa, onNein }) {
  const abbrechenRef = useRef(null)
  // onNein ist bei jedem Rendern neu; ueber die Ref bleibt der Tasten-Hoerer
  // einmal angemeldet und ruft trotzdem die aktuelle Fassung.
  const neinRef = useRef(onNein)
  useEffect(() => { neinRef.current = onNein })
  useEffect(() => {
    // Fokus auf "Abbrechen": ein versehentliches Enter schaltet nichts ab.
    abbrechenRef.current?.focus()
    const taste = e => { if (e.key === 'Escape') neinRef.current() }
    window.addEventListener('keydown', taste)
    return () => window.removeEventListener('keydown', taste)
  }, [])

  return (
      <div style={s.overlay} onClick={() => onNein()}>
        <div style={s.dialog} role="alertdialog" aria-modal="true"
             aria-labelledby="einzel-frage" aria-describedby="einzel-warnung"
             onClick={e => e.stopPropagation()}>
          <div id="einzel-frage" style={{ ...s.titel, marginBottom: 8 }}>{t('kette_einzel_frage')}</div>
          <p id="einzel-warnung" style={{ fontSize: 14, color: '#333', lineHeight: 1.5, margin: '0 0 18px' }}>
            {t('kette_einzel_warnung')}
          </p>
          <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', flexWrap: 'wrap' }}>
            <button ref={abbrechenRef} type="button" style={s.zweit} onClick={() => onNein()} disabled={laeuft}>
              {t('kette_einzel_abbrechen')}
            </button>
            <button type="button" style={{ ...s.gefahr, opacity: laeuft ? 0.5 : 1 }} onClick={onJa} disabled={laeuft}>
              {t('kette_einzel_ja')}
            </button>
          </div>
        </div>
      </div>
  )
}

const s = {
  card: { background: 'white', borderRadius: 12, padding: 20, boxShadow: '0 2px 8px rgba(0,0,0,0.06)' },
  titel: { fontSize: 15, fontWeight: 700, color: '#1a1a1a', marginBottom: 4 },
  hint: { fontSize: 12, color: '#888', margin: '0 0 12px', lineHeight: 1.5 },
  zeile: { padding: '10px 0', borderTop: '1px solid #f0f0f0' },
  kopf: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, marginBottom: 6, flexWrap: 'wrap' },
  name: { fontSize: 14, fontWeight: 600, color: '#1a1a1a' },
  ort: { fontSize: 12, color: '#888', marginInlineStart: 8 },
  input: { width: '100%', boxSizing: 'border-box', padding: '8px 10px', borderRadius: 8, border: '1.5px solid #e0e0e0', fontSize: 13, fontWeight: 400, background: 'white' },
  form: { display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 12, paddingTop: 12, borderTop: '1px solid #f0f0f0' },
  btn: { background: '#3C3489', color: 'white', border: 'none', borderRadius: 8, padding: '8px 14px', fontSize: 13, fontWeight: 600, cursor: 'pointer' },
  klein: { background: '#f3f1fa', color: '#3C3489', border: 'none', borderRadius: 6, padding: '4px 9px', fontSize: 12, fontWeight: 600, cursor: 'pointer' },
  einzel: { marginTop: 14, padding: 12, borderRadius: 8, background: '#fff8e1', border: '1px solid #f3dd8b' },
  gefahr: { background: '#b3261e', color: 'white', border: 'none', borderRadius: 8, padding: '8px 14px', fontSize: 13, fontWeight: 600, cursor: 'pointer' },
  zweit: { background: '#f3f1fa', color: '#3C3489', border: 'none', borderRadius: 8, padding: '8px 14px', fontSize: 13, fontWeight: 600, cursor: 'pointer' },
  overlay: { position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.45)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16, zIndex: 1000 },
  dialog: { background: 'white', borderRadius: 12, padding: 20, maxWidth: 420, width: '100%', boxSizing: 'border-box', boxShadow: '0 8px 30px rgba(0,0,0,0.2)' },
}
