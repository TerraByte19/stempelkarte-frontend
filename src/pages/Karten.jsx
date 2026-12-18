import { useEffect, useRef, useState } from 'react'
import api from '../api'
import { useLang, dirArrow } from '../LangContext'
import BildCropper from '../components/BildCropper'
import Icon from '../components/Icon'
import { ApplePreview, GooglePreview } from '../components/CardPreview'
import PointsSettings from '../components/PointsSettings'
import RewardCatalog from '../components/RewardCatalog'
import WillkommenSettings from '../components/WillkommenSettings'
import StufenSettings from '../components/StufenSettings'
import ScanNachrichtenSettings from '../components/ScanNachrichtenSettings'
import { ANGEBOTENE_KARTENARTEN } from '../lib/kartenarten'
import { artenZurWahl, designDerStempelkarte, istGeerbt, unveraendert } from '../lib/guthaben'

import AufkleberSettings from '../components/AufkleberSettings'
import NfcFilialen from '../components/NfcFilialen'
import KartenFilialen from '../components/KartenFilialen'
import PaketSettings from '../components/PaketSettings'
import WalletTest from '../components/WalletTest'

// Kartentypen; MEMBER, PACKAGE und BALANCE brauchen weder Praemie noch Stempel-Design.
const TYPEN = { STAMP: 'cards_type_stamp', POINTS: 'cards_type_points', MEMBER: 'cards_type_member', PACKAGE: 'cards_type_package', BALANCE: 'cards_type_balance' }
import { DEFAULT_DESIGN, MAX_STEMPEL_BILDER, stempelBilder, PRESET_KEYS } from '../lib/cardDesign'
import { blobZuBase64 } from '../lib/bild'
import { BILD_ARTEN, bildAnfrage, designNachUpload, istVorschau, ladenLogoFehlt } from '../lib/kartenBilder'
import { formatierePunkte } from '../lib/pointsOf'
import { paketText } from '../lib/paketText'
import { vorschauAnfrage } from '../lib/walletVorschau'
import { mitPassenderSchrift, schwerLesbar } from '../lib/kontrast'

// Dieselbe Grenze prueft der Server beim Umbenennen.
const MAX_NAME = 18
// Name neben dem Logo im Apple-Pass (Card.WALLET_NAME_MAX im Backend).
const MAX_WALLET_NAME = 20
// Wie Card.WILLKOMMEN_STANDARD im Backend: steht auf der Karte, wenn der
// Laden keinen eigenen Text eintraegt.
const WILLKOMMEN_STANDARD = 'Erster Kaffee geht auf uns'

// Felder des Willkommens-Abschnitts, die mit dem Speichern-Knopf zum Server
// gehen. Leer = Standard; ein aelterer Server ignoriert die Design-Felder.
const WILLKOMMEN_FELDER = ['text', 'title', 'hint', 'imageUrl', 'colorBackground', 'colorForeground', 'colorLabel']
// Welche Texte die gesperrte Karte zeigt. Fehlt = aus.
const WILLKOMMEN_SCHALTER = ['showTitle', 'showGift', 'showHint']

function willkommenAus(data) {
  const w = { enabled: !!data.enabled, offen: data.offen || 0, eingeloest: data.eingeloest || 0 }
  for (const f of WILLKOMMEN_FELDER) w[f] = data[f] || ''
  for (const f of WILLKOMMEN_SCHALTER) w[f] = !!data[f]
  return w
}

function willkommenGeaendert(a, b) {
  return a.enabled !== b.enabled
    || WILLKOMMEN_FELDER.some(f => (a[f] || '').trim() !== (b[f] || '').trim())
    || WILLKOMMEN_SCHALTER.some(f => !!a[f] !== !!b[f])
}

// Steht am Namensfeld und ueber der Google-Vorschau, damit man beides
// zusammenbringt: dieser Name ist der, den Android zeigt.
/** Helle Farbe (z. B. Creme)? Relative Helligkeit nach WCAG, Schwelle 0,6. */
function istHell(hex) {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex || '')
  if (!m) return false
  const n = parseInt(m[1], 16)
  const kanal = c => { c /= 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4 }
  const l = 0.2126 * kanal((n >> 16) & 255) + 0.7152 * kanal((n >> 8) & 255) + 0.0722 * kanal(n & 255)
  return l > 0.6
}

function AndroidAbzeichen() {
  return <span style={s.androidBadge}>Android</span>
}

// ─── Komplettes Design Panel ─────────────────────────────────────────────────

