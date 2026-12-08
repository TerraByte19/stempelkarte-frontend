import { Link, Navigate, useLocation } from 'react-router-dom'
import { useLang } from '../LangContext'
import Icon from '../components/Icon'
import Logo from '../components/Logo'
import { istFiliale, tokenAbgelaufen } from '../lib/rolle'
import { rueckkehrErgebnis } from '../lib/zahlung'

function anmeldung() {
  try { return localStorage.getItem('token') } catch { return null }
}

/**
 * Rueckkehr von Stripe (Bezahlseite und Kundenportal):
 * /zahlung/fertig?ergebnis=ok|abbruch|portal. Bewusst ohne Login-Pflicht.
 *
 * Auf dem iPhone oeffnet Stripe ausserhalb der installierten App. Das Fenster
 * dort kennt den Login der App nicht (eigener Speicher) - frueher landete der
 * Laden hier ausgeloggt auf der Anmeldung. Jetzt: Ist er in diesem Fenster
 * angemeldet, geht es gleich ins Profil mit kurzer Meldung. Sonst steht hier
 * nur, dass er das Fenster schliessen kann.
 */
export default function ZahlungFertig() {
  const { t } = useLang()
  const { search } = useLocation()
  const ergebnis = rueckkehrErgebnis(new URLSearchParams(search).get('ergebnis')) || 'portal'
  const token = anmeldung()

  // Abgelaufenes Token (alter Login in diesem Fenster) zaehlt als abgemeldet,
  // sonst landete der Laden ueber /profil doch wieder auf der Anmeldung.
  if (token && !tokenAbgelaufen(token) && !istFiliale(token)) {
    return <Navigate to={{ pathname: '/profil', search: `?zahlung=${ergebnis}` }} replace />
  }

  const ok = ergebnis !== 'abbruch'
  return (
      <div style={s.seite}>
        <div style={s.karte} role="status">
          <div style={s.logo}><Logo size={32} schrift={18} /></div>
          <div style={{ ...s.zeichen, ...(ok ? s.zeichenOk : s.zeichenLeise) }}>
            <Icon name={ok ? 'check' : 'info'} size={30} strokeWidth={2.4} />
          </div>
          <h1 style={s.titel}>{t(`zahlung_fertig_${ergebnis}_title`)}</h1>
          <p style={s.text}>{t(`zahlung_fertig_${ergebnis}_text`)}</p>
          {/* Nicht angemeldet: /profil zeigte im Browser die Werbeseite, also zur Anmeldung. */}
          <Link to="/login" style={s.link}>{t('zahlung_fertig_zur_app')}</Link>
        </div>
      </div>
  )
}

const s = {
  seite: { minHeight: '100vh', background: 'var(--sk-surface-2)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20, boxSizing: 'border-box' },
  karte: { background: 'white', borderRadius: 16, padding: '32px 28px', width: '100%', maxWidth: 400, boxShadow: '0 4px 24px rgba(0,0,0,0.08)', textAlign: 'center' },
  logo: { display: 'flex', justifyContent: 'center', marginBottom: 22 },
  zeichen: { width: 60, height: 60, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px' },
  zeichenOk: { background: '#E8F3E8', color: '#2C5F2E' },
  zeichenLeise: { background: '#F3F1FF', color: '#3C3489' },
  titel: { fontSize: 22, fontWeight: 700, margin: '0 0 8px', color: 'var(--sk-ink)' },
  text: { fontSize: 15, color: 'var(--sk-muted)', margin: '0 0 22px', lineHeight: 1.5 },
  link: { display: 'inline-block', padding: '10px 20px', borderRadius: 10, background: '#3C3489', color: 'white', fontSize: 15, fontWeight: 600, textDecoration: 'none' },
}
