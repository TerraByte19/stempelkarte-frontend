import { useEffect, useRef, useState } from 'react'
import api from '../api'
import { useLang } from '../LangContext'
import { istApp } from '../lib/plattform'
import { oeffneExtern } from '../lib/geraet/extern'
import { websiteUrl } from '../lib/website'
import { agbAngabenNoetig, agbDialogNoetig, agbFehlertext, agbNeueFassung, agbSpaeterGilt, agbSpaeterMerken, agbZustimmungBody } from '../lib/agb'
import { ADRESSE_MAX, INHABER_MAX, adressFehler, adressTeile, inhaberFehler } from '../lib/anmeldung'
import { STILL_BEI_FEHLER } from '../lib/apiFehler'
import { SatzMitLinks, UnternehmerHaken } from './ZustimmungHaken'

/**
 * Alles ausser dem Dialog wird inert: nicht fokussierbar, nicht klickbar,
 * fuer Screenreader weg. Von der Dialog-Flaeche aus nach oben bis <body>
 * bekommt jedes Geschwister-Element inert. Gibt die Aufhebung zurueck.
 */
function hintergrundSperren(el) {
  const gesetzt = []
  for (let knoten = el; knoten && knoten.parentElement; knoten = knoten.parentElement) {
    for (const geschwister of knoten.parentElement.children) {
      if (geschwister === knoten || geschwister.hasAttribute('inert')) continue
      if (geschwister.tagName === 'SCRIPT' || geschwister.tagName === 'STYLE') continue
      geschwister.setAttribute('inert', '')
      gesetzt.push(geschwister)
    }
    if (knoten.parentElement === document.body) break
  }
  return () => gesetzt.forEach(g => g.removeAttribute('inert'))
}

/**
 * Zustimmung zu AGB und AVV nach dem Login (nur Inhaber, nur im Layout des
 * Inhabers). Fuer Laeden, die schon da sind (Rechtspruefung Frage 4): ein
 * Haken "Ich stimme den AGB und dem AVV zu. Sie gelten ab heute für meinen
 * Laden." und ein eigener Haken "Ich führe meinen Laden als Unternehmer"
 * (Frage 27, beide Pflicht, Backend speichert beide Saetze im Nachweis).
 * Fehlen Inhaber oder Anschrift, fragt der Dialog sie mit ab - ohne
 * sie bestimmt der AVV den Laden nicht.
 *
 * Erscheint, wenn das Backend in GET /api/shop/me "agb.zustimmungNoetig"
 * meldet - also nur bei eingeschaltetem AGB_PFLICHT - und die Fassungen
 * passen (Website: zu den Texten dieser Website; App: nur Backend, lib/agb.js).
 * Escape und Klick daneben tun nichts, aber "Später" schliesst ihn: der Laden
 * laeuft weiter, beim naechsten Login oder Start der App kommt der Dialog
 * wieder (agbSpaeterMerken, nur im Speicher). Gespeichert wird keine
 * Ablehnung, und das Backend sperrt nichts; Scanner und API laufen weiter.
 *
 * Im Support-Zugang erscheint er nie: der Betreiber stimmt nicht fuer den Laden zu.
 */
