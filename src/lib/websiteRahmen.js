// Rechtsseiten (Impressum, Datenschutz, ...) oeffnet die Laden-App im
// In-App-Browser mit ?app=1. Dann ohne Kopf- und Fusszeile der Website:
// dort steht der Link zu den Preisen (Apple 3.1.1). Ohne den Parameter
// bleibt die Website, wie sie ist.

const MERKER = 'sk_ohne_rahmen'

/**
 * true = ohne Kopf/Fuss. Der Tab merkt es sich (sessionStorage), damit
 * Links zwischen den Rechtsseiten (Datenschutz -> AVV) es behalten.
 * Gesperrter Speicher: nur der Parameter zaehlt.
 */
export function ohneWebsiteRahmen(search, speicher) {
  let an
  try { an = new URLSearchParams(search || '').get('app') === '1' } catch { an = false }
  try {
    if (an) speicher?.setItem(MERKER, '1')
    else an = speicher?.getItem(MERKER) === '1'
  } catch {
    // Speicher gesperrt (privater Modus): bleibt beim Parameter.
  }
  return an
}

/** sessionStorage des Tabs oder undefined, wenn der Zugriff wirft. */
export function tabSpeicher() {
  try { return globalThis.sessionStorage } catch { return undefined }
}
