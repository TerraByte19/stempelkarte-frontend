import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from './App.jsx'
import './index.css'
import { istApp } from './lib/plattform'
import { wiederherstellen } from './lib/geraet/speicher'

// App: Anmeldedaten aus den Preferences zurueckholen, bevor App.jsx sie
// liest. Auf der Website ist das ein sofort erfuelltes Promise.
wiederherstellen().finally(() => {
  createRoot(document.getElementById('root')).render(
    <StrictMode>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </StrictMode>,
  )
})
// In der App liegen die Dateien im Paket: ein Service Worker haelt dort nur
// alte Staende fest und hilft offline nicht.
if (!istApp() && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js')
  })
}
