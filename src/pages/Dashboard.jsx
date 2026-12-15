import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useLang, dirArrow } from '../LangContext'
import api from '../api'
import AktivitaetSection from '../components/AktivitaetSection'
import FilialenSection from '../components/FilialenSection'
import KundengruppenSection from '../components/KundengruppenSection'
import GuthabenSection from '../components/GuthabenSection'
import LoeschungBeantragt from '../components/LoeschungBeantragt'
import { useLoeschOffen } from '../guthabenUebersicht'
import MitteilungBalken from '../components/MitteilungBalken'
import { useTarif } from '../tarif'
import { preisZeile } from '../lib/preis'
import { appKontoGesperrt, datum, testHinweis, zahlungAnsicht, zahlungsHinweis } from '../lib/zahlung'
import { STILL_BEI_FEHLER } from '../lib/apiFehler'
import { supportAusToken } from '../lib/supportZugang'
import { AUSHANG_ERLEDIGT, assistentZeigen, aushangText, checkliste } from '../lib/anmeldung'
import { teileVonUrl } from '../lib/geraet/teilen'
import { istApp } from '../lib/plattform'
import { paketText } from '../lib/paketText'
import { DATEN_EXPORT_ANKER } from '../lib/datenExport'

/**
 * Rueckkehr von der Bezahlseite (Stripe): ?zahlung=ok oder ?zahlung=abbruch.
 * Der Zusatz wird aus der Adresse genommen, damit die Meldung beim Neuladen
 * nicht wiederkommt.
 */
function zahlungRueckkehr() {
  try {
    const url = new URL(window.location.href)
    const wert = url.searchParams.get('zahlung')
    if (wert !== 'ok' && wert !== 'abbruch') return null
    url.searchParams.delete('zahlung')
    // Den Stand des Routers behalten, sonst stimmt "Zurueck" nicht mehr.
    window.history.replaceState(window.history.state, '', url.pathname + url.search + url.hash)
    return wert
  } catch {
    return null
  }
}

const baseUrl = import.meta.env.VITE_API_URL || 'http://localhost:8080'

// Merkt sich, dass der Laden den Hinweis auf "Nachrichten" gesehen hat.
const NACHRICHTEN_GESEHEN = 'sk_setup_nachrichten'

/** Leeres oder unlesbares Datum darf nicht als "Invalid Date" dastehen. */
function fristText(wert) {
  const d = wert ? new Date(wert) : null
  return d && !Number.isNaN(d.getTime()) ? d.toLocaleDateString() : '-'
}

/**
 * Heutiges Datum als JJJJ-MM-TT in Berliner Zeit - so schreibt das Backend
 * die Tage in /stats/summary (StatsService.ZONE). Mit der Ortszeit des
 * Geraets waere kurz nach Mitternacht sonst der falsche Tag "heute".
 */
function heuteInBerlin() {
  const teile = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Europe/Berlin', year: 'numeric', month: '2-digit', day: '2-digit',
  }).formatToParts(new Date())
  const wert = typ => teile.find(p => p.type === typ)?.value
  return `${wert('year')}-${wert('month')}-${wert('day')}`
}

function lesen(key) {
  try { return localStorage.getItem(key) } catch { return null }
}

