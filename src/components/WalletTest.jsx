import { useState } from 'react'
import { QRCodeSVG } from 'qrcode.react'
import api from '../api'
import { istApp, appPlattform } from '../lib/plattform'
import { oeffneExtern } from '../lib/geraet/extern'
import { istVorschauLink, oeffnenWie, vorschauFehler, vorschauGeraet, walletFuerGeraet } from '../lib/walletVorschau'

/**
 * Knopf "In meinem Wallet testen" im Karten-Editor (lib/walletVorschau.js).
 *
 * iPhone: Apple Wallet, Android: Google Wallet, jeweils direkt. Am Rechner
 * waehlt der Laden die Wallet und bekommt einen QR-Code fuers Handy - der
 * Link gilt 10 Minuten und braucht kein Login.
 *
 * anfrage(): liefert den Body aus dem aktuellen Stand des Editors, erst beim
 * Druecken gelesen, damit auch die letzte Eingabe mitgeht.
 */
export default function WalletTest({ cardId, anfrage, t, lang }) {
  const [laeuft, setLaeuft] = useState(false)
  const [waehlen, setWaehlen] = useState(false)
  const [qr, setQr] = useState(null)        // { url, wallet }
  const [fehler, setFehler] = useState('')

  const geraet = () => vorschauGeraet(navigator.userAgent, navigator.maxTouchPoints || 0)

  async function starte(wallet) {
    const g = geraet()
    const wie = oeffnenWie(g, istApp())
    setFehler('')
    setQr(null)
    setWaehlen(false)
    // Android im Browser: Tab jetzt beim Tippen oeffnen (nach dem Warten
    // blockiert ihn der Browser), sonst verliesse die Weiterleitung den Editor.
    const tab = wie === 'neuerTab' ? window.open('', '_blank') : null
    if (tab) tab.opener = null
    setLaeuft(true)
    try {
      const res = await api.post(`/api/shop/cards/${cardId}/wallet-vorschau/${wallet}`, anfrage())
      const url = res.data?.url
      if (!istVorschauLink(url)) throw new Error('unerwarteter Link')
      if (wie === 'app') await oeffneExtern(url)
      else if (wie === 'hier') window.location.href = url
      // Tab vom Browser blockiert: nicht im Editor-Tab weiterleiten (die
      // ungespeicherten Aenderungen waeren weg), sondern den Link zeigen.
      else if (wie === 'neuerTab' && tab) tab.location.href = url
      else setQr({ url, wallet })
    } catch (e) {
      if (tab) tab.close()
      setFehler(vorschauFehler(e, t, lang))
    } finally {
      setLaeuft(false)
    }
  }

  function druecke() {
    const wallet = walletFuerGeraet(geraet(), appPlattform())
    if (wallet) starte(wallet)
    else { setQr(null); setFehler(''); setWaehlen(w => !w) }
  }

  return (
    <div style={st.box}>
      <button type="button" style={st.knopf} onClick={druecke} disabled={laeuft}>
        {laeuft ? t('wv_laeuft') : t('wv_knopf')}
      </button>
      <div style={st.text}>{t('wv_text')}</div>

      {waehlen && !laeuft && (
        <div style={{marginTop:10}}>
          <div style={st.frage}>{t('wv_waehlen')}</div>
          <div style={{display:'flex',gap:8,flexWrap:'wrap'}}>
            <button type="button" style={st.wahl} onClick={()=>starte('apple')}>{t('wv_apple')}</button>
            <button type="button" style={st.wahl} onClick={()=>starte('google')}>{t('wv_google')}</button>
          </div>
        </div>
      )}

      {qr && (
        <div style={st.qrBox}>
          <div style={st.frage}>{t('wv_qr_titel')} · {qr.wallet === 'apple' ? t('wv_apple') : t('wv_google')}</div>
          <div style={{background:'white',padding:10,display:'inline-block',borderRadius:8}}>
            <QRCodeSVG value={qr.url} size={180} />
          </div>
          <div style={st.text}>{t('wv_qr_text')}</div>
          <div style={{display:'flex',gap:12,justifyContent:'center',flexWrap:'wrap',marginTop:8}}>
            <a href={qr.url} target="_blank" rel="noopener noreferrer" style={st.link}>{t('wv_hier_oeffnen')}</a>
            <button type="button" style={st.linkKnopf} onClick={()=>setQr(null)}>{t('wv_schliessen')}</button>
          </div>
        </div>
      )}

      {fehler && <div role="alert" style={st.fehler}>{fehler}</div>}
    </div>
  )
}

const st = {
  box: {marginTop:12,marginBottom:4},
  knopf: {width:'100%',padding:'11px 16px',borderRadius:10,border:'2px solid #3C3489',background:'white',color:'#3C3489',fontSize:14,fontWeight:700,cursor:'pointer'},
  text: {fontSize:11,color:'#888',marginTop:6,lineHeight:1.45},
  frage: {fontSize:12,fontWeight:700,color:'#444',marginBottom:8},
  wahl: {padding:'8px 14px',borderRadius:8,border:'2px solid #3C3489',background:'white',color:'#3C3489',fontSize:13,fontWeight:600,cursor:'pointer'},
  qrBox: {marginTop:12,padding:14,background:'#f5f5f7',borderRadius:10,textAlign:'center'},
  link: {fontSize:13,fontWeight:600,color:'#3C3489'},
  linkKnopf: {fontSize:13,fontWeight:600,color:'#666',background:'none',border:'none',cursor:'pointer',padding:0},
  fehler: {marginTop:8,fontSize:12,color:'#B3261E',lineHeight:1.45},
}
