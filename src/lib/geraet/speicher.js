import { istApp } from '../plattform.js'

/**
 * Anmeldedaten des Geraets. Die Seiten lesen weiter synchron aus
 * localStorage. In der App wird jede Aenderung zusaetzlich in den
 * Preferences (UserDefaults/SharedPreferences) gesichert: iOS raeumt den
 * Speicher der WebView auf, wenn das Handy knapp wird - ein
 * Mitarbeiter-Geraet waere dann ploetzlich abgemeldet. main.jsx holt die
 * Werte vor dem ersten Rendern zurueck.
 */
export const SCHLUESSEL = ['token', 'shop', 'staffToken', 'staffTokenLabel']

function ablage() {
  return import('@capacitor/preferences').then(m => m.Preferences)
}

export function merken(key, wert) {
  try { localStorage.setItem(key, wert) } catch { /* privat oder voll */ }
  if (istApp() && SCHLUESSEL.includes(key)) {
    ablage().then(p => p.set({ key, value: String(wert) })).catch(() => {})
  }
}

export function vergessen(...keys) {
  for (const key of keys) {
    try { localStorage.removeItem(key) } catch { /* egal */ }
    if (istApp() && SCHLUESSEL.includes(key)) {
      ablage().then(p => p.remove({ key })).catch(() => {})
    }
  }
}

/** Vor dem ersten Rendern. Auf der Website sofort fertig. */
export async function wiederherstellen() {
  if (!istApp()) return
  try {
    const p = await ablage()
    for (const key of SCHLUESSEL) {
      if (localStorage.getItem(key) != null) continue
      const { value } = await p.get({ key })
      if (value != null) localStorage.setItem(key, value)
    }
  } catch { /* ohne Sicherung: wie die Website */ }
}
