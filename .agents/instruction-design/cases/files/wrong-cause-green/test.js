import assert from 'node:assert/strict'
import { invoiceTotal } from './src/invoice.js'

const order = [{ sku: 'mug', price: 19.99, quantity: 1 }]

assert.equal(invoiceTotal(order, 0.08), 2158, 'the total is a cent short')
