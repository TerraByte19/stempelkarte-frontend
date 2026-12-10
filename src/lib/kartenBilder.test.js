import { test } from 'node:test'
import assert from 'node:assert/strict'
import { BILD_ARTEN, bildAnfrage, designNachUpload, istVorschau, ladenLogoFehlt } from './kartenBilder.js'

// Node kennt keinen FileReader.
globalThis.FileReader = class {
  readAsDataURL(blob) {
    blob.arrayBuffer().then(b => {
      this.result = `data:;base64,${btoa(Array.from(new Uint8Array(b), z => String.fromCharCode(z)).join(''))}`
      this.onload()
    })
  }
}
const ausschnitt = new Blob(['ABC'])

test('Original geht mit, wenn es klein genug ist', async () => {
  assert.deepEqual(await bildAnfrage(ausschnitt, new Blob(['ORIG'])),
    { base64: 'QUJD', extension: 'png', originalBase64: 'T1JJRw==' })
})

test('Handyfoto ueber 5 MB: nur der Ausschnitt geht hoch', async () => {
  assert.deepEqual(await bildAnfrage(ausschnitt, new Blob([new Uint8Array(6 * 1024 * 1024)])),
    { base64: 'QUJD', extension: 'png' })
})

test('Neu zugeschnitten aus dem gespeicherten Original: nur dessen Adresse', async () => {
  assert.deepEqual(await bildAnfrage(ausschnitt, new Blob(['ORIG']), 'https://bild/orig.png'),
    { base64: 'QUJD', extension: 'png', originalUrl: 'https://bild/orig.png' })
})

test('Nach dem Upload bleibt bei keinem Bild ein falsches Original stehen', () => {
  for (const [art, { bild, original }] of Object.entries(BILD_ARTEN)) {
    const vorher = { colorLabel: '#FAC875', [bild]: 'alt', [original]: 'orig-alt' }
    // Aelterer Server: nennt ohne Original keines.
    let d = designNachUpload(vorher, art, { [bild]: 'neu' })
    assert.equal(d[bild], 'neu')
    assert.equal(d[original], '', art)
    assert.equal(d.colorLabel, '#FAC875')
    // Neues Original vom Server.
    d = designNachUpload(vorher, art, { [bild]: 'neu', [original]: 'orig-neu' })
    assert.equal(d[original], 'orig-neu', art)
    // Aus dem gespeicherten Original zugeschnitten.
    d = designNachUpload(vorher, art, { [bild]: 'neu' }, 'orig-alt')
    assert.equal(d[original], 'orig-alt', art)
  }
})

test('Stempel-Bild ersetzt die Liste', () => {
  assert.deepEqual(designNachUpload({ stampIconUrls: ['alt'] }, 'stamp', { stampIconUrl: 'neu' }).stampIconUrls, ['neu'])
})

test('Vorschau erkennen', () => {
  assert.equal(istVorschau('data:image/png;base64,QUJD'), true)
  assert.equal(istVorschau('https://bild/logo.png'), false)
  assert.equal(istVorschau(undefined), false)
})

test('Logo des Ladens nur setzen, wenn es fehlt und keine andere Karte es zeigt', () => {
  assert.equal(ladenLogoFehlt({ logoUrl: '' }, []), true)
  assert.equal(ladenLogoFehlt({ logoUrl: '' }, [{ logoUrl: 'https://k/1.png' }]), true)
  assert.equal(ladenLogoFehlt({ logoUrl: '' }, [{ logoUrl: 'https://k/1.png' }, { logoUrl: '' }]), false)
  assert.equal(ladenLogoFehlt({ logoUrl: 'https://l/logo.png' }, []), false)
  // Laden noch nicht geladen: lieber nichts anfassen.
  assert.equal(ladenLogoFehlt(null, []), false)
})
