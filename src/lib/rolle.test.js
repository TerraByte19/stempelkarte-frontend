import { test } from 'node:test'
import assert from 'node:assert/strict'
import { rolleAusToken, kontoAusToken, istFiliale, FILIALE_SEITEN, zeitraum, tokenAbgelaufen } from './rolle.js'

function token(payload) {
  const b64 = o => Buffer.from(JSON.stringify(o)).toString('base64url')
  return `${b64({ alg: 'HS256' })}.${b64(payload)}.unterschrift`
}

test('Unterkonto wird am Token erkannt', () => {
  assert.equal(rolleAusToken(token({ sub: 'FZ-1', role: 'FILIALE', shop: 'SHOP-1', ver: 0 })), 'FILIALE')
  assert.equal(istFiliale(token({ sub: 'FZ-1', role: 'FILIALE' })), true)
})

test('Inhaber und Support-Zugang sind kein Unterkonto', () => {
  assert.equal(rolleAusToken(token({ sub: 'SHOP-1', role: 'SHOP' })), 'SHOP')
  assert.equal(istFiliale(token({ sub: 'SHOP-1', role: 'SHOP', support: true })), false)
})

test('kaputter, fehlender oder fremder Token ist niemand', () => {
  for (const t of [null, undefined, '', 'abc', 'a.b', 'a.b.c', token({ sub: 'x' }), token({ role: 'ADMIN' })]) {
    assert.equal(rolleAusToken(t), null)
    assert.equal(istFiliale(t), false)
  }
})

test('Konto: Rolle und Kennung, unabhaengig vom Rest des Tokens', () => {
  assert.equal(kontoAusToken(token({ sub: 'S-1', role: 'SHOP', iat: 1 })), 'SHOP:S-1')
  assert.equal(kontoAusToken(token({ sub: 'S-1', role: 'SHOP', support: true })), 'SHOP:S-1')
  assert.equal(kontoAusToken(token({ sub: 'FZ-1', role: 'FILIALE', shop: 'S-1' })), 'FILIALE:FZ-1')
  for (const t of [null, 'a.b.c', token({ role: 'SHOP' }), token({ sub: 'admin', role: 'ADMIN' })]) assert.equal(kontoAusToken(t), null)
})

test('Menue des Unterkontos: nur Scanner, Statistik, Geraete, Korrektur', () => {
  assert.deepEqual(FILIALE_SEITEN.map(s => s.to), ['/scanner', '/', '/geraete', '/korrektur'])
  const verboten = ['/karten', '/kunden', '/nachrichten', '/team', '/profil', '/statistik']
  for (const s of FILIALE_SEITEN) assert.ok(!verboten.includes(s.to), s.to)
})

test('Zeitraum: beide Tage zaehlen mit', () => {
  const heute = new Date(2026, 10, 22)   // 22.11.2026 Ortszeit
  assert.deepEqual(zeitraum(1, heute), { von: '2026-11-22', bis: '2026-11-22' })
  assert.deepEqual(zeitraum(7, heute), { von: '2026-11-16', bis: '2026-11-22' })
  assert.deepEqual(zeitraum(30, heute), { von: '2026-10-24', bis: '2026-11-22' })
  assert.deepEqual(zeitraum(0, heute), { von: '2026-11-22', bis: '2026-11-22' })
})

test('abgelaufenes oder kaputtes Token gilt als abgemeldet', () => {
  const jetzt = 1_800_000_000_000
  assert.equal(tokenAbgelaufen(token({ role: 'SHOP', exp: jetzt / 1000 + 60 }), jetzt), false)
  assert.equal(tokenAbgelaufen(token({ role: 'SHOP', exp: jetzt / 1000 - 1 }), jetzt), true)
  assert.equal(tokenAbgelaufen(token({ role: 'SHOP' }), jetzt), false)
  assert.equal(tokenAbgelaufen('kaputt', jetzt), true)
  assert.equal(tokenAbgelaufen(null, jetzt), true)
  assert.equal(tokenAbgelaufen('undefined', jetzt), true)
})
