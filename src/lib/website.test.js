import test from 'node:test'
import assert from 'node:assert/strict'
import { einrichtungsLink, websiteUrl } from './website.js'

test('Website ohne VITE_WEBSITE_URL: Adresse der Seite (wie bisher)', () => {
  assert.equal(websiteUrl('', 'https://www.stampit-app.de'), 'https://www.stampit-app.de')
  assert.equal(websiteUrl('', 'http://localhost:5173'), 'http://localhost:5173')
})

test('mit VITE_WEBSITE_URL: feste Adresse, auch in der App', () => {
  assert.equal(websiteUrl('https://www.stampit-app.de/', 'capacitor://localhost'), 'https://www.stampit-app.de')
})

test('App ohne VITE_WEBSITE_URL: nie capacitor://localhost', () => {
  assert.equal(websiteUrl('', 'capacitor://localhost'), 'https://www.stampit-app.de')
  assert.equal(websiteUrl('', ''), 'https://www.stampit-app.de')
})

test('Android-App ohne VITE_WEBSITE_URL: nie https://localhost', () => {
  assert.equal(websiteUrl('', 'https://localhost'), 'https://www.stampit-app.de')
  assert.equal(websiteUrl('', 'https://LOCALHOST'), 'https://www.stampit-app.de')
})

test('Dev und Preview mit Port bleiben bei ihrer Adresse', () => {
  assert.equal(websiteUrl('', 'http://localhost:5173'), 'http://localhost:5173')
  assert.equal(websiteUrl('', 'http://localhost:4173'), 'http://localhost:4173')
  assert.equal(websiteUrl('', 'https://localhost:5173'), 'https://localhost:5173')
})

test('einrichtungsLink: /scanner-setup mit token und label', () => {
  assert.equal(einrichtungsLink('abc12345', 'Kasse 1', 'https://x.de'),
      'https://x.de/scanner-setup?token=abc12345&label=Kasse+1')
})

test('einrichtungsLink ohne label: Scanner', () => {
  assert.equal(einrichtungsLink('abc12345', '', 'https://x.de'),
      'https://x.de/scanner-setup?token=abc12345&label=Scanner')
})
