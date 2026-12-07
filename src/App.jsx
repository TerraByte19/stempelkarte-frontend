import { lazy, Suspense, useEffect } from 'react'
import { Routes, Route, Navigate, useLocation } from 'react-router-dom'
import { LangProvider } from './LangContext'
import Login from './pages/Login'
import Dashboard from './pages/Dashboard'
import Karten from './pages/Karten'
import Profil from './pages/Profil'
import Layout from './components/Layout'
import InstallBanner from './components/InstallBanner'
import Landing from './pages/Landing/Landing'
import FilialeLayout from './components/FilialeLayout'
import { istFiliale } from './lib/rolle'
import { rueckkehrErgebnis } from './lib/zahlung'
import { PREIS_PFADE, PREIS_ZIEL, kundenZiel } from './lib/adressen'

// Nachgeladen statt mitgebundelt. Scanner zieht html5-qrcode (~3 MB) nach
// sich, Statistik und Admin sind gross und werden selten als erstes geoeffnet.
// Ohne das laedt ein Besucher der Landing-Page den kompletten App-Code mit.
const Scanner = lazy(() => import('./pages/Scanner'))
const Statistik = lazy(() => import('./pages/Statistik'))
const Admin = lazy(() => import('./pages/Admin'))
const Kunden = lazy(() => import('./pages/Kunden'))
const Nachrichten = lazy(() => import('./pages/Nachrichten'))
const Team = lazy(() => import('./pages/Team'))
const Drucken = lazy(() => import('./pages/Drucken'))
const Demo = lazy(() => import('./pages/Demo'))
// Unterkonto einer Filiale (Tarif Kette): eigene, kleine Seiten.
const FilialeStatistik = lazy(() => import('./pages/filiale/FilialeStatistik'))
const FilialeGeraete = lazy(() => import('./pages/filiale/FilialeGeraete'))
const FilialeKorrektur = lazy(() => import('./pages/filiale/FilialeKorrektur'))
// Branchenseiten der Werbeseite (/branchen/cafe usw.)
const Branche = lazy(() => import('./pages/Landing/Branche'))
// Textseiten: Impressum, Datenschutz, Vertrauen fuer Laeden, AVV-Muster.
const Impressum = lazy(() => import('./pages/Landing/Impressum'))
const Datenschutz = lazy(() => import('./pages/Landing/Datenschutz'))
const Vertrauen = lazy(() => import('./pages/Landing/Vertrauen'))
const Avv = lazy(() => import('./pages/Landing/Avv'))
// AGB (Text in src/legal/agb.de.js). Oeffentlich, auch ohne Login.
const Agb = lazy(() => import('./pages/Landing/Agb'))
// Gratis-Tool fuer Laeden: Google-Bewertungslink und QR-Code.
const BewertungslinkTool = lazy(() => import('./pages/Landing/BewertungslinkTool'))
// Testseite zum Vergleich der Scanner (liest nur, stempelt nichts).
const ScannerTest = lazy(() => import('./pages/ScannerTest'))
// Rueckkehr von Stripe (Bezahlseite, Kundenportal), ohne Login-Pflicht.
const ZahlungFertig = lazy(() => import('./pages/ZahlungFertig'))
// Selbst-Anmeldung (Baustein 2). Ist der Schalter im Backend aus, antworten
// die Endpunkte 404 und die Seite zeigt den Weg zum Kontaktformular.
const Anmelden = lazy(() => import('./pages/Anmelden'))
const AnmeldungBestaetigen = lazy(() => import('./pages/AnmeldungBestaetigen'))
const Einrichtung = lazy(() => import('./pages/Einrichtung'))
// Unbekannte Adresse. Selten, deshalb nachgeladen.
const NichtGefunden = lazy(() => import('./pages/Landing/NichtGefunden'))

/**
 * /dashboard gibt es nicht als eigene Seite: das Dashboard liegt auf "/".
 * Alte Rueckkehr-Adressen von Stripe (?zahlung=ok|abbruch, vor
 * /zahlung/fertig) gehen auf die neue Rueckkehr-Seite.
 */
function ZumDashboard() {
  const { search } = useLocation()
  const alt = rueckkehrErgebnis(new URLSearchParams(search).get('zahlung'))
  if (alt) return <Navigate to={{ pathname: '/zahlung/fertig', search: `?ergebnis=${alt}` }} replace />
  return <Navigate to={{ pathname: '/', search }} replace />
}

/** /preise und Varianten: die Preise stehen auf der Startseite. Zusaetze wie ?utm=... bleiben erhalten. */
function ZuDenPreisen() {
  const { search } = useLocation()
  return <Navigate to={{ ...PREIS_ZIEL, search }} replace />
}

/**
 * Kundenlink auf der Website-Domain (stampit-app.de/CARD-... statt
 * karte.stampit-app.de): ganz zur Kundenadresse wechseln, das Backend
 * bedient sie. Bis dahin nichts zeichnen.
 */
function ZurKundenadresse({ ziel }) {
  useEffect(() => { window.location.replace(ziel) }, [ziel])
  return null
}

