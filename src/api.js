import axios from 'axios'
import { istFiliale, rolleAusToken } from './lib/rolle'
import { vergessen } from './lib/geraet/speicher'
import { istApp } from './lib/plattform'
import { appSperrSchluessel } from './lib/zahlung'
import { istNetzFehler, OFFLINE_EREIGNIS } from './lib/verbindung'
import { translations } from './i18n'
import { sollAbmelden } from './lib/apiFehler'
import { geraetSprachen, startSprache } from './lib/sprache'
import { pruefeAnfrage, tabFremd } from './lib/tabLaden'
import { ablaufMerken, loginAdresse } from './lib/loginZiel'

const api = axios.create({
    baseURL: import.meta.env.VITE_API_URL || 'http://localhost:8080',
})

api.interceptors.request.use(config => {
    // Anderer Tab, anderer Laden: nichts abschicken (lib/tabLaden.js).
    pruefeAnfrage(config.url)
    const token = localStorage.getItem('token')
    if (token && token !== 'undefined' && token !== 'null') {
        config.headers.Authorization = `Bearer ${token}`
    }
    return config
})

api.interceptors.response.use(
    response => {
        // HTML statt JSON = Request ging an falsche URL (SPA-Rewrite)
        if (typeof response.data === 'string' && response.data.trimStart().startsWith('<!doctype')) {
            return Promise.reject(new Error('API antwortet mit HTML — VITE_API_URL prüfen'))
        }
        return response
    },
    async error => {
        if (istNetzFehler(error)) window.dispatchEvent(new Event(OFFLINE_EREIGNIS))
        // App: Sperr-Meldungen nennen "Zahlung" und "Dein Preis" (Apple 3.1.1).
        const schluessel = istApp() && error.response?.status === 402 && appSperrSchluessel(error.response.data)
        if (schluessel) {
            // Dieselbe Sprache wie die Oberflaeche (LangContext).
            const lang = startSprache({ gespeichert: localStorage.getItem('lang'), app: true, geraetListe: geraetSprachen() })
            error.response.data = { ...error.response.data, error: (translations[lang] || translations.de)[schluessel] }
        }
        // 401/403 = Login vorbei. Nicht bei Login/Register (401 = falsches
        // Passwort) und nicht bei stillen Anfragen (lib/apiFehler.js).
        // Gehoert der gespeicherte Login inzwischen einem anderen Laden, gilt
        // die Absage nicht ihm: nicht loeschen, TabWaechter zeigt die Meldung.
        if (sollAbmelden(error) && !tabFremd()) {
            // Unterkonto einer Filiale: der Geraete-Schluessel kam ueber diesen
            // Login. Bliebe er liegen, scannt das Geraet nach einer Sperre des
            // Logins als "Scanner-Geraet" einfach weiter.
            const filiale = istFiliale(localStorage.getItem('token'))
            if (rolleAusToken(localStorage.getItem('token')) === 'SHOP') ablaufMerken()
            // Vor dem Warten lesen: nach der Anmeldung geht es auf diese Seite zurueck.
            const anmeldung = loginAdresse(window.location.pathname)
            // Erst warten, bis auch die Preferences (App) geloescht sind: der
            // Seitenwechsel wuerde das sonst abbrechen. Website: sofort.
            await Promise.all([
                filiale ? vergessen('staffToken', 'staffTokenLabel') : null,
                vergessen('token', 'shop'),
            ])
            window.location.href = anmeldung
        }
        return Promise.reject(error)
    }
)

export default api