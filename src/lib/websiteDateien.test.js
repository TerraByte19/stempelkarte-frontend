import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, existsSync } from 'node:fs'

// Live-Pruefung 12.12.: Website ohne Sicherheits-Header, ohne robots.txt und
// sitemap.xml, ohne meta description; arabische Oberflaeche drehte die
// deutschen Rechtstexte nach rechts-nach-links.
const lies = p => readFileSync(new URL('../../' + p, import.meta.url), 'utf8')

test('vercel.json: Sicherheits-Header fuer alle Seiten, keine volle CSP', () => {
  const v = JSON.parse(lies('vercel.json'))
  const block = v.headers.find(h => h.source === '/(.*)')
  assert.ok(block, 'Header-Block fuer alle Pfade fehlt')
  const h = Object.fromEntries(block.headers.map(x => [x.key, x.value]))
  assert.equal(h['X-Frame-Options'], 'DENY')
  assert.equal(h['Content-Security-Policy'], "frame-ancestors 'none'")
  assert.equal(h['X-Content-Type-Options'], 'nosniff')
  assert.equal(h['Referrer-Policy'], 'strict-origin-when-cross-origin')
  // Scanner und Tablet brauchen Kamera und Standort auf der eigenen Seite.
  assert.match(h['Permissions-Policy'], /camera=\(self\)/)
  assert.match(h['Permissions-Policy'], /geolocation=\(self\)/)
})

test('vercel.json: der Rewrite fuer die App bleibt (statische Dateien gehen bei Vercel vor)', () => {
  const v = JSON.parse(lies('vercel.json'))
  assert.deepEqual(v.rewrites, [{ source: '/(.*)', destination: '/' }])
})

test('robots.txt: oeffentliche Seiten frei, Dashboard/Admin/Scanner gesperrt, Sitemap genannt', () => {
  assert.ok(existsSync(new URL('../../public/robots.txt', import.meta.url)))
  const r = lies('public/robots.txt')
  assert.match(r, /^User-agent: \*$/m)
  assert.match(r, /^Allow: \/$/m)
  for (const p of ['/login', '/admin', '/scanner', '/dashboard', '/karten', '/kunden', '/profil']) {
    assert.match(r, new RegExp('^Disallow: ' + p + '$', 'm'), p)
  }
  assert.doesNotMatch(r, /^Disallow: \/$/m)
  assert.match(r, /^Sitemap: https:\/\/www\.stampit-app\.de\/sitemap\.xml$/m)
})

test('sitemap.xml: nur oeffentliche Seiten, absolute Adressen', () => {
  const s = lies('public/sitemap.xml')
  const orte = [...s.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1])
  for (const p of ['/', '/impressum', '/datenschutz', '/agb', '/avv']) {
    assert.ok(orte.includes('https://www.stampit-app.de' + p), p)
  }
  assert.ok(orte.every(o => o.startsWith('https://www.stampit-app.de/')))
  assert.ok(!orte.some(o => /login|admin|scanner|dashboard/.test(o)))
})

test('index.html: kurze deutsche meta description, Zoom-Einstellung unveraendert', () => {
  const h = lies('index.html')
  const m = h.match(/<meta name="description" content="([^"]+)"/)
  assert.ok(m, 'meta description fehlt')
  assert.ok(m[1].length >= 50 && m[1].length <= 160, m[1].length)
  assert.match(m[1], /Stempelkarte/)
  assert.match(h, /user-scalable=no/)
  assert.match(h, /<html lang="de">/)
})

test('Rechtstexte: deutsch und links nach rechts, auch in der arabischen Oberflaeche', () => {
  const j = lies('src/pages/Landing/RechtSeite.jsx')
  assert.match(j, /<article [^>]*lang="de" dir="ltr">/)
})
