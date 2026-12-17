import { useEffect, useState } from 'react'
import { localeTag, useLang } from '../LangContext'
import Icon from './Icon'
import { AlterVorgang, BetragFeld, FremderVorgang, GrosserQr, KasseHinweis, UnklarBox } from './GuthabenTeile'
import { g } from './guthabenStil'
import useGuthabenVorgang, { absageText } from '../hooks/useGuthabenVorgang'
import { euroText, pruefeBetrag } from '../lib/guthabenBetrag'
import { guthabenAnfrage } from '../lib/guthabenApi'
import { KUNDEN_NAME_MAX, codeAbgelaufen, darfMehrAlsAbbuchen, gemerkterGutschein, gutscheinEnde, kundenName, merkeGutschein, nochOffen, nurInhaber, stornoAusgang, verkaufBereit, vergissGutschein } from '../lib/guthaben'
import { holeStandort } from '../lib/standort'
import { vibriere } from '../lib/geraet/haptik'
import BestaetigenDialog from './BestaetigenDialog'

const FRAGE_ALLE_MS = 2000

/**
 * "Gutschein verkaufen" im Scanner: Betrag, dann ein grosser QR-Code fuer das
 * Handy des Kaeufers. Alle 2 Sekunden wird nachgesehen; ist der Code benutzt,
 * verschwindet er sofort vom Bildschirm.
 *
 * info: Antwort von /api/guthaben/info (aktiv, cardId, minCents, maxCents).
 * rolle: Aushilfen kommen gar nicht hierher (Scanner.jsx).
 *
 * Der Name des Kunden ist Pflicht: der Verkaeufer fragt danach (beim
 * Geschenk nach dem, den der Kunde nennt). Er steht spaeter auf der Karte.
 *
 * Neuer Code geht hier nur direkt nach dem Verkauf: OFFEN, nie verschenkt,
 * hoechstens 24 Stunden alt. Sonst sagt der Server NUR_INHABER, und der stellt
 * auf der Seite Guthaben neu aus.
 */
