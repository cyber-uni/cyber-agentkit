import assert from 'node:assert/strict'
import { quote, setPrice } from './src/catalog.js'

assert.equal(quote('tea-01'), 4)
setPrice('tea-01', 5)
assert.equal(quote('tea-01'), 5, 'the quote still shows the old price')
