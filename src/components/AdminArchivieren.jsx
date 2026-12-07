import { useEffect, useRef } from 'react'
import { archivPunkte } from '../lib/adminArchiv'

/**
 * Rueckfrage vor "Archivieren" im Admin-Panel.
 *
 * Eigener Dialog statt confirm()/alert(): die Folgen stehen als Liste da,
 * und klappt es nicht, steht der Fehler direkt im Dialog statt in einem
 * alert(), das man wegklickt und dann nicht mehr nachlesen kann.
 *
 * Das Admin-Panel ist nur deutsch (nur der Betreiber sieht es), deshalb
 * stehen die Texte hier direkt und nicht in i18n.js.
 *
 * Die Anfrage selbst macht Admin.jsx (dieselbe wie "Zurueckholen");
 * hier kommen nur laeuft und fehler an.
 */
export default function AdminArchivieren({ shop, laeuft, fehler, onJa, onSchliessen }) {
  const abbrechenRef = useRef(null)

  // Escape schliesst, aber nicht waehrend die Anfrage laeuft.
  const schliessenRef = useRef(null)
  useEffect(() => { schliessenRef.current = () => { if (!laeuft) onSchliessen() } })
  useEffect(() => {
    abbrechenRef.current?.focus()
    const taste = e => { if (e.key === 'Escape') schliessenRef.current() }
    window.addEventListener('keydown', taste)
    return () => window.removeEventListener('keydown', taste)
  }, [])

  return (
      <div style={s.overlay} onClick={() => schliessenRef.current()}>
        <div style={s.dialog} role="alertdialog" aria-modal="true"
             aria-labelledby="archiv-titel" aria-describedby="archiv-text"
             onClick={e => e.stopPropagation()}>
          <div id="archiv-titel" style={s.titel}>Laden „{shop.name}“ archivieren?</div>
          <ul id="archiv-text" style={s.liste}>
            {archivPunkte().map(p => <li key={p}>{p}</li>)}
          </ul>

          {fehler && <p role="alert" style={s.fehler}>{fehler}</p>}

          <div style={s.knoepfe}>
            <button ref={abbrechenRef} type="button" style={s.zweit}
                    onClick={() => schliessenRef.current()} disabled={laeuft}>
              Abbrechen
            </button>
            <button type="button" style={{ ...s.haupt, opacity: laeuft ? 0.5 : 1 }}
                    onClick={onJa} disabled={laeuft}>
              {laeuft ? 'Archiviere …' : 'Archivieren'}
            </button>
          </div>
        </div>
      </div>
  )
}

const s = {
  overlay: { position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.45)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16, zIndex: 1000, overflowY: 'auto' },
  dialog: { background: 'white', borderRadius: 12, padding: 20, maxWidth: 460, width: '100%', boxSizing: 'border-box', boxShadow: '0 8px 30px rgba(0,0,0,0.2)', maxHeight: 'calc(100dvh - 32px)', overflowY: 'auto' },
  titel: { fontSize: 17, fontWeight: 700, color: '#1a1a1a', marginBottom: 10, overflowWrap: 'anywhere' },
  liste: { fontSize: 14, color: '#333', lineHeight: 1.5, margin: '0 0 10px', paddingInlineStart: 20 },
  fehler: { color: '#b3261e', fontSize: 13, margin: '10px 0 0' },
  knoepfe: { display: 'flex', gap: 8, justifyContent: 'flex-end', flexWrap: 'wrap', marginTop: 16 },
  haupt: { background: '#3C3489', color: 'white', border: 'none', borderRadius: 8, padding: '8px 14px', fontSize: 13, fontWeight: 600, cursor: 'pointer' },
  zweit: { background: '#f3f1fa', color: '#3C3489', border: 'none', borderRadius: 8, padding: '8px 14px', fontSize: 13, fontWeight: 600, cursor: 'pointer' },
}
