/**
 * "Stampit als App auf den Startbildschirm" - fuer die Website im Browser.
 * Reine Logik ohne React, damit node --test sie prueft.
 *
 * Chrome und Samsung Internet melden einmal kurz nach dem Laden
 * (beforeinstallprompt), dass sie installieren koennen. Da ist oft noch die
 * Landing-Page oder der Login offen. Deshalb wird das Ereignis hier beim
 * Start der Seite gemerkt und nicht erst, wenn das Banner da ist.
 */

/** 'samsung' | 'android' | 'ios' | 'desktop' - bestimmt die gezeigten Schritte. */
export function installGeraet(ua = '', touchPunkte = 0) {
  if (/iPad|iPhone|iPod/.test(ua)) return 'ios'
  // iPad ab iPadOS 13 gibt sich als Mac aus, hat aber einen Touchscreen.
  if (/Macintosh/.test(ua) && touchPunkte > 1) return 'ios'
  if (/SamsungBrowser/.test(ua)) return 'samsung'
  if (/Android/.test(ua)) return 'android'
  return 'desktop'
}

/** Die Schritte je Geraet als i18n-Schluessel, in der Reihenfolge der Anzeige. */
export const SCHRITTE = {
  samsung: ['inst_samsung_1', 'inst_samsung_2', 'inst_samsung_3'],
  android: ['inst_android_1', 'inst_android_2', 'inst_android_3'],
  ios: ['inst_ios_1', 'inst_ios_2', 'inst_ios_3'],
}

/** Merker fuer das Browser-Ereignis. fenster ist austauschbar fuer den Test. */
export function installMerker(fenster) {
  let stand = { prompt: null, installiert: alsAppOffen(fenster) }
  const hoerer = new Set()
  const setzen = neu => {
    stand = { ...stand, ...neu }
    hoerer.forEach(h => h())
  }
  fenster?.addEventListener?.('beforeinstallprompt', e => {
    e.preventDefault()
    setzen({ prompt: e })
  })
  fenster?.addEventListener?.('appinstalled', () => setzen({ prompt: null, installiert: true }))
  return {
    stand: () => stand,
    abonnieren: h => { hoerer.add(h); return () => hoerer.delete(h) },
    /** Fragt den Browser. true = der Nutzer hat zugestimmt. */
    async installieren() {
      const { prompt } = stand
      if (!prompt) return false
      // Jedes Ereignis gilt nur fuer eine Frage, auch nach "Abbrechen".
      setzen({ prompt: null })
      prompt.prompt()
      const { outcome } = await prompt.userChoice
      if (outcome !== 'accepted') return false
      setzen({ installiert: true })
      return true
    },
  }
}

/** Laeuft die Seite schon als installierte App (eigenes Fenster)? */
function alsAppOffen(fenster) {
  return fenster?.matchMedia?.('(display-mode: standalone)')?.matches === true
      || fenster?.navigator?.standalone === true
}

/*
 * Platz unten fuer den Balken "App installieren". Der Balken liegt fest
 * ueber dem Inhalt; ohne Platz verdeckte er am Handy das Letzte jeder Seite,
 * auch ganz unten gescrollt (Profil: "Konto endgueltig loeschen", 14.12.).
 * Solange er sichtbar ist, traegt <html> die Klasse install-banner-an und
 * --install-banner-platz; index.css gibt der Seite damit unten Raum.
 */
const LUFT = 12

/** Pixel vom unteren Rand bis ueber den Balken. 0 = Balken nicht zu sehen (z. B. am Rechner per CSS weg). */
export function platzFuerBanner(hoehe, abstandUnten) {
  if (!(hoehe > 0)) return 0
  return Math.ceil(hoehe + (abstandUnten > 0 ? abstandUnten : 0) + LUFT)
}

/** Setzt oder entfernt Klasse und Mass an der Wurzel (document.documentElement, im Test ein Ersatz). */
export function setzeBannerPlatz(wurzel, platz) {
  if (!wurzel) return
  if (platz > 0) {
    wurzel.classList.add('install-banner-an')
    wurzel.style.setProperty('--install-banner-platz', `${platz}px`)
  } else {
    wurzel.classList.remove('install-banner-an')
    wurzel.style.removeProperty('--install-banner-platz')
  }
}
