import { useEffect, useState } from 'react'
import api from '../api'
import { useLang } from '../LangContext'
import Icon from '../components/Icon'
import { ApplePreview, GooglePreview } from '../components/CardPreview'
import SchnittstellenSection from '../components/SchnittstellenSection'
import StimmeSection from '../components/StimmeSection'
import PreisSection from '../components/PreisSection'
import KontoLoeschenSection from '../components/KontoLoeschenSection'
import DatenExportSection from '../components/DatenExportSection'
import { merken } from '../lib/geraet/speicher'
import { ortAbfragen, ortVerfuegbar } from '../lib/geraet/ort'
import { oeffneExtern } from '../lib/geraet/extern'
import { istApp } from '../lib/plattform'
import { websiteUrl } from '../lib/website'
import { rueckkehrErgebnis } from '../lib/zahlung'
import { ADRESSE_MAX, INHABER_MAX, adressFehler, adressTeile, inhaberFehler } from '../lib/anmeldung'
import { vertragScharf } from '../lib/agb'
import { tarifNeuLaden } from '../tarif'

/**
 * Rueckkehr von Stripe: /zahlung/fertig leitet angemeldet hierher weiter,
 * mit ?zahlung=ok, abbruch oder portal.
 */
function zahlungZurueck() {
  try {
    return rueckkehrErgebnis(new URLSearchParams(window.location.search).get('zahlung'))
  } catch {
    return null
  }
}

export default function Profil() {
  const { t } = useLang()
  const [shop, setShop] = useState(null)
  const [loading, setLoading] = useState(false)
  const [saved, setSaved] = useState(false)
  const [name, setName] = useState('')
  const [zurueck] = useState(zahlungZurueck)

  useEffect(() => {
    if (!zurueck) return undefined
    // Zusatz aus der Adresse nehmen, damit die Meldung beim Neuladen nicht
    // wiederkommt. Den Stand des Routers behalten, sonst stimmt "Zurueck" nicht.
    try {
      const url = new URL(window.location.href)
      url.searchParams.delete('zahlung')
      window.history.replaceState(window.history.state, '', url.pathname + url.search + url.hash)
    } catch { /* Adresse bleibt, nur die Meldung kaeme beim Neuladen wieder */ }
    if (zurueck === 'abbruch') return undefined
    // Die Meldung von Stripe kann ein paar Sekunden nach der Rueckkehr kommen.
    const spaeter = setTimeout(() => { tarifNeuLaden() }, 4000)
    return () => clearTimeout(spaeter)
  }, [zurueck])

  useEffect(() => {
    api.get('/api/shop/me')
        .then(res => {
          setShop(res.data)
          setName(res.data.name)
        })
        .catch(() => {})
  }, [])

  async function saveName(e) {
    e.preventDefault()
    setLoading(true)
    try {
      await api.put('/api/shop/me', { name })
      const shopLocal = JSON.parse(localStorage.getItem('shop') || '{}')
      merken('shop', JSON.stringify({ ...shopLocal, name }))
      setSaved(true)
      setTimeout(() => setSaved(false), 3000)
    } catch {
      alert(t('profil_save_error'))
    } finally {
      setLoading(false)
    }
  }

  if (!shop) return <div style={s.loading}>{t('common_loading')}</div>

  return (
      <div style={s.page}>
        <h1 style={s.title}>{t('profil_title')}</h1>
        <p style={s.subtitle}>{shop.name}</p>

        {zurueck && (
            <div style={zurueck === 'abbruch' ? s.zurueckLeise : s.zurueckOk} role="status">
              {t(`zahlung_zurueck_${zurueck}`)}
            </div>
        )}

        {!istApp() && <PreisSection />}

        <div style={s.card}>
          <h2 style={s.cardTitle}>{t('profil_shop_name')}</h2>
          {saved && <div style={{...s.success, display:'inline-flex', alignItems:'center', gap:6}}><Icon name="check" size={15} strokeWidth={2.4}/>{t('profil_saved')}</div>}
          <form onSubmit={saveName}>
            <input style={s.input} value={name} onChange={e => setName(e.target.value)} required />
            <button style={s.btnPrimary} type="submit" disabled={loading}>
              {loading ? t('profil_saving') : t('profil_save')}
            </button>
          </form>
          <p style={s.hint}>{t('profil_design_moved_hint')}</p>
          <NamensFarbe t={t} shop={shop} name={name} />
        </div>

        {/* Inhaber und Anschrift fuer den AVV. Erst sichtbar, wenn die Zustimmung
            scharf ist (Website: AGB_FASSUNG und AVV_FASSUNG gesetzt; App: laut
            Backend, lib/agb.js vertragScharf): bis dahin keine Aenderung fuer
            Bestandslaeden. Aelteres Backend ohne das Feld: ausblenden. */}
        {vertragScharf(shop) && 'inhaber' in shop && <Vertragsangaben t={t} shop={shop} />}

        <Sperrbildschirm t={t} shop={shop} />
        <Rueckhol t={t} shop={shop} />
        <GoogleBewertung t={t} shop={shop} />
        {/* Mails aus (Admin): Karten gibt es dann immer ohne Anmeldung - nichts zu waehlen. */}
        <AnmeldungOhneMail t={t} shop={shop} />
        <Anmeldefelder t={t} shop={shop} />
        {/* Geburtstagsgruss zaehlt zu den automatischen Nachrichten; gesperrt wird nur nach Testphase und Schonfrist. */}
        <Geburtstagsgruss t={t} shop={shop} />
        <Kundengruppen t={t} />
        {/* Zitat fuer die Startseite - geht erst nach Freigabe im Admin live. */}
        <StimmeSection />
        {/* Nur sichtbar, wenn der Admin die Schnittstelle freigeschaltet hat (sonst Hinweis). */}
        <SchnittstellenSection />
        {/* App: Impressum und Datenschutz (Pflicht bei Apple), im Browser der App.
            ?app=1: ohne Kopf/Fuss der Website, dort steht der Link zu den Preisen. */}
        {istApp() && (
            <div style={s.card}>
              <h2 style={s.cardTitle}>{t('app_recht_title')}</h2>
              <button type="button" style={{ ...s.btnPrimary, marginBottom: 10 }}
                      onClick={() => oeffneExtern(`${websiteUrl()}/impressum?app=1`)}>{t('app_impressum')}</button>
              <button type="button" style={s.btnPrimary}
                      onClick={() => oeffneExtern(`${websiteUrl()}/datenschutz?app=1`)}>{t('app_datenschutz')}</button>
            </div>
        )}
        {/* Alle Daten als ZIP (Data Act). Auch gesperrt und nach "Konto loeschen" bis zur Loeschung. */}
        <DatenExportSection />
        {/* Ganz unten: Konto loeschen (Pflicht bei Apple und Google). */}
        <KontoLoeschenSection loeschungAm={shop.loeschungAm} />
      </div>
  )
}

