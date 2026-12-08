import { useState } from 'react'
import api from '../api'
import { kopiere } from '../lib/geraet/kopieren'
import { darfNfcErneuern, nfcLinkErneuern, nfcNeuFehlerKey } from '../lib/nfcLink'

/**
 * NFC-Karte fuer die Theke: zeigt den Link, der auf den NFC-Chip geschrieben
 * wird. Der Link entsteht erst auf Knopfdruck (der Server legt dann den
 * Schluessel der Karte an) - wer NFC nicht nutzt, bekommt keinen.
 *
 * Kennt der Server den Weg noch nicht (aelterer Stand), sagt der Block das,
 * statt still nichts zu tun.
 *
 * Ist der Link nach aussen gelangt (jemand stempelt von zu Hause), erzeugt
 * "Neuen Link erzeugen" einen neuen Schluessel. Die Rueckfrage steht im Block
 * selbst statt in confirm(): sie muss erklaeren, dass danach die NFC-Karte neu
 * beschrieben werden muss, und das soll auch nach dem Klick sichtbar bleiben.
 */
export default function NfcSettings({ cardId, t }) {
  const [url, setUrl] = useState('')
  const [busy, setBusy] = useState(false)
  const [fehler, setFehler] = useState('')
  const [kopiert, setKopiert] = useState(false)
  // Rueckfrage offen / Erneuern laeuft / gerade erneuert (Hinweis bleibt stehen)
  const [frage, setFrage] = useState(false)
  const [erneuert, setErneuert] = useState(false)
  const darfErneuern = darfNfcErneuern(localStorage.getItem('token'))

  async function holen() {
    setBusy(true); setFehler('')
    try {
      const r = await api.get(`/api/shop/cards/${cardId}/nfc`)
      if (!r.data?.url) throw new Error('leer')
      setUrl(r.data.url)
    } catch {
      setFehler(t('nfc_err'))
    } finally { setBusy(false) }
  }

  async function erneuern() {
    setBusy(true); setFehler('')
    try {
      // Gleicht nach einem Fehler mit dem Server ab: url ist dann der
      // wirklich gueltige Link oder null (unbekannt, Feld leeren).
      const r = await nfcLinkErneuern(api, cardId, url)
      setUrl(r.url || '')
      setKopiert(false)
      if (r.erneuert) setErneuert(true)
      else setFehler(t(nfcNeuFehlerKey(r.art)))
    } finally {
      setBusy(false); setFrage(false)
    }
  }

  async function kopieren() {
    try {
      await kopiere(url)
      setKopiert(true)
      setTimeout(() => setKopiert(false), 2500)
    } catch {
      // Zwischenablage gesperrt: der Link steht im Feld und laesst sich markieren.
    }
  }

  return (
      <div style={s.card}>
        <div style={s.titel}>📶 {t('nfc_title')}</div>
        <p style={s.hint}>{t('nfc_hint')}</p>
        {!url && (
            <button type="button" style={s.btn} onClick={holen} disabled={busy}>
              {busy ? t('common_loading') : t('nfc_show')}
            </button>
        )}
        {url && (
            <>
              <input style={s.input} value={url} readOnly dir="ltr" onFocus={e => e.target.select()} />
              <div style={s.knoepfe}>
                <button type="button" style={s.btn} onClick={kopieren}>
                  {kopiert ? t('nfc_copied') : t('nfc_copy')}
                </button>
                {darfErneuern && !frage && (
                    <button type="button" style={s.btnLeise} disabled={busy}
                            onClick={() => { setFrage(true); setFehler(''); setErneuert(false) }}>
                      {t('nfc_neu')}
                    </button>
                )}
              </div>
              {frage && (
                  <div style={s.frage} role="alertdialog">
                    <p style={s.frageText}>{t('nfc_neu_frage')}</p>
                    <p style={{ ...s.hint, margin: '0 0 10px' }}>{t('nfc_neu_wann')}</p>
                    <div style={s.knoepfe}>
                      <button type="button" style={s.btnWarn} onClick={erneuern} disabled={busy}>
                        {busy ? t('common_loading') : t('nfc_neu_ja')}
                      </button>
                      <button type="button" style={s.btnLeise} onClick={() => setFrage(false)} disabled={busy}>
                        {t('nfc_neu_abbrechen')}
                      </button>
                    </div>
                  </div>
              )}
              {erneuert && (
                  <div style={s.erneuert} role="status">{t('nfc_neu_ok')}</div>
              )}
              <p style={{ ...s.hint, margin: '12px 0 0' }}>{t('nfc_steps')}</p>
            </>
        )}
        {fehler && <p style={{ ...s.hint, color: '#b3261e', margin: '8px 0 0' }}>{fehler}</p>}
      </div>
  )
}

const s = {
  card: { background: 'white', borderRadius: 12, padding: 20, boxShadow: '0 2px 8px rgba(0,0,0,0.06)' },
  titel: { fontSize: 15, fontWeight: 700, color: '#1a1a1a', marginBottom: 4 },
  hint: { fontSize: 12, color: '#888', margin: '0 0 12px', lineHeight: 1.5 },
  input: { width: '100%', boxSizing: 'border-box', padding: '8px 10px', borderRadius: 8, border: '1.5px solid #e0e0e0', fontSize: 13, fontWeight: 400, background: 'white' },
  btn: { background: '#3C3489', color: 'white', border: 'none', borderRadius: 8, padding: '8px 14px', fontSize: 13, fontWeight: 600, cursor: 'pointer' },
  btnLeise: { background: '#f3f1fa', color: '#3C3489', border: 'none', borderRadius: 8, padding: '8px 14px', fontSize: 13, fontWeight: 600, cursor: 'pointer' },
  btnWarn: { background: '#b3261e', color: 'white', border: 'none', borderRadius: 8, padding: '8px 14px', fontSize: 13, fontWeight: 600, cursor: 'pointer' },
  knoepfe: { display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 8 },
  frage: { marginTop: 12, padding: 12, borderRadius: 10, background: '#fdf3f2', border: '1.5px solid #f2c9c5' },
  frageText: { fontSize: 13, fontWeight: 600, color: '#1a1a1a', margin: '0 0 6px', lineHeight: 1.5 },
  erneuert: { marginTop: 12, padding: 12, borderRadius: 10, background: '#fff6e0', border: '1.5px solid #f0d58a', fontSize: 13, fontWeight: 600, color: '#5c4400', lineHeight: 1.5 },
}
