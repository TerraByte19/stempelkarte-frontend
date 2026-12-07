import { useLang } from '../../../LangContext'
import { Link } from 'react-router-dom'
import StampCard from '../components/StampCard'
import useSelbstAnmeldung from '../../../hooks/useSelbstAnmeldung'

export default function Hero() {
  const { t } = useLang()
  // Selbst-Anmeldung an (SELBST_ANMELDUNG_AKTIV): Hauptknopf fuehrt dorthin,
  // das Kontaktformular bleibt als zweiter Weg.
  const selbst = useSelbstAnmeldung()
  return (
    <section id="hero" className="lp-hero">
      <div className="lp-wrap lp-hero-in">
        <div className="lp-hero-copy">
          <h1>{t('lp_hero_title')}</h1>
          <p className="lp-lede">{t('lp_hero_body')}</p>
          <div className="lp-hero-actions">
            {selbst
                ? <Link className="lp-btn lp-btn--primary" to="/anmelden">{t('lp_signup_cta')}</Link>
                : <a className="lp-btn lp-btn--primary" href="#contact">{t('lp_hero_cta')}</a>}
            <a className="lp-btn lp-btn--ghost" href="/demo">{t('lp_hero_demo')}</a>
          </div>
          <p className="lp-hero-note">{t('lp_hero_note')}</p>
          {selbst && <p className="lp-hero-note"><a href="#contact">{t('lp_signup_or')}</a></p>}
        </div>
        <div className="lp-hero-card">
          <div className="lp-bob">
            <StampCard
              stamps={1}
              shop={t('lp_card_shop')}
              reward={t('lp_card_reward')}
              chip={t('lp_card_chip')}
            />
          </div>
        </div>
      </div>
    </section>
  )
}
