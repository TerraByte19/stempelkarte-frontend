import { useEffect, useState } from 'react'
import { ladeAgbOeffentlich, oeffentlichHolen } from '../lib/agb'

const BASIS = import.meta.env.VITE_API_URL || 'http://localhost:8080'

/**
 * Stand der AGB von GET /api/public/agb: { inKraft, version } oder null
 * (noch am Laden oder Fehler - beides heisst "nicht in Kraft").
 */
export default function useAgbOeffentlich() {
  const [stand, setStand] = useState(null)
  useEffect(() => {
    let aktiv = true
    ladeAgbOeffentlich(oeffentlichHolen(BASIS)).then(d => { if (aktiv) setStand(d) })
    return () => { aktiv = false }
  }, [])
  return stand
}