// wartend / onWartend: Bilder einer Karte, die es noch nicht gibt (siehe nimmBild).
function DesignPanel({ design, onChange, cardId=null, wartend={}, onWartend=null, t,
                      zeigeStempelDesign=true }) {
  const logoRef = useRef()
  const heroRef = useRef()
  const stampRef = useRef()
  const stampMehrRef = useRef()
  const stripRef = useRef()
  const [uploading, setUploading] = useState('')
  // Bild-Zuschnitt-Dialog: {datei, zuschnitt, aufFertig}
  const [cropper, setCropper] = useState(null)
  const d = design

  // Datei ausgewaehlt -> erst zuschneiden lassen, dann hochladen
  function waehleBild(e, art, aufFertig) {
    const f = e.target.files && e.target.files[0]
    e.target.value = ''            // gleiche Datei erneut waehlbar
    if (f) setCropper({ datei: f, zuschnitt: BILD_ARTEN[art].zuschnitt,
      aufFertig: aufFertig || (blob => nimmBild(art, blob, f)) })
  }

  async function upload(art, blob, original, originalUrl) {
    setUploading(art)
    try {
      const res = await api.post(`/api/shop/cards/${cardId}/${BILD_ARTEN[art].pfad}`,
        await bildAnfrage(blob, original, originalUrl))
      onChange(designNachUpload(d, art, res.data, originalUrl))
    } catch { alert(t('common_upload_failed')) }
    setUploading('')
  }

  // Weiteres Stempel-Bild anhaengen. Die Bilder wechseln sich im Raster ab.
  async function weiteresStempelBild(blob) {
    if (!blob || !cardId) return
    setUploading('stamp')
    try {
      const base64 = await blobZuBase64(blob)
      const res = await api.post(`/api/shop/cards/${cardId}/stamp-icons`, { base64, extension: 'png' })
      onChange({ ...d, ...res.data })
    } catch { alert(t('common_upload_failed')) }
    setUploading('')
  }

  // Reihenfolge aendern oder ein Bild entfernen: der Server bekommt die
  // neue Liste und nimmt nur Bilder an, die schon an der Karte haengen.
  async function ordneStempelBilder(urls) {
    if (!cardId) return
    setUploading('stamp')
    try {
      const res = await api.put(`/api/shop/cards/${cardId}/stamp-icons`, { urls })
      onChange({ ...d, ...res.data })
    } catch { alert(t('common_error_generic')) }
    setUploading('')
  }

  // Original zum erneuten Zuschneiden: die noch nicht hochgeladene Datei,
  // sonst die gespeicherte Adresse.
  const originalVon = art => wartend[art]?.original || d[BILD_ARTEN[art].original]

  async function bearbeite(art) {
    const original = originalVon(art)
    if (!original) return
    const { zuschnitt } = BILD_ARTEN[art]
    if (original instanceof Blob) {
      setCropper({ datei: original, zuschnitt, aufFertig: blob => nimmBild(art, blob, original) })
      return
    }
    try {
      const r = await fetch(original, { mode: 'cors' })
      const datei = await r.blob()
      setCropper({ datei, zuschnitt, aufFertig: blob => nimmBild(art, blob, datei, original) })
    } catch { alert(t('common_upload_failed')) }
  }

  // Im Erstell-Modus (keine cardId) NICHT sofort hochladen: Logo und Banner
  // ueberschrieben sonst die Bilder des Ladens und damit die aller Karten, die
  // sie zeigen - auch wenn die neue Karte nie angelegt wird. Stattdessen lokal
  // als Vorschau zeigen und die Datei nach oben geben; createCard laedt sie
  // nach dem Anlegen an die frische Karte hoch.
  function nimmBild(art, blob, original, originalUrl) {
    if (!blob) return
    if (cardId) {
      upload(art, blob, original, originalUrl)
    } else {
      const reader = new FileReader()
      reader.onload = (ev) => {
        onChange({ ...d, [BILD_ARTEN[art].bild]: ev.target.result })  // lokale Data-URL als Vorschau
        onWartend(art, { blob, original })
      }
      reader.readAsDataURL(blob)
    }
  }

  function entferneBild(art) {
    onChange({ ...d, [BILD_ARTEN[art].bild]: '' })
    if (!cardId) onWartend(art, null)
  }

  const cropDialog = cropper && (
    <BildCropper
      datei={cropper.datei}
      {...cropper.zuschnitt}
      onFertig={(blob) => { const cb = cropper.aufFertig; setCropper(null); if (blob) cb(blob) }}
      onAbbrechen={() => setCropper(null)}
    />
  )

  return (
      <div>
        {cropDialog}
        {/* ── Farben ── */}
        <div style={dp.section}>
          <div style={dp.sectionTitle}>{t('design_colors')}</div>
          {[
            {label:t('design_color_bg'), key:'colorBackground'},
            {label:t('design_color_fg'),   key:'colorForeground'},
            {label:t('design_color_label'), key:'colorLabel'},
          ].map(({label,key})=>(
              <div key={key} style={dp.field}>
                <label style={dp.label}>{label}</label>
                <div style={{display:'flex',gap:8,alignItems:'center'}}>
                  <input type="color" value={d[key]} onChange={e=>onChange({...d,[key]:e.target.value})}
                         style={{width:40,height:40,border:'none',borderRadius:8,cursor:'pointer',padding:2,flexShrink:0}}/>
                  <input style={dp.input} value={d[key]} onChange={e=>onChange({...d,[key]:e.target.value})} placeholder="#3C3489"/>
                </div>
              </div>
          ))}
          {/* Schwer lesbare Schrift (WCAG-Kontrast unter 3:1). Nur ein
              Hinweis: geaendert wird erst mit dem Knopf. */}
          {schwerLesbar(d).length > 0 && (
              <div role="status" style={dp.kontrast}>
                <div style={{fontWeight:700}}>{t('kontrast_schwer')}</div>
                <button type="button" style={{...dp.uploadBtn,marginTop:8}} onClick={()=>onChange(mitPassenderSchrift(d))}>
                  {t('kontrast_knopf')}
                </button>
                <div style={{marginTop:6,color:'#8a6d3b'}}>{t('profil_preview_google_hint')}</div>
              </div>
          )}
        </div>

        {/* ── Logo ── */}
        <div style={dp.section}>
          <div style={dp.sectionTitle}>{t('design_logo')}</div>
          <div style={{display:'flex',alignItems:'center',gap:12}}>
            <div style={{width:52,height:52,borderRadius:10,background:'#f0f0f0',display:'flex',alignItems:'center',justifyContent:'center',overflow:'hidden',flexShrink:0}}>
              {d.logoUrl ? <img src={d.logoUrl} alt="" style={{width:'100%',height:'100%',objectFit:'cover'}}/> : <span style={{fontSize:11,color:'#aaa'}}>SK</span>}
            </div>
            <div>
              <div style={{display:'flex',gap:8,flexWrap:'wrap'}}>
                <button style={dp.uploadBtn} onClick={()=>logoRef.current?.click()} disabled={uploading==='logo'}>
                  {uploading==='logo'?t('common_loading'):t('profil_logo_upload')}
                </button>
                {originalVon('logo') && (
                    <button style={dp.uploadBtn} disabled={uploading==='logo'}
                            onClick={()=>bearbeite('logo')}>
                      {t('common_edit')}
                    </button>
                )}
              </div>
              <div style={{fontSize:11,color:'#aaa',marginTop:4}}>{t('design_logo_hint')}</div>
            </div>
            <input ref={logoRef} type="file" accept="image/*" style={{display:'none'}}
                   onChange={e=>waehleBild(e, 'logo')}/>
          </div>
        </div>

        {/* ── Logo Ring ── */}
        <div style={dp.section}>
          <div style={dp.sectionTitle}>{t('design_logo_ring')}</div>
          <div style={dp.row2}>
            {[{val:false,label:t('common_off')},{val:true,label:t('common_on')}].map(({val,label})=>(
                <div key={String(val)} style={{...dp.card,...(!!d.logoRing===val?dp.active:{})}} onClick={()=>onChange({...d,logoRing:val})}>
                  <div style={dp.cardLabel}>{label}</div>
                </div>
            ))}
          </div>
        </div>

        {/* ── Banner ── */}
        <div style={dp.section}>
          <div style={dp.sectionTitle}>{t('design_banner')}</div>
          {d.heroImageUrl ? (
              <img src={d.heroImageUrl} alt="" style={{width:'100%',height:70,objectFit:'cover',borderRadius:8,marginBottom:8}}/>
          ) : (
              <div style={{width:'100%',height:50,background:'#f5f5f7',borderRadius:8,display:'flex',alignItems:'center',justifyContent:'center',marginBottom:8}}>
                <span style={{fontSize:12,color:'#bbb'}}>{t('profil_hero_none')}</span>
              </div>
          )}
          <div style={{display:'flex',gap:8,alignItems:'center',flexWrap:'wrap'}}>
            <button style={dp.uploadBtn} onClick={()=>heroRef.current?.click()} disabled={uploading==='hero'}>
              {uploading==='hero'?t('common_loading'):d.heroImageUrl?t('design_banner_change'):t('profil_hero_upload')}
            </button>
            {originalVon('hero') && (
                <button style={dp.uploadBtn} disabled={uploading==='hero'}
                        onClick={()=>bearbeite('hero')}>
                  {t('common_edit')}
                </button>
            )}
            {d.heroImageUrl && (
                <button style={dp.removeBtn} onClick={()=>entferneBild('hero')} disabled={uploading==='hero'}>
                  {t('common_remove')}
                </button>
            )}
          </div>
          <div style={{fontSize:11,color:'#aaa',marginTop:4}}>{t('design_banner_hint')}</div>
          <input ref={heroRef} type="file" accept="image/*" style={{display:'none'}}
                 onChange={e=>waehleBild(e, 'hero')}/>
        </div>

        {/* ── Wallet-Stil ── */}
        {/* Stempelkarte: Zahlen oder Raster, wie gehabt. Punktekarte: Zahlen
           oder ein eigenes Bild. Balken, Ring und Fuellstand kann das
           Backend weiterhin zeichnen, stehen aber nicht zur Auswahl -
           ein Laden soll sich nicht durch sechs Varianten arbeiten. */}
        <div style={dp.section}>
          <div style={dp.sectionTitle}>{t('design_wallet_style')}</div>
          <div style={dp.row2}>
            {[
              {val:'number',label:t('design_style_numbers'),desc:t('design_style_numbers_desc')},
              ...(zeigeStempelDesign
                ? [{val:'grid',label:t('design_style_grid'),desc:t('design_style_grid_desc')}]
                : [{val:'foto',label:t('design_style_photo'),desc:t('design_style_photo_desc')}]),
            ].map(({val,label,desc})=>(
                <div key={val} style={{...dp.card,...(d.walletStyle===val?dp.active:{})}} onClick={()=>onChange({...d,walletStyle:val})}>
                  <div style={dp.cardLabel}>{label}</div><div style={dp.cardDesc}>{desc}</div>
                </div>
            ))}
          </div>
        </div>

        {/* ── Streifenbild (nur beim Foto-Stil) ── */}
        {d.walletStyle==='foto' && (
        <div style={dp.section}>
          <div style={dp.sectionTitle}>{t('design_strip')}</div>
          {d.stripImageUrl ? (
              <img src={d.stripImageUrl} alt="" style={{width:'100%',aspectRatio:'375 / 144',objectFit:'cover',borderRadius:8,marginBottom:8,display:'block'}}/>
          ) : (
              <div style={{width:'100%',height:50,background:'#f5f5f7',borderRadius:8,display:'flex',alignItems:'center',justifyContent:'center',marginBottom:8}}>
                <span style={{fontSize:12,color:'#bbb'}}>{t('design_strip_none')}</span>
              </div>
          )}
          <div style={{display:'flex',gap:8,alignItems:'center',flexWrap:'wrap'}}>
            <button style={dp.uploadBtn} onClick={()=>stripRef.current?.click()} disabled={uploading==='strip'}>
              {uploading==='strip'?t('common_loading'):d.stripImageUrl?t('common_change'):t('common_upload')}
            </button>
            {originalVon('strip') && (
                <button style={dp.uploadBtn} disabled={uploading==='strip'}
                        onClick={()=>bearbeite('strip')}>
                  {t('common_edit')}
                </button>
            )}
            {d.stripImageUrl && (
                <button style={dp.removeBtn} onClick={()=>entferneBild('strip')} disabled={uploading==='strip'}>
                  {t('common_remove')}
                </button>
            )}
          </div>
          <div style={{fontSize:11,color:'#aaa',marginTop:4}}>{t('design_strip_hint')}</div>
          <input ref={stripRef} type="file" accept="image/*" style={{display:'none'}}
                 onChange={e=>waehleBild(e, 'strip')}/>
        </div>
        )}

        {/* Stempel-Icon, -Farbe und leere Stempel zeichnen auf einer
           Punktekarte nichts - dort gibt es kein Raster. */}
        {zeigeStempelDesign && (<>

        {/* ── Stempel-Icon ── */}
        <div style={dp.section}>
          <div style={dp.sectionTitle}>{t('design_stamp_icon')}</div>
          <div style={dp.row2}>
            {[{val:'preset',label:t('design_icon_preset')},{val:'upload',label:t('design_icon_upload')}].map(({val,label})=>(
                <div key={val} style={{...dp.card,...(d.stampIconType===val?dp.active:{})}} onClick={()=>onChange({...d,stampIconType:val})}>
                  <div style={dp.cardLabel}>{label}</div>
                </div>
            ))}
          </div>
          {d.stampIconType==='preset' && (
              <div style={{display:'flex',gap:6,flexWrap:'wrap',marginTop:8}}>
                {PRESET_KEYS.map(key=>(
                    <div key={key} style={{...dp.preset,...(d.stampPreset===key?dp.presetActive:{})}} onClick={()=>onChange({...d,stampPreset:key})}>{t(`preset_${key}`)}</div>
                ))}
              </div>
          )}
          {d.stampIconType==='upload' && stempelBilder(d).length>1 && (
              <div style={{marginTop:8}}>
                <div style={{display:'flex',gap:10,flexWrap:'wrap'}}>
                  {stempelBilder(d).map((url,i,alle)=>(
                      <div key={url} style={{display:'flex',flexDirection:'column',alignItems:'center',gap:3}}>
                        <img src={url} alt="" style={{width:40,height:40,borderRadius:8,objectFit:'cover',border:'2px solid #e0e0e0'}}/>
                        <div style={{fontSize:10,fontWeight:700,color:'#888'}}>{i+1}</div>
                        <div style={{display:'flex',gap:3}}>
                          {i>0 && (
                              <button style={dp.miniBtn} disabled={uploading==='stamp'} title={t('design_stamp_earlier')} aria-label={t('design_stamp_earlier')}
                                      onClick={()=>{ const n=[...alle]; [n[i-1],n[i]]=[n[i],n[i-1]]; ordneStempelBilder(n) }}>
                                {document.documentElement.dir==='rtl'?'›':'‹'}
                              </button>
                          )}
                          <button style={dp.miniBtn} disabled={uploading==='stamp'} title={t('common_remove')} aria-label={t('common_remove')}
                                  onClick={()=>ordneStempelBilder(alle.filter((_,j)=>j!==i))}>×</button>
                        </div>
                      </div>
                  ))}
                </div>
              </div>
          )}
          {d.stampIconType==='upload' && stempelBilder(d).length<=1 && (
              <div style={{display:'flex',alignItems:'center',gap:10,marginTop:8,flexWrap:'wrap'}}>
                {d.stampIconUrl && <img src={d.stampIconUrl} alt="" style={{width:36,height:36,borderRadius:8,objectFit:'cover',border:'2px solid #e0e0e0'}}/>}
                <button style={dp.uploadBtn} onClick={()=>stampRef.current?.click()} disabled={uploading==='stamp'}>
                  {uploading==='stamp'?t('common_loading'):d.stampIconUrl?t('common_change'):t('common_upload')}
                </button>
                {originalVon('stamp') && (
                    <button style={dp.uploadBtn} disabled={uploading==='stamp'}
                            onClick={()=>bearbeite('stamp')}>
                      {t('common_edit')}
                    </button>
                )}
                <input ref={stampRef} type="file" accept="image/*" style={{display:'none'}}
                       onChange={e=>waehleBild(e, 'stamp')}/>
              </div>
          )}
          {/* Weitere Bilder erst an einer gespeicherten Karte und nur, wenn
             der Server Listen kennt (mehrereStempelBilder kommt aus der
             Design-Antwort). */}
          {d.stampIconType==='upload' && cardId && d.mehrereStempelBilder && stempelBilder(d).length>=1 && (
              <div style={{marginTop:8}}>
                {stempelBilder(d).length<MAX_STEMPEL_BILDER && (
                    <button style={dp.uploadBtn} onClick={()=>stampMehrRef.current?.click()} disabled={uploading==='stamp'}>
                      {uploading==='stamp'?t('common_loading'):t('design_stamp_more')}
                    </button>
                )}
                <div style={{fontSize:11,color:'#aaa',marginTop:4}}>{t('design_stamp_multi_hint',{n:MAX_STEMPEL_BILDER})}</div>
                <input ref={stampMehrRef} type="file" accept="image/*" style={{display:'none'}}
                       onChange={e=>waehleBild(e, 'stamp', weiteresStempelBild)}/>
              </div>
          )}
        </div>

        {/* ── Stempel-Farbe ── */}
        <div style={dp.section}>
          <div style={dp.sectionTitle}>{t('design_stamp_color')}</div>
          <div style={{display:'flex',gap:8,alignItems:'center',flexWrap:'wrap'}}>
            {['#6F4E37','#FFD700','#E74C3C','#2ECC71','#3498DB','#9B59B6','#1A1A1A','#FFFFFF'].map(c=>(
                <div key={c} style={{width:26,height:26,borderRadius:'50%',background:c,cursor:'pointer',flexShrink:0,
                  border:d.stampColor===c?'3px solid #3C3489':'2px solid #e0e0e0',
                  transform:d.stampColor===c?'scale(1.25)':'scale(1)',transition:'transform 0.1s'}}
                     onClick={()=>onChange({...d,stampColor:c})}/>
            ))}
            <input type="color" value={d.stampColor} onChange={e=>onChange({...d,stampColor:e.target.value})}
                   style={{width:28,height:28,borderRadius:'50%',border:'2px solid #e0e0e0',padding:2,cursor:'pointer'}}/>
          </div>
        </div>

        {/* ── Leere Stempel ── */}
        <div style={dp.section}>
          <div style={dp.sectionTitle}>{t('design_empty_stamps')}</div>
          <div style={dp.row2}>
            {[{val:'number',label:t('design_empty_number')},{val:'faded',label:t('design_empty_faded')}].map(({val,label})=>(
                <div key={val} style={{...dp.card,...(d.emptyStampStyle===val?dp.active:{})}} onClick={()=>onChange({...d,emptyStampStyle:val})}>
                  <div style={dp.cardLabel}>{label}</div>
                </div>
            ))}
          </div>
        </div>
        </>)}
      </div>
  )
}

