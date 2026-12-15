import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import './Landing.css'
import './Rechtliches.css'
import Header from './sections/Header'
import Footer from './sections/Footer'
import { UNTERAUFTRAGSVERARBEITER } from './rechtliches'
import { ohneWebsiteRahmen, tabSpeicher } from '../../lib/websiteRahmen'

/**
 * Rahmen fuer die Textseiten Impressum, Datenschutz, Vertrauen und AVV:
 * dieselbe Kopf- und Fusszeile wie die Startseite, dazwischen ein schmaler
 * Lesetext. Die Texte sind Deutsch (Rechtstexte, Sitz Berlin), deshalb
 * lang="de" unabhaengig von der gewaehlten Seitensprache. Aus der Laden-App
 * (?app=1) ohne Kopf- und Fusszeile: dort stehen Preise und Werbeseiten.
 */
export default function RechtSeite({ titel, eyebrow, beschreibung, breit = false, children }) {
  const ohneRahmen = ohneWebsiteRahmen(useLocation().search, tabSpeicher())
  useEffect(() => {
    const alt = document.title
    document.title = `${titel} | Stampit`
    let meta = document.querySelector('meta[name="description"]')
    const eigenes = !meta
    if (!meta) {
      meta = document.createElement('meta')
      meta.name = 'description'
      document.head.appendChild(meta)
    }
    const altInhalt = meta.content
    if (beschreibung) meta.content = beschreibung
    window.scrollTo(0, 0)
    return () => {
      document.title = alt
      if (eigenes) meta.remove()
      else meta.content = altInhalt
    }
  }, [titel, beschreibung])

  return (
    <div className="lp">
      {!ohneRahmen && <Header />}
      <main>
        {/* Rechtstexte gibt es nur auf Deutsch: auch in der arabischen Oberflaeche
            links nach rechts, sonst springen Satzzeichen und Klammern (Live-Fund 12.12.). */}
        <article className={breit ? 'lp-recht lp-recht--breit' : 'lp-recht'} lang="de" dir="ltr">
          <div className="lp-wrap lp-recht-in">
            <header className="lp-recht-head">
              {eyebrow && <span className="lp-eyebrow">{eyebrow}</span>}
              <h1>{titel}</h1>
              {beschreibung && <p className="lp-lede">{beschreibung}</p>}
            </header>
            {children}
          </div>
        </article>
      </main>
      {!ohneRahmen && <Footer />}
    </div>
  )
}

/** Tabelle der Unterauftragsverarbeiter, gleich in Datenschutz, Vertrauen und AVV. */
export function UavTabelle() {
  return (
    <table className="lp-recht-tabelle">
      <thead>
        <tr><th>Dienst</th><th>Sitz</th><th>Wofür</th><th>Ort und Garantie</th></tr>
      </thead>
      <tbody>
        {UNTERAUFTRAGSVERARBEITER.map(u => (
          <tr key={u.name}>
            <td data-l="Dienst">{u.name}</td>
            <td data-l="Sitz">{u.sitz}</td>
            <td data-l="Wofür">{u.zweck}</td>
            <td data-l="Ort und Garantie">{u.ort}</td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}
