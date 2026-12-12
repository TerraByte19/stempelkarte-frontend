import { useLang } from '../LangContext'
import { ZUSTIMMUNG_LINKS, zustimmungTeile } from '../lib/anmeldung'

/**
 * Pflicht-Haken der Selbst-Anmeldung: AGB und AVV zustimmen, Datenschutz
 * gelesen. Steht im Formular (Anmelden.jsx) und noch einmal hinter dem Link
 * aus der Mail (AnmeldungBestaetigen.jsx). Gespeichert wird nur der zweite:
 * erst dort ist bewiesen, dass der Inhaber des Postfachs zustimmt. Das
 * Backend lehnt beide Schritte ohne Haken ab (400 ZUSTIMMUNG).
 *
 * Links in neuem Tab, sonst waere das Ausgefuellte weg. Nur auf der Website
 * (die Anmeldung gibt es in der App nicht, lib/appModus.js NUR_WEB).
 */
export default function ZustimmungHaken({ id, checked, onChange }) {
  const { t } = useLang()
  return (
      <label htmlFor={id} style={st.haken}>
        <input id={id} type="checkbox" required checked={checked}
               onChange={e => onChange(e.target.checked)} style={st.box} />
        <span>
          {zustimmungTeile(t('anm_zustimmung')).map((teil, i) => teil.link
              ? <a key={i} href={ZUSTIMMUNG_LINKS[teil.link]} target="_blank" rel="noopener" style={st.link}>
                  {t(`anm_zustimmung_${teil.link}`)}
                </a>
              : <span key={i}>{teil.text}</span>)}
        </span>
      </label>
  )
}

const st = {
  haken: { display: 'flex', alignItems: 'flex-start', gap: 10, fontSize: 13, lineHeight: 1.5, color: '#444', textAlign: 'start', margin: '0 0 16px', cursor: 'pointer' },
  box: { width: 18, height: 18, marginTop: 1, flexShrink: 0, accentColor: '#3C3489', cursor: 'pointer' },
  link: { color: '#3C3489', fontWeight: 600 },
}
