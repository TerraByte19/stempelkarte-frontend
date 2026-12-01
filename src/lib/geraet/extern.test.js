import test from 'node:test'
import assert from 'node:assert/strict'
import { artDesLinks } from './extern.js'

test('http(s) im Browser, mailto/tel an das Telefon', () => {
  assert.equal(artDesLinks('https://www.stampit-app.de/impressum'), 'web')
  assert.equal(artDesLinks('http://x.de'), 'web')
  assert.equal(artDesLinks('mailto:info@stampit-app.de'), 'system')
  assert.equal(artDesLinks('tel:+4930123'), 'system')
})
