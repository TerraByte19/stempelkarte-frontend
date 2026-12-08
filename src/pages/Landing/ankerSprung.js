/**
 * Sprung zu einem Abschnitt (#pricing), der auch haelt, wenn die Seite
 * darueber nachtraeglich waechst.
 *
 * Warum: "Stimmen" erscheint erst, wenn /api/public/stimmen antwortet - beim
 * Kaltstart auf Render dauert das Sekunden. Der Abschnitt schiebt die Preise
 * dann nach unten, und iOS-Safari gleicht das nicht aus (kein Scroll-
 * Anchoring). Deshalb: bei jeder Groessenaenderung erneut springen, bis der
 * Nutzer selbst scrollt oder tippt, hoechstens bis zur Frist.
 *
 * Reine Logik mit hereingereichtem Fenster, damit node --test sie prueft.
 * Gibt eine Aufraeum-Funktion zurueck (fuer useEffect).
 */

/** Zeichen, dass der Nutzer selbst die Seite bewegt. "scroll" taugt nicht: das loest der Sprung selbst aus. */
export const NUTZER_EREIGNISSE = ['wheel', 'touchstart', 'keydown', 'pointerdown']

/** Laenger als ein typischer Render-Kaltstart. */
const FRIST_MS = 30000

export function ankerFesthalten(ziel, { fenster, ResizeObs, beobachtet, frist = FRIST_MS }) {
  ziel.scrollIntoView()
  if (!ResizeObs) return () => {}

  let aus = false
  const beobachter = new ResizeObs(() => { if (!aus) ziel.scrollIntoView() })
  beobachter.observe(beobachtet)

  function stopp() {
    if (aus) return
    aus = true
    beobachter.disconnect()
    for (const typ of NUTZER_EREIGNISSE) fenster.removeEventListener(typ, stopp)
    fenster.clearTimeout(zeit)
  }
  for (const typ of NUTZER_EREIGNISSE) fenster.addEventListener(typ, stopp, { passive: true })
  const zeit = fenster.setTimeout(stopp, frist)
  return stopp
}
