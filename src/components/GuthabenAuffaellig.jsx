import { localeTag, useLang } from '../LangContext'
import { euroText } from '../lib/guthabenBetrag'
import { auffaelligeGeraete } from '../lib/guthaben'

/**
 * Ruecknahmen, neue Codes und gezeigte Karten der letzten sieben Tage je
 * Geraet. Nichts passiert oder aelteres Backend: kein Block.
 */
export default function GuthabenAuffaellig({ stand }) {
  const { t, lang } = useLang()
  const geraete = auffaelligeGeraete(stand)
  if (geraete.length === 0) return null
  const datum = new Date(`${stand.auffaelligAb}T00:00:00`).toLocaleDateString(localeTag(lang), { day: '2-digit', month: '2-digit', year: 'numeric' })
  return (
      <section style={s.card} aria-label={t('guth_auff_titel')}>
        <div style={s.titel}>{t('guth_auff_titel')}</div>
        <p style={s.hint}>{t('guth_auff_text', { datum })}</p>
        {geraete.map(x => (
            <div key={x.geraet} style={s.zeile}>
              <div style={s.name}>{x.geraet === 'Unbekannt' ? t('guth_auff_unbekannt') : x.geraet}</div>
              {x.teile.map(([was, n, cents]) => (
                  <div key={was} style={s.klein}>{t(`guth_auff_${was}`, { n, betrag: euroText(cents, lang) })}</div>
              ))}
            </div>
        ))}
      </section>
  )
}

const s = {
  card: { background: '#FFF8EC', border: '1px solid #f0d9b5', borderRadius: 12, padding: 20, marginBottom: 24 },
  titel: { fontSize: 16, fontWeight: 600, color: '#1a1a1a' },
  hint: { fontSize: 13, color: '#555', margin: '4px 0 10px', lineHeight: 1.5 },
  zeile: { borderTop: '1px solid #f0d9b5', padding: '10px 0' },
  name: { fontSize: 15, fontWeight: 600, color: '#1a1a1a', overflowWrap: 'anywhere' },
  klein: { fontSize: 14, color: '#444', marginTop: 2, lineHeight: 1.5 },
}
