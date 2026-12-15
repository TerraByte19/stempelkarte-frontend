import { useState } from 'react'
import { QRCodeSVG } from 'qrcode.react'
import { localeTag, useLang } from '../LangContext'
import Icon from './Icon'
import BestaetigenDialog from './BestaetigenDialog'
import { euroText, feldText, pruefeBetrag, schnellBetraege } from '../lib/guthabenBetrag'
import { g } from './guthabenStil'

/**
 * Betrag eintippen, mit schnellen Knoepfen und Grenzen. Gibt den Text nach
 * oben; gelesen wird er ueberall mit pruefeBetrag. Enter bucht bewusst nicht:
 * ein USB-Scanner schickt nach jedem Code ein Enter.
 */
export function BetragFeld({ id, label, text, onText, min = 1, max, schnell, disabled, zuGross }) {
  const { t, lang } = useLang()
  const { grund } = pruefeBetrag(text, { min, max })
  const meldung = {
    unlesbar: () => t('guth_err_unlesbar'),
    stellen: () => t('guth_err_stellen'),
    klein: () => t('guth_err_klein', { betrag: euroText(min, lang) }),
    gross: () => t(zuGross || 'guth_err_gross', { betrag: euroText(max, lang) }),
  }[grund]?.()
  return (
      <>
        <label htmlFor={id} style={g.feldLabel}>{label}</label>
        {schnell && (
            <div style={g.schnell}>
              {schnellBetraege({ min, max }).map(c => {
                const an = pruefeBetrag(text).cents === c
                return (
                    <button key={c} type="button" disabled={disabled} aria-pressed={an}
                            style={{ ...g.schnellKnopf, ...(an ? g.schnellAn : {}) }}
                            onClick={() => onText(feldText(c))}>
                      {euroText(c, lang).replace(/[.,]00/, '')}
                    </button>
                )
              })}
            </div>
        )}
        <input id={id} style={g.feld} type="text" inputMode="decimal" dir="ltr" autoComplete="off" maxLength={20}
               placeholder={t('guth_betrag_ph')} value={text} disabled={disabled}
               aria-invalid={!!meldung} aria-describedby={`${id}-fehler`}
               onChange={e => onText(e.target.value)} autoFocus={!schnell} />
        <div id={`${id}-fehler`} role="alert">
          {meldung && <div style={g.warnung}>{meldung}</div>}
        </div>
      </>
  )
}

/** Ausgang einer Buchung unklar: dieselbe noch einmal senden oder bewusst verwerfen. */
export function UnklarBox({ vorgang, laeuft, fehler, onNochmal, onVerwerfen }) {
  const { t, lang } = useLang()
  const [frage, setFrage] = useState(false)
  const gutschein = vorgang.aktion === 'gutschein'
  const zeit = new Date(vorgang.seit).toLocaleString(localeTag(lang), { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })
  return (
      <div style={g.unklar} role="alert">
        <div style={g.unklarTitel}><Icon name="warning" size={20} /> {t('guth_unklar_title')}</div>
        <p style={g.unklarText}>
          {t(`guth_unklar_${vorgang.aktion}`, { betrag: euroText(vorgang.betragCents, lang) })} {t('guth_unklar_doppelt')}
        </p>
        <p style={g.klein}>{t('guth_unklar_seit', { zeit })}</p>
        {fehler && <div style={g.fehler}>{fehler}</div>}
        <button type="button" style={knopf(g.haupt, laeuft)} disabled={laeuft} onClick={onNochmal}>
          {laeuft ? t('scan_processing') : t('guth_unklar_nochmal')}
        </button>
        <button type="button" style={knopf(g.still, laeuft)} disabled={laeuft} onClick={() => setFrage(true)}>
          {t('guth_unklar_weg')}
        </button>
        {frage && (
            <BestaetigenDialog id="guth-verwerfen" titel={t('guth_unklar_weg_frage')}
                               text={t(gutschein ? 'guth_unklar_weg_text_gutschein' : 'guth_unklar_weg_text')}
                               ja={t('guth_unklar_weg')} nein={t('guth_zurueck')}
                               onJa={() => { setFrage(false); onVerwerfen() }} onNein={() => setFrage(false)} />
        )}
      </div>
  )
}

/** Grosser QR-Code auf Weiss, damit ihn auch eine schlechte Kamera liest. */
export function GrosserQr({ url }) {
  return (
      <div style={g.qrRahmen}>
        <QRCodeSVG value={url} size={280} level="M" marginSize={2} style={{ width: '100%', height: 'auto', display: 'block' }} />
      </div>
  )
}

/** "Bitte auch in deiner Kasse buchen": Stampit fuehrt nur den Stand. */
export function KasseHinweis() {
  const { t } = useLang()
  return <div style={g.kasse}><Icon name="info" size={18} /> {t('guth_kasse')}</div>
}

/** Gesperrter Knopf sieht auch gesperrt aus. */
function knopf(stil, gesperrt) {
  return gesperrt ? { ...stil, opacity: 0.5, cursor: 'default' } : stil
}
