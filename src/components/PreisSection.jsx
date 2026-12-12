import { useEffect, useRef, useState } from 'react'
import { useLang } from '../LangContext'
import { useTarif } from '../tarif'
import api from '../api'
import { preisZeile } from '../lib/preis'
import { datum, gratisMonatLaeuft, preisDerZahlweise, rechnungZeilen, zahlungAnsicht, zahlweisen, zeigtRechnungen } from '../lib/zahlung'

/**
 * Profil: was der Laden zahlt und wie. Gerechnet wird im Backend; solange
 * der Stand fehlt, steht hier nichts.
 *
 * Zahlung per SEPA-Lastschrift: Die IBAN tippt der Laden auf der Seite von
 * Stripe ein, nie hier. Diese Karte schickt ihn nur dorthin (Bezahlseite
 * oder Kundenportal) und zeigt, was das Backend meldet.
 */
export default function PreisSection() {
  const { t } = useLang()
  const stand = useTarif()
  const [wahl, setWahl] = useState('MONAT')
  const [laeuft, setLaeuft] = useState(false)
  const [fehler, setFehler] = useState('')
  // Anfrage an das Backend unterwegs: dann gibt Sichtbarwerden (Tab-Wechsel)
  // den Knopf nicht frei, sonst entstuenden zwei Bezahlseiten.
  const anfrage = useRef(false)
  // Zurueck von Stripe per Browser-Zurueck: die Seite kommt unveraendert aus
  // dem Zwischenspeicher, der Knopf waere sonst fuer immer gesperrt.
  // Auf dem iPhone oeffnet Stripe ausserhalb der installierten App; die App
  // bleibt stehen und wird nach dem Schliessen nur wieder sichtbar.
  useEffect(() => {
    const frei = e => { if (e.persisted && !anfrage.current) setLaeuft(false) }
    const sichtbar = () => { if (document.visibilityState === 'visible' && !anfrage.current) setLaeuft(false) }
    window.addEventListener('pageshow', frei)
    document.addEventListener('visibilitychange', sichtbar)
    return () => {
      window.removeEventListener('pageshow', frei)
      document.removeEventListener('visibilitychange', sichtbar)
    }
  }, [])
  const zeile = preisZeile(stand)
  if (!zeile) return null

  const ansicht = zahlungAnsicht(stand)
  const liste = zahlweisen(stand)
  // Laeuft die Lastschrift, zaehlt der Betrag der gewaehlten Zahlweise.
  const monat = (ansicht.modus === 'LAEUFT' && preisDerZahlweise(stand)) || zeile.betrag

  async function weiter(pfad, daten) {
    if (laeuft || anfrage.current) return
    anfrage.current = true
    setLaeuft(true)
    setFehler('')
    try {
      const { data } = await api.post(pfad, daten)
      anfrage.current = false
      // Weiter zu Stripe. Der Knopf bleibt gesperrt, bis die Seite wechselt.
      window.location.assign(data.url)
    } catch (e) {
      anfrage.current = false
      setFehler(e?.response?.data?.error || t('zahlung_fehler'))
      setLaeuft(false)
    }
  }

  return (
      <div style={s.card}>
        <h2 style={s.title}>{t('preis_title')}</h2>
        {monat ? (
            <>
              <div style={s.betrag}>{t('preis_monat', { betrag: monat })}</div>
              <div style={s.klein}>{t('preis_mwst')}</div>
            </>
        ) : (
            <>
              <p style={s.text}>{t('preis_anfrage')}</p>
              <a href="mailto:info@stampit-app.de" style={s.knopf}>{t('preis_anfrage_knopf')}</a>
            </>
        )}
        {zeile.art === 'FEST' && <p style={s.text}>{t('preis_fest')}</p>}
        {zeile.art === 'FILIALEN' && <p style={s.text}>{t('preis_filialen', { weitere: zeile.weitere })}</p>}

        {ansicht.modus === 'EINRICHTEN' && (
            <div style={s.zahlung}>
              <h3 style={s.unterTitel}>{t('zahlung_title')}</h3>
              <p style={{ ...s.text, marginTop: 0 }}>
                {t(ansicht.beendet ? 'zahlung_beendet_text' : 'zahlung_einrichten_text')}
                {!ansicht.beendet && gratisMonatLaeuft(stand) && ` ${t('zahlung_einrichten_gratis')}`}
              </p>
              <div role="radiogroup" aria-label={t('zahlung_weise')} style={s.wahlListe}>
                {liste.map(z => {
                  const aktiv = z.id === wahl
                  return (
                      <button key={z.id} type="button" role="radio" aria-checked={aktiv}
                              onClick={() => setWahl(z.id)}
                              style={{ ...s.wahl, ...(aktiv ? s.wahlAktiv : null) }}>
                        <span style={s.wahlName}>{t(`zahlung_weise_${z.id}`)}</span>
                        <span style={s.wahlPreis}>{t('preis_monat', { betrag: z.monat })}</span>
                        <span style={s.wahlKlein}>
                          {z.monate === 1 ? t('zahlung_abbuchung_MONAT') : t(`zahlung_abbuchung_${z.id}`, { summe: z.zeitraum })}
                        </span>
                      </button>
                  )
                })}
              </div>
              <button type="button" style={{ ...s.knopfGross, opacity: laeuft ? 0.6 : 1 }} disabled={laeuft}
                      onClick={() => weiter('/api/shop/zahlung/checkout', { zahlweise: wahl })}>
                {laeuft ? t('zahlung_laedt') : t('zahlung_einrichten')}
              </button>
              <p style={{ ...s.klein, marginTop: 10 }}>{t('zahlung_sicher')}</p>
            </div>
        )}

        {ansicht.modus === 'LAEUFT' && (
            <div style={s.zahlung}>
              <h3 style={s.unterTitel}>{t('zahlung_title')}</h3>
              <p style={{ ...s.text, marginTop: 0 }}>
                <span style={s.ok}>{t('zahlung_laeuft')}</span>
                {ansicht.zahlweise ? ` ${t(`zahlung_weise_${ansicht.zahlweise}`)}.` : ''}
                {' '}
                {ansicht.gekuendigt ? t('zahlung_gekuendigt')
                    : ansicht.naechste ? t('zahlung_naechste', { datum: datum(ansicht.naechste) }) : ''}
              </p>
              <button type="button" style={{ ...s.knopfLeise, opacity: laeuft ? 0.6 : 1 }} disabled={laeuft}
                      onClick={() => weiter('/api/shop/zahlung/portal')}>
                {laeuft ? t('zahlung_laedt') : t('zahlung_verwalten')}
              </button>
              <p style={{ ...s.klein, marginTop: 10 }}>{t('zahlung_verwalten_text')}</p>
            </div>
        )}

        {ansicht.modus === 'FEHLER' && (
            <div style={{ ...s.zahlung, ...s.warn }} role="alert">
              <h3 style={{ ...s.unterTitel, color: '#8A2B1A' }}>{t('zahlung_fehlgeschlagen_title')}</h3>
              <p style={{ ...s.text, margin: '0 0 12px', color: '#5A2A20' }}>
                {ansicht.gesperrt ? t('zahlung_fehlgeschlagen_gesperrt')
                    : ansicht.gesperrtAb ? t('zahlung_fehlgeschlagen_text', { datum: datum(ansicht.gesperrtAb) })
                    : t('zahlung_fehlgeschlagen_ohne')}
              </p>
              <button type="button" style={{ ...s.knopfGross, opacity: laeuft ? 0.6 : 1 }} disabled={laeuft}
                      onClick={() => weiter('/api/shop/zahlung/portal')}>
                {laeuft ? t('zahlung_laedt') : t('zahlung_pruefen')}
              </button>
            </div>
        )}

        {ansicht.modus === 'KONTAKT' && (
            <div style={{ ...s.zahlung, ...s.warn }} role="alert">
              <h3 style={{ ...s.unterTitel, color: '#8A2B1A' }}>{t('zahlung_kontakt_title')}</h3>
              <p style={{ ...s.text, margin: '0 0 12px', color: '#5A2A20' }}>{t('zahlung_kontakt_text')}</p>
              <a href="mailto:info@stampit-app.de" style={{ ...s.knopf, marginTop: 0 }}>{t('preis_anfrage_knopf')}</a>
            </div>
        )}

        {/* Neu laden, wenn sich der Status aendert (z. B. nach der Rueckkehr von Stripe). */}
        {zeigtRechnungen(stand) && <Rechnungen key={stand.zahlungStatus} t={t} />}

        {fehler && <p style={s.fehler} role="alert">{fehler}</p>}
      </div>
  )
}

