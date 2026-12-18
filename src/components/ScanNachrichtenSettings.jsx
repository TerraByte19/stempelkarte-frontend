import { useEffect, useState } from 'react'
import api from '../api'
import { MOMENT_TEXTE, NACHRICHT_MAX, nachrichtenBody, nachrichtenFormular } from '../lib/anzeige'

const MOMENTE = ['noch2', 'noch1', 'voll', 'eingeloest']

/**
 * Nachrichten nach dem Scan (Stempelkarten): was am Scan-Display und auf dem
 * Handy des Kunden steht, wenn noch 2 / noch 1 Stempel fehlen, die Karte voll
 * ist oder die Praemie eingeloest wurde. Je Moment Ueberschrift und Text,
 * leer = Standardtext (steht als Placeholder da). Dazu der Schalter fuer
 * Konfetti und Sterne.
 *
 * Laedt den Stand selbst (GET /scan-nachrichten), speichert mit PUT. Ein
 * aelteres Backend kennt die Route nicht (404) - dann bleibt der Block weg,
 * ebenso bei moeglich = false (keine Stempelkarte).
 */
export default function ScanNachrichtenSettings({ cardId, t }) {
  const [moeglich, setMoeglich] = useState(false)
  const [form, setForm] = useState(null)
  const [busy, setBusy] = useState(false)
  // 'ok' | 'leer' (Standardtexte gedrueckt, noch nicht gespeichert) | Fehlertext
  const [status, setStatus] = useState(null)

  useEffect(() => {
    // Neue Karte = neuer Block (key im Editor), kein Zuruecksetzen noetig.
    let lebt = true
    api.get(`/api/shop/cards/${cardId}/scan-nachrichten`)
        .then(r => {
          if (!lebt) return
          if (!r.data || r.data.moeglich !== true) return
          setMoeglich(true)
          setForm(nachrichtenFormular(r.data))
        })
        .catch(() => {})
    return () => { lebt = false }
  }, [cardId])

  if (!moeglich || !form) return null

  async function speichern() {
    setBusy(true); setStatus(null)
    try {
      const r = await api.put(`/api/shop/cards/${cardId}/scan-nachrichten`, nachrichtenBody(form))
      if (r.data && typeof r.data === 'object') setForm(nachrichtenFormular(r.data))
      setStatus('ok')
      setTimeout(() => setStatus(s => (s === 'ok' ? null : s)), 2000)
    } catch (e) {
      setStatus(e.response?.data?.error || e.response?.data?.message || t('scan_msg_err'))
    } finally { setBusy(false) }
  }

  function standard() {
    const leer = { ...form }
    for (const m of MOMENTE) { leer[`${m}Titel`] = ''; leer[`${m}Text`] = '' }
    setForm(leer)
    setStatus('leer')
  }

  const feld = (name, max, placeholder) => (
      <input style={s.input} value={form[name]} maxLength={max} placeholder={placeholder}
             onChange={e => { setForm({ ...form, [name]: e.target.value }); if (status === 'ok') setStatus(null) }} />
  )

  return (
      <div style={s.card}>
        <div style={s.titel}>💬 {t('scan_msg_title')}</div>
        <p style={s.hint}>{t('scan_msg_hint')}</p>
        <div style={s.gruppen}>
          {MOMENTE.map(m => (
              <fieldset key={m} style={s.gruppe}>
                <legend style={s.legende}>{t(`scan_msg_${m}`)}</legend>
                <label style={s.label}>
                  <span>{t('scan_msg_titel')}</span>
                  {feld(`${m}Titel`, NACHRICHT_MAX.Titel, t(MOMENT_TEXTE[m].titel))}
                </label>
                <label style={s.label}>
                  <span>{t('scan_msg_text')}</span>
                  {feld(`${m}Text`, NACHRICHT_MAX.Text, t(MOMENT_TEXTE[m].text))}
                </label>
              </fieldset>
          ))}
        </div>
        <label style={s.schalterZeile}>
          <input type="checkbox" checked={form.feier} onChange={e => setForm({ ...form, feier: e.target.checked })} />
          <span>{t('scan_msg_feier')}</span>
        </label>
        <div style={s.fuss}>
          <button type="button" style={s.btn} onClick={speichern} disabled={busy}>{t('scan_msg_save')}</button>
          <button type="button" style={s.btnLeise} onClick={standard} disabled={busy}>{t('scan_msg_reset')}</button>
          {status === 'ok' && <span style={s.ok}>{t('scan_msg_saved')}</span>}
          {status === 'leer' && <span style={s.leise}>{t('scan_msg_reset_hint')}</span>}
          {status && status !== 'ok' && status !== 'leer' && <span style={s.err}>{status}</span>}
        </div>
      </div>
  )
}

const s = {
  card: { background: 'white', borderRadius: 12, padding: 20, boxShadow: '0 2px 8px rgba(0,0,0,0.06)' },
  titel: { fontSize: 15, fontWeight: 700, color: '#1a1a1a', marginBottom: 4 },
  hint: { fontSize: 12, color: '#888', margin: '0 0 12px', lineHeight: 1.5 },
  gruppen: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 12 },
  gruppe: { border: '1.5px solid #eee', borderRadius: 10, padding: '8px 12px 12px', margin: 0, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 8 },
  legende: { fontSize: 13, fontWeight: 700, color: '#1a1a1a', padding: '0 4px' },
  label: { display: 'flex', flexDirection: 'column', gap: 4, fontSize: 11, color: '#999', textTransform: 'uppercase', letterSpacing: 0.4 },
  input: { width: '100%', boxSizing: 'border-box', padding: '8px 10px', borderRadius: 8, border: '1.5px solid #e0e0e0', fontSize: 13, textTransform: 'none', letterSpacing: 0, color: '#1a1a1a' },
  schalterZeile: { display: 'flex', alignItems: 'center', gap: 8, fontSize: 14, fontWeight: 600, color: '#1a1a1a', marginTop: 12, cursor: 'pointer' },
  fuss: { display: 'flex', alignItems: 'center', gap: 10, marginTop: 12, flexWrap: 'wrap' },
  btn: { background: '#3C3489', color: 'white', border: 'none', borderRadius: 8, padding: '8px 14px', fontSize: 13, fontWeight: 600, cursor: 'pointer' },
  btnLeise: { background: 'white', color: '#3C3489', border: '1.5px solid #d6d3f0', borderRadius: 8, padding: '7px 13px', fontSize: 13, fontWeight: 600, cursor: 'pointer' },
  ok: { fontSize: 12, color: '#2d7a3e' },
  leise: { fontSize: 12, color: '#888' },
  err: { fontSize: 12, color: '#b23b3b' },
}
