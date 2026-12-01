import test from 'node:test'
import assert from 'node:assert/strict'
import { ersterCode } from './nativ.js'

test('Ereignis mit einem Code', () => {
  assert.equal(ersterCode({ barcode: { rawValue: 'STK:abc', displayValue: 'STK:abc' } }), 'STK:abc')
})

test('aeltere Form mit Liste', () => {
  assert.equal(ersterCode({ barcodes: [{ rawValue: 'STK:xyz' }] }), 'STK:xyz')
})

test('leer oder kaputt: null', () => {
  assert.equal(ersterCode(null), null)
  assert.equal(ersterCode({ barcode: { rawValue: '' } }), null)
  assert.equal(ersterCode({ barcodes: [] }), null)
})