/**
 * Unbekannte Adresse. Ohne diese Route fand der Router nichts und zeichnete
 * eine leere weisse Seite (Vercel liefert jeden Pfad als index.html).
 * Eingeloggte Inhaber und Scanner-Geraete gehen zurueck in ihre App, die
 * Werbe-Seite mit "Anmelden" waere fuer sie falsch. Besucher sehen "nicht gefunden".
 */
function Unbekannt({ angemeldet }) {
  const { pathname, search } = useLocation()
  const ziel = kundenZiel(pathname, search, window.location.host)
  if (ziel) return <ZurKundenadresse ziel={ziel} />
  if (angemeldet) return <Navigate to="/" replace />
  return <NichtGefunden />
}

function App() {
  const token = localStorage.getItem('token')
  const staffToken = localStorage.getItem('staffToken')
  // Unterkonto einer Filiale: eigenes Menue, eigene Seiten. Nur Anzeige -
  // was das Konto darf, entscheidet das Backend.
  const filiale = istFiliale(token)

  // Scanner-Gerät = hat staffToken, aber KEIN Besitzer-Login (token)
  // → solche Geräte sollen direkt den Scanner sehen
  const isScannerDevice = !token && staffToken && staffToken !== 'undefined' && staffToken !== 'null'

  // Installierte PWA: wer ausgeloggt die App oeffnet, will sich anmelden —
  // nicht die Werbeseite sehen.
  function isStandalone() {
    return window.matchMedia('(display-mode: standalone)').matches ||
           window.navigator.standalone === true
  }

  // Root-Route abhängig vom Gerätetyp bestimmen
  function rootElement() {
    if (isScannerDevice) return <Navigate to="/scanner" replace />   // Scanner-Gerät
    if (filiale) return <FilialeLayout />                             // Unterkonto einer Filiale
    if (token) return <Layout />                                      // Besitzer eingeloggt
    if (isStandalone()) return <Navigate to="/login" replace />       // installierte PWA
    return <Landing />                                                // Besucher
  }

  return (
    <LangProvider>
      <Suspense fallback={<div className="route-loading">Lädt…</div>}>
      <Routes>
        <Route path="/login" element={<Login />} />
        {/* /register deaktiviert — Läden werden nur über Admin-Panel angelegt */}
        <Route path="/register" element={<Navigate to="/login" />} />
        <Route path="/anmelden" element={<Anmelden />} />
        <Route path="/anmeldung/bestaetigen" element={<AnmeldungBestaetigen />} />
        {/* /scanner-login entfällt — Mitarbeiter melden sich auf /login an */}
        <Route path="/scanner-login" element={<Navigate to="/login" replace />} />
        <Route path="/scanner" element={<Scanner />} />
        <Route path="/admin" element={<Admin />} />
        {/* Oeffentliche Demo-Seite fuer Besucher der Website. */}
        <Route path="/demo" element={<Demo />} />
        <Route path="/branchen/:slug" element={<Branche />} />
        <Route path="/impressum" element={<Impressum />} />
        <Route path="/datenschutz" element={<Datenschutz />} />
        <Route path="/vertrauen" element={<Vertrauen />} />
        <Route path="/avv" element={<Avv />} />
        <Route path="/agb" element={<Agb />} />
        <Route path="/tools/bewertungslink" element={<BewertungslinkTool />} />
        <Route path="/scanner-test" element={<ScannerTest />} />
        {/* Die Mails an den Laden fuehren auf /dashboard. */}
        <Route path="/dashboard" element={<ZumDashboard />} />
        {/* Rueckkehr von Stripe: angemeldet weiter ins Profil, sonst "Fenster schliessen". */}
        <Route path="/zahlung/fertig" element={<ZahlungFertig />} />
        {PREIS_PFADE.map(p => <Route key={p} path={p} element={<ZuDenPreisen />} />)}
        <Route path="/" element={rootElement()}>
          {filiale ? (
            <>
              <Route index element={<FilialeStatistik />} />
              <Route path="geraete" element={<FilialeGeraete />} />
              <Route path="korrektur" element={<FilialeKorrektur />} />
              {/* Seiten des Inhabers gibt es hier nicht. */}
              <Route path="*" element={<Navigate to="/" replace />} />
            </>
          ) : (
            <>
              <Route index element={<Dashboard />} />
              <Route path="karten" element={<Karten />} />
              <Route path="kunden" element={<Kunden />} />
              <Route path="nachrichten" element={<Nachrichten />} />
              <Route path="team" element={<Team />} />
              <Route path="statistik" element={<Statistik />} />
              <Route path="profil" element={<Profil />} />
              <Route path="drucken" element={<Drucken />} />
              <Route path="einrichtung" element={<Einrichtung />} />
            </>
          )}
        </Route>
        {/* Alles andere. Beim Unterkonto faengt die innere "*"-Route oben vorher ab. */}
        <Route path="*" element={<Unbekannt angemeldet={!!token || !!isScannerDevice} />} />
      </Routes>
      </Suspense>

      {/* Nur fuer Besitzer und Scanner-Geraete. Ein Besucher auf der
          Landing-Page kennt die Firma noch nicht — "App installieren" waere
          dort sinnlos, und das Banner legt sich ueber den Inhalt. */}
      {(token || staffToken) && <InstallBanner />}
    </LangProvider>
  )
}

export default App