import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import './Landing.css'
import { useLang } from '../../LangContext'
import Header from './sections/Header'
import Footer from './sections/Footer'
import StampCard from './components/StampCard'

/**
 * Unbekannte Adresse. Vorher fand der Router hier nichts und zeichnete eine
 * leere weisse Seite. Jetzt: Kopf- und Fusszeile wie die Startseite, kurze
 * Erklaerung, Weg zurueck.
 *
 * Vercel antwortet trotzdem mit 200 (alles laeuft ueber index.html), deshalb
 * sagt "noindex" Suchmaschinen, dass sie diese Adresse nicht aufnehmen sollen.
 */
export default function NichtGefunden() {
  const { t } = useLang()
  const titel = t('nf_title')

  useEffect(() => {
    const alt = document.title
    document.title = `${titel} | Stampit`
    const robots = document.createElement('meta')
    robots.name = 'robots'
    robots.content = 'noindex'
    document.head.appendChild(robots)
    return () => {
      document.title = alt
      robots.remove()
    }
  }, [titel])

  return (
    <div className="lp">
      <Header />
      <main>
        <section className="lp-hero lp-nf">
          <div className="lp-wrap lp-hero-in">
            <div className="lp-hero-copy">
              <span className="lp-eyebrow">{t('nf_eyebrow')}</span>
              <h1>{titel}</h1>
              <p className="lp-lede">{t('nf_body')}</p>
              <div className="lp-hero-actions">
                <Link className="lp-btn lp-btn--primary" to="/">{t('nf_home')}</Link>
                <Link className="lp-btn lp-btn--ghost" to={{ pathname: '/', hash: '#contact' }}>{t('nf_contact')}</Link>
              </div>
            </div>
            {/* Leere Karte: hier gab es nichts zu stempeln. Nur Deko. */}
            <div className="lp-hero-card" aria-hidden="true">
              <StampCard stamps={0} shop="Stampit" location="404" reward={t('nf_title')} chip="0/6" />
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  )
}
