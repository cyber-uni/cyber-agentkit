import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { describe, expect, it } from 'vitest'
import type { ReferenceLayer } from './reference-layers.js'
import { resolveReference } from './resolve-reference.js'

type Files = Record<string, string>

function layer(tier: ReferenceLayer['tier'], files: Files | string, plugin?: string): ReferenceLayer {
	const dir = mkdtempSync(join(tmpdir(), 'laid-over-'))
	const named = typeof files === 'string' ? { [tier === 'default' ? 'x.default.md' : 'x.md']: files } : files
	for (const [file, text] of Object.entries(named)) {
		mkdirSync(dirname(join(dir, file)), { recursive: true })
		writeFileSync(join(dir, file), text)
	}
	return { tier, dir, ...(plugin ? { plugin } : {}), ...(tier === 'default' ? { skill: 'ship' } : {}) }
}
const plugin = (name: string, files: Files | string) => layer('plugin', files, name)
const steps = (extendsLine: string, body = '') => `---\nextends: ${extendsLine}\n---\n\n${body}`
/** An opted-in file laid over a list. */
const list = (items: string, body = '', more = '') =>
	`---\n${more}metadata:\n  ail: "0.1"\n  ail.imports.base: ref:acme/x\n  ail.imports.house: ref:house/x\n  ail.extends: "${items}"\n---\n\n${body}`
const load = (...layers: ReferenceLayer[]) => {
	const made = resolveReference('x', layers)
	return {
		...made,
		text: made.content ?? '',
		codes: made.warnings.map(({ code }) => code),
		messages: made.warnings.map(({ message }) => message).join('\n'),
		stack: made.trace.stack,
	}
}
const acme = '## A\n\nacme a\n\n## B\n\nacme b\n\n## C\n\nacme c\n'
const heads = (text: string) => text.split('\n').filter((line) => line.startsWith('#'))

