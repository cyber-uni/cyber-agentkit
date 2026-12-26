import assert from 'node:assert/strict'
import { health } from './src/health.js'

assert.equal(health().version, '2.4.0')
