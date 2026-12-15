import { Link } from 'react-router-dom'
import { useLang } from '../LangContext'
import { useGuthaben } from '../guthabenUebersicht'
import { euroText } from '../lib/guthabenBetrag'

/**
 * Offenes Guthaben: so viel schuldet der Laden seinen Kunden noch. Fuer das
 * Dashboard mit Link auf die Seite Guthaben, dort selbst ohne (link=false).
 */
export default function GuthabenSection({ link = true }) {
  const { t, lang } = useLang()
  const u = useGuthaben({ frisch: true })
  if (!u) return null
  const euro = cents => euroText(cents ?? 0, lang)
  const zahlen = [
    ['guth_karten', u.karten ?? 0],
    // Aufladungen plus verkaufte Gutscheine. Aelteres Backend kennt nur die Aufladungen.
    Number.isInteger(u.verkauftMonatCents)
        ? ['guth_monat_verkauft', euro(u.verkauftMonatCents)]
        : ['guth_monat_auf', euro(u.aufgeladenMonatCents)],
    ['guth_monat_ab', euro(u.abgebuchtMonatCents)],
  ]
  return (
      <section style={s.card} aria-label={t('guth_offen')}>
        <div style={s.titel}>{t('guth_offen')}</div>
        <div style={s.gross}>{euro(u.offenCents)}</div>
        <p style={s.hint}>
          {t('guth_offen_hint')}
          {u.gutscheineOffen > 0 && <> {t('guth_offen_gutscheine', { betrag: euro(u.gutscheineOffenCents), n: u.gutscheineOffen })}</>}
        </p>
        {u.aktiv !== true && <p style={s.aus}>{t('guth_aus')}</p>}
        <dl style={s.reihe}>
          {zahlen.map(([key, wert]) => (
              <div key={key} style={s.kachel}>
                <dt style={s.name}>{t(key)}</dt>
                <dd style={s.zahl}>{wert}</dd>
              </div>
          ))}
        </dl>
        {link && <Link to="/guthaben" style={s.link}>{t('guth_alles')}</Link>}
      </section>
  )
}

const s = {
  card: { background: 'white', borderRadius: 12, padding: 24, marginBottom: 24, boxShadow: '0 2px 8px rgba(0,0,0,0.06)' },
  titel: { fontSize: 16, fontWeight: 600, color: '#1a1a1a' },
  gross: { fontFamily: 'var(--sk-display)', fontSize: 34, fontWeight: 600, color: '#3C3489', lineHeight: 1.2, margin: '4px 0', fontVariantNumeric: 'tabular-nums' },
  hint: { fontSize: 13, color: '#666', margin: '0 0 14px', lineHeight: 1.5 },
  aus: { fontSize: 13, color: '#8a4b00', background: '#FFF4E5', borderRadius: 8, padding: '8px 12px', margin: '0 0 14px', lineHeight: 1.5 },
  reihe: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: 10, margin: 0 },
  kachel: { display: 'flex', flexDirection: 'column', gap: 2, padding: '12px 14px', borderRadius: 10, background: '#f7f7fb' },
  zahl: { fontSize: 18, fontWeight: 700, color: '#1a1a1a', margin: 0, fontVariantNumeric: 'tabular-nums' },
  name: { fontSize: 12, fontWeight: 600, color: '#666' },
  link: { display: 'inline-block', marginTop: 14, fontSize: 14, fontWeight: 600, color: '#3C3489' },
}