export default function Dashboard() {
  const { t, dir } = useLang()
  const tarif = useTarif()
  const app = istApp()
  const [zurueck] = useState(zahlungRueckkehr)
  const [cards, setCards] = useState([])
  const [kartenGeladen, setKartenGeladen] = useState(false)
  const [selectedCard, setSelectedCard] = useState(null)
  const [stats, setStats] = useState([])
  // Zahlen von heute: null = laedt, false = nicht verfuegbar.
  const [heute, setHeute] = useState(null)
  // Einrichtung: null = noch unbekannt, dann zeigt die Liste den Schritt nicht.
  const [zugaenge, setZugaenge] = useState(null)
  const [nachrichtenGesehen, setNachrichtenGesehen] = useState(() => lesen(NACHRICHTEN_GESEHEN) === 'true')
  // Standort-Pflicht: ohne hinterlegten Ladenort laeuft die Geo-Pruefung
  // ins Leere, deshalb sperrt das Backend irgendwann das Scannen.
  const [standort, setStandort] = useState(null)
  // Selbst angemeldete Laeden: Stand des Assistenten (null = unbekannt oder
  // aelteres Backend) und zwei Zusatzpunkte in der Einrichtungs-Liste.
  const [einrichtung, setEinrichtung] = useState(null)
  const [aushangErledigt, setAushangErledigt] = useState(() => lesen(AUSHANG_ERLEDIGT) === 'true')
  const navigate = useNavigate()
  const shop = JSON.parse(localStorage.getItem('shop') || '{}')
  const printStyle = `@media print { body * { visibility: hidden; } #print-qr, #print-qr * { visibility: visible; } #print-qr { position: fixed; top: 50%; left: 50%; transform: translate(-50%, -50%); text-align: center; } }`

  // Guthabenkarten holt man sich nicht ueber den QR-Code am Tresen, sondern
  // ueber einen Gutschein aus dem Scanner.
  const anmeldeKarten = cards.filter(c => c.type !== 'BALANCE')

  /** Kurzzeile je Karte in der Auswahl, je nach Typ. */
  function kartenMeta(card) {
    const typ = card.type ?? 'STAMP'
    if (typ === 'POINTS') return t('cards_type_points')
    if (typ === 'MEMBER') return t('cards_type_member')
    if (typ === 'PACKAGE') return paketText(t, card.rewardThreshold, card.paketEinheit)
    return `${t('cards_stamp_count', { n: card.rewardThreshold })} ${dirArrow(dir, 'forward')} ${card.rewardText}`
  }

  useEffect(() => {
    api.get('/api/shop/cards')
        .then(res => {
          const data = Array.isArray(res.data) ? res.data : []
          setCards(data)
          setSelectedCard(data.find(c => c.type !== 'BALANCE') || null)
          setKartenGeladen(true)
        })
        // Fehler: Schritt "Erste Karte" nicht zeigen - vielleicht gibt es sie.
        .catch(() => setCards([]))

    api.get('/api/shop/stats')
        .then(res => setStats(Array.isArray(res.data) ? res.data : []))
        .catch(() => setStats([]))

    // Heute aus dem 2-Wochen-Verlauf: Stempel und Praemien aus dem ScanLog,
    // neue Kunden aus den angelegten Kundenkarten.
    api.get('/api/shop/stats/summary')
        .then(res => {
          const tag = heuteInBerlin()
          const verlauf = Array.isArray(res.data?.history) ? res.data.history : []
          const neue = Array.isArray(res.data?.newCustomerHistory) ? res.data.newCustomerHistory : []
          const h = verlauf.find(d => d.date === tag)
          const n = neue.find(d => d.date === tag)
          if (!h && !n) { setHeute(false); return }
          setHeute({ stempel: h?.stamps ?? 0, praemien: h?.rewards ?? 0, neu: n?.count ?? 0 })
        })
        .catch(() => setHeute(false))

    api.get('/api/shop/staff-tokens')
        .then(res => setZugaenge(Array.isArray(res.data) ? res.data.length : null))
        .catch(() => setZugaenge(null))

    api.get('/api/shop/me')
        .then(res => setStandort(res.data))
        .catch(() => setStandort(null))

    // Assistent noch offen (nicht abgeschlossen): dorthin. Im Support-Zugang
    // nicht - der Betreiber bleibt auf dem Dashboard.
    api.get('/api/shop/me/einrichtung', STILL_BEI_FEHLER)
        .then(res => {
          if (assistentZeigen(res.data, supportAusToken(localStorage.getItem('token')))) navigate('/einrichtung', { replace: true })
          else setEinrichtung(res.data)
        })
        .catch(() => setEinrichtung(null))
  }, [navigate])

  function aushangAbhaken() {
    try { localStorage.setItem(AUSHANG_ERLEDIGT, 'true') } catch { /* nur Komfort */ }
    setAushangErledigt(true)
  }

  function nachrichtenAbhaken() {
    try { localStorage.setItem(NACHRICHTEN_GESEHEN, 'true') } catch { /* nur Komfort */ }
    setNachrichtenGesehen(true)
  }

  // Offene Einrichtungsschritte. Erledigte fallen raus; sind alle erledigt,
  // verschwindet die Liste ganz.
  const schritte = []
  if (kartenGeladen && cards.length === 0) {
    schritte.push({
      key: 'karte', titel: t('setup_card_title'), text: t('setup_card_text'),
      aktion: <Link to="/karten" style={styles.btnSchritt}>{t('setup_card_btn')}</Link>,
    })
  }
  if (zugaenge === 0) {
    schritte.push({
      key: 'scanner', titel: t('setup_scanner_title'), text: t('setup_scanner_text'),
      aktion: <Link to="/team" style={styles.btnSchritt}>{t('setup_scanner_btn')}</Link>,
    })
  }
  const zusatz = checkliste({ selbstAngemeldet: einrichtung?.selbstAngemeldet, aushangErledigt, statistik: stats })
  if (zusatz.includes('aushang') && anmeldeKarten.length > 0) {
    schritte.push({
      key: 'aushang', titel: t('setup_aushang_title'), text: t(aushangText(istApp())),
      aktion: (
          <span style={{ display: 'inline-flex', gap: 6, flexWrap: 'wrap' }}>
            {/* Website: runter zum QR-Code mit "Herunterladen" und "Drucken".
                In der App gibt es kein Druckfenster: dort den QR-Code teilen (wie im Karten-Bereich). */}
            {istApp()
              ? <button type="button" style={styles.btnSchritt} onClick={() => {
                  const k = selectedCard || anmeldeKarten[0]
                  teileVonUrl(`${baseUrl}/api/customer/card/${k.id}/qr-shop`, `qr-${k.name}.png`)
                      .catch(() => alert(t('common_error_generic')))
                  aushangAbhaken()
                }}>{t('app_qr_teilen')}</button>
              : <button type="button" style={styles.btnSchritt} onClick={() => document.getElementById('dash-qr')?.scrollIntoView({ block: 'center' })}>{t('setup_aushang_btn')}</button>}
            <button type="button" style={styles.btnSchrittLeise} onClick={aushangAbhaken}>{t('setup_aushang_erledigt')}</button>
          </span>
      ),
    })
  }
  if (zusatz.includes('test') && cards.length > 0) {
    schritte.push({
      key: 'test', titel: t('setup_test_title'), text: t('setup_test_text'),
      aktion: <Link to="/scanner" style={styles.btnSchritt}>{t('setup_test_btn')}</Link>,
    })
  }
  if (!nachrichtenGesehen) {
    schritte.push({
      key: 'nachrichten', titel: t('setup_msg_title'), text: t('dash_nachr_link'),
      aktion: <Link to="/nachrichten" style={styles.btnSchritt} onClick={nachrichtenAbhaken}>{t('dash_nachr_open')}</Link>,
    })
  }

  return (
      <div>
        {/* Mitteilungen von Stampit (z. B. geplante Wartung) ganz oben. */}
        <MitteilungBalken />
        <h1 style={styles.title}>{t('dash_welcome')}, {shop.name}!</h1>
        <p style={styles.subtitle}>{t('dash_subtitle')}</p>

        {/* Nur zeigen, wenn das Backend die Felder WIRKLICH liefert. Ein
            aelteres Backend kennt sie nicht - dann waere standortGesetzt
            undefined, der Banner erschiene bei jedem Laden, und aus dem
            fehlenden Datum wuerde "Invalid Date". */}
        {standort?.standortGesetzt === false && !standort.geoBefreit && (
            <div style={standort.scanGesperrt ? styles.warnHart : styles.warnWeich}>
              <div style={styles.warnTitel}>
                {t(standort.scanGesperrt ? 'dash_geo_blocked_title' : 'dash_geo_warn_title')}
              </div>
              <div style={styles.warnText}>
                {standort.scanGesperrt
                    ? t('dash_geo_blocked_text')
                    : t('dash_geo_warn_text', { datum: fristText(standort.standortFristBis) })}
              </div>
              <Link to="/profil" style={styles.warnBtn}>{t('dash_geo_cta')}</Link>
            </div>
        )}

        {/* Zurueck von der Bezahlseite. Bei "ok" kann die Bestaetigung von Stripe noch unterwegs sein. */}
        {!app && zurueck && (
            <div style={zurueck === 'ok' ? styles.testInfo : styles.warnWeich} role="status">
              <div style={{ ...styles.warnText, marginBottom: 0 }}>
                {t(zurueck === 'ok' ? 'zahlung_zurueck_ok' : 'zahlung_zurueck_abbruch')}
              </div>
            </div>
        )}

        {/* Konto loeschen beantragt: kein Preis, keine Zahlung - nur das Datum. */}
        {standort?.loeschungAm && (
            <div style={styles.warnHart} role="alert">
              <div style={styles.warnTitel}>{t('konto_loeschen_dash_title')}</div>
              <LoeschDatum loeschungAm={standort.loeschungAm} />
              {/* Bis zur Loeschung kommt der Laden an seine Daten (Data Act). */}
              <DatenExportLink t={t} />
            </div>
        )}

        {/* App: gesperrt (Testphase/Zahlung) - ohne Preis, ohne Weg zur Zahlung (Apple 3.1.1). */}
        {app && appKontoGesperrt(tarif) && !standort?.loeschungAm && (
            <div style={styles.warnHart} role="alert">
              <div style={styles.warnTitel}>{t('app_gesperrt_title')}</div>
              <div style={styles.warnText}>{t('app_gesperrt_text')}</div>
              <a href="mailto:info@stampit-app.de" style={styles.warnBtn}>info@stampit-app.de</a>
              <DatenExportLink t={t} />
            </div>
        )}

        {/* Abbuchung fehlgeschlagen oder Lastschrift beendet: Frist (rot), danach gesperrt. */}
        {!app && zahlungsHinweis(tarif) && (() => {
          const z = zahlungsHinweis(tarif)
          const titel = z.gesperrt ? t('zahlung_dash_gesperrt_title')
              : z.beendet ? t('zahlung_dash_beendet_title')
              : t('zahlung_dash_frist_title')
          const text = z.gesperrt ? t('zahlung_dash_gesperrt_text')
              : t(z.beendet ? 'zahlung_dash_beendet_text' : 'zahlung_dash_frist_text', { datum: datum(z.bis) })
          return (
              <div style={styles.warnHart} role="alert">
                <div style={styles.warnTitel}>{titel}</div>
                <div style={styles.warnText}>{text}</div>
                <Link to="/profil" style={styles.warnBtn}>{t('zahlung_dash_cta')}</Link>
                {z.gesperrt && <DatenExportLink t={t} />}
              </div>
          )
        })()}

        {/* Gratis-Monat: Resttage mit Preis; danach 7 Tage Schonfrist (rot), dann gesperrt.
            Direkt nach der Bezahlseite nicht: die Bestaetigung von Stripe kann noch unterwegs
            sein, "Zahlung einrichten" waere dann falsch. */}
        {!app && typeof standort?.testTage === 'number' && !zahlungsHinweis(tarif) && zurueck !== 'ok' && !standort?.loeschungAm
            // Lastschrift ist eingerichtet: nach dem Gratis-Monat wird abgebucht, nichts mehr zu mahnen.
            && zahlungAnsicht(tarif).modus !== 'LAEUFT' && (() => {
          const preis = preisZeile(tarif)
          // Kann der Laden die Lastschrift selbst einrichten, fuehrt der Hinweis dorthin.
          const selbst = zahlungAnsicht(tarif).modus === 'EINRICHTEN'
          // "Dein Gratis-Monat ist vorbei" nur bei Laeden, die einen hatten (gratisMonat vom Backend).
          const hinweis = testHinweis(standort, { selbst, preis })
          const titel = t(...hinweis.titel)
          const text = t(...hinweis.text)
          return (
              <div style={standort.testTage > 0 ? styles.testInfo : styles.warnHart}>
                <div style={styles.warnTitel}>{titel}</div>
                <div style={{ ...styles.warnText, marginBottom: selbst ? undefined : 0 }}>{text}</div>
                {selbst && <Link to="/profil" style={styles.warnBtn}>{t('test_zahlung_cta')}</Link>}
              </div>
          )
        })()}

        {/* Heute: das, was der Laden jeden Tag zuerst wissen will. */}
        {heute && (
            <section style={styles.heute} aria-label={t('dash_today_title')}>
              <h2 style={styles.heuteTitel}>{t('dash_today_title')}</h2>
              <div style={styles.heuteReihe}>
                <div style={styles.heuteWert}>
                  <span style={styles.heuteZahl}>{heute.stempel}</span>
                  <span style={styles.heuteLabel}>{t('dash_today_stamps')}</span>
                </div>
                <div style={styles.heuteWert}>
                  <span style={styles.heuteZahl}>{heute.praemien}</span>
                  <span style={styles.heuteLabel}>{t('dash_today_rewards')}</span>
                </div>
                <div style={styles.heuteWert}>
                  <span style={styles.heuteZahl}>{heute.neu}</span>
                  <span style={styles.heuteLabel}>{t('dash_today_new')}</span>
                </div>
              </div>
            </section>
        )}

        {schritte.length > 0 && (
            <section style={styles.einrichtung}>
              <div style={styles.einrichtungKopf}>
                <h2 style={styles.cardTitle}>{t('setup_title')}</h2>
                <span style={styles.einrichtungRest}>{t('setup_left', { n: schritte.length })}</span>
              </div>
              {schritte.map(st => (
                  <div key={st.key} style={styles.schritt}>
                    <span style={styles.schrittKreis} aria-hidden="true" />
                    <div style={styles.schrittText}>
                      <div style={styles.schrittTitel}>{st.titel}</div>
                      <div style={styles.schrittBeschreibung}>{st.text}</div>
                      {st.hinweis && <div style={styles.schrittHinweis}>{st.hinweis}</div>}
                    </div>
                    <div style={styles.schrittAktion}>{st.aktion}</div>
                  </div>
              ))}
            </section>
        )}

        {stats.length > 0 && (
            <div style={styles.statsGrid}>
              {stats.map(s => {
                // Kartentyp aus der Kartenliste: Mitglieds- und 10er-Karte
                // zaehlen Besuche statt Stempel und haben keine Praemien.
                const typ = cards.find(c => c.id === s.cardId)?.type ?? 'STAMP'
                const besuche = typ === 'MEMBER' || typ === 'PACKAGE'
                // Guthabenkarte: hier nur die Kunden, das Geld steht unten.
                const guthaben = typ === 'BALANCE'
                return (
                  <div key={s.cardId} style={styles.statCard}>
                    <div style={styles.statCardName}>{s.cardName}</div>
                    <div style={styles.statRow}>
                      <div style={styles.statItem}><div style={styles.statNumber}>{s.customerCount}</div><div style={styles.statLabel}>{t('dash_stat_customers')}</div></div>
                      {!guthaben && <div style={styles.statItem}><div style={styles.statNumber}>{s.totalStamps}</div><div style={styles.statLabel}>{t(besuche ? 'dash_stat_visits' : 'dash_stat_stamps')}</div></div>}
                      {!besuche && !guthaben && <div style={styles.statItem}><div style={styles.statNumber}>{s.totalRewards}</div><div style={styles.statLabel}>{t('dash_stat_rewards')}</div></div>}
                    </div>
                    {/* Wird der QR-Code benutzt? Aelteres Backend liefert die Zahlen nicht. */}
                    {typeof s.scans7d === 'number' && !guthaben && (
                        <div style={{ marginTop: 10, fontSize: 12, color: s.scans7d > 0 ? '#3C3489' : '#999', textAlign: 'center' }}>
                          {s.scans7d > 0
                              ? t('dash_stat_scans', { heute: s.scansToday, woche: s.scans7d })
                              : t('dash_stat_scans_none')}
                        </div>
                    )}
                  </div>
                )
              })}
            </div>
        )}

        {/* Guthabenkarte: was der Laden seinen Kunden noch schuldet */}
        <GuthabenSection />

        {/* Kundengruppen: Neu, Stammgast, Gelegentlich, wird ruhig, verloren */}
        <KundengruppenSection />

        {/* Filialen: Zahlen je Standort, nur bei mehr als einem Standort eine Tabelle */}
        <FilialenSection />

        {/* Zuletzt passiert: juengste Scans und neueste Kunden */}
        <AktivitaetSection />

        {anmeldeKarten.length > 0 && (
            <div style={styles.grid}>
              <div style={styles.card}>
                <h2 style={styles.cardTitle}>{t('dash_select_card')}</h2>
                <div style={styles.cardList}>
                  {anmeldeKarten.map(card => (
                      <div key={card.id} style={{ ...styles.cardItem, ...(selectedCard?.id === card.id ? styles.cardItemActive : {}) }} onClick={() => setSelectedCard(card)}>
                        <div style={styles.cardItemName}>{card.name}</div>
                        <div style={styles.cardItemMeta}>{kartenMeta(card)}</div>
                      </div>
                  ))}
                </div>
              </div>

              {selectedCard && (
                  <div style={styles.card} id="dash-qr">
                    <h2 style={styles.cardTitle}>{t('dash_qr_title')}</h2>
                    <p style={styles.hint}>{t('dash_qr_hint')}</p>
                    <div style={styles.qrContainer}>
                      <style>{printStyle}</style>
                      <div id="print-qr" style={{ textAlign: 'center' }}>
                        <img src={`${baseUrl}/api/customer/card/${selectedCard.id}/qr-shop`} alt="QR Code" style={styles.qrImage} />
                        <div style={{ marginTop: '12px', fontSize: '14px', color: '#333' }}>{selectedCard.name} · {shop.name}</div>
                      </div>
                    </div>
                    <div style={styles.btnRow}>
                      <button style={styles.btnPrimary} onClick={() => {
                        teileVonUrl(`${baseUrl}/api/customer/card/${selectedCard.id}/qr-shop`, `qr-${selectedCard.name}.png`)
                            .catch(() => alert(t('common_error_generic')))
                        aushangAbhaken()
                      }}>{istApp() ? t('app_qr_teilen') : t('dash_download_qr')}</button>
                      {/* Drucken: in der App ueber das Teilen-Blatt, window.print() geht dort nicht. */}
                      {!istApp() && <button style={styles.btnSecondary} onClick={() => { window.print(); aushangAbhaken() }}>{t('dash_print')}</button>}
                    </div>
                    <div style={styles.cardInfo}>
                      <div style={styles.cardInfoItem}><span style={styles.cardInfoLabel}>{t('dash_stamps_label')}</span><span style={styles.cardInfoValue}>{selectedCard.rewardThreshold}</span></div>
                      <div style={styles.cardInfoItem}><span style={styles.cardInfoLabel}>{t('dash_reward_label')}</span><span style={styles.cardInfoValue}>{selectedCard.rewardText}</span></div>
                    </div>
                  </div>
              )}
            </div>
        )}
      </div>
  )
}

