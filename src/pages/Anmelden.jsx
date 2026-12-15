import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useLang } from '../LangContext'
import api from '../api'
import { LogoZeichen, MARKE } from '../components/Logo'
import { anmeldenBody, anmeldungAktiv, fehlerSchluessel, fehlerWerte, standHolen } from '../lib/anmeldung'
import ZustimmungHaken, { DatenschutzHinweis, NurUnternehmen } from '../components/ZustimmungHaken'
import { s } from './anmeldungStil'

const BASIS = import.meta.env.VITE_API_URL || 'http://localhost:8080'

/**
 * Selbst-Anmeldung eines Ladens: nur Name und E-Mail. Das Passwort legt
 * erst fest, wer den Link aus der Mail oeffnet - sonst koennte ein Fremder
 * die Anmeldung eines anderen mit eigenem Passwort ueberschreiben.
 *
 * Die Antwort ist immer "Mail ist raus", auch wenn es die E-Mail schon
 * gibt (dann bekommt der Inhaber einen Hinweis statt eines Links). Ist der
 * Schalter im Backend aus, kommt 404 - dann ein Hinweis aufs Kontaktformular.
 *
 * Pflicht-Haken AGB und AVV (ZustimmungHaken). Er kommt hinter dem Link
 * noch einmal, dort mit dem Unternehmer-Haken, und nur der zaehlt: hier kann
 * jeder eine fremde Adresse eintippen. "Nur für Unternehmen" steht sichtbar
 * oben (Rechtspruefung Frage 27).
 */
export default function Anmelden() {
  const { t, lang } = useLang()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  // Honigtopf: unsichtbar, nur Bots fuellen ihn.
  const [website, setWebsite] = useState('')
  const [zustimmung, setZustimmung] = useState(false)
  const [laeuft, setLaeuft] = useState(false)
  const [fehler, setFehler] = useState('')
  // Platzhalter zur Meldung (Uhrzeit bei MAIL_DECKEL), gilt fuer fehler und erneutStand.
  const [fehlerVars, setFehlerVars] = useState(undefined)
  const [gesendetAn, setGesendetAn] = useState(null)
  const [erneutStand, setErneutStand] = useState(null) // null | 'laeuft' | 'ok' | Fehlerschluessel

  async function absenden(e) {
    e.preventDefault()
    if (!zustimmung) { setFehler('anm_err_zustimmung'); setFehlerVars(undefined); return }
    setFehler('')
    setLaeuft(true)
    try {
      // Keine geltende Fassung von AGB/AVV auf dieser Website (Entwurf) oder
      // Anmeldung im Backend aus: keine Mail verschicken, die ins Leere fuehrt.
      if (!(await anmeldungAktiv(standHolen(BASIS)))) { setFehler('anm_err_aus'); setFehlerVars(undefined); return }
      await api.post('/api/public/anmeldung', anmeldenBody({ name, email, lang, website, zustimmung }))
      setGesendetAn(email.trim())
    } catch (err) {
      setFehler(fehlerSchluessel(err))
      setFehlerVars(fehlerWerte(err))
    } finally {
      setLaeuft(false)
    }
  }

  async function erneut() {
    setErneutStand('laeuft')
    try {
      await api.post('/api/public/anmeldung/erneut', { email: gesendetAn })
      setErneutStand('ok')
    } catch (err) {
      setErneutStand(fehlerSchluessel(err))
      setFehlerVars(fehlerWerte(err))
    }
  }

  return (
      <div style={s.container}>
        <div style={s.card}>
          <Link to="/" style={s.logo} aria-label={MARKE}><LogoZeichen size={48} /></Link>
          {gesendetAn ? (
              <>
                <h1 style={s.title}>{t('anm_post_titel')}</h1>
                <p style={s.text}>{t('anm_post_text', { email: gesendetAn })}</p>
                <p style={s.leise}>{t('anm_post_spam')}</p>
                {erneutStand === 'ok' && <div style={s.ok} role="status">{t('anm_erneut_ok')}</div>}
                {erneutStand && erneutStand !== 'ok' && erneutStand !== 'laeuft' && (
                    <div style={s.error} role="alert">{t(erneutStand, fehlerVars)}</div>
                )}
                <button type="button" style={s.btnZweit} onClick={erneut} disabled={erneutStand === 'laeuft'}>
                  {erneutStand === 'laeuft' ? t('anm_laeuft') : t('anm_erneut')}
                </button>
                <button type="button" style={s.link}
                        onClick={() => { setGesendetAn(null); setErneutStand(null) }}>
                  {t('anm_andere_email')}
                </button>
              </>
          ) : (
              <>
                <h1 style={s.title}>{t('anm_titel')}</h1>
                <NurUnternehmen />
                <p style={s.subtitle}>{t('anm_sub')}</p>
                {fehler && (
                    <div style={s.error} role="alert">
                      {t(fehler, fehlerVars)}
                      {fehler === 'anm_err_aus' && <> <Link to="/#contact">{t('anm_kontakt')}</Link></>}
                    </div>
                )}
                <form onSubmit={absenden}>
                  <div style={s.field}>
                    <label style={s.label} htmlFor="anm-name">{t('anm_name')}</label>
                    <input id="anm-name" style={s.input} value={name} onChange={e => setName(e.target.value)}
                           required minLength={2} maxLength={60} autoComplete="organization" />
                  </div>
                  <div style={s.field}>
                    <label style={s.label} htmlFor="anm-email">{t('anm_email')}</label>
                    <input id="anm-email" style={s.input} type="email" value={email} onChange={e => setEmail(e.target.value)}
                           required maxLength={254} autoComplete="email" autoCapitalize="none" autoCorrect="off" />
                  </div>
                  <input type="text" name="website" value={website} onChange={e => setWebsite(e.target.value)}
                         tabIndex={-1} autoComplete="off" aria-hidden="true" style={s.honig} />
                  <p style={s.hinweis}>{t('anm_hinweis_pw')}</p>
                  <ZustimmungHaken id="anm-zustimmung" checked={zustimmung} onChange={setZustimmung} />
                  <DatenschutzHinweis />
                  <button style={s.button} type="submit" disabled={laeuft}>
                    {laeuft ? t('anm_laeuft') : t('anm_btn')}
                  </button>
                </form>
                <p style={s.fuss}>
                  {t('anm_schon_konto')} <Link to="/login" style={s.fussLink}>{t('anm_login')}</Link>
                </p>
                <p style={s.fussLeise}>
                  <Link to="/#contact" style={s.fussLeiseLink}>{t('anm_kontakt')}</Link>
                  {' · '}
                  <Link to="/datenschutz" style={s.fussLeiseLink}>{t('anm_datenschutz')}</Link>
                </p>
              </>
          )}
        </div>
      </div>
  )
}
