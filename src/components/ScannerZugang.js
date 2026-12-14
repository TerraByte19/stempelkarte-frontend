import { createElement } from 'react'
import { Navigate } from 'react-router-dom'
import { scannerOhneZugang } from '../lib/loginZiel.js'

/**
 * Route /scanner: liest Login und Geraete-Zugang bei jedem Zeichnen aus dem
 * Speicher, nicht einmal beim Start der App. App.jsx zeichnet nach navigate()
 * nicht neu; mit den Werten vom Start schickte /scanner nach dem Login eines
 * Mitarbeiters oder dem Einrichtungs-Link (QR) bis zum Neuladen zurueck auf
 * /login (Fable-Pruefung 12.12.). Ohne jeden Zugang: zur Anmeldung, sonst
 * fragte der Scanner den Server ohne Zugang und zeigte "Keine Verbindung".
 * Plain JS statt JSX, damit der Test es ohne Build zeichnen kann.
 */
export default function ScannerZugang({ children, speicher }) {
  const s = speicher || localStorage
  const ohne = scannerOhneZugang({ token: s.getItem('token'), staffToken: s.getItem('staffToken') })
  return ohne ? createElement(Navigate, { to: '/login', replace: true }) : children
}
