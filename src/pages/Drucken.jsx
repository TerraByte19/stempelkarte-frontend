import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Link, useSearchParams } from 'react-router-dom'
import { useLang } from '../LangContext'
import { languages } from '../i18n'
import api from '../api'
import {
  FORMATE, SPRACHEN, qrGroesse, aufstellerQr, seitenRegel, namenFaktor, druckTexte,
  druckFarben, startSprache,
} from '../lib/druck'
import './Drucken.css'

const baseUrl = import.meta.env.VITE_API_URL || 'http://localhost:8080'

// 1 mm in CSS-Pixeln (96 dpi). Nur fuer die Vorschau-Verkleinerung.
const PX_JE_MM = 96 / 25.4

/** Derselbe QR wie im Dashboard: Laden-Aushang ohne Kunden-ID, 600 px PNG. */
function qrAdresse(cardId) {
  return `${baseUrl}/api/customer/card/${encodeURIComponent(cardId)}/qr-shop`
}

/**
 * Druckvorlagen: Aufkleber (rund/eckig, 8 oder 12 cm) und Aufsteller (A5,
 * A6, Tischaufsteller zum Falten) mit Logo, Ladenname und QR-Code.
 * Gedruckt wird ueber das Druckfenster des Browsers (@media print, @page),
 * ohne PDF-Bibliothek: der Bogen ist in mm gebaut und kommt 1:1 aufs Papier.
 */
