import { useLang } from '../../../LangContext'
import Reveal from '../components/Reveal'

// Sortiert nach Nutzen fuer den Laden: erst was Kunden bringt und das
// Stempeln leicht macht, dann was sie wiederkommen laesst, zuletzt
// Verwaltung. Nur Funktionen, die es im Produkt wirklich gibt (siehe
// Preisliste lp_price_f_*); zwoelf Kacheln, damit das Raster bei 3, 2 und
// 1 Spalte ohne angebrochene Zeile aufgeht.
const IDS = [
  'wallet', 'scanner', 'nfc', 'push',
  'geburtstag', 'willkommen', 'google', 'statistik',
  'design', 'filialen', 'team', 'sprachen',
]

export default function Features() {
  const { t } = useLang()
  return (
    <section id="features" className="lp-features">
      <div className="lp-wrap">
        <Reveal>
          <div className="lp-sec-head">
            <h2>{t('lp_feat_title')}</h2>
          </div>
        </Reveal>
        <div className="lp-feat-grid">
          {IDS.map((id, i) => (
            <Reveal key={id} delay={(i % 3) * 40}>
              <article className="lp-feat">
                <h3>{t(`lp_fx_${id}_t`)}</h3>
                <p>{t(`lp_fx_${id}_b`)}</p>
              </article>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  )
}
