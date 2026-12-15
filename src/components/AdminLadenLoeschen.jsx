import { useEffect, useRef, useState } from 'react'
import useDialogFokus from '../hooks/useDialogFokus'
import { aboLaeuftNoch, guthabenBestaetigt, loeschenFreigegeben } from '../lib/ladenLoeschen'
import { euroText } from '../lib/guthabenBetrag'

/**
 * Bestaetigung fuer "Laden löschen" im Admin-Panel.
 *
 * Eigener Dialog statt confirm(): er sagt, WAS weg ist, nennt den Laden und
 * verlangt, dass der Name (oder die ID) abgetippt wird. Zwei confirm()-Klicks
 * waren mit Enter-Enter in einer Sekunde erledigt.
 *
 * Das Admin-Panel ist nur deutsch (nur der Betreiber sieht es), deshalb
 * stehen die Texte hier direkt und nicht in i18n.js.
 *
 * onGeloescht: nach erfolgreicher Loeschung (Liste neu laden).
 * onSchliessen: Abbrechen, Escape, Klick daneben.
 */
export default function AdminLadenLoeschen({ shop, baseUrl, onGeloescht, onSchliessen }) {
  const [eingabe, setEingabe] = useState('')
  const [betrag, setBetrag] = useState('')
  // Offenes Guthaben der Kunden. Hat sich der Betrag seit dem Laden der Liste
  // geaendert, schickt der Server den neuen mit.
  const [offenCents, setOffenCents] = useState(shop.guthabenOffenCents ?? 0)
  const [laeuft, setLaeuft] = useState(false)
  const [fehler, setFehler] = useState('')
  const eingabeRef = useRef(null)

  // Schliessen geht nicht, waehrend die Anfrage laeuft (Escape, Klick daneben,
  // Abbrechen). Fokus-Falle, Scroll-Sperre, Fokus zurueck: useDialogFokus.
  const schliessenRef = useRef(null)
  useEffect(() => { schliessenRef.current = () => { if (!laeuft) onSchliessen() } })
  const dialogRef = useDialogFokus({ startRef: eingabeRef, onEscape: () => schliessenRef.current() })

  const frei = loeschenFreigegeben(eingabe, shop) && guthabenBestaetigt(betrag, offenCents) && !laeuft
  const abo = aboLaeuftNoch(shop)

  async function loeschen(e) {
    e.preventDefault()
    if (!frei) return
    setLaeuft(true)
    setFehler('')
    try {
      const bestaetigt = offenCents > 0 ? `?offenesGuthabenCents=${offenCents}` : ''
      const res = await fetch(`${baseUrl}/api/admin/shops/${encodeURIComponent(shop.id)}${bestaetigt}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${sessionStorage.getItem('adminToken')}` },
      })
      if (res.ok) {
        onGeloescht()
        return
      }
      const data = await res.json().catch(() => ({}))
      if (Number.isSafeInteger(data.guthabenOffenCents) && data.guthabenOffenCents !== offenCents) {
        setOffenCents(data.guthabenOffenCents)
        setBetrag('')
      }
      setFehler('Löschen hat nicht geklappt: ' + (data.error || data.message || `Fehler ${res.status}`))
    } catch {
      setFehler('Löschen hat nicht geklappt. Keine Verbindung zum Server.')
    }
    setLaeuft(false)
  }

  return (
      <div style={s.overlay} onClick={() => schliessenRef.current()}>
        <form ref={dialogRef} tabIndex={-1} style={s.dialog} role="alertdialog" aria-modal="true"
              aria-labelledby="loeschen-titel" aria-describedby="loeschen-text"
              onClick={e => e.stopPropagation()} onSubmit={loeschen}>
          <div id="loeschen-titel" style={s.titel}>Laden „{shop.name}“ löschen?</div>

          <div id="loeschen-text" style={s.text}>
            <p style={s.absatz}>Das löscht den Laden für immer. Weg sind dann:</p>
            <ul style={s.liste}>
              <li>das Konto des Ladens mit allen Logins, Scannern und Filialen</li>
              <li>alle Karten und Kundenkarten{shop.customerCount ? ` (${shop.customerCount} Kunden)` : ''}</li>
              <li>alle Stempel, Punkte, Prämien und Scans</li>
              <li>Kampagnen, Newsletter und Auto-Nachrichten</li>
              <li>alle Bilder (Logo, Kartenbilder)</li>
            </ul>
            <p style={s.absatz}>
              Kunden, die bei keinem anderen Laden eine Karte haben, werden auch gelöscht.
              Zahlungsbelege bleiben gespeichert (Aufbewahrungspflicht).
            </p>
            <p style={{ ...s.absatz, fontWeight: 700 }}>Das kann man nicht rückgängig machen.</p>
          </div>

          <div style={abo ? s.warnung : s.hinweis}>
            {abo
                ? <><b>Achtung: Für diesen Laden läuft eine Lastschrift.</b> Das Abo bei Stripe wird
                    nicht gekündigt. Erst in Stripe kündigen, sonst wird weiter abgebucht.</>
                : <>Ein Abo bei Stripe wird beim Löschen nicht gekündigt. Falls es eins gibt, dort selbst kündigen.</>}
            {shop.stripeCustomerId && (
                <> <a href={`https://dashboard.stripe.com/customers/${encodeURIComponent(shop.stripeCustomerId)}`}
                      target="_blank" rel="noopener noreferrer" style={s.link}>In Stripe öffnen</a></>
            )}
          </div>

          {offenCents > 0 && (
              <div style={s.warnung}>
                <b>Kunden haben hier noch {euroText(offenCents)} Guthaben.</b> Das Geld schuldet ihnen der
                Laden. Nach dem Löschen kann es niemand mehr einlösen oder nachsehen.
                <label style={{ ...s.label, margin: '10px 0 6px', color: '#7a1f17' }} htmlFor="loeschen-guthaben">
                  Zum Bestätigen den offenen Betrag eintippen:
                </label>
                <input id="loeschen-guthaben" style={s.input} value={betrag} inputMode="decimal"
                       onChange={e => setBetrag(e.target.value)} disabled={laeuft} autoComplete="off" />
              </div>
          )}

          <label style={s.label} htmlFor="loeschen-eingabe">
            Zum Bestätigen den Namen des Ladens eintippen: <b>{shop.name || shop.id}</b>
          </label>
          <input id="loeschen-eingabe" ref={eingabeRef} style={s.input} value={eingabe}
                 onChange={e => setEingabe(e.target.value)} disabled={laeuft}
                 autoComplete="off" autoCorrect="off" autoCapitalize="off" spellCheck={false}
                 placeholder={shop.name || String(shop.id)} />
          <div style={s.klein}>Die Laden-ID geht auch: {shop.id}</div>

          {fehler && <p role="alert" style={s.fehler}>{fehler}</p>}

          <div style={s.knoepfe}>
            <button type="button" style={s.zweit} onClick={() => schliessenRef.current()} disabled={laeuft}>
              Abbrechen
            </button>
            <button type="submit" disabled={!frei}
                    style={{ ...s.gefahr, opacity: frei ? 1 : 0.45, cursor: frei ? 'pointer' : 'not-allowed' }}>
              {laeuft ? 'Wird gelöscht …' : 'Endgültig löschen'}
            </button>
          </div>
        </form>
      </div>
  )
}

