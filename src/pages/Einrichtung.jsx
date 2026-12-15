import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useLang } from '../LangContext'
import api from '../api'
import BildCropper from '../components/BildCropper'
import { ApplePreview, PresetIcon } from '../components/CardPreview'
import { blobZuBase64 } from '../lib/bild'
import { PRESET_KEYS, stempelAenderung, stempelBilder } from '../lib/cardDesign'
import { STILL_BEI_FEHLER } from '../lib/apiFehler'
import { supportAusToken } from '../lib/supportZugang'
import {
  ADRESSE_MAX, BRANCHEN, INHABER_MAX, PRAEMIE_MAX, SCHRITTE, adresseText, adressFehler, adressTeile, assistentZeigen, farbeOk,
  inhaberFehler, inhaberPflicht, kartenFelder, originalMitschicken, praemieFehler, startSchritt, vorlageFuer,
} from '../lib/anmeldung'

/**
 * Einrichtungs-Assistent nach der Selbst-Anmeldung (Baustein 2).
 * 1 Inhaber und Adresse (Pflicht; die Adresse wird zum Ladenstandort, beide
 * bestimmen den Laden im AVV, Rechtspruefung Frage 3), 2 Branche (fertige Karte aus
 * der Vorlage), 3 Logo, 4 Stempel, 5 Praemie, 6 Farben. 2 bis 6 lassen sich
 * ueberspringen; wer die Branche ueberspringt, bekommt die neutrale Vorlage.
 * Ab Schritt 3 gibt es deshalb immer eine Karte. Jeder Schritt speichert
 * sofort, damit nichts verloren geht, wenn das Handy zwischendurch zugeht.
 * Backend: /api/shop/me/einrichtung.
 */