export default function AgbDialog({ support = false }) {
  const { t, lang } = useLang()
  const [me, setMe] = useState(null)
  const [haken, setHaken] = useState(false)
  const [unternehmer, setUnternehmer] = useState(false)
  const [sendet, setSendet] = useState(false)
  const [fehler, setFehler] = useState('')
  const [fertig, setFertig] = useState(false)
  // "Später" gilt bis zum naechsten Login (neues Token) oder Neustart.
  const [spaeter, setSpaeter] = useState(() => agbSpaeterGilt(localStorage.getItem('token')))
  // Inhaber und Anschrift, nur wenn sie fehlen (agbAngabenNoetig).
  const [angaben, setAngaben] = useState({ inhaber: '', strasse: '', plz: '', ort: '' })
  const hakenRef = useRef(null)
  const ersterRef = useRef(null)

  const flaecheRef = useRef(null)

  useEffect(() => {
    if (support) return
    let aktiv = true
    // STILL_BEI_FEHLER: der Dialog ist eine Nebensache. Ein Fehler hier
    // (Netz, aelteres Backend) darf den Inhaber nicht ausloggen.
    api.get('/api/shop/me', STILL_BEI_FEHLER)
      .then(r => {
        if (!aktiv) return
        setMe(r.data)
        // Was schon da ist, steht vorausgefuellt in den Feldern.
        const teile = adressTeile(r.data?.adresse)
        setAngaben({ inhaber: r.data?.inhaber || '', ...(teile || { strasse: '', plz: '', ort: '' }) })
      })
      .catch(() => {})   // ohne Antwort kein Dialog - nichts blockieren
    return () => { aktiv = false }
  }, [support])

  const offen = !fertig && !spaeter && agbDialogNoetig(me, { support })
  const mitAngaben = agbAngabenNoetig(me)

  useEffect(() => {
    if (!offen) return
    ;(ersterRef.current || hakenRef.current)?.focus()
    // Hintergrund nicht scrollen und nicht per Tastatur erreichbar (inert),
    // solange der Dialog steht: der Fokus bleibt im Dialog.
    const alt = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const freigeben = hintergrundSperren(flaecheRef.current)
    return () => {
      document.body.style.overflow = alt
      freigeben()
    }
  }, [offen])

  if (!offen) return null
  const bereit = haken && unternehmer

  function setze(feld, wert) {
    setAngaben(a => ({ ...a, [feld]: wert }))
  }

  // App: /agb und /avv gibt es dort nicht, sie oeffnen im System-Browser ohne Website-Rahmen.
  const oeffnen = istApp()
    ? (pfad, e) => { e.preventDefault(); oeffneExtern(`${websiteUrl()}${pfad}?app=1`) }
    : undefined

  function spaeterFragen() {
    agbSpaeterMerken(localStorage.getItem('token'))
    setSpaeter(true)
  }

  async function weiter() {
    if (!bereit || sendet) return
    if (mitAngaben) {
      const f = inhaberFehler(angaben.inhaber) || adressFehler(angaben)
      if (f) { setFehler(t(f)); return }
    }
    setSendet(true)
    setFehler('')
    try {
      await api.post('/api/shop/agb', agbZustimmungBody(me, lang, mitAngaben ? angaben : null, unternehmer), STILL_BEI_FEHLER)
      setFertig(true)
    } catch (err) {
      setFehler(agbFehlertext(err, t('agb_dialog_fehler')))
      // Fassung inzwischen geaendert (409): neu laden, dann zeigt der Dialog die neue.
      if (err?.response?.status === 409) {
        api.get('/api/shop/me', STILL_BEI_FEHLER).then(r => { setMe(r.data); setHaken(false); setUnternehmer(false) }).catch(() => {})
      }
    } finally {
      setSendet(false)
    }
  }

  return (
    <div ref={flaecheRef} style={s.overlay} role="dialog" aria-modal="true"
         aria-labelledby="agb-titel" aria-describedby="agb-text">
      <div style={s.karte}>
        <h2 id="agb-titel" style={s.titel}>{t('agb_dialog_titel')}</h2>
        <p id="agb-text" style={s.text}>{t(agbNeueFassung(me) ? 'agb_dialog_text_neu' : 'agb_dialog_text')}</p>
        {mitAngaben && (
          <div style={s.angaben}>
            <p style={s.text}>{t('agb_dialog_angaben')}</p>
            <label style={s.label} htmlFor="agb-inhaber">{t('zust_inhaber')}</label>
            <input id="agb-inhaber" ref={ersterRef} style={s.input} value={angaben.inhaber} maxLength={INHABER_MAX}
                   autoComplete="name" onChange={e => setze('inhaber', e.target.value)} />
            <label style={s.label} htmlFor="agb-strasse">{t('einr_strasse')}</label>
            <input id="agb-strasse" style={s.input} value={angaben.strasse} maxLength={ADRESSE_MAX.strasse}
                   autoComplete="address-line1" onChange={e => setze('strasse', e.target.value)} />
            <div style={s.zeile}>
              <div style={{ flex: '0 0 96px' }}>
                <label style={s.label} htmlFor="agb-plz">{t('einr_plz')}</label>
                <input id="agb-plz" style={s.input} value={angaben.plz} maxLength={ADRESSE_MAX.plz} inputMode="numeric"
                       autoComplete="postal-code" onChange={e => setze('plz', e.target.value)} />
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <label style={s.label} htmlFor="agb-ort">{t('einr_ort')}</label>
                <input id="agb-ort" style={s.input} value={angaben.ort} maxLength={ADRESSE_MAX.ort}
                       autoComplete="address-level2" onChange={e => setze('ort', e.target.value)} />
              </div>
            </div>
          </div>
        )}
        <label style={s.haken}>
          <input ref={hakenRef} type="checkbox" checked={haken}
                 onChange={e => setHaken(e.target.checked)} style={s.box} />
          <span><SatzMitLinks satz={t('agb_dialog_haken')} oeffnen={oeffnen} /></span>
        </label>
        <UnternehmerHaken id="agb-unternehmer" textKey="agb_dialog_unternehmer" checked={unternehmer} onChange={setUnternehmer} />
        {fehler && <p role="alert" style={s.fehler}>{fehler}</p>}
        <button type="button" onClick={weiter} disabled={!bereit || sendet}
                style={{ ...s.weiter, opacity: !bereit || sendet ? 0.5 : 1, cursor: !bereit || sendet ? 'not-allowed' : 'pointer' }}>
          {sendet ? t('agb_dialog_speichert') : t('agb_dialog_weiter')}
        </button>
        <button type="button" onClick={spaeterFragen} disabled={sendet} style={s.spaeter}>
          {t('agb_dialog_spaeter')}
        </button>
      </div>
    </div>
  )
}

