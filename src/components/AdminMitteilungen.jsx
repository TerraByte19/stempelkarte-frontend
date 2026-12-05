import { useEffect, useState } from 'react'
import { alsInstant, zeitraumStatus } from '../lib/mitteilungen'
import { zeitpunkt } from '../lib/betreiberHinweise'

const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8080'
const TEXT_MAX = 1000

const STATUS = {
  AKTIV: { text: 'sichtbar', farbe: '#2C5F2E', grund: '#EAF3EA' },
  GEPLANT: { text: 'geplant', farbe: '#3C3489', grund: '#EEF2FF' },
  VORBEI: { text: 'abgelaufen', farbe: '#6B6678', grund: '#F3F1FA' },
}

/**
 * Admin: Mitteilungen an die Laeden (Wartung, Info). Erscheinen als Balken
 * oben im Dashboard des Ladens (MitteilungBalken). Die AGB versprechen,
 * geplante Wartung vorher im Konto anzukuendigen - hier wird sie angelegt.
 *
 * Wie der Rest des Admin-Panels nur auf Deutsch. Der Text geht genau so an
 * die Laeden (eine Sprache) und wird dort nur als Text gesetzt.
 *
 * @param shops      Laeden aus /api/admin/shops (fuer "an einen Laden")
 * @param onAbmelden bei 401 (Admin-Token abgelaufen)
 */
export default function AdminMitteilungen({ shops, onAbmelden }) {
  const [liste, setListe] = useState([])
  const [fehler, setFehler] = useState('')
  const [meldung, setMeldung] = useState('')
  const [sendet, setSendet] = useState(false)
  const [art, setArt] = useState('WARTUNG')
  const [shopId, setShopId] = useState('')
  const [von, setVon] = useState('')
  const [bis, setBis] = useState('')
  const [text, setText] = useState('')

  function kopf(json) {
    const h = { 'Authorization': `Bearer ${sessionStorage.getItem('adminToken')}` }
    if (json) h['Content-Type'] = 'application/json'
    return h
  }

  // Zustand nur in den Promise-Rueckrufen setzen: laden() laeuft auch im
  // Effekt beim ersten Anzeigen (react-hooks/set-state-in-effect).
  function laden() {
    return fetch(`${BASE_URL}/api/admin/mitteilungen`, { headers: kopf(false) })
        .then(async res => {
          if (res.status === 401) { onAbmelden?.(); return }
          if (res.status === 404) { setFehler('Das Backend kennt Mitteilungen noch nicht (Deploy läuft?).'); return }
          if (!res.ok) { setFehler('Mitteilungen konnten nicht geladen werden.'); return }
          const data = await res.json()
          setListe(Array.isArray(data?.mitteilungen) ? data.mitteilungen.filter(m => m && m.id) : [])
          setFehler('')
        })
        .catch(() => setFehler('Mitteilungen konnten nicht geladen werden.'))
  }

  useEffect(() => { laden() }, [])  // eslint-disable-line react-hooks/exhaustive-deps

  async function anlegen() {
    setMeldung('')
    if (!text.trim()) { setFehler('Bitte einen Text eingeben.'); return }
    const bisIso = alsInstant(bis)
    if (!bisIso) { setFehler('Bitte „sichtbar bis“ angeben.'); return }
    setSendet(true)
    try {
      const res = await fetch(`${BASE_URL}/api/admin/mitteilungen`, {
        method: 'POST',
        headers: kopf(true),
        body: JSON.stringify({ text, art, von: alsInstant(von), bis: bisIso, shopId: shopId || null }),
      })
      if (res.status === 401) { onAbmelden?.(); return }
      const data = await res.json().catch(() => ({}))
      if (!res.ok) { setFehler(data.error || 'Anlegen fehlgeschlagen.'); return }
      setText('')
      setVon('')
      setBis('')
      setFehler('')
      setMeldung(shopId ? `Angelegt für ${data.shopName || 'den Laden'}.` : 'Angelegt für alle Läden.')
      laden()
    } catch {
      setFehler('Anlegen fehlgeschlagen.')
    } finally {
      setSendet(false)
    }
  }

  async function loeschen(m) {
    if (!window.confirm('Diese Mitteilung löschen? Sie verschwindet sofort aus allen Dashboards.')) return
    try {
      const res = await fetch(`${BASE_URL}/api/admin/mitteilungen/${encodeURIComponent(m.id)}`, {
        method: 'DELETE', headers: kopf(false),
      })
      if (res.status === 401) { onAbmelden?.(); return }
      if (!res.ok && res.status !== 404) { setFehler('Löschen fehlgeschlagen.'); return }
      setListe(l => l.filter(x => x.id !== m.id))
      setFehler('')
    } catch {
      setFehler('Löschen fehlgeschlagen.')
    }
  }

  const sortiert = [...(shops || [])].sort((a, b) => (a.name || '').localeCompare(b.name || '', 'de'))

  return (
      <div style={s.kasten}>
        <div style={s.titel}>Mitteilungen an die Läden</div>
        <div style={s.unter}>
          Erscheint als schließbarer Balken oben im Dashboard. Geplante Wartung laut AGB vorher hier ankündigen.
          Der Text geht genau so raus (eine Sprache). Zeiten gelten als deutsche Zeit (Berlin), wie in der Liste.
        </div>

        <div style={s.reihe}>
          <label style={s.feld}>
            <span style={s.label}>Art</span>
            <select style={s.input} value={art} onChange={e => setArt(e.target.value)}>
              <option value="WARTUNG">Wartung</option>
              <option value="INFO">Info</option>
            </select>
          </label>
          <label style={{ ...s.feld, flex: '2 1 220px' }}>
            <span style={s.label}>Für</span>
            <select style={s.input} value={shopId} onChange={e => setShopId(e.target.value)}>
              <option value="">Alle Läden</option>
              {sortiert.map(x => <option key={x.id} value={x.id}>{x.name || x.id}</option>)}
            </select>
          </label>
          <label style={s.feld}>
            <span style={s.label}>Sichtbar von, Berlin (leer = sofort)</span>
            <input style={s.input} type="datetime-local" value={von} onChange={e => setVon(e.target.value)} />
          </label>
          <label style={s.feld}>
            <span style={s.label}>Sichtbar bis, Berlin</span>
            <input style={s.input} type="datetime-local" value={bis} onChange={e => setBis(e.target.value)} />
          </label>
        </div>
        <label style={{ ...s.feld, marginTop: 10 }}>
          <span style={s.label}>Text ({text.length}/{TEXT_MAX})</span>
          <textarea style={{ ...s.input, minHeight: 80, resize: 'vertical' }} maxLength={TEXT_MAX} value={text}
                    onChange={e => setText(e.target.value)}
                    placeholder="z. B. Am 10.12. von 22 bis 23 Uhr ist Stampit wegen Wartung kurz nicht erreichbar. Die Wallet-Karten deiner Kunden funktionieren weiter." />
        </label>
        <div style={{ display: 'flex', gap: 12, alignItems: 'center', marginTop: 10, flexWrap: 'wrap' }}>
          <button style={{ ...s.btn, opacity: sendet ? 0.6 : 1 }} disabled={sendet} onClick={anlegen}>
            {sendet ? 'Wird angelegt...' : 'Mitteilung anlegen'}
          </button>
          {meldung && <span style={{ fontSize: 13, color: '#2C5F2E' }}>{meldung}</span>}
        </div>
        {fehler && <div style={s.fehler} role="alert">{fehler}</div>}

        <div style={{ marginTop: 16 }}>
          {liste.length === 0 && !fehler && <div style={{ fontSize: 13, color: '#9A94A8' }}>Noch keine Mitteilungen</div>}
          {liste.map(m => {
            const st = STATUS[zeitraumStatus(m)]
            return (
                <div key={m.id} style={{ ...s.zeile, opacity: st === STATUS.VORBEI ? 0.6 : 1 }}>
                  <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'baseline' }}>
                    <span style={{ ...s.schild, color: st.farbe, background: st.grund }}>{st.text}</span>
                    <span style={{ fontWeight: 700 }}>{m.art === 'WARTUNG' ? 'Wartung' : 'Info'}</span>
                    <span>{m.shopId ? (m.shopName || m.shopId) : 'Alle Läden'}</span>
                    <span style={{ color: '#9A94A8' }}>{zeitpunkt(m.sichtbarVon)} bis {zeitpunkt(m.sichtbarBis)}</span>
                    <button onClick={() => loeschen(m)} style={s.loeschen}>Löschen</button>
                  </div>
                  <div style={{ color: '#6B6678', marginTop: 4, whiteSpace: 'pre-line', overflowWrap: 'anywhere' }}>{m.text}</div>
                </div>
            )
          })}
        </div>
      </div>
  )
}

