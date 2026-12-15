import { useState } from 'react'
import api from '../api'
import { useLang } from '../LangContext'
import { BetragFeld } from './GuthabenTeile'
import { g } from './guthabenStil'
import { guthabenNeuLaden } from '../guthabenUebersicht'
import { absageText } from '../hooks/useGuthabenVorgang'
import { euroText, feldText, pruefeBetrag } from '../lib/guthabenBetrag'
import { LADENGRENZE_MAX, TAGESGRENZE_MAX, TAGESGRENZE_MIN } from '../lib/guthaben'
import { supportAusToken } from '../lib/supportZugang'

/**
 * Wie viel Guthaben am Tag hoechstens aufgeladen und als Gutschein verkauft
 * wird: je Geraet und fuer den ganzen Laden. stand: Antwort der Uebersicht.
 * Aelteres Backend ohne ein Feld: diese Grenze fehlt hier.
 */
export default function Tagesgrenze({ stand }) {
  const { t, lang } = useLang()
  // Backend: 409.
  const support = !!supportAusToken(localStorage.getItem('token'))
  const grenzen = [
    { feld: 'cents', cents: stand.tagesgrenzeCents, max: TAGESGRENZE_MAX, label: 'guth_tg_label' },
    { feld: 'ladenCents', cents: stand.tagesgrenzeLadenCents, max: LADENGRENZE_MAX, label: 'guth_tg_label_laden' },
  ].filter(x => Number.isSafeInteger(x.cents))
  if (grenzen.length === 0) return null
  return (
      <section style={s.card}>
        <h2 style={s.titel}>{t('guth_tg_title')}</h2>
        <p style={g.klein}>{t('guth_tg_text')}</p>
        {Number.isSafeInteger(stand.verkauftHeuteCents) && (
            <p style={g.klein}>{t('guth_tg_heute', { betrag: euroText(stand.verkauftHeuteCents, lang) })}</p>
        )}
        {support ? (
            <>
              {grenzen.map(x => <p key={x.feld} style={g.klein}>{t(x.label)}: <strong>{euroText(x.cents, lang)}</strong></p>)}
              <p style={{ ...g.klein, margin: 0 }}>{t('support_tagesgrenze_lesen')}</p>
            </>
        ) : (
            <div style={s.formulare}>{grenzen.map(x => <Grenze key={x.feld} {...x} />)}</div>
        )}
      </section>
  )
}

/** Eine Grenze mit eigenem Speichern: gesendet wird nur, was geaendert wurde. */
function Grenze({ feld, cents, max, label }) {
  const { t, lang } = useLang()
  // null = nicht angefasst, dann gilt der gespeicherte Wert.
  const [text, setText] = useState(null)
  const [laeuft, setLaeuft] = useState(false)
  const [meldung, setMeldung] = useState(null)
  const grenzen = { min: TAGESGRENZE_MIN, max }
  const wert = text ?? feldText(cents)
  const neu = pruefeBetrag(wert, grenzen).cents
  const zu = laeuft || neu === null || neu === cents

  async function speichern(e) {
    e.preventDefault()
    if (zu) return
    setLaeuft(true)
    setMeldung(null)
    const antwort = await api.put('/api/shop/guthaben/tagesgrenze', { [feld]: neu })
        .catch(err => ({ status: err.response?.status ?? 0, data: err.response?.data }))
    if (antwort.status === 200) {
      await guthabenNeuLaden()
      setText(null)
      setMeldung({ ok: true, text: t('guth_tg_gespeichert') })
    } else {
      setMeldung({ text: antwort.status === 0 || antwort.status >= 500 ? t('guth_tg_fehler') : absageText(antwort, t, lang) })
    }
    setLaeuft(false)
  }

  return (
      <form onSubmit={speichern} style={s.formular}>
        <BetragFeld id={`guth-grenze-${feld}`} label={t(label)} text={wert} disabled={laeuft} fokus={false}
                    onText={x => { setText(x); setMeldung(null) }} {...grenzen} />
        {meldung && <div style={meldung.ok ? g.vorschau : g.fehler} role={meldung.ok ? 'status' : 'alert'}>{meldung.text}</div>}
        <button type="submit" disabled={zu} style={{ ...g.haupt, marginBottom: 0, ...(zu ? { opacity: 0.5, cursor: 'default' } : {}) }}>
          {t(laeuft ? 'profil_saving' : 'profil_save')}
        </button>
      </form>
  )
}

const s = {
  card: { background: 'white', borderRadius: 12, padding: 20, marginTop: 24, boxShadow: '0 2px 8px rgba(0,0,0,0.06)' },
  titel: { fontSize: 16, fontWeight: 600, color: '#1a1a1a', margin: '0 0 6px' },
  formulare: { display: 'flex', flexWrap: 'wrap', gap: 20 },
  formular: { flex: '1 1 240px', maxWidth: 320 },
}