const s = {
  overlay: { position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.45)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16, zIndex: 1000, overflowY: 'auto' },
  dialog: { outline: 'none', background: 'white', borderRadius: 12, padding: 20, maxWidth: 460, width: '100%', boxSizing: 'border-box', boxShadow: '0 8px 30px rgba(0,0,0,0.2)', maxHeight: 'calc(100dvh - 32px)', overflowY: 'auto' },
  titel: { fontSize: 17, fontWeight: 700, color: '#1a1a1a', marginBottom: 10, overflowWrap: 'anywhere' },
  text: { fontSize: 14, color: '#333', lineHeight: 1.5 },
  absatz: { margin: '0 0 8px' },
  liste: { margin: '0 0 10px', paddingInlineStart: 20 },
  warnung: { fontSize: 13, lineHeight: 1.5, color: '#7a1f17', background: '#fce8e6', border: '1px solid #f5c6c2', borderRadius: 8, padding: '10px 12px', margin: '4px 0 14px' },
  hinweis: { fontSize: 13, lineHeight: 1.5, color: '#5c4a00', background: '#fff8e1', border: '1px solid #f3dd8b', borderRadius: 8, padding: '10px 12px', margin: '4px 0 14px' },
  link: { color: '#3C3489', fontWeight: 600 },
  label: { display: 'block', fontSize: 13, color: '#444', marginBottom: 6, overflowWrap: 'anywhere' },
  input: { width: '100%', boxSizing: 'border-box', padding: '9px 12px', borderRadius: 8, border: '1.5px solid #e0e0e0', fontSize: 14 },
  klein: { fontSize: 12, color: '#888', marginTop: 4, overflowWrap: 'anywhere' },
  fehler: { color: '#b3261e', fontSize: 13, margin: '10px 0 0' },
  knoepfe: { display: 'flex', gap: 8, justifyContent: 'flex-end', flexWrap: 'wrap', marginTop: 16 },
  gefahr: { background: '#b3261e', color: 'white', border: 'none', borderRadius: 8, padding: '8px 14px', fontSize: 13, fontWeight: 600 },
  zweit: { background: '#f3f1fa', color: '#3C3489', border: 'none', borderRadius: 8, padding: '8px 14px', fontSize: 13, fontWeight: 600, cursor: 'pointer' },
}