const dp = {
  section: {marginBottom:16},
  sectionTitle: {fontSize:11,fontWeight:800,color:'#888',marginBottom:10,textTransform:'uppercase',letterSpacing:0.8},
  field: {marginBottom:10},
  label: {fontSize:12,fontWeight:500,color:'#555',marginBottom:5,display:'block'},
  input: {flex:1,padding:'8px 12px',borderRadius:8,border:'1.5px solid #e0e0e0',fontSize:13,outline:'none',boxSizing:'border-box'},
  row2: {display:'grid',gridTemplateColumns:'1fr 1fr',gap:8},
  card: {border:'2px solid #e8e8e8',borderRadius:8,padding:'9px 12px',cursor:'pointer',background:'#fafafa'},
  active: {border:'2px solid #3C3489',background:'#f0eeff'},
  cardLabel: {fontSize:12,fontWeight:700,color:'#1a1a1a',marginBottom:1},
  cardDesc: {fontSize:10,color:'#999'},
  preset: {padding:'5px 11px',borderRadius:16,border:'2px solid #e0e0e0',fontSize:12,fontWeight:600,cursor:'pointer',background:'#fafafa'},
  presetActive: {border:'2px solid #3C3489',background:'#f0eeff',color:'#3C3489'},
  miniBtn: {width:22,height:22,padding:0,borderRadius:6,border:'1px solid #d0d0d0',background:'white',color:'#555',fontSize:13,lineHeight:1,cursor:'pointer'},
  kontrast: {marginTop:4,padding:'10px 12px',borderRadius:8,background:'#FFF4E5',border:'1px solid #F3C98B',color:'#7A4A00',fontSize:12,lineHeight:1.45},
  uploadBtn: {padding:'7px 14px',borderRadius:7,border:'2px solid #3C3489',background:'white',color:'#3C3489',fontSize:12,fontWeight:600,cursor:'pointer'},
  removeBtn: {padding:'7px 14px',borderRadius:7,border:'2px solid #c00',background:'white',color:'#c00',fontSize:12,fontWeight:600,cursor:'pointer'},
}

// ─── Haupt-Komponente ────────────────────────────────────────────────────────

