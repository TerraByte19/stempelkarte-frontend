import { useEffect, useMemo, useState } from 'react'
import { useLang } from '../../../LangContext'
import { branchenLabels } from '../branchen'
import { TARIF_EVENT } from './Pricing'
import { ANLIEGEN, ARTEN, LEER, ZEITEN, anfrageFuer, anliegenAusHash, iso } from './anfrage'
import './Vorfuehrung.css'

// Eigener, nackter Client statt src/api.js: dessen Interceptor wirft bei 403
// auf /login um. Waere der oeffentliche Endpunkt nicht freigegeben, floege ein
// Besucher beim Absenden aus der Werbeseite. Hier ist kein Token im Spiel.
// axios erst beim Absenden holen: die Werbeseite laedt so ~40 kB weniger.
async function publicPost(pfad, body) {
  const { default: axios } = await import('axios')
  return axios.post(pfad, body, { baseURL: import.meta.env.VITE_API_URL || 'http://localhost:8080' })
}

export const INSTAGRAM_URL = 'https://www.instagram.com/stampit2026/'

/**
 * Das eine Formular am Ende der Seite (2026-11-09): Frage, Karte einrichten
 * lassen oder Vorfuehrung buchen. Vorher waren das drei eigene Abschnitte.
 * Was wohin geht, steht in anfrage.js; das Backend ist unveraendert.
 */
