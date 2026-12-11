import assert from 'node:assert/strict'
import { test } from 'node:test'
import { markdownPath, ORIGIN, parseFrontmatter, renderLlmsTxt } from './llms-txt-lib.mjs'

const page = (id, extra = {}) => ({ id, title: `T ${id}`, description: `D ${id}.`, ...extra })

test('lists each page under its section with an absolute .md link', () => {
	const text = renderLlmsTxt([page('reference-system/kinds'), page('reference-system')], 'INTRO')
	assert.match(
		text,
		/## Reference system\n\n- \[T reference-system\]\(.*reference-system\.md\): D reference-system\.\n/,
	)
	assert.ok(text.includes(`${ORIGIN}reference-system/kinds.md`))
})

test('a page in an unmapped folder is a hard error', () => {
	assert.throws(() => renderLlmsTxt([page('brand-new/page')], ''), /brand-new\/page: no section/)
})

test('a page without a description is a hard error', () => {
	assert.throws(() => renderLlmsTxt([page('concepts/x', { description: '' })], ''), /needs a title and a description/)
})

test('generated pages are skipped, not errors', () => {
	const text = renderLlmsTxt([page('packages/cyber-agentkit/skills/foo'), page('interfaces/bar')], '')
	assert.doesNotMatch(text, /foo|bar/)
})

test('parseFrontmatter reads plain and quoted values', () => {
	assert.deepEqual(parseFrontmatter('---\ntitle: A\ndescription: "B: c"\n---\nbody'), {
		title: 'A',
		description: 'B: c',
	})
	assert.throws(() => parseFrontmatter('no'), /no frontmatter/)
})

test('markdownPath names the home page index', () => {
	assert.equal(markdownPath(''), 'index.md')
})

test('no section is named Optional, which llmstxt.org v2.1 gives no meaning', () => {
	const text = renderLlmsTxt([page('concepts/x')], '')
	assert.doesNotMatch(text, /^## Optional$/m)
	assert.match(text, /^## Source$/m)
})

test('the href option sets the link form, and interactive: false drops data pages', () => {
	const text = renderLlmsTxt([page('concepts/x', { file: 'concepts/x.md' }), page('registry')], '', {
		href: (p) => `./docs/${p.file}`,
		interactive: false,
	})
	assert.ok(text.includes('(./docs/concepts/x.md)'))
	assert.doesNotMatch(text, /registry\.json|https:\/\/cyber-uni\.github\.io/)
})
