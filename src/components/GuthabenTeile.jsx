import { useState } from 'react'
import { QRCodeSVG } from 'qrcode.react'
import { localeTag, useLang } from '../LangContext'
import Icon from './Icon'
import BestaetigenDialog from './BestaetigenDialog'
import { deltaText, euroText, feldText, pruefeBetrag, schnellBetraege } from '../lib/guthabenBetrag'
import { artText } from '../lib/guthaben'
import { g } from './guthabenStil'

/**
 * Betrag eintippen, mit schnellen Knoepfen und Grenzen. Gibt den Text nach
 * oben; gelesen wird er ueberall mit pruefeBetrag. Enter bucht bewusst nicht:
 * ein USB-Scanner schickt nach jedem Code ein Enter.
 */
export function BetragFeld({ id, label, text, onText, min = 1, max, schnell, disabled, zuGross, fokus = !schnell }) {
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
               onChange={e => onText(e.target.value)} autoFocus={fokus} />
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

/**
 * Offener Vorgang, der ueber 24 Stunden her ist. Anders als bei UnklarBox ist
 * "nicht senden" der Hauptknopf: erst nachsehen, dann entscheiden.
 *
 * verlauf: letzte Buchungen der Karte, null = nicht geladen (dann laesst sich
 * nichts senden). Beim Gutschein gibt es keine Karte, dort steht nur der Text.
 */
export function AlterVorgang({ vorgang, verlauf, laedt, laeuft, fehler, onLaden, onSenden, onVerwerfen }) {
  const { t, lang } = useLang()
  const [frage, setFrage] = useState(false)
  const gutschein = vorgang.aktion === 'gutschein'
  const zeit = wert => (Number.isNaN(new Date(wert ?? NaN).getTime()) ? ''
      : new Date(wert).toLocaleString(localeTag(lang), { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }))
  const sendbar = !laeuft && (gutschein || !!verlauf)
  return (
      <div style={g.unklar} role="alert">
        <div style={g.unklarTitel}><Icon name="warning" size={20} /> {t('guth_alt_title')}</div>
        <p style={g.unklarText}>
          {t(`guth_unklar_${vorgang.aktion}`, { betrag: euroText(vorgang.betragCents, lang) })} {t(gutschein ? 'guth_alt_gutschein' : 'guth_alt_text')}
        </p>
        <p style={g.klein}>{t('guth_unklar_seit', { zeit: zeit(vorgang.seit) })}</p>
        {!gutschein && (verlauf ? (
            <div style={g.verlauf}>
              <div style={g.verlaufTitel}>{t('guth_alt_verlauf')}</div>
              {verlauf.length === 0 && <div style={g.klein}>{t('guth_alt_leer')}</div>}
              {verlauf.map(b => (
                  <div key={b.id} style={g.verlaufZeile}>
                    <span>{t(artText(b.art))}{b.storniertAm ? ` (${t('guth_storniert')})` : ''}<br />{[zeit(b.createdAt), b.staffLabel].filter(Boolean).join(', ')}</span>
                    <strong style={{ whiteSpace: 'nowrap' }}>{deltaText(b.deltaCents, lang)}</strong>
                  </div>
              ))}
            </div>
        ) : (
            <div style={g.fehler}>
              {t(laedt ? 'guth_laden' : 'guth_alt_fehlt')}
              {!laedt && <button type="button" style={{ ...g.neben, margin: '10px 0 0' }} onClick={onLaden}>{t('guth_nochmal_laden')}</button>}
            </div>
        ))}
        {fehler && <div style={g.fehler}>{fehler}</div>}
        <button type="button" style={knopf(g.haupt, laeuft)} disabled={laeuft} onClick={onVerwerfen}>{t('guth_alt_weg')}</button>
        <button type="button" style={knopf(g.neben, !sendbar)} disabled={!sendbar} onClick={() => setFrage(true)}>
          {laeuft ? t('scan_processing') : t('guth_alt_senden')}
        </button>
        {frage && (
            <BestaetigenDialog id="guth-alt" titel={t('guth_alt_frage')} text={t('guth_alt_frage_text', { zeit: zeit(vorgang.seit) })}
                               ja={t('guth_alt_senden')} nein={t('guth_zurueck')}
                               onJa={() => { setFrage(false); onSenden() }} onNein={() => setFrage(false)} />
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
