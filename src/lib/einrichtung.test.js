import test from 'node:test'
import assert from 'node:assert/strict'
import { tokenAusLink } from './einrichtung.js'

test('Link mit token und label', () => {
  assert.deepEqual(tokenAusLink('?token=abc12345&label=Kasse%201'), { token: 'abc12345', label: 'Kasse 1' })
})

test('ohne label: Scanner', () => {
  assert.deepEqual(tokenAusLink('?token=abc12345'), { token: 'abc12345', label: 'Scanner' })
})

test('kein oder zu kurzer token: null', () => {
  assert.equal(tokenAusLink(''), null)
  assert.equal(tokenAusLink('?label=x'), null)
  assert.equal(tokenAusLink('?token=kurz'), null)
})

test('Leerzeichen um den token zaehlen nicht', () => {
  assert.equal(tokenAusLink('?token=%20abc12345%20').token, 'abc12345')
})