/**
 * Die letzten Rechnungen von Stripe (GET /api/shop/zahlung/rechnungen).
 * Unauffaellig: ohne Rechnungen steht hier nichts.
 */
function Rechnungen({ t }) {
  // null = laedt
  const [liste, setListe] = useState(null)
  const [fehler, setFehler] = useState(false)
  useEffect(() => {
    let aktiv = true
    api.get('/api/shop/zahlung/rechnungen')
        .then(r => { if (aktiv) setListe(rechnungZeilen(r.data)) })
        .catch(() => { if (aktiv) setFehler(true) })
    return () => { aktiv = false }
  }, [])

  if (!fehler && liste && liste.length === 0) return null
  return (
      <div style={s.zahlung}>
        <h3 style={s.unterTitel}>{t('zahlung_rechnungen')}</h3>
        {fehler ? <p style={s.klein}>{t('zahlung_rechnungen_fehler')}</p>
            : !liste ? <p style={s.klein}>{t('zahlung_rechnungen_laedt')}</p>
            : (
                <ul style={s.rechnungsListe}>
                  {liste.map(r => (
                      <li key={r.key} style={s.rechnung}>
                        <span style={s.rechnungDatum}>{r.datum}</span>
                        <span style={s.rechnungBetrag}>{r.betrag}</span>
                        {r.status && (
                            <span style={{ ...s.rechnungStatus, ...(STATUS_FARBE[r.status] || null) }}>
                              {t(`zahlung_rechnung_${r.status}`)}
                            </span>
                        )}
                        {r.pdf && (
                            <a href={r.pdf} target="_blank" rel="noopener noreferrer" style={s.rechnungPdf}
                               aria-label={`${t('zahlung_rechnung_pdf')} ${r.nummer || r.datum}`}>
                              {t('zahlung_rechnung_pdf')}
                            </a>
                        )}
                      </li>
                  ))}
                </ul>
            )}
      </div>
  )
}