/**
 * Link zu "Deine Daten" im Profil, in den Sperr-Hinweisen: auch gesperrt
 * und bis zur Loeschung kommt der Laden an seine Daten (Data Act). Im
 * Support-Zugang nicht - dort ist auch der Bereich im Profil ausgeblendet.
 */
function DatenExportLink({ t }) {
  if (supportAusToken(localStorage.getItem('token'))) return null
  return <Link to={`/profil#${DATEN_EXPORT_ANKER}`} style={styles.warnLink}>{t('daten_export_link')}</Link>
}

/** Eigene Komponente, damit nur ein Laden mit Loeschantrag danach fragt. */
function LoeschDatum({ loeschungAm }) {
  const offen = useLoeschOffen()
  return <LoeschungBeantragt loeschungAm={loeschungAm} offen={offen} style={{ ...styles.warnText, margin: '0 0 4px' }} />
}

const styles = {
  testInfo: { background: '#EEF2FF', border: '1.5px solid #C7CCF5', borderRadius: '12px', padding: '16px 18px', marginBottom: '20px' },
  warnWeich: { background: '#FFF7E6', border: '1.5px solid #E3B77E', borderRadius: '12px', padding: '16px 18px', marginBottom: '20px' },
  warnHart: { background: '#FDECEA', border: '1.5px solid #D98B7A', borderRadius: '12px', padding: '16px 18px', marginBottom: '20px' },
  warnTitel: { fontWeight: '700', fontSize: '15px', marginBottom: '4px', color: '#333' },
  warnText: { fontSize: '14px', color: '#555', marginBottom: '10px', lineHeight: '1.5' },
  warnBtn: { display: 'inline-block', background: '#3C3489', color: 'white', padding: '9px 16px', borderRadius: '9px', fontSize: '14px', fontWeight: '600', textDecoration: 'none' },
  warnLink: { display: 'block', marginTop: '10px', fontSize: '13px', color: '#3C3489', fontWeight: '600' },
  title: { fontSize: '26px', fontWeight: '700', margin: '0 0 4px', color: 'var(--sk-ink)' },
  subtitle: { fontSize: '14px', color: 'var(--sk-muted)', margin: '0 0 24px' },

  // Heute: einzige farbige Flaeche im Dashboard, damit der Blick dort landet.
  heute: { background: 'var(--sk-brand)', color: 'white', borderRadius: '16px', padding: '20px 24px 22px', marginBottom: '20px' },
  heuteTitel: { fontSize: '15px', fontWeight: '600', margin: '0 0 12px', opacity: 0.85 },
  heuteReihe: { display: 'flex', gap: '12px' },
  heuteWert: { flex: '1 1 0', minWidth: 0, display: 'flex', flexDirection: 'column', gap: '2px' },
  heuteZahl: { fontFamily: 'var(--sk-display)', fontSize: 'clamp(30px, 8vw, 40px)', fontWeight: '600', lineHeight: 1.05, fontVariantNumeric: 'tabular-nums' },
  heuteLabel: { fontSize: '13px', opacity: 0.8 },

  einrichtung: { background: 'white', borderRadius: '12px', padding: '20px 24px 8px', marginBottom: '24px', boxShadow: '0 2px 8px rgba(0,0,0,0.06)' },
  einrichtungKopf: { display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: '12px', marginBottom: '4px' },
  einrichtungRest: { fontSize: '13px', color: 'var(--sk-muted)' },
  schritt: { display: 'flex', alignItems: 'flex-start', gap: '14px', padding: '14px 0', borderTop: '1px solid var(--sk-line)', flexWrap: 'wrap' },
  schrittKreis: { width: '18px', height: '18px', borderRadius: '50%', border: '2px solid #C9C5E8', flexShrink: 0, marginTop: '2px' },
  schrittText: { flex: '1 1 240px', minWidth: 0 },
  schrittTitel: { fontSize: '15px', fontWeight: '600', color: 'var(--sk-ink)', marginBottom: '2px' },
  schrittBeschreibung: { fontSize: '13px', color: '#555', lineHeight: '1.5', maxWidth: '62ch' },
  schrittHinweis: { fontSize: '12px', color: '#888', lineHeight: '1.5', marginTop: '4px', maxWidth: '62ch' },
  schrittAktion: { flexShrink: 0, marginInlineStart: '32px' },
  btnSchritt: { display: 'inline-block', background: '#f0eeff', color: '#3C3489', border: 'none', padding: '8px 14px', borderRadius: '9px', fontSize: '13px', fontWeight: '600', textDecoration: 'none', cursor: 'pointer', whiteSpace: 'nowrap' },
  btnSchrittLeise: { display: 'inline-block', background: 'none', color: 'var(--sk-muted)', border: 'none', padding: '8px 6px', fontSize: '13px', cursor: 'pointer', whiteSpace: 'nowrap' },

  statsGrid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '16px', marginBottom: '28px' },
  statCard: { background: 'white', borderRadius: '12px', padding: '20px', boxShadow: '0 2px 8px rgba(0,0,0,0.06)' },
  statCardName: { fontSize: '15px', fontWeight: '600', color: '#1a1a1a', marginBottom: '16px' },
  statRow: { display: 'flex', gap: '16px' },
  statItem: { flex: 1, textAlign: 'center' },
  statNumber: { fontSize: '28px', fontWeight: '700', color: '#3C3489', fontFamily: 'var(--sk-display)' },
  statLabel: { fontSize: '12px', color: '#888', marginTop: '2px' },
  grid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '16px' },
  card: { background: 'white', borderRadius: '12px', padding: '24px', boxShadow: '0 2px 8px rgba(0,0,0,0.06)' },
  cardTitle: { fontSize: '16px', fontWeight: '600', margin: '0 0 8px', color: '#1a1a1a' },
  hint: { fontSize: '13px', color: '#888', margin: '0 0 16px', lineHeight: '1.5' },
  cardList: { display: 'flex', flexDirection: 'column', gap: '8px' },
  cardItem: { padding: '12px 14px', borderRadius: '10px', cursor: 'pointer', border: '1.5px solid #e0e0e0' },
  cardItemActive: { border: '1.5px solid #3C3489', background: '#f0eeff' },
  cardItemName: { fontSize: '14px', fontWeight: '600', color: '#1a1a1a' },
  cardItemMeta: { fontSize: '12px', color: '#888', marginTop: '2px' },
  qrContainer: { display: 'flex', flexDirection: 'column', alignItems: 'center', marginBottom: '16px' },
  qrImage: { width: '200px', height: '200px', borderRadius: '8px' },
  btnRow: { display: 'flex', gap: '10px', marginBottom: '16px' },
  btnPrimary: { background: '#3C3489', color: 'white', border: 'none', borderRadius: '10px', padding: '10px 16px', fontSize: '14px', fontWeight: '600', cursor: 'pointer', flex: 1 },
  btnSecondary: { background: '#f0eeff', color: '#3C3489', border: 'none', borderRadius: '10px', padding: '10px 16px', fontSize: '14px', fontWeight: '600', cursor: 'pointer', flex: 1 },
  cardInfo: { borderTop: '1px solid #f0f0f0', paddingTop: '16px' },
  cardInfoItem: { display: 'flex', justifyContent: 'space-between', padding: '6px 0', fontSize: '13px' },
  cardInfoLabel: { color: '#888' },
  cardInfoValue: { fontWeight: '500', color: '#1a1a1a' },
}