export default function Drucken() {
  const { t, lang } = useLang()
  const [params] = useSearchParams()
  const [karten, setKarten] = useState(null)
  const [laden, setLaden] = useState(() => {
    try { return JSON.parse(localStorage.getItem('shop') || '{}') } catch { return {} }
  })
  const [fehler, setFehler] = useState(false)
  const [kartenId, setKartenId] = useState(params.get('karte') || '')
  const [art, setArt] = useState('aufkleber')
  const [rund, setRund] = useState(true)
  const [gross, setGross] = useState(false)
  const [sparen, setSparen] = useState(false)
  // null = noch nicht gewaehlt, dann gilt die Startsprache.
  const [sprachWahl, setSprachWahl] = useState(null)
  const [qrStatus, setQrStatus] = useState('laedt')
  const [logoKaputt, setLogoKaputt] = useState('')

  useEffect(() => {
    api.get('/api/shop/cards')
        .then(res => setKarten(Array.isArray(res.data) ? res.data : []))
        .catch(() => { setKarten([]); setFehler(true) })
    api.get('/api/shop/me')
        .then(res => { if (res.data && typeof res.data === 'object') setLaden(alt => ({ ...alt, ...res.data })) })
        .catch(() => { /* Name und Farben aus dem Login reichen */ })
  }, [])

  const karte = karten?.find(k => k.id === kartenId) || karten?.[0] || null
  const sprache = sprachWahl || startSprache(laden.language, lang)
  const format = art === 'aufkleber' ? (gross ? 'aufkleber12' : 'aufkleber8') : art
  const logoUrl = karte?.logoUrl || laden.logoUrl || ''
  const logo = logoUrl && logoKaputt !== logoUrl ? logoUrl : ''
  const qr = karte ? qrAdresse(karte.id) : ''

  // Neuer QR = neu laden. Status je Adresse merken statt per Effekt
  // zuruecksetzen: sonst blitzt beim Kartenwechsel der alte Stand auf.
  const [qrFuer, setQrFuer] = useState('')
  if (qr !== qrFuer) { setQrFuer(qr); setQrStatus('laedt') }

  // @page gilt fuer das ganze Dokument; nur solange diese Seite offen ist.
  useEffect(() => {
    const el = document.createElement('style')
    el.setAttribute('data-druck', '')
    el.textContent = seitenRegel(format)
    document.head.appendChild(el)
    return () => el.remove()
  }, [format])

  // Portal direkt unter <body>, siehe Drucken.css.
  const [portal] = useState(() => {
    const el = document.createElement('div')
    el.className = 'druck-portal'
    return el
  })
  useEffect(() => {
    document.body.appendChild(portal)
    return () => portal.remove()
  }, [portal])

  if (karten === null) return <div style={s.seite}><p style={s.hint}>{t('common_loading')}</p></div>

  if (!karte) {
    return (
        <div style={s.seite}>
          <Kopf t={t} />
          <div style={s.box}><p style={{ ...s.hint, margin: 0 }}>{t(fehler ? 'druck_fehler' : 'druck_keine_karte')}</p></div>
        </div>
    )
  }

  const v = {
    qr, logo, name: laden.name || '',
    texte: druckTexte(sprache, karte),
    farben: druckFarben(karte, laden, sparen),
    lang: sprache,
    onQr: setQrStatus, onLogoFehler: () => setLogoKaputt(logoUrl),
  }
  const bogen = <Bogen format={format} rund={rund} v={v} t={t} />

  const tipps = ['druck_tipp_groesse']
  if (art === 'aufkleber') tipps.push('druck_tipp_lineal')
  if (art === 'aufkleber' && !gross) tipps.push('druck_tipp_klein')
  if (art === 'zelt') tipps.push('druck_tipp_falten')
  tipps.push('druck_tipp_farbe', 'druck_tipp_scan')

  return (
      <div style={s.seite}>
        <Kopf t={t} />

        <div className="druck-raster">
          <div style={{ ...s.box, minWidth: 0 }}>
            {karten.length > 1 && (
                <Feld label={t('druck_karte')}>
                  <select style={s.input} value={karte.id} onChange={e => setKartenId(e.target.value)}>
                    {karten.map(k => <option key={k.id} value={k.id}>{k.name}</option>)}
                  </select>
                </Feld>
            )}

            <Feld label={t('druck_format')}>
              {['aufkleber', 'a5', 'a6', 'zelt'].map(id => (
                  <label key={id} style={s.wahl}>
                    <input type="radio" name="druck-art" checked={art === id} onChange={() => setArt(id)} />
                    {t(`druck_f_${id}`)}
                  </label>
              ))}
            </Feld>

            {art === 'aufkleber' && (
                <div style={s.zweiSpalten}>
                  <Feld label={t('druck_form')}>
                    <Schalter wert={rund} setze={setRund} an={t('druck_rund')} aus={t('druck_eckig')} />
                  </Feld>
                  <Feld label={t('druck_groesse')}>
                    <Schalter wert={!gross} setze={x => setGross(!x)} an={t('druck_g_8')} aus={t('druck_g_12')} />
                  </Feld>
                </div>
            )}

            <Feld label={t('druck_sprache')}>
              <select style={s.input} value={sprache} onChange={e => setSprachWahl(e.target.value)}>
                {SPRACHEN.map(code => (
                    <option key={code} value={code}>{languages.find(l => l.code === code)?.label || code}</option>
                ))}
              </select>
            </Feld>

            <Feld label={t('druck_farbe')}>
              <Schalter wert={!sparen} setze={x => setSparen(!x)} an={t('druck_farbe_karte')} aus={t('druck_farbe_sparen')} />
            </Feld>

            {!logo && <p style={{ ...s.hint, color: '#8a5a00' }}>{t('druck_kein_logo')}</p>}

            <button type="button" style={{ ...s.btn, opacity: qrStatus === 'ok' ? 1 : 0.5 }}
                    disabled={qrStatus !== 'ok'} onClick={() => window.print()}>
              {qrStatus === 'laedt' ? t('druck_laedt') : t('druck_knopf')}
            </button>
            {qrStatus === 'fehler' && <p style={{ ...s.hint, color: '#b3261e', marginTop: 8 }}>{t('druck_qr_fehler')}</p>}

            <div style={s.tipps}>
              <div style={s.tippsTitel}>{t('druck_tipps_titel')}</div>
              <ul style={s.liste}>
                {tipps.map(k => <li key={k}>{t(k)}</li>)}
              </ul>
            </div>
          </div>

          {/* minWidth 0: sonst zaehlt das unverkleinerte Blatt als Mindestbreite der Spalte. */}
          <div style={{ minWidth: 0 }}>
            <div style={s.vorschauLabel}>{t('druck_vorschau')}</div>
            <Vorschau format={format}>{bogen}</Vorschau>
          </div>
        </div>

        {createPortal(<Bogen format={format} rund={rund} v={{ ...v, onQr: null }} t={t} />, portal)}
      </div>
  )
}