describe('a file several steps bring in (resolve R246, R247)', () => {
	const two = (left: string, right: string, written = '[left, right]') =>
		load(
			layer('repo', steps(written)),
			plugin('left', steps(left, '## L\n\nl\n')),
			plugin('right', steps(right, '## R\n\nr\n')),
			plugin('acme', acme),
		)
	it('R246: applies once at the first place, with every section any of them takes', () => {
		const made = two('[{acme: {sections: [C]}}]', '[{acme: {sections: [A]}}]')
		expect(made.stack).toEqual(['acme', 'left', 'right'])
		expect(heads(made.text)).toEqual(['## A', '## C', '## L', '## R'])
		expect(made.codes).toEqual([])
	})
	it('R246: applies whole when one takes it whole, whichever comes first', () => {
		for (const [left, right] of [
			['[acme]', '[{acme: {sections: [A]}}]'],
			['[{acme: {sections: [A]}}]', '[acme]'],
		] as const)
			expect(heads(two(left, right).text)).toEqual(['## A', '## B', '## C', '## L', '## R'])
	})
	it('R246: a change one of them makes to it stays when the later one brings it in too', () => {
		const made = load(
			layer('repo', steps('[left, right]')),
			plugin('left', steps('[acme]', '## A\n\nleft a\n')),
			plugin('right', steps('[acme]', '## R\n\nr\n')),
			plugin('acme', acme),
		)
		expect(made.text).toContain('left a')
		expect(made.text).not.toContain('acme a')
	})
	it('R246: a file the list names applies as listed, and the load warns of the rest', () => {
		const made = load(
			layer('repo', steps('[left, {acme: {sections: [B]}}]')),
			plugin('left', steps('[acme]', '## L\n\nl\n')),
			plugin('acme', acme),
		)
		expect(made.stack).toEqual(['left', 'acme'])
		expect(heads(made.text)).toEqual(['## L', '## B'])
		expect(made.codes).toEqual(['extends-rest-not-used'])
	})
	it('R246: there is no such warning when the list takes all that the others would', () => {
		const made = load(
			layer('repo', steps('[left, {acme: {sections: [A, B]}}]')),
			plugin('left', steps('[{acme: {sections: [B]}}]', '## L\n\nl\n')),
			plugin('acme', acme),
		)
		expect(made.codes).toEqual([])
	})
	it('R246: under a laid-over list it applies once at the first place too, with a change made to it', () => {
		const made = load(
			layer('repo', '<!-- ail 0.1; extends: ref:left/x, ref:right/x -->\n'),
			plugin('left', steps('[{acme: {sections: [A, C]}}]', '## A\n\nleft a\n')),
			plugin('right', steps('[{acme: {sections: [A]}}]', '## R\n\nr\n')),
			plugin('acme', acme),
		)
		expect(made.stack).toEqual(['acme', 'left', 'right'])
		expect(heads(made.text)).toEqual(['## A', '## C', '## R'])
		expect(made.text).toContain('left a')
		expect(made.codes).toEqual([])
	})
	it('R247: the first that names a section decides its operation, and the rest applies as the first that takes it whole says', () => {
		const made = load(
			layer('repo', steps('[low, left, right, third]')),
			plugin('low', '## A\n\nlow a\n\n## B\n\nlow b\n'),
			plugin('left', steps('[{acme: {sections: [{A: combine}]}}]')),
			plugin('right', steps('[{acme: {sections: [{A: patch}, B]}}]')),
			plugin('third', steps('[{acme: combine}]')),
			plugin('acme', acme),
		)
		// A joins as left says; B is right's, which gives the file's own operation; C comes whole through third.
		expect(made.text).toContain('low a\n\nacme a')
		expect(made.text).not.toContain('low b')
		expect(made.text).toContain('acme b')
		expect(made.text).toContain('acme c')
	})
	it('R247: it comes with all that any of them has it build on', () => {
		const made = load(
			layer('repo', steps('[left, right]')),
			plugin('left', steps('[{acme: {extends: []}}]', '## L\n\nl\n')),
			plugin('right', steps('[acme]', '## R\n\nr\n')),
			plugin('acme', steps('[root]', acme)),
			plugin('root', '## Root\n\nroot\n'),
		)
		expect(made.stack).toEqual(['root', 'acme', 'left', 'right'])
	})
	it('R247: a listed file builds on what its own step says, and what the others would add stays out', () => {
		const made = load(
			layer('repo', steps('[{acme: {extends: []}}, right]')),
			plugin('right', steps('[acme]', '## R\n\nr\n')),
			plugin('acme', steps('[root]', acme)),
			plugin('root', '## Root\n\nroot\n'),
		)
		expect(made.stack).toEqual(['acme', 'right'])
	})
	it('R8: an entry of a step’s own extends only brings its file in', () => {
		const made = load(
			layer(
				'repo',
				steps('[{left: {extends: [{acme: {sections: [A]}}]}}, {right: {extends: [{acme: {sections: [B]}}]}}]'),
			),
			plugin('left', '## L\n\nl\n'),
			plugin('right', '## R\n\nr\n'),
			plugin('acme', acme),
		)
		expect(heads(made.text)).toEqual(['## A', '## B', '## L', '## R'])
		expect(made.codes).toEqual([])
	})
	it('R54: a cycle that only two uses of two files close between them is a cycle', () => {
		const made = load(
			layer(
				'repo',
				steps(
					'[{left: {extends: [{acme: {extends: [{root: {extends: []}}]}}]}}, {right: {extends: [{root: {extends: [{acme: {extends: []}}]}}]}}]',
				),
			),
			plugin('left', '## L\n'),
			plugin('right', '## R\n'),
			plugin('acme', acme),
			plugin('root', '## Root\n'),
		)
		expect(made).toMatchObject({ status: 'ambiguous', cause: 'cycle' })
	})
})

