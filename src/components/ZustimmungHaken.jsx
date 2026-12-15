import { useLang } from '../LangContext'
import { ZUSTIMMUNG_LINKS, zustimmungTeile } from '../lib/anmeldung'

/**
 * Satz mit {agb}, {avv}, {datenschutz} als Links (Wort aus
 * anm_zustimmung_*). Links in neuem Tab, sonst waere das Ausgefuellte weg.
 * oeffnen(pfad, event): eigener Weg, z. B. in der App den System-Browser.
 */
export function SatzMitLinks({ satz, oeffnen }) {
  const { t } = useLang()
  return zustimmungTeile(satz).map((teil, i) => teil.link
      ? <a key={i} href={ZUSTIMMUNG_LINKS[teil.link]} target="_blank" rel="noopener" style={st.link}
           onClick={oeffnen ? e => oeffnen(ZUSTIMMUNG_LINKS[teil.link], e) : undefined}>
          {t(`anm_zustimmung_${teil.link}`)}
        </a>
      : <span key={i}>{teil.text}</span>)
}

/**
 * Pflicht-Haken der Selbst-Anmeldung: AGB und AVV mit einem Haken, Deutsch
 * als Vertragssprache (Rechtspruefung Frage 3). Steht im Formular
 * (Anmelden.jsx) und noch einmal hinter dem Link aus der Mail
 * (AnmeldungBestaetigen.jsx). Gespeichert wird nur der zweite: erst dort ist
 * bewiesen, dass der Inhaber des Postfachs zustimmt. Das Backend lehnt beide
 * Schritte ohne Haken ab (400 ZUSTIMMUNG).
 *
 * Nur auf der Website (die Anmeldung gibt es in der App nicht,
 * lib/appModus.js NUR_WEB).
 */
export default function ZustimmungHaken({ id, checked, onChange }) {
  const { t } = useLang()
  return (
      <label htmlFor={id} style={st.haken}>
        <input id={id} type="checkbox" required checked={checked}
               onChange={e => onChange(e.target.checked)} style={st.box} />
        <span><SatzMitLinks satz={t('anm_zustimmung')} /></span>
      </label>
  )
}

/**
 * Eigener Haken "als Unternehmer, nicht als Privatperson" (Frage 27: die
 * Bestaetigung muss hervorgehoben sein und darf nicht im AGB-Haken
 * untergehen). Pflicht beim Bestaetigen, Backend: 400 UNTERNEHMER.
 * textKey: Anmeldung "melde ... an" (zust_unternehmer), Dialog nach dem
 * Login "fuehre" (agb_dialog_unternehmer) - der Laden ist dort schon da.
 */
export function UnternehmerHaken({ id, checked, onChange, textKey = 'zust_unternehmer' }) {
  const { t } = useLang()
  return (
      <label htmlFor={id} style={st.haken}>
        <input id={id} type="checkbox" required checked={checked}
               onChange={e => onChange(e.target.checked)} style={st.box} />
        <span>{t(textKey)}</span>
      </label>
  )
}

/** Die Datenschutzerklaerung nur als Hinweis: sie ist kein Vertrag, dem man zustimmt. */
export function DatenschutzHinweis() {
  const { t } = useLang()
  return <p style={st.hinweis}><SatzMitLinks satz={t('zust_datenschutz_hinweis')} /></p>
}

/** Sichtbarer Satz "Nur für Unternehmen" auf den Anmeldeseiten (Frage 27). */
export function NurUnternehmen() {
  const { t } = useLang()
  return <p style={st.nurUnternehmen}>{t('zust_nur_unternehmen')}</p>
}

const st = {
  haken: { display: 'flex', alignItems: 'flex-start', gap: 10, fontSize: 13, lineHeight: 1.5, color: '#444', textAlign: 'start', margin: '0 0 16px', cursor: 'pointer' },
  box: { width: 18, height: 18, marginTop: 1, flexShrink: 0, accentColor: '#3C3489', cursor: 'pointer' },
  link: { color: '#3C3489', fontWeight: 600 },
  hinweis: { fontSize: 12, lineHeight: 1.5, color: 'var(--sk-muted, #777)', textAlign: 'start', margin: '-6px 0 16px' },
  nurUnternehmen: {
    display: 'inline-block', fontSize: 12, fontWeight: 600, color: '#3C3489', background: '#f0eeff',
    borderRadius: 999, padding: '4px 12px', margin: '0 0 18px',
  },
}
