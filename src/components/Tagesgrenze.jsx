import { useState } from 'react'
import api from '../api'
import { useLang } from '../LangContext'
import { BetragFeld } from './GuthabenTeile'
import { g } from './guthabenStil'
import { guthabenNeuLaden } from '../guthabenUebersicht'
import { absageText } from '../hooks/useGuthabenVorgang'
import { euroText, feldText, pruefeBetrag } from '../lib/guthabenBetrag'
import { TAGESGRENZE_MAX, TAGESGRENZE_MIN } from '../lib/guthaben'
import { supportAusToken } from '../lib/supportZugang'

/**
 * So viel darf ein Geraet am Tag hoechstens aufladen und als Gutschein
 * verkaufen. cents: gespeicherter Wert aus der Uebersicht. Aelteres Backend
 * ohne das Feld: die Seite Guthaben zeigt den Block nicht.
 */
export default function Tagesgrenze({ cents }) {
  const { t, lang } = useLang()
  // null = nicht angefasst, dann gilt der gespeicherte Wert.
  const [text, setText] = useState(null)
  const [laeuft, setLaeuft] = useState(false)
  const [meldung, setMeldung] = useState(null)
  const grenzen = { min: TAGESGRENZE_MIN, max: TAGESGRENZE_MAX }
  const wert = text ?? feldText(cents)
  const neu = pruefeBetrag(wert, grenzen).cents
  const zu = laeuft || neu === null || neu === cents

  async function speichern(e) {
    e.preventDefault()
    if (zu) return
    setLaeuft(true)
    setMeldung(null)
    const antwort = await api.put('/api/shop/guthaben/tagesgrenze', { cents: neu })
        .catch(err => ({ status: err.response?.status ?? 0, data: err.response?.data }))
    if (antwort.status === 200) {
      await guthabenNeuLaden()
      setText(null)
      setMeldung({ ok: true, text: t('guth_tg_gespeichert') })
    } else {
      setMeldung({ text: antwort.status === 0 || antwort.status >= 500 ? t('guth_tg_fehler') : absageText(antwort, t) })
    }
    setLaeuft(false)
  }

  // Backend: 409.
  const support = !!supportAusToken(localStorage.getItem('token'))
  return (
      <section style={s.card}>
        <h2 style={s.titel}>{t('guth_tg_title')}</h2>
        <p style={g.klein}>{t('guth_tg_text')}</p>
        {support ? (
            <p style={{ ...g.klein, margin: 0 }}><strong>{euroText(cents, lang)}</strong><br />{t('support_tagesgrenze_lesen')}</p>
        ) : (
            <form onSubmit={speichern} style={{ maxWidth: 320 }}>
              <BetragFeld id="guth-tagesgrenze" label={t('guth_tg_label')} text={wert} disabled={laeuft} fokus={false}
                          onText={x => { setText(x); setMeldung(null) }} {...grenzen} />
              {meldung && <div style={meldung.ok ? g.vorschau : g.fehler} role={meldung.ok ? 'status' : 'alert'}>{meldung.text}</div>}
              <button type="submit" disabled={zu} style={{ ...g.haupt, marginBottom: 0, ...(zu ? { opacity: 0.5, cursor: 'default' } : {}) }}>
                {t(laeuft ? 'profil_saving' : 'profil_save')}
              </button>
            </form>
        )}
      </section>
  )
}

const s = {
  card: { background: 'white', borderRadius: 12, padding: 20, marginTop: 24, boxShadow: '0 2px 8px rgba(0,0,0,0.06)' },
  titel: { fontSize: 16, fontWeight: 600, color: '#1a1a1a', margin: '0 0 6px' },
}
