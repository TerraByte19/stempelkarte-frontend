import { useLang } from '../LangContext'
import { loeschText } from '../lib/loeschen'
import { euroText } from '../lib/guthabenBetrag'
import { datum } from '../lib/zahlung'

/**
 * Konto loeschen ist beantragt: wann geloescht wird. offen kommt von
 * useLoeschOffen. Bis es da ist, steht nichts da: sonst stuende kurz ein
 * festes Datum, das mit offenem Guthaben nicht stimmt.
 */
export default function LoeschungBeantragt({ loeschungAm, offen, style }) {
  const { t, lang } = useLang()
  if (offen === undefined) return null
  return (
      <>
        <p style={style}>{t(loeschText('beantragt', offen), { datum: datum(loeschungAm) })}</p>
        {offen > 0 && <p style={style}>{t('guth_konto_stand', { betrag: euroText(offen, lang) })}</p>}
      </>
  )
}
