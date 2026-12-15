import { useEffect, useState } from 'react'
import api from './api'
import { STILL_BEI_FEHLER } from './lib/apiFehler'
import { guthabenSichtbar } from './lib/guthaben'
import { betragBekannt, loeschOffen } from './lib/loeschen'

// Offenes Guthaben des Ladens (GET /api/shop/guthaben/uebersicht). Menue,
// Dashboard und die Seite Guthaben teilen sich eine Anfrage. Ein aelteres
// Backend antwortet 404: dann null, und nichts davon ist zu sehen.
let laden = null
// Zu welchem Login der Stand gehoert: nach einem Wechsel des Ladens darf das
// Guthaben des vorigen nicht stehen bleiben.
let fuer = null
const zuhoerer = new Set()

function holen() {
  const token = localStorage.getItem('token')
  if (!laden || fuer !== token) {
    fuer = token
    laden = api.get('/api/shop/guthaben/uebersicht', STILL_BEI_FEHLER)
        .then(r => r.data ?? null)
        .catch(() => { laden = null; return null })
  }
  return laden
}

/** Frisch holen und allen offenen Ansichten geben. */
export function guthabenNeuLaden() {
  laden = null
  return holen().then(u => { zuhoerer.forEach(f => f(u)); return u })
}

/** Antwort des Backends, wie sie kam: undefined = laedt noch, null = fehlgeschlagen. */
function useAntwort(frisch) {
  const [stand, setStand] = useState(undefined)
  useEffect(() => {
    let aktiv = true
    const setze = u => { if (aktiv) setStand(u) }
    zuhoerer.add(setze)
    if (frisch) guthabenNeuLaden()
    else holen().then(setze)
    return () => { aktiv = false; zuhoerer.delete(setze) }
  }, [frisch])
  return stand
}

/** undefined = laedt noch, null = fuer diesen Laden nicht zu zeigen. */
export function useGuthaben({ frisch = false } = {}) {
  const u = useAntwort(frisch)
  return u === undefined || guthabenSichtbar(u) ? u : null
}

/**
 * Offenes Guthaben fuer die Texte zum Konto loeschen (siehe loeschOffen).
 * Faellt die Uebersicht aus, entscheiden die Karten des Ladens.
 */
export function useLoeschOffen({ frisch = false } = {}) {
  const u = useAntwort(frisch)
  const [karten, setKarten] = useState(undefined)
  const fehlt = u !== undefined && !betragBekannt(u)
  useEffect(() => {
    if (!fehlt) return
    let aktiv = true
    const setze = k => { if (aktiv) setKarten(k) }
    api.get('/api/shop/cards', STILL_BEI_FEHLER)
        .then(r => setze(Array.isArray(r.data) ? r.data : []))
        .catch(() => setze([]))
    return () => { aktiv = false }
  }, [fehlt])
  return loeschOffen(u, karten)
}
