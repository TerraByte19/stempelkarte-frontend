import { useRef, useState } from 'react'
import { useInstallPrompt } from '../hooks/useInstallPrompt'
import useDialogFokus from '../hooks/useDialogFokus'
import { useLang } from '../LangContext'
import { SCHRITTE } from '../lib/installieren'

// Eigennamen, in jeder Sprache gleich.
const REITER = [['samsung', 'Samsung'], ['android', 'Chrome'], ['ios', 'iPhone']]

/**
 * Anleitung "Stampit als App auf den Startbildschirm". Offen aus dem Banner
 * nach dem Login und aus dem Mehr-Blatt. Kann der Browser selbst
 * installieren, steht der Knopf dafuer oben; die Schritte bleiben darunter,
 * weil man die Frage des Browsers nur einmal bekommt.
 */
export default function AppAnleitung({ onZu }) {
  const { t } = useLang()
  const { kannInstallieren, installieren, geraet } = useInstallPrompt()
  const [reiter, setReiter] = useState(geraet === 'desktop' ? 'samsung' : geraet)
  const zuRef = useRef(null)
  const dialogRef = useDialogFokus({ startRef: zuRef, onEscape: onZu })

  async function jetzt() {
    if (await installieren()) onZu()
  }

  return (
      <div style={s.overlay} onClick={onZu}>
        <div ref={dialogRef} tabIndex={-1} style={s.dialog} role="dialog" aria-modal="true"
             aria-labelledby="inst-titel" onClick={e => e.stopPropagation()}>
          <div id="inst-titel" style={s.titel}>{t('inst_menu')}</div>
          <p style={s.text}>{t('inst_intro')}</p>

          {kannInstallieren && (
              <>
                <button type="button" style={s.haupt} onClick={jetzt}>{t('inst_jetzt')}</button>
                <p style={s.oder}>{t('inst_oder')}</p>
              </>
          )}

          <div style={s.reiter}>
            {REITER.map(([id, name]) => (
                <button key={id} type="button" aria-pressed={reiter === id} onClick={() => setReiter(id)}
                        style={reiter === id ? { ...s.reiterBtn, ...s.reiterAktiv } : s.reiterBtn}>{name}</button>
            ))}
          </div>
          <ol style={s.liste}>
            {SCHRITTE[reiter].map((k, i) => (
                <li key={k} style={s.schritt}><span style={s.nummer} aria-hidden="true">{i + 1}</span><span>{t(k)}</span></li>
            ))}
          </ol>
          {reiter !== 'android' && <p style={s.tipp}>{t(`inst_tipp_${reiter}`)}</p>}

          <button ref={zuRef} type="button" style={s.zweit} onClick={onZu}>{t('inst_zu')}</button>
        </div>
      </div>
  )
}

const s = {
  overlay: { position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.45)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16, zIndex: 10000 },
  dialog: { outline: 'none', background: 'white', borderRadius: 14, padding: 22, maxWidth: 420, width: '100%', maxHeight: '100%', overflowY: 'auto', boxSizing: 'border-box', boxShadow: '0 8px 30px rgba(0,0,0,0.2)', textAlign: 'start', color: '#1a1a1a' },
  titel: { fontSize: 18, fontWeight: 700, marginBottom: 8 },
  text: { fontSize: 15, color: '#333', lineHeight: 1.5, margin: '0 0 16px' },
  haupt: { width: '100%', background: '#3C3489', color: 'white', border: 'none', borderRadius: 10, padding: '14px', fontSize: 16, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit' },
  oder: { fontSize: 14, color: '#666', margin: '16px 0 8px' },
  reiter: { display: 'flex', gap: 6, marginBottom: 16 },
  reiterBtn: { flex: 1, background: '#f3f1fa', color: '#3C3489', border: 'none', borderRadius: 10, padding: '11px 6px', fontSize: 14, fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit' },
  reiterAktiv: { background: '#3C3489', color: 'white' },
  liste: { listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexDirection: 'column', gap: 14 },
  schritt: { display: 'flex', gap: 12, fontSize: 15, lineHeight: 1.45, alignItems: 'flex-start' },
  nummer: { flexShrink: 0, width: 26, height: 26, borderRadius: '50%', background: '#f3f1fa', color: '#3C3489', fontSize: 14, fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center' },
  tipp: { fontSize: 13, color: '#666', lineHeight: 1.45, margin: '16px 0 0' },
  zweit: { width: '100%', marginTop: 20, background: '#f3f1fa', color: '#3C3489', border: 'none', borderRadius: 10, padding: '12px 14px', fontSize: 15, fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit' },
}
