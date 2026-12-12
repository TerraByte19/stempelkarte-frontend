import { useEffect, useRef, useState } from 'react'
import { useLang } from '../LangContext'
import { kameraErlauben, starteDauerScan } from '../lib/scanner/nativ'
import { einstellungenOeffnen } from '../lib/geraet/einstellungen'

/**
 * Scanner-Fenster der App ueber der durchsichtigen Seite. Solange es da
 * ist, laeuft die Kamera; beim Entfernen geht sie aus. Kamera verweigert:
 * Hinweis mit "Einstellungen oeffnen" (das Feld fuer Hand-Scanner bleibt
 * auf der Seite darunter).
 *
 * einmal: nur den ersten Code melden. Das Plugin meldet einen Code in jedem
 * Bild; bis das Fenster nach dem ersten Treffer wirklich weg ist, kaemen
 * sonst weitere Meldungen (Login, Filial-Korrektur haben keine eigene Sperre).
 *
 * kiosk: Kundentablet. Kein "Abbrechen" (der Kunde soll die Kamera nicht
 * ausmachen koennen), Hinweis gross; den Ausgang fuers Personal legt
 * KioskBeenden darueber. Geht die Kamera nicht, bekommt die Seite
 * onProblem('verweigert' | 'fehler') und kuemmert sich selbst.
 * vorne: vordere Kamera. Gilt fuer die Lebensdauer des Fensters, zum
 * Wechseln baut Kiosk.jsx es neu auf.
 */
export default function NativScanner({ onCode, onAbbruch, hinweis, einmal = false, kiosk = false, vorne = false, onProblem }) {
  const { t } = useLang()
  const [zustand, setZustand] = useState('start')   // start | laeuft | verweigert | fehler
  const onCodeRef = useRef(onCode)
  const einmalRef = useRef(einmal)
  const problemRef = useRef(onProblem)
  const vorneRef = useRef(vorne)
  const gemeldet = useRef(false)
  useEffect(() => {
    onCodeRef.current = onCode
    einmalRef.current = einmal
    problemRef.current = onProblem
  })

  useEffect(() => {
    let lebt = true
    let stopp = null
    let scanFehler = false
    const problem = art => { setZustand(art); problemRef.current?.(art) }
    ;(async () => {
      try {
        const erlaubt = await kameraErlauben()
        if (!lebt) return
        if (erlaubt !== 'granted') { problem('verweigert'); return }
        const s = await starteDauerScan(code => {
          // abgebautes Fenster: nichts mehr an die Seite melden
          if (!lebt) return
          if (einmalRef.current) {
            if (gemeldet.current) return
            gemeldet.current = true
          }
          onCodeRef.current?.(code)
        }, meldung => {
          // scanError: nativ.js hat den Scan schon gestoppt
          scanFehler = true
          stopp = null
          console.warn('BarcodeScanner', 'scanError', meldung)
          if (lebt) problem('fehler')
        }, { vorne: vorneRef.current })
        if (!lebt || scanFehler) { s(); return }
        stopp = s
        setZustand('laeuft')
      } catch (e) {
        // nur die Meldung, nie den gescannten Inhalt
        console.warn('BarcodeScanner', 'start', e?.message)
        if (lebt) problem('fehler')
      }
    })()
    return () => { lebt = false; stopp?.() }
  }, [])

  return (
      <div className="nativ-scanner" style={s.huelle} role="dialog" aria-label={hinweis || t('nativ_scan_hint')}>
        {zustand === 'laeuft' && <div style={s.rahmen} />}
        <div style={kiosk ? { ...s.leiste, ...s.leisteKiosk } : s.leiste}>
          {zustand === 'verweigert' ? (
              <>
                <p style={s.text}><b>{t('nativ_kamera_verweigert_title')}</b><br />{t('nativ_kamera_verweigert_text')}</p>
                <button type="button" style={s.knopf} onClick={einstellungenOeffnen}>{t('app_einstellungen_oeffnen')}</button>
              </>
          ) : zustand === 'fehler' ? (
              <p style={s.text}>{t('common_camera_error')}</p>
          ) : (
              <p style={kiosk ? s.textKiosk : s.text}>{hinweis || t('nativ_scan_hint')}</p>
          )}
          {!kiosk && <button type="button" style={s.abbrechen} onClick={onAbbruch}>{t('nativ_scan_abbrechen')}</button>}
        </div>
      </div>
  )
}

const s = {
  huelle: { position: 'fixed', inset: 0, zIndex: 1000, display: 'flex', flexDirection: 'column', justifyContent: 'flex-end' },
  rahmen: { position: 'absolute', top: '42%', left: '50%', width: '70vw', maxWidth: 320, aspectRatio: '1', transform: 'translate(-50%, -50%)', border: '3px solid #fff', borderRadius: 16, boxShadow: '0 0 0 9999px rgba(0,0,0,.35)' },
  leiste: { position: 'relative', background: 'rgba(0,0,0,.75)', color: '#fff', padding: 16, paddingBottom: 'calc(16px + env(safe-area-inset-bottom))', display: 'flex', flexDirection: 'column', gap: 10, textAlign: 'center' },
  // unten Platz fuer den blassen Knopf von KioskBeenden
  leisteKiosk: { paddingTop: 24, paddingBottom: 'calc(56px + env(safe-area-inset-bottom))' },
  text: { margin: 0, fontSize: 15, lineHeight: 1.45 },
  textKiosk: { margin: 0, fontSize: 30, fontWeight: 800, lineHeight: 1.2 },
  knopf: { padding: 12, borderRadius: 12, border: 'none', background: '#fff', color: '#3C3489', fontWeight: 600, fontSize: 15 },
  abbrechen: { padding: 12, borderRadius: 12, border: '1.5px solid #fff', background: 'transparent', color: '#fff', fontWeight: 600, fontSize: 15 },
}