/**
 * Regeln der Kundengruppen: ab wie vielen Besuchen Stammgast, nach wie
 * vielen Tagen "wird ruhig" bzw. "verloren". Werte und aktuelle Zahlen
 * kommen vom Server; ein aelteres Backend (404) blendet den Block aus.
 */
function Kundengruppen({ t }) {
  const [regeln, setRegeln] = useState(null)   // {stammAb, ruhigTage, verlorenTage}
  const [zahlen, setZahlen] = useState(null)
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    api.get('/api/shop/kunden/gruppen')
        .then(r => { setRegeln(r.data?.regeln || null); setZahlen(r.data?.zahlen || null) })
        .catch(() => setRegeln(null))
  }, [])

  if (!regeln) return null

  function setze(feld, wert) {
    setRegeln(r => ({ ...r, [feld]: wert }))
  }

  async function speichern(e) {
    e.preventDefault()
    setError('')
    setSaving(true)
    try {
      const res = await api.put('/api/shop/kunden/gruppen', {
        stammAb: Number(regeln.stammAb), ruhigTage: Number(regeln.ruhigTage), verlorenTage: Number(regeln.verlorenTage),
      })
      if (res.data?.regeln) setRegeln(res.data.regeln)
      if (res.data?.zahlen) setZahlen(res.data.zahlen)
      setSaved(true)
      setTimeout(() => setSaved(false), 3000)
    } catch (err) {
      setError(err.response?.data?.error || t('profil_save_error'))
    } finally {
      setSaving(false)
    }
  }

  const feld = (key, label, min, max) => (
      <div style={{ marginBottom: 12 }}>
        <label style={s.label}>{label}</label>
        <input style={{ ...s.input, marginBottom: 0, maxWidth: 140 }} type="number" min={min} max={max}
               value={regeln[key] ?? ''} onChange={e => setze(key, e.target.value)} required />
      </div>
  )

  return (
      <div style={s.card}>
        <h2 style={s.cardTitle}>{t('profil_gruppen_title')}</h2>
        <p style={{ ...s.hint, margin: '0 0 16px' }}>{t('profil_gruppen_hint')}</p>

        {saved && (
            <div style={{ ...s.success, display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <Icon name="check" size={15} strokeWidth={2.4} />{t('profil_saved')}
            </div>
        )}
        {error && <div style={s.errorBox}>{error}</div>}

        <form onSubmit={speichern}>
          {feld('stammAb', t('profil_gruppen_stamm'), 2, 50)}
          {feld('ruhigTage', t('profil_gruppen_ruhig'), 7, 180)}
          {feld('verlorenTage', t('profil_gruppen_verloren'), 14, 365)}
          <button style={{ ...s.btnPrimary, marginTop: 6 }} type="submit" disabled={saving}>
            {saving ? t('profil_saving') : t('profil_save')}
          </button>
        </form>
        {zahlen && (
            <p style={s.hint}>
              {t('profil_gruppen_counts', {
                neu: zahlen.NEU ?? 0, stamm: zahlen.STAMMGAST ?? 0, gelegentlich: zahlen.GELEGENTLICH ?? 0,
                ruhig: zahlen.WIRD_RUHIG ?? 0, verloren: zahlen.VERLOREN ?? 0,
              })}
            </p>
        )}
      </div>
  )
}

/**
 * Eigene Farbe fuer den Ladennamen. Wirkt auf der Kundenseite und im
 * Apple-Pass - dort zeichnet der Server den Namen ins Logo, weil Apple den
 * Text sonst immer in der Textfarbe der Karte zeigt. Google waehlt selbst.
 *
 * Darunter die Wallet-Vorschau, eingeklappt: sie laedt die Karten erst beim
 * Aufklappen und nimmt sonst keinen Platz weg.
 */
function NamensFarbe({ t, shop, name }) {
  const [eigene, setEigene] = useState(!!shop.nameColor)
  const [farbe, setFarbe] = useState(shop.nameColor || '#FFFFFF')
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState('')
  const [offen, setOffen] = useState(false)
  const [karten, setKarten] = useState(null)
  const [kartenId, setKartenId] = useState('')

  useEffect(() => {
    if (!offen || karten) return
    api.get('/api/shop/cards')
        // Guthabenkarte: dafuer gibt es keine Vorschau.
        .then(r => { const k = r.data.filter(c => c.type !== 'BALANCE'); setKarten(k); setKartenId(k[0]?.id || '') })
        .catch(() => setKarten([]))
  }, [offen, karten])

  async function speichern() {
    setError('')
    setSaving(true)
    try {
      await api.put('/api/shop/me/name-color', { color: eigene ? farbe : '' })
      setSaved(true)
      setTimeout(() => setSaved(false), 3000)
    } catch (err) {
      setError(err.response?.data?.error || t('profil_save_error'))
    } finally {
      setSaving(false)
    }
  }

  const karte = karten?.find(k => k.id === kartenId)
  // Wie im Karten-Design: Karte zuerst, Laden als Rueckfall.
  const design = karte && {
    colorBackground: karte.colorBackground || '#3C3489',
    colorForeground: karte.colorForeground || '#FFFFFF',
    colorLabel: karte.colorLabel || '#FAC875',
    logoUrl: karte.logoUrl || shop.logoUrl || '',
    logoRing: !!karte.logoRing,
    heroImageUrl: karte.heroImageUrl || '',
    walletStyle: karte.walletStyle || 'number',
    stampIconType: karte.stampIconType || 'preset',
    stampPreset: karte.stampPreset || 'coffee',
    stampColor: karte.stampColor || '#6F4E37',
    emptyStampStyle: karte.emptyStampStyle || 'number',
    stampIconUrl: karte.stampIconUrl || '',
    stampIconUrls: karte.stampIconUrls || [],
  }
  const schwelle = karte?.rewardThreshold || 10

  return (
      <div style={{ marginTop: 18, paddingTop: 16, borderTop: '1px solid #f0f0f0' }}>
        <div style={{ fontSize: 13, fontWeight: 700, color: '#1a1a1a', marginBottom: 4 }}>
          {t('profil_name_color_title')}
        </div>
        <p style={{ ...s.hint, margin: '0 0 12px' }}>{t('profil_name_color_hint')}</p>

        {saved && (
            <div style={{ ...s.success, display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <Icon name="check" size={15} strokeWidth={2.4} />{t('profil_saved')}
            </div>
        )}
        {error && <div style={s.errorBox}>{error}</div>}

        <label style={s.switchRow}>
          <input type="checkbox" checked={eigene} onChange={e => setEigene(e.target.checked)} />
          <span style={s.switchLabel}>{t('profil_name_color_switch')}</span>
        </label>

        {eigene && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 12 }}>
              <input type="color" value={farbe} onChange={e => setFarbe(e.target.value.toUpperCase())}
                     style={{ width: 44, height: 36, border: 'none', background: 'none', padding: 0, cursor: 'pointer' }} />
              <span style={{ fontFamily: 'monospace', fontSize: 13, color: '#555' }}>{farbe}</span>
            </div>
        )}

        <button type="button" style={{ ...s.btnPrimary, marginTop: 14 }} onClick={speichern} disabled={saving}>
          {saving ? t('profil_saving') : t('profil_name_color_save')}
        </button>
        <p style={s.hint}>{t('profil_name_color_delay')}</p>

        <button type="button" onClick={() => setOffen(o => !o)}
                style={{ ...s.btnSecondary, width: '100%', marginTop: 16,
                  display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <span>{offen ? t('profil_preview_hide') : t('profil_preview_show')}</span>
          <span style={{ transform: offen ? 'rotate(180deg)' : 'none', transition: 'transform .2s' }}>▾</span>
        </button>

        {offen && (
            <div style={{ marginTop: 14 }}>
              {karten === null && <p style={s.hint}>{t('common_loading')}</p>}
              {karten?.length === 0 && <p style={s.hint}>{t('profil_preview_none')}</p>}
              {karten?.length > 1 && (
                  <select style={{ ...s.input, marginBottom: 14 }} value={kartenId}
                          onChange={e => setKartenId(e.target.value)}>
                    {karten.map(k => <option key={k.id} value={k.id}>{k.name}</option>)}
                  </select>
              )}
              {design && (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 20, justifyContent: 'center' }}>
                    <ApplePreview design={design} stamps={Math.floor(schwelle / 2)} threshold={schwelle}
                                  rewardText={karte.rewardText} cardName={karte.name} t={t}
                                  cardType={karte.type ?? 'STAMP'}
                                  titel={name} titelFarbe={eigene ? farbe : undefined} />
                    <div>
                      <GooglePreview design={design} stamps={Math.floor(schwelle / 2)} threshold={schwelle}
                                     rewardText={karte.rewardText} cardName={karte.name} t={t}
                                     cardType={karte.type ?? 'STAMP'} ladenName={name} />
                      <p style={{ ...s.hint, textAlign: 'center', maxWidth: 236 }}>{t('profil_preview_google_hint')}</p>
                    </div>
                  </div>
              )}
            </div>
        )}
      </div>
  )
}

