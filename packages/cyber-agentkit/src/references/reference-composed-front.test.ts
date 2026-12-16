import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { describe, expect, it } from 'vitest'
import type { ReferenceLayer } from './reference-layers.js'
import { resolveReference } from './resolve-reference.js'

function layer(tier: ReferenceLayer['tier'], documents: Record<string, string>, plugin?: string): ReferenceLayer {
	const dir = mkdtempSync(join(tmpdir(), 'reference-composed-'))
	for (const [file, content] of Object.entries(documents)) {
		const path = join(dir, file)
		mkdirSync(dirname(path), { recursive: true })
		writeFileSync(path, content)
	}
	return { tier, dir, ...(plugin === undefined ? {} : { plugin }) }
}

const name = 'guide'
const doc = (front: string, body: string) => `---\n${front}\n---\n\n${body}`
const resolve = (...layers: ReferenceLayer[]) => resolveReference(name, layers)
const base = '## Create\n<!-- id: create -->\n\nbase create\n\n## Close\n\nbase close\n'
const optIn = 'metadata:\n  instruction-lang: "1.0"\n  owner: base'

describe('section ids through composition (resolve R170 to R173)', () => {
	it('R170, R171: a layered reference keeps a section id on the line right after its heading', () => {
		const resolved = resolve(
			layer('repo', { [`${name}.md`]: '## Close\n\nmine\n' }),
			layer('plugin', { [`${name}.md`]: base }, 'a'),
		)

		expect(resolved.content).toBe('## Create\n<!-- id: create -->\n\nbase create\n\n## Close\n\nmine\n')
	})

	it('R173: a patch with text and no id of its own keeps the lower id; an id of its own wins', () => {
		const lower = layer('plugin', { [`${name}.md`]: base }, 'a')
		const kept = resolve(layer('repo', { [`${name}.md`]: '## Create\n\nmine\n' }), lower)
		const own = resolve(layer('repo', { [`${name}.md`]: '## Create\n<!-- id: make -->\n\nmine\n' }), lower)

		expect(kept.content).toContain('## Create\n<!-- id: create -->\n\nmine\n')
		expect(own.content).toContain('## Create\n<!-- id: make -->\n\nmine\n')
		expect(own.content).not.toContain('create -->')
	})

	it('R172, R173: an id comment then a merge marker reads both, and combine yields exactly one id comment', () => {
		const resolved = resolve(
			layer('repo', { [`${name}.md`]: '## Create\n<!-- id: create -->\n<!-- merge: combine -->\n\nmore create\n' }),
			layer('plugin', { [`${name}.md`]: base }, 'a'),
		)

		expect(resolved.warnings).toEqual([])
		expect(resolved.content).toContain('## Create\n<!-- id: create -->\n\nbase create\n\nmore create\n')
		expect(resolved.content?.match(/<!-- id: create -->/g)).toHaveLength(1)
		expect(resolved.content).not.toContain('merge:')
	})

	it('R172: a marker then an id comment is read as well, and the id still follows the heading', () => {
		const resolved = resolve(
			layer('repo', { [`${name}.md`]: '## Create\n<!-- merge: combine -->\n<!-- id: create -->\n\nmore\n' }),
			layer('plugin', { [`${name}.md`]: '## Create\n\nbase create\n' }, 'a'),
		)

		expect(resolved.content).toContain('## Create\n<!-- id: create -->\n\nbase create\n\nmore\n')
		expect(resolved.content).not.toContain('merge:')
	})

	it('R173: the joined-text notice stands before the section, never between a heading and its id', () => {
		const resolved = resolve(
			layer('repo', { [`${name}.md`]: '## Create\n<!-- merge: combine -->\n\nmore\n' }),
			layer('plugin', { [`${name}.md`]: base }, 'a'),
		)

		expect(resolved.content).toContain('later text wins.\n\n## Create\n<!-- id: create -->\n\nbase create\n\nmore')
	})

	it('R170: a section only a higher layer holds, and a replaced one, carry their own id', () => {
		const resolved = resolve(
			layer('repo', {
				[`${name}.md`]:
					'## Extra\n<!-- id: extra -->\n\nnew\n\n## Close\n<!-- merge: replace -->\n<!-- id: stop -->\n\nreplaced\n',
			}),
			layer('plugin', { [`${name}.md`]: base }, 'a'),
		)

		expect(resolved.content).toContain('## Extra\n<!-- id: extra -->\n\nnew\n')
		expect(resolved.content).toContain('## Close\n<!-- id: stop -->\n\nreplaced\n')
	})

	it('R178: a replace marker takes only the id of its own layer, none from the layer below', () => {
		const resolved = resolve(
			layer('repo', { [`${name}.md`]: '## Create\n<!-- merge: replace -->\n\nreplaced\n' }),
			layer('plugin', { [`${name}.md`]: base }, 'a'),
		)

		expect(resolved.content).toContain('## Create\n\nreplaced\n')
		expect(resolved.content).not.toContain('id: create')
	})

	it('R179: a comment that spans lines is plain text of the section, not moved after the heading nor kept across layers', () => {
		const multi = '## Create\n\n<!-- id:\ncreate -->\n\ntext\n'
		const alone = resolve(layer('plugin', { [`${name}.md`]: multi }, 'a'))
		expect(alone.content).toBe(multi)

		const layered = resolve(
			layer('repo', { [`${name}.md`]: '## Create\n<!-- merge: replace -->\n\nmine\n' }),
			layer('plugin', { [`${name}.md`]: multi }, 'a'),
		)
		expect(layered.content).not.toContain('id:')
	})

	it('R171: a section with an id and no text renders its id directly after the heading', () => {
		const resolved = resolve(
			layer('repo', { [`${name}.md`]: '## Close\n<!-- id: close -->\n' }),
			layer('plugin', { [`${name}.md`]: base }, 'a'),
		)

		expect(resolved.content).toContain('## Close\n<!-- id: close -->\n\nbase close\n')
	})
})