const STATUS_FARBE = {
  BEZAHLT: { background: '#E8F3E8', color: '#2C5F2E' },
  OFFEN: { background: '#FFF4E0', color: '#8A5A00' },
  FEHLGESCHLAGEN: { background: '#FDECEA', color: '#8A2B1A' },
  STORNIERT: { background: '#F1F1F1', color: '#666' },
}

const s = {
  card: { background: 'white', borderRadius: 12, padding: 20, marginBottom: 16, boxShadow: '0 2px 8px rgba(0,0,0,0.06)' },
  title: { fontSize: 16, fontWeight: 600, margin: '0 0 8px', color: '#1a1a1a' },
  betrag: { fontSize: 24, fontWeight: 700, color: '#1a1a1a' },
  klein: { fontSize: 13, color: '#666', marginTop: 2, marginBottom: 0, lineHeight: 1.45 },
  text: { fontSize: 14, color: '#666', margin: '10px 0 0', lineHeight: 1.5 },
  knopf: { display: 'inline-block', marginTop: 10, padding: '8px 16px', borderRadius: 8, background: '#3C3489', color: 'white', fontSize: 14, fontWeight: 600, textDecoration: 'none' },
  zahlung: { marginTop: 18, paddingTop: 16, borderTop: '1px solid #ECEBF5' },
  warn: { background: '#FDECEA', border: '1.5px solid #D98B7A', borderRadius: 12, padding: 16 },
  unterTitel: { fontSize: 15, fontWeight: 600, margin: '0 0 6px', color: '#1a1a1a' },
  wahlListe: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 10, margin: '12px 0 14px' },
  wahl: {
    display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 2, textAlign: 'start',
    padding: '12px 14px', borderRadius: 12, border: '1.5px solid #DDD9EE', background: 'white',
    cursor: 'pointer', fontFamily: 'inherit', color: '#1a1a1a',
  },
  wahlAktiv: { borderColor: '#3C3489', background: '#F3F1FF', boxShadow: '0 0 0 1px #3C3489' },
  wahlName: { fontSize: 13, fontWeight: 600, color: '#3C3489' },
  wahlPreis: { fontSize: 17, fontWeight: 700 },
  wahlKlein: { fontSize: 12.5, color: '#666', lineHeight: 1.4 },
  knopfGross: { display: 'inline-block', padding: '11px 20px', borderRadius: 10, border: 0, background: '#3C3489', color: 'white', fontSize: 15, fontWeight: 600, fontFamily: 'inherit', cursor: 'pointer' },
  knopfLeise: { display: 'inline-block', marginTop: 4, padding: '9px 16px', borderRadius: 10, border: '1.5px solid #3C3489', background: 'white', color: '#3C3489', fontSize: 14, fontWeight: 600, fontFamily: 'inherit', cursor: 'pointer' },
  ok: { color: '#2C5F2E', fontWeight: 600 },
  fehler: { fontSize: 14, color: '#c5221f', margin: '12px 0 0' },
  rechnungsListe: { listStyle: 'none', padding: 0, margin: '6px 0 0' },
  rechnung: { display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap', padding: '8px 0', borderTop: '1px solid #F1F0F7', fontSize: 14, color: '#1a1a1a' },
  rechnungDatum: { minWidth: 86, color: '#666', fontVariantNumeric: 'tabular-nums' },
  rechnungBetrag: { fontWeight: 600, fontVariantNumeric: 'tabular-nums' },
  rechnungStatus: { fontSize: 12, fontWeight: 600, padding: '2px 8px', borderRadius: 999 },
  rechnungPdf: { marginInlineStart: 'auto', color: '#3C3489', fontWeight: 600, textDecoration: 'none' },
}
