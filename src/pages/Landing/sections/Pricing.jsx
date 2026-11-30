import { useState } from 'react'
import { useLang, localeTag } from '../../../LangContext'
import Reveal from '../components/Reveal'

// Ein Tarif: 29 € im Monat bis 200 Kundenkarten, ab 201 Karten 49 €. Mit Filialen
// 49 € fuer den ersten Standort, 29 € je weitere Filiale, ab 3 Filialen Angebot.
// Monatspreise netto. Jaehrlich = elf Monatspreise (ein Monat gratis), auf der
// Karte als Monatsbetrag gezeigt.
const BEZAHLTE_MONATE = 11
const MONAT = 29

// Alle Funktionen zum Aufklappen, nach Gruppen. Nur Dinge, die es wirklich gibt:
// keine Geschenkkarte, keine Kassen-Anbindung.
const FUNKTIONEN = [
  { id: 'karten', zeilen: ['typen', 'wallet', 'design', 'willkommen', 'stufen', 'aufkleber'] },
  { id: 'kunden', zeilen: ['scanner', 'team', 'liste', 'gruppen', 'statistik', 'bewertung'] },
  { id: 'auto', zeilen: ['nah', 'stempel', 'rueckhol'] },
  { id: 'marketing', zeilen: ['kampagnen', 'autonachr', 'baukasten', 'tagesangebot', 'newsletter', 'api'] },
]
const FRAGEN = [1, 5, 3, 4]

// Der Kontakt-Abschnitt hoert darauf und schreibt den Tarif in die Nachricht.
export const TARIF_EVENT = 'lp:tarif'

export default function Pricing() {
  const { t, lang } = useLang()
  const [jaehrlich, setJaehrlich] = useState(false)

  // Ganze Betraege ohne Nachkommastellen, sonst zwei (26,58 €).
  const euro = betrag => {
    const stellen = Number.isInteger(betrag) ? 0 : 2
    return new Intl.NumberFormat(localeTag(lang), {
      style: 'currency', currency: 'EUR',
      minimumFractionDigits: stellen, maximumFractionDigits: stellen,
    }).format(betrag)
  }
  // Monatsbetrag fuer die gewaehlte Zahlweise, auf Cent gerundet.
  const proMonat = jaehrlich ? Math.round(MONAT * BEZAHLTE_MONATE / 12 * 100) / 100 : MONAT

  function waehlen() {
    const nachricht = t('lp_price_msg', { zahlweise: t(jaehrlich ? 'lp_price_yearly' : 'lp_price_monthly') })
    window.dispatchEvent(new CustomEvent(TARIF_EVENT, { detail: nachricht }))
  }

  function empfohlen() {
    window.dispatchEvent(new CustomEvent(TARIF_EVENT, { detail: t('lp_price_ref_msg') }))
  }

  return (
    <section id="pricing" className="lp-pricing">
      <div className="lp-wrap">
        <Reveal>
          <div className="lp-price-head">
            <div className="lp-sec-head">
              <h2>{t('lp_price_title')}</h2>
              <p className="lp-lede">{t('lp_price_body')}</p>
              <ul className="lp-price-trust">
                {[1, 2, 3].map(n => <li key={n}>{t(`lp_price_trust_${n}`)}</li>)}
              </ul>
            </div>
            <div className="lp-price-switch" role="group" aria-label={t('lp_price_billing')}>
              <button type="button" aria-pressed={!jaehrlich} onClick={() => setJaehrlich(false)}>
                {t('lp_price_monthly')}
              </button>
              <button type="button" aria-pressed={jaehrlich} onClick={() => setJaehrlich(true)}>
                {t('lp_price_yearly')}
                <span className="lp-price-save">{t('lp_price_save')}</span>
              </button>
            </div>
          </div>
        </Reveal>

        <div className="lp-price-grid" style={{ gridTemplateColumns: 'minmax(0, 560px)', justifyContent: 'center' }}>
          <Reveal>
            <article className="lp-tier lp-tier--pro">
              <div className="lp-tier-top">
                <h3>{t('lp_price_ein_name')}</h3>
                <p className="lp-tier-sub">{t('lp_price_ein_sub')}</p>
              </div>

              <div className="lp-tier-preis">
                <p className="lp-tier-amount">
                  <span dir="ltr">{euro(proMonat)}</span>
                </p>
                <p className="lp-tier-hint">{t('lp_price_ein_stufe')}</p>
                <p className="lp-tier-hint">
                  {jaehrlich
                      ? t('lp_price_year_hint', { summe: euro(MONAT * BEZAHLTE_MONATE) })
                      : t('lp_price_vat')}
                </p>
              </div>

              <a className="lp-btn lp-tier-btn" href="#contact" onClick={waehlen}>
                {t('lp_price_cta')}
              </a>

              <ul className="lp-tier-list">
                <li>{t('lp_price_ein_gross')}</li>
                <li>{t('lp_price_ein_filiale')}</li>
                <li>{t('lp_price_ein_anfrage')}</li>
              </ul>
            </article>
          </Reveal>
        </div>

        {/* Laden wirbt Laden: wer empfohlen wurde, sagt es im Kontaktformular.
            Den Gratismonat fuer beide traegt der Betreiber von Hand ein. */}
        <Reveal>
          <div className="lp-ref">
            <div className="lp-ref-copy">
              <h3>{t('lp_price_ref_title')}</h3>
              <p>{t('lp_price_ref_body')}</p>
            </div>
            <a className="lp-btn lp-btn--ghost" href="#contact" onClick={empfohlen}>{t('lp_price_ref_cta')}</a>
          </div>
        </Reveal>

        <details className="lp-cmp">
          <summary>{t('lp_price_ein_alle')}</summary>
          <div className="lp-cmp-scroll">
            <table>
              {FUNKTIONEN.map(gruppe => (
                  <tbody key={gruppe.id}>
                    <tr className="lp-cmp-gruppe">
                      <th scope="colgroup" colSpan={2}>{t(`lp_price_g_${gruppe.id}`)}</th>
                    </tr>
                    {gruppe.zeilen.map(id => (
                        <tr key={id}>
                          <th scope="row">{t(`lp_price_f_${id}`)}</th>
                          <td><span className="lp-cmp-ja" aria-label={t('lp_price_cmp_yes')} role="img" /></td>
                        </tr>
                    ))}
                  </tbody>
              ))}
            </table>
          </div>
        </details>

        <div className="lp-faq">
          <h3>{t('lp_price_faq_title')}</h3>
          {FRAGEN.map(n => (
              <details key={n}>
                <summary>{t(`lp_price_faq_${n}_q`)}</summary>
                <p>{t(`lp_price_faq_${n}_a`)}</p>
              </details>
          ))}
        </div>

        <p className="lp-price-foot">{t('lp_price_foot')}</p>
      </div>
    </section>
  )
}
