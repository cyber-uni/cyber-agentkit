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
		const resolved = resolve(layer('repo', { [`${name}.md`]: doc('merge: replace\nextends: other', '## Create\n\nmine\n') }))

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
