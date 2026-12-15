import { useState } from 'react'
import { useLang } from '../LangContext'
import KettenSection from '../components/KettenSection'
import FilialenSection from '../components/FilialenSection'
import TeamSection from '../components/TeamSection'
import StandorteSection from '../components/StandorteSection'
import ScannerSetupSection from '../components/ScannerSetupSection'

/**
 * Team & Standorte: Filialen-Uebersicht (Zahlen je Standort), die
 * Mitarbeiter-Zugaenge mit Rolle und Filiale, die Standorte selbst.
 * Vorher lagen Team und Orte im Profil. Die QR-Codes zum Einrichten eines
 * Scanner-Geraets stehen direkt unter den Zugaengen (vorher im Dashboard).
 */
export default function Team() {
  const { t } = useLang()
  // Aendert die Kette ihre Filialen, laedt die Standort-Liste darunter neu.
  const [stand, setStand] = useState(0)
  // Nach "Alle Geraete abmelden" sind die QR-Codes zum Einrichten andere.
  const [geraete, setGeraete] = useState(0)
  return (
      <div style={s.page}>
        <h1 style={s.title}>{t('team_title')}</h1>
        <p style={s.subtitle}>{t('team_subtitle')}</p>
        {/* Filialen-Uebersicht und weitere Orte: Anzahl schaltet der Admin frei (Standard keine). */}
        <FilialenSection />
        {/* Nur Tarif Kette: Filialen schalten, Liste einfuegen, Filial-Logins. */}
        <KettenSection onGeaendert={() => setStand(n => n + 1)} />
        <TeamSection onAbgemeldet={() => setGeraete(n => n + 1)} />
        <ScannerSetupSection key={`geraete-${geraete}`} />
        <StandorteSection key={stand} />
      </div>
  )
}

const s = {
  page: { maxWidth: 760, margin: '0 auto' },
  title: { fontSize: 24, fontWeight: 700, margin: '0 0 4px', color: '#1a1a1a' },
  subtitle: { fontSize: 14, color: '#888', margin: '0 0 24px' },
}