describe('annotation comments of nested sections through composition (resolve R170 to R173, R179)', () => {
	const nested = '# Front guide\n\n## Tone\n<!-- id: tone -->\n\nbase\n\n### Voice\n<!-- id: voice -->\n\nbase voice\n'
	const lower = () => layer('plugin', { [`${name}.md`]: nested }, 'a')

	it('R170, R173: a section nested under a matched parent keeps its id when an override patches its text', () => {
		const resolved = resolve(layer('repo', { [`${name}.md`]: '# Front guide\n\n## Tone\n\nTone override.\n' }), lower())

		expect(resolved.content).toContain('## Tone\n<!-- id: tone -->\n\nTone override.\n')
	})

	it('R170, R173: a section two levels under a matched parent keeps its id, through a plugin-tier override too', () => {
		const repo = resolve(
			layer('repo', { [`${name}.md`]: '# Front guide\n\n## Tone\n\n### Voice\n\nVoice override.\n' }),
			lower(),
		)
		const plugin = resolve(
			layer('plugin', { [`${name}.md`]: '# Front guide\n\n## Tone\n\n### Voice\n\nVoice override.\n' }, 'b'),
			{ ...layer('default', { [`${name}.default.md`]: nested }), skill: 'demo' },
		)

		for (const resolved of [repo, plugin]) {
			expect(resolved.content).toContain('### Voice\n<!-- id: voice -->\n\nVoice override.\n')
			expect(resolved.content).toContain('## Tone\n<!-- id: tone -->\n')
		}
	})

	it('R173: a nested section whose override carries its own id takes it, and a replace marker drops the lower id (R178)', () => {
		const own = resolve(
			layer('repo', { [`${name}.md`]: '# Front guide\n\n## Tone\n<!-- id: mood -->\n\nmine\n' }),
			lower(),
		)
		const replaced = resolve(
			layer('repo', { [`${name}.md`]: '# Front guide\n\n## Tone\n<!-- merge: replace -->\n\nmine\n' }),
			lower(),
		)

		expect(own.content).toContain('## Tone\n<!-- id: mood -->\n\nmine\n')
		expect(own.content).not.toContain('id: tone')
		expect(replaced.content).toContain('## Tone\n\nmine\n')
		expect(replaced.content).not.toContain('id: tone')
	})

	it('R171, R173: a depends-only comment and an id comment stay on the lines after the heading', () => {
		const lowerLayer = layer(
			'plugin',
			{ [`${name}.md`]: '## A\n<!-- id: a -->\n<!-- depends: #b -->\n\nbase a\n\n## B\n<!-- id: b -->\n\nbase b\n' },
			'a',
		)
		const resolved = resolve(layer('repo', { [`${name}.md`]: '## B\n\nmine\n' }), lowerLayer)

		expect(resolved.content).toBe(
			'## A\n<!-- id: a -->\n<!-- depends: #b -->\n\nbase a\n\n## B\n<!-- id: b -->\n\nmine\n',
		)
	})

	it('R171, R173: a depends-only comment is kept through a patch, and an own annotation set wins', () => {
		const lowerLayer = layer('plugin', { [`${name}.md`]: '## A\n<!-- depends: #b -->\n\nbase a\n' }, 'a')
		const kept = resolve(layer('repo', { [`${name}.md`]: '## A\n\nmine\n' }), lowerLayer)
		const own = resolve(layer('repo', { [`${name}.md`]: '## A\n<!-- depends: #c -->\n\nmine\n' }), lowerLayer)

		expect(kept.content).toBe('## A\n<!-- depends: #b -->\n\nmine\n')
		expect(own.content).toBe('## A\n<!-- depends: #c -->\n\nmine\n')
	})

	it('R172: a depends-only comment then a merge marker reads both, and the marker is no part of the result', () => {
		const resolved = resolve(
			layer('repo', { [`${name}.md`]: '## A\n<!-- depends: #b -->\n<!-- merge: combine -->\n\nmore\n' }),
			layer('plugin', { [`${name}.md`]: '## A\n<!-- id: a -->\n\nbase a\n' }, 'a'),
		)

		expect(resolved.warnings).toEqual([])
		expect(resolved.content).toContain('## A\n<!-- depends: #b -->\n\nbase a\n\nmore\n')
		expect(resolved.content).not.toContain('merge:')
	})

	it('R179: a comment after a blank line is body text: composition gives no section an id or an edge', () => {
		const text = '## A\n\n<!-- id: a -->\n\n## B\n<!-- id: b -->\n\nbase b\n'
		const resolved = resolve(
			layer('repo', { [`${name}.md`]: '## B\n\nmine\n' }),
			layer('plugin', { [`${name}.md`]: text }, 'a'),
		)

		expect(resolved.content).toBe('## A\n\n<!-- id: a -->\n\n## B\n<!-- id: b -->\n\nmine\n')
		const patched = resolve(
			layer('repo', { [`${name}.md`]: '## A\n\nmine\n' }),
			layer('plugin', { [`${name}.md`]: text }, 'a'),
		)
		expect(patched.content).toContain('## A\n\nmine\n')
	})
})

