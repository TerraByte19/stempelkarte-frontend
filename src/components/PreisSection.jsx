import { useLang } from '../LangContext'
import { useTarif } from '../tarif'
import { preisZeile } from '../lib/preis'

/**
 * Profil: was der Laden im Monat zahlt und warum. Gerechnet wird im
 * Backend; solange der Stand fehlt, steht hier nichts.
 */
export default function PreisSection() {
  const { t, lang } = useLang()
  const zeile = preisZeile(useTarif())
  if (!zeile) return null
  const datum = zeile.hoeherAb
      ? new Date(zeile.hoeherAb + 'T12:00:00').toLocaleDateString(lang === 'de' ? 'de-DE' : lang)
      : null
  const stufe = zeile.art === 'KLEIN' || zeile.art === 'GROSS'
  return (
      <div style={s.card}>
        <h2 style={s.title}>{t('preis_title')}</h2>
        {zeile.betrag ? (
            <>
              <div style={s.betrag}>{t('preis_monat', { betrag: zeile.betrag })}</div>
              <div style={s.klein}>{t('preis_mwst')}</div>
            </>
        ) : (
            <>
              <p style={s.text}>{t('preis_anfrage')}</p>
              <a href="mailto:info@stampit-app.de" style={s.knopf}>{t('preis_anfrage_knopf')}</a>
            </>
        )}
        {zeile.art === 'FEST' && <p style={s.text}>{t('preis_fest')}</p>}
        {zeile.art === 'FILIALEN' && <p style={s.text}>{t('preis_filialen', { weitere: zeile.weitere })}</p>}
        {stufe && (
            <>
              <div style={s.balkenAussen} role="img"
                   aria-label={t('preis_karten', { karten: zeile.karten, grenze: zeile.grenze })}>
                <div style={{ ...s.balkenInnen, width: `${zeile.anteil * 100}%` }} />
              </div>
              <div style={s.klein}>
                {zeile.karten <= zeile.grenze
                    ? t('preis_karten', { karten: zeile.karten, grenze: zeile.grenze })
                    : t('preis_karten_ueber', { karten: zeile.karten })}
              </div>
              <p style={s.text}>
                {datum ? t('preis_hoeher_ab', { datum, grenze: zeile.grenze }) : t('preis_stufen', { grenze: zeile.grenze })}
              </p>
            </>
        )}
      </div>
  )
}

const s = {
  card: { background: 'white', borderRadius: 12, padding: 20, marginBottom: 16, boxShadow: '0 2px 8px rgba(0,0,0,0.06)' },
  title: { fontSize: 16, fontWeight: 600, margin: '0 0 8px', color: '#1a1a1a' },
  betrag: { fontSize: 24, fontWeight: 700, color: '#1a1a1a' },
  klein: { fontSize: 13, color: '#666', marginTop: 2 },
  text: { fontSize: 14, color: '#666', margin: '10px 0 0', lineHeight: 1.5 },
  balkenAussen: { height: 8, borderRadius: 999, background: '#eef2ff', margin: '14px 0 6px', overflow: 'hidden' },
  balkenInnen: { height: '100%', borderRadius: 999, background: '#3C3489' },
  knopf: { display: 'inline-block', marginTop: 10, padding: '8px 16px', borderRadius: 8, background: '#3C3489', color: 'white', fontSize: 14, fontWeight: 600, textDecoration: 'none' },
}