/**
 * Sperrbildschirm-Erinnerung: ist die Karte voll, bietet iOS sie in Ladennaehe
 * von selbst auf dem Sperrbildschirm an.
 *
 * Der Standort kommt ueber einen Knopf aus dem Browser (navigator.geolocation,
 * in der App ueber das Geolocation-Plugin)
 * - der Ladenbesitzer steht beim Einrichten ohnehin in seinem Laden. Keine
 * Adresse, keine Koordinaten zum Abtippen, kein Karten-Dienst, kein
 * API-Schluessel.
 *
 * Da die Koordinaten nirgends sichtbar sind, muss die Oberflaeche sagen, DASS
 * ein Standort hinterlegt ist - sonst weiss niemand, ob der Knopf etwas getan
 * hat.
 */
function Sperrbildschirm({ t, shop }) {
  const [enabled, setEnabled] = useState(!!shop.lockScreenEnabled)
  // Koordinaten werden bewusst nicht angezeigt, nur gehalten.
  const [koordinaten, setKoordinaten] = useState(
      shop.latitude != null && shop.longitude != null
          ? { latitude: shop.latitude, longitude: shop.longitude }
          : null)
  const [locating, setLocating] = useState(false)
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState('')
  // Eigener Text statt Standardtext. Leer lassen = Standard.
  const [textFull, setTextFull] = useState(shop.lockScreenTextFull || '')
  const [textProgress, setTextProgress] = useState(shop.lockScreenTextProgress || '')
  // Ab welcher Naehe die Karte auftaucht. Mehr als 100 m laesst iOS nicht zu.
  const [radius, setRadius] = useState(shop.lockScreenRadiusMeter || 100)

  function standortHolen() {
    if (!ortVerfuegbar()) {
      setError(t('profil_lock_geo_unsupported'))
      return
    }
    setError('')
    setLocating(true)
    ortAbfragen(
        pos => {
          setKoordinaten({
            latitude: Number(pos.coords.latitude.toFixed(6)),
            longitude: Number(pos.coords.longitude.toFixed(6)),
          })
          setLocating(false)
        },
        () => {
          setError(t('profil_lock_geo_denied'))
          setLocating(false)
        },
        { enableHighAccuracy: true, timeout: 10000 }
    )
  }

  async function speichern(e) {
    e.preventDefault()
    setError('')
    setSaving(true)
    try {
      await api.put('/api/shop/me/lockscreen', {
        enabled, ...(koordinaten || {}),
        textFull: textFull.trim(),
        textProgress: textProgress.trim(),
        radiusMeter: radius,
      })
      setSaved(true)
      setTimeout(() => setSaved(false), 3000)
    } catch (err) {
      setError(err.response?.data?.error || t('profil_save_error'))
    } finally {
      setSaving(false)
    }
  }

  return (
      <div style={s.card}>
        <h2 style={s.cardTitle}>{t('profil_lock_title')}</h2>
        <p style={{ ...s.hint, margin: '0 0 16px' }}>{t('profil_lock_hint')}</p>

        {saved && (
            <div style={{ ...s.success, display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <Icon name="check" size={15} strokeWidth={2.4} />{t('profil_saved')}
            </div>
        )}
        {error && <div style={s.errorBox}>{error}</div>}

        <form onSubmit={speichern}>
          <label style={s.switchRow}>
            <input type="checkbox" checked={enabled}
                   onChange={e => setEnabled(e.target.checked)}
                   disabled={!koordinaten} />
            <span style={s.switchLabel}>{t('profil_lock_switch')}</span>
          </label>

          {!koordinaten && <p style={s.hint}>{t('profil_lock_needs_location')}</p>}

          <button type="button" style={{ ...s.btnSecondary, width: '100%', margin: '14px 0 0' }}
                  onClick={standortHolen} disabled={locating}>
            {locating ? t('profil_lock_locating')
                : koordinaten ? t('profil_lock_refresh') : t('profil_lock_use_location')}
          </button>

          {koordinaten && (
              <p style={{ ...s.hint, display: 'flex', alignItems: 'center', gap: 6 }}>
                <Icon name="check" size={14} strokeWidth={2.4} />{t('profil_lock_captured')}
              </p>
          )}

          <div style={{ marginTop: 18, paddingTop: 16, borderTop: '1px solid #f0f0f0' }}>
            <div style={{ fontSize: 13, fontWeight: 700, color: '#1a1a1a', marginBottom: 4 }}>
              {t('profil_lock_radius_title')}
            </div>
            <p style={{ ...s.hint, margin: '0 0 12px' }}>{t('profil_lock_radius_hint')}</p>
            <div style={{ display: 'flex', gap: 8 }}>
              {[50, 75, 100].map(m => (
                  <button key={m} type="button" onClick={() => setRadius(m)}
                          style={{ ...s.btnSecondary, flex: 1,
                            background: radius === m ? '#3C3489' : '#f0eeff',
                            color: radius === m ? 'white' : '#3C3489' }}>
                    {m} m
                  </button>
              ))}
            </div>
          </div>

          <div style={{ marginTop: 18, paddingTop: 16, borderTop: '1px solid #f0f0f0' }}>
            <div style={{ fontSize: 13, fontWeight: 700, color: '#1a1a1a', marginBottom: 4 }}>
              {t('profil_lock_text_title')}
            </div>
            <p style={{ ...s.hint, margin: '0 0 12px' }}>{t('profil_lock_text_hint')}</p>

            <label style={s.label}>{t('profil_lock_text_progress')}</label>
            <input style={s.input} maxLength={120} value={textProgress}
                   onChange={e => setTextProgress(e.target.value)}
                   placeholder={t('profil_lock_text_progress_ph')} />

            <label style={{ ...s.label, marginTop: 12 }}>{t('profil_lock_text_full')}</label>
            <input style={s.input} maxLength={120} value={textFull}
                   onChange={e => setTextFull(e.target.value)}
                   placeholder={t('profil_lock_text_full_ph')} />
          </div>

          <button style={{ ...s.btnPrimary, marginTop: 14 }} type="submit" disabled={saving}>
            {saving ? t('profil_saving') : t('profil_save')}
          </button>
        </form>


        <p style={s.hint}>{t('profil_lock_delay_hint')}</p>
      </div>
  )
}


/**
 * Geburtstagsgruss: ab 9 Uhr geht an jede Karte mit Geburtstag heute eine
 * Nachricht, als Kampagne (steht im Verlauf). Braucht den Geburtstag im
 * Anmeldeformular, sonst trifft es niemanden.
 */
function Geburtstagsgruss({ t, shop }) {
  const [enabled, setEnabled] = useState(!!shop.birthdayGreetingEnabled)
  const [text, setText] = useState(shop.birthdayGreetingText || '')
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState('')
  const standard = shop.birthdayGreetingDefault || ''
  const geburtstagAus = (shop.signupBirthday || 'OFF') === 'OFF'

  async function speichern(e) {
    e.preventDefault()
    setError('')
    setSaving(true)
    try {
      await api.put('/api/shop/me/geburtstag', { enabled, text: text.trim() })
      setSaved(true)
      setTimeout(() => setSaved(false), 3000)
    } catch (err) {
      setError(err.response?.data?.error || t('profil_save_error'))
    } finally {
      setSaving(false)
    }
  }

  return (
      <div style={s.card}>
        <h2 style={s.cardTitle}>{t('profil_bday_title')}</h2>
        <p style={{ ...s.hint, margin: '0 0 16px' }}>{t('profil_bday_hint')}</p>

        {saved && (
            <div style={{ ...s.success, display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <Icon name="check" size={15} strokeWidth={2.4} />{t('profil_saved')}
            </div>
        )}
        {error && <div style={s.errorBox}>{error}</div>}
        {geburtstagAus && enabled && <div style={s.errorBox}>{t('profil_bday_needs_field')}</div>}

        <form onSubmit={speichern}>
          <label style={s.switchRow}>
            <input type="checkbox" checked={enabled} onChange={e => setEnabled(e.target.checked)} />
            <span style={s.switchLabel}>{t('profil_bday_switch')}</span>
          </label>

          <div style={{ marginTop: 18, paddingTop: 16, borderTop: '1px solid #f0f0f0' }}>
            <label style={s.label}>{t('profil_bday_text')}</label>
            <input style={s.input} maxLength={160} value={text}
                   onChange={e => setText(e.target.value)}
                   placeholder={standard} />
            <p style={s.hint}>{t('profil_bday_text_hint')}</p>
          </div>

          <button style={{ ...s.btnPrimary, marginTop: 14 }} type="submit" disabled={saving}>
            {saving ? t('profil_saving') : t('profil_save')}
          </button>
        </form>
        <p style={s.hint}>{t('profil_bday_note')}</p>
      </div>
  )
}

/**
 * Inhaber und Anschrift des Ladens (Rechtspruefung Frage 3): bestimmen den
 * Laden im AVV. Neue Laeden geben sie im Assistenten an, Bestandslaeden im
 * Zustimmungs-Dialog - hier lassen sie sich aendern. Der Standort fuer den
 * Scanner bleibt dabei, wie er ist (der steht unter Sperrbildschirm).
 */
function Vertragsangaben({ t, shop }) {
  const teile = adressTeile(shop.adresse) || { strasse: '', plz: '', ort: '' }
  const [inhaber, setInhaber] = useState(shop.inhaber || '')
  const [strasse, setStrasse] = useState(teile.strasse)
  const [plz, setPlz] = useState(teile.plz)
  const [ort, setOrt] = useState(teile.ort)
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState('')
  const [vollstaendig, setVollstaendig] = useState(!!shop.inhaber && !!shop.adresse)

  async function speichern(e) {
    e.preventDefault()
    const f = inhaberFehler(inhaber) || adressFehler({ strasse, plz, ort })
    if (f) { setError(t(f)); return }
    setError('')
    setSaving(true)
    try {
      await api.put('/api/shop/me/vertragsangaben', { inhaber: inhaber.trim(), strasse, plz, ort })
      setVollstaendig(true)
      setSaved(true)
      setTimeout(() => setSaved(false), 3000)
    } catch (err) {
      setError(err.response?.data?.error || t('profil_save_error'))
    } finally {
      setSaving(false)
    }
  }

  return (
      <div style={s.card}>
        <h2 style={s.cardTitle}>{t('zust_angaben_titel')}</h2>
        <p style={{ ...s.hint, margin: '0 0 16px' }}>{t('zust_angaben_text')}</p>
        {saved && (
            <div style={{ ...s.success, display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <Icon name="check" size={15} strokeWidth={2.4} />{t('profil_saved')}
            </div>
        )}
        {error && <div style={s.errorBox}>{error}</div>}
        {!vollstaendig && !error && <div style={s.errorBox}>{t('zust_angaben_fehlen')}</div>}
        <form onSubmit={speichern}>
          <label style={s.label} htmlFor="p-inhaber">{t('zust_inhaber')}</label>
          <input id="p-inhaber" style={s.input} value={inhaber} maxLength={INHABER_MAX} autoComplete="name" required
                 onChange={e => setInhaber(e.target.value)} />
          <label style={s.label} htmlFor="p-strasse">{t('einr_strasse')}</label>
          <input id="p-strasse" style={s.input} value={strasse} maxLength={ADRESSE_MAX.strasse} autoComplete="address-line1" required
                 onChange={e => setStrasse(e.target.value)} />
          <div style={{ display: 'flex', gap: 10 }}>
            <div style={{ flex: '0 0 110px' }}>
              <label style={s.label} htmlFor="p-plz">{t('einr_plz')}</label>
              <input id="p-plz" style={s.input} value={plz} maxLength={ADRESSE_MAX.plz} inputMode="numeric" autoComplete="postal-code" required
                     onChange={e => setPlz(e.target.value)} />
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <label style={s.label} htmlFor="p-ort">{t('einr_ort')}</label>
              <input id="p-ort" style={s.input} value={ort} maxLength={ADRESSE_MAX.ort} autoComplete="address-level2" required
                     onChange={e => setOrt(e.target.value)} />
            </div>
          </div>
          <button style={s.btnPrimary} type="submit" disabled={saving}>
            {saving ? t('profil_saving') : t('profil_save')}
          </button>
        </form>
        <p style={s.hint}>{t('zust_angaben_standort')}</p>
      </div>
  )
}

/** Drei Knoepfe fuer ein Anmeldefeld: nicht abfragen, optional, Pflicht. */
function FeldAuswahl({ t, werte, label, wert, setWert }) {
  return (
      <div style={{ marginBottom: 14 }}>
        <label style={s.label}>{label}</label>
        <div style={{ display: 'flex', gap: 8 }}>
          {werte.map(w => (
              <button key={w} type="button" onClick={() => setWert(w)}
                      style={{ ...s.btnSecondary, flex: 1,
                        background: wert === w ? '#3C3489' : '#f0eeff',
                        color: wert === w ? 'white' : '#3C3489' }}>
                {t(`profil_signup_${w.toLowerCase()}`)}
              </button>
          ))}
        </div>
      </div>
  )
}

/**
 * Karte ohne Anmeldung: der Kunde tippt nichts ein, ein Tipp auf "Karte
 * holen" reicht. Speichert sofort beim Umschalten. Die Folgen stehen offen
 * dabei (kein Name, kein Newsletter, kein Zurueckholen, kein Geschenk) -
 * der Laden soll wissen, was er abwaehlt.
 */
function AnmeldungOhneMail({ t, shop }) {
  // Aelteres Backend kennt den Schalter nicht: dann gar nicht anzeigen,
  // sonst saehe er aus wie "aus" und das Speichern liefe ins Leere.
  const bekannt = typeof shop.signupOhneMail === 'boolean'
  const [an, setAn] = useState(!!shop.signupOhneMail)
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState('')
  if (!bekannt) return null

  async function setze(wert) {
    if (saving || wert === an) return
    setError('')
    setSaving(true)
    try {
      const res = await api.put('/api/shop/me/anmeldung-ohne-mail', { enabled: wert })
      setAn(!!res.data?.signupOhneMail)
      setSaved(true)
      setTimeout(() => setSaved(false), 3000)
    } catch (err) {
      setError(err.response?.data?.error || t('profil_save_error'))
    } finally {
      setSaving(false)
    }
  }

  return (
      <div style={s.card}>
        <h2 style={s.cardTitle}>{t('profil_ohnemail_title')}</h2>
        <p style={{ ...s.hint, margin: '0 0 16px' }}>{t('profil_ohnemail_hint')}</p>

        {saved && (
            <div style={{ ...s.success, display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <Icon name="check" size={15} strokeWidth={2.4} />{t('profil_saved')}
            </div>
        )}
        {error && <div style={s.errorBox}>{error}</div>}

        <div style={{ display: 'flex', gap: 8, marginBottom: 14 }}>
          {[false, true].map(wert => (
              <button key={String(wert)} type="button" disabled={saving} onClick={() => setze(wert)}
                      style={{ ...s.btnSecondary, flex: 1,
                        background: an === wert ? '#3C3489' : '#f0eeff',
                        color: an === wert ? 'white' : '#3C3489' }}>
                {t(wert ? 'profil_ohnemail_an' : 'profil_ohnemail_aus')}
              </button>
          ))}
        </div>
        {an && <p style={s.hint}>{t('profil_ohnemail_folgen')}</p>}
      </div>
  )
}

/**
 * Anmeldeformular: welche Zusatzfelder der Kunde beim Holen der Karte
 * ausfuellt. Name und E-Mail bleiben immer Pflicht. Der Geburtstag schaltet
 * die Zielgruppe "Geburtstag diesen Monat" bei Nachrichten frei.
 */
function Anmeldefelder({ t, shop }) {
  const WERTE = ['OFF', 'OPTIONAL', 'REQUIRED']
  // Aelteres Backend liefert die Felder nicht - dann "aus".
  const [birthday, setBirthday] = useState(shop.signupBirthday || 'OFF')
  const [phone, setPhone] = useState(shop.signupPhone || 'OFF')
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState('')

  async function speichern(e) {
    e.preventDefault()
    setError('')
    setSaving(true)
    try {
      const res = await api.put('/api/shop/me/anmeldefelder', { birthday, phone })
      setBirthday(res.data?.signupBirthday || 'OFF')
      setPhone(res.data?.signupPhone || 'OFF')
      setSaved(true)
      setTimeout(() => setSaved(false), 3000)
    } catch (err) {
      setError(err.response?.data?.error || t('profil_save_error'))
    } finally {
      setSaving(false)
    }
  }

  return (
      <div style={s.card}>
        <h2 style={s.cardTitle}>{t('profil_signup_title')}</h2>
        <p style={{ ...s.hint, margin: '0 0 16px' }}>{t('profil_signup_hint')}</p>

        {saved && (
            <div style={{ ...s.success, display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <Icon name="check" size={15} strokeWidth={2.4} />{t('profil_saved')}
            </div>
        )}
        {error && <div style={s.errorBox}>{error}</div>}

        <form onSubmit={speichern}>
          <FeldAuswahl t={t} werte={WERTE} label={t('profil_signup_birthday')} wert={birthday} setWert={setBirthday} />
          <FeldAuswahl t={t} werte={WERTE} label={t('profil_signup_phone')} wert={phone} setWert={setPhone} />
          <button style={s.btnPrimary} type="submit" disabled={saving}>
            {saving ? t('profil_saving') : t('profil_save')}
          </button>
        </form>
        <p style={s.hint}>{t('profil_signup_note')}</p>
      </div>
  )
}

/**
 * Link zur Google-Bewertung. Erscheint als "Bewerte uns bei Google" auf der
 * Anmeldeseite und der Kartenseite der Kunden. Leer = kein Link. Der Server
 * nimmt nur https an; die Meldung dazu kommt von ihm.
 */
function GoogleBewertung({ t, shop }) {
  // Aelteres Backend liefert das Feld nicht - dann leer starten.
  const [url, setUrl] = useState(shop.googleReviewUrl || '')
  // Was wirklich gespeichert ist - die Erinnerung braucht einen gespeicherten Link.
  const [savedUrl, setSavedUrl] = useState(shop.googleReviewUrl || '')
  const [visits, setVisits] = useState(shop.reviewReminderVisits || 0)
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState('')

  function kurzBestaetigen() {
    setSaved(true)
    setTimeout(() => setSaved(false), 3000)
  }

  async function speichern(e) {
    e.preventDefault()
    setError('')
    setSaving(true)
    try {
      const res = await api.put('/api/shop/me/google-review', { url: url.trim() })
      const neu = res.data?.googleReviewUrl || ''
      setUrl(neu)
      setSavedUrl(neu)
      // Link weg = Erinnerung aus (macht das Backend).
      if (typeof res.data?.reviewReminderVisits === 'number') setVisits(res.data.reviewReminderVisits)
      kurzBestaetigen()
    } catch (err) {
      setError(err.response?.data?.error || t('profil_save_error'))
    } finally {
      setSaving(false)
    }
  }

  async function erinnerung(n) {
    setError('')
    const vorher = visits
    setVisits(n)
    try {
      const res = await api.put('/api/shop/me/bewertungs-erinnerung', { visits: n })
      if (typeof res.data?.reviewReminderVisits === 'number') setVisits(res.data.reviewReminderVisits)
      kurzBestaetigen()
    } catch (err) {
      setVisits(vorher)
      setError(err.response?.data?.error || t('profil_save_error'))
    }
  }

  return (
      <div style={s.card}>
        <h2 style={s.cardTitle}>{t('profil_review_title')}</h2>
        <p style={{ ...s.hint, margin: '0 0 16px' }}>{t('profil_review_hint')}</p>

        {saved && (
            <div style={{ ...s.success, display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <Icon name="check" size={15} strokeWidth={2.4} />{t('profil_saved')}
            </div>
        )}
        {error && <div style={s.errorBox}>{error}</div>}

        <form onSubmit={speichern}>
          <label style={s.label}>{t('profil_review_label')}</label>
          <input style={s.input} type="url" inputMode="url" maxLength={500} value={url}
                 onChange={e => setUrl(e.target.value)}
                 placeholder="https://g.page/r/…/review" />
          <p style={s.hint}>{t('profil_review_how')}</p>
          <button style={{ ...s.btnPrimary, marginTop: 14 }} type="submit" disabled={saving}>
            {saving ? t('profil_saving') : t('profil_save')}
          </button>
        </form>

        {savedUrl && (
            <p style={s.hint}>
              {t('profil_review_preview')}{' '}
              <a href={savedUrl} target="_blank" rel="noopener noreferrer" style={{ color: '#3C3489' }}
                 onClick={istApp() ? e => { e.preventDefault(); oeffneExtern(savedUrl) } : undefined}>
                ⭐ {t('profil_review_link_text')}
              </a>
            </p>
        )}

        <div style={{ marginTop: 20, paddingTop: 16, borderTop: '1px solid #eee' }}>
          <label style={s.label}>{t('profil_remind_title')}</label>
          <p style={{ ...s.hint, margin: '0 0 10px' }}>{t('profil_remind_hint')}</p>
          <select style={{ ...s.input, maxWidth: 280 }} value={visits} disabled={!savedUrl}
                  onChange={e => erinnerung(Number(e.target.value))}>
            <option value={0}>{t('profil_remind_off')}</option>
            {[2, 3, 5, 10].map(n => (
                <option key={n} value={n}>{t('profil_remind_after', { n })}</option>
            ))}
          </select>
          {!savedUrl && <p style={s.hint}>{t('profil_remind_needs_link')}</p>}
        </div>
      </div>
  )
}

/**
 * Rueckhol-Nachricht: wer so viele Tage nicht da war, bekommt einmal eine
 * Nachricht auf seine Wallet-Karte. Der Server prueft stuendlich zwischen
 * 10 und 19 Uhr (RueckholService).
 */
function Rueckhol({ t, shop }) {
  const [enabled, setEnabled] = useState(!!shop.winbackEnabled)
  const [days, setDays] = useState(shop.winbackDays || 14)
  // Leer lassen = Standardtext.
  const [text, setText] = useState(shop.winbackText || '')
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState('')

  async function speichern(e) {
    e.preventDefault()
    setError('')
    setSaving(true)
    try {
      await api.put('/api/shop/me/winback', { enabled, days, text: text.trim() })
      setSaved(true)
      setTimeout(() => setSaved(false), 3000)
    } catch (err) {
      setError(err.response?.data?.error || t('profil_save_error'))
    } finally {
      setSaving(false)
    }
  }

  return (
      <div style={s.card}>
        <h2 style={s.cardTitle}>{t('profil_winback_title')}</h2>
        <p style={{ ...s.hint, margin: '0 0 16px' }}>{t('profil_winback_hint')}</p>

        {saved && (
            <div style={{ ...s.success, display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <Icon name="check" size={15} strokeWidth={2.4} />{t('profil_saved')}
            </div>
        )}
        {error && <div style={s.errorBox}>{error}</div>}

        <form onSubmit={speichern}>
          <label style={s.switchRow}>
            <input type="checkbox" checked={enabled} onChange={e => setEnabled(e.target.checked)} />
            <span style={s.switchLabel}>{t('profil_winback_switch')}</span>
          </label>

          <div style={{ marginTop: 18, paddingTop: 16, borderTop: '1px solid #f0f0f0' }}>
            <div style={{ fontSize: 13, fontWeight: 700, color: '#1a1a1a', marginBottom: 12 }}>
              {t('profil_winback_days_title')}
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              {[14, 21, 30].map(d => (
                  <button key={d} type="button" onClick={() => setDays(d)}
                          style={{ ...s.btnSecondary, flex: 1,
                            background: days === d ? '#3C3489' : '#f0eeff',
                            color: days === d ? 'white' : '#3C3489' }}>
                    {t('profil_winback_days', { n: d })}
                  </button>
              ))}
            </div>
          </div>

          <div style={{ marginTop: 18, paddingTop: 16, borderTop: '1px solid #f0f0f0' }}>
            <label style={s.label}>{t('profil_winback_text')}</label>
            <input style={s.input} maxLength={160} value={text}
                   onChange={e => setText(e.target.value)}
                   placeholder={t('profil_winback_text_ph')} />
            <p style={s.hint}>{t('profil_winback_text_hint')}</p>
          </div>

          <button style={{ ...s.btnPrimary, marginTop: 14 }} type="submit" disabled={saving}>
            {saving ? t('profil_saving') : t('profil_save')}
          </button>
        </form>

        <p style={s.hint}>{t('profil_winback_note')}</p>
      </div>
  )
}


const s = {
  page: { maxWidth: 700, margin: '0 auto' },
  loading: { color: '#888', padding: 40 },
  title: { fontSize: 24, fontWeight: 700, margin: '0 0 4px', color: '#1a1a1a' },
  subtitle: { fontSize: 14, color: '#888', margin: '0 0 24px' },
  // Rueckkehr von Stripe, gleiche Farben wie die Hinweise auf dem Dashboard.
  zurueckOk: { background: '#EEF2FF', border: '1.5px solid #C7CCF5', borderRadius: 12, padding: '14px 18px', marginBottom: 16, fontSize: 14, color: '#555', lineHeight: 1.5 },
  zurueckLeise: { background: '#FFF7E6', border: '1.5px solid #E3B77E', borderRadius: 12, padding: '14px 18px', marginBottom: 16, fontSize: 14, color: '#555', lineHeight: 1.5 },
  card: { background: 'white', borderRadius: 12, padding: 20, marginBottom: 16, boxShadow: '0 2px 8px rgba(0,0,0,0.06)' },
  cardTitle: { fontSize: 16, fontWeight: 600, margin: '0 0 16px', color: '#1a1a1a' },
  success: { background: '#f0fff4', color: '#2C5F2E', padding: '10px 14px', borderRadius: 8, fontSize: 14, marginBottom: 14 },
  errorBox: { background: '#fff0f0', color: '#c00', padding: 10, borderRadius: 8, fontSize: 14, marginBottom: 12 },
  input: { width: '100%', padding: '10px 14px', borderRadius: 8, border: '1.5px solid #e0e0e0', fontSize: 14, outline: 'none', boxSizing: 'border-box', marginBottom: 12 },
  label: { display: 'block', fontSize: 12, fontWeight: 600, color: '#555', marginBottom: 6 },
  btnPrimary: { background: '#3C3489', color: 'white', border: 'none', borderRadius: 10, padding: '12px 20px', fontSize: 14, fontWeight: 600, cursor: 'pointer', width: '100%' },
  btnSecondary: { background: '#f0eeff', color: '#3C3489', border: 'none', borderRadius: 10, padding: '10px 16px', fontSize: 14, fontWeight: 600, cursor: 'pointer' },
  hint: { fontSize: 13, color: '#888', margin: '12px 0 0' },
  switchRow: { display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer' },
  switchLabel: { fontSize: 14, color: '#1a1a1a', fontWeight: 500 },
  tokenBox: { background: '#f0fff4', borderRadius: 10, padding: 16, marginBottom: 16 },
  tokenLabel: { fontSize: 13, fontWeight: 600, color: '#2C5F2E', marginBottom: 8 },
  tokenValue: { fontFamily: 'monospace', fontSize: 12, color: '#1a1a1a', marginBottom: 10, wordBreak: 'break-all' },
  tokenList: { marginBottom: 16 },
  tokenItem: { padding: '10px 0', borderBottom: '1px solid #f0f0f0', fontSize: 14 },
  tokenItemLabel: { fontWeight: 500, color: '#1a1a1a', display: 'block', marginBottom: 4 },
  tokenFull: { fontFamily: 'monospace', color: '#666', fontSize: 11, wordBreak: 'break-all' },
}