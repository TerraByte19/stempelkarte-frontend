import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import './Landing.css'
import { ankerAusHash } from '../../lib/adressen'
import Header from './sections/Header'
import Hero from './sections/Hero'
import ValueBand from './sections/ValueBand'
import Proof from './sections/Proof'
import HowItWorks from './sections/HowItWorks'
import Features from './sections/Features'
import Stimmen from './sections/Stimmen'
import Pricing from './sections/Pricing'
import Trust from './sections/Trust'
import WalletFinale from './sections/WalletFinale'
import Contact from './sections/Contact'
import Footer from './sections/Footer'

export default function Landing() {
  const { hash } = useLocation()

  // Sprung zum Abschnitt aus dem Hash (#pricing, #contact). Bei einem
  // frischen Seitenaufruf macht das der Browser selbst, nach einer
  // Weiterleitung im Router (/preise -> /#pricing) oder einem Link von der
  // Seite "nicht gefunden" aber nicht: dann stuende man oben auf der Seite.
  useEffect(() => {
    const id = ankerAusHash(hash)
    if (!id) return
    const ziel = document.getElementById(id)
    if (ziel) ziel.scrollIntoView()
  }, [hash])

  return (
    <div className="lp">
      <Header />
      <main>
        <Hero />
        <ValueBand />
        <Proof />
        <HowItWorks />
        <Features />
        <Stimmen />
        <Pricing />
        <Trust />
        <WalletFinale />
        <Contact />
      </main>
      <Footer />
    </div>
  )
}
