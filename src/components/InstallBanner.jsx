import { useLayoutEffect, useRef, useState } from 'react'
import { useInstallPrompt } from '../hooks/useInstallPrompt'
import { useLang } from '../LangContext'
import Icon from './Icon'
import AppAnleitung from './AppAnleitung'
import { platzFuerBanner, setzeBannerPlatz } from '../lib/installieren'

export default function InstallBanner() {
    const { t } = useLang()
    const { kannInstallieren, installieren, installiert, geraet } = useInstallPrompt()
    const [anleitung, setAnleitung] = useState(false)
    const [dismissed, setDismissed] = useState(
        () => localStorage.getItem('installDismissed') === 'true'
    )

    function dismiss() {
        localStorage.setItem('installDismissed', 'true')
        setDismissed(true)
    }

    // Auch ohne Frage des Browsers zeigen (Samsung, iPhone): dann fuehrt der
    // Knopf zur Anleitung. Am Rechner nur, wenn der Browser es anbietet.
    // Das Banner bleibt unter der Anleitung stehen, damit der Fokus beim
    // Schliessen auf seinen Knopf zurueck kann.
    const weg = installiert || dismissed || (!kannInstallieren && geraet === 'desktop')

    // Solange der Balken zu sehen ist, bekommt die Seite unten Platz (index.css),
    // sonst verdeckt er das Letzte jeder Seite. Gemessen statt fest, weil der
    // Text je nach Sprache und Breite umbricht; Hoehe 0 = per CSS ausgeblendet.
    const bannerRef = useRef(null)
    useLayoutEffect(() => {
        const el = bannerRef.current
        const wurzel = document.documentElement
        if (weg || !el) return
        const messen = () => setzeBannerPlatz(wurzel, platzFuerBanner(
            el.getBoundingClientRect().height,
            parseFloat(getComputedStyle(el).bottom)))
        messen()
        const beobachter = typeof ResizeObserver === 'function' ? new ResizeObserver(messen) : null
        beobachter?.observe(el)
        window.addEventListener('resize', messen)
        return () => {
            beobachter?.disconnect()
            window.removeEventListener('resize', messen)
            setzeBannerPlatz(wurzel, 0)
        }
    }, [weg])

    return (
        <>
        {!weg && (
        <div ref={bannerRef} className="install-banner" style={styles.banner}>
            <div style={styles.left}>
                <div style={{ ...styles.icon, display: 'flex' }}><Icon name="download" size={26} strokeWidth={1.8} /></div>
                <div>
                    <div style={styles.title}>{t('install_title')}</div>
                    <div style={styles.subtitle}>
                        {t('install_hint')}
                    </div>
                </div>
            </div>
            <div style={styles.right}>
                <button style={styles.btnInstall} onClick={kannInstallieren ? installieren : () => setAnleitung(true)}>
                    {t(kannInstallieren ? 'install_btn' : 'inst_so_gehts')}
                </button>
                <button style={styles.btnDismiss} onClick={dismiss}>✕</button>
            </div>
        </div>
        )}
        {anleitung && <AppAnleitung onZu={() => setAnleitung(false)} />}
        </>
    )
}

const styles = {
    banner: {
        // ueber der unteren Leiste; die waechst um die Home-Leiste (Layout.css)
        position: 'fixed', bottom: 'calc(80px + env(safe-area-inset-bottom))', left: 12, right: 12,
        background: '#3C3489', color: 'white', borderRadius: 14,
        padding: '12px 16px', display: 'flex', alignItems: 'center',
        justifyContent: 'space-between', boxShadow: '0 4px 20px rgba(0,0,0,0.25)',
        zIndex: 105, gap: 12,   // ueber der unteren Leiste (100), unter dem Mehr-Blatt (110)
    },
    left: { display: 'flex', alignItems: 'center', gap: 12, flex: 1 },
    icon: { fontSize: 28, flexShrink: 0 },
    title: { fontSize: 14, fontWeight: 700 },
    subtitle: { fontSize: 12, opacity: 0.85, marginTop: 2 },
    right: { display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 },
    btnInstall: {
        background: 'white', color: '#3C3489', border: 'none',
        borderRadius: 8, padding: '7px 14px', fontSize: 13,
        fontWeight: 700, cursor: 'pointer',
    },
    btnDismiss: {
        background: 'rgba(255,255,255,0.2)', color: 'white',
        border: 'none', borderRadius: 8, padding: '7px 10px',
        fontSize: 13, cursor: 'pointer',
    },
}