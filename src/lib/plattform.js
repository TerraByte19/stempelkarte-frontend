/**
 * Laeuft der Code in der Laden-App (Capacitor-Huelle um denselben Build)?
 * Die native Seite legt vor dem ersten Skript window.Capacitor an, mit
 * isNativePlatform() = true. Im Browser fehlt es oder sagt false (wenn ein
 * Plugin @capacitor/core nachgeladen hat). Bewusst ohne Import: so bleibt
 * die Datei in node --test pruefbar und die Website laedt kein Capacitor.
 */
export function istApp() {
  try {
    return globalThis.Capacitor?.isNativePlatform?.() === true
  } catch {
    return false
  }
}

/** 'ios' | 'android' | 'web' */
export function appPlattform() {
  if (!istApp()) return 'web'
  try {
    return globalThis.Capacitor.getPlatform()
  } catch {
    return 'web'
  }
}
