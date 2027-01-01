import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { pickSections } from './reference-document.js'
import type { ReferenceLayer } from './reference-layers.js'
import { readExtends, resolveReference } from './resolve-reference.js'

function layer(tier: ReferenceLayer['tier'], documents: Record<string, string> = {}): ReferenceLayer {
	const dir = mkdtempSync(join(tmpdir(), 'reference-step-sections-'))
	for (const [file, content] of Object.entries(documents)) {
		mkdirSync(dirname(join(dir, file)), { recursive: true })
		writeFileSync(join(dir, file), content)
	}
	return { tier, dir }
}

function plugin(name: string, documents: Record<string, string>): ReferenceLayer {
	return { ...layer('plugin', documents), plugin: name }
}

const codes = (resolved: ReturnType<typeof resolveReference>) => resolved.warnings.map(({ code }) => code)

const house = '## Create\n\nhouse create\n\n## Close\n\nhouse close\n\n## Review\n\nhouse review\n'
const base = '## Create\n\nbase create\n\n## Close\n\nbase close\n'

describe('step sections (R52, UC9)', () => {
	it('reads a step’s sections, each a heading or {heading: operation}', () => {
		const warn = () => {}
		expect(readExtends([{ a: { merge: 'combine', sections: ['Create', { Close: 'replace' }] } }], warn)).toEqual([
			{ target: 'a', merge: 'combine', sections: [{ heading: 'Create' }, { heading: 'Close', merge: 'replace' }] },
		])
		expect(readExtends([{ a: { sections: 'Create' } }], warn)).toEqual([
			{ target: 'a', sections: [{ heading: 'Create' }] },
		])
	})

	it('reads sections that are not headings as a malformed extends (R106)', () => {
		const warnings: string[] = []
		expect(readExtends([{ a: { sections: [1] } }], (code) => warnings.push(code))).toBeUndefined()
		expect(warnings).toEqual(['extends-invalid'])
	})

	it('R310: contributes only the listed sections of a step; its other sections are not used', () => {
		const resolved = resolveReference('name', [
			layer('repo', { 'name.md': '---\nextends:\n  - base\n  - house:\n      sections: [Close]\n---\n' }),
			plugin('house', { 'name.md': house }),
			plugin('base', { 'name.md': base }),
		])

		expect(resolved.status).toBe('found')
		expect(resolved.content).toBe('## Create\n\nbase create\n\n## Close\n\nhouse close\n')
		expect(resolved.warnings).toEqual([])
		expect(resolved.trace.sections).toEqual([
			{ path: 'Create', contributions: [{ contribution: 'plugin base', operation: 'patch' }] },
			{ path: 'Close', contributions: [{ contribution: 'plugin house', operation: 'patch' }] },
		])
	})

	it('applies each listed section with its own operation', () => {
		const resolved = resolveReference('name', [
			layer('repo', {
				'name.md': '---\nextends:\n  - base\n  - house:\n      sections: [{Create: combine}, Review]\n---\n',
			}),
			plugin('house', { 'name.md': house }),
			plugin('base', { 'name.md': base }),
		])

		expect(resolved.content).toBe(
			'Where these sections conflict, the later text wins.\n\n## Create\n\nbase create\n\nhouse create\n\n## Close\n\nbase close\n\n## Review\n\nhouse review\n',
		)
	})

	it('skips a listed section the step does not hold, with a warning', () => {
		const resolved = resolveReference('name', [
			layer('repo', { 'name.md': '---\nextends:\n  - base\n  - house:\n      sections: [Close, Missing]\n---\n' }),
			plugin('house', { 'name.md': house }),
			plugin('base', { 'name.md': base }),
		])

		expect(resolved.content).toBe('## Create\n\nbase create\n\n## Close\n\nhouse close\n')
		expect(codes(resolved)).toEqual(['section-not-held'])
		expect(resolved.warnings[0]?.message).toMatch(/plugin house: .*"Missing"/)
	})

	it('cuts a body to its listed top-level sections in document order, subsections kept, the preamble left out', () => {
		const body = 'intro\n\n## A\n\na\n\n### A1\n\na1\n\n## B\n\n<!-- merge: patch -->\nb\n\n## C\n\nc\n'

		expect(pickSections(body, [{ heading: 'C' }, { heading: 'a' }, { heading: 'B', merge: 'remove' }])).toEqual({
			body: '## A\n\na\n\n### A1\n\na1\n\n## B\n<!-- merge: remove -->\n\nb\n\n## C\n\nc\n',
			missing: [],
		})
		expect(pickSections(body, [{ heading: 'Z' }]).missing).toEqual(['Z'])
	})

	it("R171, R172, R184: writes an annotation that follows blank lines one blank line under the heading, the marker after it, and the source's spacing before the text", () => {
		expect(pickSections('## A\n\n\n<!-- ail id: a -->\na\n', [{ heading: 'A', merge: 'combine' }]).body).toBe(
			'## A\n\n<!-- ail id: a -->\n<!-- merge: combine -->\na\n',
		)
		const body = '## A\n\n<!-- ail id: a -->\n\na\n'

		expect(pickSections(body, [{ heading: 'A', merge: 'combine' }]).body).toBe(
			'## A\n\n<!-- ail id: a -->\n<!-- merge: combine -->\n\na\n',
		)
	})

	it("R184, R182: moves another tool's comment before the annotation up with it, after a blank line too", () => {
		const body = '## A\n\n<!-- toc: false -->\n<!-- ail id: a -->\n<!-- ail owner: me -->\n\na\n'

		expect(pickSections(body, [{ heading: 'A', merge: 'patch' }]).body).toBe(
			'## A\n\n<!-- toc: false -->\n<!-- ail id: a -->\n<!-- ail owner: me -->\n<!-- merge: patch -->\n\na\n',
		)
		expect(pickSections(body.replace('\n\n<!-- toc', '\n<!-- toc'), [{ heading: 'A', merge: 'patch' }]).body).toBe(
			'## A\n\n<!-- toc: false -->\n<!-- ail id: a -->\n<!-- ail owner: me -->\n<!-- merge: patch -->\n\na\n',
		)
	})

	it("R184, R183: leaves another tool's comment after a blank line, with no annotation after it, as text after the marker", () => {
		expect(pickSections('## A\n\n<!-- toc: false -->\n\na\n', [{ heading: 'A', merge: 'patch' }]).body).toBe(
			'## A\n<!-- merge: patch -->\n\n<!-- toc: false -->\n\na\n',
		)
	})

	it('R184, R195, R200: a chosen section keeps no blank line after its run when its source has none, through a step', () => {
		const section = '## A\n<!-- ail id: a -->\nBody.\n'

		expect(pickSections(section, [{ heading: 'A', merge: 'patch' }]).body).toBe(
			'## A\n\n<!-- ail id: a -->\n<!-- merge: patch -->\nBody.\n',
		)
		for (const sections of ['[{A: patch}]', '[A]']) {
			const resolved = resolveReference('name', [
				layer('repo', { 'name.md': `---\nextends:\n  - base\n  - house:\n      sections: ${sections}\n---\n` }),
				plugin('house', { 'name.md': section }),
				plugin('base', { 'name.md': '## A\n\nbase a\n\n## B\n\nbase b\n' }),
			])

			expect(resolved.warnings, sections).toEqual([])
			expect(resolved.content, sections).toBe('## A\n\n<!-- ail id: a -->\nBody.\n\n## B\n\nbase b\n')
		}
	})

	it('R184, R192: a blank line between two comments of a chosen section adds none before its text', () => {
		expect(
			pickSections('## A\n\n<!-- toc: false -->\n\n<!-- ail id: a -->\na\n', [{ heading: 'A', merge: 'patch' }]).body,
		).toBe('## A\n\n<!-- toc: false -->\n<!-- ail id: a -->\n<!-- merge: patch -->\na\n')
	})

	it("R184: the step's marker takes the place of a marker the section holds among its annotation comments", () => {
		expect(
			pickSections('## A\n\n<!-- merge: replace -->\n<!-- ail id: a -->\n\na\n', [{ heading: 'A', merge: 'combine' }])
				.body,
		).toBe('## A\n\n<!-- ail id: a -->\n<!-- merge: combine -->\n\na\n')
	})
})

describe('R6 fixture (patch example)', () => {
	it('patches the first document by the second to give the third', () => {
		const below = '# Checks\nRun lint.\n## Lint\nUse biome.\n## Tests\nRun vitest.\n# Style\nShort lines.\n'
		const over =
			'# Checks\nRun lint and types.\n## Tests\nRun vitest with coverage.\n## Types\nUse tsc.\n# Docs\nWrite docs.\n'
		const expected =
			'# Checks\nRun lint and types.\n## Lint\nUse biome.\n## Tests\nRun vitest with coverage.\n## Types\nUse tsc.\n# Style\nShort lines.\n# Docs\nWrite docs.\n'
		const resolved = resolveReference('checks', [
			layer('repo', { 'checks.md': over }),
			plugin('a', { 'checks.md': below }),
		])

		// The composed document puts a blank line between blocks; the fixture is written without them.
		expect(resolved.content?.replace(/\n\n/g, '\n')).toBe(expected)
		expect(resolved.warnings).toEqual([])
	})
})
