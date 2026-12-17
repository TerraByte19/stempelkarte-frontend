import { useEffect, useRef, useState } from 'react'
import { localeTag, useLang } from '../LangContext'
import Icon from './Icon'
import BestaetigenDialog from './BestaetigenDialog'
import { AlterVorgang, BetragFeld, FremderVorgang, GrosserQr, KasseHinweis, UnklarBox } from './GuthabenTeile'
import { g } from './guthabenStil'
import useGuthabenVorgang, { leseText } from '../hooks/useGuthabenVorgang'
import { deltaText, euroText, pruefeBetrag } from '../lib/guthabenBetrag'
import { guthabenAnfrage } from '../lib/guthabenApi'
import { buchungsModus, darfMehrAlsAbbuchen, geraetBegrenzt, stornoMoeglich } from '../lib/guthaben'
import { holeStandort } from '../lib/standort'

/** So viel passt noch auf die Karte, 0 = Aufladen geht gerade nicht. */
const grenzeAufladen = karte => (karte?.darfAufladen === true ? karte.aufladbarCents : 0)

/**
 * Scanner-Maske der Guthabenkarte: Stand, Abbuchen, Aufladen, Storno.
 *
 * scanState (aus /api/scan/state) bringt den Stand schon mit, damit das
 * Personal sofort abbuchen kann. Den Rest (gueltig bis, aufladbar, letzte
 * Buchung) holt die Maske selbst nach. Klappt das nicht, geht Abbuchen
 * trotzdem: es ist das Geld des Kunden, und geprueft wird beim Server.
 */
