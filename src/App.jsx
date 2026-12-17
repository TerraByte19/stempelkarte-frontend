import { Suspense, useEffect } from 'react'
import { Routes, Route, Navigate, useLocation } from 'react-router-dom'
import { LangProvider } from './LangContext'
import InstallBanner from './components/InstallBanner'
import OfflineAnzeige from './components/OfflineAnzeige'
import TabWaechter from './components/TabWaechter'
import Landing from './pages/Landing/Landing'
import { Ladeanzeige, NachladeGrenze, NachladeHinweis } from './components/SeiteLaedt'
import { seite } from './lib/seite'
import { istFiliale } from './lib/rolle'
import { istApp } from './lib/plattform'
import { startZiel } from './lib/appModus'
import { rueckkehrErgebnis } from './lib/zahlung'
import { anmeldungStatt } from './lib/loginZiel'
import { vorladen } from './lib/nachladen'
import ScannerZugang from './components/ScannerZugang'
import { PREIS_PFADE, PREIS_ZIEL, kundenZiel } from './lib/adressen'
import { zoomErlaubt, viewportInhalt, ZOOM_KLASSE } from './lib/zoom'

// Nachgeladen statt mitgebundelt (seite() in lib/seite.js:
// wie React.lazy, dazu Warten auf Netz und Neuladen nach einem Deploy).
// Nur die Landing-Page bleibt im ersten Paket: sie ist die erste Seite fuer
// Besucher. Login, Dashboard und alles fuer Laden und Scanner kommt erst,
// wenn es gebraucht wird - ein Besucher laedt den App-Code nicht mit.
// Scanner zieht html5-qrcode (~370 kB) nach sich.
const Login = seite(() => import('./pages/Login'))
const Layout = seite(() => import('./components/Layout'))
const FilialeLayout = seite(() => import('./components/FilialeLayout'))
const Dashboard = seite(() => import('./pages/Dashboard'))
const Karten = seite(() => import('./pages/Karten'))
const Profil = seite(() => import('./pages/Profil'))
const Scanner = seite(() => import('./pages/Scanner'))
const Statistik = seite(() => import('./pages/Statistik'))
const Admin = seite(() => import('./pages/Admin'))
const Kunden = seite(() => import('./pages/Kunden'))
const Guthaben = seite(() => import('./pages/Guthaben'))
const Nachrichten = seite(() => import('./pages/Nachrichten'))
const Team = seite(() => import('./pages/Team'))
const Demo = seite(() => import('./pages/Demo'))
// Unterkonto einer Filiale (Tarif Kette): eigene, kleine Seiten.
const FilialeStatistik = seite(() => import('./pages/filiale/FilialeStatistik'))
const FilialeGeraete = seite(() => import('./pages/filiale/FilialeGeraete'))
const FilialeKorrektur = seite(() => import('./pages/filiale/FilialeKorrektur'))
// Branchenseiten der Werbeseite (/branchen/cafe usw.)
const Branche = seite(() => import('./pages/Landing/Branche'))
// Textseiten: Impressum, Datenschutz, Vertrauen fuer Laeden, AVV-Muster.
const Impressum = seite(() => import('./pages/Landing/Impressum'))
const Datenschutz = seite(() => import('./pages/Landing/Datenschutz'))
const Vertrauen = seite(() => import('./pages/Landing/Vertrauen'))
const Avv = seite(() => import('./pages/Landing/Avv'))
const KontoLoeschen = seite(() => import('./pages/Landing/KontoLoeschen'))
// AGB (Text in src/legal/agb.de.js). Oeffentlich, auch ohne Login.
const Agb = seite(() => import('./pages/Landing/Agb'))
// Gratis-Tool fuer Laeden: Google-Bewertungslink und QR-Code.
const BewertungslinkTool = seite(() => import('./pages/Landing/BewertungslinkTool'))
// Testseite zum Vergleich der Scanner (liest nur, stempelt nichts).
const ScannerTest = seite(() => import('./pages/ScannerTest'))
// Rueckkehr von Stripe (Bezahlseite, Kundenportal), ohne Login-Pflicht.
const ZahlungFertig = seite(() => import('./pages/ZahlungFertig'))
// Selbst-Anmeldung (Baustein 2). Ist der Schalter im Backend aus, antworten
// die Endpunkte 404 und die Seite zeigt den Weg zum Kontaktformular.
const Anmelden = seite(() => import('./pages/Anmelden'))
const AnmeldungBestaetigen = seite(() => import('./pages/AnmeldungBestaetigen'))
const Einrichtung = seite(() => import('./pages/Einrichtung'))
// Unbekannte Adresse. Selten, deshalb nachgeladen.
const NichtGefunden = seite(() => import('./pages/Landing/NichtGefunden'))

