import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

// Nach einem Passwortwechsel antwortet der Server mit 403. api.js meldet dann ab;
// die Seite Karten darf dabei keinen unbehandelten Fehler in die Konsole werfen.
const quelle = readFileSync(new URL('./Karten.jsx', import.meta.url), 'utf8').replace(/\r\n/g, '\n')

test('Karten: Laden der Karten faengt Fehler selbst ab', () => {
  const fn = quelle.match(/async function loadCards\(\) \{[\s\S]*?\n {2}\}\n/)
  assert.ok(fn, 'loadCards gefunden')
  assert.match(fn[0], /try \{[\s\S]*api\.get\('\/api\/shop\/cards'\)[\s\S]*\} catch/)
  // ohne await aufgerufen: dann muss der Fehler drinnen bleiben
  assert.doesNotMatch(quelle, /await loadCards\(\)/)
})

test('Karten: /api/shop/me beim Start hat ein catch', () => {
  const start = quelle.match(/useEffect\(\(\)=>\{\n\s*loadCards\(\)\n\s*api\.get\('\/api\/shop\/me'\)[\s\S]*?\},\[\]\)/)
  assert.ok(start, 'Start-Effekt gefunden')
  assert.match(start[0], /\}\)\.catch\(\(\)=>\{\}\)/)
})
