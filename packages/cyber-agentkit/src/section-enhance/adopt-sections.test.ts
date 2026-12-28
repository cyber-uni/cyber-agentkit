import { describe, expect, it } from 'vitest'
import { formatInstructionFile } from '../instruction-language/format-instruction-file.js'
import { parseInstructionFile } from '../instruction-language/parse-instruction-file.js'
import { matchSection } from '../instruction-language/section-address.js'
import type { DeclaredSection, DeclaredSections } from '../section-history/declared-sections.js'
import { entry } from '../section-history/section-fixture.js'
import { adoptSections } from './adopt-sections.js'

const OLD = 'Run the tests first. Keep commits small. Never push red.'
const NEW = 'Run the tests first. Keep commits tiny. Never push red.'

const plugin = (sections: Record<string, Partial<DeclaredSection> & { text: string }>): DeclaredSections => ({
	plugin: 'plug',
	folder: 'refs',
	sections: new Map(Object.entries(sections).map(([id, one]) => [id, { history: '', meta: {}, ...one }])),
	lostMarkers: [],
	malformed: [],
	invalidIds: [],
	invalidDestinations: [],
})
const shipped = { text: `# Commits\n${NEW}\n`, history: entry(`## Commits\n${OLD}`) }
const plugins = [plugin({ s: shipped })]
const adopt = (text: string, confirm: string[] = [], list = plugins) =>
	adoptSections({ text, path: 'AGENTS.md', plugins: list, confirm })

