import { test } from 'node:test'
import assert from 'node:assert/strict'
import { ladeMitWiederholung, neuLadenErlaubt, vorladen, NEU_LADEN_SCHLUESSEL, NEU_LADEN_SPERRE_MS } from './nachladen.js'

function speicher(start = {}) {
  const daten = { ...start }
  return {
    getItem: k => (k in daten ? daten[k] : null),
    setItem: (k, v) => { daten[k] = String(v) },
    daten,
  }
}

function umgebung({ online = true, erreichbar = true, jetzt = 1_000_000, ablage = speicher() } = {}) {
  const u = {
    istOnline: online,
    neuGeladen: 0,
    gewartet: 0,
    istErreichbar: erreichbar,
    online: () => u.istOnline,
    erreichbar: async () => u.istErreichbar,
    warteAufNetz: async () => { u.gewartet++; u.istOnline = true; u.istErreichbar = true },
    neuLaden: () => { u.neuGeladen++ },
    meldungen: [],
    meldeWarten: an => { u.meldungen.push(an) },
    speicher: ablage,
    jetzt: () => jetzt,
  }
  return u
}

const hangt = p => Promise.race([p.then(() => 'fertig', () => 'fehler'), new Promise(r => setTimeout(() => r('haengt'), 20))])

test('klappt der Import, passiert sonst nichts', async () => {
  const u = umgebung()
  assert.equal(await ladeMitWiederholung(async () => 'modul', u), 'modul')
  assert.equal(u.neuGeladen, 0)
})

test('offline: wartet auf Netz und versucht es noch einmal', async () => {
  const u = umgebung({ online: false })
  let versuche = 0
  const importer = async () => { versuche++; if (versuche === 1) throw new Error('netz'); return 'modul' }
  assert.equal(await ladeMitWiederholung(importer, u), 'modul')
  assert.equal(u.gewartet, 1)
  assert.equal(u.neuGeladen, 0)
  // Hinweis an, dann wieder aus
  assert.deepEqual(u.meldungen, [true, false])
})

test('offline und der zweite Versuch scheitert auch: einmal neu laden', async () => {
  const u = umgebung({ online: false })
  const p = ladeMitWiederholung(async () => { throw new Error('gemerkt') }, u)
  assert.equal(await hangt(p), 'haengt')
  assert.equal(u.neuGeladen, 1)
})

test('online gescheitert (alter Deploy): neu laden, Ladeanzeige bleibt', async () => {
  const u = umgebung()
  const p = ladeMitWiederholung(async () => { throw new Error('404') }, u)
  assert.equal(await hangt(p), 'haengt')
  assert.equal(u.neuGeladen, 1)
  assert.equal(u.gewartet, 0)
})

test('online gemeldet, aber Website antwortet nicht (WLAN ohne Internet): warten statt neu laden', async () => {
  const u = umgebung({ erreichbar: false })
  let versuche = 0
  const importer = async () => { versuche++; if (versuche === 1) throw new Error('netz'); return 'modul' }
  assert.equal(await ladeMitWiederholung(importer, u), 'modul')
  assert.equal(u.gewartet, 1)
  assert.equal(u.neuGeladen, 0)
})

test('gerade erst neu geladen: keine Schleife, der Fehler geht weiter', async () => {
  const jetzt = 5_000_000
  const ablage = speicher({ [NEU_LADEN_SCHLUESSEL]: String(jetzt - 1000) })
  const u = umgebung({ jetzt, ablage })
  await assert.rejects(ladeMitWiederholung(async () => { throw new Error('fehlt wirklich') }, u), /fehlt wirklich/)
  assert.equal(u.neuGeladen, 0)
})

test('neuLadenErlaubt: nach Ablauf der Sperre wieder erlaubt', () => {
  const ablage = speicher()
  assert.equal(neuLadenErlaubt(ablage, 100_000), true)
  assert.equal(neuLadenErlaubt(ablage, 100_000 + 10), false)
  assert.equal(neuLadenErlaubt(ablage, 100_000 + NEU_LADEN_SPERRE_MS + 1), true)
})

test('neuLadenErlaubt: ohne Speicher (privater Modus) trotzdem einmal erlaubt', () => {
  const kaputt = { getItem: () => { throw new Error('x') }, setItem: () => { throw new Error('x') } }
  assert.equal(neuLadenErlaubt(kaputt, 1), true)
  assert.equal(neuLadenErlaubt(null, 1), true)
})

test('vorladen schluckt Fehler', async () => {
  let gerufen = 0
  vorladen([async () => { gerufen++; throw new Error('offline') }, () => { gerufen++; throw new Error('sync') }])
  await new Promise(r => setTimeout(r, 5))
  assert.equal(gerufen, 2)
})

test('neuLadenErlaubt: ohne nutzbaren Speicher nie (sonst Endlosschleife)', () => {
  assert.equal(neuLadenErlaubt(null, 100_000), false)
  assert.equal(neuLadenErlaubt({ getItem: () => null, setItem: () => { throw new Error('voll') } }, 100_000), false)
})