export default function Karten() {
  const { t, dir, lang } = useLang()
  const [cards, setCards] = useState([])
  const [shop, setShop] = useState(null)
  const [mode, setMode] = useState('list')
  const [loading, setLoading] = useState(false)
  const [saved, setSaved] = useState(false)
  const [previewStamps, setPreviewStamps] = useState(3)
  // null = noch nicht angefasst, dann richtet sich die Vorschau nach dem
  // Katalog. Sobald der Laden schiebt, gilt seine Zahl.
  const [vorschauPunkte, setVorschauPunkte] = useState(null)

  const [form, setForm] = useState({name:'',description:'',rewardThreshold:10,rewardText:''})
  const [design, setDesign] = useState({...DEFAULT_DESIGN})
  // Bilder der Karte, die gerade angelegt wird: art -> { blob: zugeschnitten,
  // original: unbeschnitten }. Gehen erst nach dem Anlegen zum Server.
  const [wartend, setWartend] = useState({})

  // Kartentyp: nur beim Anlegen waehlbar, danach fest. Ein Wechsel wuerde
  // bestehende Staende bedeutungslos machen - 7 Stempel sind keine 7 Punkte.
  const [cardType, setCardType] = useState('STAMP')
  const [pointsForm, setPointsForm] = useState({
    pointsPerEuroX100: 100, pointsRounding: 'GENAU',
  })
  const [pendingRewards, setPendingRewards] = useState([])
  // 10er-Karte beim Anlegen: Paketgroesse und Einheit ("Kurse").
  const [paketForm, setPaketForm] = useState({ groesse: 10, einheit: '' })
  const [editRewards, setEditRewards] = useState([])
  const [editCard, setEditCard] = useState(null)
  // Kette: Filialen der Karte, die gerade angelegt wird (KartenFilialen).
  const [neueGeltung, setNeueGeltung] = useState({ alle: true, filialen: [] })
  const [editDesign, setEditDesign] = useState({...DEFAULT_DESIGN})
  const [editReward, setEditReward] = useState('')
  const [editStamps, setEditStamps] = useState(10)
  const [editName, setEditName] = useState('')
  // Eigener Name neben dem Logo im Apple-Pass. Leer = Ladenname.
  const [editWalletName, setEditWalletName] = useState('')
  // Solange im Namensfeld getippt wird, rahmt die Google-Vorschau den Namen ein.
  const [nameFokus, setNameFokus] = useState(false)
  // Willkommensgeschenk. null = (noch) nicht geladen ODER das Backend kennt
  // die Route noch nicht (Frontend ist oft schneller live) - dann wird der
  // Abschnitt gar nicht gezeigt, statt einen Schalter ohne Wirkung zu bieten.
  const [editWillkommen, setEditWillkommen] = useState(null)
  const [willkommenStart, setWillkommenStart] = useState(null)
  // Fuer welche Karte die Antwort gilt. Wer schnell zwischen Karten
  // wechselt, bekaeme sonst den Schalter der vorigen Karte - und mit dem
  // naechsten Speichern landete er auf der falschen.
  const willkommenFuer = useRef(null)

  useEffect(()=>{
    loadCards()
    api.get('/api/shop/me').then(r=>{
      setShop(r.data)
      setDesign(d=>({
        ...d,
        colorBackground: r.data.colorBackground||'#3C3489',
        colorForeground: r.data.colorForeground||'#FFFFFF',
        colorLabel: r.data.colorLabel||'#FAC875',
        // Schon ein Bild gewaehlt, bevor die Antwort da war: Vorschau behalten.
        logoUrl: istVorschau(d.logoUrl) ? d.logoUrl : r.data.logoUrl||'',
        heroImageUrl: istVorschau(d.heroImageUrl) ? d.heroImageUrl : r.data.heroImageUrl||'',
        logoOriginalUrl: r.data.logoOriginalUrl||'',
        heroOriginalUrl: r.data.heroOriginalUrl||'',
      }))
    }).catch(()=>{})   // Sitzung vorbei: api.js meldet ab; sonst bleiben die Startfarben
  },[])

  // Wird an vielen Stellen ohne await aufgerufen: Fehler hier abfangen, sonst
  // landet ein unbehandelter Fehler in der Konsole (z. B. 403 nach Passwortwechsel,
  // die Abmeldung macht api.js). Bei anderen Fehlern bleibt die bisherige Liste.
  async function loadCards() {
    try {
      const r = await api.get('/api/shop/cards')
      setCards(r.data)
    } catch { /* siehe oben */ }
  }

  async function createCard() {
    // Eine Punktekarte hat keinen Belohnungstext - der Katalog ersetzt ihn.
    // Ohne diese Unterscheidung liesse sich gar keine anlegen.
    const nurName = cardType!=='STAMP'
    const pflichtFehlt = nurName ? !form.name : (!form.name || !form.rewardText)
    if (pflichtFehlt) {
      return alert(t(nurName ? 'cards_err_required_points' : 'cards_err_required'))
    }
    setLoading(true)
    // Kette: Auswahl der Filialen an die frisch angelegte Karte haengen.
    // Ohne Auswahl gilt die Karte ueberall, dann ist nichts zu tun.
    const setzeGeltung = async (id) => {
      if (!id || neueGeltung.alle || neueGeltung.filialen.length === 0) return
      try {
        await api.put(`/api/shop/cards/${id}/filialen`, neueGeltung)
      } catch {
        alert(t('kette_karte_nach_anlegen'))
      }
    }
    // Gewaehlte Bilder an die frisch angelegte Karte haengen.
    const ladeBilderHoch = async (id, arten) => {
      let fehlt = false
      for (const art of arten) {
        if (!id || !wartend[art]) continue
        try {
          const body = await bildAnfrage(wartend[art].blob, wartend[art].original)
          await api.post(`/api/shop/cards/${id}/${BILD_ARTEN[art].pfad}`, body)
          if (art==='logo' && ladenLogoFehlt(shop, cards)) {
            // Die Karte hat ihr Logo schon. Klappt es beim Laden nicht, fehlt
            // es nur in den Mails - dafuer keine Meldung.
            await api.post('/api/shop/logo', body).then(r=>setShop(l=>({...l, ...r.data})), ()=>{})
          }
        } catch { fehlt = true }
      }
      if (fehlt) alert(t('cards_err_bild_upload'))
    }
    try {
      // Gewaehlte Bilder stehen hier nur als lokale Data-URL (Vorschau) - die
      // NICHT speichern. Ohne Logo- und Banner-Feld nimmt der Server bis zum
      // Upload das Bild des Ladens. Stempel-Bild und Streifen hat nur die Karte.
      const designToSave = { ...design }
      for (const [art, { bild }] of Object.entries(BILD_ARTEN)) {
        if (wartend[art] || art==='stamp' || art==='strip') delete designToSave[bild]
      }

      if (cardType==='POINTS') {
        const res = await api.post('/api/shop/cards/points', {
          name: form.name,
          description: form.description || form.name,
          pointsPerEuroX100: pointsForm.pointsPerEuroX100,
          pointsRounding: pointsForm.pointsRounding,
          colorBackground: designToSave.colorBackground,
          colorForeground: designToSave.colorForeground,
          colorLabel: designToSave.colorLabel,
          logoUrl: designToSave.logoUrl,
          heroImageUrl: designToSave.heroImageUrl,
        })
        // Praemien der Reihe nach anhaengen - die Sortierung ergibt sich
        // aus der Reihenfolge des Anlegens.
        for (const r of pendingRewards) {
          await api.post(`/api/shop/cards/${res.data.id}/rewards`, {
            name: r.name, costPointsX100: r.costPointsX100,
          })
        }
        await setzeGeltung(res.data?.id)
        await ladeBilderHoch(res.data?.id, ['logo', 'hero'])
        zurueckZurListe()
        return
      }

      // Mitglieds-, 10er- und Guthabenkarte: nur Name, Beschreibung, Farben und Bilder.
      if (cardType==='MEMBER' || cardType==='PACKAGE' || cardType==='BALANCE') {
        const farben = {
          colorBackground: designToSave.colorBackground, colorForeground: designToSave.colorForeground,
          colorLabel: designToSave.colorLabel, logoUrl: designToSave.logoUrl, heroImageUrl: designToSave.heroImageUrl,
        }
        if (cardType==='MEMBER' || cardType==='BALANCE') {
          const neu = await api.post(cardType==='BALANCE' ? '/api/shop/cards/balance' : '/api/shop/cards/member', { name: form.name, description: form.description || form.name, ...farben })
          await setzeGeltung(neu.data?.id)
          await ladeBilderHoch(neu.data?.id, ['logo', 'hero'])
        } else {
          const neu = await api.post('/api/shop/cards/package', {
            name: form.name, description: form.description || form.name,
            groesse: parseInt(paketForm.groesse) || 10, einheit: paketForm.einheit, ...farben,
          })
          await setzeGeltung(neu.data?.id)
          await ladeBilderHoch(neu.data?.id, ['logo', 'hero'])
        }
        zurueckZurListe()
        return
      }

      const res = await api.post('/api/shop/cards', {
        ...form,
        description: form.description,
        rewardThreshold: parseInt(form.rewardThreshold),
        ...designToSave,
      })
      await setzeGeltung(res.data?.id)

      await ladeBilderHoch(res.data?.id, Object.keys(BILD_ARTEN))

      zurueckZurListe()
    } catch (e) {
      // 404 heisst hier fast immer: der Backend-Deploy laeuft noch. Das ist
      // eine andere Auskunft als "Anlegen fehlgeschlagen" und erspart die
      // Suche nach einem Fehler, den es nicht gibt.
      alert(e.response?.status === 404
        ? t('scan_points_backend_old')
        : (e.response?.data?.error || t('cards_err_create')))
    }
    finally { setLoading(false) }
  }

  /**
   * Kartentyp umschalten.
   *
   * Eine Punktekarte gehoert meistens dem ganzen Laden, nicht einem
   * Produkt - deshalb kommt der Ladenname als Vorschlag ins Namensfeld.
   * Nur wenn dort noch nichts steht: eingetippte Namen werden nie
   * ueberschrieben. Gekuerzt auf die 18 Zeichen des Feldes.
   */
  function waehleTyp(typ) {
    setCardType(typ)
    if (typ === 'POINTS' && !form.name.trim() && shop?.name) {
      setForm(f => ({ ...f, name: shop.name.slice(0, 18) }))
    }
    // Vorschlag fuer die Guthabenkarte; beim Wechsel zurueck wieder weg,
    // sonst hiesse die Stempelkarte "Guthabenkarte".
    const vorschlag = t('cards_type_balance').slice(0, MAX_NAME)
    if (typ === 'BALANCE' && !form.name.trim()) setForm(f => ({ ...f, name: vorschlag }))
    else if (typ !== 'BALANCE' && form.name === vorschlag) setForm(f => ({ ...f, name: '' }))
    // Guthabenkarte ohne eigenes Design bekommt Farben und Logo der
    // Stempelkarte (macht das Backend beim Anlegen). Die Vorschau zeigt das
    // gleich, solange der Laden noch nichts geaendert hat.
    const vorbild = designDerStempelkarte(cards)
    if (typ === 'BALANCE') {
      if (vorbild) setDesign(d => unveraendert(d, shop) ? { ...d, ...vorbild } : d)
    } else if (vorbild) {
      // Zurueck zu einer anderen Kartenart: geerbtes Design wieder weg.
      setDesign(d => istGeerbt(d, vorbild) ? {
        ...d,
        colorBackground: shop?.colorBackground || '#3C3489',
        colorForeground: shop?.colorForeground || '#FFFFFF',
        colorLabel: shop?.colorLabel || '#FAC875',
        logoUrl: shop?.logoUrl || '',
      } : d)
    }
  }

  function zurueckZurListe() {
    setNeueGeltung({ alle: true, filialen: [] })
    setMode('list')
    setForm({name:'',description:'',rewardThreshold:10,rewardText:''})
    setDesign({...DEFAULT_DESIGN})
    setWartend({})
    setPendingRewards([])
    setPointsForm({pointsPerEuroX100:100, pointsRounding:'GENAU'})
    setPaketForm({ groesse: 10, einheit: '' })
    setCardType('STAMP')
    loadCards()
  }

  async function saveEditDesign() {
    setLoading(true)
    try {
      const nm = editName.trim()
      const rw = editReward.trim()
      const st = parseInt(editStamps)
      const nameChanged = nm && nm !== editCard.name
      const rewardChanged = rw && rw !== (editCard.rewardText || '')
      const stampsChanged = st >= 1 && st <= 100 && st !== editCard.rewardThreshold
      let nameAngekommen = true
      // Infos VOR dem Design: beide Aufrufe schreiben die Google-Class im
      // Hintergrund neu. Kaeme das Design zuerst, koennte dessen Lauf mit
      // dem alten Namen nach dem neuen bei Google ankommen.
      if (nameChanged || rewardChanged || stampsChanged) {
        const res = await api.put(`/api/shop/cards/${editCard.id}/info`, {
          name: nameChanged ? nm : null,
          rewardText: rewardChanged ? rw : null,
          rewardThreshold: stampsChanged ? st : null,
        })
        // Ein aelterer Server ignoriert "name" und antwortet trotzdem 200,
        // nur ohne das Feld. Dann ist alles gespeichert ausser dem Namen.
        nameAngekommen = !nameChanged || res.data?.name !== undefined
        setEditCard(c => ({
          ...c,
          name: nameChanged && nameAngekommen ? nm : c.name,
          rewardText: rewardChanged ? rw : c.rewardText,
          rewardThreshold: stampsChanged ? st : c.rewardThreshold,
        }))
      }
      // walletName immer mitschicken: "" setzt auf den Ladennamen zurueck.
      // Ein aelterer Server ignoriert das Feld.
      const wn = editWalletName.trim()
      try {
        await api.put(`/api/shop/cards/${editCard.id}/design`, { ...editDesign, walletName: wn })
      } catch (e) {
        // Nur hier die Meldung des Servers zeigen (z. B. Name auf dem iPhone
        // zu lang) - sie sagt dem Laden, was falsch ist. /info und
        // /willkommen bleiben bei der allgemeinen Meldung.
        const meldung = e.response?.status === 400 ? e.response?.data?.error : null
        if (meldung) { alert(meldung); return }
        throw e
      }
      setEditCard(c => ({ ...c, walletName: wn }))
      // Nur bei Aenderung schicken - und nur, wenn der Abschnitt ueberhaupt
      // geladen wurde (sonst kennt das Backend die Route evtl. nicht).
      if (editWillkommen && willkommenStart && willkommenGeaendert(editWillkommen, willkommenStart)) {
        const body = { enabled: editWillkommen.enabled }
        for (const f of WILLKOMMEN_FELDER) body[f] = (editWillkommen[f] || '').trim()
        for (const f of WILLKOMMEN_SCHALTER) body[f] = !!editWillkommen[f]
        const r = await api.put(`/api/shop/cards/${editCard.id}/willkommen`, body)
        const w = willkommenAus(r.data)
        setEditWillkommen(w)
        setWillkommenStart(w)
      }
      if (nameAngekommen) {
        setSaved(true); setTimeout(()=>setSaved(false),2500)
      } else {
        alert(t('cards_name_backend_old'))
      }
      loadCards()
    } catch { alert(t('profil_save_error')) }
    finally { setLoading(false) }
  }

  async function deleteCard(cardId, cardName) {
    if (!confirm(t('cards_confirm_delete', { name: cardName }))) return
    try {
      await api.delete(`/api/shop/cards/${cardId}`)
      if (editCard?.id===cardId) setMode('list')
      loadCards()
    } catch (e) {
      // Der Server sagt, warum nicht (z. B. Guthabenkarte mit offenem Guthaben).
      alert(e.response?.data?.error || t('common_error_generic'))
    }
  }

  async function ladeRewards(cardId) {
    try {
      const r = await api.get(`/api/shop/cards/${cardId}/rewards`)
      setEditRewards(r.data)
    } catch {
      // Aelteres Backend kennt die Route noch nicht. Leerer Katalog statt
      // Fehlermeldung - das Bearbeiten der uebrigen Felder soll gehen.
      setEditRewards([])
    }
  }

  async function rewardHinzufuegen(name, costPointsX100) {
    await api.post(`/api/shop/cards/${editCard.id}/rewards`, { name, costPointsX100 })
    ladeRewards(editCard.id)
  }

  async function rewardEntfernen(reward) {
    await api.delete(`/api/shop/cards/${editCard.id}/rewards/${reward.id}`)
    ladeRewards(editCard.id)
  }

  async function ladeWillkommen(cardId) {
    willkommenFuer.current = cardId
    try {
      const r = await api.get(`/api/shop/cards/${cardId}/willkommen`)
      if (willkommenFuer.current !== cardId) return
      const w = willkommenAus(r.data)
      setEditWillkommen(w)
      setWillkommenStart(w)
    } catch {
      // 404 = Backend noch ohne Willkommensgeschenk (Deploy laeuft).
      // Abschnitt bleibt dann weg.
    }
  }

  async function openEdit(card) {
    setEditCard(card)
    setEditName(card.name || '')
    setEditWalletName(card.walletName || '')
    setEditReward(card.rewardText || '')
    setEditStamps(card.rewardThreshold || 10)
    setEditRewards([])
    setEditWillkommen(null)
    setWillkommenStart(null)
    willkommenFuer.current = null
    const typ = card.type ?? 'STAMP'
    if (typ === 'POINTS') ladeRewards(card.id)
    else if (typ === 'STAMP') ladeWillkommen(card.id)
    setEditDesign({
      colorBackground: card.colorBackground||'#3C3489',
      colorForeground: card.colorForeground||'#FFFFFF',
      colorLabel: card.colorLabel||'#FAC875',
      logoUrl: card.logoUrl||'',
      logoRing: !!card.logoRing,
      heroImageUrl: card.heroImageUrl||'',
      walletStyle: card.walletStyle||'number',
      stampIconType: card.stampIconType||'preset',
      stampPreset: card.stampPreset||'coffee',
      stampColor: card.stampColor||'#6F4E37',
      emptyStampStyle: card.emptyStampStyle||'number',
      stampIconUrl: card.stampIconUrl||'',
      stampIconUrls: card.stampIconUrls||[],
    })
    setMode('edit')
    // Die Karten-Liste enthaelt die *OriginalUrl-Felder nicht - ohne die
    // erscheint kein "Bearbeiten"-Knopf (v.a. von einem anderen Geraet).
    // Nur diese Felder nachladen, Rest der Liste-Werte unangetastet lassen.
    try {
      const r = await api.get(`/api/shop/cards/${card.id}/design`)
      setEditDesign(cur => ({
        ...cur,
        logoOriginalUrl: r.data.logoOriginalUrl || '',
        heroOriginalUrl: r.data.heroOriginalUrl || '',
        stampIconOriginalUrl: r.data.stampIconOriginalUrl || '',
        // Fehlt das Feld, laeuft noch ein aelterer Server: dann gibt es
        // nur das eine Bild und keinen Knopf fuer weitere.
        ...(Array.isArray(r.data.stampIconUrls)
            ? { stampIconUrls: r.data.stampIconUrls, mehrereStempelBilder: true } : {}),
      }))
    } catch { /* Liste-Werte reichen als Fallback */ }
  }

  const threshold = parseInt(form.rewardThreshold)||10
  // Vorschau folgt direkt dem Eingabefeld, damit die Aenderung sichtbar wird,
  // bevor gespeichert ist.
  const editThreshold = Math.min(100, Math.max(1, parseInt(editStamps) || editCard?.rewardThreshold || 10))
  // Ein geleertes Feld speichert nichts, also zeigt die Vorschau dann den
  // bisherigen Namen.
  const editVorschauName = editName.trim() || editCard?.name
  // Apple-Vorschau oben neben dem Logo: eigener Name, sonst der Ladenname.
  const editAppleTitel = editWalletName.trim() || shop?.name

  // Beispiel-Punktestand fuer die Vorschau: die Haelfte der billigsten
  // Praemie. Bei 0 stuende dort immer "noch der volle Preis", und der Laden
  // saehe nie, wie die Karte mitten im Sammeln aussieht.
  const halberPreis = (liste) => liste.length === 0 ? 0
    : Math.round(Math.min(...liste.map(r => r.costPointsX100)) / 2)
  const vorschauPunkteX100 = vorschauPunkte ?? halberPreis(pendingRewards)
  // Obergrenze des Reglers: die teuerste Praemie, sonst 20 Punkte. So
  // laesst sich jeder Stand bis zum Ziel durchspielen.
  const vorschauMaxX100 = Math.max(
    2000, ...pendingRewards.map(r => r.costPointsX100 || 0))
  const editVorschauPunkteX100 = halberPreis(editRewards)

  // ?? 'STAMP', weil ein aelteres Backend das Feld noch nicht mitliefert.
  const editTyp = editCard?.type ?? 'STAMP'
  const istPunktekarte = editTyp === 'POINTS'
  const istMitglied = editTyp === 'MEMBER'
  const istPaket = editTyp === 'PACKAGE'
  const istStempel = editTyp === 'STAMP'
  const istGuthaben = editTyp === 'BALANCE'
  const arten = artenZurWahl(ANGEBOTENE_KARTENARTEN, shop, cards)

  function typBadge(card) {
    const typ = card.type ?? 'STAMP'
    if (typ === 'POINTS') return t('cards_type_points')
    if (typ === 'MEMBER') return t('cards_badge_member')
    if (typ === 'BALANCE') return t('cards_badge_balance')
    if (typ === 'PACKAGE') return paketText(t, card.rewardThreshold, card.paketEinheit)
    return t('cards_stamp_count', { n: card.rewardThreshold })
  }

  const vorschauFehlt = (typ) => (
      <div style={{gridColumn:'1 / -1', background:'white', borderRadius:12, padding:20, boxShadow:'0 2px 8px rgba(0,0,0,0.06)', fontSize:13, color:'#666', lineHeight:1.5}}>
        {t('cards_preview_na', { felder: t({ MEMBER: 'cards_preview_member_fields', BALANCE: 'cards_preview_balance_fields' }[typ] || 'cards_preview_package_fields') })}
        {typ === 'BALANCE' && <p style={{margin:'10px 0 0'}}>{t('cards_balance_holen')}</p>}
      </div>
  )

  // ─── LIST ───────────────────────────────────────────────────────────────
  if (mode==='list') return (
      <div>
        <div style={s.header}>
          <div><h1 style={s.title}>{t('cards_title')}</h1><p style={s.subtitle}>{t('cards_subtitle')}</p></div>
          <button style={s.btnPrimary} onClick={()=>setMode('create')}>{t('cards_new')}</button>
        </div>
        {cards.length===0 ? (
            <div style={s.empty}>{t('cards_empty')}</div>
        ) : (
            <div style={s.cardGrid}>
              {cards.map(card=>{
                // Jede Karte so, wie sie im Wallet aussieht: ihre Farben,
                // ihr Logo, bei Stempelkarten die leeren Stempelfelder.
                // Loeschen liegt in der Bearbeiten-Ansicht, nicht hier.
                const typ = card.type ?? 'STAMP'
                const grund = card.colorBackground || '#3C3489'
                const schrift = card.colorForeground || '#FFFFFF'
                const label = card.colorLabel || '#FAC875'
                // Buchstabe im weissen Logo-Kreis: Kartenfarbe, auf heller
                // Karte die Schriftfarbe - sonst steht Weiss auf Weiss.
                const initialFarbe = istHell(grund) ? schrift : grund
                const felder = typ==='STAMP' ? Math.min(Math.max(card.rewardThreshold||0,0),12) : 0
                return (
                  <button key={card.id} type="button" className="sk-kartenkachel" style={s.kachel} onClick={()=>openEdit(card)}>
                    <div style={{...s.wallet, background:grund, color:schrift}}>
                      <div style={s.walletKopf}>
                        <span style={s.walletLogo}>
                          {card.logoUrl
                              ? <img src={card.logoUrl} alt="" style={{width:'100%',height:'100%',objectFit:'cover'}}/>
                              : <span style={{fontSize:12,fontWeight:700,color:initialFarbe}}>{(card.name||'?').trim().charAt(0).toUpperCase()}</span>}
                        </span>
                        <span style={s.walletName}>{card.name}</span>
                        <span style={{...s.walletTyp, color:label}}>{typBadge(card)}</span>
                      </div>
                      {felder > 0 && (
                          <div style={s.walletFelder} aria-hidden="true">
                            {Array.from({length:felder}).map((_,i)=>(
                                <span key={i} style={{...s.walletFeld, borderColor:label}}/>
                            ))}
                          </div>
                      )}
                      {card.rewardText && <div style={s.walletPraemie}>{card.rewardText}</div>}
                    </div>
                    <div style={s.kachelFuss}>
                      <span style={s.kachelMeta}>
                        {/* Raster-Stil und Stempel-Symbol zeichnen nur auf einer
                            Stempelkarte etwas - dann auch nur dort nennen. */}
                        {typ==='STAMP'
                            ? `${card.walletStyle==='grid'?t('design_style_grid'):t('design_style_numbers')}, ${t(`preset_${card.stampPreset||'coffee'}`)}`
                            : ''}
                      </span>
                      <span style={s.kachelEdit}>{t('common_edit')}</span>
                    </div>
                  </button>
                )
              })}
            </div>
        )}
      </div>
  )

  // ─── CREATE ─────────────────────────────────────────────────────────────
  if (mode==='create') return (
      <div>
        <style>{`
        .sk-create-grid {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 20px;
          align-items: start;
        }
        .sk-design-col { max-height: 80vh; overflow-y: auto; }
        @media (max-width: 768px) {
          .sk-create-grid { grid-template-columns: 1fr; }
          .sk-design-col { max-height: none; overflow-y: visible; }
        }
      `}</style>
        <div style={s.header}>
          <div><h1 style={s.title}>{t('cards_form_title')}</h1><p style={s.subtitle}>{t('cards_create_subtitle')}</p></div>
          <button style={s.btnSecondary} onClick={()=>setMode('list')}>{dirArrow(dir)} {t('common_back')}</button>
        </div>
        <div className="sk-create-grid">
          {/* Spalte 1: Infos */}
          <div style={s.panel}>
            <div style={s.panelTitle}>{t('cards_info_panel')}</div>

            {/* Typ zuerst: er entscheidet, welche Felder darunter stehen,
                und ist nach dem Anlegen fest. Bei nur einer angebotenen Art
                (lib/kartenarten.js) gibt es nichts zu waehlen. Die
                Guthabenkarte kommt nur freigeschaltet dazu. */}
            {arten.length > 1 && (<>
            <div style={s.typeRow}>
              {arten.map(typ=>(
                <button key={typ}
                        style={{...s.typeBtn,
                          background: cardType===typ ? '#3C3489' : '#f0f0f0',
                          color: cardType===typ ? 'white' : '#333'}}
                        onClick={()=>waehleTyp(typ)}>
                  {t(TYPEN[typ])}
                </button>
              ))}
            </div>
            <div style={s.typeHint}>
              {t({ MEMBER: 'cards_type_member_hint', PACKAGE: 'cards_type_package_hint', BALANCE: 'cards_type_balance_hint' }[cardType] || 'cards_type_hint')}
            </div>
            </>)}

            {/* Beschreibung nur bei Stempelkarten. Das Feld wird nirgends
                angezeigt - nicht auf der Kundenkarte, nicht im Wallet-Pass,
                nicht in der Liste. Bei einer Punktekarte ist es reine
                Reibung; createCard schickt dort den Kartennamen. */}
            {[
              {label:t('cards_name'),key:'name',max:MAX_NAME,
               placeholder:t(cardType==='POINTS' ? 'cards_name_ph_points' : 'cards_name_ph')},
              ...(cardType!=='POINTS' && cardType!=='BALANCE'
                ? [{label:t('cards_desc'),key:'description',placeholder:t('cards_desc_ph'),max:40}]
                : []),
              ...(cardType==='STAMP'
                ? [{label:t('cards_reward'),key:'rewardText',placeholder:t('cards_reward_ph'),max:25}]
                : []),
            ].map(({label,key,placeholder,max})=>(
                <div key={key} style={s.field}>
                  <label style={s.label}>
                    {label}
                    {key==='name' && <AndroidAbzeichen/>}
                    <span style={{float:'right',fontSize:11,color:(form[key]?.length||0)>=max?'#c00':'#bbb',fontWeight:500}}>
                  {form[key]?.length||0}/{max}
                </span>
                  </label>
                  <input style={s.input} value={form[key]} placeholder={placeholder} maxLength={max}
                         onChange={e=>setForm({...form,[key]:e.target.value})}
                         {...(key==='name' ? {onFocus:()=>setNameFokus(true), onBlur:()=>setNameFokus(false)} : {})}/>
                  {key==='name' && <div style={s.fieldHint}>{t('cards_name_android_hint')}</div>}
                </div>
            ))}
            {cardType==='STAMP' ? (
              <>
                <div style={s.field}>
                  <label style={s.label}>{t('cards_threshold')}</label>
                  <input style={s.input} type="number" min="1" max="100" value={form.rewardThreshold} onChange={e=>setForm({...form,rewardThreshold:e.target.value})}/>
                  <div style={s.fieldHint}>{t('cards_threshold_tipp')}</div>
                </div>
                <div style={{margin:'16px 0'}}>
                  <div style={{fontSize:12,fontWeight:600,color:'#3C3489',marginBottom:6}}>{t('cards_preview_count', { n: previewStamps, threshold })}</div>
                  <input type="range" min={0} max={threshold} value={previewStamps} onChange={e=>setPreviewStamps(Number(e.target.value))} style={{width:'100%',accentColor:'#3C3489'}}/>
                </div>
              </>
            ) : cardType==='PACKAGE' ? (
              <>
                <div style={s.field}>
                  <label style={s.label}>{t('cards_paket_groesse')}</label>
                  <input style={s.input} type="number" min="1" max="100" value={paketForm.groesse}
                         onChange={e=>setPaketForm({...paketForm,groesse:e.target.value})}/>
                </div>
                <div style={s.field}>
                  <label style={s.label}>{t('cards_paket_einheit')}</label>
                  <input style={s.input} value={paketForm.einheit} maxLength={20} placeholder={t('cards_paket_einheit_ph')}
                         onChange={e=>setPaketForm({...paketForm,einheit:e.target.value})}/>
                </div>
              </>
            ) : (cardType==='MEMBER' || cardType==='BALANCE') ? null : (
              <>
                <PointsSettings value={pointsForm} onChange={setPointsForm} t={t}/>
                {/* Derselbe Regler wie bei Stempelkarten: ohne ihn sieht man
                    nicht, wie Balken, Ring oder Fuellstand mitwachsen. */}
                <div style={{margin:'16px 0'}}>
                  <div style={{fontSize:12,fontWeight:600,color:'#3C3489',marginBottom:6}}>
                    {t('cards_preview_points', { n: formatierePunkte(vorschauPunkteX100) })}
                  </div>
                  <input type="range" min={0} max={vorschauMaxX100} step={100}
                         value={Math.min(vorschauPunkteX100, vorschauMaxX100)}
                         onChange={e=>setVorschauPunkte(Number(e.target.value))}
                         style={{width:'100%',accentColor:'#3C3489'}}/>
                </div>
                {/* Praemien werden lokal gesammelt und erst nach dem Anlegen
                    hochgeladen - genau wie das Stempel-Bild, das auch erst
                    eine Karten-ID braucht. */}
                <RewardCatalog
                  rewards={pendingRewards}
                  onAdd={(name,costPointsX100)=>setPendingRewards(r=>[...r,{name,costPointsX100}])}
                  onRemove={weg=>setPendingRewards(r=>r.filter(x=>x!==weg))}
                  pointsPerEuroX100={pointsForm.pointsPerEuroX100}
                  t={t}/>
              </>
            )}
            <KartenFilialen value={neueGeltung} onChange={setNeueGeltung} t={t}/>
            <button style={s.btnCreate} onClick={createCard} disabled={loading}>
              {loading ? t('cards_creating') : (
                  <span style={{display:'inline-flex',alignItems:'center',gap:6}}>
                    <Icon name="check" size={16} strokeWidth={2.4}/>{t('cards_create')}
                  </span>
              )}
            </button>
          </div>

          {/* Spalte 2: Design */}
          <div className="sk-design-col" style={s.panel}>
            <div style={s.panelTitle}>{t('cards_design_panel')}</div>
            <DesignPanel design={design} onChange={setDesign} wartend={wartend}
                         onWartend={(art,datei)=>setWartend(w=>({...w,[art]:datei}))} t={t} zeigeStempelDesign={cardType==='STAMP'}/>
          </div>

          {/* Vorschau — volle Breite, nebeneinander. Mitglieds- und 10er-Karte
              haben noch keine Vorschau, dort steht ein Satz, was auf der Karte ist. */}
          {(cardType==='MEMBER' || cardType==='PACKAGE' || cardType==='BALANCE') ? vorschauFehlt(cardType) : (
          <div style={{gridColumn:'1 / -1', display:'flex', gap:32, flexWrap:'wrap', justifyContent:'center', background:'white', borderRadius:12, padding:20, boxShadow:'0 2px 8px rgba(0,0,0,0.06)'}}>
            {/* titel: oben auf dem Apple-Pass steht der Ladenname, nicht der
                Kartenname - sonst widerspraeche die Vorschau dem Hinweis am
                Namensfeld. */}
            <div>
              <div style={s.previewLabel}>Apple Wallet</div>
              <ApplePreview design={design} stamps={previewStamps} threshold={threshold} rewardText={form.rewardText} cardName={form.name} t={t}
                            cardType={cardType} rewards={pendingRewards} pointsX100={vorschauPunkteX100}
                            titel={shop?.name} titelFarbe={shop?.nameColor || undefined}/>
            </div>
            <div>
              <div style={s.previewLabel}>Google Wallet<AndroidAbzeichen/></div>
              <GooglePreview design={design} stamps={previewStamps} threshold={threshold} rewardText={form.rewardText} cardName={form.name} t={t}
                            cardType={cardType} rewards={pendingRewards} pointsX100={vorschauPunkteX100}
                            ladenName={shop?.name} nameHervorheben={nameFokus}/>
            </div>
          </div>
          )}
        </div>
      </div>
  )

  // ─── EDIT ───────────────────────────────────────────────────────────────
  if (mode==='edit') return (
      <div>
        <div style={s.header}>
          <div><h1 style={s.title}>{editCard.name}</h1><p style={s.subtitle}>{t('cards_edit_subtitle')}</p></div>
          <div style={{display:'flex',gap:8}}>
            <button style={s.btnDelete2} onClick={()=>deleteCard(editCard.id,editCard.name)}>{t('common_delete')}</button>
            <button style={s.btnSecondary} onClick={()=>setMode('list')}>{dirArrow(dir)} {t('common_back')}</button>
          </div>
        </div>
        <div style={s.editGrid}>
          <div style={{...s.panel,maxHeight:'80vh',overflowY:'auto'}}>
            <div style={s.panelTitle}>{t('cards_design_panel')}</div>

            {/* Name fuer beide Kartentypen. Leer lassen aendert nichts -
                saveEditDesign schickt dann keinen Namen mit. */}
            <div style={{marginBottom:16}}>
              <label style={{fontSize:11,fontWeight:800,color:'#888',marginBottom:8,textTransform:'uppercase',letterSpacing:0.8,display:'flex',alignItems:'center'}}>
                {t('cards_name')}
                <AndroidAbzeichen/>
                <span style={{marginInlineStart:'auto',fontWeight:500,letterSpacing:0,color:editName.length>=MAX_NAME?'#c00':'#bbb'}}>
                  {editName.length}/{MAX_NAME}
                </span>
              </label>
              <input style={{width:'100%',padding:'8px 12px',borderRadius:8,border:'1.5px solid #e0e0e0',fontSize:13,outline:'none',boxSizing:'border-box'}}
                     value={editName} maxLength={MAX_NAME} placeholder={editCard.name}
                     onChange={e=>setEditName(e.target.value)}
                     onFocus={()=>setNameFokus(true)} onBlur={()=>setNameFokus(false)}/>
              <div style={s.fieldHint}>{t('cards_name_android_hint')} {t('cards_name_edit_note')}</div>
            </div>

            {/* Name neben dem Logo im Apple-Pass, z. B. je Filiale. Leer =
                Ladenname; geht mit dem Design an den Server. */}
            <div style={{marginBottom:16}}>
              <label style={{fontSize:11,fontWeight:800,color:'#888',marginBottom:8,textTransform:'uppercase',letterSpacing:0.8,display:'flex',alignItems:'center'}}>
                {t('cards_wallet_name')}
                <span style={{marginInlineStart:'auto',fontWeight:500,letterSpacing:0,color:editWalletName.length>=MAX_WALLET_NAME?'#c00':'#bbb'}}>
                  {editWalletName.length}/{MAX_WALLET_NAME}
                </span>
              </label>
              <input style={{width:'100%',padding:'8px 12px',borderRadius:8,border:'1.5px solid #e0e0e0',fontSize:13,outline:'none',boxSizing:'border-box'}}
                     value={editWalletName} maxLength={MAX_WALLET_NAME} placeholder={shop?.name || ''}
                     onChange={e=>setEditWalletName(e.target.value)}/>
              <div style={s.fieldHint}>{t('cards_wallet_name_hint')}</div>
            </div>

            {/* Bei einer Punktekarte ersetzt der Katalog Belohnung und
                Schwelle. Der Typ selbst wird nicht angeboten - er ist fest. */}
            {istPunktekarte ? (
              <RewardCatalog rewards={editRewards} onAdd={rewardHinzufuegen}
                             onRemove={rewardEntfernen} t={t}/>
            ) : (istMitglied || istGuthaben) ? null : istPaket ? (
              <PaketSettings card={editCard} t={t}
                             onSaved={c=>{ setEditCard(x=>({...x, rewardThreshold:c.rewardThreshold, paketEinheit:c.paketEinheit})); loadCards() }}/>
            ) : (
              <>
                <div style={{marginBottom:16}}>
                  <label style={{fontSize:11,fontWeight:800,color:'#888',marginBottom:8,textTransform:'uppercase',letterSpacing:0.8,display:'block'}}>
                    {t('cards_reward')}
                  </label>
                  <input style={{width:'100%',padding:'8px 12px',borderRadius:8,border:'1.5px solid #e0e0e0',fontSize:13,outline:'none',boxSizing:'border-box'}}
                         value={editReward} onChange={e=>setEditReward(e.target.value)} placeholder={t('cards_reward_ph')}/>
                </div>
                <div style={{marginBottom:16}}>
                  <label style={{fontSize:11,fontWeight:800,color:'#888',marginBottom:8,textTransform:'uppercase',letterSpacing:0.8,display:'block'}}>
                    {t('cards_threshold')}
                  </label>
                  <input style={{width:'100%',padding:'8px 12px',borderRadius:8,border:'1.5px solid #e0e0e0',fontSize:13,outline:'none',boxSizing:'border-box'}}
                         type="number" min="1" max="100" value={editStamps}
                         onChange={e=>setEditStamps(e.target.value)}/>
                  <div style={s.fieldHint}>{t('cards_threshold_tipp')}</div>
                  {parseInt(editStamps) !== editCard.rewardThreshold && (
                      <div style={{fontSize:11,color:'#B35309',marginTop:6,lineHeight:1.45}}>
                        {t('cards_threshold_warn', { from: editCard.rewardThreshold, to: parseInt(editStamps) || '-' })}
                      </div>
                  )}
                </div>
                {editWillkommen && (
                  <WillkommenSettings value={editWillkommen} onChange={setEditWillkommen} t={t}
                                      cardId={editCard.id} standardFarben={editDesign}/>
                )}
              </>
            )}
            <DesignPanel design={editDesign} onChange={setEditDesign} cardId={editCard.id} t={t} zeigeStempelDesign={istStempel}/>
            <button style={{...s.btnCreate,...(saved?{background:'#2C5F2E'}:{})}} onClick={saveEditDesign} disabled={loading}>
              {saved ? (
                  <span style={{display:'inline-flex',alignItems:'center',gap:6}}>
                    <Icon name="check" size={16} strokeWidth={2.4}/>{t('profil_saved')}
                  </span>
              ) : loading ? t('profil_saving') : t('profil_save')}
            </button>
            <WalletTest cardId={editCard.id} t={t} lang={lang}
                        anfrage={() => vorschauAnfrage({ design: editDesign, name: editName,
                          walletName: editWalletName, reward: editReward, stamps: editStamps, sprache: lang })}/>
          </div>
          {/* Vorschau — volle Breite, nebeneinander */}
          {(istMitglied || istPaket || istGuthaben) ? vorschauFehlt(editTyp) : (
          <div style={{display:'flex', gap:32, flexWrap:'wrap', justifyContent:'center', background:'white', borderRadius:12, padding:20, boxShadow:'0 2px 8px rgba(0,0,0,0.06)'}}>
            <div>
              <div style={s.previewLabel}>Apple Wallet</div>
              <ApplePreview design={editDesign} stamps={Math.floor(editThreshold/2)} threshold={editThreshold} rewardText={editCard.rewardText} cardName={editVorschauName} t={t}
                            cardType={istPunktekarte ? 'POINTS' : 'STAMP'} rewards={editRewards} pointsX100={editVorschauPunkteX100}
                            titel={editAppleTitel} titelFarbe={shop?.nameColor || undefined}/>
            </div>
            <div>
              <div style={s.previewLabel}>Google Wallet<AndroidAbzeichen/></div>
              <GooglePreview design={editDesign} stamps={Math.floor(editThreshold/2)} threshold={editThreshold} rewardText={editCard.rewardText} cardName={editVorschauName} t={t}
                            cardType={istPunktekarte ? 'POINTS' : 'STAMP'} rewards={editRewards} pointsX100={editVorschauPunkteX100}
                            ladenName={shop?.name} nameHervorheben={nameFokus}/>
            </div>
          </div>
          )}
          {/* Zusatzbloecke je Karte: Stufen (nicht Punkte), Aufkleber (alle).
              Jeder laedt sich selbst

              und bleibt bei einem aelteren Backend unsichtbar. */}
          <KartenFilialen key={editCard.id} cardId={editCard.id} t={t}/>
          {/* Guthabenkarte: keine Stufen, und der Aufkleber fuehrt auf die
              Anmeldeseite, die es fuer sie nicht gibt. */}
          {!istGuthaben && <StufenSettings cardId={editCard.id} t={t}/>}
          {!istGuthaben && <AufkleberSettings cardId={editCard.id} t={t}/>}
          {/* NFC stempelt nur Stempelkarten - Punkte brauchen den Betrag. */}
          {istStempel && <NfcFilialen key={editCard.id} cardId={editCard.id} t={t}/>}
          {/* Texte am Scan-Display nach dem Scan (noch 2/1, voll, eingeloest): nur Stempelkarten. */}
          {istStempel && editCard.id && <ScanNachrichtenSettings key={editCard.id} cardId={editCard.id} t={t}/>}
          {/* Gesperrte Karte, solange das Willkommensgeschenk an ist. Folgt
              dem Textfeld, damit der Laden vor dem Speichern sieht, was der
              neue Kunde bekommt. */}
          {!istPunktekarte && editWillkommen?.enabled && (
            <div style={{background:'white', borderRadius:12, padding:20, boxShadow:'0 2px 8px rgba(0,0,0,0.06)'}}>
              <div style={{...s.previewLabel, textAlign:'center', marginBottom:16}}>🎁 {t('welcome_preview_title')}</div>
              <div style={{display:'flex', gap:32, flexWrap:'wrap', justifyContent:'center'}}>
                <div>
                  <div style={s.previewLabel}>Apple Wallet</div>
                  <ApplePreview design={editDesign} stamps={0} threshold={editThreshold} cardName={editVorschauName} t={t}
                                titel={editAppleTitel} titelFarbe={shop?.nameColor || undefined}
                                willkommen={editWillkommen.text?.trim() || WILLKOMMEN_STANDARD}
                                willkommenDesign={editWillkommen}/>
                </div>
                <div>
                  <div style={s.previewLabel}>Google Wallet<AndroidAbzeichen/></div>
                  <GooglePreview design={editDesign} stamps={0} threshold={editThreshold} cardName={editVorschauName} t={t}
                                 ladenName={shop?.name}
                                 willkommen={editWillkommen.text?.trim() || WILLKOMMEN_STANDARD}
                                 willkommenDesign={editWillkommen}/>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
  )
}

const s = {
  // Vier Typen: auf dem Handy zwei je Zeile, am Rechner alle nebeneinander.
  typeRow: { display:'grid', gridTemplateColumns:'repeat(auto-fit, minmax(130px, 1fr))', gap:'8px', marginBottom:'6px' },
  typeBtn: { padding:'12px 8px', borderRadius:'10px', border:'none', fontSize:'14px', fontWeight:'700', cursor:'pointer' },
  typeHint: { fontSize:'12px', color:'#999', marginBottom:'16px', textAlign:'start' },
  header: {display:'flex',justifyContent:'space-between',alignItems:'flex-start',marginBottom:28},
  title: {fontSize:24,fontWeight:700,margin:'0 0 4px',color:'#1a1a1a'},
  subtitle: {fontSize:14,color:'#888',margin:0},
  btnPrimary: {background:'#3C3489',color:'white',border:'none',borderRadius:10,padding:'10px 20px',fontSize:14,fontWeight:600,cursor:'pointer'},
  btnSecondary: {background:'#f0f0f0',color:'#444',border:'none',borderRadius:10,padding:'10px 18px',fontSize:14,fontWeight:600,cursor:'pointer'},
  btnDelete2: {background:'#fce8e6',color:'#c00',border:'none',borderRadius:10,padding:'10px 18px',fontSize:14,fontWeight:600,cursor:'pointer'},
  panel: {background:'white',borderRadius:12,padding:20,boxShadow:'0 2px 8px rgba(0,0,0,0.06)',minWidth:0},
  panelTitle: {fontSize:14,fontWeight:700,color:'#1a1a1a',marginBottom:16},
  createGrid: {display:'grid',gridTemplateColumns:'repeat(auto-fit, minmax(300px, 1fr))',gap:20,alignItems:'start'},
  editGrid: {display:'grid',gridTemplateColumns:'1fr',gap:20,alignItems:'start'},
  field: {display:'flex',flexDirection:'column',marginBottom:12},
  label: {fontSize:13,fontWeight:500,color:'#444',marginBottom:5},
  fieldHint: {fontSize:11,color:'#888',marginTop:6,lineHeight:1.45},
  // Gruen wie das Android-Logo, damit es sich vom Lila der App abhebt.
  androidBadge: {display:'inline-block',marginInlineStart:6,padding:'1px 7px',borderRadius:10,background:'#E6F4EA',color:'#137333',
    fontSize:10,fontWeight:700,letterSpacing:0.3,textTransform:'none',verticalAlign:'middle',lineHeight:'16px'},
  input: {padding:'9px 13px',borderRadius:8,border:'1.5px solid #e0e0e0',fontSize:14,outline:'none',boxSizing:'border-box'},
  btnCreate: {width:'100%',marginTop:8,padding:13,borderRadius:10,border:'none',background:'#3C3489',color:'white',fontSize:14,fontWeight:700,cursor:'pointer',transition:'background 0.2s'},
  previewLabel: {fontSize:12,fontWeight:700,color:'#555',marginBottom:10},
  empty: {background:'white',borderRadius:12,padding:40,textAlign:'center',color:'#888',fontSize:14,boxShadow:'0 2px 8px rgba(0,0,0,0.06)'},
  cardGrid: {display:'grid',gridTemplateColumns:'repeat(auto-fill, minmax(280px, 1fr))',gap:16},
  kachel: {display:'flex',flexDirection:'column',alignItems:'stretch',textAlign:'start',background:'white',border:'none',borderRadius:16,padding:8,boxShadow:'0 2px 8px rgba(0,0,0,0.06)',cursor:'pointer',color:'inherit',font:'inherit',width:'100%'},
  wallet: {width:'100%',boxSizing:'border-box',borderRadius:11,padding:'14px 16px 16px',minHeight:124,display:'flex',flexDirection:'column',gap:10},
  walletKopf: {display:'flex',alignItems:'center',gap:8,minWidth:0},
  walletLogo: {width:28,height:28,borderRadius:'50%',background:'rgba(255,255,255,0.96)',display:'flex',alignItems:'center',justifyContent:'center',overflow:'hidden',flexShrink:0},
  walletName: {fontSize:15,fontWeight:600,flex:1,minWidth:0,whiteSpace:'nowrap',overflow:'hidden',textOverflow:'ellipsis'},
  walletTyp: {fontSize:12,fontWeight:600,flexShrink:0,whiteSpace:'nowrap'},
  walletFelder: {display:'flex',flexWrap:'wrap',gap:6},
  walletFeld: {width:18,height:18,borderRadius:'50%',border:'1.5px dashed',opacity:0.85},
  walletPraemie: {marginTop:'auto',fontSize:13,opacity:0.92,whiteSpace:'nowrap',overflow:'hidden',textOverflow:'ellipsis'},
  kachelFuss: {width:'100%',boxSizing:'border-box',display:'flex',alignItems:'center',justifyContent:'space-between',gap:8,padding:'10px 6px 4px'},
  kachelMeta: {fontSize:12,color:'#888',minWidth:0,whiteSpace:'nowrap',overflow:'hidden',textOverflow:'ellipsis'},
  kachelEdit: {fontSize:13,fontWeight:600,color:'#3C3489',flexShrink:0},
  cardDesc: {fontSize:13,color:'#666',marginBottom:6},
}