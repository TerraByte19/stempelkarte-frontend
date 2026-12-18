/**
 * Nachgeladene Seiten (React.lazy) robust machen. Zwei Faelle, in denen der
 * Teil einer Seite nicht kommt:
 *
 * 1. Das Geraet ist offline (Tablet auf der Theke, WLAN weg). Dann warten,
 *    bis das Netz wieder da ist, und es noch einmal versuchen.
 *    Klappt es dann immer noch nicht (aeltere Browser merken sich den
 *    Fehlschlag), einmal neu laden.
 * 2. Ein neuer Deploy hat die alten Dateien geloescht. Vercel liefert fuer
 *    die alte Adresse index.html, der Import scheitert. Einmal neu laden
 *    holt die neue index.html mit den neuen Dateinamen.
 *
 * Neu geladen wird hoechstens einmal je NEU_LADEN_SPERRE_MS, sonst gaebe es
 * eine Schleife, wenn die Datei wirklich fehlt. Danach geht der Fehler an
 * die Fehlergrenze (SeiteLaedt.jsx), die einen Knopf zeigt.
 *
 * Reine Logik mit eingesetzter Umgebung, damit node --test sie pruefen kann.
 */

export const NEU_LADEN_SCHLUESSEL = 'nachladen_neu_geladen'
export const NEU_LADEN_SPERRE_MS = 30_000
/** Ereignis an window: detail = Zahl der Seiten, die gerade auf Netz warten. */
export const WARTET_EREIGNIS = 'stampit:nachladen-wartet'

let wartend = 0

/** Darf jetzt neu geladen werden? Merkt sich den Zeitpunkt, wenn ja. */
export function neuLadenErlaubt(speicher, jetzt) {
  let letztes = 0
  try { letztes = Number(speicher?.getItem(NEU_LADEN_SCHLUESSEL)) || 0 } catch { /* gesperrter Speicher */ }
  if (letztes && jetzt - letztes < NEU_LADEN_SPERRE_MS) return false
  // Ohne Merker gaebe es bei dauerhaft fehlender Datei eine Endlosschleife.
  if (!speicher) return false
  try { speicher.setItem(NEU_LADEN_SCHLUESSEL, String(jetzt)) } catch { return false }
  return true
}

/**
 * Laedt mit importer() und behandelt die beiden Faelle oben.
 * umgebung: { online(), erreichbar(), warteAufNetz(), neuLaden(), speicher, jetzt(), meldeWarten(an) }
 */
export async function ladeMitWiederholung(importer, umgebung) {
  try {
    return await importer()
  } catch (fehler) {
    // navigator.onLine sagt auch bei WLAN ohne Internet "online". Darum
    // vor dem Neuladen fragen, ob die Website antwortet: ein Neuladen ohne
    // Netz fuehrte zur Fehlerseite des Browsers statt zur Kasse.
    if (!umgebung.online() || !(await umgebung.erreichbar())) {
      // Der Router zeigt beim Seitenwechsel die alte Seite weiter, bis die
      // neue da ist (Transition). Ohne Hinweis passiert fuer den Nutzer nichts.
      umgebung.meldeWarten?.(true)
      try {
        await umgebung.warteAufNetz()
      } finally {
        umgebung.meldeWarten?.(false)
      }
      try {
        return await importer()
      } catch {
        // faellt durch zum Neuladen
      }
    }
    if (neuLadenErlaubt(umgebung.speicher, umgebung.jetzt())) {
      umgebung.neuLaden()
      // Bis die Seite neu laedt, bleibt die Ladeanzeige stehen.
      return new Promise(() => {})
    }
    throw fehler
  }
}

/** Antwortet die Website? HEAD geht am Service Worker vorbei ins Netz. */
async function websiteErreichbar() {
  try {
    await fetch('/', { method: 'HEAD', cache: 'no-store' })
    return true
  } catch {
    return false
  }
}

/** Die echte Umgebung im Browser. */
export function browserUmgebung() {
  return {
    online: () => typeof navigator === 'undefined' || navigator.onLine !== false,
    erreichbar: websiteErreichbar,
    // Wartet auf das online-Ereignis oder prueft alle 15 s (WLAN ohne
    // Internet meldet kein Ereignis, wenn es zurueckkommt).
    warteAufNetz: () => new Promise(fertig => {
      const pruefe = async () => {
        if (navigator.onLine !== false && await websiteErreichbar()) {
          clearInterval(takt)
          window.removeEventListener('online', pruefe)
          fertig()
        }
      }
      const takt = setInterval(pruefe, 15_000)
      window.addEventListener('online', pruefe)
    }),
    neuLaden: () => window.location.reload(),
    meldeWarten: an => {
      wartend = Math.max(0, wartend + (an ? 1 : -1))
      window.dispatchEvent(new CustomEvent(WARTET_EREIGNIS, { detail: wartend }))
    },
    speicher: (() => { try { return window.sessionStorage } catch { return null } })(),
    jetzt: () => Date.now(),
  }
}

/** Startet das Laden im Hintergrund; Fehler sind hier egal (kommt spaeter wieder). */
export function vorladen(importers) {
  for (const importer of importers) {
    try {
      Promise.resolve(importer()).catch(() => {})
    } catch {
      // egal
    }
  }
}
