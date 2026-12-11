import { useState } from 'react'
import { useLang, localeTag } from '../../../LangContext'
import { Link } from 'react-router-dom'
import Reveal from '../components/Reveal'
import useSelbstAnmeldung from '../../../hooks/useSelbstAnmeldung'
import { betragZusammen } from '../../../lib/preis'

// Ein Tarif: 49 € im Monat fuer alle, egal wie viele Kunden. Mit Filialen
// 49 € fuer den ersten Standort, 29 € je weitere Filiale, ab 3 Filialen Angebot.
// Monatspreise netto (zzgl. 19 % MwSt., so steht es auch in jedem Preistext).
// Jaehrlich = 11 von 12 Monaten bezahlt (1 Monat gratis),
// 2 Jahre = 21 von 24 Monaten bezahlt (3 Monate gratis). Auf der Karte steht
// der Betrag pro Monat, auf ganze Euro abgerundet (44 € statt 44,92 €, 42 €
// statt 42,88 €) - so stimmt "gratis" weiter, der Laden zahlt eher weniger.
const MONAT = 49
const ZAHLWEISEN = [
  { id: 'monat', name: 'lp_price_monthly', monate: 1, bezahlt: 1 },
  { id: 'jahr', name: 'lp_price_yearly', monate: 12, bezahlt: 11, spar: 'lp_price_save', hinweis: 'lp_price_year_hint' },
  { id: 'zwei', name: 'lp_price_2years', monate: 24, bezahlt: 21, spar: 'lp_price_save_2', hinweis: 'lp_price_2year_hint' },
]

// Alle Funktionen zum Aufklappen, nach Gruppen. Nur Dinge, die es wirklich gibt:
// keine Geschenkkarte, keine Kassen-Anbindung.
const FUNKTIONEN = [
  { id: 'karten', zeilen: ['typen', 'wallet', 'design', 'willkommen', 'stufen', 'aufkleber'] },
  { id: 'kunden', zeilen: ['scanner', 'team', 'liste', 'gruppen', 'statistik', 'bewertung'] },
  { id: 'auto', zeilen: ['nah', 'stempel', 'rueckhol'] },
  { id: 'marketing', zeilen: ['kampagnen', 'autonachr', 'baukasten', 'tagesangebot', 'newsletter', 'api'] },
]
// 6 = Rechnung und MwSt.: Stampit ist umsatzsteuerpflichtig, alle Betraege
// hier sind netto, abgebucht wird zzgl. 19 % (Steuersatz bei Stripe).
const FRAGEN = [1, 5, 3, 4, 6]

// Der Kontakt-Abschnitt hoert darauf und schreibt den Tarif in die Nachricht.
export const TARIF_EVENT = 'lp:tarif'

export default function Pricing() {
  const { t, lang } = useLang()
  // Selbst-Anmeldung an: der Knopf fuehrt zur Anmeldung, Kontakt bleibt darunter.
  const selbst = useSelbstAnmeldung()
  const [zahlweiseId, setZahlweiseId] = useState('monat')
  const zahlweise = ZAHLWEISEN.find(z => z.id === zahlweiseId)

  // Preistexte: der Betrag bleibt am Zeilenende zusammen.
  const preisText = key => betragZusammen(t(key))

  // Ganze Betraege ohne Nachkommastellen, sonst zwei. Tuerkisch wie im
  // Fliesstext ("49 €"), sonst staende daneben in derselben Karte "€49".
  const euro = betrag => {
    const stellen = Number.isInteger(betrag) ? 0 : 2
    return new Intl.NumberFormat(localeTag(lang === 'tr' ? 'de' : lang), {
      style: 'currency', currency: 'EUR',
      minimumFractionDigits: stellen, maximumFractionDigits: stellen,
    }).format(betrag)
  }
  // Monatsbetrag fuer die gewaehlte Zahlweise, auf ganze Euro abgerundet.
  const proMonat = Math.floor(MONAT * zahlweise.bezahlt / zahlweise.monate)

  function waehlen() {
    const nachricht = t('lp_price_msg', { zahlweise: t(zahlweise.name) })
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
              <p className="lp-lede">{preisText('lp_price_body')}</p>
              <ul className="lp-price-trust">
                {[1, 2, 3].map(n => <li key={n}>{t(`lp_price_trust_${n}`)}</li>)}
              </ul>
            </div>
            <div className="lp-price-switch" role="group" aria-label={t('lp_price_billing')}>
              {ZAHLWEISEN.map(z => (
                  <button key={z.id} type="button" aria-pressed={z.id === zahlweiseId} onClick={() => setZahlweiseId(z.id)}>
                    {t(z.name)}
                    {z.spar && <span className="lp-price-save">{t(z.spar)}</span>}
                  </button>
              ))}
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
                  {zahlweise.hinweis
                      ? t(zahlweise.hinweis, { summe: euro(proMonat * zahlweise.monate) })
                      : t('lp_price_vat')}
                </p>
              </div>

              {selbst ? (
                  <>
                    <Link className="lp-btn lp-tier-btn" to="/anmelden">{t('lp_price_cta')}</Link>
                    <a className="lp-tier-hint lp-tier-frage" href="#contact" onClick={waehlen}>{t('lp_signup_or')}</a>
                  </>
              ) : (
                  <a className="lp-btn lp-tier-btn" href="#contact" onClick={waehlen}>
                    {t('lp_price_cta')}
                  </a>
              )}

              <ul className="lp-tier-list">
                <li>{t('lp_price_ein_unbegrenzt')}</li>
                <li>{preisText('lp_price_ein_filiale')}</li>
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

        <p className="lp-price-foot">{t('lp_price_foot')}</p>
        {/* Selbst anmelden koennen sich nur Laeden mit Sitz in Deutschland (AGB § 1). */}
        <p className="lp-price-foot lp-price-ausland">
          {t('lp_price_ausland')} <a href="#contact">{t('lp_price_ausland_cta')}</a>
        </p>

        {/* Eigene Klasse lp-pfaq: lp-faq gehoert den Branchenseiten (Branchen.css),
            deren Regeln sonst hier mitgreifen. */}
        <Reveal>
          <div className="lp-pfaq">
            <div className="lp-pfaq-head">
              <h3>{t('lp_price_faq_title')}</h3>
              <p>{t('lp_price_faq_sub')}</p>
              <a className="lp-btn lp-btn--ghost" href="#contact">{t('lp_price_faq_cta')}</a>
            </div>
            <div className="lp-pfaq-list">
              {FRAGEN.map(n => (
                  <details key={n} name="lp-pfaq">
                    <summary>{t(`lp_price_faq_${n}_q`)}</summary>
                    <p>{preisText(`lp_price_faq_${n}_a`)}</p>
                  </details>
              ))}
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  )
}