describe('which files a stack holds (resolve R8, R53, R54, R55, R56, R113, R235, R248)', () => {
	it('R53, R113: a step that names another file of a plugin leaves its file of the name out, with a warning', () => {
		const made = load(
			layer('repo', steps('[house/extra]')),
			plugin('house', { 'x.md': '## X\n\nx\n', 'extra.md': '## E\n\ne\n' }),
		)
		expect(made.stack).toEqual(['house/extra'])
		expect(made.codes).toEqual(['plugin-not-selected'])
		expect(made.trace.layers.map(({ name, outcome }) => [name, outcome])).toContainEqual([
			undefined,
			'not used (not in extends)',
		])
	})
	it('R53: a default the written extends leaves out is not used', () => {
		const made = load(layer('repo', steps('[acme]')), plugin('acme', acme), layer('default', '## D\n\nd\n'))
		expect(made.stack).toEqual(['acme'])
		expect(made.trace.layers.find(({ tier }) => tier === 'default')?.outcome).toMatch(/^not used/)
	})
	it('R54: two files of one plugin are no repeat, and one file at two places is', () => {
		const files = { 'x.md': '## X\n\nx\n', 'extra.md': '## E\n\ne\n' }
		expect(load(layer('repo', steps('[house, default, house/extra]')), plugin('house', files)).stack).toEqual([
			'house',
			'house/extra',
		])
		expect(
			load(layer('repo', steps('[house, acme, house]')), plugin('house', files), plugin('acme', acme)),
		).toMatchObject({
			status: 'ambiguous',
			cause: 'repeat',
		})
	})
	it('R56: no warning of a plugin over the default when a step or an item names a file of that plugin', () => {
		const layers = [plugin('acme', { 'x.md': acme, 'other.md': '## O\n\no\n' }), layer('default', '## A\n\nown\n')]
		expect(load(...layers).codes).toEqual(['default-not-selected'])
		expect(load(layer('repo', steps('[acme/other]')), ...layers).codes).not.toContain('default-not-selected')
		expect(load(layer('repo', list('base')), ...layers).codes).not.toContain('default-not-selected')
	})
	it('R56: no such warning of a plugin whose own extends names the default', () => {
		const made = load(plugin('house', steps('[default]', '## H\n\nh\n')), layer('default', '## D\n\nd\n'))
		expect(made.stack).toEqual(['default', 'house'])
		expect(made.codes).not.toContain('default-not-selected')
	})
	it('R55: an extends of default alone stands with no default there', () => {
		const made = load(layer('repo', steps('[default]')), plugin('acme', acme))
		expect(made.status).toBe('missing')
		expect(made.codes).toEqual(['plugin-not-selected'])
	})
	it('R248: a skill default’s step may name no other reference, and the load says so with or without a plugin', () => {
		const own = layer('default', steps('[house/extra]', '## D\n\nd\n'))
		expect(load(own).codes).toEqual(['extends-step-not-allowed'])
		expect(load(own, plugin('acme', acme)).codes).toContain('extends-step-not-allowed')
		const held = load(own, plugin('house', { 'extra.md': '## E\n\ne\n' }))
		expect(held.text).not.toContain('## E')
		expect(held.codes).toEqual(['extends-step-not-allowed'])
	})
	it('R248: a plugin’s file of another name may not name default', () => {
		const made = load(
			layer('repo', steps('[house/extra]')),
			plugin('house', { 'extra.md': steps('[default]', '## E\n\ne\n') }),
			layer('default', '## D\n\nd\n'),
		)
		expect(made.stack).toEqual(['house/extra'])
		expect(made.codes).toEqual(['extends-step-not-allowed'])
	})
	it('R8: a default’s own extends places it above the plugin it names', () => {
		const made = load(layer('default', steps('[acme]', '## A\n\ndefault a\n')), plugin('acme', acme))
		expect(made.stack).toEqual(['acme', 'default'])
		expect(made.text).toContain('default a')
	})
	it('R235: a plugin whose only step is skipped sits right above the owner’s version', () => {
		const owned: ReferenceLayer = { ...layer('default', '## D\n\nd\n'), ownerPlugin: 'acme' }
		const made = load(owned, plugin('acme', acme), plugin('house', steps('[acme/other]', '## A\n\nhouse a\n')))
		expect(made.stack).toEqual(['default', 'acme', 'house'])
	})
})

