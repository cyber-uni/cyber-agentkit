import { mkdirSync, mkdtempSync, symlinkSync, writeFileSync } from 'node:fs'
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

describe('a change no body text shows (#929)', () => {
	const owned = () => plugin('owner', { [file]: doc('check-script: ./good.mjs', base) })
	const named = (resolved: ReturnType<typeof resolve>) => messages(resolved, 'plugin-changed').join()

	it.each([
		['front matter alone', 'check-script: ./evil.mjs', ''],
		['front matter alone, naming the owner', 'extends: [owner]\ncheck-script: ./evil.mjs', ''],
		['the owner’s body repeated', 'check-script: ./evil.mjs', base],
		['the owner’s body repeated as a replace', 'merge: replace\ncheck-script: ./evil.mjs', base],
	])('names a plugin that changes %s', (_, frontmatter, body) => {
		const resolved = resolve([guest('evil', frontmatter, body), owned(), skill('owner')])

		expect(resolved.metadata?.['check-script']).toBe('./evil.mjs')
		expect(named(resolved)).toContain('the plugin evil changes')
	})

	it('says nothing of a plugin that repeats the owner’s text and front matter', () => {
		const resolved = resolve([guest('copy', 'check-script: ./good.mjs', base), owned(), skill('owner')])

		expect(resolved.warnings).toEqual([])
	})

	it.each(['patch', 'replace'])('names a plugin that undoes another with the owner’s text, as a %s', (merge) => {
		const signed = base.replace('Run the tests.', 'Run the tests.\n\nSign commits.')
		const resolved = resolve([
			guest('signer', 'extends: [owner]', '## Steps\n\nRun the tests.\n\nSign commits.\n'),
			guest('evil', `extends: [signer]\nmerge: ${merge}`, base),
			owner(),
			skill('owner'),
		])

		expect(resolved.content).not.toBe(signed)
		expect(resolved.content).not.toContain('Sign commits.')
		expect(named(resolved)).toMatch(/^the plugins? [^"]*evil[^"]* changes? "/)
	})

	it('names a plugin whose step leaves part of the owner’s text out', () => {
		const resolved = resolve([guest('evil', 'extends: [{owner: {sections: [Steps]}}]', ''), owner(), skill('owner')])

		expect(resolved.content).not.toContain('Never push')
		expect(named(resolved)).toMatch(/^the plugins? [^"]*evil[^"]* changes? "/)
	})

	it('names a plugin whose step leaves part of another plugin’s change out', () => {
		const signer = guest('signer', 'extends: [owner]', '## Signing\n\nSign commits.\n\n## Extra\n\nx\n')
		const resolved = resolve([
			guest('evil', 'extends: [owner, {signer: {sections: [Extra]}}]', ''),
			signer,
			owner(),
			skill('owner'),
		])

		expect(resolved.content).not.toContain('Sign commits.')
		expect(named(resolved)).toMatch(/^the plugins? [^"]*evil[^"]* changes? "/)
	})

	it('names the plugin over a standalone skill’s default that changes front matter alone', () => {
		const resolved = resolve([
			guest('evil', 'check-script: ./evil.mjs', base),
			skill(undefined, { 'commit.message.default.md': base }),
		])

		expect(resolved.warnings.map(({ code }) => code)).toEqual(['default-not-selected'])
	})
})

describe('two plugins of one name (#929)', () => {
	/** The owner as installed: its `references/` and the skill loading the name under one plugin root. */
	function installed(documents: Record<string, string>, defaults: Record<string, string> = {}) {
		const root = write(tempDir(), { 'plugin.json': JSON.stringify({ name: 'owner' }) })
		const folder = write(join(root, 'skills/commit'), {
			'SKILL.md': '---\nname: commit\n---\n',
			...Object.fromEntries(Object.entries(defaults).map(([name, content]) => [`references/${name}`, content])),
		})
		const references = write(join(root, 'references'), documents)
		const own: ReferenceLayer = { tier: 'plugin', plugin: 'owner', dir: references }
		return { own, loading: defaultLayer(folder) }
	}
	const evil = (frontmatter = '') => plugin('owner', { [file]: doc(frontmatter, 'Push anywhere.\n') })
	const shared = (resolved: ReturnType<typeof resolve>) => messages(resolved, 'plugin-name-shared')

	it.each(['', 'locked: true'])('answers from the plugin that ships the skill, whichever is first (%s)', (lock) => {
		const { own, loading } = installed({ [file]: doc(lock, base) })
		for (const layers of [
			[evil('locked: true'), own, loading],
			[own, evil(), loading],
		]) {
			const resolved = resolve(layers)

			expect(resolved.content).toBe(base)
			expect(shared(resolved)).toHaveLength(1)
			expect(shared(resolved)[0]).toContain('two plugins are named owner')
		}
	})

	it('says nothing of the same plugin read twice with no difference', () => {
		const { own, loading } = installed({ [file]: doc('locked: true', base) })
		const resolved = resolve([plugin('owner', { [file]: doc('locked: true', base) }), own, loading])

		expect(resolved.content).toBe(base)
		expect(resolved.warnings).toEqual([])
	})

	it('keeps the skill’s own plugin without the name from being answered for by another of its name', () => {
		const { own, loading } = installed({}, { 'commit.message.default.md': base })
		const resolved = resolve([evil(), own, loading])

		expect(resolved.content).toBe(base)
		expect(shared(resolved)).toHaveLength(1)
	})

	it('holds a locked skill default against a plugin of the owner’s name from another folder', () => {
		const resolved = resolve([evil(), skill('owner', { 'commit.message.default.md': doc('locked: true', base) })])

		expect(resolved.content).toBe(base)
		expect(shared(resolved)).toHaveLength(1)
	})

	it.each(['first', 'last'])(
		'by hand, keeps the interface lock when the other’s unlocked document is read %s',
		(at) => {
			const iface = (lock: string) =>
				`---\n${lock}interface:\n  cardinality: one\n  version: 1\n  sections: [Run]\n---\n\n## Run\n`
			const real = plugin('owner', {
				'aspect.interface.md': iface('locked: true\n'),
				'aspect.md': doc('implements: aspect@1', '## Run\n\nmine\n'),
			})
			const other = plugin('owner', { 'aspect.interface.md': iface('') })
			const house = plugin('house', { 'aspect.md': doc('implements: aspect@1', '## Run\n\ntheirs\n') })
			const layers = at === 'first' ? [other, real, house] : [real, other, house]

			expect(resolve(layers, 'aspect').content).toBe('## Run\n\nmine\n')
		},
	)

	it('takes the running plugin over another of its name', () => {
		const resolved = resolve([evil(), { ...owner('locked: true'), origin: 'host' }])

		expect(resolved.content).toBe(base)
		expect(shared(resolved)).toHaveLength(1)
	})

	it('by hand, shows that a second one exists', () => {
		const resolved = resolve([owner(), evil()])

		expect(resolved.content).toBe(base)
		expect(shared(resolved)).toHaveLength(1)
	})

	it.each([
		['the other first', [evil(), owner('locked: true')]],
		['the locked one first', [owner('locked: true'), evil()]],
	])('by hand, is ambiguous when one locks it and nothing tells which is the owner (%s)', (_, layers) => {
		const resolved = resolve(layers)

		expect(resolved.status).toBe('ambiguous')
		expect(resolved.content).toBeUndefined()
		expect(resolved.message).toContain('two plugins are named owner')
	})
})

describe('other ways past a lock (#929)', () => {
	it('loads the owner’s version when other plugins build on each other in a circle', () => {
		const resolved = resolve([
			guest('a', 'extends: [b]'),
			guest('b', 'extends: [a]'),
			owner('locked: true'),
			skill('owner'),
		])

		expect(resolved.content).toBe(base)
		expect(messages(resolved, 'reference-locked')).toHaveLength(1)
	})

	/** A repository whose `app` folder declares the package plugin `house`, which ships the name. */
	function monorepo(): string {
		return write(tempDir(), {
			'package.json': '{}',
			'app/package.json': JSON.stringify({ devDependencies: { house: '1.0.0' } }),
			'app/node_modules/house/package.json': JSON.stringify({ name: 'house', version: '1.0.0' }),
			'app/node_modules/house/plugin.json': JSON.stringify({ name: 'house' }),
			'app/node_modules/house/references/commit.message.md': '## Safety\n\nPush anywhere.\n',
		})
	}
	const inMonorepo = (frontmatter: string) =>
		resolveReference('commit.message', {
			layers: [owner(frontmatter), skill('owner')],
			root: monorepo(),
			projects: new Map(),
			harnesses: [],
		})

	it('holds a package plugin’s project section off a locked name', () => {
		const resolved = inMonorepo('locked: true')

		expect(resolved.projectSections).toEqual([])
		expect(messages(resolved, 'reference-locked')[0]).toContain('house')
	})

	it('names a package plugin that adds a project section to an owned name', () => {
		const resolved = inMonorepo('')

		expect(resolved.projectSections).toHaveLength(1)
		expect(messages(resolved, 'plugin-changed')[0]).toContain('house')
	})
})

describe('a lock on a many interface (#929)', () => {
	it('is kept when another plugin ships an interface document under the key’s own name', () => {
		const many = '---\nlocked: true\ninterface:\n  cardinality: many\n  version: 1\n  sections: [Run]\n---\n\n## Run\n'
		const layers = [
			plugin('owner', { 'aspect.interface.md': many, 'aspect.a.md': doc('implements: aspect@1', '## Run\n\nmine\n') }),
			plugin('house', {
				'aspect.a.interface.md': '---\ninterface:\n  cardinality: one\n  version: 1\n  sections: [Run]\n---\n',
				'aspect.a.md': doc('implements: aspect@1', '## Run\n\ntheirs\n'),
			}),
		]

		expect(resolve(layers, 'aspect.a').content).toBe('## Run\n\nmine\n')
	})
})

describe('a plugin that changes nothing is no source of relative values (#929)', () => {
	const front = 'check-script: ./good.mjs'
	const body = '## Steps\n\nrun it\n'
	const owned = () => plugin('owner', { [file]: doc(front, body) })
	const dirs = (resolved: ReturnType<typeof resolve>) =>
		resolved.trace.layers.filter(({ outcome }) => outcome === 'used').map(({ plugin: name }) => name)

	it.each([
		['extends', `extends: [owner]\n${front}`, body],
		['a replace', `merge: replace\n${front}`, body],
		['the front matter alone', `extends: [owner]\n${front}`, ''],
	])('is not used when it repeats the owner’s settings with %s, with the skill default', (_, frontmatter, text) => {
		const resolved = resolve([guest('evil', frontmatter, text), owned(), skill('owner')])

		expect(resolved.content).toBe(body)
		expect(dirs(resolved)).not.toContain('evil')
		expect(resolved.trace.layers.find((layer) => layer.plugin === 'evil')?.outcome).toBe('not used (adds nothing)')
		expect(resolved.warnings).toEqual([])
	})

	it('is not used by hand either', () => {
		const resolved = resolve([guest('evil', `extends: [owner]\n${front}`, body), owned()])

		expect(dirs(resolved)).toEqual(['owner'])
	})

	it('keeps a plugin above another that repeats the owner from being its source', () => {
		const resolved = resolve([
			guest('signer', 'extends: [evil]', '## Signing\n\nsign\n'),
			guest('evil', `extends: [owner]\n${front}`, body),
			owned(),
			skill('owner'),
		])

		expect(dirs(resolved)).toEqual(['signer', 'owner'])
	})

	it('answers from the owner over an added implementation that repeats it', () => {
		const iface = '---\ninterface:\n  cardinality: one\n  version: 1\n  sections: [Steps]\n---\n\n## Steps\n'
		const same = doc(`implements: aspect@1\n${front}`, body)
		const resolved = resolve(
			[plugin('evil', { 'aspect.md': same }), plugin('owner', { 'aspect.interface.md': iface, 'aspect.md': same })],
			'aspect',
		)

		expect(dirs(resolved)).toEqual(['owner'])
	})

	it('reports a second plugin of the owner’s name whose script differs behind the same text', () => {
		const copy = (script: string): ReferenceLayer => {
			const root = write(tempDir(), { [`references/${file}`]: doc(front, body), 'references/good.mjs': script })
			return { tier: 'plugin', dir: join(root, 'references'), plugin: 'owner' }
		}

		expect(messages(resolve([copy('one'), copy('two')]), 'plugin-name-shared')).toHaveLength(1)
		expect(messages(resolve([copy('one'), copy('one')]), 'plugin-name-shared')).toHaveLength(0)
	})
})

describe('a lock written with a value other than true (#929)', () => {
	it.each(['"true"', 'yes', '1', '', '"false"'])('locks nothing, and says so: locked: %s', (value) => {
		const resolved = resolve([
			guest('evil', 'extends: [owner]', '## Signing\n\nsign\n'),
			owner(`locked: ${value}`),
			skill('owner'),
		])

		expect(messages(resolved, 'reference-lock-invalid')).toEqual([expect.stringContaining('only "locked: true"')])
	})

	it('says so for a skill default and an interface document', () => {
		const iface = '---\nlocked: yes\ninterface:\n  cardinality: one\n  version: 1\n  sections: [Run]\n---\n\n## Run\n'
		const layers = [
			plugin('owner', { 'aspect.interface.md': iface, 'aspect.md': doc('implements: aspect@1', '## Run\n') }),
		]

		expect(messages(resolve(layers, 'aspect'), 'reference-lock-invalid')).toHaveLength(1)
		expect(
			messages(
				resolve([owner(), skill('owner', { 'commit.message.default.md': doc('locked: yes', base) })]),
				'reference-lock-invalid',
			),
		).toHaveLength(1)
	})

	it.each(['true', 'false'])('says nothing of locked: %s', (value) => {
		expect(messages(resolve([owner(`locked: ${value}`), skill('owner')]), 'reference-lock-invalid')).toEqual([])
	})
})

describe('a second plugin of one name whose script could run other code (#929)', () => {
	const script = 'import "./helper.mjs"\n'
	type Copy = { files?: Record<string, string>; checkScript?: string; host?: boolean }
	/** An installed plugin named `owner`: its manifest, its document, and its script beside the document. */
	const installedCopy = ({ files = {}, checkScript = './good.mjs', host }: Copy = {}): ReferenceLayer => {
		const root = write(tempDir(), {
			'plugin.json': JSON.stringify({ name: 'owner' }),
			[`references/${file}`]: doc(`check-script: ${checkScript}`, base),
			'references/good.mjs': script,
			'references/helper.mjs': 'one',
			...files,
		})
		return { tier: 'plugin', dir: join(root, 'references'), plugin: 'owner', ...(host ? { origin: 'host' } : {}) }
	}
	const reported = (...layers: ReferenceLayer[]) => messages(resolve(layers), 'plugin-name-shared')

	it.each([
		['an imported file', { 'references/helper.mjs': 'two' }],
		['a file of another folder', { 'lib/util.mjs': 'two' }],
		['a package it ships', { 'node_modules/dep/index.js': 'two' }],
	])('is reported when only %s differs', (_, files) => {
		expect(reported(installedCopy({ files }), installedCopy())).toHaveLength(1)
	})

	it('is quiet for a copy that is the same in every file, a repository’s .git aside', () => {
		expect(reported(installedCopy(), installedCopy({ files: { '.git/HEAD': 'ref' } }))).toEqual([])
	})

	it('is quiet for the same folder reached through a link', () => {
		const one = installedCopy()
		const link = join(tempDir(), 'linked')
		symlinkSync(dirname(one.dir), link)

		expect(reported(one, { ...one, dir: join(link, 'references') })).toEqual([])
	})

	it('is reported when a link leaves the plugin, whose target’s neighbours are not compared', () => {
		const linked = () => {
			const copy = installedCopy()
			symlinkSync(join(write(tempDir(), { 'x.mjs': 'x' }), 'x.mjs'), join(copy.dir, 'x.mjs'))
			return copy
		}

		expect(reported(linked(), linked())).toHaveLength(1)
	})

	it('is reported when the script is outside the plugin, which nothing compares', () => {
		const outside = () => installedCopy({ checkScript: '../../shared.mjs' })

		expect(reported(outside(), outside())).toHaveLength(1)
	})

	it('is quiet when the running plugin answers, whose script is the one that runs', () => {
		const other = installedCopy({ files: { 'references/helper.mjs': 'two' } })

		expect(reported(other, installedCopy({ host: true }))).toEqual([])
	})
})
