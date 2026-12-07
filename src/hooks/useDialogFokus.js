import { useEffect, useRef } from 'react'
import { FOKUSSIERBAR, naechsterFokus } from '../lib/fokusFalle'

/**
 * Modal-Verhalten fuer eigene Dialoge, an einer Stelle statt in jedem
 * Dialog nachgebaut:
 * - Fokus beim Oeffnen auf startRef (sonst auf den Dialog selbst),
 * - Tab und Shift+Tab bleiben im Dialog,
 * - Escape ruft onEscape (immer die aktuelle Fassung, ueber eine Ref),
 * - der Hintergrund scrollt nicht mit,
 * - beim Schliessen geht der Fokus zurueck auf das, was ihn vorher hatte
 *   (der Knopf, der den Dialog geoeffnet hat), wenn es das noch gibt.
 *
 * Gibt die Ref fuer den Dialog-Kasten zurueck; der braucht tabIndex={-1},
 * damit er den Fokus halten kann, wenn alle Knoepfe gesperrt sind.
 */
export default function useDialogFokus({ onEscape, startRef } = {}) {
  const dialogRef = useRef(null)
  const escapeRef = useRef(onEscape)
  useEffect(() => { escapeRef.current = onEscape })

  useEffect(() => {
    const vorher = document.activeElement
    ;(startRef?.current || dialogRef.current)?.focus()

    const taste = e => {
      if (e.key === 'Escape') { escapeRef.current?.(); return }
      const kasten = dialogRef.current
      if (e.key !== 'Tab' || !kasten) return
      const ziel = naechsterFokus([...kasten.querySelectorAll(FOKUSSIERBAR)], document.activeElement, e.shiftKey)
      if (!ziel) return
      e.preventDefault()
      ;(ziel === 'dialog' ? kasten : ziel).focus()
    }
    document.addEventListener('keydown', taste)
    const altScroll = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    return () => {
      document.removeEventListener('keydown', taste)
      document.body.style.overflow = altScroll
      if (vorher && vorher !== document.body && document.contains(vorher)) vorher.focus?.()
    }
    // Nur beim Oeffnen/Schliessen; startRef ist eine Ref und aendert sich nicht.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return dialogRef
}