export default function GutscheinVerkaufen({ info, rolle, geraet, ortPflicht, onZu }) {
  const { t, lang } = useLang()
  const [text, setText] = useState('')
  const [nameText, setNameText] = useState('')
  // Bezahlter Gutschein, der nach Neuladen oder Schliessen noch offen ist.
  const [wieder, setWieder] = useState(() => gemerkterGutschein(info.cardId))
  // { id, betragCents, codeBis, url, status, nurInhaber }; url null = Code nicht (mehr) zeigen.
  const [schein, setSchein] = useState(null)
  const [offline, setOffline] = useState(false)
  const [holt, setHolt] = useState(false)
  const [codeFehler, setCodeFehler] = useState(null)
  const [stornoFrage, setStornoFrage] = useState(false)
  const [storniert, setStorniert] = useState(false)
  const [stornoFehler, setStornoFehler] = useState(null)
  const vorgang = useGuthabenVorgang({ ziel: `gutschein:${info.cardId}`, ortPflicht, t, lang, geraet })
  const min = info.minCents ?? 100
  const max = info.maxCents ?? Infinity
  const { cents } = pruefeBetrag(text, { min, max })
  const name = kundenName(nameText)
  const bereit = verkaufBereit(cents, nameText)

  // Waehrend ein neuer Code geholt wird, nicht nachsehen: die Antwort
  // gehoerte noch zum alten Code.
  const beobachtet = holt ? null : (schein ? (nochOffen(schein.status) ? schein.id : null) : wieder?.id)
  useEffect(() => {
    if (!beobachtet) return
    let aktiv = true
    let uhr = null
    async function nachsehen() {
      const antwort = await guthabenAnfrage(`/api/guthaben/gutscheine/${encodeURIComponent(beobachtet)}`)
      if (!aktiv) return
      const status = antwort.status === 200 ? antwort.data?.status : null
      setOffline(!status)
      if (status && !nochOffen(status)) {
        vergissGutschein()
        setWieder(null)
        setSchein(s => (s ? { ...s, status, url: null } : null))
        return
      }
      setSchein(s => (s?.url && codeAbgelaufen(s.codeBis) ? { ...s, url: null } : s))
      // Erst nach der Antwort neu planen: bei zaehem Netz stauen sich sonst Anfragen.
      uhr = setTimeout(nachsehen, FRAGE_ALLE_MS)
    }
    nachsehen()
    return () => { aktiv = false; clearTimeout(uhr) }
  }, [beobachtet])

  function zeige(data) {
    const neu = { id: data.id, betragCents: data.betragCents, codeBis: data.codeBis, url: data.url, status: 'OFFEN' }
    merkeGutschein(neu, info.cardId)
    setWieder(null)
    setText('')
    setNameText('')
    setSchein(neu)
  }

  async function ausstellen(betragCents, senden = vorgang.senden) {
    const data = await senden({ aktion: 'gutschein', ziel: `gutschein:${info.cardId}`, betragCents, name })
    if (data) zeige({ betragCents, ...data })
  }

  /**
   * Neuer Code fuer denselben Gutschein. Der alte ist danach tot, auch wenn
   * die Antwort verloren geht; deshalb verschwindet er vorher. Wiederholen ist
   * harmlos: es bleibt ein Gutschein mit einem Betrag.
   */
  async function neuerCode(von) {
    if (holt || storniert) return
    setHolt(true)
    setCodeFehler(null)
    setStornoFehler(null)
    setSchein({ ...von, url: null, status: 'OFFEN' })
    const ort = ortPflicht ? await holeStandort() : null
    if (ortPflicht && !ort) {
      setCodeFehler(t('guth_ort_fehlt'))
    } else {
      const antwort = await guthabenAnfrage(`/api/guthaben/gutscheine/${encodeURIComponent(von.id)}/neuer-code`, { rumpf: ort || {} })
      if (antwort.status === 200 && antwort.data?.url) zeige({ ...von, ...antwort.data })
      else if (antwort.status === 0 || antwort.status >= 500 || antwort.status === 200) setCodeFehler(t('guth_gs_neuer_code_unklar'))
      else {
        setCodeFehler(absageText(antwort, t, lang))
        // Hier ist nichts mehr zu holen: Knopf weg und beim naechsten Oeffnen nicht wieder anbieten.
        if (nurInhaber(antwort)) {
          vergissGutschein()
          setWieder(null)
          setSchein({ ...von, url: null, status: 'OFFEN', nurInhaber: true })
        }
      }
    }
    setHolt(false)
  }

  /**
   * Versehentlich verkauft: nur solange niemand den Code benutzt hat. Ob das
   * noch so ist, entscheidet der Server. Ohne klare Antwort bleibt der
   * Gutschein stehen; das Nachsehen zeigt, wenn er doch storniert ist.
   */
  async function stornieren(von) {
    if (storniert || holt) return
    setStorniert(true)
    setStornoFehler(null)
    const ort = ortPflicht ? await holeStandort() : null
    if (ortPflicht && !ort) {
      setStornoFehler(t('guth_ort_fehlt'))
    } else {
      const antwort = await guthabenAnfrage(`/api/guthaben/gutscheine/${encodeURIComponent(von.id)}/storno`, { rumpf: ort || {} })
      const ausgang = stornoAusgang(antwort)
      vibriere(ausgang === 'storniert' ? 'erfolg' : 'fehler')
      if (ausgang === 'storniert' || ausgang === 'vergeben') {
        vergissGutschein()
        setWieder(null)
        setSchein({ ...von, url: null, status: ausgang === 'storniert' ? 'STORNIERT' : antwort.data.code })
      }
      if (ausgang !== 'storniert') {
        setStornoFehler(ausgang === 'vergeben' ? t('guth_gs_storno_zu_spaet')
            : ausgang === 'unklar' ? t('guth_gs_storno_unklar') : absageText(antwort, t))
      }
    }
    setStorniert(false)
    setStornoFrage(false)
  }

  function vonVorn() {
    setSchein(null)
    setWieder(null)
    setCodeFehler(null)
    setStornoFehler(null)
    setText('')
    setNameText('')
  }

  const blass = aus => (aus ? { opacity: 0.5, cursor: 'default' } : {})
  const zu = text => <button type="button" style={{ ...g.still, ...blass(vorgang.laeuft) }} disabled={vorgang.laeuft} onClick={onZu}>{text}</button>

  const stornoTeil = von => darfMehrAlsAbbuchen(rolle) && (
      <>
        {stornoFehler && <div style={g.fehler} role="alert">{stornoFehler}</div>}
        <button type="button" style={{ ...g.neben, ...blass(holt || storniert) }} disabled={holt || storniert} onClick={() => setStornoFrage(true)}>
          {t('guth_gs_storno')}
        </button>
        {stornoFrage && (
            <BestaetigenDialog id="guth-gs-storno" laeuft={storniert} titel={t('guth_gs_storno_frage')}
                               text={t('guth_gs_storno_text', { betrag: euroText(von.betragCents, lang) })}
                               ja={storniert ? t('scan_processing') : t('guth_gs_storno')} nein={t('guth_zurueck')}
                               onJa={() => stornieren(von)} onNein={() => setStornoFrage(false)} />
        )}
      </>
  )

  if (vorgang.unklar) return (
      <div style={g.box}>
        <h2 style={g.titel}>{t('guth_gs_verkaufen')}</h2>
        {vorgang.unklar.fremd ? (
            <FremderVorgang vorgang={vorgang.unklar} onAusblenden={vorgang.verwerfen} />
        ) : vorgang.alt ? (
            <AlterVorgang vorgang={vorgang.unklar} laeuft={vorgang.laeuft} fehler={vorgang.fehler}
                          onSenden={() => ausstellen(vorgang.unklar.betragCents, () => vorgang.nochmal({ bestaetigt: true }))}
                          onVerwerfen={vorgang.verwerfen} />
        ) : (
            <UnklarBox vorgang={vorgang.unklar} laeuft={vorgang.laeuft} fehler={vorgang.fehler}
                       onNochmal={() => ausstellen(vorgang.unklar.betragCents, () => vorgang.nochmal())}
                       onVerwerfen={vorgang.verwerfen} />
        )}
        {zu(t('guth_gs_schliessen'))}
      </div>
  )

  if (schein && !nochOffen(schein.status)) {
    const ende = gutscheinEnde(schein.status)
    const warnung = ende === 'gesperrt' || ende === 'unbekannt'
    const betrag = euroText(schein.betragCents, lang)
    // Verschenkt heisst: der Kaeufer hat den Code, auf einer Karte ist das Geld noch nicht.
    const verschenkt = schein.status === 'VERSCHENKT'
    const wort = `guth_gs_${verschenkt ? 'verschenkt' : ende}`
    return (
        <div style={{ ...g.box, border: `2px solid ${warnung ? '#B35309' : '#2C5F2E'}` }} role="status">
          <div style={{ ...g.erfolgIcon, ...(warnung ? { color: '#B35309' } : {}) }}>
            <Icon name={warnung ? 'warning' : verschenkt ? 'gift' : 'check-circle'} size={52} strokeWidth={1.8} />
          </div>
          <h2 style={g.titel}>{t(wort)}</h2>
          {ende !== 'storniert' && stornoFehler && <div style={g.warnung} role="alert">{stornoFehler}</div>}
          <p style={g.unter}>{t(`${wort}_text`, { betrag })}</p>
          {verschenkt && <p style={g.klein}>{t('guth_gs_nur_inhaber')}</p>}
          {ende === 'abgeholt' && <KasseHinweis />}
          <button type="button" style={g.haupt} onClick={onZu}>{t('scan_next')}</button>
          <button type="button" style={g.neben} onClick={vonVorn}>{t('guth_gs_nochmal')}</button>
        </div>
    )
  }

  if (schein) return (
      <div style={g.box}>
        <h2 style={g.titel}>{t(schein.url ? 'guth_gs_scannen' : 'guth_gs_verkaufen')}</h2>
        <div style={g.standWert}>{euroText(schein.betragCents, lang)}</div>
        {schein.url ? (
            <>
              <GrosserQr url={schein.url} />
              <p style={g.unter}>{t('guth_gs_scannen_text')}</p>
              <p style={g.klein} role="status">{t(offline ? 'guth_gs_offline' : 'guth_gs_wartet')}</p>
              {schein.codeBis && (
                  <p style={g.klein}>{t('guth_gs_bis', { zeit: new Date(schein.codeBis).toLocaleString(localeTag(lang), { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) })}</p>
              )}
              <KasseHinweis />
            </>
        ) : (
            <>
              {codeFehler
                  ? <div style={g.fehler} role="alert">{codeFehler}</div>
                  : !holt && <div style={g.warnung}>{t('guth_gs_code_weg')}</div>}
              {!schein.nurInhaber && (
                  <button type="button" style={{ ...g.haupt, ...blass(holt) }} disabled={holt} onClick={() => neuerCode(schein)}>
                    {holt ? t('scan_processing') : t('guth_gs_neuer_code')}
                  </button>
              )}
            </>
        )}
        <div style={g.abschnitt}>
          {!schein.nurInhaber && <p style={g.klein}>{t('guth_gs_schliessen_text')}</p>}
          <button type="button" style={g.neben} onClick={onZu}>{t('guth_gs_schliessen')}</button>
          {stornoTeil(schein)}
        </div>
      </div>
  )

  return (
      <div style={g.box}>
        <div style={{ ...g.erfolgIcon, color: '#3C3489' }}><Icon name="gift" size={40} /></div>
        <h2 style={g.titel}>{t('guth_gs_verkaufen')}</h2>
        {wieder ? (
            <>
              <div style={g.unklar}>
                <div style={g.unklarTitel}>{t('guth_gs_wieder_title')}</div>
                <p style={g.unklarText}>{t('guth_gs_wieder_text', { betrag: euroText(wieder.betragCents, lang) })}</p>
                <button type="button" style={{ ...g.haupt, marginBottom: 0 }} onClick={() => neuerCode(wieder)}>{t('guth_gs_neuer_code')}</button>
              </div>
              <button type="button" style={{ ...g.neben, ...blass(storniert) }} disabled={storniert} onClick={() => { setWieder(null); setStornoFehler(null) }}>{t('guth_gs_neu')}</button>
              {stornoTeil(wieder)}
            </>
        ) : (
            <>
              <p style={g.unter}>{t('guth_gs_hinweis')}</p>
              <label htmlFor="guth-gs-name" style={g.feldLabel}>{t('guth_gs_name')}</label>
              {/* dir="auto": arabische Namen stehen richtig, auch wenn der Scanner deutsch ist. */}
              <input id="guth-gs-name" style={{ ...g.feld, fontSize: 18, fontWeight: 600, textAlign: 'start' }}
                     type="text" dir="auto" required aria-required="true" autoComplete="off" autoCapitalize="words"
                     enterKeyHint="next" maxLength={KUNDEN_NAME_MAX} placeholder={t('guth_gs_name_ph')}
                     value={nameText} disabled={vorgang.laeuft} aria-describedby="guth-gs-name-hinweis"
                     onChange={e => { setNameText(e.target.value); vorgang.fehlerWeg() }} />
              <p id="guth-gs-name-hinweis" style={g.klein}>{t('guth_gs_name_hinweis')}</p>
              <BetragFeld id="guth-gutschein" schnell label={t('guth_gs_betrag')} text={text} disabled={vorgang.laeuft}
                          onText={wert => { setText(wert); vorgang.fehlerWeg() }} min={min} max={max} />
              <p style={g.klein}>
                {max !== Infinity && t('guth_gs_grenzen', { min: euroText(min, lang), max: euroText(max, lang) })} {t('guth_erst_kassieren')}
              </p>
              {vorgang.fehler && <div style={g.fehler} role="alert">{vorgang.fehler}</div>}
              <button type="button" style={{ ...g.haupt, ...blass(vorgang.laeuft || !bereit) }}
                      disabled={vorgang.laeuft || !bereit} onClick={() => ausstellen(cents)}>
                {vorgang.laeuft ? t('scan_processing')
                    : !bereit ? t('guth_gs_verkaufen') : t('guth_gs_btn', { betrag: euroText(cents, lang) })}
              </button>
            </>
        )}
        {zu(t('scan_cancel'))}
      </div>
  )
}