export default function Einrichtung() {
  const { t } = useLang()
  const navigate = useNavigate()
  const [stand, setStand] = useState(null)
  const [ladeFehler, setLadeFehler] = useState(false)
  const [schritt, setSchritt] = useState(0)
  const [fertig, setFertig] = useState(false)
  const [laeuft, setLaeuft] = useState(false)
  const [fehler, setFehler] = useState('')
  // Backend sagt 409: Assistent inzwischen zu (z.B. in einem anderen Tab fertig).
  const [geschlossen, setGeschlossen] = useState(false)

  // Schritt 1
  const [inhaber, setInhaber] = useState('')
  const [strasse, setStrasse] = useState('')
  const [plz, setPlz] = useState('')
  const [ort, setOrt] = useState('')
  const [adressHinweis, setAdressHinweis] = useState(null) // { gefunden, anzeige }
  // Karte des Assistenten (vom Backend) und die Felder der Schritte 5 und 6
  const [karte, setKarte] = useState(null)
  const [stempel, setStempel] = useState(() => kartenFelder(null).stempel)
  const [praemie, setPraemie] = useState('')
  const [farben, setFarben] = useState(() => kartenFelder(null).farben)
  // Schritt 3
  const [cropDatei, setCropDatei] = useState(null)
  // Schritt 4 (auch dort wird zugeschnitten): angetippt, aber noch nicht gespeichert. null = wie auf der Karte.
  const [stempelWahl, setStempelWahl] = useState(null)

  function karteUebernehmen(k) {
    const felder = kartenFelder(k)
    setKarte(k || null)
    setStempel(felder.stempel)
    setPraemie(felder.praemie)
    setFarben(felder.farben)
  }

  useEffect(() => {
    const zumDashboard = () => navigate('/', { replace: true })
    // Support-Zugang: gar nicht erst laden, der Assistent ist nur fuer den Laden selbst.
    const support = supportAusToken(localStorage.getItem('token'))
    if (support) { zumDashboard(); return }
    api.get('/api/shop/me/einrichtung', STILL_BEI_FEHLER)
        .then(res => {
          // Schon fertig, nie selbst angemeldet oder aelteres Backend: hier gibt es nichts zu tun.
          if (!assistentZeigen(res.data, support)) { zumDashboard(); return }
          setStand(res.data)
          karteUebernehmen(res.data?.karte)
          // Nach dem Neuladen steht die gespeicherte Adresse wieder in den Feldern.
          const teile = adressTeile(res.data?.adresse)
          if (teile) { setStrasse(teile.strasse); setPlz(teile.plz); setOrt(teile.ort) }
          if (res.data?.inhaber) setInhaber(res.data.inhaber)
          setSchritt(startSchritt(res.data))
        })
        .catch(err => {
          if (err?.response?.status === 409) zumDashboard()
          else setLadeFehler(true)
        })
  }, [navigate])

  // Handy: der Knopf sitzt unten, Titel und Fehlermeldung stehen oben. Ohne
  // das beginnt der naechste Schritt mitten auf der Seite.
  useEffect(() => { window.scrollTo(0, 0) }, [schritt, fertig])
  useEffect(() => { if (fehler) window.scrollTo(0, 0) }, [fehler])

  async function speichern(aufruf) {
    setFehler('')
    setLaeuft(true)
    try {
      return await aufruf()
    } catch (err) {
      // 409: Assistent ist zu. Keine Vorlage mehr anwenden, sondern sagen, wo es weitergeht.
      if (err?.response?.status === 409) setGeschlossen(true)
      else if (err?.response?.status === 429) setFehler(t('anm_err_oft'))
      else setFehler(t('einr_fehler'))
      return null
    } finally {
      setLaeuft(false)
    }
  }

  // Nicht gespeicherte Eingaben verwerfen, sonst zeigt die Vorschau (auch am
  // Ende) eine Praemie oder Farbe, die gar nicht auf der Karte steht.
  async function ueberspringen() {
    // Ohne Branche die neutrale Karte (Backend: SONSTIGES), damit die naechsten
    // Schritte und der Aushang eine Karte haben.
    if (!karte) {
      if (await karteSetzen({})) weiter()
      return
    }
    // Die Vorschau zeigt hier immer die Stempel. Eine Karte von vor der
    // Umstellung zeigt noch Zahlen: auch dann muss das Ergebnis passen.
    if (SCHRITTE[schritt] === 'stempel') { await stempelSpeichern(null); return }
    karteUebernehmen(karte)
    weiter()
  }

  function zurueck() {
    karteUebernehmen(karte)
    setStempelWahl(null)
    setFehler('')
    setSchritt(schritt - 1)
  }

  function weiter() {
    setStempelWahl(null)
    setFehler('')
    if (schritt < SCHRITTE.length - 1) setSchritt(schritt + 1)
    else abschliessen()
  }

  async function abschliessen() {
    const ok = await speichern(() => api.post('/api/shop/me/einrichtung/fertig'))
    if (ok) setFertig(true)
  }

  async function adresseSpeichern(e) {
    e.preventDefault()
    // Schon gespeichert und nur der Hinweis "nicht gefunden" steht da: weiter.
    if (adressHinweis && !adressHinweis.gefunden) { weiter(); return }
    // Inhaber nur, wenn das Backend ihn verlangt (Zustimmung scharf).
    const mitInhaber = inhaberPflicht(stand)
    const inf = mitInhaber ? inhaberFehler(inhaber) : null
    if (inf) { setFehler(t(inf)); return }
    // Nichts geaendert und der Standort sitzt: nicht noch einmal suchen.
    if (stand.standortGesetzt && stand.adresse === adresseText(strasse, plz, ort)
        && (!mitInhaber || (stand.inhaber || '') === inhaber.replace(/\s+/g, ' ').trim())) { weiter(); return }
    const af = adressFehler({ strasse, plz, ort })
    if (af) { setFehler(t(af)); return }
    const res = await speichern(() => api.put('/api/shop/me/einrichtung/adresse',
        mitInhaber ? { strasse, plz, ort, inhaber: inhaber.trim() } : { strasse, plz, ort }))
    if (!res) return
    // Ein aelteres Backend kennt den Inhaber nicht: dann gilt der eingetippte.
    setStand(s => ({ ...s, adresse: res.data.adresse, standortGesetzt: res.data.standortGefunden,
      inhaber: res.data.inhaber ?? (mitInhaber ? inhaber.trim() : s.inhaber) }))
    if (res.data.standortGefunden) {
      setAdressHinweis({ gefunden: true, anzeige: res.data.anzeige })
      weiter()
    } else {
      setAdressHinweis({ gefunden: false })
    }
  }

  async function karteSetzen(daten) {
    const res = await speichern(() => api.put('/api/shop/me/einrichtung/karte', daten))
    // Zusammenfuehren: ein aelteres Backend nennt das eigene Stempelbild hier nicht.
    if (res) karteUebernehmen({ ...karte, ...res.data })
    return !!res
  }

  async function brancheWaehlen(b) {
    // Dieselbe Branche nochmal: die Vorlage wuerde Praemie und Farben zuruecksetzen.
    if (karte && stand.branche === b) { weiter(); return }
    if (await karteSetzen({ branche: b })) {
      setStand(s => ({ ...s, branche: b }))
      weiter()
    }
  }

  async function logoHochladen(blob, original) {
    setCropDatei(null)
    if (!blob) return
    const ok = await speichern(async () => {
      const body = { base64: await blobZuBase64(blob), extension: 'png' }
      if (originalMitschicken(original)) body.originalBase64 = await blobZuBase64(original)
      const res = await api.post('/api/shop/logo', body)
      setStand(s => ({ ...s, logoUrl: res.data?.logoUrl || s?.logoUrl }))
      return true
    })
    // Logo vom Laden auf die Karte uebernehmen (legt sie notfalls an).
    if (ok) await karteSetzen({ logoUebernehmen: true })
  }

  // Gleiche Endpunkte wie im Karten-Editor, die kennt auch ein aelteres Backend.
  // wahl null = Symbol oder Bild der Karte behalten.
  async function stempelSpeichern(wahl) {
    const daten = stempelAenderung(karte, wahl)
    if (!daten) { weiter(); return }
    const res = await speichern(() => api.put(`/api/shop/cards/${karte.id}/design`, daten))
    if (!res) return
    karteUebernehmen({ ...karte, ...res.data })
    weiter()
  }

  async function stempelHochladen(blob, original) {
    setCropDatei(null)
    if (!blob) return
    const res = await speichern(async () => {
      const body = { base64: await blobZuBase64(blob), extension: 'png' }
      if (originalMitschicken(original)) body.originalBase64 = await blobZuBase64(original)
      await api.post(`/api/shop/cards/${karte.id}/stamp-icon`, body)
      // Das Hochladen allein laesst das Symbol stehen.
      return api.put(`/api/shop/cards/${karte.id}/design`, stempelAenderung(karte, { stampIconType: 'upload' }))
    })
    if (!res) return
    karteUebernehmen({ ...karte, ...res.data })
    setStempelWahl(null)
  }

  async function praemieSpeichern(e) {
    e.preventDefault()
    const pf = praemieFehler(praemie)
    if (pf) { setFehler(t(pf)); return }
    if (await karteSetzen({ rewardThreshold: Number(stempel), rewardText: praemie })) weiter()
  }

  async function farbenSpeichern(e) {
    e.preventDefault()
    if (await karteSetzen(farben)) weiter()
  }

  if (ladeFehler) {
    return <div style={st.wrap}><div style={st.card}><p style={st.fehler}>{t('einr_fehler')}</p>
      <Link to="/" style={st.btn}>{t('einr_zum_dashboard')}</Link></div></div>
  }
  if (geschlossen) {
    return <div style={st.wrap}><div style={st.card}><p style={st.text} role="status">{t('einr_geschlossen')}</p>
      <button type="button" style={st.btn} onClick={() => navigate('/', { replace: true })}>{t('einr_zum_dashboard')}</button></div></div>
  }
  if (!stand) return <div className="route-loading">{t('common_loading')}</div>

  if (fertig) {
    return (
        <div style={st.wrap}>
          <div style={{ ...st.card, textAlign: 'center' }}>
            <h1 style={st.titel}>{t('einr_fertig_titel')}</h1>
            <p style={st.text}>{t('einr_fertig_text')}</p>
            <div style={{ ...st.vorschau, marginBottom: 28, textAlign: 'start' }}><Vorschau karte={karte} stempel={stempel} praemie={praemie} farben={farben} logo={stand.logoUrl} t={t} /></div>
            <button type="button" style={st.btn} onClick={() => navigate('/', { replace: true })}>{t('einr_zum_dashboard')}</button>
          </div>
        </div>
    )
  }

  const name = SCHRITTE[schritt]
  const ueberspringbar = schritt > 0
  // Was im Stempel-Schritt gerade gewaehlt ist, sieht man sofort auf der Karte.
  const gezeigt = name === 'stempel' ? { ...karte, ...stempelWahl, walletStyle: 'grid' } : karte
  const eigenesBild = stempelBilder(karte)[0]
  const eigenesGewaehlt = !!eigenesBild && gezeigt?.stampIconType === 'upload'
  const feldLeer = !strasse && !plz && !ort

  return (
      <div style={st.wrap}>
        {cropDatei && (
            <BildCropper datei={cropDatei} form="kreis" ausgabe={600}
                         onFertig={blob => (name === 'stempel' ? stempelHochladen : logoHochladen)(blob, cropDatei)} onAbbrechen={() => setCropDatei(null)} />
        )}
        <div style={st.card}>
          <div style={st.kopf}>
            <span style={st.schrittZahl}>{t('einr_schritt', { n: schritt + 1, gesamt: SCHRITTE.length })}</span>
            <span style={st.kopfTitel}>{t('einr_titel')}</span>
          </div>
          <div style={st.balken} aria-hidden="true">
            <div style={{ ...st.balkenFuell, width: `${((schritt + 1) / SCHRITTE.length) * 100}%` }} />
          </div>
          {fehler && <div style={st.fehler} role="alert">{fehler}</div>}

          {name === 'adresse' && (
              <form onSubmit={adresseSpeichern}>
                <h1 style={st.titel}>{t('einr_adresse_titel')}</h1>
                <p style={st.text}>{t('einr_adresse_text')}</p>
                {inhaberPflicht(stand) && <>
                  <label style={st.label} htmlFor="e-inhaber">{t('zust_inhaber')}</label>
                  <input id="e-inhaber" style={st.input} value={inhaber} required maxLength={INHABER_MAX} autoComplete="name"
                         onChange={e => { setInhaber(e.target.value); setAdressHinweis(null) }} />
                </>}
                <label style={st.label} htmlFor="e-strasse">{t('einr_strasse')}</label>
                <input id="e-strasse" style={st.input} value={strasse} required maxLength={ADRESSE_MAX.strasse} autoComplete="address-line1"
                       onChange={e => { setStrasse(e.target.value); setAdressHinweis(null) }} />
                <div style={st.zeile}>
                  <div style={{ flex: '0 0 110px' }}>
                    <label style={st.label} htmlFor="e-plz">{t('einr_plz')}</label>
                    <input id="e-plz" style={st.input} value={plz} required inputMode="numeric" maxLength={ADRESSE_MAX.plz} autoComplete="postal-code"
                           onChange={e => { setPlz(e.target.value); setAdressHinweis(null) }} />
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <label style={st.label} htmlFor="e-ort">{t('einr_ort')}</label>
                    <input id="e-ort" style={st.input} value={ort} required maxLength={ADRESSE_MAX.ort} autoComplete="address-level2"
                           onChange={e => { setOrt(e.target.value); setAdressHinweis(null) }} />
                  </div>
                </div>
                {stand.adresse && feldLeer && <p style={st.leise}>{stand.adresse}</p>}
                {/* 100 Meter = GeoPruefung.RADIUS_METER im Backend. Gilt fuer den Scanner, nicht fuer NFC. */}
                <div style={st.info}>
                  <div style={st.infoTitel}>{t('einr_adresse_warum')}</div>
                  {t('einr_adresse_darum')}
                </div>
                {inhaberPflicht(stand) && <p style={st.leise}>{t('zust_einr_hinweis')}</p>}
                {adressHinweis && !adressHinweis.gefunden && <div style={st.warn} role="status">{t('einr_adresse_nicht')}</div>}
                {!stand.adresse && <p style={st.leise}>{t('einr_pflicht')}</p>}
                <div style={st.knoepfe}>
                  {/* Nur wenn sich die gespeicherte Adresse nicht in die Felder zerlegen liess. */}
                  {stand.adresse && feldLeer && <button type="button" style={st.btnLeise} onClick={weiter}>{t('einr_weiter')}</button>}
                  <button type="submit" style={st.btn} disabled={laeuft}>{laeuft ? t('einr_speichert') : t('einr_weiter')}</button>
                </div>
              </form>
          )}

          {name === 'branche' && (
              <div>
                {adressHinweis?.gefunden && <div style={st.ok} role="status">{t('einr_adresse_gefunden', { anzeige: adressHinweis.anzeige })}</div>}
                <h1 style={st.titel}>{t('einr_branche_titel')}</h1>
                <p style={st.text}>{t('einr_branche_text')}</p>
                <div style={st.branchen}>
                  {BRANCHEN.map(b => {
                    const v = vorlageFuer(stand.vorlagen, b)
                    const aktiv = stand.branche === b
                    return (
                        <button key={b} type="button" disabled={laeuft} onClick={() => brancheWaehlen(b)}
                                style={{ ...st.branche, ...(aktiv ? st.brancheAktiv : {}) }}>
                          <span style={{ ...st.farbPunkt, background: v?.colorBackground || '#ccc', borderColor: v?.colorLabel || '#ccc' }} aria-hidden="true" />
                          <span style={{ textAlign: 'start' }}>
                            <span style={st.brancheName}>{t('einr_b_' + b)}</span>
                            {v && <span style={st.brancheMeta}><bdi dir="ltr">{v.rewardThreshold} × → {v.rewardText}</bdi></span>}
                          </span>
                        </button>
                    )
                  })}
                </div>
              </div>
          )}

          {name === 'logo' && (
              <div>
                <h1 style={st.titel}>{t('einr_logo_titel')}</h1>
                <p style={st.text}>{t('einr_logo_text')}</p>
                <div style={st.logoZeile}>
                  <div style={st.logoKreis}>
                    {stand.logoUrl ? <img src={stand.logoUrl} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : null}
                  </div>
                  <label style={{ ...st.btnZweit, opacity: laeuft ? 0.6 : 1 }}>
                    {laeuft ? t('einr_logo_laeuft') : stand.logoUrl ? t('einr_logo_andere') : t('einr_logo_btn')}
                    <input type="file" accept="image/*" style={{ display: 'none' }} disabled={laeuft}
                           onChange={e => { const f = e.target.files?.[0]; e.target.value = ''; if (f) setCropDatei(f) }} />
                  </label>
                </div>
              </div>
          )}

          {name === 'stempel' && (
              <div>
                <h1 style={st.titel}>{t('einr_symbol_titel')}</h1>
                <p style={st.text}>{t('einr_symbol_text')}</p>
                <div style={st.symbole}>
                  {PRESET_KEYS.map(key => {
                    const aktiv = !eigenesGewaehlt && (gezeigt?.stampPreset || 'coffee') === key
                    return (
                        <button key={key} type="button" disabled={laeuft} aria-pressed={aktiv}
                                onClick={() => setStempelWahl({ stampIconType: 'preset', stampPreset: key })}
                                style={{ ...st.symbol, ...(aktiv ? st.symbolAktiv : {}) }}>
                          <svg width="34" height="34" viewBox="0 0 34 34" aria-hidden="true">
                            <PresetIcon preset={key} cx={17} cy={17} size={26} color="#3C3489" />
                          </svg>
                          {/* Im Karten-Editor steht bei Punkt und Eckig ein Zeichen vor dem Namen, hier ist es gezeichnet. */}
                          <span>{t(`preset_${key}`).replace(/^[●■]\s*/, '')}</span>
                        </button>
                    )
                  })}
                  {eigenesBild && (
                      <button type="button" disabled={laeuft} aria-pressed={eigenesGewaehlt}
                              onClick={() => setStempelWahl({ stampIconType: 'upload' })}
                              style={{ ...st.symbol, ...(eigenesGewaehlt ? st.symbolAktiv : {}) }}>
                        <img src={eigenesBild} alt="" style={st.symbolBild} />
                        <span>{t('einr_symbol_eigenes')}</span>
                      </button>
                  )}
                </div>
                <label style={{ ...st.btnZweit, display: 'inline-block', marginTop: 14, opacity: laeuft ? 0.6 : 1 }}>
                  {laeuft ? t('einr_speichert') : t(eigenesBild ? 'einr_symbol_andere' : 'einr_symbol_btn')}
                  <input type="file" accept="image/*" style={{ display: 'none' }} disabled={laeuft}
                         onChange={e => { const f = e.target.files?.[0]; e.target.value = ''; if (f) setCropDatei(f) }} />
                </label>
              </div>
          )}

          {name === 'praemie' && (
              <form onSubmit={praemieSpeichern} id="e-praemie">
                <h1 style={st.titel}>{t('einr_praemie_titel')}</h1>
                <p style={st.text}>{t('einr_praemie_text')}</p>
                <label style={st.label} htmlFor="e-stempel">{t('einr_stempel')}</label>
                <input id="e-stempel" style={{ ...st.input, maxWidth: 120 }} type="number" min={1} max={100} required
                       value={stempel} onChange={e => setStempel(e.target.value)} />
                <p style={st.leise}>{t('cards_threshold_tipp')}</p>
                <label style={st.label} htmlFor="e-text">{t('einr_praemie')}</label>
                <input id="e-text" style={st.input} dir="auto" required maxLength={PRAEMIE_MAX} placeholder={t('einr_praemie_ph')}
                       value={praemie} onChange={e => setPraemie(e.target.value)} />
                <p style={st.leise}>{t('einr_praemie_hinweis')}</p>
              </form>
          )}

          {name === 'farben' && (
              <form onSubmit={farbenSpeichern} id="e-farben">
                <h1 style={st.titel}>{t('einr_farben_titel')}</h1>
                <p style={st.text}>{t('einr_farben_text')}</p>
                {[['colorBackground', 'einr_farbe_bg'], ['colorForeground', 'einr_farbe_fg'], ['colorLabel', 'einr_farbe_label']].map(([k, l]) => (
                    <div key={k} style={st.farbZeile}>
                      <input type="color" value={farbeOk(farben[k]) ? farben[k] : '#000000'} aria-label={t(l)}
                             onChange={e => setFarben(f => ({ ...f, [k]: e.target.value.toUpperCase() }))} style={st.farbWahl} />
                      <span style={st.farbName}>{t(l)}</span>
                      <code style={st.farbCode} dir="ltr">{farben[k]}</code>
                    </div>
                ))}
              </form>
          )}

          {/* Im Branchen-Schritt gibt es beim ersten Mal noch keine Karte. */}
          {schritt > 0 && karte && (
              <div style={st.vorschau}>
                <div style={st.vorschauTitel}>{t('einr_vorschau')}</div>
                <Vorschau karte={gezeigt} stempel={stempel} praemie={praemie} farben={farben} logo={stand.logoUrl} t={t} />
              </div>
          )}

          {schritt > 0 && (
              <div style={st.knoepfe}>
                <button type="button" style={st.btnLeise} onClick={zurueck}>{t('einr_zurueck')}</button>
                {ueberspringbar && <button type="button" style={st.btnLeise} disabled={laeuft} onClick={ueberspringen}>{t('einr_ueberspringen')}</button>}
                {name === 'stempel' && <button type="button" style={st.btn} disabled={laeuft} onClick={() => stempelSpeichern(stempelWahl)}>{laeuft ? t('einr_speichert') : t('einr_weiter')}</button>}
                {name === 'praemie' && <button type="submit" form="e-praemie" style={st.btn} disabled={laeuft}>{laeuft ? t('einr_speichert') : t('einr_weiter')}</button>}
                {name === 'farben' && <button type="submit" form="e-farben" style={st.btn} disabled={laeuft}>{laeuft ? t('einr_speichert') : t('einr_weiter')}</button>}
                {name === 'logo' && stand.logoUrl && <button type="button" style={st.btn} disabled={laeuft} onClick={weiter}>{t('einr_weiter')}</button>}
              </div>
          )}
        </div>
      </div>
  )
}

