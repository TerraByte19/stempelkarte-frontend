import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { useLang } from '../LangContext'
import api from '../api'
import { tarifVergessen } from '../tarif'
import { LogoZeichen, MARKE } from '../components/Logo'
import { bestaetigenBody, fehlerSchluessel, linkFuehrtZumLogin, linkSprache, linkToken, passwortFehler } from '../lib/anmeldung'
import ZustimmungHaken from '../components/ZustimmungHaken'
import { s } from './anmeldungStil'

/**
 * Seite hinter dem Link aus der Bestaetigungs-Mail. Erst den Link pruefen
 * (legt nichts an), dann das Passwort festlegen - das darf nur, wer das
 * Postfach hat. Danach ist der Laden wie nach dem Login angemeldet und
 * geht direkt in den Assistenten.
 *
 * Der Haken AGB/AVV/Datenschutz steht hier noch einmal und ist Pflicht: erst
 * hier ist bewiesen, dass der Inhaber des Postfachs zustimmt. Das Backend
 * speichert genau diese Zustimmung (Fassung, Zeitpunkt) am neuen Laden.
 */
export default function AnmeldungBestaetigen() {
  const { t, setLang } = useLang()
  const { search } = useLocation()
  const [token] = useState(() => linkToken(search))
  // null = pruefen laeuft, { email, name } = Link gut, sonst Fehlerschluessel
  const [link, setLink] = useState(null)
  const [linkFehler, setLinkFehler] = useState(token ? null : 'anm_link_ungueltig')
  const [passwort, setPasswort] = useState('')
  const [zeigen, setZeigen] = useState(false)
  const [zustimmung, setZustimmung] = useState(false)
  const [laeuft, setLaeuft] = useState(false)
  const [fehler, setFehler] = useState('')

  // Sprache der Anmeldung uebernehmen, wenn dieses Geraet noch keine kennt.
  useEffect(() => {
    const l = linkSprache(search, localStorage.getItem('lang'))
    if (l) setLang(l)
  }, [])  // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!token) return
    let lebt = true
    api.post('/api/public/anmeldung/link', { token })
        .then(res => { if (lebt) setLink(res.data) })
        .catch(err => { if (lebt) setLinkFehler(fehlerSchluessel(err)) })
    return () => { lebt = false }
  }, [token])

  async function oeffnen(e) {
    e.preventDefault()
    const pf = passwortFehler(passwort)
    if (pf) { setFehler(pf); return }
    if (!zustimmung) { setFehler('anm_err_zustimmung'); return }
    setFehler('')
    setLaeuft(true)
    try {
      const res = await api.post('/api/public/anmeldung/bestaetigen', bestaetigenBody(token, passwort, zustimmung))
      if (!res.data?.token) { setFehler('anm_err_allg'); return }
      // Wie Login.jsx: Login merken, Tarif neu laden, Scanner-Zugang holen.
      localStorage.removeItem('staffToken')
      localStorage.setItem('token', res.data.token)
      tarifVergessen()
      localStorage.setItem('shop', JSON.stringify({ id: res.data.shopId, name: res.data.name }))
      try {
        const z = await api.get('/api/shop/staff-tokens', { headers: { Authorization: `Bearer ${res.data.token}` } })
        if (Array.isArray(z.data) && z.data.length > 0) localStorage.setItem('staffToken', z.data[0].token)
      } catch { /* ohne Scanner-Zugang geht es trotzdem weiter */ }
      window.location.href = '/einrichtung'
    } catch (err) {
      const k = fehlerSchluessel(err)
      // Link inzwischen ungueltig: dann gilt die Link-Meldung, nicht das Formular.
      if (k.startsWith('anm_link_')) setLinkFehler(k)
      else setFehler(k)
    } finally {
      setLaeuft(false)
    }
  }

  return (
      <div style={s.container}>
        <div style={s.card}>
          <Link to="/" style={s.logo} aria-label={MARKE}><LogoZeichen size={48} /></Link>
          {linkFehler ? (
              <>
                {/* Schon bestaetigt / Konto gibt es: kein Fehler, nur der Weg zum Login. */}
                {linkFuehrtZumLogin(linkFehler)
                    ? <div style={s.ok} role="status">{t(linkFehler)}</div>
                    : <div style={s.error} role="alert">{t(linkFehler)}</div>}
                {linkFuehrtZumLogin(linkFehler)
                    ? <Link to="/login" style={{ ...s.button, display: 'block', textDecoration: 'none' }}>{t('anm_zum_login')}</Link>
                    : <Link to="/anmelden" style={{ ...s.button, display: 'block', textDecoration: 'none' }}>{t('anm_neu_anmelden')}</Link>}
              </>
          ) : !link ? (
              <p style={s.text} role="status">{t('anm_best_pruefen')}</p>
          ) : (
              <>
                <h1 style={s.title}>{t('anm_best_titel')}</h1>
                <p style={s.subtitle}>{t('anm_best_text', { email: link.email })}</p>
                {fehler && <div style={s.error} role="alert">{t(fehler)}</div>}
                <form onSubmit={oeffnen}>
                  {/* Fuer Passwort-Manager: zur E-Mail gehoert das neue Passwort. */}
                  <input type="email" value={link.email} readOnly autoComplete="username" hidden />
                  <div style={s.field}>
                    <label style={s.label} htmlFor="anm-pw">{t('anm_pw')}</label>
                    <input id="anm-pw" style={s.input} type={zeigen ? 'text' : 'password'} value={passwort}
                           onChange={e => setPasswort(e.target.value)} required minLength={8}
                           autoComplete="new-password" autoFocus />
                  </div>
                  <label style={{ ...s.hinweis, display: 'flex', gap: 8, alignItems: 'center', cursor: 'pointer' }}>
                    <input type="checkbox" checked={zeigen} onChange={e => setZeigen(e.target.checked)} />
                    {t('anm_pw_zeigen')}
                  </label>
                  <ZustimmungHaken id="anm-best-zustimmung" checked={zustimmung} onChange={setZustimmung} />
                  <button style={s.button} type="submit" disabled={laeuft}>
                    {laeuft ? t('anm_best_laeuft') : t('anm_best_btn')}
                  </button>
                </form>
              </>
          )}
        </div>
      </div>
  )
}
