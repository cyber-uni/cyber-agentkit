import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { formatInstructionFile } from '../instruction-language/format-instruction-file.js'
import { parseInstructionFile } from '../instruction-language/parse-instruction-file.js'
import { givenFront } from '../skill-design/dependency-closure.js'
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
const base = '## Create\n<!-- ail plugin: p:create -->\n\nbase create\n\n## Close\n\nbase close\n'
const optInComment = '<!-- ail 1.0 -->'
/** The id path the instruction parser reads for a document's first section: a claim is read only in an `AGENTS.md`. */
const idOf = (body: string) => parseInstructionFile(`${optInComment}\n\n${body}`, 'AGENTS.md')?.sections[0]?.idPath
const optIn = 'metadata:\n  ail: "1.0"\n  owner: base'

describe('section ids through composition (resolve R170 to R173)', () => {
	it('R170, R171: a layered reference keeps a section id after its heading, one blank line between', () => {
		const resolved = resolve(
			layer('repo', { [`${name}.md`]: '## Close\n\nmine\n' }),
			layer('plugin', { [`${name}.md`]: base }, 'a'),
		)

		expect(resolved.content).toBe('## Create\n\n<!-- ail plugin: p:create -->\n\nbase create\n\n## Close\n\nmine\n')
	})

	it('heading-block R5: composition keeps a blank line after a heading run when the source had one, and writes none when it had none', () => {
		const tight = resolve(
			layer('repo', { [`${name}.md`]: '## Other\n\nmine\n' }),
			layer(
				'plugin',
				{ [`${name}.md`]: `${optInComment}\n\n## Tone\n<!-- ail plugin: p:tone -->\nBe brief.\n\n## Other\n\nbase\n` },
				'a',
			),
		)
		expect(tight.content).toBe(
			`${optInComment}\n\n## Tone\n\n<!-- ail plugin: p:tone -->\nBe brief.\n\n## Other\n\nmine\n`,
		)
		expect(formatInstructionFile(tight.content ?? '', 'AGENTS.md')).toEqual({
			status: 'canonical',
			text: tight.content,
		})
		const spaced = resolve(
			layer('repo', { [`${name}.md`]: '## Other\n\nmine\n' }),
			layer(
				'plugin',
				{
					[`${name}.md`]: `${optInComment}\n\n## Tone\n<!-- ail plugin: p:tone -->\n\nBe brief.\n\n## Other\n\nbase\n`,
				},
				'a',
			),
		)
		expect(spaced.content).toBe(
			`${optInComment}\n\n## Tone\n\n<!-- ail plugin: p:tone -->\n\nBe brief.\n\n## Other\n\nmine\n`,
		)
		expect(formatInstructionFile(spaced.content ?? '', 'AGENTS.md')).toEqual({
			status: 'canonical',
			text: spaced.content,
		})
	})

	it('R173: a patch with text and no id of its own keeps the lower id; an id of its own wins', () => {
		const lower = layer('plugin', { [`${name}.md`]: base }, 'a')
		const kept = resolve(layer('repo', { [`${name}.md`]: '## Create\n\nmine\n' }), lower)
		const own = resolve(layer('repo', { [`${name}.md`]: '## Create\n<!-- ail plugin: p:make -->\n\nmine\n' }), lower)

		expect(kept.content).toContain('## Create\n\n<!-- ail plugin: p:create -->\n\nmine\n')
		expect(own.content).toContain('## Create\n\n<!-- ail plugin: p:make -->\n\nmine\n')
		expect(own.content).not.toContain('create -->')
	})

	it('R172, R173: an id comment then a merge marker reads both, and combine yields exactly one id comment', () => {
		const resolved = resolve(
			layer('repo', {
				[`${name}.md`]: '## Create\n<!-- ail plugin: p:create -->\n<!-- merge: combine -->\n\nmore create\n',
			}),
			layer('plugin', { [`${name}.md`]: base }, 'a'),
		)

		expect(resolved.warnings).toEqual([])
		expect(resolved.content).toContain('## Create\n\n<!-- ail plugin: p:create -->\n\nbase create\n\nmore create\n')
		expect(resolved.content?.match(/<!-- ail plugin: p:create -->/g)).toHaveLength(1)
		expect(resolved.content).not.toContain('merge:')
	})

	it('R172: a marker then an id comment is read as well, and the id still follows the heading', () => {
		const resolved = resolve(
			layer('repo', { [`${name}.md`]: '## Create\n<!-- merge: combine -->\n<!-- ail plugin: p:create -->\n\nmore\n' }),
			layer('plugin', { [`${name}.md`]: '## Create\n\nbase create\n' }, 'a'),
		)

		expect(resolved.content).toContain('## Create\n\n<!-- ail plugin: p:create -->\n\nbase create\n\nmore\n')
		expect(resolved.content).not.toContain('merge:')
	})

	it('R173: the joined-text notice stands before the section, never between a heading and its id', () => {
		const resolved = resolve(
			layer('repo', { [`${name}.md`]: '## Create\n<!-- merge: combine -->\n\nmore\n' }),
			layer('plugin', { [`${name}.md`]: base }, 'a'),
		)

		expect(resolved.content).toContain(
			'later text wins.\n\n## Create\n\n<!-- ail plugin: p:create -->\n\nbase create\n\nmore',
		)
	})

	it('R170: a section only a higher layer holds, and a replaced one, carry their own id', () => {
		const resolved = resolve(
			layer('repo', {
				[`${name}.md`]:
					'## Extra\n<!-- ail plugin: p:extra -->\n\nnew\n\n## Close\n<!-- merge: replace -->\n<!-- ail plugin: p:stop -->\n\nreplaced\n',
			}),
			layer('plugin', { [`${name}.md`]: base }, 'a'),
		)

		expect(resolved.content).toContain('## Extra\n\n<!-- ail plugin: p:extra -->\n\nnew\n')
		expect(resolved.content).toContain('## Close\n\n<!-- ail plugin: p:stop -->\n\nreplaced\n')
	})

	it('R178: a replace marker takes only the id of its own layer, none from the layer below', () => {
		const resolved = resolve(
			layer('repo', { [`${name}.md`]: '## Create\n<!-- merge: replace -->\n\nreplaced\n' }),
			layer('plugin', { [`${name}.md`]: base }, 'a'),
		)

		expect(resolved.content).toContain('## Create\n\nreplaced\n')
		expect(resolved.content).not.toContain('plugin: p:create')
	})

	it('R178: an id comment that spans lines is kept alone and dropped under a replace marker, as a one-line one is', () => {
		const multi = '## Create\n\n<!-- ail plugin:\np:create -->\n\ntext\n'
		const alone = resolve(layer('plugin', { [`${name}.md`]: multi }, 'a'))
		expect(alone.content).toBe(multi)

		const layered = resolve(
			layer('repo', { [`${name}.md`]: '## Create\n<!-- merge: replace -->\n\nmine\n' }),
			layer('plugin', { [`${name}.md`]: multi }, 'a'),
		)
		expect(layered.content).not.toContain('plugin:')
	})

	it('R171, R173: an id comment over two lines is the section id, kept through a patch as the parser reads it', () => {
		const lower = '## Tone\n\n<!-- ail plugin:\n  p:tone -->\n\nBe brief.\n'
		const resolved = resolve(
			layer('repo', { [`${name}.md`]: '## Tone\n\nBe very brief.\n' }),
			layer('plugin', { [`${name}.md`]: lower }, 'a'),
		)

		expect(idOf(lower)).toBe('p:tone')
		expect(resolved.content).toBe('## Tone\n\n<!-- ail plugin: p:tone -->\n\nBe very brief.\n')
		expect(formatInstructionFile(`${optInComment}\n\n${resolved.content}`, 'AGENTS.md')).toMatchObject({
			status: 'canonical',
		})
		expect(idOf(resolved.content as string)).toBe('p:tone')
	})

	it('R171, R173: an id comment with text after it is the section id, kept through a patch as written', () => {
		const lower = '## Tone\n\n<!-- ail plugin: p:tone --> note\n\nBe brief.\n'
		const resolved = resolve(
			layer('repo', { [`${name}.md`]: '## Tone\n\nBe very brief.\n' }),
			layer('plugin', { [`${name}.md`]: lower }, 'a'),
		)

		expect(idOf(lower)).toBe('p:tone')
		expect(resolved.content).toBe('## Tone\n\n<!-- ail plugin: p:tone --> note\n\nBe very brief.\n')
		expect(formatInstructionFile(`${optInComment}\n\n${resolved.content}`, 'AGENTS.md')).toMatchObject({
			status: 'canonical',
		})
		expect(idOf(resolved.content as string)).toBe('p:tone')
	})

	it('R171, R173: an upper layer with an annotation of its own keeps only the id of a two-line or trailing-text lower one', () => {
		for (const comment of [
			'<!-- ail plugin:\n  p:tone; owner: base -->',
			'<!-- ail plugin: p:tone; owner: base --> note',
		]) {
			const resolved = resolve(
				layer('repo', { [`${name}.md`]: '## Tone\n<!-- ail owner: me -->\n\nmine\n' }),
				layer('plugin', { [`${name}.md`]: `## Tone\n\n${comment}\n\nbase\n` }, 'a'),
			)

			expect(resolved.content).toBe('## Tone\n\n<!-- ail plugin: p:tone; owner: me -->\n\nmine\n')
		}
	})

	it('R171: a section with an id and no text renders its id after the heading in the canonical form of format', () => {
		const resolved = resolve(
			layer('repo', { [`${name}.md`]: '## Close\n<!-- ail plugin: p:close -->\n' }),
			layer('plugin', { [`${name}.md`]: base }, 'a'),
		)

		expect(resolved.content).toContain('## Close\n\n<!-- ail plugin: p:close -->\n\nbase close\n')
	})
})