function Kopf({ t }) {
  return (
      <>
        <Link to="/" style={s.zurueck}>{t('druck_zurueck')}</Link>
        <h1 style={s.titel}>{t('druck_titel')}</h1>
        <p style={s.unter}>{t('druck_hint')}</p>
      </>
  )
}

function Feld({ label, children }) {
  return (
      <div style={s.feld}>
        <div style={s.label}>{label}</div>
        {children}
      </div>
  )
}

/** Zwei Knoepfe nebeneinander, einer aktiv. */
function Schalter({ wert, setze, an, aus }) {
  return (
      <div style={s.schalter} role="group">
        <button type="button" aria-pressed={wert} style={{ ...s.schalterKnopf, ...(wert ? s.schalterAktiv : {}) }} onClick={() => setze(true)}>{an}</button>
        <button type="button" aria-pressed={!wert} style={{ ...s.schalterKnopf, ...(!wert ? s.schalterAktiv : {}) }} onClick={() => setze(false)}>{aus}</button>
      </div>
  )
}

/** Verkleinert den Bogen auf die Breite der Spalte. */
function Vorschau({ format, children }) {
  const rahmen = useRef(null)
  const [breite, setBreite] = useState(0)
  const quer = FORMATE[format]?.blatt === 'landscape'
  const blattB = (quer ? 297 : 210) * PX_JE_MM
  const blattH = (quer ? 210 : 297) * PX_JE_MM

  useLayoutEffect(() => {
    const el = rahmen.current
    if (!el) return
    const messen = () => setBreite(el.clientWidth - 32)
    messen()
    const ro = new ResizeObserver(messen)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  const faktor = breite > 0 ? Math.min(1, breite / blattB) : 0.4
  return (
      <div ref={rahmen} className="druck-vorschau-rahmen" style={{ direction: 'ltr' }}>
        <div style={{ width: blattB * faktor, height: blattH * faktor, margin: '0 auto' }}>
          <div className="druck-vorschau-blatt" style={{ transform: `scale(${faktor})`, width: blattB, height: blattH }}>
            {children}
          </div>
        </div>
      </div>
  )
}

/** Ein A4-Bogen im gewaehlten Format. */
function Bogen({ format, rund, v, t }) {
  const f = FORMATE[format]
  const quer = f.blatt === 'landscape'
  const blatt = { width: quer ? '297mm' : '210mm', height: quer ? '210mm' : '297mm' }

  if (f.groesse) {
    return (
        <div className="druck-bogen" style={{ ...blatt, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
          <div style={{
            flex: 1, display: 'grid', alignContent: 'center', justifyContent: 'center',
            gridTemplateColumns: `repeat(${f.spalten}, ${f.groesse}mm)`,
            gridAutoRows: `${f.groesse}mm`, gap: `${f.abstand}mm`,
          }}>
            {Array.from({ length: f.spalten * f.zeilen }, (_, i) => (
                <Aufkleber key={i} d={f.groesse} rund={rund} v={i === 0 ? v : { ...v, onQr: null }} />
            ))}
          </div>
          <Lineal t={t} />
        </div>
    )
  }

  if (format === 'zelt') {
    return (
        <div className="druck-bogen" style={blatt}>
          {/* Obere Haelfte steht beim Falten auf dem Kopf, damit beide Seiten lesbar sind. */}
          <div style={{ height: '148.5mm', transform: 'rotate(180deg)' }}>
            <Zeltseite v={{ ...v, onQr: null }} />
          </div>
          <div style={s.faltlinie}>
            <span style={s.faltText}>{t('druck_falten')}</span>
          </div>
          <div style={{ height: '148.5mm' }}>
            <Zeltseite v={v} />
          </div>
        </div>
    )
  }

  // A5 (2 nebeneinander auf A4 quer) oder A6 (2 x 2 auf A4 hoch)
  return (
      <div className="druck-bogen" style={{
        ...blatt, display: 'grid',
        gridTemplateColumns: `repeat(${f.spalten}, ${f.breite}mm)`,
        gridTemplateRows: `repeat(${f.zeilen}, ${f.hoehe}mm)`,
      }}>
        {Array.from({ length: f.spalten * f.zeilen }, (_, i) => (
            <div key={i} style={{
              position: 'relative',
              // Schnittlinien zwischen den Aufstellern
              borderInlineStart: i % f.spalten ? '0.2mm dashed #9a9a9a' : 'none',
              borderTop: i >= f.spalten ? '0.2mm dashed #9a9a9a' : 'none',
            }}>
              <Aufsteller format={format} b={f.breite} v={i === 0 ? v : { ...v, onQr: null }} />
            </div>
        ))}
      </div>
  )
}

/**
 * QR-Code auf weissem Grund. Das PNG bringt die Ruhezone (4 Module)
 * schon mit; der weisse Rahmen sorgt dafuer, dass sie auch auf farbigem
 * Grund weiss bleibt.
 */
function Qr({ v, mm }) {
  return (
      <div style={{ background: '#fff', padding: `${(mm * 0.02).toFixed(2)}mm`, borderRadius: `${(mm * 0.05).toFixed(2)}mm`, flexShrink: 0 }}>
        <img className="druck-qr" src={v.qr} alt="QR" draggable="false"
             style={{ width: `${mm}mm`, height: `${mm}mm` }}
             onLoad={v.onQr ? () => v.onQr('ok') : undefined}
             onError={v.onQr ? () => v.onQr('fehler') : undefined} />
      </div>
  )
}

function LogoBild({ v, mm }) {
  if (!v.logo) return null
  return (
      <div style={{ width: `${mm}mm`, height: `${mm}mm`, borderRadius: '50%', background: '#fff', overflow: 'hidden', flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <img src={v.logo} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }}
             onError={v.onQr ? v.onLogoFehler : undefined} />
      </div>
  )
}

function Aufkleber({ d, rund, v }) {
  const { hintergrund, schrift, akzent } = v.farben
  const q = qrGroesse(d >= 120 ? 'aufkleber12' : 'aufkleber8', rund)
  const breit = rund ? d * 0.62 : d * 0.86
  return (
      <div dir={v.texte.dir} lang={v.lang} style={{
        fontFamily: 'var(--sk-display)',
        width: `${d}mm`, height: `${d}mm`, boxSizing: 'border-box',
        borderRadius: rund ? '50%' : `${d * 0.07}mm`,
        background: hintergrund, color: schrift,
        border: hintergrund === '#FFFFFF' ? `${d * 0.012}mm solid ${akzent}` : 'none',
        // Schnittkante knapp ausserhalb
        outline: '0.2mm dashed #b5b5b5', outlineOffset: '1.5mm',
        display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
        gap: `${d * 0.025}mm`, padding: `${d * (rund ? 0.1 : 0.06)}mm`, textAlign: 'center',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: `${d * 0.025}mm`, maxWidth: `${breit}mm` }}>
          <LogoBild v={v} mm={d * 0.11} />
          {v.name && (
              <div className="druck-name" style={{ fontSize: `${d * 0.062 * namenFaktor(v.name)}mm`, color: akzent }}>
                {v.name}
              </div>
          )}
        </div>
        <Qr v={v} mm={q} />
        <div style={{ maxWidth: `${breit}mm`, fontSize: `${d * 0.048}mm`, fontWeight: 700, lineHeight: 1.2 }}>
          <span style={{ color: akzent }}>{v.texte.titel}</span>{' '}
          <span style={{ fontWeight: 600 }}>{v.texte.cta}</span>
        </div>
      </div>
  )
}

function Aufsteller({ format, b, v }) {
  const { hintergrund, schrift, akzent } = v.farben
  // Lange Namen und Belohnungen kosten Hoehe; dann wird der QR kleiner (nie unter 3 cm).
  const q = aufstellerQr(format, { name: v.name, logo: !!v.logo, texte: v.texte })
  const pad = b * 0.08
  return (
      <div dir={v.texte.dir} lang={v.lang} style={{
        fontFamily: 'var(--sk-display)',
        position: 'absolute', inset: 0, background: hintergrund, color: schrift,
        display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'space-between',
        padding: `${pad}mm`, textAlign: 'center', boxSizing: 'border-box',
      }}>
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: `${b * 0.025}mm` }}>
          <LogoBild v={v} mm={b * 0.14} />
          {v.name && <div className="druck-name" style={{ fontSize: `${b * 0.07 * namenFaktor(v.name)}mm`, color: akzent }}>{v.name}</div>}
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: `${b * 0.03}mm` }}>
          <div>
            <div className="druck-zeilen2" style={{ fontSize: `${b * 0.095}mm`, fontWeight: 700, color: akzent, lineHeight: 1.05 }}>{v.texte.titel}</div>
            <div className="druck-zeilen2" style={{ fontSize: `${b * 0.05}mm`, fontWeight: 600, marginTop: `${b * 0.01}mm` }}>{v.texte.cta}</div>
          </div>
          <Qr v={v} mm={q} />
          {v.texte.belohnung && (
              <div className="druck-zeilen2" style={s.belohnung(b, hintergrund, schrift)}>{v.texte.belohnung}</div>
          )}
        </div>
        <div className="druck-zeilen2" style={{ fontSize: `${b * 0.032}mm`, opacity: 0.85, fontFamily: 'var(--sk-body)' }}>{v.texte.wallet}</div>
      </div>
  )
}