/**
 * Was ein angemeldetes Geraet nach dem Start im Hintergrund vorab holt.
 * Grund: ein Tablet auf der Theke oder ein Handy im Laden verliert das
 * WLAN. Was schon geholt ist, bleibt im Speicher und im Service Worker
 * (public/sw.js) und oeffnet sich dann auch ohne Netz. Besucher der
 * Website holen nichts vorab.
 */
const VORLADEN = {
  laden: [Layout, Dashboard, Karten, Kunden, Guthaben, Nachrichten, Team, Statistik, Profil, Einrichtung, Scanner],
  filiale: [FilialeLayout, FilialeStatistik, FilialeGeraete, FilialeKorrektur, Scanner],
  scanner: [Scanner, Login],
}

function Vorladen({ ziel }) {
  useEffect(() => {
    const liste = VORLADEN[ziel]
    if (!liste) return
    // Erst wenn die erste Seite steht, damit das Vorladen sie nicht bremst.
    const id = setTimeout(() => vorladen(liste.map(s => s.vorladen)), 1500)
    return () => clearTimeout(id)
  }, [ziel])
  return null
}

/**
 * /dashboard gibt es nicht als eigene Seite: das Dashboard liegt auf "/".
 * Alte Rueckkehr-Adressen von Stripe (?zahlung=ok|abbruch, vor
 * /zahlung/fertig) gehen auf die neue Rueckkehr-Seite. Wer nicht angemeldet
 * ist, kommt ueber eine Mail an den Laden: zur Anmeldung, nicht zur Werbeseite.
 */
function ZumDashboard({ start }) {
  const { search } = useLocation()
  const alt = rueckkehrErgebnis(new URLSearchParams(search).get('zahlung'))
  if (alt) return <Navigate to={{ pathname: '/zahlung/fertig', search: `?ergebnis=${alt}` }} replace />
  if (start === 'werbung') return <Navigate to="/login" replace />
  return <Navigate to={{ pathname: '/', search }} replace />
}

/** Seite des Ladens ohne Login geoeffnet: anmelden und danach dorthin (lib/loginZiel.js). */
function OhneLogin({ start, children }) {
  const { pathname } = useLocation()
  const anmeldung = anmeldungStatt(pathname, start)
  return anmeldung ? <Navigate to={anmeldung} replace /> : children
}

/**
 * Einrichtungs-Links der Mitarbeiter-Geraete (QR, Mail, gedruckt): die
 * Seite dazu fehlt seit cc7de85, der Link zeigte eine weisse Seite.
 * Login.jsx liest token und label und meldet das Geraet an.
 */
