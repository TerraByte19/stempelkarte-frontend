import { Fragment, useEffect } from 'react'
import RechtSeite from './RechtSeite'
import { BETREIBER } from './rechtliches'
import { AGB_ABSCHNITTE, AGB_ENTWURF_STAND, AGB_FASSUNG } from '../../legal/agb.de'
import { agbFassungsAnzeige, agbSeiteInKraft, agbSprachHinweis } from '../../lib/agb'
import useAgbOeffentlich from '../../hooks/useAgbOeffentlich'
import { useLang } from '../../LangContext'

/**
 * /agb: Allgemeine Geschaeftsbedingungen, nur Deutsch. Der Text steht in
 * src/legal/agb.de.js. Solange AGB_VERSION/AVV_VERSION im Backend fehlen,
 * AGB_FASSUNG hier null ist oder das Backend nicht antwortet, steht oben
 * "Entwurf, noch nicht in Kraft".
 */
export default function Agb() {
  const { lang } = useLang()
  const oeffentlich = useAgbOeffentlich()
  // AGB_FASSUNG null = der Text hier ist ein Entwurf: dann nie "in Kraft",
  // auch wenn das Backend schon eine Fassung meldet.
  const inKraft = agbSeiteInKraft(oeffentlich, AGB_FASSUNG)
  const sprachHinweis = agbSprachHinweis(lang)
  const fassung = agbFassungsAnzeige(oeffentlich, AGB_FASSUNG, AGB_ENTWURF_STAND)

  // Text in agb.de.js und AGB_VERSION im Backend passen nicht zusammen:
  // die Laeden stimmen dann womoeglich einem anderen Text zu.
  useEffect(() => {
    if (fassung.abweichung) {
      console.warn(`AGB: AGB_VERSION im Backend (${oeffentlich?.version}) passt nicht zu AGB_FASSUNG `
        + `in src/legal/agb.de.js (${AGB_FASSUNG}).`)
    }
  }, [fassung.abweichung, oeffentlich?.version])

  // Entwurf nicht in Suchmaschinen: noindex, bis die AGB in Kraft sind.
  useEffect(() => {
    if (inKraft) return
    const meta = document.createElement('meta')
    meta.name = 'robots'
    meta.content = 'noindex'
    document.head.appendChild(meta)
    return () => meta.remove()
  }, [inKraft])

  return (
    <RechtSeite breit
                eyebrow="Rechtliches"
                titel="Allgemeine Geschäftsbedingungen (AGB)"
                beschreibung="Bedingungen für die Nutzung von Stampit durch Läden und Unternehmen.">

      {sprachHinweis && (
        <div className="lp-recht-box" lang={lang} dir={lang === 'ar' ? 'rtl' : 'ltr'}>
          <p>{sprachHinweis}</p>
        </div>
      )}

      {!inKraft && (
        <div className="lp-recht-box lp-recht-box--hinweis" role="note">
          <p><strong>Entwurf, noch nicht in Kraft.</strong> Diese AGB
            gelten noch nicht.</p>
        </div>
      )}

      <div className="lp-recht-aktionen">
        <button type="button" className="lp-btn lp-btn--ghost" onClick={() => window.print()}>Drucken oder als PDF speichern</button>
      </div>

      <p className="lp-recht-meta">{fassung.text}</p>

      {AGB_ABSCHNITTE.map(a => (
        <Fragment key={a.nr}>
          <h2 id={`p${a.nr}`}>§ {a.nr} {a.titel}</h2>
          {a.ohneNummern ? (
            a.absaetze.map((x, i) => <Absatz key={i} absatz={x} als="p" />)
          ) : a.liste ? (
            <ul>{a.absaetze.map((x, i) => <Absatz key={i} absatz={x} />)}</ul>
          ) : (
            <ol>{a.absaetze.map((x, i) => <Absatz key={i} absatz={x} />)}</ol>
          )}
        </Fragment>
      ))}
    </RechtSeite>
  )
}

function Absatz({ absatz, als = 'li' }) {
  const Tag = als
  if (typeof absatz === 'string') return <Tag>{absatz}</Tag>
  return (
    <Tag>
      {absatz.fett && <><strong>{absatz.fett}</strong>{' '}</>}
      {absatz.text}
      {absatz.anbieter && <Anbieter />}
      {absatz.punkte && <ul>{absatz.punkte.map(p => <li key={p}>{p}</li>)}</ul>}
      {absatz.tabelle && (
        <table className="lp-recht-tabelle">
          <thead><tr>{absatz.tabelle.kopf.map(k => <th key={k}>{k}</th>)}</tr></thead>
          <tbody>
            {absatz.tabelle.zeilen.map(z => (
              <tr key={z[0]}>
                {z.map((zelle, i) => <td key={i} data-l={absatz.tabelle.kopf[i]}>{zelle}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </Tag>
  )
}

/** Anschrift wie im Impressum (rechtliches.js), damit sich nichts widerspricht. */
function Anbieter() {
  return (
    <span style={{ display: 'block', margin: '6px 0 4px' }}>
      {BETREIBER.marke}, Inhaber: {BETREIBER.inhaber}<br />
      {BETREIBER.adresszusatz}<br />
      {BETREIBER.strasse}<br />
      {BETREIBER.plzOrt}<br />
      {BETREIBER.land}<br />
      E-Mail: {BETREIBER.email}<br />
      Website: {BETREIBER.website}<br />
      (im Folgenden „Stampit“)
      {BETREIBER.ustId && <><br />Umsatzsteuer-Identifikationsnummer: {BETREIBER.ustId}</>}
    </span>
  )
}
