import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { ANGEBOTENE_KARTENARTEN, wirdAngeboten } from './kartenarten.js'
import { translations } from '../i18n.js'

test('Karte ohne Typ (aelteres Backend) gilt als Stempelkarte', () => {
  assert.equal(wirdAngeboten(undefined), ANGEBOTENE_KARTENARTEN.includes('STAMP'))
  assert.equal(wirdAngeboten('POINTS'), ANGEBOTENE_KARTENARTEN.includes('POINTS'))
})

// Solange es nur Stempelkarten neu gibt, darf die Website nichts anderes
// versprechen. lp_proof_* bleibt aussen vor: das ist eine Marktzahl.
test('Preisliste und Branchenseiten werben nur mit Stempelkarten', { skip: ANGEBOTENE_KARTENARTEN.length > 1 }, () => {
  const andere = /punktekart|punkte-|mitglied|10er|points|membership|10-visit|puan|üyelik|10.luk|نقاط|عضوية|10 زيارات/i
  const treffer = []
  for (const [lang, texte] of Object.entries(translations)) {
    for (const [key, wert] of Object.entries(texte)) {
      if (key.startsWith('lp_price_') && andere.test(wert)) treffer.push(`${lang}.${key}`)
    }
  }
  const branchen = readFileSync(new URL('../pages/Landing/branchen.json', import.meta.url), 'utf8')
  branchen.split('\n').forEach((zeile, i) => { if (andere.test(zeile)) treffer.push(`branchen.json:${i + 1}`) })
  assert.deepEqual(treffer, [])
})
