// Offline-Anzeige der App: ein Aufruf kam gar nicht beim Server an.
export const OFFLINE_EREIGNIS = 'stampit:offline'

export function istNetzFehler(error) {
  if (!error || error.response) return false
  return error.code === 'ERR_NETWORK' || error.message === 'Network Error'
}
