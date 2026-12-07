import { useEffect, useState } from 'react'
import { anmeldungAktiv, standHolen } from '../lib/anmeldung'

const BASIS = import.meta.env.VITE_API_URL || 'http://localhost:8080'

// Einmal je Seitenaufruf fragen, nicht je Abschnitt (Hero und Preise).
let anfrage = null

/**
 * Ist die Selbst-Anmeldung an (Schalter SELBST_ANMELDUNG_AKTIV im Backend)?
 * false, solange die Antwort fehlt: der Knopf erscheint erst, wenn klar ist,
 * dass hinter ihm etwas kommt.
 */
export default function useSelbstAnmeldung() {
  const [aktiv, setAktiv] = useState(false)
  useEffect(() => {
    let lebt = true
    if (!anfrage) anfrage = anmeldungAktiv(standHolen(BASIS))
    anfrage.then(a => { if (lebt) setAktiv(a) })
    return () => { lebt = false }
  }, [])
  return aktiv
}
