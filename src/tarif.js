import { useEffect, useState } from 'react'
import api from './api'

// Stand des Ladens (GET /api/shop/tarif): Preis (preisCent, preisArt),
// Testphase (testVorbei,
// inSchonfrist, schonfristBis), tarif (nur noch KETTE wichtig) und
// funktionen.mails (Schalter des Admins). Einmal je Seitenaufruf geladen,
// und neu, wenn die App wieder sichtbar wird (siehe wiederDa).
let laden = null
let zuletztGeholt = 0
// Offene Ansichten, die einen frischen Stand bekommen.
const zuhoerer = new Set()

// Wieder sichtbar und fokussiert kommen oft kurz hintereinander: hoechstens
// so oft fragt die App neu.
const ABSTAND_MS = 5000

function holen() {
  if (!laden) {
    zuletztGeholt = Date.now()
    laden = api.get('/api/shop/tarif')
        .then(r => r.data)
        // Fehler = nichts sperren; das Backend prueft ohnehin selbst.
        .catch(() => { laden = null; return null })
  }
  return laden
}

/** Neu laden, z. B. nach Login mit einem anderen Laden. */
export function tarifVergessen() { laden = null }

/**
 * Den Stand frisch holen und allen offenen Ansichten geben. Klappt es
 * nicht, bleibt der alte Stand stehen.
 */
export function tarifNeuLaden() {
  laden = null
  return holen().then(s => {
    if (s) zuhoerer.forEach(f => f(s))
    return s
  })
}

/**
 * Die App ist wieder vorne, z. B. nachdem der Laden das Fenster von Stripe
 * geschlossen hat (iPhone: Stripe oeffnet ausserhalb der PWA). Dann steht
 * "Lastschrift eingerichtet" ohne Neustart da.
 */
function wiederDa() {
  if (document.visibilityState !== 'visible' || zuhoerer.size === 0) return
  if (Date.now() - zuletztGeholt < ABSTAND_MS) return
  tarifNeuLaden()
}

function beobachten() {
  document.addEventListener('visibilitychange', wiederDa)
  window.addEventListener('focus', wiederDa)
}

function nichtMehrBeobachten() {
  document.removeEventListener('visibilitychange', wiederDa)
  window.removeEventListener('focus', wiederDa)
}

/** null, solange geladen wird oder wenn es nicht klappt. */
export function useTarif() {
  const [stand, setStand] = useState(null)
  useEffect(() => {
    let aktiv = true
    holen().then(s => { if (aktiv) setStand(s) })
    const neu = s => { if (aktiv) setStand(s) }
    if (zuhoerer.size === 0) beobachten()
    zuhoerer.add(neu)
    return () => {
      aktiv = false
      zuhoerer.delete(neu)
      if (zuhoerer.size === 0) nichtMehrBeobachten()
    }
  }, [])
  return stand
}

/**
 * Wie useTarif, trennt aber Laden von Fehlschlag: undefined, solange
 * geladen wird, null, wenn es nicht klappt. Fuer Stellen, an denen ein
 * falscher Zwischenstand etwas anrichtet (NFC: Kettenladen bekaeme sonst
 * den Einzel-Link angeboten).
 */
export function useTarifGeladen() {
  const [stand, setStand] = useState(undefined)
  useEffect(() => {
    let aktiv = true
    holen().then(s => { if (aktiv) setStand(s) })
    return () => { aktiv = false }
  }, [])
  return stand
}

/** Antwort des Backends auf eine Funktion, die der Tarif nicht hat (HTTP 402). */
export function istTarifSperre(err) {
  return err?.response?.status === 402 && err?.response?.data?.code === 'TARIF'
}