describe('composed front matter (resolve R174 to R176, reference K49)', () => {
	it('R174: metadata merges one level deep, so an override keeps the opt-in it does not set', () => {
		const resolved = resolve(
			layer('repo', { [`${name}.md`]: doc('metadata:\n  owner: mine\n  extra: 1', '## Create\n\nmine\n') }),
			layer('plugin', { [`${name}.md`]: doc(optIn, base) }, 'a'),
		)

		expect(resolved.metadata).toEqual({ metadata: { 'instruction-lang': '1.0', owner: 'mine', extra: 1 } })
	})

	it('R174: an override that sets the opt-in replaces it', () => {
		const resolved = resolve(
			layer('repo', { [`${name}.md`]: doc('metadata:\n  instruction-lang: "1.1"', '## Create\n\nmine\n') }),
			layer('plugin', { [`${name}.md`]: doc(optIn, base) }, 'a'),
		)

		expect(resolved.metadata).toEqual({ metadata: { 'instruction-lang': '1.1', owner: 'base' } })
	})

	it('R175, UC1.23: a layer whose metadata is not a map contributes no keys and warns, and the rest is used', () => {
		const resolved = resolve(
			layer('repo', { [`${name}.md`]: doc('metadata: plain\ndescription: mine', '## Create\n\nmine\n') }),
			layer('plugin', { [`${name}.md`]: doc(optIn, base) }, 'a'),
		)

		expect(resolved.warnings.map(({ code }) => code)).toEqual(['frontmatter-invalid'])
		expect(resolved.metadata).toEqual({ description: 'mine', metadata: { 'instruction-lang': '1.0', owner: 'base' } })
		expect(resolved.content).toContain('mine')
	})

	it('R176: a layer with merge: replace composes over nothing, so the lower layers metadata is dropped', () => {
		const resolved = resolve(
			layer('repo', { [`${name}.md`]: doc('merge: replace\nmetadata:\n  owner: mine', '## Create\n\nmine\n') }),
			layer('plugin', { [`${name}.md`]: doc(optIn, base) }, 'a'),
		)

		expect(resolved.metadata).toEqual({ metadata: { owner: 'mine' } })
	})

	it('R237: a layer whose front matter holds only merge and extends adds no key to the composed front matter', () => {
		const resolved = resolve(
			layer('repo', { [`${name}.md`]: doc('merge: replace\nextends: other', '## Create\n\nmine\n') }),
		)

		expect(resolved.metadata ?? {}).toEqual({})
	})

	it('R176: a layer with merge: remove drops the metadata below it, and a layer above it still adds its own', () => {
		const resolved = resolve(
			layer('user', { [`${name}.md`]: doc('metadata:\n  owner: top', '## Create\n\ntop\n') }),
			layer('repo', { [`${name}.md`]: doc('merge: remove', '') }),
			layer('plugin', { [`${name}.md`]: doc(optIn, base) }, 'a'),
		)

		expect(resolved.metadata).toEqual({ metadata: { owner: 'top' } })
	})
})