function ZumLogin() {
  const { search } = useLocation()
  return <Navigate to={{ pathname: '/login', search }} replace />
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

/**
 * Zoomen mit zwei Fingern: auf oeffentlichen Seiten an, in der App aus
 * (lib/zoom.js). index.html startet mit Zoom aus, hier wird je Seite umgestellt.
 * Die Klasse zoom-an hebt Eingabefelder auf 16px (index.css): sonst zoomt
 * iOS-Safari beim Antippen eines Feldes hinein.
 */
function ZoomRegel({ ziel, app }) {
  const { pathname } = useLocation()
  const zoom = zoomErlaubt({ pfad: pathname, ziel, app })
  useEffect(() => {
    const meta = document.querySelector('meta[name="viewport"]')
    const inhalt = viewportInhalt(zoom)
    if (meta && meta.getAttribute('content') !== inhalt) meta.setAttribute('content', inhalt)
    document.documentElement.classList.toggle(ZOOM_KLASSE, zoom)
  }, [zoom])
  return null
}

function App() {
  const { pathname } = useLocation()
  const token = localStorage.getItem('token')
  const staffToken = localStorage.getItem('staffToken')
  // Unterkonto einer Filiale: eigenes Menue, eigene Seiten. Nur Anzeige -
  // was das Konto darf, entscheidet das Backend.
  const filiale = istFiliale(token)

  // Laden-App (Capacitor): keine Werbeseite, kein Installations-Banner,
  // Seiten nur fuer die Website gibt es nicht (Apple 3.1.1/4.2).
  const app = istApp()

  // Installierte PWA: wer ausgeloggt die App oeffnet, will sich anmelden —
  // nicht die Werbeseite sehen.
  function isStandalone() {
    return window.matchMedia('(display-mode: standalone)').matches ||
           window.navigator.standalone === true
  }

  // Root-Route abhängig vom Gerätetyp bestimmen
  const ziel = startZiel({ token, staffToken, filiale, app, standalone: isStandalone() })
  // Eingeloggter Inhaber, Filiale oder Scanner-Geraet (fuer "nicht gefunden").
  const angemeldet = ziel === 'scanner' || ziel === 'filiale' || ziel === 'laden'

  function rootElement() {
    switch (ziel) {
      case 'scanner': return <OhneLogin start={ziel}><Navigate to="/scanner" replace /></OhneLogin>  // Scanner-Gerät
      case 'filiale': return <><TabWaechter /><FilialeLayout /></>  // Unterkonto einer Filiale
      case 'laden': return <><TabWaechter /><Layout /></>           // Besitzer eingeloggt
      case 'login': return <OhneLogin start={ziel}><Navigate to="/login" replace /></OhneLogin>  // App oder installierte PWA
      default: return <OhneLogin start={ziel}><Landing /></OhneLogin>  // Besucher
    }
  }

  return (
    <LangProvider>
      <ZoomRegel ziel={ziel} app={app} />
      <Vorladen ziel={ziel} />
      <NachladeGrenze schluessel={pathname}>
      <Suspense fallback={<Ladeanzeige />}>
      <Routes>
        <Route path="/login" element={<Login />} />
        {/* /register deaktiviert — Läden werden nur über Admin-Panel angelegt */}
        <Route path="/register" element={<Navigate to="/login" />} />
        {/* /scanner-login entfällt — Mitarbeiter melden sich auf /login an */}
        <Route path="/scanner-login" element={<Navigate to="/login" replace />} />
        <Route path="/scanner-setup" element={<ZumLogin />} />
        {/* Zugang wird beim Zeichnen der Route gelesen, nicht beim Start (ScannerZugang). */}
        <Route path="/scanner" element={<ScannerZugang><TabWaechter /><Scanner /></ScannerZugang>} />
        {/* Nur auf der Website (Liste in lib/appModus.js, NUR_WEB). */}
        {!app && (
          <>
            <Route path="/admin" element={<Admin />} />
            {/* Selbst-Anmeldung: nennt den Gratis-Monat (Apple 3.1.1), der Link aus der Mail oeffnet die Website. */}
            <Route path="/anmelden" element={<Anmelden />} />
            <Route path="/anmeldung/bestaetigen" element={<AnmeldungBestaetigen />} />
            {/* Oeffentliche Demo-Seite fuer Besucher der Website. */}
            <Route path="/demo" element={<Demo />} />
            <Route path="/branchen/:slug" element={<Branche />} />
            <Route path="/impressum" element={<Impressum />} />
            <Route path="/datenschutz" element={<Datenschutz />} />
            <Route path="/vertrauen" element={<Vertrauen />} />
            <Route path="/avv" element={<Avv />} />
            <Route path="/agb" element={<Agb />} />
            <Route path="/konto-loeschen" element={<KontoLoeschen />} />
            <Route path="/tools/bewertungslink" element={<BewertungslinkTool />} />
            <Route path="/scanner-test" element={<ScannerTest />} />
            {/* Rueckkehr von Stripe: angemeldet weiter ins Profil, sonst "Fenster schliessen". */}
            <Route path="/zahlung/fertig" element={<ZahlungFertig />} />
            {PREIS_PFADE.map(p => <Route key={p} path={p} element={<ZuDenPreisen />} />)}
          </>
        )}
        {/* Die Mails an den Laden fuehren auf /dashboard. */}
        <Route path="/dashboard" element={<ZumDashboard start={ziel} />} />
        {/* Druckseite entfernt (Dezember 2026): alte Lesezeichen gehen aufs Dashboard. */}
        <Route path="/drucken" element={<ZumDashboard start={ziel} />} />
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
              <Route path="guthaben" element={<Guthaben />} />
              <Route path="nachrichten" element={<Nachrichten />} />
              <Route path="team" element={<Team />} />
              <Route path="statistik" element={<Statistik />} />
              <Route path="profil" element={<Profil />} />
              <Route path="einrichtung" element={<Einrichtung />} />
            </>
          )}
        </Route>
        {/* App: Adressen der Website (alte Links, Mails) fuehren auf den Start.
            Website: alles andere zeigt "nicht gefunden". Beim Unterkonto faengt
            die innere "*"-Route oben vorher ab. */}
        {app
          ? <Route path="*" element={<Navigate to="/" replace />} />
          : <Route path="*" element={<OhneLogin start={ziel}><Unbekannt angemeldet={angemeldet} /></OhneLogin>} />}
      </Routes>
      </Suspense>
      </NachladeGrenze>
      <NachladeHinweis />

      {/* Nur fuer Besitzer und Scanner-Geraete. Ein Besucher auf der
          Landing-Page kennt die Firma noch nicht — "App installieren" waere
          dort sinnlos, und das Banner legt sich ueber den Inhalt. */}
      {!app && (token || staffToken) && <InstallBanner />}
      {app && <OfflineAnzeige />}
    </LangProvider>
  )
}

export default App