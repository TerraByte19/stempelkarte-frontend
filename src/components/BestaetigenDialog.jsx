import { useEffect, useRef } from 'react'

/**
 * Rueckfrage vor einer Aktion, die sich nicht zuruecknehmen laesst.
 * Gleiches Muster wie der EinzelDialog in NfcFilialen: eigener Dialog
 * statt window.confirm, weil confirm() je nach Browser den Seitennamen
 * davorsetzt, kein RTL kennt und in manchen App-Ansichten (PWA,
 * eingebettete Browser) gar nicht erscheint - auf dem Laden-Handy ist
 * Stampit meist als App installiert.
 *
 * Der Fokus steht auf "Abbrechen": ein versehentliches Enter oder ein
 * Barcode-Scanner, der "Enter" mitschickt, loest so nichts aus.
 */
export default function BestaetigenDialog({ id, titel, text, ja, nein, laeuft, onJa, onNein }) {
  const abbrechenRef = useRef(null)
  // onNein ist bei jedem Rendern neu; ueber die Ref bleibt der Tasten-Hoerer
  // einmal angemeldet und ruft trotzdem die aktuelle Fassung.
  const neinRef = useRef(onNein)
  useEffect(() => { neinRef.current = onNein })
  useEffect(() => {
    abbrechenRef.current?.focus()
    const taste = e => { if (e.key === 'Escape') neinRef.current() }
    window.addEventListener('keydown', taste)
    return () => window.removeEventListener('keydown', taste)
  }, [])

  return (
      <div style={s.overlay} onClick={() => { if (!laeuft) onNein() }}>
        <div style={s.dialog} role="alertdialog" aria-modal="true"
             aria-labelledby={`${id}-titel`} aria-describedby={`${id}-text`}
             onClick={e => e.stopPropagation()}>
          <div id={`${id}-titel`} style={s.titel}>{titel}</div>
          <p id={`${id}-text`} style={s.text}>{text}</p>
          <div style={s.knoepfe}>
            <button ref={abbrechenRef} type="button" style={s.zweit} onClick={() => onNein()} disabled={laeuft}>
              {nein}
            </button>
            <button type="button" style={{ ...s.gefahr, opacity: laeuft ? 0.5 : 1 }} onClick={onJa} disabled={laeuft}>
              {ja}
            </button>
          </div>
        </div>
      </div>
  )
}

const s = {
  overlay: { position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.45)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16, zIndex: 1000 },
  dialog: { background: 'white', borderRadius: 14, padding: 22, maxWidth: 420, width: '100%', boxSizing: 'border-box', boxShadow: '0 8px 30px rgba(0,0,0,0.2)', textAlign: 'start' },
  titel: { fontSize: 18, fontWeight: 700, color: '#1a1a1a', marginBottom: 8 },
  text: { fontSize: 15, color: '#333', lineHeight: 1.5, margin: '0 0 20px' },
  // Grosse Knoepfe: im Laden wird mit dem Daumen getippt.
  knoepfe: { display: 'flex', gap: 10, flexWrap: 'wrap' },
  zweit: { flex: '1 1 140px', background: '#f3f1fa', color: '#3C3489', border: 'none', borderRadius: 10, padding: '12px 14px', fontSize: 15, fontWeight: 600, cursor: 'pointer' },
  gefahr: { flex: '1 1 140px', background: '#b3261e', color: 'white', border: 'none', borderRadius: 10, padding: '12px 14px', fontSize: 15, fontWeight: 600, cursor: 'pointer' },
}
