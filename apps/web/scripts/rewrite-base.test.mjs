import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { normalizeBase, rewriteBase, rewriteBasePlugin } from './rewrite-base.mjs'

const FROM = '/cyber-agentkit/'
const TO = '/cyber-agentkit/pr-preview/pr-9/'

describe('rewriteBase', () => {
	for (const [input, expected] of [
		['/cyber-agentkit/concepts/verbs/', `${TO}concepts/verbs/`],
		['/cyber-agentkit/', TO],
		['/cyber-agentkit', '/cyber-agentkit/pr-preview/pr-9'],
		['/cyber-agentkit/a/?q=1#x', `${TO}a/?q=1#x`],
		['/cyber-agentkit-other/x', '/cyber-agentkit-other/x'],
		['https://github.com/cyber-uni/cyber-agentkit/tree/main', 'https://github.com/cyber-uni/cyber-agentkit/tree/main'],
		['#anchor', '#anchor'],
		['../relative', '../relative'],
		['/other/', '/other/'],
	]) {
		it(`${input} -> ${expected}`, () => assert.equal(rewriteBase(input, FROM, TO), expected))
	}
	it('is a no-op when the bases are equal', () => {
		assert.equal(rewriteBase('/cyber-agentkit/x', FROM, FROM), '/cyber-agentkit/x')
	})
})

describe('normalizeBase', () => {
	it('adds the slashes', () => {
		assert.equal(normalizeBase('cyber-agentkit/pr-preview/pr-9'), TO)
		assert.equal(normalizeBase('/cyber-agentkit'), FROM)
		assert.equal(normalizeBase(''), '/')
		assert.equal(normalizeBase(undefined), '/')
	})
})

/** @param {string} to @param {any} node @param {string} visitor */
function run(to, node, visitor) {
	/** @type {[string, unknown][]} */
	const calls = []
	const plugin = /** @type {Record<string, any>} */ (rewriteBasePlugin({ to }))
	plugin[visitor](node, {
		setProperty: (/** @type {unknown} */ _n, /** @type {string} */ key, /** @type {unknown} */ value) =>
			calls.push([key, value]),
		replaceNode: (/** @type {unknown} */ _n, /** @type {any} */ next) => calls.push(['attributes', next.attributes]),
	})
	return calls
}

describe('rewriteBasePlugin', () => {
	for (const type of ['link', 'image', 'definition']) {
		it(`rewrites the url of ${type} nodes`, () => {
			assert.deepEqual(run(TO, { type, url: '/cyber-agentkit/a/' }, type), [['url', `${TO}a/`]])
		})
	}
	it('leaves external and non-matching urls alone', () => {
		assert.deepEqual(run(TO, { url: 'https://x.dev/' }, 'link'), [])
		assert.deepEqual(run(TO, { url: '/other/' }, 'image'), [])
	})
	for (const type of ['mdxJsxFlowElement', 'mdxJsxTextElement']) {
		it(`rewrites href/src attributes on ${type}`, () => {
			const attributes = [
				{ type: 'mdxJsxAttribute', name: 'href', value: '/cyber-agentkit/b/' },
				{ type: 'mdxJsxAttribute', name: 'src', value: '/cyber-agentkit/i.png' },
				{ type: 'mdxJsxAttribute', name: 'title', value: '/cyber-agentkit/untouched' },
				{ type: 'mdxJsxExpressionAttribute', value: '...x' },
			]
			const [[key, value]] = /** @type {[[string, any[]]]} */ (run(TO, { attributes }, type))
			assert.equal(key, 'attributes')
			assert.deepEqual(
				value.map((a) => a.value),
				[`${TO}b/`, `${TO}i.png`, '/cyber-agentkit/untouched', '...x'],
			)
		})
	}
	it('does nothing when the base is the production base', () => {
		assert.deepEqual(run(FROM, { url: '/cyber-agentkit/a/' }, 'link'), [])
	})
})
