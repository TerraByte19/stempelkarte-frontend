import { Link } from 'react-router-dom'
import { useLang } from '../../../LangContext'
import { INSTAGRAM_URL } from './Contact'
import { brancheNamen } from '../branchen'
import useAgbOeffentlich from '../../../hooks/useAgbOeffentlich'
import { agbInKraft } from '../../../lib/agb'

export default function Footer() {
  const { t, lang } = useLang()
  // AGB-Link erst, wenn AGB_PFLICHT im Backend an ist: ein ungepruefter
  // Entwurf soll nicht von jeder Seite aus verlinkt sein.
  const agbLink = agbInKraft(useAgbOeffentlich())
  return (
    <footer className="lp-footer">
      <div className="lp-wrap lp-footer-in">
        <span className="lp-footer-links">
          {brancheNamen(lang).map(b => <Link key={b.slug} to={`/branchen/${b.slug}`}>{b.name}</Link>)}
        </span>
        <span>{t('lp_foot_copy')}</span>
        <span className="lp-footer-links">
          <Link to="/impressum">{t('lp_foot_imprint')}</Link>
          <Link to="/datenschutz">{t('lp_foot_privacy')}</Link>
          {agbLink && <Link to="/agb">{t('lp_foot_agb')}</Link>}
          <Link to="/vertrauen">{t('lp_foot_trust')}</Link>
          <Link to="/tools/bewertungslink">{t('lp_foot_tool')}</Link>
          <a href={INSTAGRAM_URL} target="_blank" rel="noopener noreferrer">Instagram</a>
        </span>
        <span>{t('lp_foot_made')}</span>
      </div>
    </footer>
  )
}