describe('adopt sections', () => {
	it("E1: a file that does not opt in gets the marker, and a claim with the plugin's name on a section recognised by its text", () => {
		const text = `# Project\n\n## Commits\n${OLD}\n`
		const done = adopt(text)
		expect(done).toMatchObject({ status: 'written', optedIn: true, tagged: ['plug:s'] })
		const written = (done as { text: string }).text
		expect(written).toBe(`<!-- ail 0.1 -->\n\n# Project\n\n## Commits\n\n<!-- ail plugin: plug:s -->\n\n${OLD}\n`)
		const model = parseInstructionFile(written, 'AGENTS.md')
		expect(matchSection(model?.sections ?? [], 'plug:s').status).toBe('found')
	})

	it('E2: a heading-only match is tagged only when its key is confirmed, and a confirmation for any other key is refused', () => {
		const text = '# Project\n\n## Commits\nCommit as you like.\n'
		const unconfirmed = adopt(text)
		expect(unconfirmed).toMatchObject({ status: 'written', optedIn: true, tagged: [] })
		expect((unconfirmed as { text: string }).text).not.toContain('id:')
		expect(adopt(text, ['plug:s'])).toMatchObject({ status: 'written', tagged: ['plug:s'] })
		expect(adopt(text, ['plug:other'])).toMatchObject({ status: 'refused', code: 'unknown-confirmation' })
		expect(adopt(`# Project\n\n## Commits\n${OLD}\n`, ['plug:s'])).toMatchObject({
			status: 'refused',
			code: 'unknown-confirmation',
		})
	})

	it('E5: a file on the deprecated version 1.0 keeps it, in either form, and takes only the claims', () => {
		for (const head of ['<!-- ail 1.0 -->\n\n', '---\nmetadata:\n  ail: "1.0"\n---\n\n']) {
			const done = adopt(`${head}# Project\n\n## Commits\n${OLD}\n`)
			expect(done).toMatchObject({ status: 'written', optedIn: false, tagged: ['plug:s'] })
			expect((done as { text: string }).text.startsWith(head)).toBe(true)
			expect((done as { text: string }).text).not.toContain('0.1')
		}
	})

	it('E3: a section that is not recognised, and every other byte of the file, stay as they were', () => {
		const text = `# Project\nIntro   with  odd spacing.\n\n## Mine\nMy own words.\n\n## Commits\n${NEW}\n\n## Tail\nEnd.`
		const written = (adopt(text) as { text: string }).text
		expect(written).toBe(
			`<!-- ail 0.1 -->\n\n# Project\nIntro   with  odd spacing.\n\n## Mine\nMy own words.\n\n## Commits\n\n<!-- ail plugin: plug:s -->\n\n${NEW}\n\n## Tail\nEnd.`,
		)
	})

	it('E11: it writes only the tagged forms, and never the untagged comment or `metadata.instruction-lang` (amend R87)', () => {
		const comment = (adopt(`# Project\n\n## Commits\n${OLD}\n`) as { text: string }).text
		expect(comment).toContain('<!-- ail 0.1 -->')
		expect(comment).toContain('<!-- ail plugin: plug:s -->')
		const framed = (adopt(`---\nname: x\n---\n## Commits\n${OLD}\n`) as { text: string }).text
		expect(framed).toContain('metadata:\n  ail: "0.1"')
		expect(framed).toContain('<!-- ail plugin: plug:s -->')
		for (const text of [comment, framed]) expect(text).not.toMatch(/instruction-lang|<!--\s*id:/)
	})

	it('E4: with no section recognised the opt-in marker alone is added', () => {
		const text = '# Project\n\n## Mine\nMy own words.\n'
		expect(adopt(text)).toMatchObject({
			status: 'written',
			optedIn: true,
			tagged: [],
			text: `<!-- ail 0.1 -->\n\n${text}`,
		})
	})

	it('E5: a file that has opted in is only tagged: no marker is added, and a file with nothing to tag comes back as it was', () => {
		const text = `<!-- ail 0.1 -->\n# Project\n\n## Commits\n${NEW}\n`
		expect(adopt(text)).toMatchObject({
			status: 'written',
			optedIn: false,
			tagged: ['plug:s'],
			text: `<!-- ail 0.1 -->\n# Project\n\n## Commits\n\n<!-- ail plugin: plug:s -->\n\n${NEW}\n`,
		})
		const plain = '<!-- ail 0.1 -->\n# Project\n\nMine.\n'
		expect(adopt(plain)).toMatchObject({ status: 'written', optedIn: false, tagged: [], text: plain })
	})

	it('E6: a leading BOM and the CRLF line endings are kept', () => {
		const done = adopt(`﻿# Project\r\n\r\n## Commits\r\n${NEW}\r\n`)
		expect((done as { text: string }).text).toBe(
			`﻿<!-- ail 0.1 -->\r\n\r\n# Project\r\n\r\n## Commits\r\n\r\n<!-- ail plugin: plug:s -->\r\n\r\n${NEW}\r\n`,
		)
	})

	it('E7: a file that opens with front matter gets the key under its metadata, every other byte kept, and one that cannot take it is refused', () => {
		const plain = `---\nname: x\ndescription: >-\n  Folded   text.\n---\n## Commits\n${NEW}\n`
		const done = adopt(plain)
		expect((done as { text: string }).text).toBe(
			`---\nname: x\ndescription: >-\n  Folded   text.\nmetadata:\n  ail: "0.1"\n---\n## Commits\n\n<!-- ail plugin: plug:s -->\n\n${NEW}\n`,
		)
		expect(done).toMatchObject({ optedIn: true, tagged: ['plug:s'] })
		const written = (done as { text: string }).text
		expect(parseInstructionFile(written, 'AGENTS.md')?.sections[0]?.idPath).toBe('plug:s')
		const meta = adopt(`---\nname: x\nmetadata:\n    other: 1\n---\n## Commits\n${NEW}\n`)
		expect((meta as { text: string }).text).toContain('metadata:\n    ail: "0.1"\n    other: 1\n---')
		expect(adopt(`---\nmetadata: { a: 1 }\n---\n## Commits\n${NEW}\n`)).toMatchObject({
			status: 'refused',
			code: 'blocked',
		})
		const note = adopt(`---\nmetadata:\n    # note\n  a: 1\n---\n## Commits\n${NEW}\n`)
		expect((note as { text: string }).text).toContain('metadata:\n  ail: "0.1"\n    # note\n  a: 1\n---')
		const empty = adopt(`---\nmetadata:\n---\n## Commits\n${NEW}\n`)
		expect((empty as { text: string }).text).toBe(
			`---\nmetadata:\n  ail: "0.1"\n---\n## Commits\n\n<!-- ail plugin: plug:s -->\n\n${NEW}\n`,
		)
		const prose = adopt(`---\ndescription: Say ail is on.\n---\n## Commits\n${NEW}\n`)
		expect(prose).toMatchObject({ status: 'written', optedIn: true })
		const rule = adopt(`---\n\n## Commits\n${NEW}\n`)
		expect((rule as { text: string }).text.startsWith('<!-- ail 0.1 -->\n\n---')).toBe(true)
	})

	it('E8: a nested section takes a claim of its whole key under a tagged parent, and is left alone when the parent is not tagged', () => {
		const nested = [plugin({ a: { text: '# Parent\nParent text.\n' }, 'a/b': { text: '## Child\nChild text.\n' } })]
		const done = adopt('# Project\n\n## Parent\nParent text.\n\n### Child\nChild text.\n', [], nested)
		expect((done as { text: string }).text).toContain('### Child\n\n<!-- ail plugin: plug:a/b -->\n\nChild text.')
		expect(done).toMatchObject({ tagged: ['plug:a', 'plug:a/b'] })
		const left = adopt('# Project\n\n## Parent\nMy parent.\n\n### Child\nChild text.\n', [], nested)
		expect(left).toMatchObject({ status: 'written', tagged: [] })
	})

	it('E9: a setext heading takes the claim after its underline, and the same input gives the same result', () => {
		const text = `Commits\n-------\n${NEW}\n`
		const first = adopt(text)
		expect((first as { text: string }).text).toBe(
			`<!-- ail 0.1 -->\n\nCommits\n-------\n\n<!-- ail plugin: plug:s -->\n\n${NEW}\n`,
		)
		expect(adopt(text)).toEqual(first)
	})

	it('E10: an empty front matter block takes the key inside it, one closed by dots takes it before the dots, and none is turned into body text, also with CRLF', () => {
		const body = `## Commits\n${NEW}\n`
		const cases: [string, string][] = [
			[`---\n---\n${body}`, `---\nmetadata:\n  ail: "0.1"\n---\n## Commits\n\n<!-- ail plugin: plug:s -->\n\n${NEW}\n`],
			[
				`---\nname: x\n...\n${body}`,
				`---\nname: x\nmetadata:\n  ail: "0.1"\n...\n## Commits\n\n<!-- ail plugin: plug:s -->\n\n${NEW}\n`,
			],
		]
		for (const [text, expected] of cases) {
			const done = adopt(text)
			expect((done as { text: string }).text).toBe(expected)
			expect(done).toMatchObject({ optedIn: true, tagged: ['plug:s'] })
			const model = parseInstructionFile((done as { text: string }).text, 'AGENTS.md')
			expect(model?.optIn).toBe('frontmatter')
			expect(matchSection(model?.sections ?? [], 'plug:s').status).toBe('found')
			const crlf = adopt(text.replaceAll('\n', '\r\n'))
			expect((crlf as { text: string }).text).toBe(expected.replaceAll('\n', '\r\n'))
		}
		// front matter that is no map or does not parse is blocked, never read as body text
		expect(adopt(`---\n- a\n---\n${body}`)).toMatchObject({ status: 'refused', code: 'blocked' })
		expect(adopt(`---\na: [\n...\n${body}`)).toMatchObject({ status: 'refused', code: 'blocked' })
	})

	it('E12: each claim comment is written in the canonical form, so format finds nothing to change', () => {
		const nested = [plugin({ a: { text: '# Parent\nParent text.\n' }, 'a/b': { text: '## Child\nChild text.\n' } })]
		for (const [text, list] of [
			[`# Project\n\n## Commits\n${OLD}\n`, plugins],
			[`# Project\n\n## Commits\n\n${OLD}\n`, plugins],
			['# Project\n\n## Parent\nParent text.\n\n### Child\nChild text.\n', nested],
			[`Commits\n-------\n${NEW}\n`, plugins],
		] as const) {
			const done = adopt(text, [], list)
			expect(done).toMatchObject({ status: 'written' })
			const written = (done as { text: string }).text
			expect(written, text).toMatch(/\n\n<!-- ail plugin: [^>]+ -->\n\n/)
			expect(formatInstructionFile(written, 'AGENTS.md').status, text).toBe('canonical')
		}
	})

	it('E13: the claim joins the annotation under the heading as one comment, so the annotation is still read and the file canonical', () => {
		const run = '<!-- ail owner: me -->'
		const merged = '<!-- ail plugin: plug:s; owner: me -->'
		for (const [text, lead] of [
			[`# Project\n\n## Commits\n${run}\n${OLD}\n`, merged],
			[`# Project\n\n## Commits\n${run}\n\n${OLD}\n`, merged],
			[`# Project\n\n## Commits\n\n<!-- toc: false -->\n${run}\n\n${OLD}\n`, `<!-- toc: false -->\n${merged}`],
			[`# Project\n\n## Commits\n\n<!-- note\nmore -->\n${run}\n\n${OLD}\n`, `<!-- note\nmore -->\n${merged}`],
			[
				`# Project\n\n## Commits\n\n<!-- ail owner:\n me -->\n<!-- ail x.tool: y -->\n\n${OLD}\n`,
				'<!-- ail plugin: plug:s; owner: me; x.tool: y -->',
			],
		] as const) {
			const done = adopt(text)
			expect(done, text).toMatchObject({ status: 'written', tagged: ['plug:s'] })
			const written = (done as { text: string }).text
			expect(written, text).toContain(`## Commits\n\n${lead}\n\n${OLD}\n`)
			expect(formatInstructionFile(written, 'AGENTS.md').status, text).toBe('canonical')
			const model = parseInstructionFile(written, 'AGENTS.md')
			const section = model?.sections.find((one) => one.id === 'plug:s' || one.idPath === 'plug:s')
			expect(section, text).toBeDefined()
			expect(
				model?.keys.some((key) => key.key === 'owner'),
				text,
			).toBe(true)
		}
	})

	it('E13: with CRLF line ends and a comment over several lines in the run, the run stays whole and its annotation read', () => {
		const text = `# Project\r\n\r\n## Commits\r\n\r\n<!-- note\r\nmore -->\r\n<!-- ail owner: me -->\r\n\r\n${OLD}\r\n`
		const written = (adopt(text) as { text: string }).text
		expect(written).toContain(
			`## Commits\r\n\r\n<!-- note\r\nmore -->\r\n<!-- ail plugin: plug:s; owner: me -->\r\n\r\n${OLD}\r\n`,
		)
		expect(formatInstructionFile(written, 'AGENTS.md').status).toBe('canonical')
	})

	it("E13: another tool's comment after a blank line, with no annotation in its run, stays the section's text after the claim", () => {
		const written = (
			adopt(`# Project\n\n## Commits\n\n<!-- toc: false -->\n\n${OLD}\n`, ['plug:s']) as { text: string }
		).text
		expect(written).toContain(`## Commits\n\n<!-- ail plugin: plug:s -->\n\n<!-- toc: false -->\n\n${OLD}\n`)
	})

	it('E14: a file whose front matter writes a declaration twice is refused as one that cannot be read', () => {
		const text = '---\nmetadata:\n  ail: "0.1"\n  ail.imports.k: a.md\n  ail.imports.k: a.md\n---\n\n# P\n'
		const refused = adoptSections({ text, path: 'AGENTS.md', plugins })
		expect(refused).toMatchObject({ status: 'refused', code: 'repeated-declaration' })
		expect('message' in refused && refused.message).not.toContain('opt in')
	})
})