function Zeltseite({ v }) {
  const { hintergrund, schrift, akzent } = v.farben
  const b = 210
  return (
      <div dir={v.texte.dir} lang={v.lang} style={{
        fontFamily: 'var(--sk-display)',
        height: '100%', boxSizing: 'border-box', background: hintergrund, color: schrift,
        display: 'flex', alignItems: 'center', gap: '10mm', padding: '12mm 14mm',
      }}>
        <Qr v={v} mm={qrGroesse('zelt')} />
        <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: '4mm', textAlign: 'start' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '3.5mm' }}>
            <LogoBild v={v} mm={17} />
            {v.name && <div className="druck-name" style={{ fontSize: `${8 * namenFaktor(v.name)}mm`, color: akzent }}>{v.name}</div>}
          </div>
          <div style={{ fontSize: '13mm', fontWeight: 700, color: akzent, lineHeight: 1.05 }}>{v.texte.titel}</div>
          <div className="druck-zeilen2" style={{ fontSize: '7mm', fontWeight: 600, lineHeight: 1.2 }}>{v.texte.cta}</div>
          {v.texte.belohnung && <div className="druck-zeilen2" style={{ ...s.belohnung(b * 0.62, hintergrund, schrift), alignSelf: 'flex-start' }}>{v.texte.belohnung}</div>}
          <div style={{ fontSize: '4.2mm', opacity: 0.85, fontFamily: 'var(--sk-body)' }}>{v.texte.wallet}</div>
        </div>
      </div>
  )
}

