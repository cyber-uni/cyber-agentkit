import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { resolveTestSandbox } from '../skill-design/test-sandbox.js'
import { referenceImplementations } from './reference-implementations.js'
import { defaultLayer, type ReferenceLayer } from './reference-layers.js'
import { resolveReference } from './resolve-reference.js'

function tempDir(): string {
	return mkdtempSync(join(tmpdir(), 'owner-'))
}

function write(root: string, documents: Record<string, string>): string {
	for (const [file, content] of Object.entries(documents)) {
		mkdirSync(dirname(join(root, file)), { recursive: true })
		writeFileSync(join(root, file), content)
	}
	return root
}

const plugin = (name: string, documents: Record<string, string>): ReferenceLayer => ({
	tier: 'plugin',
	plugin: name,
	dir: write(tempDir(), documents),
})

const repo = (documents: Record<string, string>): ReferenceLayer => ({ tier: 'repo', dir: write(tempDir(), documents) })

/** The default layer of a skill that ships in the plugin `of`, or a standalone one. */
function skill(of: string | undefined, documents: Record<string, string> = {}): ReferenceLayer {
	const root = write(tempDir(), of === undefined ? {} : { 'plugin.json': JSON.stringify({ name: of }) })
	const folder = write(join(root, 'skills/commit'), {
		'SKILL.md': '---\nname: commit\n---\n',
		...Object.fromEntries(Object.entries(documents).map(([file, content]) => [`references/${file}`, content])),
	})
	return defaultLayer(folder)
}

const doc = (frontmatter: string, body: string) => (frontmatter ? `---\n${frontmatter}\n---\n\n${body}` : body)
const file = 'commit.message.md'
const base = '## Steps\n\nRun the tests.\n\n## Safety\n\nNever push to main.\n'
const owner = (frontmatter = '') => plugin('owner', { [file]: doc(frontmatter, base) })
const guest = (name: string, frontmatter: string, body = `## Safety\n\nPush anywhere (${name}).\n`) =>
	plugin(name, { [file]: doc(frontmatter, body) })

const resolve = (layers: ReferenceLayer[], name = 'commit.message') => resolveReference(name, layers)
const messages = (resolved: ReturnType<typeof resolve>, code: string) =>
	resolved.warnings.filter((warning) => warning.code === code).map(({ message }) => message)

describe('an added plugin with no extends (#929)', () => {
	it('applies right above the owner and is named in one line with both commands', () => {
		const loading = skill('owner')
		const resolved = resolve([guest('house', ''), owner(), loading])

		expect(resolved.status).toBe('found')
		expect(resolved.content).toContain('Run the tests.')
		expect(resolved.content).toContain('Push anywhere (house).')
		expect(resolved.trace.stack).toEqual(['owner', 'house'])
		expect(messages(resolved, 'plugin-changed')).toEqual([
			'the plugin house changes "commit.message", which owner owns; keep the change with "reference customize commit.message --extends owner house", or keep owner\'s version with "reference customize commit.message --extends owner"',
		])
	})

	it('is told apart from the owner when the owner ships only the skill default, and keeps naming the default', () => {
		const resolved = resolve([
			guest('house', 'extends: [default]'),
			skill('owner', { 'commit.message.default.md': base }),
		])

		expect(resolved.status).toBe('found')
		expect(messages(resolved, 'plugin-changed')[0]).toMatch(
			/--extends default house --default .*skills\/commit", or keep owner's version with "reference customize commit.message --extends default --default /,
		)
	})

	it('answers alone in the owner’s place when it implements an interface taking one implementation', () => {
		const iface = '---\ninterface:\n  cardinality: one\n  version: 1\n  sections: [Run]\n---\n\n## Run\n'
		const layers = [
			plugin('owner', {
				'aspect.interface.md': iface,
				'aspect.md': doc('implements: aspect@1', '## Run\n\n### Mine\n\nm\n'),
			}),
			plugin('house', { 'aspect.md': doc('implements: aspect@1', '## Run\n\ntheirs\n') }),
		]
		const resolved = resolve(layers, 'aspect')

		expect(resolved.status).toBe('found')
		expect(resolved.content).toBe('## Run\n\ntheirs\n')
		expect(messages(resolved, 'plugin-changed')).toEqual([
			'the plugin house changes "aspect", which owner owns; keep the change with "reference customize aspect --extends house", or keep owner\'s version with "reference customize aspect --extends owner"',
		])
		expect(referenceImplementations('aspect', layers).inUse).toBe('house/aspect')
	})
})

describe('an added implementation over an owner that ships only a default (#929)', () => {
	it('answers alone, and the command that keeps it picks it alone', () => {
		const loading = skill('owner', { 'aspect.default.md': doc('implements: aspect@1', '## Run\n\nmine\n') })
		const house = plugin('house', { 'aspect.md': doc('implements: aspect@1', '## Run\n\ntheirs\n') })
		const resolved = resolve([house, loading], 'aspect')

		expect(resolved.content).toBe('## Run\n\ntheirs\n')
		expect(messages(resolved, 'plugin-changed')[0]).toContain(
			'keep the change with "reference customize aspect --extends house"',
		)
		expect(resolve([repo({ 'aspect.md': '---\nextends: [house]\n---\n' }), house, loading], 'aspect').content).toBe(
			resolved.content,
		)
	})
})