describe('annotation comments of nested sections through composition (resolve R170 to R173, R179)', () => {
	const nested =
		'# Front guide\n\n## Tone\n<!-- ail plugin: p:tone -->\n\nbase\n\n### Voice\n<!-- ail plugin: p:voice -->\n\nbase voice\n'
	const lower = () => layer('plugin', { [`${name}.md`]: nested }, 'a')

	it('R170, R173: a section nested under a matched parent keeps its id when an override patches its text', () => {
		const resolved = resolve(layer('repo', { [`${name}.md`]: '# Front guide\n\n## Tone\n\nTone override.\n' }), lower())

		expect(resolved.content).toContain('## Tone\n\n<!-- ail plugin: p:tone -->\n\nTone override.\n')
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
			expect(resolved.content).toContain('### Voice\n\n<!-- ail plugin: p:voice -->\n\nVoice override.\n')
			expect(resolved.content).toContain('## Tone\n\n<!-- ail plugin: p:tone -->\n')
		}
	})

	it('R6: an override that only passes through a section to reach a deeper one keeps that section text and id', () => {
		const resolved = resolve(
			layer('repo', { [`${name}.md`]: '# Front guide\n\n## Tone\n\n### Voice\n\nVoice override.\n' }),
			lower(),
		)

		expect(resolved.content).toBe(
			'# Front guide\n\n## Tone\n\n<!-- ail plugin: p:tone -->\n\nbase\n\n### Voice\n\n<!-- ail plugin: p:voice -->\n\nVoice override.\n',
		)
	})

	it('R7, R178: a replace marker two levels down matches the lower section, without a warning, as one level down does', () => {
		const marker = '<!-- merge: replace -->'
		const resolved = resolve(
			layer('repo', { [`${name}.md`]: `# Front guide\n\n## Tone\n\n### Voice\n${marker}\n\nmine\n` }),
			lower(),
		)

		expect(resolved.content).toBe(
			'# Front guide\n\n## Tone\n\n<!-- ail plugin: p:tone -->\n\nbase\n\n### Voice\n\nmine\n',
		)
		expect(resolved.warnings).toEqual([])
	})

	it('R173: a nested section whose override carries its own id takes it, and a replace marker drops the lower id (R178)', () => {
		const own = resolve(
			layer('repo', { [`${name}.md`]: '# Front guide\n\n## Tone\n<!-- ail plugin: p:mood -->\n\nmine\n' }),
			lower(),
		)
		const replaced = resolve(
			layer('repo', { [`${name}.md`]: '# Front guide\n\n## Tone\n<!-- merge: replace -->\n\nmine\n' }),
			lower(),
		)

		expect(own.content).toContain('## Tone\n\n<!-- ail plugin: p:mood -->\n\nmine\n')
		expect(own.content).not.toContain('plugin: p:tone')
		expect(replaced.content).toContain('## Tone\n\nmine\n')
		expect(replaced.content).not.toContain('plugin: p:tone')
	})

	it('R171, R173, R180: a depends-only comment and an id comment stay after the heading, as one comment', () => {
		const lowerLayer = layer(
			'plugin',
			{
				[`${name}.md`]:
					'## A\n<!-- ail plugin: p:a -->\n<!-- ail depends: #b -->\n\nbase a\n\n## B\n<!-- ail plugin: p:b -->\n\nbase b\n',
			},
			'a',
		)
		const resolved = resolve(layer('repo', { [`${name}.md`]: '## B\n\nmine\n' }), lowerLayer)

		expect(resolved.content).toBe(
			'## A\n\n<!-- ail depends: #b; plugin: p:a -->\n\nbase a\n\n## B\n\n<!-- ail plugin: p:b -->\n\nmine\n',
		)
	})

	it('R171, R173: a depends-only comment is kept through a patch, and an own depends replaces it', () => {
		const lowerLayer = layer('plugin', { [`${name}.md`]: '## A\n<!-- ail depends: #b -->\n\nbase a\n' }, 'a')
		const kept = resolve(layer('repo', { [`${name}.md`]: '## A\n\nmine\n' }), lowerLayer)
		const own = resolve(layer('repo', { [`${name}.md`]: '## A\n<!-- ail depends: #c -->\n\nmine\n' }), lowerLayer)

		expect(kept.content).toBe('## A\n\n<!-- ail depends: #b -->\n\nmine\n')
		expect(own.content).toBe('## A\n\n<!-- ail depends: #c -->\n\nmine\n')
	})

	it('R172: a depends-only comment then a merge marker reads both, and the marker is no part of the result', () => {
		const resolved = resolve(
			layer('repo', { [`${name}.md`]: '## A\n<!-- ail depends: #b -->\n<!-- merge: combine -->\n\nmore\n' }),
			layer('plugin', { [`${name}.md`]: '## A\n<!-- ail plugin: p:a -->\n\nbase a\n' }, 'a'),
		)

		expect(resolved.warnings).toEqual([])
		// the upper depends replaces the lower set but its id (R173), written with it as one comment (R180)
		expect(resolved.content).toContain('## A\n\n<!-- ail depends: #b; plugin: p:a -->\n\nbase a\n\nmore\n')
		expect(resolved.content).not.toContain('merge:')
	})

	it('R179: a comment after body text is body text: composition gives no section an id or an edge', () => {
		const text = '## A\n\nintro\n\n<!-- ail plugin: p:a -->\n\n## B\n<!-- ail plugin: p:b -->\n\nbase b\n'
		const resolved = resolve(
			layer('repo', { [`${name}.md`]: '## B\n\nmine\n' }),
			layer('plugin', { [`${name}.md`]: text }, 'a'),
		)

		expect(resolved.content).toBe(
			'## A\n\nintro\n\n<!-- ail plugin: p:a -->\n\n## B\n\n<!-- ail plugin: p:b -->\n\nmine\n',
		)
		const patched = resolve(
			layer('repo', { [`${name}.md`]: '## A\n\nmine\n' }),
			layer('plugin', { [`${name}.md`]: text }, 'a'),
		)
		expect(patched.content).toContain('## A\n\nmine\n')
		expect(patched.content).not.toContain('plugin: p:a')
	})

	it('R171, R173: a depends comment after a blank line below an annotation is kept through a patch, as the parser reads it', () => {
		const resolved = resolve(
			layer('repo', { [`${name}.md`]: '## A\n\nmine\n' }),
			layer(
				'plugin',
				{ [`${name}.md`]: '## A\n<!-- ail plugin: p:a -->\n\n<!-- ail depends: #b -->\n\nbase a\n' },
				'a',
			),
		)

		expect(resolved.content).toBe('## A\n\n<!-- ail depends: #b; plugin: p:a -->\n\nmine\n')
	})

	it('R185: a comment indented four spaces under a heading is text: no id is read from it, and nothing moves', () => {
		const text = '## A\n    <!-- ail plugin: p:a -->\n\nbase a\n'
		const patched = resolve(
			layer('repo', { [`${name}.md`]: '## A\n\nmine\n' }),
			layer('plugin', { [`${name}.md`]: text }, 'a'),
		)
		const untouched = resolve(
			layer('repo', { [`${name}.md`]: '## Other\n\nmine\n' }),
			layer('plugin', { [`${name}.md`]: text }, 'a'),
		)

		expect(patched.content).toBe('## A\n\nmine\n')
		expect(untouched.content).toContain('## A\n\n    <!-- ail plugin: p:a -->\n\nbase a\n')
		const model = parseInstructionFile(`${optInComment}\n\n${untouched.content}`, 'AGENTS.md')
		expect(model?.sections.map(({ namespace }) => namespace).filter(Boolean)).toEqual([])
	})

	it("R171, R173: an annotation after a blank line under its heading is the section's own, and its id stays through a patch", () => {
		const lower = layer('plugin', { [`${name}.md`]: '## Tone\n\n<!-- ail plugin: p:tone -->\n\nbe brief\n' }, 'a')
		const patched = resolve(layer('repo', { [`${name}.md`]: '## Tone\n\nbe kind\n' }), lower)
		const untouched = resolve(layer('repo', { [`${name}.md`]: '## Other\n\nmine\n' }), lower)

		expect(patched.content).toBe('## Tone\n\n<!-- ail plugin: p:tone -->\n\nbe kind\n')
		expect(untouched.content).toBe('## Tone\n\n<!-- ail plugin: p:tone -->\n\nbe brief\n\n## Other\n\nmine\n')
		const model = parseInstructionFile(`${optInComment}\n\n${patched.content}`, `ref:${name}`)
		expect(model?.sections.map(({ id }) => id)).toEqual(['tone'])
	})

	it("R172, R182: blank lines before a marker or another tool's comment still let the annotation after them be read", () => {
		const lower = layer(
			'plugin',
			{ [`${name}.md`]: '## A\n\n<!-- toc: false -->\n<!-- ail plugin: p:a -->\n\nbase a\n' },
			'a',
		)
		const upper = layer('repo', { [`${name}.md`]: '## A\n\n<!-- merge: combine -->\n<!-- ail owner: me -->\n\nmore\n' })
		const resolved = resolve(upper, lower)

		expect(resolved.warnings).toEqual([])
		expect(resolved.content).toContain(
			'## A\n\n<!-- toc: false -->\n<!-- ail plugin: p:a; owner: me -->\n\nbase a\n\nmore\n',
		)
	})

	it("R181: another tool's comment after a blank line, with no annotation after it, stays body text as written", () => {
		const resolved = resolve(
			layer('repo', { [`${name}.md`]: '## B\n\nmine\n' }),
			layer('plugin', { [`${name}.md`]: '## A\n\n<!-- toc: false -->\n\nbase a\n\n## B\n\nbase b\n' }, 'a'),
		)

		expect(resolved.content).toBe('## A\n\n<!-- toc: false -->\n\nbase a\n\n## B\n\nmine\n')
	})

	it("R183: another tool's comment over more than one line after a blank line, with no annotation after it, stays body text as written", () => {
		const resolved = resolve(
			layer('repo', { [`${name}.md`]: '## B\n\nmine\n' }),
			layer('plugin', { [`${name}.md`]: '## A\n\n<!-- toc:\nfalse -->\n\nbase a\n\n## B\n\nbase b\n' }, 'a'),
		)

		expect(resolved.content).toBe('## A\n\n<!-- toc:\nfalse -->\n\nbase a\n\n## B\n\nmine\n')
	})

	it("R182: another tool's comment over more than one line before an annotation does not stop it being the section's own", () => {
		const resolved = resolve(
			layer('repo', { [`${name}.md`]: '## A\n\nmine\n' }),
			layer('plugin', { [`${name}.md`]: '## A\n\n<!-- toc:\nfalse -->\n<!-- ail plugin: p:a -->\n\nbase a\n' }, 'a'),
		)

		expect(resolved.content).toBe('## A\n\n<!-- ail plugin: p:a -->\n\nmine\n')
	})
})