/** Karte wie im Wallet, mit den Werten, die gerade im Formular stehen. */
function Vorschau({ karte, stempel, praemie, farben, logo, t }) {
  const design = {
    ...(karte || {}),
    ...farben,
    logoUrl: karte?.logoUrl || logo || '',
  }
  const ziel = Math.min(Math.max(Number(stempel) || 10, 1), 100)
  // Von links nach rechts: aus "1 Kaffee gratis" wurde auf Arabisch "Kaffee gratis 1".
  return (
      <div dir="ltr" style={{ maxWidth: 300, margin: '0 auto' }}>
        <ApplePreview design={design} stamps={Math.min(3, ziel)} threshold={ziel}
                      rewardText={praemie || karte?.rewardText || ''} cardName={karte?.name || ''} t={t} />
      </div>
  )
}

const st = {
  wrap: { maxWidth: 560, margin: '0 auto' },
  card: { background: 'white', borderRadius: 16, padding: '24px 22px', boxShadow: '0 2px 12px rgba(0,0,0,0.06)' },
  kopf: { display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 12, marginBottom: 8, flexWrap: 'wrap' },
  schrittZahl: { fontSize: 13, fontWeight: 600, color: '#3C3489' },
  kopfTitel: { fontSize: 13, color: 'var(--sk-muted, #777)' },
  balken: { height: 6, borderRadius: 3, background: '#EEECF8', marginBottom: 20, overflow: 'hidden' },
  balkenFuell: { height: '100%', background: '#3C3489', borderRadius: 3, transition: 'width .25s' },
  titel: { fontSize: 22, fontWeight: 700, margin: '0 0 6px', color: 'var(--sk-ink, #1a1a1a)' },
  text: { fontSize: 14, color: '#555', lineHeight: 1.6, margin: '0 0 18px' },
  leise: { fontSize: 13, color: 'var(--sk-muted, #777)', margin: '10px 0 0', lineHeight: 1.5 },
  label: { display: 'block', fontSize: 13, fontWeight: 500, color: '#444', margin: '12px 0 6px' },
  input: { width: '100%', padding: '11px 14px', borderRadius: 8, border: '1.5px solid #e0e0e0', fontSize: 16, boxSizing: 'border-box' },
  zeile: { display: 'flex', gap: 10 },
  fehler: { background: '#fff0f0', color: '#b00', padding: '10px 14px', borderRadius: 8, fontSize: 14, marginBottom: 14 },
  warn: { background: '#FFF7E6', color: '#7A4B00', padding: '10px 14px', borderRadius: 8, fontSize: 14, marginTop: 14, lineHeight: 1.5 },
  info: { background: '#F6F5FF', color: '#555', padding: '12px 14px', borderRadius: 8, fontSize: 13, marginTop: 16, lineHeight: 1.55 },
  infoTitel: { fontWeight: 600, color: '#3C3489', marginBottom: 4 },
  ok: { background: '#EEF7EE', color: '#255C2A', padding: '10px 14px', borderRadius: 8, fontSize: 14, marginBottom: 14, overflowWrap: 'anywhere' },
  knoepfe: { display: 'flex', gap: 10, justifyContent: 'flex-end', alignItems: 'center', marginTop: 22, flexWrap: 'wrap' },
  btn: { padding: '12px 22px', background: '#3C3489', color: 'white', border: 'none', borderRadius: 10, fontSize: 15, fontWeight: 600, cursor: 'pointer', textDecoration: 'none', display: 'inline-block' },
  btnZweit: { padding: '12px 18px', background: '#f0eeff', color: '#3C3489', border: 'none', borderRadius: 10, fontSize: 15, fontWeight: 600, cursor: 'pointer' },
  btnLeise: { padding: '12px 10px', background: 'none', color: 'var(--sk-muted, #777)', border: 'none', fontSize: 14, cursor: 'pointer' },
  branchen: { display: 'grid', gap: 10 },
  branche: { display: 'flex', alignItems: 'center', gap: 14, padding: '14px 16px', border: '1.5px solid #e6e4f2', borderRadius: 12, background: 'white', cursor: 'pointer', fontSize: 15 },
  brancheAktiv: { borderColor: '#3C3489', background: '#F6F5FF' },
  farbPunkt: { width: 34, height: 34, borderRadius: 10, border: '3px solid', flexShrink: 0 },
  brancheName: { display: 'block', fontWeight: 600, color: '#222' },
  brancheMeta: { display: 'block', fontSize: 13, color: 'var(--sk-muted, #777)', marginTop: 2 },
  logoZeile: { display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap' },
  logoKreis: { width: 72, height: 72, borderRadius: '50%', background: '#f0f0f0', overflow: 'hidden', flexShrink: 0 },
  symbole: { display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 10 },
  symbol: { display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6, padding: '12px 6px', border: '1.5px solid #e6e4f2', borderRadius: 12, background: 'white', color: '#222', cursor: 'pointer', fontSize: 13, fontWeight: 600 },
  // Ganzer Rahmen statt nur borderColor: React setzt sonst beim Wechsel die Textfarbe als Rahmen.
  symbolAktiv: { border: '1.5px solid #3C3489', background: '#F6F5FF' },
  symbolBild: { width: 34, height: 34, borderRadius: '50%', objectFit: 'cover' },
  farbZeile: { display: 'flex', alignItems: 'center', gap: 12, padding: '8px 0' },
  farbWahl: { width: 44, height: 44, border: 'none', borderRadius: 10, padding: 2, cursor: 'pointer', flexShrink: 0 },
  farbName: { fontSize: 15, color: '#333', flex: 1 },
  farbCode: { fontSize: 13, color: 'var(--sk-muted, #777)' },
  vorschau: { marginTop: 22, paddingTop: 18, borderTop: '1px solid #eee' },
  vorschauTitel: { fontSize: 13, fontWeight: 600, color: '#555', marginBottom: 10, textAlign: 'center' },
}
