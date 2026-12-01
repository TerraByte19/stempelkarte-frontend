import { istApp } from '../plattform.js'

/** Dateiname ohne Zeichen, die iOS/Android im Teilen-Blatt stoeren. */
export function dateiNameSicher(name) {
  const sauber = String(name || '').replace(/[\\/:*?"<>|]+/g, '-').replace(/\s+/g, '').slice(0, 80)
  return sauber || 'datei'
}

/**
 * Hat der Nutzer das Teilen-Blatt nur geschlossen? @capacitor/share lehnt
 * dann mit "Share canceled" ab - das ist kein Fehler fuer die Anzeige.
 */
export function istAbbruch(e) {
  return /cancel/i.test(String(e?.message || ''))
}

function alsBase64(blob) {
  return new Promise((ok, nein) => {
    const r = new FileReader()
    r.onload = () => ok(String(r.result).split(',')[1])
    r.onerror = nein
    r.readAsDataURL(blob)
  })
}

/**
 * Bild sichern. Website: Download wie bisher. App: Datei in den Cache und
 * das Teilen-Blatt oeffnen (Fotos, Dateien, Mail, Drucken). Einen
 * Download-Ordner gibt es in der App nicht. Wirft bei Fehler, Abbrechen
 * des Teilen-Blatts gilt nicht als Fehler.
 */
export async function teileDatei(blob, name) {
  if (!istApp()) {
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = name
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 10000)
    return
  }
  try {
    const [{ Filesystem, Directory }, { Share }] = await Promise.all([
      import('@capacitor/filesystem'), import('@capacitor/share'),
    ])
    const { uri } = await Filesystem.writeFile({
      path: dateiNameSicher(name), data: await alsBase64(blob), directory: Directory.Cache,
    })
    await Share.share({ files: [uri] })
  } catch (e) {
    if (istAbbruch(e)) return
    console.warn('Share', 'datei', e?.message)
    throw e
  }
}

/** Datei von einer Adresse (QR-PNG im Dashboard). Website: Link mit download wie bisher. */
export async function teileVonUrl(url, name) {
  if (!istApp()) {
    const a = document.createElement('a')
    a.href = url
    a.download = name
    a.click()
    return
  }
  const res = await fetch(url)
  if (!res.ok) {
    console.warn('Share', 'laden', res.status)
    throw new Error(`Bild nicht geladen (${res.status})`)
  }
  await teileDatei(await res.blob(), name)
}