/** Kontrolllinie: gedruckt genau 5 cm, sonst war die Skalierung falsch. */
function Lineal({ t }) {
  return (
      <div style={{ display: 'flex', alignItems: 'center', gap: '3mm', marginBottom: '9mm', color: '#777', fontSize: '3mm', fontFamily: 'var(--sk-body)' }}>
        <div style={{ width: '50mm', height: '2mm', borderLeft: '0.3mm solid #777', borderRight: '0.3mm solid #777', position: 'relative' }}>
          <div style={{ position: 'absolute', left: 0, right: 0, top: '50%', borderTop: '0.3mm solid #777' }} />
        </div>
        <span>{t('druck_lineal')}</span>
      </div>
  )
}

const s = {
  seite: { maxWidth: 1100 },
  zurueck: { display: 'inline-block', fontSize: 13, color: '#3C3489', textDecoration: 'none', marginBottom: 10 },
  titel: { fontSize: '24px', fontWeight: 700, margin: '0 0 4px', color: 'var(--sk-ink)' },
  unter: { fontSize: 14, color: 'var(--sk-muted)', margin: '0 0 20px', lineHeight: 1.5, maxWidth: '62ch' },
  box: { background: 'white', borderRadius: 12, padding: 20, boxShadow: '0 2px 8px rgba(0,0,0,0.06)' },
  hint: { fontSize: 13, color: '#888', margin: '0 0 12px', lineHeight: 1.5 },
  feld: { marginBottom: 16 },
  label: { fontSize: 12, fontWeight: 600, color: '#555', marginBottom: 6 },
  input: { width: '100%', boxSizing: 'border-box', padding: '9px 10px', borderRadius: 8, border: '1.5px solid #e0e0e0', fontSize: 14, background: 'white' },
  wahl: { display: 'flex', alignItems: 'center', gap: 8, fontSize: 14, padding: '6px 0', cursor: 'pointer' },
  zweiSpalten: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '0 12px' },
  schalter: { display: 'flex', gap: 6, flexWrap: 'wrap' },
  schalterKnopf: { flex: '1 1 auto', padding: '8px 10px', borderRadius: 8, border: '1.5px solid #e0e0e0', background: 'white', fontSize: 13, fontWeight: 600, color: '#555', cursor: 'pointer' },
  schalterAktiv: { border: '1.5px solid #3C3489', background: '#f0eeff', color: '#3C3489' },
  btn: { width: '100%', background: '#3C3489', color: 'white', border: 'none', borderRadius: 10, padding: '12px 16px', fontSize: 15, fontWeight: 600, cursor: 'pointer' },
  tipps: { marginTop: 18, paddingTop: 14, borderTop: '1px solid #f0f0f0' },
  tippsTitel: { fontSize: 13, fontWeight: 700, color: '#333', marginBottom: 6 },
  liste: { margin: 0, paddingInlineStart: 18, fontSize: 13, color: '#555', lineHeight: 1.55, display: 'flex', flexDirection: 'column', gap: 4 },
  vorschauLabel: { fontSize: 11, color: '#999', textTransform: 'uppercase', letterSpacing: 0.4, marginBottom: 6 },
  faltlinie: { position: 'absolute', left: 0, right: 0, top: '148.5mm', borderTop: '0.3mm dashed #9a9a9a', height: 0 },
  faltText: { position: 'absolute', insetInlineEnd: '4mm', top: '-4mm', fontSize: '2.6mm', color: '#9a9a9a', background: '#fff', padding: '0 1mm', fontFamily: 'var(--sk-body)' },
  // Belohnung als Band in Gegenfarbe: faellt auf, auch aus zwei Metern.
  belohnung: (b, hintergrund, schrift) => ({
    background: schrift, color: hintergrund, borderRadius: `${b * 0.04}mm`,
    padding: `${b * 0.015}mm ${b * 0.04}mm`, fontSize: `${b * 0.045}mm`, fontWeight: 700, lineHeight: 1.25,
  }),
}