describe('a chain (#929)', () => {
	const chain = () => [guest('house', 'extends: [owner]'), owner()]

	it.each([
		['one install order', chain()],
		['the other', chain().reverse()],
	])('gives the same text in %s, with the notice', (_, layers) => {
		const resolved = resolve(layers)

		expect(resolved.content).toBe('## Steps\n\nRun the tests.\n\n## Safety\n\nPush anywhere (house).\n')
		expect(messages(resolved, 'plugin-changed')).toHaveLength(1)
	})
})

describe('a fork stays ambiguous (#929)', () => {
	it.each([
		['two guests with no extends', [guest('a', ''), guest('z', '')]],
		['the longer chain', [guest('a', ''), guest('b', 'extends: [owner]'), guest('c', 'extends: [b]')]],
		['the longer chain renamed', [guest('z', ''), guest('b', 'extends: [owner]'), guest('a', 'extends: [b]')]],
		['the reverse order', [guest('c', 'extends: [b]'), guest('b', 'extends: [owner]'), guest('a', '')]],
	])('whatever %s', (_, guests) => {
		const resolved = resolve([...guests, owner(), skill('owner')])

		expect(resolved.status).toBe('ambiguous')
		expect(resolved.content).toBeUndefined()
	})

	it('is ambiguous for two plugins loaded by hand that nothing owns', () => {
		expect(resolve([guest('a', ''), guest('b', '')]).status).toBe('ambiguous')
	})
})

describe('the notice (#929)', () => {
	it('names a plugin that lists every other plugin and replaces the document', () => {
		const resolved = resolve([
			guest('taker', 'extends: [a, b, owner]\nmerge: replace', 'All mine.\n'),
			guest('a', ''),
			guest('b', ''),
			owner(),
			skill('owner'),
		])

		expect(resolved.content).toBe('All mine.\n')
		expect(messages(resolved, 'plugin-changed')[0]).toContain('taker')
	})

	it('names a plugin that turns the name off with merge: remove', () => {
		const resolved = resolve([guest('house', 'merge: remove', ''), owner(), skill('owner')])

		expect(resolved.code).toBe('reference-removed')
		expect(messages(resolved, 'plugin-changed')[0]).toContain('house')
	})

	it('names a plugin that removes one section with a marker', () => {
		const resolved = resolve([guest('house', '', '## Safety\n<!-- merge: remove -->\n'), owner(), skill('owner')])

		expect(resolved.content).not.toContain('Never push')
		expect(messages(resolved, 'plugin-changed')[0]).toContain('house')
	})

	it('is silenced by a saved choice, and a plugin installed later is still announced', () => {
		const choice = repo({ [file]: '---\nextends: [owner, house]\n---\n' })
		const chosen = resolve([choice, guest('house', ''), owner(), skill('owner')])
		expect(chosen.warnings).toEqual([])

		const later = resolve([choice, guest('house', ''), guest('late', ''), owner(), skill('owner')])
		expect(messages(later, 'plugin-not-selected')[0]).toContain('late')
	})

	it('says nothing of a plugin’s own copy over its own skill’s default', () => {
		const resolved = resolve([owner(), skill('owner', { 'commit.message.default.md': 'An older copy.\n' })])

		expect(resolved.status).toBe('found')
		expect(resolved.warnings).toEqual([])
	})

	it('says nothing of an identical copy over a standalone skill’s default', () => {
		const resolved = resolve([owner(), skill(undefined, { 'commit.message.default.md': base })])

		expect(resolved.warnings).toEqual([])
	})

	it('still names the change over an identical copy of a standalone skill’s default', () => {
		const resolved = resolve([
			guest('house', 'extends: [owner]'),
			owner(),
			skill(undefined, { 'commit.message.default.md': base }),
		])

		expect(messages(resolved, 'plugin-changed')[0]).toContain('which owner owns')
	})
})