export default function GuthabenKarte({ qrPayload, scanState, rolle, geraet, ortPflicht, minCents, onFertig, onAbbrechen }) {
  const { t, lang } = useLang()
  const [karte, setKarte] = useState(null)
  const [ladeFehler, setLadeFehler] = useState(null)
  const [laedt, setLaedt] = useState(true)
  const [modus, setModus] = useState('abbuchen')
  const [text, setText] = useState('')
  const [fertig, setFertig] = useState(null)
  const [stornoFrage, setStornoFrage] = useState(false)
  const [link, setLink] = useState(null)
  const [linkLaedt, setLinkLaedt] = useState(false)
  const [linkFehler, setLinkFehler] = useState(null)
  const ziel = scanState.customerCardId
  const min = minCents ?? 1
  const vorgang = useGuthabenVorgang({ ziel, qrPayload, ortPflicht, t, lang, geraet })
  // Nur die juengste Auskunft zaehlt: eine alte, die erst nach einer Buchung
  // eintrifft, braechte den Stand von vorher zurueck.
  const rundeRef = useRef(0)

  async function nachsehen(pfad) {
    const ort = ortPflicht ? await holeStandort() : null
    return guthabenAnfrage(pfad, { rumpf: { qrPayload, ...(ort || {}) } })
  }

  async function ladeStand() {
    const runde = ++rundeRef.current
    setLaedt(true)
    setLadeFehler(null)
    const antwort = await nachsehen('/api/guthaben/stand')
    if (runde !== rundeRef.current) return
    if (antwort.status === 200 && antwort.data) setKarte(antwort.data)
    else setLadeFehler(leseText(antwort, t, 'guth_lade_fehler'))
    setLaedt(false)
  }

  // Einmal je Karte: Scanner.jsx haengt die Maske je Scan neu ein.
  // eslint-disable-next-line react-hooks/exhaustive-deps, react-hooks/set-state-in-effect
  useEffect(() => { ladeStand() }, [])

  const stand = karte?.standCents ?? scanState.standCents
  const bekannt = Number.isSafeInteger(stand)
  const personal = darfMehrAlsAbbuchen(rolle)
  const aufladbar = personal ? grenzeAufladen(karte) : 0
  const darfAufladen = aufladbar >= min
  const aktion = buchungsModus(modus, aufladbar, min)
  const aufladen = aktion === 'aufladen'
  // Ohne bekannten Stand keine Obergrenze: der Server lehnt zu viel ab.
  const grenzen = aufladen ? { min, max: aufladbar } : { min: 1, max: bekannt ? stand : Infinity }
  const { cents } = pruefeBetrag(text, grenzen)
  const datum = iso => new Date(iso).toLocaleDateString(localeTag(lang), { day: '2-digit', month: '2-digit', year: 'numeric' })
  const name = karte?.customerName || scanState.customerName

  async function buchen(wunsch, senden = vorgang.senden) {
    setStornoFrage(false)
    const data = await senden(wunsch)
    if (data) {
      rundeRef.current++
      setLaedt(false)
      if (Number.isSafeInteger(data.standCents)) setKarte(data)
      setText('')
      setFertig({ aktion: wunsch.aktion, betragCents: wunsch.betragCents, standCents: data.standCents })
    } else {
      // Abgelehnt heisst oft: woanders wurde inzwischen gebucht.
      ladeStand()
    }
  }

  async function zeigeLink() {
    setLinkLaedt(true)
    setLinkFehler(null)
    const antwort = await nachsehen('/api/guthaben/kartenlink')
    if (antwort.status === 200 && antwort.data?.url) setLink(antwort.data.url)
    else setLinkFehler(leseText(antwort, t, 'scan_server_error'))
    setLinkLaedt(false)
  }

  function weiterBuchen() {
    setFertig(null)
    setModus('abbuchen')
    ladeStand()
  }

  if (fertig) return (
      <div style={{ ...g.box, border: '2px solid #2C5F2E' }} role="status">
        <div style={g.erfolgIcon}><Icon name="check-circle" size={52} strokeWidth={1.8} /></div>
        <h2 style={g.titel}>{t(`guth_ok_${fertig.aktion}`, { betrag: euroText(fertig.betragCents, lang) })}</h2>
        {Number.isSafeInteger(fertig.standCents) && (
            <div style={g.stand}>
              <div style={g.standLabel}>{t('guth_neuer_stand')}</div>
              <div style={g.standWert}>{euroText(fertig.standCents, lang)}</div>
            </div>
        )}
        <KasseHinweis />
        <button type="button" style={g.haupt} onClick={onFertig}>{t('scan_next')}</button>
        <button type="button" style={g.still} onClick={weiterBuchen}>{t('guth_zurueck')}</button>
      </div>
  )

  if (link) return (
      <div style={g.box}>
        <h2 style={g.titel}>{t('guth_kartenlink')}</h2>
        <p style={g.unter}>{name}</p>
        <GrosserQr url={link} />
        <p style={g.unter}>{t('guth_kartenlink_text')}</p>
        <button type="button" style={g.neben} onClick={() => setLink(null)}>{t('guth_zurueck')}</button>
      </div>
  )

  const letzte = karte?.letzteBuchung
  const letzterText = letzte
      ? `${t(`guth_art_${letzte.art}`)} ${deltaText(letzte.deltaCents, lang)}, ${new Date(letzte.createdAt).toLocaleString(localeTag(lang), { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}`
      : ''
  const gesperrt = vorgang.laeuft
  const blass = aus => (aus ? { opacity: 0.5, cursor: 'default' } : {})

  return (
      <div style={g.box}>
        <h2 style={g.titel}>{name || t('cards_type_balance')}</h2>
        <div style={g.stand}>
          <div style={g.standLabel}>{t('guth_stand')}</div>
          {bekannt
              ? <div style={g.standWert}>{euroText(stand, lang)}</div>
              : <div style={g.klein}>{laedt ? t('guth_laden') : t('guth_lade_fehler')}</div>}
          {karte?.gueltigBis && !karte.abgelaufen && (
              <div style={{ ...g.klein, margin: 0 }}>{t('guth_gueltig', { datum: datum(karte.gueltigBis) })}</div>
          )}
        </div>

        {ladeFehler && (
            <div style={g.fehler}>
              {ladeFehler}
              <button type="button" style={{ ...g.neben, margin: '10px 0 0' }} disabled={laedt} onClick={ladeStand}>
                {t('guth_nochmal_laden')}
              </button>
            </div>
        )}

        {vorgang.unklar?.fremd ? (
            <FremderVorgang vorgang={vorgang.unklar} onAusblenden={() => { vorgang.verwerfen(); ladeStand() }} />
        ) : vorgang.unklar && vorgang.alt ? (
            <AlterVorgang vorgang={vorgang.unklar} qrPayload={qrPayload} laeuft={gesperrt} fehler={vorgang.fehler}
                          onSenden={() => buchen(vorgang.unklar, () => vorgang.nochmal({ bestaetigt: true }))}
                          onVerwerfen={() => { vorgang.verwerfen(); ladeStand() }} />
        ) : vorgang.unklar ? (
            <UnklarBox vorgang={vorgang.unklar} laeuft={gesperrt} fehler={vorgang.fehler}
                       onNochmal={() => buchen(vorgang.unklar, () => vorgang.nochmal())}
                       onVerwerfen={() => { vorgang.verwerfen(); ladeStand() }} />
        ) : (
            <>
              {(darfAufladen || !aktion) && (
                  <div style={g.wahl}>
                    {['abbuchen', 'aufladen'].map(m => {
                      const an = m === modus
                      const zu = gesperrt || (m === 'aufladen' && !darfAufladen)
                      return (
                          <button key={m} type="button" aria-pressed={an} disabled={zu}
                                  style={{ ...g.wahlKnopf, ...(an ? g.wahlAn : {}), ...blass(zu) }}
                                  onClick={() => { setModus(m); setText(''); vorgang.fehlerWeg() }}>
                            {t(`guth_${m}`)}
                          </button>
                      )
                    })}
                  </div>
              )}

              {vorgang.fehler && <div style={g.fehler} role="alert">{vorgang.fehler}</div>}

              {!aktion ? null : karte?.abgelaufen && !aufladen ? (
                  <div style={g.warnung}>{t('guth_abgelaufen', { datum: karte.gueltigBis ? datum(karte.gueltigBis) : '' })}</div>
              ) : stand === 0 && !aufladen ? (
                  <div style={g.warnung}>{t('guth_leer')}</div>
              ) : (
                  <>
                    <BetragFeld key={modus} id="guth-betrag" schnell={aufladen} disabled={gesperrt}
                                label={t(aufladen ? 'guth_betrag_aufladen' : 'guth_betrag_abbuchen')}
                                text={text} onText={wert => { setText(wert); vorgang.fehlerWeg() }}
                                zuGross={aufladen ? null : 'guth_err_stand'} {...grenzen} />
                    {aufladen && <p style={g.klein}>{t(geraetBegrenzt(karte) ? 'guth_tagesrest' : 'guth_aufladbar', { betrag: euroText(aufladbar, lang) })} {t('guth_erst_kassieren')}</p>}
                    {cents !== null && bekannt && (
                        <div style={g.vorschau}>{t('guth_danach', { betrag: euroText(aufladen ? stand + cents : stand - cents, lang) })}</div>
                    )}
                    <button type="button" disabled={gesperrt || cents === null}
                            style={{ ...g.haupt, ...blass(gesperrt || cents === null) }}
                            onClick={() => buchen({ aktion, ziel, betragCents: cents })}>
                      {gesperrt ? t('scan_processing')
                          : cents === null ? t(aufladen ? 'guth_aufladen' : 'guth_abbuchen')
                              : t(aufladen ? 'guth_aufladen_btn' : 'guth_abbuchen_btn', { betrag: euroText(cents, lang) })}
                    </button>
                    <p style={g.klein}>{t('guth_kasse')}</p>
                  </>
              )}
              {karte && personal && !darfAufladen && <p style={g.klein}>{geraetBegrenzt(karte) && karte.darfAufladen === true
                  ? t('guth_tagesgrenze_rest', { betrag: euroText(karte.tagesRestCents, lang) }) : t('guth_nicht_aufladbar')}</p>}

              {letzte && (
                  <div style={g.abschnitt}>
                    <p style={g.klein}>{t('guth_letzte', { text: letzterText })}</p>
                    {stornoMoeglich(letzte, rolle) && (
                        <button type="button" style={{ ...g.neben, ...blass(gesperrt) }} disabled={gesperrt} onClick={() => setStornoFrage(true)}>
                          {t('guth_storno')}
                        </button>
                    )}
                  </div>
              )}
              {personal && (
                  <button type="button" style={{ ...g.neben, ...blass(gesperrt || linkLaedt) }} disabled={gesperrt || linkLaedt} onClick={zeigeLink}>
                    {t('guth_kartenlink')}
                  </button>
              )}
              {linkFehler && <div style={g.fehler} role="alert">{linkFehler}</div>}
            </>
        )}
        <button type="button" style={{ ...g.still, ...blass(gesperrt) }} disabled={gesperrt} onClick={onAbbrechen}>{t('scan_cancel')}</button>

        {stornoFrage && letzte && (
            <BestaetigenDialog id="guth-storno" laeuft={gesperrt}
                               titel={t('guth_storno_frage')} text={t('guth_storno_text', { text: letzterText })}
                               ja={t('guth_storno_ja')} nein={t('scan_cancel')}
                               onJa={() => buchen({ aktion: 'storno', ziel, bookingId: letzte.id })}
                               onNein={() => setStornoFrage(false)} />
        )}
      </div>
  )
}