const s = {
  kasten: { background: '#FFFFFF', border: '1px solid #DDD9EE', borderRadius: 12, padding: '16px 18px', marginBottom: 20 },
  titel: { fontWeight: 700, marginBottom: 4 },
  unter: { fontSize: 13, color: '#6B6678', marginBottom: 12 },
  reihe: { display: 'flex', gap: 10, flexWrap: 'wrap' },
  feld: { display: 'flex', flexDirection: 'column', gap: 4, flex: '1 1 160px' },
  label: { fontSize: 12, color: '#6B6678', fontWeight: 600 },
  input: { padding: '8px 10px', borderRadius: 8, border: '1px solid #DDD9EE', fontSize: 14, fontFamily: 'inherit', boxSizing: 'border-box' },
  btn: { background: '#3C3489', color: 'white', border: 'none', borderRadius: 8, padding: '9px 16px', fontSize: 14, fontWeight: 600, cursor: 'pointer' },
  fehler: { fontSize: 13, color: '#A32015', marginTop: 8 },
  zeile: { padding: '10px 0', borderTop: '1px solid rgba(0,0,0,0.06)', fontSize: 13 },
  schild: { fontSize: 11, fontWeight: 700, padding: '2px 8px', borderRadius: 6 },
  loeschen: { marginLeft: 'auto', fontSize: 12, padding: '3px 10px', borderRadius: 6, cursor: 'pointer', border: '1px solid #E8B4AC', background: '#FDECEA', color: '#A32015' },
}
