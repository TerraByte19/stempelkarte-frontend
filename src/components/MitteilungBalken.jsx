import { useEffect, useState } from 'react'
import api from '../api'
import { useLang } from '../LangContext'
import { MITTEILUNGEN_LADEN, geschlosseneLesen, mitteilungenAusAntwort, offene, schliessen } from '../lib/mitteilungen'
import { STILL_BEI_FEHLER } from '../lib/apiFehler'

function speicher() {
  try { return window.localStorage } catch { return null }
}

/**
 * Mitteilungen von Stampit (z. B. geplante Wartung) als Balken oben im
 * Dashboard. Die AGB versprechen, Wartung vorher im Konto anzukuendigen.
 *
 * Der Text kommt so, wie der Betreiber ihn geschrieben hat (eine Sprache);
 * uebersetzt ist nur der Rahmen. Er wird NUR als Text gesetzt - nie als
 * HTML (kein rohes HTML-Attribut), React escaped ihn. Ein Test in
 * mitteilungen.test.js haelt das fest.
 *
 * Fehler (aelteres Backend ohne Endpunkt, Netz) zeigen nichts an: ein
 * fehlender Hinweis ist besser als ein roter Fehlerkasten ganz oben. Auch
 * ein 403 loggt hier NICHT aus (STILL_BEI_FEHLER) - der Balken ist
 * Nebensache, ueber das Login entscheiden die Anfragen der Seite.
 *
 * pfad: Laden-Dashboard /api/shop/mitteilungen (Standard), Filial-Layout
 * /api/filiale/mitteilungen. Beide liefern dasselbe fuer denselben Laden.
 */
export default function MitteilungBalken({ pfad = MITTEILUNGEN_LADEN }) {
  const { t } = useLang()
  const [liste, setListe] = useState([])
  const [zu, setZu] = useState(() => geschlosseneLesen(speicher()))

  useEffect(() => {
    api.get(pfad, STILL_BEI_FEHLER)
        .then(r => setListe(mitteilungenAusAntwort(r.data)))
        .catch(() => setListe([]))
  }, [pfad])

  const sichtbar = offene(liste, zu)
  if (sichtbar.length === 0) return null

  return (
      <div>
        {sichtbar.map(m => {
          const wartung = m.art === 'WARTUNG'
          return (
              <div key={m.id} style={{ ...s.balken, ...(wartung ? s.wartung : s.info) }}
                   role={wartung ? 'alert' : 'status'}>
                <div style={s.inhalt}>
                  <div style={s.titel}>{t(wartung ? 'mitteilung_wartung_title' : 'mitteilung_info_title')}</div>
                  <div style={s.text}>{m.text}</div>
                </div>
                <button type="button" style={s.zu} aria-label={t('mitteilung_schliessen')}
                        title={t('mitteilung_schliessen')}
                        onClick={() => setZu(schliessen(speicher(), m))}>
                  ×
                </button>
              </div>
          )
        })}
      </div>
  )
}

const s = {
  balken: { display: 'flex', alignItems: 'flex-start', gap: 12, borderRadius: 12, padding: '14px 16px', marginBottom: 16 },
  wartung: { background: '#FFF7E6', border: '1.5px solid #E3B77E' },
  info: { background: '#EEF2FF', border: '1.5px solid #C7CCF5' },
  inhalt: { flex: 1, minWidth: 0 },
  titel: { fontWeight: 700, fontSize: 15, color: '#333', marginBottom: 4 },
  // pre-line: Zeilenumbrueche des Admins bleiben, lange Woerter brechen um.
  text: { fontSize: 14, color: '#555', lineHeight: 1.5, whiteSpace: 'pre-line', overflowWrap: 'anywhere' },
  zu: { flexShrink: 0, width: 32, height: 32, borderRadius: 8, border: 'none', background: 'rgba(0,0,0,0.06)', color: '#333', fontSize: 20, lineHeight: 1, cursor: 'pointer' },
}
