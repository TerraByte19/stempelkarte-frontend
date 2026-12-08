import { istApp } from '../plattform.js'

/** Welche Vibration zu einem Scanner-Ergebnis passt. */
export function hapticArt(result) {
  if (!result) return null
  return result.success ? 'erfolg' : 'fehler'
}

/**
 * Kurzes Vibrieren in der App: Treffer (Code erkannt), Erfolg (Stempel
 * gebucht), Fehler. Auf der Website nichts - so wie bisher.
 */
export function vibriere(art = 'treffer') {
  if (!istApp()) return
  import('@capacitor/haptics').then(({ Haptics, ImpactStyle, NotificationType }) => {
    if (art === 'erfolg') return Haptics.notification({ type: NotificationType.Success })
    if (art === 'fehler') return Haptics.notification({ type: NotificationType.Error })
    return Haptics.impact({ style: ImpactStyle.Medium })
  }).catch(e => console.warn('Haptics', art, e?.message))
}