export default function Contact() {
  const { t, lang } = useLang()
  const l = branchenLabels(lang)
  const [anliegen, setAnliegen] = useState(() =>
    typeof window !== 'undefined' ? anliegenAusHash(window.location.hash) || 'frage' : 'frage')
  const [form, setForm] = useState(LEER)
  const [state, setState] = useState('idle') // idle | sending | ok | error | preview
  const [fehler, setFehler] = useState('')

  const grenzen = useMemo(() => {
    const morgen = new Date(); morgen.setDate(morgen.getDate() + 1)
    const spaet = new Date(); spaet.setDate(spaet.getDate() + 90)
    return { min: iso(morgen), max: iso(spaet) }
  }, [])

  const set = field => event => setForm(f => ({ ...f, [field]: event.target.value }))

  function waehle(a) {
    setAnliegen(a)
    setState('idle')
    setFehler('')
  }

  // Klick auf einen Tarif im Preis-Abschnitt: der Tarif steht schon in der
  // Nachricht, der Besucher muss nur noch Name, Laden und E-Mail eintragen.
  useEffect(() => {
    const vorbelegen = event => {
      setAnliegen('frage')
      setForm(f => ({ ...f, message: event.detail }))
      setState('idle')
    }
    window.addEventListener(TARIF_EVENT, vorbelegen)
    return () => window.removeEventListener(TARIF_EVENT, vorbelegen)
  }, [])

  // Alte Links auf #vorfuehrung oder #einrichten waehlen das Anliegen vor.
  useEffect(() => {
    const ausHash = () => {
      const a = anliegenAusHash(window.location.hash)
      if (a) { setAnliegen(a); setState('idle'); setFehler('') }
    }
    window.addEventListener('hashchange', ausHash)
    return () => window.removeEventListener('hashchange', ausHash)
  }, [])

  // In der verschickbaren Einzeldatei-Fassung gibt es kein Backend. Statt
  // eine rote Fehlermeldung zu zeigen, sagt das Formular offen, dass es eine
  // Vorschau ist. Die Variable wird nur beim Share-Build gesetzt.
  const preview = import.meta.env.VITE_SHARE_PREVIEW === '1'

  async function submit(event) {
    event.preventDefault()
    if (state === 'sending') return
    setFehler('')
    const anfrage = anfrageFuer(anliegen, form, lang)
    if (anfrage.fehler) {
      setFehler(t(anfrage.fehler)); setState('error'); return
    }
    if (preview) {
      setState('preview')
      return
    }
    setState('sending')
    try {
      await publicPost(anfrage.pfad, anfrage.body)
      setState('ok')
      setForm(LEER)
    } catch (err) {
      setFehler(anliegen === 'vorfuehrung' ? err.response?.data?.error || '' : '')
      setState('error')
    }
  }

  const termin = anliegen === 'vorfuehrung'
  const einrichten = anliegen === 'einrichten'
  const imLaden = form.art === 'IM_LADEN'

  const hinweis = termin ? t('lp_termin_body') : einrichten ? l.setupText : null
  const okText = termin ? t('lp_termin_ok') : einrichten ? l.setupOk : t('lp_contact_ok')
  const fehlerText = fehler || (termin ? t('lp_termin_error') : einrichten ? l.setupError : t('lp_contact_err'))
  const knopf = state === 'sending' ? t('lp_contact_sending')
    : termin ? t('lp_termin_send') : einrichten ? l.setupSend : t('lp_contact_send')
  const consent = termin ? t('lp_termin_consent') : einrichten ? l.setupConsent : null

  return (
    <section id="contact" className="lp-contact">
      {/* Sprungmarken der frueheren Abschnitte, damit alte Links ankommen. */}
      <span id="vorfuehrung" className="lp-anker" aria-hidden="true" />
      <span id="einrichten" className="lp-anker" aria-hidden="true" />
      <div className="lp-wrap lp-contact-in">
        <div className="lp-contact-copy">
          <h2>{t('lp_contact_title')}</h2>
          <p className="lp-lede">{t('lp_contact_body')}</p>
          <ul className="lp-termin-punkte">
            <li>{t('lp_termin_punkt_1')}</li>
            <li>{t('lp_termin_punkt_2')}</li>
            <li>{t('lp_termin_punkt_3')}</li>
          </ul>
          <p className="lp-contact-alt">{t('lp_contact_insta')}</p>
          <a className="lp-insta" href={INSTAGRAM_URL} target="_blank" rel="noopener noreferrer">
            <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none"
                 stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <rect x="3" y="3" width="18" height="18" rx="5" />
              <circle cx="12" cy="12" r="4" />
              <circle cx="17.5" cy="6.5" r="0.6" fill="currentColor" />
            </svg>
            <span dir="ltr">@stampit2026</span>
          </a>
        </div>

        <form className="lp-form" onSubmit={submit}>
          <fieldset className="lp-termin-arten lp-field--wide">
            <legend>{t('lp_anfrage_art')}</legend>
            {ANLIEGEN.map(a => (
              <label key={a} className={anliegen === a ? 'is-on' : undefined}>
                <input type="radio" name="anliegen" value={a} checked={anliegen === a} onChange={() => waehle(a)} />
                <span>{t(`lp_anfrage_${a}`)}</span>
              </label>
            ))}
          </fieldset>
          {hinweis && <p className="lp-anfrage-hinweis lp-field--wide">{hinweis}</p>}

          {termin && (
            <>
              <fieldset className="lp-termin-arten lp-field--wide">
                <legend>{t('lp_termin_art')}</legend>
                {ARTEN.map(a => (
                  <label key={a} className={form.art === a ? 'is-on' : undefined}>
                    <input type="radio" name="art" value={a} checked={form.art === a} onChange={set('art')} />
                    <span>{t(`lp_termin_art_${a.toLowerCase()}`)}</span>
                  </label>
                ))}
              </fieldset>
              <label className="lp-field">
                <span>{t('lp_termin_tag')}</span>
                <input name="date" type="date" value={form.date} onChange={set('date')} required
                       min={grenzen.min} max={grenzen.max} />
              </label>
              <label className="lp-field">
                <span>{t('lp_termin_zeit')}</span>
                <select name="time" value={form.time} onChange={set('time')} required>
                  <option value="" disabled>{t('lp_termin_zeit_ph')}</option>
                  {ZEITEN.map(z => <option key={z} value={z}>{z}</option>)}
                </select>
              </label>
            </>
          )}

          <label className="lp-field">
            <span>{t('lp_contact_name')}</span>
            <input id="lp-name" name="name" value={form.name} onChange={set('name')} required maxLength="200" autoComplete="name" />
          </label>
          <label className="lp-field">
            <span>{t('lp_contact_shop')}</span>
            <input id="lp-shop" name="shop" value={form.shop} onChange={set('shop')} required maxLength="200" autoComplete="organization" />
          </label>

          {(termin || einrichten) && (
            <label className="lp-field">
              <span>{termin ? t('lp_termin_telefon') : l.setupPhone}</span>
              <input id="lp-phone" name="phone" type="tel" value={form.phone} onChange={set('phone')} maxLength="40" autoComplete="tel" />
            </label>
          )}
          <label className={termin || einrichten ? 'lp-field' : 'lp-field lp-field--wide'}>
            <span>{t('lp_contact_email')}</span>
            <input id="lp-email" name="email" type="email" value={form.email} onChange={set('email')}
                   required={!termin} maxLength="200" autoComplete="email" />
          </label>
          {termin && <small className="lp-anfrage-klein lp-field--wide">{t('lp_termin_kontakt_hint')}</small>}

          {termin && imLaden && (
            <label className="lp-field lp-field--wide">
              <span>{t('lp_termin_adresse')}</span>
              <input name="address" value={form.address} onChange={set('address')} required maxLength="300" autoComplete="street-address" />
            </label>
          )}

          <label className="lp-field lp-field--wide">
            <span>{termin ? t('lp_termin_nachricht') : einrichten ? l.setupWish : t('lp_contact_msg')}</span>
            <textarea id="lp-message" name="message" rows={termin ? 2 : 4} value={form.message} onChange={set('message')}
                      required={!termin && !einrichten} maxLength={termin ? 1000 : 4000} />
          </label>

          {/* Honigtopf gegen Bots. Aus dem Fluss genommen statt display:none —
              manche Bots ueberspringen versteckte Felder, sichtbar-fuer-Bots
              faengt mehr. */}
          <label className="lp-honeypot" aria-hidden="true">
            Website
            <input id="lp-website" name="website" tabIndex="-1" autoComplete="off" value={form.website} onChange={set('website')} />
          </label>

          <button className="lp-btn lp-btn--primary" type="submit" disabled={state === 'sending'}>
            {knopf}
          </button>

          {state === 'ok' && <p className="lp-form-msg is-ok" role="status">{okText}</p>}
          {state === 'error' && <p className="lp-form-msg is-err" role="alert">{fehlerText}</p>}
          {state === 'preview' && <p className="lp-form-msg" role="status">{t('lp_contact_preview')}</p>}
          {consent && <small className="lp-anfrage-klein lp-field--wide">{consent}</small>}
        </form>
      </div>
    </section>
  )
}