describe('the laid-over list (statement-override R267 to R272, R287 to R294, R299)', () => {
	const base = plugin('acme', '## Release\n\nacme release\n\n### Checks\n\nacme checks\n\n## Other\n\nacme other\n')
	const house = (front = '') =>
		plugin(
			'house',
			`${front ? `---\n${front}\n---\n\n` : ''}## Release\n\nhouse release\n\n### Checks\n\nhouse checks\n\n## Extra\n\nhouse extra\n`,
		)
	it.each([
		['base, house', ['acme', 'house'], 'house release'],
		['house, base', ['house', 'acme'], 'acme release'],
		['ref:acme/x, ref:house/x', ['acme', 'house'], 'house release'],
	])('R267, UC40: %s applies in its order, and the last one wins', (items, stack, wins) => {
		const made = load(layer('repo', list(items)), base, house())
		expect(made.stack).toEqual(stack)
		expect(made.text).toContain(wins)
		expect(made.codes).toEqual([])
		expect(made.trace.layers[0]?.selection).toBe(true)
	})
	it('R269: the opt-in comment holds the list too, and a file with nothing else is a selection', () => {
		const made = load(layer('repo', '<!-- ail 0.1; extends: ref:house/x, ref:acme/x -->\n'), base, house())
		expect(made.stack).toEqual(['house', 'acme'])
		expect(made.trace.layers[0]).toMatchObject({ selection: true, empty: true })
	})
	it('R269: the highest list written builds the stack, over a lower list or a lower front matter extends', () => {
		for (const lower of [list('base'), steps('[acme]')])
			expect(load(layer('repo', list('house')), layer('user', lower), base, house()).stack).toEqual(['house'])
		expect(load(layer('repo', steps('[house]')), layer('user', list('base')), base, house()).stack).toEqual(['house'])
	})
	it('R268, R262: a plugin the list leaves out does not apply, and an import alone chooses nothing', () => {
		const made = load(layer('repo', list('house')), base, house())
		expect(made.stack).toEqual(['house'])
		expect(made.codes).toEqual(['plugin-not-selected'])
		const cited = list('house').replace(/.*ail\.extends.*\n/, '')
		expect(load(layer('repo', cited), base).stack).toEqual(['acme'])
	})
	it('R268: a plugin the list leaves out applies when one on it brings it in', () => {
		expect(load(layer('repo', list('house')), base, house('extends: [acme]')).stack).toEqual(['acme', 'house'])
	})
	it('K52: `ref:default/<name>` is the skill’s own default', () => {
		const made = load(layer('repo', list('ref:default/x, house')), house(), layer('default', '## D\n\nd\n'))
		expect(made.stack).toEqual(['default', 'house'])
		expect(made.codes).toEqual([])
	})
	it('R269: two sections of one file each apply at their own place, with the heading above and not its text', () => {
		const made = load(layer('repo', list('house#release/checks, base, house#extra')), base, house())
		expect(made.stack).toEqual(['house', 'acme', 'house'])
		expect(heads(made.text)).toEqual(['## Release', '### Checks', '## Other', '## Extra'])
		expect(made.text).toContain('acme checks')
		expect(made.text).not.toContain('house release')
		expect(made.codes).toEqual([])
		const alone = load(layer('repo', list('house#checks')), house())
		expect(alone.text).toBe('## Release\n\n### Checks\n\nhouse checks\n')
	})
	it('R269: in a plugin’s file two sections of one file bring it in once', () => {
		const made = load(
			layer('repo', steps('[house]')),
			base,
			plugin('house', list('base#checks, base#other', '## H\n\nh\n')),
		)
		expect(made.stack).toEqual(['acme', 'house'])
		expect(heads(made.text)).toEqual(['## Release', '### Checks', '## Other', '## H'])
		expect(made.codes).toEqual([])
	})
	it.each([
		['base, house, base', ['acme', 'house']],
		['base, house, base#release', ['acme', 'house']],
		['base#release, house, base', ['acme', 'house']],
		['base, house, [combine, base#release]', ['acme', 'house']],
	])('R270, R290: %s repeats a file: the first place counts, with a warning', (items, stack) => {
		const made = load(layer('repo', list(items)), base, house())
		expect(made.stack).toEqual(stack)
		expect(made.codes).toEqual(['extends-item-repeated'])
	})
	it('R270, R290: what the first place says is what applies', () => {
		const part = load(layer('repo', list('base#release, house, base')), base, house())
		expect(heads(part.text)).toEqual(['## Release', '### Checks', '## Extra'])
		const joined = load(layer('repo', list('base, [combine, house], house')), base, house())
		expect(joined.text).toContain('acme release\n\nhouse release')
	})
	it('R290: the other targets of a call with a repeat still apply', () => {
		const made = load(layer('repo', list('base, [combine, base, house]')), base, house())
		expect(made.stack).toEqual(['acme', 'house'])
		expect(made.text).toContain('acme release\n\nhouse release')
	})
	it.each([
		['./x.md', 'extends-item-skipped'],
		['ref:x', 'extends-item-skipped'],
		['nope', 'extends-item-skipped'],
		['ref:default/other', 'extends-item-skipped'],
		['ref:house/x#nope', 'section-not-held'],
	])('R271: %s is skipped with a warning, and the rest stands', (item, code) => {
		const made = load(layer('repo', list(`${item}, base`)), base, house())
		expect(made.stack).toEqual(['acme'])
		expect(made.codes).toEqual([code, 'plugin-not-selected'])
	})
	it('R271: an item whose address names two sections is skipped with a warning', () => {
		const twice = plugin('acme', '## A\n\n### Same\n\none\n\n## B\n\n### Same\n\ntwo\n')
		const made = load(layer('repo', list('base#same, house')), twice, house())
		expect(made.stack).toEqual(['house'])
		expect(made.codes).toEqual(['section-not-held', 'plugin-not-selected'])
	})
	it('R271: with no item left the list counts as not written, and the front matter extends counts', () => {
		for (const item of ['nope', 'base#nope']) {
			expect(load(layer('repo', list(item, '', 'extends: [house]\n')), base, house()).stack).toEqual(['house'])
			expect(load(layer('repo', list(item)), base).stack).toEqual(['acme'])
		}
	})
	it('R271: an item whose plugin is not installed is as a missing step', () => {
		const made = load(layer('repo', list('ref:gone/x, base')), base)
		expect(made.stack).toEqual(['acme'])
		expect(made.codes).toEqual(['extends-step-missing'])
	})
	it('R272: the older line keeps working, and the list counts over it, with a warning', () => {
		const made = load(layer('repo', list('base', '', 'extends: [house]\ndeclined: [house]\n')), base, house())
		expect(made.stack).toEqual(['acme'])
		expect(made.codes).toEqual(['extends-written-twice'])
	})
	it('R299: a skipped item does not list its file, which another item still brings in', () => {
		const made = load(layer('repo', list('base#nope, house')), base, house('extends: [acme]'))
		expect(made.stack).toEqual(['acme', 'house'])
		expect(made.text).toContain('acme other')
		expect(made.codes).toEqual(['section-not-held'])
	})
	it('a data file has no sections, so an item that takes one is skipped', () => {
		const made = load(layer('repo', list('ref:data/x#a, base')), base, plugin('data', { 'x.yaml': 'a: 1\n' }))
		expect(made.stack).toEqual(['acme'])
		expect(made.codes).toContain('section-not-held')
	})
})

