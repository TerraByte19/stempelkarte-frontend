import api from '../api'
import { merken } from './geraet/speicher'
import { eigenerZugang } from './geraeteAbmelden'

/** Geraete des Ladens, null = nicht geladen. */
export function listeHolen() {
  return api.get('/api/shop/team').then(r => (Array.isArray(r.data) ? r.data : null)).catch(() => null)
}

/** Nach dem Abmelden: den Scanner in diesem Browser auf seinen neuen Schluessel setzen. true = war noetig und ging. */
export function scannerNeuVerbinden(alt, neu) {
  const token = eigenerZugang(alt, neu, localStorage.getItem('staffToken'))
  if (token) merken('staffToken', token)
  return !!token
}
