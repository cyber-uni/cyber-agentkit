import { describe, expect, it } from 'vitest'
import type { DeclaredSection, DeclaredSections } from '../section-history/declared-sections.js'
import { entry } from '../section-history/section-fixture.js'
import { judgeSections } from '../section-judge/judge-sections.js'
import { recogniseSections } from './recognise-sections.js'

const OLD = 'Run the tests first. Keep commits small. Never push red.'
const NEW = 'Run the tests first. Keep commits tiny. Never push red.'
const marker = '<!-- instruction-lang: 1.0 -->\n'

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
const find = (text: string, plugins = [plugin({ s: shipped })]) =>
	recogniseSections({ text, path: 'AGENTS.md', plugins })

describe('recognise sections', () => {
	it('E1: a section whose heading matches and whose text equals the current wording or one in its history is recognised by its text', () => {
		const current = find(`# Project\n\n## Commits\n${NEW}\n`)
		expect(current.recognised).toMatchObject([{ key: 'plug:s', heading: 'Commits', match: 'text' }])
		const history = find(`# Project\n\n## commits\n${OLD}\n`)
		expect(history.recognised).toMatchObject([{ key: 'plug:s', match: 'text' }])
		expect(history.headingOnly).toEqual([])
	})

	it('E2: a section whose heading matches but whose text equals no wording is a heading-only match, and one that matches nothing is not recognised', () => {
		const found = find('# Project\n\n## Commits\nCommit as you like.\n\n## Other\nNothing to do with it.\n')
		expect(found.recognised).toEqual([])
		expect(found.headingOnly).toMatchObject([{ key: 'plug:s', heading: 'Commits', match: 'heading', line: 3 }])
		const none = find('# Project\n\n## Unrelated\n' + NEW + '\n')
		expect(none).toMatchObject({ recognised: [], headingOnly: [] })
	})

	it('E3: a file that has opted in is read the same way, and a section that already carries an id is not recognised', () => {
		const untagged = find(`${marker}# Project\n\n## Commits\n${NEW}\n`)
		expect(untagged).toMatchObject({ optedIn: true, recognised: [{ key: 'plug:s' }] })
		const tagged = find(`${marker}# Project\n\n## Commits\n<!-- id: plug:s -->\n${NEW}\n`)
		expect(tagged).toMatchObject({ optedIn: true, recognised: [], headingOnly: [] })
	})

	it('E4: a heading that two sections of the file share is recognised as neither', () => {
		const found = find(`# Project\n\n## Commits\n${NEW}\n\n## Commits\n${NEW}\n`)
		expect(found).toMatchObject({ recognised: [], headingOnly: [] })
	})

	it('E5: a file that opens with front matter is read as it would be opted in, and one whose front matter cannot take the key is blocked', () => {
		const found = find(`---\nname: x\n---\n\n## Commits\n${NEW}\n`)
		expect(found).toMatchObject({ optedIn: false, recognised: [{ key: 'plug:s', line: 5 }] })
		expect(found.blocked).toBeUndefined()
		expect(find(`---\nname: x\nmetadata: { a: 1 }\n---\n## Commits\n${NEW}\n`)).toMatchObject({
			recognised: [],
			blocked: expect.stringContaining('block map'),
		})
		// an empty metadata takes the key; a mention of the key in prose is no key; flow, quoted and alias forms stay blocked
		expect(find(`---\nmetadata:\n---\n## Commits\n${NEW}\n`)).toMatchObject({ recognised: [{ line: 4 }] })
		expect(find(`---\ndescription: Say instruction-lang is on.\n---\n## Commits\n${NEW}\n`).blocked).toBeUndefined()
		for (const meta of ['"metadata": { a: 1 }', 'metadata: *x', 'metadata: ~', "'metadata':\n  a: 1"])
			expect(find(`---\nx: &x { a: 1 }\n${meta}\n---\n## Commits\n${NEW}\n`).blocked, meta).toContain('block map')
		expect(find(`---\nmetadata:\n  instruction-lang: ~\n---\n## Commits\n${NEW}\n`).blocked).toContain('already')
		expect(find(`---\njust text\n---\n## Commits\n${NEW}\n`).blocked).toContain('not a map')
		// a horizontal rule is no front matter, and the file takes the comment marker
		const rule = find(`---\n\n## Commits\n${NEW}\n`)
		expect(rule.blocked).toBeUndefined()
		expect(rule.recognised).toMatchObject([{ key: 'plug:s', line: 3 }])
	})

	it('E6: a nested id path is recognised only inside the section its parent is recognised as', () => {
		const plugins = [plugin({ a: { text: '# Parent\nParent text.\n' }, 'a/b': { text: '## Child\nChild text.\n' } })]
		const inside = find('# Project\n\n## Parent\nParent text.\n\n### Child\nChild text.\n', plugins)
		expect(inside.recognised.map((one) => [one.key, one.parent])).toEqual([
			['plug:a', undefined],
			['plug:a/b', 'plug:a'],
		])
		const outside = find('# Project\n\n## Child\nChild text.\n\n## Parent\nParent text.\n', plugins)
		expect(outside.recognised.map((one) => one.key)).toEqual(['plug:a'])
	})

	it('E8: a section held untagged before a managed region at the end of the file is recognised by its text', () => {
		const region = '\n<!-- buddy-agent-harness:begin -->\n\nSkills are canonical.\n\n<!-- buddy-agent-harness:end -->\n'
		const found = find(`# Project\n\n## Commits\n${NEW}\n${region}`)
		expect(found.recognised).toMatchObject([{ key: 'plug:s', match: 'text' }])
		expect(found.headingOnly).toEqual([])
	})

	it('E9: a section with a subsection is recognised by its text with its subsection, plain and before a managed region', () => {
		const plugins = [plugin({ s: { text: `## Commits\n${NEW}\n\n### Detail\nSmall ones.\n` } })]
		const section = `## Commits\n${NEW}\n\n### Detail\nSmall ones.\n`
		const region = '\n<!-- buddy-agent-harness:begin -->\n\nSkills are canonical.\n\n<!-- buddy-agent-harness:end -->\n'
		for (const text of [`# Project\n\n${section}`, `# Project\n\n${section}${region}`])
			expect(find(text, plugins).recognised).toMatchObject([{ key: 'plug:s', match: 'text' }])
		// the same section one level deeper, as the judge reads it: recognised too
		const deeper = `# Project\n\n### Commits\n${NEW}\n\n#### Detail\nSmall ones.\n`
		expect(find(deeper, plugins).recognised).toMatchObject([{ key: 'plug:s', match: 'text' }])
		expect(find(`${deeper}${region}`, plugins).recognised).toMatchObject([{ key: 'plug:s', match: 'text' }])
		// the judge and recognition agree: what is recognised by its text is judged current once tagged, and an owner's own text is not
		for (const [text, recognisedByText] of [
			[deeper, true],
			['# Project\n\n## Commits\nMine entirely.\n\n### Detail\nSmall ones.\n', false],
		] as const) {
			const found = find(text, plugins)
			expect(found.recognised.length > 0).toBe(recognisedByText)
			const tagged = text.replace(/^(#+ Commits\n)/m, '$1<!-- id: plug:s -->\n')
			const verdict = judgeSections({ text: `<!-- instruction-lang: 1.0 -->\n${tagged}`, path: 'AGENTS.md', plugins })
				.verdicts[0]
			expect(verdict?.verdict === 'current' || verdict?.verdict === 'outdated').toBe(recognisedByText)
		}
	})

	it('E10: an empty front matter block, and one closed by dots, are front matter that takes the key, and the lines are those of the file as it is', () => {
		const empty = find(`---\n---\n## Commits\n${NEW}\n`)
		expect(empty.blocked).toBeUndefined()
		expect(empty).toMatchObject({ optedIn: false, recognised: [{ key: 'plug:s', line: 3 }] })
		const dots = find(`---\nname: x\n...\n## Commits\n${NEW}\n`)
		expect(dots.blocked).toBeUndefined()
		expect(dots.recognised).toMatchObject([{ key: 'plug:s', line: 4 }])
	})

	it('E7: reading changes nothing, and the same input gives the same answer', () => {
		const text = `# Project\n\n## Commits\n${NEW}\n`
		const plugins = [plugin({ s: shipped })]
		const before = JSON.stringify(plugins[0]?.sections.get('s'))
		expect(find(text, plugins)).toEqual(find(text, plugins))
		expect(JSON.stringify(plugins[0]?.sections.get('s'))).toBe(before)
	})
})