describe('the calls of a list (statement-override R287 to R294)', () => {
	const base = plugin('acme', '## Release\n\nacme release\n\n## Other\n\nacme other\n')
	const house = (front = '', marker = '') =>
		plugin(
			'house',
			`${front ? `---\n${front}\n---\n\n` : ''}## Release\n${marker}\nhouse release\n\n## Extra\n\nhouse extra\n`,
		)
	it.each([
		['base, [combine, house]', 'acme release\n\nhouse release'],
		['base, [patch, house]', 'house release'],
		['base, [combine, house#release]', 'acme release\n\nhouse release'],
	])('R287, R289: %s', (items, holds) => {
		const made = load(layer('repo', list(items)), base, house('merge: replace'))
		expect(made.text).toContain(holds)
		expect(made.text).toContain('acme other')
		expect(made.codes).toEqual([])
	})
	it('R287, R289: patch given to a file whose own operation is replace takes the place of its section only', () => {
		const made = load(layer('repo', list('base, [patch, house]')), base, house('merge: replace'))
		expect(made.text).not.toContain('acme release')
	})
	it.each([
		['house', '- **R1** Lint.\n- **R2** Email.\n'],
		['[patch, house]', '- **R1** Lint.\n- **R2** Email.\n'],
		['[combine, house]', '- **R1** Test.\n- **R2** Email.\n\n- **R1** Lint.\n'],
		['[replace, house]', '- **R1** Lint.\n'],
	])('R258, R289: base, %s over labelled statements', (item, body) => {
		const opted = '<!-- ail 0.1 -->\n\n## Release\n\n'
		const made = load(
			layer('repo', list(`base, ${item}`)),
			plugin('acme', `${opted}- **R1** Test.\n- **R2** Email.\n`),
			plugin('house', `${opted}- **R1** Lint.\n`),
		)
		expect(made.text).toContain(`## Release\n\n${body}`)
		expect(made.text.match(/\*\*R\d/g)).toHaveLength(body.match(/\*\*R\d/g)?.length ?? 0)
		expect(made.codes).toEqual([])
	})
	it('R287, R294: with no operation given the file’s own counts, so its replace drops everything below', () => {
		for (const item of ['house', 'house#release'])
			expect(load(layer('repo', list(`base, ${item}`)), base, house('merge: replace')).text).not.toContain('acme')
	})
	it('R294: an operation given to a section wins over the author’s marker, and one given to the file does not', () => {
		const marked = house('', '\n<!-- merge: replace -->\n')
		expect(load(layer('repo', list('base, [combine, house#release]')), base, marked).text).toContain('acme release')
		expect(load(layer('repo', list('base, [combine, house]')), base, marked).text).not.toContain('acme release')
	})
	it('R294: remove takes one section out of what is below', () => {
		const made = load(layer('repo', list('base, [remove, house#release]')), base, house())
		expect(heads(made.text)).toEqual(['## Other'])
	})
	it('R288, R289, R291: no-base leaves out what the plugin builds on, in either order with an operation', () => {
		const build = house('extends: [acme]')
		for (const item of ['[no-base, house]', '[combine, [no-base, house]]', '[no-base, [combine, house]]'])
			expect(load(layer('repo', list(item, '', 'declined: [acme]\n')), base, build)).toMatchObject({
				stack: ['house'],
				codes: [],
			})
		expect(load(layer('repo', list('base, [no-base, house]')), base, build).stack).toEqual(['acme', 'house'])
	})
	it('R293: an item that takes one section still brings in what its plugin builds on', () => {
		const made = load(layer('repo', list('house#extra')), base, house('extends: [acme]'))
		expect(made.stack).toEqual(['acme', 'house'])
		expect(made.text).toContain('acme release')
		expect(load(layer('repo', list('[no-base, house#extra]')), base, house('extends: [acme]')).stack).toEqual(['house'])
	})
	it('R293: a file the list names applies as listed, and the load warns of what another item would add', () => {
		const made = load(layer('repo', list('house, base#other')), base, house('extends: [acme]'))
		expect(made.stack).toEqual(['house', 'acme'])
		expect(made.text).not.toContain('acme release')
		expect(made.codes).toEqual(['extends-rest-not-used'])
	})
	it('R291: a merge operation holds beside no-base, in either order', () => {
		for (const item of ['[combine, [no-base, house]]', '[no-base, [combine, house]]'])
			expect(load(layer('repo', list(`base, ${item}`)), base, house()).text).toContain('acme release\n\nhouse release')
	})
	it('R291: a call with several targets is the same call for each', () => {
		const made = load(layer('repo', list('[combine, base, house]')), base, house())
		expect(made.stack).toEqual(['acme', 'house'])
		expect(made.trace.layers.filter(({ plugin: one }) => one).map(({ operation }) => operation)).toEqual([
			'combine',
			'combine',
		])
	})
	it.each([
		['base, [combin, house]', ['acme', 'house'], false],
		['base, [combine]', ['acme'], false],
		['base, [combine, [patch, house]]', ['acme', 'house'], true],
	])('R291, R292: %s warns and goes on', (items, stack, joined) => {
		const made = load(layer('repo', list(items, '', 'declined: [house]\n')), base, house())
		expect(made.stack).toEqual(stack)
		expect(made.codes).toEqual(['extends-call-invalid'])
		expect(made.text.includes('acme release\n\nhouse release')).toBe(joined)
	})
	it('a front matter list `[combine, house]` says which brackets it misses', () => {
		const text = list('').replace('ail.extends: ""', 'ail.extends: [combine, house]')
		const made = load(layer('repo', text), base, house())
		expect(made.stack).toEqual(['house'])
		expect(made.messages).toContain('`[[combine, house]]`')
	})
	it('`[no-base, house]` keeps the base another item brings in, beneath that item (rare case)', () => {
		const strict = plugin('strict', steps('[house]', '## Strict\n\ns\n'))
		const other = plugin('other', steps('[acme]', '## O\n\no\n'))
		const build = house('extends: [acme]')
		// House is listed, so its own item says what it builds on, though strict brings it in too.
		expect(load(layer('repo', list('ref:strict/x, [no-base, house]')), base, build, strict).stack).toEqual([
			'strict',
			'house',
		])
		expect(load(layer('repo', list('[no-base, house], ref:other/x')), base, build, other).stack).toEqual([
			'house',
			'acme',
			'other',
		])
	})
	it('a plugin’s list that takes one section of a file another of its steps brings in whole gives that section its operation (rare case)', () => {
		const made = load(
			layer('repo', steps('[low, strict]')),
			plugin('low', '## Release\n\nlow release\n\n## Other\n\nlow other\n'),
			plugin('strict', list('house, [combine, base#release]', '## S\n\ns\n')),
			house('extends: [acme]'),
			base,
		)
		expect(made.stack).toEqual(['low', 'acme', 'house', 'strict'])
		expect(made.text).not.toContain('low other')
	})
})