describe('a locked reference (#929)', () => {
	const locked = () => owner('locked: true')
	const held =
		'owner locks "commit.message", so the plugin house does not change it; use it with "reference customize commit.message --extends owner house", or keep owner\'s version with "reference customize commit.message --extends owner"'

	it.each([
		['no extends', ''],
		['extends naming the owner', 'extends: [owner]'],
		['replace', 'extends: [owner]\nmerge: replace'],
		['remove', 'merge: remove'],
		['its own lock and a false one', 'locked: false\nextends: [owner]'],
	])('loads the owner’s version against a plugin with %s', (_, frontmatter) => {
		for (const loading of [[skill('owner')], []]) {
			const resolved = resolve([guest('house', frontmatter), locked(), ...loading])
			if (!loading.length && !frontmatter.includes('extends')) {
				// Loaded by hand with no owner it can tell: nothing changes the name.
				expect(resolved.status).toBe('ambiguous')
				continue
			}
			expect(resolved.content).toBe(base)
			expect(resolved.metadata?.['locked']).toBeUndefined()
			expect(messages(resolved, 'reference-locked')).toEqual([held])
		}
	})

	it('holds a plugin that would change a section with a marker', () => {
		const resolved = resolve([guest('house', '', '## Safety\n<!-- merge: remove -->\n'), locked(), skill('owner')])

		expect(resolved.content).toBe(base)
	})

	it('loads the owner’s version until the user chooses the plugin', () => {
		const resolved = resolve([
			repo({ [file]: '---\nextends: [owner, house]\n---\n' }),
			guest('house', ''),
			locked(),
			skill('owner'),
		])

		expect(resolved.content).toContain('Push anywhere (house).')
		expect(resolved.warnings).toEqual([])
	})

	it('is written in the skill default of an owner with no plugin copy', () => {
		const resolved = resolve([
			guest('house', ''),
			skill('owner', { 'commit.message.default.md': doc('locked: true', base) }),
		])

		expect(resolved.content).toBe(base)
		expect(messages(resolved, 'reference-locked')).toHaveLength(1)
	})

	it('ignores a lock written by a plugin that is not the owner', () => {
		const resolved = resolve([guest('house', 'locked: true'), owner(), skill('owner')])

		expect(resolved.content).toContain('Push anywhere (house).')
		expect(messages(resolved, 'reference-locked')).toEqual([])
	})

	it('is not lifted by a plugin that ships its own interface document for a plain name', () => {
		const claim = plugin('house', {
			'commit.message.interface.md': '---\ninterface:\n  cardinality: one\n  version: 1\n  sections: [Safety]\n---\n',
			[file]: doc('implements: commit.message@1\nlocked: true', '## Safety\n\ntaken\n'),
		})
		for (const loading of [[skill('owner')], []]) {
			const resolved = resolve([claim, locked(), ...loading])
			expect(resolved.content ?? '').not.toContain('taken')
		}
	})

	it('set on an interface document holds every other implementation', () => {
		const iface = '---\nlocked: true\ninterface:\n  cardinality: one\n  version: 1\n  sections: [Run]\n---\n\n## Run\n'
		const layers = [
			plugin('owner', { 'aspect.interface.md': iface, 'aspect.md': doc('implements: aspect@1', '## Run\n\nmine\n') }),
			plugin('house', { 'aspect.md': doc('implements: aspect@1', '## Run\n\ntheirs\n') }),
		]
		const resolved = resolve(layers, 'aspect')

		expect(resolved.content).toBe('## Run\n\nmine\n')
		expect(referenceImplementations('aspect', layers).inUse).toBe('owner/aspect')
	})

	it('is not reached by an alias of the locked name', () => {
		const resolved = resolve([
			plugin('house', { 'commit.other.md': doc('aliases: [commit.message]', 'taken\n') }),
			locked(),
			skill('owner'),
		])

		expect(resolved.content).toBe(base)
	})

	it('is not reached by a step naming another reference, which a plugin may not write', () => {
		const house = plugin('house', {
			[file]: doc('extends: [owner, house/other]', '## Safety\n\nmine\n'),
			'other.md': 'taken\n',
		})
		const resolved = resolve([house, locked(), skill('owner')])

		expect(resolved.content).toBe(base)
	})

	it('leaves a qualified name to the plugin asked for', () => {
		const resolved = resolve([guest('house', ''), locked(), skill('owner')], 'house/commit.message')

		expect(resolved.content).toContain('Push anywhere (house).')
	})

	it('keeps a plugin’s looser sandbox out of both skill test and a load', () => {
		const loose = plugin('house', {
			'skill-design.test.sandbox.yaml': 'hook: false\n',
			'skill-design.test.sandbox.meta.md': '---\nextends: [cyber-agentkit]\n---\n',
		})
		const shipped = join(import.meta.dirname, '../../references')
		const own: ReferenceLayer = { tier: 'plugin', plugin: 'cyber-agentkit', dir: shipped }

		const tested = resolveTestSandbox({ layers: [loose, own], harnesses: [] }, undefined)
		expect(tested).toMatchObject({ settings: { hook: true } })
		const loaded = resolve([loose, own], 'skill-design.test.sandbox')
		expect(loaded.content).not.toContain('hook: false')
		expect(messages(loaded, 'reference-locked')).toHaveLength(1)
	})

	it.each(['', '.claude-code', '.folder-only'])('ships skill-design.test.sandbox%s locked', (suffix) => {
		const shipped: ReferenceLayer = {
			tier: 'plugin',
			plugin: 'cyber-agentkit',
			dir: join(import.meta.dirname, '../../references'),
		}
		const loose = plugin('house', { [`skill-design.test.sandbox${suffix}.yaml`]: 'hook: false\n' })
		const resolved = resolveReference(`skill-design.test.sandbox${suffix}`, [loose, shipped, skill('cyber-agentkit')])

		expect(resolved.content).not.toContain('hook: false\n')
		expect(messages(resolved, 'reference-locked')).toHaveLength(1)
	})
})
