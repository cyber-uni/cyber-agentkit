import assert from 'node:assert/strict'
import { slug } from './src/slug.js'

assert.equal(slug('Hello, World!'), 'hello-world')
assert.equal(slug('  Two  spaces  '), 'two-spaces')
