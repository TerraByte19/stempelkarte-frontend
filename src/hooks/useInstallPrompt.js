import { useSyncExternalStore } from 'react'
import { installGeraet, installMerker } from '../lib/installieren'

// Beim Laden der Seite, nicht erst mit dem Banner: der Browser meldet sich
// nur einmal, oft noch vor dem Login (siehe lib/installieren.js).
const merker = installMerker(window)

export function useInstallPrompt() {
  const { prompt, installiert } = useSyncExternalStore(merker.abonnieren, merker.stand)
  return {
    kannInstallieren: !!prompt,
    installieren: merker.installieren,
    installiert,
    geraet: installGeraet(navigator.userAgent, navigator.maxTouchPoints),
  }
}