describe('composed front matter (resolve R174 to R176, reference K49)', () => {
	it('R174: metadata merges one level deep, so an override keeps the opt-in it does not set', () => {
		const resolved = resolve(
			layer('repo', { [`${name}.md`]: doc('metadata:\n  owner: mine\n  extra: 1', '## Create\n\nmine\n') }),
			layer('plugin', { [`${name}.md`]: doc(optIn, base) }, 'a'),
		)

		expect(resolved.metadata).toEqual({ metadata: { ail: '1.0', owner: 'mine', extra: 1 } })
	})

	it('R174: an override that sets the opt-in replaces it', () => {
		const resolved = resolve(
			layer('repo', { [`${name}.md`]: doc('metadata:\n  ail: "1.1"', '## Create\n\nmine\n') }),
			layer('plugin', { [`${name}.md`]: doc(optIn, base) }, 'a'),
		)

		expect(resolved.metadata).toEqual({ metadata: { ail: '1.1', owner: 'base' } })
	})

	it('R175, UC1.23: a layer whose metadata is not a map contributes no keys and warns, and the rest is used', () => {
		const resolved = resolve(
			layer('repo', { [`${name}.md`]: doc('metadata: plain\ndescription: mine', '## Create\n\nmine\n') }),
			layer('plugin', { [`${name}.md`]: doc(optIn, base) }, 'a'),
		)

		expect(resolved.warnings.map(({ code }) => code)).toEqual(['frontmatter-invalid'])
		expect(resolved.metadata).toEqual({ description: 'mine', metadata: { ail: '1.0', owner: 'base' } })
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

	it('R237: a layer whose front matter holds only notice, aliases, or declined adds no key to the front matter a run reads', () => {
		for (const [front, load] of [
			['notice: "Generated."', {}],
			['aliases: [old.guide]', { aliases: ['old.guide'] }],
			['declined: [other]', { declined: ['other'] }],
			[
				'notice: "Generated."\naliases: [old.guide]\ndeclined: [other]',
				{ aliases: ['old.guide'], declined: ['other'] },
			],
		] as const) {
			const resolved = resolve(layer('plugin', { [`${name}.md`]: doc(front, '## Create\n\nmine\n') }, 'b'), {
				...layer('default', { [`${name}.default.md`]: `<!-- ail 1.0 -->\n${base}` }),
				skill: 'demo',
			})
			// `reference load --metadata` prints the composed front matter as before: `notice` is left out there, while
			// `aliases` and `declined` stay; the run reads it without any record key (instruction-model K11).
			expect(resolved.metadata ?? {}, front).toEqual(load)
			expect(givenFront(resolved.metadata), front).toBeUndefined()
		}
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

describe('an upper annotation set replaces the lower one across layers (resolve R171, R173, R178)', () => {
	const head = '<!-- ail 1.0 -->\n'
	const tone = (annotations: string, text = 'base') => `## Tone\n\n${annotations}\n\n${text}\n`
	const ids = (content: string | undefined) =>
		parseInstructionFile(content ?? '', `ref:${name}`)?.sections.map(({ id }) => id)

	it('R173: an override that writes only depends keeps the lower id, and the instruction parser reads both', () => {
		const resolved = resolve(
			layer(
				'plugin',
				{ [`${name}.md`]: '---\nmerge: patch\n---\n# Guide\n\n## Tone\n<!-- ail depends: #style -->\n\nNew tone.\n' },
				'b',
			),
			{
				...layer('default', {
					[`${name}.default.md`]: `${head}# Guide\n\n## Tone\n<!-- ail plugin: p:tone -->\n\nbase\n\n## Style\n<!-- ail plugin: p:style -->\n\nPlain.\n`,
				}),
				skill: 'demo',
			},
		)

		expect(resolved.content).toContain('## Tone\n\n<!-- ail depends: #style; plugin: p:tone -->\n\nNew tone.\n')
		const model = parseInstructionFile(resolved.content ?? '', `ref:${name}`)
		expect(model?.sections.map(({ id }) => id)).toEqual(['guide', 'tone', 'style'])
		expect(model?.edges).toMatchObject([{ section: 1, target: '#style', status: 'resolved' }])
	})

	it('R173, R180: an upper layer that writes any annotation replaces the lower set, and the lower id stays', () => {
		const lower = layer(
			'plugin',
			{ [`${name}.md`]: tone('<!-- ail todo: rewrite this -->\n<!-- ail plugin: p:a -->\n<!-- ail depends: #b -->') },
			'a',
		)
		const resolved = resolve(layer('repo', { [`${name}.md`]: tone('<!-- ail owner: me -->', 'mine') }), lower)
		const own = resolve(layer('repo', { [`${name}.md`]: tone('<!-- ail plugin: p:mood -->', 'mine') }), lower)

		expect(resolved.content).toBe(tone('<!-- ail plugin: p:a; owner: me -->', 'mine'))
		expect(own.content).toBe(tone('<!-- ail plugin: p:mood -->', 'mine'))
	})

	it('R180: where the lower id shares a line with other keys, only the id is carried', () => {
		const lower = layer('plugin', { [`${name}.md`]: tone('<!-- ail depends: #b; plugin: p:a -->') }, 'a')
		const resolved = resolve(
			layer('repo', { [`${name}.md`]: tone('<!-- ail owner: me; audience: all -->', 'mine') }),
			lower,
		)

		expect(resolved.content).toBe(tone('<!-- ail plugin: p:a; owner: me; audience: all -->', 'mine'))
	})

	it("R180: an upper layer's annotation with text after it is kept as written, the lower id carried alone in canonical form", () => {
		const lower = layer('plugin', { [`${name}.md`]: tone('<!-- ail depends: #b; plugin: p:a -->') }, 'a')
		const upper = '<!-- ail owner: me --> note\n<!-- ail audience:\n  all -->'
		const resolved = resolve(layer('repo', { [`${name}.md`]: tone(upper, 'mine') }), lower)

		expect(resolved.content).toBe(tone(`<!-- ail plugin: p:a -->\n${upper}`, 'mine'))
		expect(formatInstructionFile(`${head}\n${resolved.content}`, 'AGENTS.md')).toMatchObject({ status: 'canonical' })
		expect(idOf(resolved.content as string)).toBe('p:a')
	})

	it('R171: a comment without the tag is no annotation, so an upper layer that writes only one keeps the lower set', () => {
		const lower = layer('plugin', { [`${name}.md`]: tone('<!-- ail depends: #b; plugin: p:a -->') }, 'a')
		const resolved = resolve(
			layer('repo', { [`${name}.md`]: tone('<!-- plugin: p:mood; owner: me -->', 'mine') }),
			lower,
		)
		expect(resolved.content).toContain('<!-- ail depends: #b; plugin: p:a -->')
		expect(resolved.content).not.toContain('<!-- ail plugin: p:mood')
	})

	it('R173, R180: an upper layer that writes no annotation keeps the lower set, as one comment in canonical form', () => {
		const lower = layer(
			'plugin',
			{ [`${name}.md`]: tone('<!-- ail todo: x -->\n<!-- ail depends: #b; plugin: p:a -->') },
			'a',
		)
		const resolved = resolve(layer('repo', { [`${name}.md`]: '## Tone\n\nmine\n' }), lower)

		expect(resolved.content).toBe(tone('<!-- ail depends: #b; plugin: p:a; todo: x -->', 'mine'))
	})

	it('R180: an upper patch with annotation comments and no text replaces the lower set, the lower id and text kept', () => {
		const lower = layer(
			'plugin',
			{ [`${name}.md`]: tone('<!-- ail todo: x -->\n<!-- ail depends: #b; plugin: p:a -->') },
			'a',
		)
		const resolved = resolve(layer('repo', { [`${name}.md`]: '## Tone\n<!-- ail owner: me -->\n' }), lower)

		expect(resolved.content).toBe(tone('<!-- ail plugin: p:a; owner: me -->'))
	})

	it('R171: an open annotation key under the heading is kept through a patch, after the id as format writes it', () => {
		const lower = layer(
			'plugin',
			{ [`${name}.md`]: `${head}${tone('<!-- ail owner: me -->\n<!-- ail plugin: p:tone -->')}` },
			'a',
		)
		const resolved = resolve(layer('repo', { [`${name}.md`]: '## Tone\n\nmine\n' }), lower)

		expect(resolved.content).toBe(`${head}\n${tone('<!-- ail plugin: p:tone; owner: me -->', 'mine')}`)
		const model = parseInstructionFile(resolved.content ?? '', `ref:${name}`)
		expect(model?.sections.map(({ id }) => id)).toEqual(['tone'])
		expect(model?.keys).toMatchObject([{ key: 'owner', values: ['me'], section: 0 }])
	})

	it("R182: another tool's comment between the heading and the tagged annotation does not stop it being the section's own", () => {
		const lowerLayer = layer(
			'plugin',
			{ [`${name}.md`]: '## Tone\n<!-- toc: false -->\n<!-- ail plugin: p:tone -->\n\nbase\n' },
			'a',
		)
		const resolved = resolve(layer('repo', { [`${name}.md`]: '## Tone\n\nmine\n' }), lowerLayer)

		expect(resolved.content).toContain('<!-- ail plugin: p:tone -->')
		expect(resolved.content).toBe('## Tone\n\n<!-- ail plugin: p:tone -->\n\nmine\n')
		const model = parseInstructionFile(`${optInComment}\n${resolved.content ?? ''}`, `ref:${name}`)
		expect(model?.sections.map(({ id }) => id)).toEqual(['tone'])
	})

	it("R182: another tool's comment stays between the heading and the annotation, in a section a layer never touched", () => {
		const lowerLayer = layer(
			'plugin',
			{ [`${name}.md`]: '## Tone\n<!-- toc: false -->\n<!-- ail plugin: p:tone -->\n\nbase\n\n## Two\n\nbase two\n' },
			'a',
		)
		const resolved = resolve(layer('repo', { [`${name}.md`]: '## Two\n\nmine\n' }), lowerLayer)

		expect(resolved.content).toBe(
			'## Tone\n\n<!-- toc: false -->\n<!-- ail plugin: p:tone -->\n\nbase\n\n## Two\n\nmine\n',
		)
		const own = resolve(
			layer('repo', { [`${name}.md`]: '## Two\n<!-- merge: patch -->\n<!-- toc: false -->\n' }),
			layer('plugin', { [`${name}.md`]: '## Two\n\nbase two\n' }, 'a'),
		)
		expect(own.content).toBe('## Two\n<!-- toc: false -->\n\nbase two\n')
	})

	it('R181: a comment without the tag, such as a note, is plain section text and stays where it is', () => {
		const lowerLayer = layer('plugin', { [`${name}.md`]: tone('<!-- ail plugin: p:tone -->') }, 'a')
		const resolved = resolve(layer('repo', { [`${name}.md`]: '## Tone\n\n<!-- note: x -->\n\nmine\n' }), lowerLayer)

		expect(resolved.content).toContain('<!-- note: x -->')
	})

	it('R173: combine sets the annotations as patch does, written as one comment', () => {
		const resolved = resolve(
			layer('repo', { [`${name}.md`]: '## Tone\n<!-- merge: combine -->\n<!-- ail owner: me -->\n\nmore\n' }),
			layer('plugin', { [`${name}.md`]: tone('<!-- ail plugin: p:tone -->') }, 'a'),
		)

		expect(resolved.content).toContain('## Tone\n\n<!-- ail plugin: p:tone; owner: me -->\n\nbase\n\nmore\n')
		expect(resolved.content).not.toContain('merge:')
	})

	it('R173: a nested section an override patches keeps the lower id beside its own annotations', () => {
		const resolved = resolve(
			layer('repo', {
				[`${name}.md`]: '# G\n\n## Tone\n\n### Voice\n<!-- ail depends: #tone -->\n\nVoice override.\n',
			}),
			layer(
				'plugin',
				{
					[`${name}.md`]: `# G\n\n${tone('<!-- ail plugin: p:tone -->')}\n### Voice\n<!-- ail plugin: p:voice -->\n\nbase voice\n`,
				},
				'a',
			),
		)

		expect(resolved.content).toContain('### Voice\n\n<!-- ail depends: #tone; plugin: p:voice -->\n\nVoice override.\n')
		expect(ids(`${head}${resolved.content}`)).toEqual(['g', 'tone', 'voice'])
	})

	it('R178: a replace marker drops every lower annotation, open keys included, and keeps its own', () => {
		const resolved = resolve(
			layer('repo', { [`${name}.md`]: '## Tone\n<!-- merge: replace -->\n<!-- ail depends: #x -->\n\nmine\n' }),
			layer('plugin', { [`${name}.md`]: tone('<!-- ail owner: me -->\n<!-- ail plugin: p:tone -->') }, 'a'),
		)

		expect(resolved.content).toBe('## Tone\n\n<!-- ail depends: #x -->\n\nmine\n')
	})

	it('R171: a one-line comment the parser does not read as an annotation, and a merge marker, are not annotation comments', () => {
		const resolved = resolve(
			layer('repo', { [`${name}.md`]: '## Tone\n<!-- merge: patch -->\n\nmine\n' }),
			layer('plugin', { [`${name}.md`]: tone('<!-- note to self -->') }, 'a'),
		)

		expect(resolved.content).toBe('## Tone\n\nmine\n')
	})
})

describe('composed output in the canonical form of format (resolve R171, R173, R184, R186)', () => {
	const canonical = [
		'<!-- ail 1.0 -->',
		'# Guide',
		'## Tone\n\n<!-- toc: false -->\n<!-- ail depends: #style; plugin: p:tone -->\n\nbase tone',
		'### Voice\n\n<!-- ail plugin: p:voice -->\n\nbase voice',
		'## Style\n\n<!-- ail plugin: p:style -->\n\nPlain.',
		'## Steps\n\n<!-- ail plugin: p:steps -->',
		'### First\n\n<!-- ail plugin: p:first -->\n\nfirst',
	].join('\n\n')
	const ids = (content: string | undefined) =>
		parseInstructionFile(content ?? '', `ref:${name}`)?.sections.map(({ id }) => id)

	it('R171, R173: a canonical file composed under a project patch layer stays canonical and keeps every section id', () => {
		expect(formatInstructionFile(`${canonical}\n`, 'AGENTS.md')).toMatchObject({ status: 'canonical' })
		const resolved = resolve(
			layer('repo', {
				[`${name}.md`]:
					'# Guide\n\n## Tone\n\nmine\n\n### Voice\n\n<!-- ail plugin: p:voice; owner: me -->\n\nvoice mine\n\n## Steps\n\n### First\n<!-- merge: combine -->\n\nmore first\n',
			}),
			layer('plugin', { [`${name}.md`]: `${canonical}\n` }, 'a'),
		)

		expect(resolved.warnings).toEqual([])
		expect(resolved.content).toContain('## Tone\n\n<!-- ail depends: #style; plugin: p:tone -->\n\nmine\n')
		expect(resolved.content).toContain('### First\n\n<!-- ail plugin: p:first -->\n\nfirst\n\nmore first\n')
		expect(formatInstructionFile(resolved.content ?? '', 'AGENTS.md')).toEqual({
			status: 'canonical',
			text: resolved.content,
		})
		expect(ids(resolved.content)).toEqual(['guide', 'tone', 'voice', 'style', 'steps', 'first'])
	})

	it("R184, R195, R200: a chosen section composed through a step keeps its id and its source's spacing after the run, canonical when the source is", () => {
		const step = (after: string) =>
			resolve(
				layer('repo', { [`${name}.md`]: '---\nextends:\n  - a\n  - house:\n      sections: [{Guide: patch}]\n---\n' }),
				layer(
					'plugin',
					{
						[`${name}.md`]: `# Guide\n\n\n<!-- ail owner: house -->${after}House guide.\n\n## Style\n\n\n<!-- ail plugin: p:style; owner: house -->${after}House style.\n`,
					},
					'house',
				),
				layer('plugin', { [`${name}.md`]: `${canonical}\n` }, 'a'),
			)
		const tight = step('\n')
		const spaced = step('\n\n')

		expect(tight.warnings).toEqual([])
		// the source's blank lines before the run become one (R200); after it, the source had none, so none is written (R195)
		expect(tight.content).toContain('# Guide\n\n<!-- ail owner: house -->\nHouse guide.\n')
		expect(tight.content).toContain('## Style\n\n<!-- ail plugin: p:style; owner: house -->\nHouse style.\n')
		expect(ids(tight.content)).toEqual(['guide', 'tone', 'voice', 'style', 'steps', 'first'])
		expect(formatInstructionFile(tight.content ?? '', 'AGENTS.md')).toEqual({
			status: 'canonical',
			text: tight.content,
		})
		expect(spaced.warnings).toEqual([])
		expect(spaced.content).toContain('# Guide\n\n<!-- ail owner: house -->\n\nHouse guide.\n')
		expect(spaced.content).toContain('## Style\n\n<!-- ail plugin: p:style; owner: house -->\n\nHouse style.\n')
		expect(formatInstructionFile(spaced.content ?? '', 'AGENTS.md')).toEqual({
			status: 'canonical',
			text: spaced.content,
		})
		expect(ids(spaced.content)).toEqual(['guide', 'tone', 'voice', 'style', 'steps', 'first'])
	})

	const lower = () =>
		layer('plugin', { [`${name}.md`]: '## A\n\n<!-- ail plugin: p:a -->\n\nbase a\n\n### Sub\n\nbase sub\n' }, 'a')

	const strayed = '## A\n\n<!-- ail plugin: p:a -->\n<!-- toc: false -->\n\nmine\n\n### Sub\n\nbase sub\n'

	it("R186: a marker after another tool's first comment with no annotation after it, on the next line, applies to nothing and is dropped", () => {
		const upper = '## A\n\n<!-- toc: false -->\n<!-- merge: replace -->\n\nmine\n'
		const resolved = resolve(layer('repo', { [`${name}.md`]: upper }), lower())

		expect(resolved.content).toBe(strayed)
		expect(resolved.warnings).toEqual([])
	})

	it("R186: a marker after another tool's first comment with no annotation after it, after a blank line, applies to nothing and is dropped", () => {
		const upper = '## A\n\n<!-- toc: false -->\n\n<!-- merge: replace -->\n\nmine\n'
		const resolved = resolve(layer('repo', { [`${name}.md`]: upper }), lower())

		expect(resolved.content).toBe(strayed)
		expect(resolved.warnings).toEqual([])
	})

	it('R186: a marker after body text applies to nothing and is dropped', () => {
		const resolved = resolve(layer('repo', { [`${name}.md`]: '## A\n\nmine\n\n<!-- merge: remove -->\n' }), lower())

		expect(resolved.content).toBe('## A\n\n<!-- ail plugin: p:a -->\n\nmine\n\n### Sub\n\nbase sub\n')
	})

	it('R186: no merge marker appears in the composed output, of one layer or of several', () => {
		const alone = resolve(
			layer(
				'plugin',
				{ [`${name}.md`]: '## A\n\n<!-- toc: false -->\n<!-- merge: remove -->\n\nbase\n\n<!-- merge: patch -->\n' },
				'a',
			),
		)
		const layered = resolve(
			layer('repo', { [`${name}.md`]: '## A\n<!-- merge: combine -->\n<!-- merge: replace -->\n\nmore\n' }),
			lower(),
		)

		expect(alone.content).toBe('## A\n\n<!-- toc: false -->\n\nbase\n')
		expect(layered.content).not.toContain('merge:')
		expect(layered.content).toContain('base a\n\nmore\n')
	})

	it('R180: a lower id under an upper depends and open key composes to one canonical comment, the upper values winning', () => {
		const resolved = resolve(
			layer('repo', {
				[`${name}.md`]: '# Guide\n\n## Tone\n\n<!-- ail owner: me -->\n<!-- ail depends: #steps -->\n\nmine\n',
			}),
			layer('plugin', { [`${name}.md`]: `${canonical}\n` }, 'a'),
		)

		expect(resolved.warnings).toEqual([])
		expect(resolved.content).toContain('## Tone\n\n<!-- ail depends: #steps; plugin: p:tone; owner: me -->\n\nmine\n')
		expect(resolved.content).not.toContain('#style')
		expect(formatInstructionFile(resolved.content ?? '', 'AGENTS.md')).toEqual({
			status: 'canonical',
			text: resolved.content,
		})
		expect(ids(resolved.content)).toEqual(['guide', 'tone', 'style', 'steps', 'first'])
	})

	it('R187: a merge marker indented four spaces or by a tab is text: it applies nothing and stays where it is', () => {
		for (const indent of ['    ', '\t']) {
			const marker = `${indent}<!-- merge: replace -->`
			const resolved = resolve(layer('repo', { [`${name}.md`]: `## A\n\n${marker}\n\nmine\n` }), lower())

			expect(resolved.warnings).toEqual([])
			expect(resolved.content).toBe(`## A\n\n<!-- ail plugin: p:a -->\n\n${marker}\n\nmine\n\n### Sub\n\nbase sub\n`)
		}
	})

	it('R187: a section that holds only an indented marker is not empty: its text prints', () => {
		const marker = '    <!-- merge: replace -->'
		const resolved = resolve(layer('repo', { [`${name}.md`]: `## A\n\n${marker}\n` }))

		expect(resolved.content).toBe(`## A\n\n${marker}\n`)
	})

	it('R190: a key repeated within one layer is written twice in the composed comment', () => {
		const resolved = resolve(
			layer('repo', { [`${name}.md`]: '## A\n\n<!-- ail owner: me -->\n<!-- ail owner: you -->\n\nmine\n' }),
			layer('plugin', { [`${name}.md`]: '## A\n\nbase\n' }),
		)

		expect(resolved.content).toBe('## A\n\n<!-- ail owner: me; owner: you -->\n\nmine\n')
	})

	it("R186, R187: an indented marker after a section's annotation is text that prints, and the annotation stays the section's own", () => {
		const text = `${optInComment}\n\n## A\n\n<!-- ail plugin: p:a -->\n    <!-- merge: remove -->\n\nbase a\n`
		const alone = resolve(layer('plugin', { [`${name}.md`]: text }, 'a'))
		const layered = resolve(
			layer('repo', { [`${name}.md`]: '## B\n\nmine\n' }),
			layer('plugin', { [`${name}.md`]: text }, 'a'),
		)

		expect(alone.content).toBe(text)
		// the source has no blank line between the annotation and the marker, so none is written there (R195)
		expect(layered.content).toBe(
			`${optInComment}\n\n## A\n\n<!-- ail plugin: p:a -->\n    <!-- merge: remove -->\n\nbase a\n\n## B\n\nmine\n`,
		)
		expect(formatInstructionFile(layered.content ?? '', 'AGENTS.md')).toEqual({
			status: 'canonical',
			text: layered.content,
		})
		expect(ids(layered.content)).toEqual(['a', 'b'])
	})

	it('R186: an unused marker before the first heading applies to nothing and is dropped', () => {
		const resolved = resolve(
			layer('repo', { [`${name}.md`]: 'intro\n\n<!-- merge: remove -->\n\n## A\n\nmine\n' }),
			lower(),
		)

		expect(resolved.warnings).toEqual([])
		expect(resolved.content).toBe('intro\n\n## A\n\n<!-- ail plugin: p:a -->\n\nmine\n\n### Sub\n\nbase sub\n')
	})
})

describe("the spacing around a heading's run through composition (resolve R184, R187, R194 to R197, R200)", () => {
	const other = () => layer('repo', { [`${name}.md`]: '## Other\n\nmine\n' })
	const tail = '\n\n## Other\n\nmine\n'
	const below = (body: string) => layer('plugin', { [`${name}.md`]: body }, 'a')
	const over = (body: string) => layer('repo', { [`${name}.md`]: body })

	it('R195, R200: a section one layer holds gets one blank line after its heading, and none after its run when it had none', () => {
		const resolved = resolve(other(), below('## A\n<!-- ail plugin: p:a -->\nBody.\n'))

		expect(resolved.content).toBe(`## A\n\n<!-- ail plugin: p:a -->\nBody.${tail}`)
		expect(idOf(resolved.content as string)).toBe('p:a')
	})

	it('R195: a blank line after the run is kept, and two or more become exactly one', () => {
		for (const blanks of ['\n\n', '\n\n\n', '\n\n\n\n']) {
			const resolved = resolve(other(), below(`## A\n\n<!-- ail plugin: p:a -->${blanks}Body.\n`))

			expect(resolved.content, JSON.stringify(blanks)).toBe(`## A\n\n<!-- ail plugin: p:a -->\n\nBody.${tail}`)
		}
	})

	it('R182, R195: a comment without the tag in the run stays where it stood, and no blank line is added after the run', () => {
		const resolved = resolve(other(), below('## A\n<!-- ail plugin: p:a -->\n<!-- toc: false -->\nBody.\n'))

		expect(resolved.content).toBe(`## A\n\n<!-- ail plugin: p:a -->\n<!-- toc: false -->\nBody.${tail}`)
	})

	it("R195: an upper layer that writes an annotation is the run's layer, so its spacing after the run is kept", () => {
		const tight = resolve(
			over('## A\n<!-- ail depends: #b -->\nUp.\n'),
			below('## A\n<!-- ail plugin: p:a -->\n\nLow.\n'),
		)
		const spaced = resolve(
			over('## A\n<!-- ail depends: #b -->\n\nUp.\n'),
			below('## A\n<!-- ail plugin: p:a -->\nLow.\n'),
		)

		expect(tight.content).toBe('## A\n\n<!-- ail depends: #b; plugin: p:a -->\nUp.\n')
		expect(spaced.content).toBe('## A\n\n<!-- ail depends: #b; plugin: p:a -->\n\nUp.\n')
	})

	it("R195: an upper layer that writes no annotation keeps the lower run and the lower layer's spacing after it", () => {
		const tight = resolve(over('## A\n\nUp.\n'), below('## A\n<!-- ail plugin: p:a -->\nLow.\n'))
		const spaced = resolve(over('## A\nUp.\n'), below('## A\n<!-- ail plugin: p:a -->\n\nLow.\n'))

		expect(tight.content).toBe('## A\n\n<!-- ail plugin: p:a -->\nUp.\n')
		expect(spaced.content).toBe('## A\n\n<!-- ail plugin: p:a -->\n\nUp.\n')
	})

	it("R191, R195: an upper annotation with text after it is still the run's layer, and its spacing after the run is kept", () => {
		const tight = resolve(
			over('## A\n<!-- ail depends: #b --> see b\nUp.\n'),
			below('## A\n<!-- ail plugin: p:a -->\n\nLow.\n'),
		)
		const spaced = resolve(
			over('## A\n<!-- ail depends: #b --> see b\n\nUp.\n'),
			below('## A\n<!-- ail plugin: p:a -->\nLow.\n'),
		)

		expect(tight.content).toBe('## A\n\n<!-- ail plugin: p:a -->\n<!-- ail depends: #b --> see b\nUp.\n')
		expect(spaced.content).toBe('## A\n\n<!-- ail plugin: p:a -->\n<!-- ail depends: #b --> see b\n\nUp.\n')
	})

	it('R187, R195: an indented merge marker right after the run stays on the line after it, and prints', () => {
		const marker = '    <!-- merge: replace -->'
		const resolved = resolve(other(), below(`## A\n<!-- ail plugin: p:a -->\n${marker}\n`))

		expect(resolved.warnings).toEqual([])
		expect(resolved.content).toBe(`## A\n\n<!-- ail plugin: p:a -->\n${marker}${tail}`)
		expect(idOf(resolved.content as string)).toBe('p:a')
	})

	it('R196: an upper run with no text takes what the lower layer had after its own run, or one blank line when it has no run', () => {
		const upper = '## Tone\n<!-- ail depends: #style -->\n'
		const cases = [
			[
				'## Tone\n<!-- ail plugin: p:tone -->\nBe brief.\n',
				'## Tone\n\n<!-- ail depends: #style; plugin: p:tone -->\nBe brief.\n',
			],
			[
				'## Tone\n<!-- ail plugin: p:tone -->\n\nBe brief.\n',
				'## Tone\n\n<!-- ail depends: #style; plugin: p:tone -->\n\nBe brief.\n',
			],
			['## Tone\nBe brief.\n', '## Tone\n\n<!-- ail depends: #style -->\n\nBe brief.\n'],
		] as const
		for (const [lowerBody, expected] of cases) {
			expect(resolve(over(upper), below(lowerBody)).content, lowerBody).toBe(expected)
		}
	})

	it('R196: an upper run followed only by blank lines, then the next heading or the end of the file, counts as no text', () => {
		const cases = [
			[
				'## Tone\n<!-- ail plugin: p:tone -->\nBe brief.\n',
				'## Tone\n\n<!-- ail depends: #style; plugin: p:tone -->\nBe brief.',
			],
			[
				'## Tone\n<!-- ail plugin: p:tone -->\n\nBe brief.\n',
				'## Tone\n\n<!-- ail depends: #style; plugin: p:tone -->\n\nBe brief.',
			],
			['## Tone\nBe brief.\n', '## Tone\n\n<!-- ail depends: #style -->\n\nBe brief.'],
		] as const
		for (const [lowerBody, expected] of cases) {
			const atEnd = resolve(over('## Tone\n<!-- ail depends: #style -->\n\n\n'), below(lowerBody))
			const beforeNext = resolve(over('## Tone\n<!-- ail depends: #style -->\n\n\n## Next\n\nnext\n'), below(lowerBody))

			expect(atEnd.content, lowerBody).toBe(`${expected}\n`)
			expect(beforeNext.content, lowerBody).toBe(`${expected}\n\n## Next\n\nnext\n`)
		}
	})

	it('R194: a lone file with no merge marker is returned as written, its blank lines around the run included', () => {
		for (const body of ['## A\n<!-- ail plugin: p:a -->\nBody.\n', '## A\n\n\n<!-- ail plugin: p:a -->\n\n\nBody.\n']) {
			const resolved = resolve(below(body))

			expect(resolved.warnings, body).toEqual([])
			expect(resolved.content, body).toBe(body)
		}
	})

	it('R194: a lone file with front matter is returned as its body wrote it, the front matter left out', () => {
		for (const body of ['## A\n<!-- ail plugin: p:a -->\nBody.\n', '## A\n\n\n<!-- ail plugin: p:a -->\n\n\nBody.\n']) {
			const resolved = resolve(below(`---\ndescription: A guide.\n---\n${body}`))

			expect(resolved.warnings, body).toEqual([])
			expect(resolved.content, body).toBe(body)
		}
	})

	it("R195: under combine, an upper layer with an annotation and text keeps its own spacing after the run, before the lower layer's text", () => {
		const combine = (body: string) => over(doc('merge: combine', body))
		const notice = 'Where these sections conflict, the later text wins.\n\n'
		const spaced = resolve(
			combine('## A\n<!-- ail depends: #b -->\n\nUp.\n'),
			below('## A\n<!-- ail plugin: p:a -->\nLow.\n'),
		)
		const tight = resolve(
			combine('## A\n<!-- ail depends: #b -->\nUp.\n'),
			below('## A\n<!-- ail plugin: p:a -->\n\nLow.\n'),
		)

		expect(spaced.content).toBe(`${notice}## A\n\n<!-- ail depends: #b; plugin: p:a -->\n\nLow.\n\nUp.\n`)
		expect(tight.content).toBe(`${notice}## A\n\n<!-- ail depends: #b; plugin: p:a -->\nLow.\n\nUp.\n`)
	})

	it('R196: the spacing after a run whose layer has no text comes from the layer whose text follows, under patch and combine', () => {
		const upper = '## A\n<!-- ail depends: #b -->\n'
		// Under patch, the run's layer is the upper layer, which writes an annotation and holds no text after its run,
		// so the layer whose text follows the run is the lower layer whose text is kept, and what the lower layer had
		// after its own run applies.
		const patchCases = [
			['## A\n<!-- ail plugin: p:a -->\nLow.\n', '## A\n\n<!-- ail depends: #b; plugin: p:a -->\nLow.\n'],
			['## A\n<!-- ail plugin: p:a -->\n\nLow.\n', '## A\n\n<!-- ail depends: #b; plugin: p:a -->\n\nLow.\n'],
		] as const
		for (const [lowerBody, expected] of patchCases) {
			expect(resolve(over(upper), below(lowerBody)).content, lowerBody).toBe(expected)
		}
		// Under patch, the upper layer writes no annotation, so the run's layer is the lower layer, which has no text
		// after its run; the upper layer has text, so it is the layer whose text follows, and it has no run, so one
		// blank line.
		expect(resolve(over('## A\nUp.\n'), below('## A\n<!-- ail plugin: p:a -->\n')).content).toBe(
			'## A\n\n<!-- ail plugin: p:a -->\n\nUp.\n',
		)
		const notice = 'Where these sections conflict, the later text wins.\n\n'
		const middle = (body: string) => layer('user', { [`${name}.md`]: doc('merge: combine', body) })
		const combineCases = [
			// Under combine, the run's layer is the upper layer, which holds no text after its run, and the layer whose
			// text follows the run is the lowest layer that has text. Here that is the lowest layer, which had no
			// blank line after its own run, so none, though the middle layer, which has no run, would give one.
			[
				'## A\n<!-- ail plugin: p:a -->\nLow.\n',
				'## A\nMid.\n',
				`${notice}## A\n\n<!-- ail depends: #b; plugin: p:a -->\nLow.\n\nMid.\n`,
			],
			// The lowest layer has a run but no text, so the lowest layer that has text, the layer whose text follows
			// the run, is the middle layer, and what it had after its own run applies: none when it had none, one blank
			// line when it had one, and one blank line when it has no run.
			// Only the middle layer has text, so no text was joined and no notice stands before the section (R5).
			[
				'## A\n<!-- ail plugin: p:a -->\n',
				'## A\n<!-- ail depends: #c -->\nMid.\n',
				'## A\n\n<!-- ail depends: #b; plugin: p:a -->\nMid.\n',
			],
			[
				'## A\n<!-- ail plugin: p:a -->\n',
				'## A\n<!-- ail depends: #c -->\n\nMid.\n',
				'## A\n\n<!-- ail depends: #b; plugin: p:a -->\n\nMid.\n',
			],
			['## A\n<!-- ail plugin: p:a -->\n', '## A\nMid.\n', '## A\n\n<!-- ail depends: #b; plugin: p:a -->\n\nMid.\n'],
		] as const
		for (const [lowestBody, middleBody, expected] of combineCases) {
			const combined = resolve(over(doc('merge: combine', upper)), middle(middleBody), below(lowestBody))

			expect(combined.content, `${lowestBody} | ${middleBody}`).toBe(expected)
		}
	})

	it("R192, R182: a blank line after another tool's comment over two lines does not end the run, and the run is written without it", () => {
		const lower = '## A\n\n<!-- one\ntwo -->\n\n<!-- ail plugin:\n  p:a -->\nLow.\n'
		const untouched = resolve(other(), below(lower))
		const patched = resolve(over('## A\n\nUp.\n'), below(lower))

		expect(idOf(lower)).toBe('p:a')
		expect(untouched.content).toBe(`## A\n\n<!-- one\ntwo -->\n<!-- ail plugin: p:a -->\nLow.${tail}`)
		expect(patched.content).toBe('## A\n\n<!-- ail plugin: p:a -->\nUp.\n')
	})

	it('R192, R191: an annotation with text after it and one after a blank line are both kept as written through a patch', () => {
		const lower = '## A\n<!-- ail plugin: p:a --> note\n\n<!-- ail owner: me -->\n\nLow.\n'

		expect(resolve(over('## A\n\nUp.\n'), below(lower)).content).toBe(
			'## A\n\n<!-- ail plugin: p:a --> note\n<!-- ail owner: me -->\n\nUp.\n',
		)
	})

	it('R197: a run with no annotation right under the heading stays there, and keeps the spacing its source had', () => {
		for (const [blanks, kept] of [
			['\n', '\n'],
			['\n\n', '\n\n'],
			['\n\n\n', '\n\n'],
		]) {
			const resolved = resolve(other(), below(`## A\n<!-- toc: false -->${blanks}Body.\n`))

			expect(resolved.content, JSON.stringify(blanks)).toBe(`## A\n<!-- toc: false -->${kept}Body.${tail}`)
		}
	})
})

describe('composed output is canonical (annotations R201)', () => {
	const runs = [
		'',
		'<!-- ail owner: a -->\n',
		'\n<!-- ail owner: a -->\n\n',
		'<!-- ail owner:\n  a -->\n',
		'<!-- ail owner: a --> note\n',
		'<!-- ail owner: a -->\n\n<!-- ail depends: #b -->\n\n',
		'<!-- ail x.y: 1; owner: a -->\n',
		'<!-- toc: false -->\n',
		'\n<!-- toc: false -->\n\n',
		'<!-- toc:\n false -->\n<!-- ail owner: a -->\n',
		'<!-- ail owner: a -->\n\n<!-- toc: false -->\n',
		'<!-- ail x.y: 2 -->\n',
	]
	const texts = (entry: string) => ['Text.\n', '', `- **${entry}** item\n  <!-- ail depends: #b -->\n`]
	const markers = ['', '<!-- merge: replace -->\n', '<!-- merge: combine -->\n', '<!-- merge: patch -->\n']

	for (const marker of markers) {
		it(`R201: every pair of comment and text shapes composes to what format writes: marker ${JSON.stringify(marker)}`, () => {
			const lowers = runs.flatMap((run) =>
				texts('R1').map((text) =>
					layer(
						'plugin',
						{ [`${name}.md`]: `${optInComment}\n\n## A\n${run}${text}\n## B\n<!-- ail owner: b -->\n\nEnd.\n` },
						'a',
					),
				),
			)
			const uppers = runs.flatMap((run) =>
				texts('R2').map((text) => layer('repo', { [`${name}.md`]: `## A\n${marker}${run}${text}` })),
			)
			const wrong: unknown[] = []
			for (const lower of lowers) {
				for (const upper of uppers) {
					const text = resolve(upper, lower).content ?? ''
					const formatted = formatInstructionFile(text, 'AGENTS.md')
					if (formatted.status !== 'canonical') wrong.push({ text, formatted })
				}
			}

			expect(lowers.length * uppers.length).toBe(1296)
			expect(wrong.slice(0, 3)).toEqual([])
		}, 30_000)
	}

	it('R201: a layered file is canonical however its own comment, its list items, and its opt-in are written', () => {
		const items = '- **R1** item\n\n  <!--ail depends: #b-->\n'
		const body = `## A\n\nBase.\n\n${items}\n## B\n<!-- ail owner: b -->\n\nEnd.\n`
		const upper = layer('repo', { [`${name}.md`]: '## A\n<!-- merge: combine -->\n\nMine.\n' })
		const lower = (text: string) => layer('plugin', { [`${name}.md`]: text }, 'a')
		const comment = resolve(upper, lower(`<!-- ail\n  1.0 -->\n\n${body}`)).content ?? ''

		expect(comment).toContain(`${optInComment}\n\n## A\n`)
		expect(comment).toContain('- **R1** item\n  <!-- ail depends: #b -->\n')
		expect(formatInstructionFile(comment, 'AGENTS.md')).toEqual({ status: 'canonical', text: comment })
		const front = '---\nmetadata:\n  ail: "1.0"\n---\n'
		const byFront = resolve(upper, lower(`${front}\n${body}`)).content ?? ''
		expect(byFront).toContain('- **R1** item\n  <!-- ail depends: #b -->\n')
		expect(byFront.startsWith('---')).toBe(false)
		expect(formatInstructionFile(`${front}${byFront}`, 'S.md')).toEqual({
			status: 'canonical',
			text: `${front}${byFront}`,
		})
		// a file that does not opt in keeps its text as written
		expect(resolve(upper, lower(body)).content).toContain(items)
	})

	it('R201: layers that declare 0.1 and the deprecated 1.0 combine as two of one version do, without a warning', () => {
		const file = (version: string, body: string) => `<!-- ail ${version} -->\n\n# T\n\n## A\n\n${body}\n`
		for (const [below, above] of [
			['1.0', '0.1'],
			['0.1', '1.0'],
		] as const) {
			const composed = resolve(
				layer('repo', { [`${name}.md`]: `---\nmerge: combine\n---\n\n${file(above, 'Mine.')}` }),
				layer('plugin', { [`${name}.md`]: file(below, 'Base.') }, 'a'),
			)
			expect(composed.warnings).toEqual([])
			expect(composed.content?.match(/<!-- ail/g)).toHaveLength(1)
			expect(formatInstructionFile(composed.content as string, 'reference.md').status).toBe('canonical')
		}
	})

	it('R201: the notice of a combined section stands before the file comment', () => {
		const combined = (front: string) =>
			resolve(
				layer('repo', { [`${name}.md`]: '## A\n<!-- merge: combine -->\n\nMine.\n' }),
				layer('plugin', { [`${name}.md`]: `${front}## A\n\nBase.\n` }, 'a'),
			).content
		const notice = 'Where these sections conflict, the later text wins.'

		expect(combined(`${optInComment}\n\n`)).toBe(`${notice}\n\n${optInComment}\n\n## A\n\nBase.\n\nMine.\n`)
		expect(combined(`Intro.\n\n${optInComment}\n\n`)).toBe(
			`Intro.\n\n${notice}\n\n${optInComment}\n\n## A\n\nBase.\n\nMine.\n`,
		)
		expect(combined('Intro.\n\n')).toBe(`Intro.\n\n${notice}\n\n## A\n\nBase.\n\nMine.\n`)
	})

	it('R218: two sections the layers give one id both keep it, with no warning, and format refuses the result', () => {
		const lower = layer(
			'plugin',
			{
				[`${name}.md`]: `${optInComment}\n\n## A\n<!-- ail plugin: p:a -->\n\nbase a\n\n## B\n<!-- ail plugin: p:b -->\n\nbase b\n`,
			},
			'a',
		)
		const added = resolve(layer('repo', { [`${name}.md`]: '## C\n<!-- ail plugin: p:b -->\n\nmine\n' }), lower)
		const annotated = resolve(layer('repo', { [`${name}.md`]: '## A\n<!-- ail plugin: p:b -->\n\nmine\n' }), lower)
		const same = resolve(layer('repo', { [`${name}.md`]: '## A\n<!-- ail plugin: p:a -->\n\nmine\n' }), lower)

		expect(added.warnings).toEqual([])
		expect(added.content?.match(/<!-- ail plugin: p:b -->/g)).toHaveLength(2)
		expect(added.content).toContain('## C\n\n<!-- ail plugin: p:b -->\n\nmine\n')
		expect(formatInstructionFile(added.content ?? '', 'AGENTS.md')).toMatchObject({
			status: 'refused',
			problems: [{ code: 'duplicate-id' }],
		})
		expect(annotated.warnings).toEqual([])
		expect(annotated.content).toContain(
			'## A\n\n<!-- ail plugin: p:b -->\n\nmine\n\n## B\n\n<!-- ail plugin: p:b -->\n',
		)
		expect(formatInstructionFile(annotated.content ?? '', 'AGENTS.md')).toMatchObject({ status: 'refused' })
		expect(same.content).toContain('## A\n\n<!-- ail plugin: p:a -->\n\nmine\n')
		expect(same.content?.match(/<!-- ail plugin: p:a -->/g)).toHaveLength(1)
	})

	const optInFront = '---\nmetadata:\n  ail: "1.0"\n---\n'

	it.each([
		['front matter', optInFront],
		['a comment', `${optInComment}\n\n`],
	])('R221: an opt-in only a middle layer holds puts the composed text in canonical form: %s', (_, optIn) => {
		const resolved = resolve(
			layer('repo', { [`${name}.md`]: '## A\n<!-- merge: combine -->\n\nMine.\n' }),
			layer('user', { [`${name}.md`]: `${optIn}## B\n\nUser.\n` }),
			layer(
				'plugin',
				{
					[`${name}.md`]: '## A\n\n- **R1** item\n\n  <!--ail depends: #b-->\n\n## B\n<!-- ail owner: b -->\n\nEnd.\n',
				},
				'a',
			),
		)

		expect(resolved.content).toContain('- **R1** item\n  <!-- ail depends: #b -->\n')
	})

	it('R222: a text format refuses is given as composed, with the notice after the opt-in comment', () => {
		const notice = 'Where these sections conflict, the later text wins.'
		const twice = '## A\n<!-- ail plugin: p:b -->\n\nBase.\n\n## B\n<!-- ail plugin: p:b -->\n\nEnd.\n'
		const { content = '' } = resolve(
			layer('repo', { [`${name}.md`]: '## A\n<!-- merge: combine -->\n\nMine.\n' }),
			layer('plugin', { [`${name}.md`]: `Intro.\n\n${optInComment}\n\n${twice}` }, 'a'),
		)

		expect(formatInstructionFile(content, 'AGENTS.md')).toMatchObject({ status: 'refused' })
		expect(content.startsWith(`Intro.\n\n${optInComment}\n\n${notice}\n\n## A\n`)).toBe(true)
	})

	it('R183: a tool comment that opens the text of one layer joins the run another layer annotates', () => {
		const resolved = resolve(
			layer('repo', { [`${name}.md`]: '## A\n\n<!-- toc: false -->\nMine.\n' }),
			layer('plugin', { [`${name}.md`]: '## A\n<!-- ail owner: a -->\n\nBase.\n' }, 'a'),
		)

		expect(resolved.content).toBe('## A\n\n<!-- ail owner: a -->\n<!-- toc: false -->\nMine.\n')
	})
})