const s = {
  overlay: {
    position: 'fixed', inset: 0, zIndex: 5000,
    background: 'rgba(10,12,14,0.6)', backdropFilter: 'blur(2px)',
    display: 'grid', placeItems: 'center', padding: 'max(16px, env(safe-area-inset-top)) max(16px, env(safe-area-inset-right)) max(16px, env(safe-area-inset-bottom)) max(16px, env(safe-area-inset-left))',
    overflowY: 'auto',   // kleines Handy, grosse Schrift: trotzdem bis "Weiter" scrollen
  },
  karte: {
    background: 'white', color: '#1a1a1a', borderRadius: 16,
    padding: '22px 22px 20px', width: 440, maxWidth: '94vw',
    maxHeight: 'calc(100dvh - 32px)', overflowY: 'auto', boxSizing: 'border-box',
    boxShadow: '0 24px 70px rgba(0,0,0,0.35)',
  },
  titel: { fontSize: 20, fontWeight: 700, margin: '0 0 10px' },
  text: { fontSize: 15, lineHeight: 1.5, margin: '0 0 12px' },
  angaben: { margin: '0 0 6px' },
  label: { display: 'block', fontSize: 13, fontWeight: 500, color: '#444', margin: '0 0 4px' },
  input: { width: '100%', boxSizing: 'border-box', padding: '10px 12px', borderRadius: 8, border: '1.5px solid #e0e0e0', fontSize: 16, margin: '0 0 10px', fontFamily: 'inherit' },
  zeile: { display: 'flex', gap: 10 },
  haken: { display: 'flex', alignItems: 'flex-start', gap: 10, fontSize: 15, lineHeight: 1.4, margin: '6px 0 14px', cursor: 'pointer' },
  box: { width: 20, height: 20, marginTop: 1, flexShrink: 0, accentColor: '#3C3489', cursor: 'pointer' },
  fehler: { color: '#c0392b', fontSize: 14, margin: '0 0 12px' },
  weiter: {
    width: '100%', background: '#3C3489', color: 'white', border: 'none', borderRadius: 10,
    padding: '12px 16px', fontSize: 15, fontWeight: 600, fontFamily: 'inherit',
  },
  spaeter: {
    width: '100%', background: 'none', color: '#3C3489', border: 'none', borderRadius: 10,
    padding: '10px 16px', margin: '6px 0 0', fontSize: 15, fontWeight: 500, fontFamily: 'inherit', cursor: 'pointer',
  },
}
