import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { GESCHLOSSEN_KEY, alsInstant, geschlosseneLesen, mitteilungenAusAntwort, offene, schliessen, zeitraumStatus } from './mitteilungen.js'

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
      { id: 'LM-1', text: 'Wartung', art: 'WARTUNG' },
      { id: 'LM-2', text: 'Info', art: 'QUATSCH' },
      { id: 'LM-3', text: '   ' },
      { text: 'ohne id' },
      null,
    ],
  })
  assert.deepEqual(liste, [
    { id: 'LM-1', text: 'Wartung', art: 'WARTUNG' },
    { id: 'LM-2', text: 'Info', art: 'INFO' },
  ])
  assert.deepEqual(mitteilungenAusAntwort(undefined), [])
  assert.deepEqual(mitteilungenAusAntwort({ mitteilungen: 'kaputt' }), [])
})

test('geschlossen bleibt geschlossen - pro Mitteilung', () => {
  const sp = speicher()
  const liste = [{ id: 'LM-1', text: 'a', art: 'INFO' }, { id: 'LM-2', text: 'b', art: 'WARTUNG' }]
  const zu = schliessen(sp, 'LM-1', liste)
  assert.deepEqual(offene(liste, zu).map(m => m.id), ['LM-2'])
  // Nach dem Neuladen aus dem Speicher gelesen:
  assert.deepEqual(offene(liste, geschlosseneLesen(sp)).map(m => m.id), ['LM-2'])
})

test('abgelaufene IDs fallen beim naechsten Schliessen aus dem Speicher', () => {
  const sp = speicher({ [GESCHLOSSEN_KEY]: JSON.stringify(['LM-alt', 'LM-1']) })
  const neu = schliessen(sp, 'LM-2', [{ id: 'LM-1' }, { id: 'LM-2' }])
  assert.deepEqual(neu, ['LM-1', 'LM-2'])
})

test('kaputter oder fehlender Speicher = nichts geschlossen, kein Absturz', () => {
  assert.deepEqual(geschlosseneLesen(speicher({ [GESCHLOSSEN_KEY]: '{kaputt' })), [])
  assert.deepEqual(geschlosseneLesen(null), [])
  const voll = { getItem: () => null, setItem: () => { throw new Error('QuotaExceeded') } }
  assert.deepEqual(schliessen(voll, 'LM-1', [{ id: 'LM-1' }]), ['LM-1'])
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

test('Admin: datetime-local wird ISO, leer bleibt leer', () => {
  assert.equal(alsInstant(''), null)
  assert.equal(alsInstant('kaputt'), null)
  const iso = alsInstant('2026-12-10T22:00')
  assert.equal(new Date(iso).getTime(), new Date('2026-12-10T22:00').getTime())
  assert.ok(iso.endsWith('Z'))
})

test('Admin: Status geplant, aktiv, vorbei', () => {
  const m = { sichtbarVon: '2026-12-10T10:00:00Z', sichtbarBis: '2026-12-11T10:00:00Z' }
  assert.equal(zeitraumStatus(m, new Date('2026-12-09T10:00:00Z')), 'GEPLANT')
  assert.equal(zeitraumStatus(m, new Date('2026-12-10T10:00:00Z')), 'AKTIV')
  assert.equal(zeitraumStatus(m, new Date('2026-12-11T10:00:00Z')), 'VORBEI')
  assert.equal(zeitraumStatus({}, new Date()), 'VORBEI')
})
