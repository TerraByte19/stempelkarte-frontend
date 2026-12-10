import { useEffect, useRef, useState } from 'react'
import { useLang } from '../LangContext'
import useDialogFokus from '../hooks/useDialogFokus'
import { TAB_EREIGNIS, tabBinden, tabLage, tabNamen } from '../lib/tabLaden'

/**
 * Steht in App.jsx vor jeder Ansicht, die einen Laden zeigt (Dashboard,
 * Filiale, Scanner), und merkt sich dessen Login. Wechselt der Login in
 * einem anderen Tab zu einem anderen Laden, deckt die Meldung die Seite ab
 * (lib/tabLaden). Die Seite darunter bleibt stehen: meldet sich im anderen
 * Tab wieder derselbe Laden an, geht es hier mit allen Eingaben weiter.
 *
 * 'storage' allein reicht nicht, ein schlafender Tab kann es verpassen.
 * Darum auch beim Zurueckkommen pruefen und vor jeder Anfrage (TAB_EREIGNIS).
 */
export default function TabWaechter() {
  const [fremd, setFremd] = useState(() => { tabBinden(); return tabLage() === 'fremd' })

  useEffect(() => {
    // Abgemeldet ('leer'): eine Meldung, die schon da ist, bleibt stehen.
    const pruefen = () => setFremd(vorher => {
      const lage = tabLage()
      return lage === 'leer' ? vorher : lage === 'fremd'
    })
    const ereignisse = [[window, 'storage'], [window, 'focus'], [window, 'pageshow'],
      [window, TAB_EREIGNIS], [document, 'visibilitychange']]
    ereignisse.forEach(([ziel, name]) => ziel.addEventListener(name, pruefen))
    pruefen()
    return () => ereignisse.forEach(([ziel, name]) => ziel.removeEventListener(name, pruefen))
  }, [])

  return fremd ? <Meldung /> : null
}

function Meldung() {
  const { t } = useLang()
  const knopfRef = useRef(null)
  const dialogRef = useDialogFokus({ startRef: knopfRef })
  // Der andere Tab schreibt Token und Ladennamen nacheinander.
  const [namen, setNamen] = useState(tabNamen)
  useEffect(() => {
    const neu = () => setNamen(tabNamen())
    window.addEventListener('storage', neu)
    return () => window.removeEventListener('storage', neu)
  }, [])

  return (
      <div style={s.huelle}>
        <div ref={dialogRef} tabIndex={-1} style={s.karte} role="alertdialog" aria-modal="true"
             aria-labelledby="tab-fremd-titel" aria-describedby="tab-fremd-text">
          <h1 id="tab-fremd-titel" style={s.titel}>{t('tab_fremd_title')}</h1>
          <div id="tab-fremd-text">
            {namen && (
                <p style={s.namen}>
                  {t('tab_fremd_hier')} <bdi><strong>{namen.alt}</strong></bdi><br />
                  {t('tab_fremd_jetzt')} <bdi><strong>{namen.neu}</strong></bdi>
                </p>
            )}
            <p style={s.text}>{t('tab_fremd_text')}</p>
            <p style={s.text}>{t('tab_fremd_eingaben')}</p>
          </div>
          {/* Auf den Start statt auf dieselbe Adresse: die Seite gibt es im anderen Login vielleicht nicht. */}
          <button ref={knopfRef} type="button" style={s.knopf} onClick={() => { window.location.href = '/' }}>
            {t('tab_fremd_neu_laden')}
          </button>
        </div>
      </div>
  )
}

const s = {
  // Ueber allem, auch ueber offenen Dialogen.
  huelle: { position: 'fixed', inset: 0, zIndex: 20000, background: '#F6F5FB', display: 'flex', overflowY: 'auto', padding: 24 },
  karte: { background: 'white', borderRadius: 16, padding: 24, maxWidth: 420, width: '100%', margin: 'auto', boxSizing: 'border-box', textAlign: 'center', boxShadow: '0 2px 12px rgba(0,0,0,0.08)', outline: 'none' },
  titel: { fontSize: 20, margin: '0 0 12px', color: '#1A1A2E', lineHeight: 1.3 },
  namen: { fontSize: 15, color: '#1A1A2E', background: '#F3F1FF', borderRadius: 10, padding: '10px 12px', margin: '0 0 14px', lineHeight: 1.6, overflowWrap: 'anywhere' },
  text: { fontSize: 15, color: '#5B5B73', margin: '0 0 12px', lineHeight: 1.5 },
  knopf: { width: '100%', marginTop: 8, padding: 14, borderRadius: 12, border: 'none', background: '#3C3489', color: 'white', fontWeight: 600, fontSize: 15, fontFamily: 'inherit', cursor: 'pointer' },
}
