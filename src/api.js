import axios from 'axios'
import { istFiliale } from './lib/rolle'
import { sollAbmelden } from './lib/apiFehler'

const api = axios.create({
    baseURL: import.meta.env.VITE_API_URL || 'http://localhost:8080',
})

api.interceptors.request.use(config => {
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
    error => {
        // 401/403 = Login vorbei. Nicht bei Login/Register (401 = falsches
        // Passwort) und nicht bei stillen Anfragen (lib/apiFehler.js).
        if (sollAbmelden(error)) {
            // Unterkonto einer Filiale: der Geraete-Schluessel kam ueber diesen
            // Login. Bliebe er liegen, scannt das Geraet nach einer Sperre des
            // Logins als "Scanner-Geraet" einfach weiter.
            if (istFiliale(localStorage.getItem('token'))) {
                localStorage.removeItem('staffToken')
                localStorage.removeItem('staffTokenLabel')
            }
            localStorage.removeItem('token')
            localStorage.removeItem('shop')
            window.location.href = '/login'
        }
        return Promise.reject(error)
    }
)

export default api