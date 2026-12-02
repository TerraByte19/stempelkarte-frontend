import { useEffect, useRef } from 'react'
import { useLocation } from 'react-router-dom'
import './Landing.css'
import { ankerAusHash } from '../../lib/adressen'
import { ankerFesthalten } from './ankerSprung'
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
  const seite = useRef(null)

  // Sprung zum Abschnitt aus dem Hash (#pricing, #contact). Nach einer
  // Weiterleitung im Router (/preise -> /#pricing) macht das der Browser
  // nicht selbst. Und weil "Stimmen" erst nach der Server-Antwort erscheint
  // und die Preise nach unten schiebt, haelt ankerFesthalten das Ziel, bis
  // der Nutzer selbst scrollt (gilt auch fuer die Kopfzeilen-Links).
  useEffect(() => {
    const id = ankerAusHash(hash)
    if (!id) return
    const ziel = document.getElementById(id)
    if (!ziel) return
    return ankerFesthalten(ziel, {
      fenster: window,
      ResizeObs: window.ResizeObserver,
      beobachtet: seite.current,
    })
  }, [hash])

  return (
    <div className="lp" ref={seite}>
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
