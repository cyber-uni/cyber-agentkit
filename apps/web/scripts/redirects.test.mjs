import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { buildRedirects } from './redirects.mjs'

const map = [
	{ from: 'concepts/reference-documents', to: 'references/resolution' },
	{ from: 'concepts/cross-referencing-documents', to: 'references/authoring#keep-each-document-readable-on-its-own' },
]

describe('buildRedirects', () => {
	it('prefixes the destination with the base', () => {
		assert.deepEqual(buildRedirects(map, '/cyber-agentkit/pr-preview/pr-9/'), {
			'/concepts/reference-documents/': '/cyber-agentkit/pr-preview/pr-9/references/resolution/',
			'/concepts/cross-referencing-documents/':
				'/cyber-agentkit/pr-preview/pr-9/references/authoring/#keep-each-document-readable-on-its-own',
		})
	})
	it('rejects a chain, a duplicate, and a slash', () => {
		assert.throws(
			() =>
				buildRedirects([
					{ from: 'a', to: 'b' },
					{ from: 'b', to: 'c' },
				]),
			/itself redirected/,
		)
		assert.throws(
			() =>
				buildRedirects([
					{ from: 'a', to: 'b' },
					{ from: 'a', to: 'c' },
				]),
			/more than once/,
		)
		assert.throws(() => buildRedirects([{ from: '/a', to: 'b' }]), /leading or trailing slash/)
	})
	it('is empty for an empty map', () => {
		assert.deepEqual(buildRedirects([], '/cyber-agentkit/'), {})
	})
})
