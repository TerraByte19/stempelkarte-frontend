import { useState } from 'react'
import api from '../api'
import { useLang } from '../LangContext'
import { PASSWORT_FELD, SATZ_FELD, loeschenBereit, loeschenBody, loeschFehlerSchluessel, loeschText, offenesGuthaben, satzFuer } from '../lib/loeschen'
import { datum } from '../lib/zahlung'
import { euroText } from '../lib/guthabenBetrag'
import { useLoeschOffen } from '../guthabenUebersicht'
import { supportAusToken } from '../lib/supportZugang'
import { vergessen } from '../lib/geraet/speicher'
import { istApp } from '../lib/plattform'
import LoeschungBeantragt from './LoeschungBeantragt'

/**
 * Konto loeschen (Apple 5.1.1(v), Google Play): nur der Inhaber. Der Knopf
 * geht erst an, wenn der Satz in der gewaehlten Sprache und das Passwort
 * dastehen - ein versehentlicher Tipp oder ein fremdes Handy schaltet sonst
 * einen ganzen Laden ab. Das Passwort prueft das Backend. Wirkt sofort
 * (Sperre), endgueltig nach 30 Tagen (Backend: KontoLoeschung), mit offenem
 * Guthaben der Kunden erst, wenn es weg ist.
 */
export default function KontoLoeschenSection({ loeschungAm }) {
  const { t, lang } = useLang()
  const [eingabe, setEingabe] = useState('')
  const [passwort, setPasswort] = useState('')
  const [laeuft, setLaeuft] = useState(false)
  const [fehler, setFehler] = useState('')
  // Guthaben der Kunden in Cent, sobald das Backend danach fragt; der Haken
  // gilt nur fuer genau diesen Betrag.
  const [offenCents, setOffenCents] = useState(null)
  const [verstanden, setVerstanden] = useState(false)
  const offen = useLoeschOffen({ frisch: true })

  const satz = satzFuer(lang)
  const bereit = loeschenBereit(eingabe, passwort, lang) && (!offenCents || verstanden) && !laeuft

  async function loeschen() {
    if (!bereit) return
    setLaeuft(true)
    setFehler('')
    try {
      const { data } = await api.post('/api/shop/konto/loeschen', loeschenBody(passwort, verstanden ? offenCents : null))
      alert(t(loeschText('ok', verstanden ? offenCents : 0), { datum: datum(data?.loeschungAm) }))
      // Erst warten, bis auch die Preferences (App) geloescht sind: sonst
      // kommt das geloeschte Konto nach einem Aufraeumen der WebView wieder.
      await vergessen('token', 'shop', 'staffToken', 'staffTokenLabel')
      window.location.href = '/login'
    } catch (e) {
      const betrag = offenesGuthaben(e?.response?.status, e?.response?.data)
      if (betrag) {
        setOffenCents(betrag)
        setVerstanden(false)
        setLaeuft(false)
        return
      }
      const schluessel = loeschFehlerSchluessel(e?.response?.status, e?.response?.data?.code)
      setFehler(schluessel ? t(schluessel) : (e?.response?.data?.error || t('konto_loeschen_fehler')))
      // Falsches Passwort: Feld leeren, der Satz bleibt stehen.
      if (schluessel && schluessel !== 'konto_loeschen_geschuetzt') setPasswort('')
      setLaeuft(false)
    }
  }

  // Im Support-Zugang nie: der Betreiber soll keinen Laden aus Versehen loeschen (Backend: 403).
  if (supportAusToken(localStorage.getItem('token'))) return null

  if (loeschungAm) {
    return (
        <div style={s.card} role="status">
          <h2 style={s.titel}>{t('konto_loeschen_title')}</h2>
          <LoeschungBeantragt loeschungAm={loeschungAm} offen={offen} style={s.text} />
        </div>
    )
  }

  return (
      <div style={s.card}>
        <h2 style={s.titel}>{t('konto_loeschen_title')}</h2>
        <p style={s.text}>{t(loeschText('text', offenCents || offen))}</p>
        {offen > 0 && !offenCents && <p style={s.text}>{t('guth_konto_stand', { betrag: euroText(offen, lang) })}</p>}
        {!istApp() && <p style={s.text}>{t('konto_loeschen_abo')}</p>}
        <label style={s.label}>
          {t('konto_loeschen_satz_label', { satz })}
          {/* Kein Ausfuellen durch Browser oder Passwort-Manager (lib/loeschen.js) */}
          <input {...SATZ_FELD} style={s.input} value={eingabe} onChange={e => setEingabe(e.target.value)} />
        </label>
        <label style={s.label}>
          {t('konto_loeschen_passwort_label')}
          <input {...PASSWORT_FELD} style={s.input} value={passwort} onChange={e => setPasswort(e.target.value)} />
        </label>
        {offenCents && (
            <div style={s.guthaben} role="alert">
              <p style={{ margin: 0 }}>{t('guth_konto_offen', { betrag: euroText(offenCents, lang) })}</p>
              <label style={s.haken}>
                <input type="checkbox" checked={verstanden} disabled={laeuft} onChange={e => setVerstanden(e.target.checked)} />
                {t('guth_konto_verstanden')}
              </label>
            </div>
        )}
        {fehler && <p style={s.fehler} role="alert">{fehler}</p>}
        <button type="button" style={{ ...s.knopf, ...(bereit ? null : s.knopfAus) }}
                disabled={!bereit} onClick={loeschen}>
          {laeuft ? t('konto_loeschen_laeuft') : t('konto_loeschen_btn')}
        </button>
      </div>
  )
}

const s = {
  card: { background: 'white', borderRadius: 12, padding: 20, marginBottom: 16, boxShadow: '0 2px 8px rgba(0,0,0,0.06)', border: '1px solid #f5c6c2' },
  titel: { fontSize: 16, fontWeight: 600, margin: '0 0 12px', color: '#c00' },
  text: { fontSize: 14, color: '#444', lineHeight: 1.5, margin: '0 0 10px' },
  label: { display: 'block', fontSize: 13, fontWeight: 600, color: '#555', margin: '6px 0 12px', textAlign: 'start' },
  input: { display: 'block', width: '100%', boxSizing: 'border-box', marginTop: 6, padding: '10px 12px', fontSize: 15, border: '1.5px solid #e0e0e0', borderRadius: 10 },
  guthaben: { fontSize: 14, color: '#8a4b00', background: '#FFF4E5', border: '1.5px solid #B35309', borderRadius: 10, padding: 12, margin: '0 0 12px', lineHeight: 1.5 },
  haken: { display: 'flex', alignItems: 'center', gap: 10, minHeight: 44, fontWeight: 600, color: '#1a1a1a', cursor: 'pointer' },
  fehler: { fontSize: 13, color: '#c0392b', margin: '0 0 10px' },
  knopf: { width: '100%', background: '#c00', color: 'white', border: 'none', borderRadius: 10, padding: '12px 20px', fontSize: 14, fontWeight: 600, cursor: 'pointer' },
  knopfAus: { background: '#e5b5b0', cursor: 'not-allowed' },
}
