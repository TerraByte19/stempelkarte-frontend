import { useEffect, useState } from 'react'
import api from './api'
import { STILL_BEI_FEHLER } from './lib/apiFehler'
import { guthabenSichtbar } from './lib/guthaben'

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
        .then(r => (guthabenSichtbar(r.data) ? r.data : null))
        .catch(() => { laden = null; return null })
  }
  return laden
}

/** Frisch holen und allen offenen Ansichten geben. */
export function guthabenNeuLaden() {
  laden = null
  return holen().then(u => { zuhoerer.forEach(f => f(u)); return u })
}

/** undefined = laedt noch, null = fuer diesen Laden nicht zu zeigen. */
export function useGuthaben({ frisch = false } = {}) {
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
