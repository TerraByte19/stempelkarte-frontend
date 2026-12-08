import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { GESCHLOSSEN_KEY, MITTEILUNGEN_FILIALE, MITTEILUNGEN_LADEN, alsInstant, geschlosseneLesen, mitteilungenAusAntwort, offene, schliessen, zeitraumStatus } from './mitteilungen.js'

/** localStorage-Ersatz fuer node. */
function speicher(start = {}) {
  const daten = { ...start }
  return {
    daten,
    getItem: k => (k in daten ? daten[k] : null),
    setItem: (k, v) => { daten[k] = String(v) },
  }
}

test('Antwort absichern: kaputte Eintraege fallen raus, Art nur WARTUNG oder INFO', () => {
  const liste = mitteilungenAusAntwort({
    mitteilungen: [
      { id: 'LM-1', text: 'Wartung', art: 'WARTUNG', sichtbarBis: '2026-12-11T10:00:00Z' },
      { id: 'LM-2', text: 'Info', art: 'QUATSCH' },
      { id: 'LM-3', text: '   ' },
      { text: 'ohne id' },
      null,
    ],
  })
  assert.deepEqual(liste, [
    { id: 'LM-1', text: 'Wartung', art: 'WARTUNG', sichtbarBis: '2026-12-11T10:00:00Z' },
    { id: 'LM-2', text: 'Info', art: 'INFO', sichtbarBis: null },
  ])
  assert.deepEqual(mitteilungenAusAntwort(undefined), [])
  assert.deepEqual(mitteilungenAusAntwort({ mitteilungen: 'kaputt' }), [])
})

const JETZT = new Date('2026-12-05T12:00:00Z')

test('geschlossen bleibt geschlossen - pro Mitteilung', () => {
  const sp = speicher()
  const liste = [
    { id: 'LM-1', text: 'a', art: 'INFO', sichtbarBis: '2026-12-10T00:00:00Z' },
    { id: 'LM-2', text: 'b', art: 'WARTUNG', sichtbarBis: '2026-12-10T00:00:00Z' },
  ]
  const zu = schliessen(sp, liste[0], JETZT)
  assert.deepEqual(offene(liste, zu).map(m => m.id), ['LM-2'])
  // Nach dem Neuladen aus dem Speicher gelesen:
  assert.deepEqual(offene(liste, geschlosseneLesen(sp)).map(m => m.id), ['LM-2'])
})

test('Aufraeumen: nur Abgelaufenes fliegt raus, nicht die Mitteilungen eines anderen Ladens', () => {
  // LM-fremd gehoert einem anderen Laden, der vorher an diesem Geraet
  // eingeloggt war - der Server liefert sie uns nicht, sie laeuft aber noch.
  const sp = speicher({ [GESCHLOSSEN_KEY]: JSON.stringify({
    'LM-alt': '2026-12-01T00:00:00Z',
    'LM-fremd': '2026-12-20T00:00:00Z',
    'LM-ohne': null,
  }) })
  const neu = schliessen(sp, { id: 'LM-2', sichtbarBis: '2026-12-09T00:00:00Z' }, JETZT)
  assert.deepEqual(neu, {
    'LM-fremd': '2026-12-20T00:00:00Z',
    'LM-ohne': null,
    'LM-2': '2026-12-09T00:00:00Z',
  })
  assert.deepEqual(geschlosseneLesen(sp), neu)
})

test('kaputter oder fehlender Speicher = nichts geschlossen, kein Absturz', () => {
  assert.deepEqual(geschlosseneLesen(speicher({ [GESCHLOSSEN_KEY]: '{kaputt' })), {})
  assert.deepEqual(geschlosseneLesen(speicher({ [GESCHLOSSEN_KEY]: '["LM-1"]' })), {})
  assert.deepEqual(geschlosseneLesen(null), {})
  const voll = { getItem: () => null, setItem: () => { throw new Error('QuotaExceeded') } }
  assert.deepEqual(schliessen(voll, { id: 'LM-1', sichtbarBis: null }, JETZT), { 'LM-1': null })
})

test('der Balken setzt den Text nie als HTML (XSS)', () => {
  // Der Text kommt vom Admin und wird 1:1 ausgeliefert. Sicher ist er nur,
  // solange React ihn als Text setzt.
  const quelle = readFileSync(new URL('../components/MitteilungBalken.jsx', import.meta.url), 'utf8')
  assert.ok(!quelle.includes('dangerouslySetInnerHTML'), 'MitteilungBalken nutzt dangerouslySetInnerHTML')
  assert.ok(!quelle.includes('innerHTML'), 'MitteilungBalken nutzt innerHTML')
  assert.ok(quelle.includes('{m.text}'), 'Text wird nicht als React-Kind gesetzt')
  const admin = readFileSync(new URL('../components/AdminMitteilungen.jsx', import.meta.url), 'utf8')
  assert.ok(!admin.includes('dangerouslySetInnerHTML'), 'AdminMitteilungen nutzt dangerouslySetInnerHTML')
})

test('Filial-Layout zeigt den Balken mit dem Filial-Endpunkt', () => {
  assert.equal(MITTEILUNGEN_LADEN, '/api/shop/mitteilungen')
  assert.equal(MITTEILUNGEN_FILIALE, '/api/filiale/mitteilungen')
  const layout = readFileSync(new URL('../components/FilialeLayout.jsx', import.meta.url), 'utf8')
  assert.ok(layout.includes('<MitteilungBalken pfad={MITTEILUNGEN_FILIALE} />'), 'FilialeLayout ohne Balken')
  // Das Unterkonto kommt an /api/shop nicht heran: der Standard-Pfad wuerde nur 403 liefern.
  assert.ok(!layout.includes('<MitteilungBalken />'), 'FilialeLayout ruft den Laden-Endpunkt')
})

test('der Balken loggt bei Fehlern nicht aus', () => {
  const quelle = readFileSync(new URL('../components/MitteilungBalken.jsx', import.meta.url), 'utf8')
  assert.ok(quelle.includes('api.get(pfad, STILL_BEI_FEHLER)'), 'Balken-Anfrage ist nicht still')
  assert.ok(quelle.includes('.catch('), 'Balken faengt Fehler nicht ab')
})

test('Admin: datetime-local gilt als Berliner Zeit, Sommer wie Winter', () => {
  assert.equal(alsInstant(''), null)
  assert.equal(alsInstant('kaputt'), null)
  assert.equal(alsInstant('2026-13-01T10:00'), null)
  assert.equal(alsInstant('2026-02-30T10:00'), null)
  // Winter: Berlin = UTC+1
  assert.equal(alsInstant('2026-12-10T22:00'), '2026-12-10T21:00:00.000Z')
  // Sommer: Berlin = UTC+2
  assert.equal(alsInstant('2026-07-10T22:00'), '2026-07-10T20:00:00.000Z')
  // Tag der Umstellung (29.03.2026, 2 Uhr -> 3 Uhr): kurz davor und danach.
  assert.equal(alsInstant('2026-03-29T01:30'), '2026-03-29T00:30:00.000Z')
  assert.equal(alsInstant('2026-03-29T03:30'), '2026-03-29T01:30:00.000Z')
  // Zurueck am 25.10.2026
  assert.equal(alsInstant('2026-10-25T04:00'), '2026-10-25T03:00:00.000Z')
})

test('Admin: Status geplant, aktiv, vorbei', () => {
  const m = { sichtbarVon: '2026-12-10T10:00:00Z', sichtbarBis: '2026-12-11T10:00:00Z' }
  assert.equal(zeitraumStatus(m, new Date('2026-12-09T10:00:00Z')), 'GEPLANT')
  assert.equal(zeitraumStatus(m, new Date('2026-12-10T10:00:00Z')), 'AKTIV')
  assert.equal(zeitraumStatus(m, new Date('2026-12-11T10:00:00Z')), 'VORBEI')
  assert.equal(zeitraumStatus({}, new Date()), 'VORBEI')
})
