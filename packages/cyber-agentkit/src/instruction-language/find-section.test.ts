import { expect, it } from 'vitest'
import { findInstructionSection } from './find-section.js'
import * as fixtures from './instruction-fixtures.js'
import { parseInstructionFile } from './parse-instruction-file.js'
import { resolveInstructionEdges } from './resolve-edges.js'

const agents = `<!-- ail 1.0 -->
# Project

Intro.

## Commit Discipline
<!-- ail id: commits -->

Commit each unit.

### Messages

Use Conventional Commits.

## Testing
<!-- ail id: testing -->

Run the tests.
`

it('E1: finds a section of a comment-opted AGENTS.md by id', () => {
	const found = findInstructionSection(agents, 'AGENTS.md', 'testing')
	if (found.status !== 'found') throw new Error('not found')
	expect(found.heading).toBe('Testing')
	expect(found.text).toContain('Run the tests.')
})

it('E2: answers the heading, the range, and the text of the section with its subsections', () => {
	const found = findInstructionSection(agents, 'AGENTS.md', 'commits')
	if (found.status !== 'found') throw new Error('not found')
	expect(found.heading).toBe('Commit Discipline')
	expect(found.text).toBe(
		'## Commit Discipline\n<!-- ail id: commits -->\n\nCommit each unit.\n\n### Messages\n\nUse Conventional Commits.\n\n',
	)
	expect(agents.slice(found.range.start, found.range.end)).toBe(found.text)
	expect(found.range.startLine).toBe(6)
})

it('E3: the same id finds the same section after its heading is reworded', () => {
	const reworded = agents.replace('## Commit Discipline', '## How we commit')
	const found = findInstructionSection(reworded, 'AGENTS.md', 'commits')
	if (found.status !== 'found') throw new Error('not found')
	expect(found.heading).toBe('How we commit')
	expect(found.text).toContain('Commit each unit.')
	expect(found.text.startsWith('## How we commit')).toBe(true)
})

it('E4: an unknown id and a file that does not opt in are told apart from a section', () => {
	expect(findInstructionSection(agents, 'AGENTS.md', 'nothing')).toEqual({ status: 'not-found' })
	expect(findInstructionSection('# Plain\n\n## A\n<!-- ail id: a -->\n', 'AGENTS.md', 'a')).toEqual({
		status: 'not-opted-in',
	})
	const empty = findInstructionSection('<!-- ail 1.0 -->\n# T\n<!-- ail id: t -->\n', 'AGENTS.md', 't')
	expect(empty.status).toBe('found')
})

it('E5: a duplicated id finds the first section, and the model still reports the duplicate', () => {
	const twice = `${agents}\n## Other\n<!-- ail id: commits -->\n\nSecond.\n`
	const found = findInstructionSection(twice, 'AGENTS.md', 'commits')
	if (found.status !== 'found') throw new Error('not found')
	expect(found.heading).toBe('Commit Discipline')
	expect(found.text).not.toContain('Second.')
	const duplicate = parseInstructionFile(twice, 'AGENTS.md')?.problems.find((p) => p.code === 'duplicate-id')
	expect(duplicate?.line).toBe(21)
})

it('E6: a CLAUDE.md that opts in with the comment gets a model, and its ids are found', () => {
	const claude = '<!-- ail 1.0 -->\n# CLAUDE.md\n\n## Style\n<!-- ail id: style -->\n\nBe brief.\n'
	expect(parseInstructionFile(claude, 'CLAUDE.md')).toMatchObject({ optIn: 'comment' })
	const found = findInstructionSection(claude, 'CLAUDE.md', 'style')
	expect(found).toMatchObject({ status: 'found', heading: 'Style' })
})

it('E7: the range and the text are of the file as it is, with a BOM and with CRLF line ends', () => {
	const plain = '<!-- ail 1.0 -->\n# T\n\n## A\n<!-- ail id: a -->\n\nOne.\n\n## B\n\nTwo.\n'
	for (const text of [`\uFEFF${plain}`, plain.replace(/\n/g, '\r\n'), `\uFEFF${plain.replace(/\n/g, '\r\n')}`]) {
		const found = findInstructionSection(text, 'AGENTS.md', 'a')
		if (found.status !== 'found') throw new Error('not found')
		expect(found.text).toBe(
			text.includes('\r') ? '## A\r\n<!-- ail id: a -->\r\n\r\nOne.\r\n\r\n' : '## A\n<!-- ail id: a -->\n\nOne.\n\n',
		)
		expect(text.slice(found.range.start, found.range.end)).toBe(found.text)
		expect(found.range.startLine).toBe(4)
	}
	const model = parseInstructionFile(`\uFEFF${plain.replace(/\n/g, '\r\n')}`, 'AGENTS.md')
	expect(model?.sections[1]?.range.start).toBe(plain.indexOf('## A'))
})

const scoped = `<!-- ail 1.0 -->
# Project

## Commit Discipline
<!-- ail id: commit-discipline -->

### References

Commit refs.

### Notes
<!-- ail id: references -->

Commit notes.

## Skills
<!-- ail id: skills -->

### References
<!-- ail id: references -->

Skill refs.
`

it('E8: an id path or a trailing part finds the one section; the full path is always unique', () => {
	for (const [address, heading, text] of [
		['skills/references', 'References', 'Skill refs.'],
		['commit-discipline/references', 'Notes', 'Commit notes.'],
		['commit-discipline', 'Commit Discipline', 'Commit notes.'],
	] as const) {
		const found = findInstructionSection(scoped, 'AGENTS.md', address)
		if (found.status !== 'found') throw new Error(`${address} not found`)
		expect(found.heading).toBe(heading)
		expect(found.text).toContain(text)
	}
})

it('E9: an address that matches sections under different parents is ambiguous, with each full id path', () => {
	expect(findInstructionSection(scoped, 'AGENTS.md', 'references')).toEqual({
		status: 'ambiguous',
		paths: ['commit-discipline/references', 'skills/references'],
	})
	expect(findInstructionSection(scoped, 'AGENTS.md', 'a//b')).toEqual({ status: 'not-found' })
})

it('E10: a duplicate under one parent finds the first, and the second is not a second match', () => {
	const twice = `${scoped}\n### Again\n<!-- ail id: references -->\n\nAgain.\n`
	const found = findInstructionSection(twice, 'AGENTS.md', 'skills/references')
	if (found.status !== 'found') throw new Error('not found')
	expect(found.text).toContain('Skill refs.')
	expect(found.text).not.toContain('Again.')
	expect(parseInstructionFile(twice, 'AGENTS.md')?.problems.map((problem) => problem.code)).toEqual(['duplicate-id'])
	const entries = `${scoped}\nFirst.\n<!-- ail id: x -->\n\nLater.\n<!-- ail id: x -->\n`
	const entry = findInstructionSection(entries, 'AGENTS.md', 'x')
	if (entry.status !== 'found') throw new Error('not found')
	expect(entry.text).toContain('First.')
	expect(entry.text).not.toContain('Later.')
})

it('E11: a found section answers the id it declares and its full id path', () => {
	const found = findInstructionSection(scoped, 'AGENTS.md', 'skills/references')
	if (found.status !== 'found') throw new Error('not found')
	expect(found).toMatchObject({ id: 'references', idPath: 'skills/references' })
})

it('E12: an address with no namespace finds the one match, and is ambiguous with each full id path when two match', () => {
	const found = findInstructionSection(fixtures.namespacedAgents, 'AGENTS.md', 'rules')
	if (found.status !== 'found') throw new Error('not found')
	expect(found.idPath).toBe('buddy-agent-harness:delegation/rules')
	expect(findInstructionSection(fixtures.namespacedAgents, 'AGENTS.md', 'delegation')).toMatchObject({
		status: 'found',
		idPath: 'delegation',
	})
	const own = findInstructionSection(fixtures.namespacedAgents, 'AGENTS.md', 'other-plugin:delegation')
	expect(own).toMatchObject({ status: 'found', id: 'delegation' })
	const two = '<!-- ail 1.0 -->\n# T\n\n## D\n<!-- ail id: a:d -->\n\n## D\n<!-- ail id: b:d -->\n'
	expect(findInstructionSection(two, 'AGENTS.md', 'd')).toEqual({ status: 'ambiguous', paths: ['a:d', 'b:d'] })
	const one = '<!-- ail 1.0 -->\n# T\n\n## D\n<!-- ail id: plug:delegation -->\n\nBody.\n'
	expect(findInstructionSection(one, 'AGENTS.md', 'delegation')).toMatchObject({
		status: 'found',
		idPath: 'plug:delegation',
	})
})

it('E13: a found section answers the namespace it declares', () => {
	const found = findInstructionSection(fixtures.namespacedAgents, 'AGENTS.md', 'buddy-agent-harness:delegation')
	expect(found).toMatchObject({ status: 'found', id: 'delegation', namespace: 'buddy-agent-harness' })
	const bare = findInstructionSection(scoped, 'AGENTS.md', 'skills/references')
	expect(bare).not.toHaveProperty('namespace')
})

it('E14: a file with no namespaces finds exactly as before: the same sections, id paths, and ambiguity', () => {
	const found = findInstructionSection(scoped, 'AGENTS.md', 'skills/references')
	expect(found).toMatchObject({ status: 'found', id: 'references', idPath: 'skills/references' })
	expect(found).not.toHaveProperty('namespace')
	expect(findInstructionSection(agents, 'AGENTS.md', 'commits')).toMatchObject({ status: 'found', idPath: 'commits' })
	expect(findInstructionSection(scoped, 'AGENTS.md', 'references')).toEqual({
		status: 'ambiguous',
		paths: ['commit-discipline/references', 'skills/references'],
	})
	expect(findInstructionSection(agents, 'AGENTS.md', 'plug:commits')).toEqual({ status: 'not-found' })
})

const withEntries = [
	'<!-- ail 1.0 -->',
	'# T',
	'',
	'## Use cases',
	'<!-- ail id: use-cases -->',
	'',
	'The first case.',
	'<!-- ail id: UC7.1 -->',
	'',
	'- **UC7.2** item one',
	'  continued',
	'  <!-- ail depends: #use-cases -->',
	'- item two',
	'',
	'## Other',
	'<!-- ail id: other -->',
	'',
	'Last.',
	'',
].join('\n')

it("E15: an address that names an entry finds it with its own range and text, as a section's is found (R57, UC9.6)", () => {
	const paragraph = findInstructionSection(withEntries, 'AGENTS.md', 'use-cases/UC7.1')
	if (paragraph.status !== 'found') throw new Error('not found')
	expect(paragraph).toMatchObject({
		kind: 'entry',
		entryKind: 'paragraph',
		id: 'UC7.1',
		idPath: 'use-cases/UC7.1',
		heading: 'Use cases',
	})
	expect(paragraph.text).toBe('The first case.\n<!-- ail id: UC7.1 -->\n')
	expect(paragraph.range).toMatchObject({ startLine: 7, endLine: 8 })
	expect(withEntries.slice(paragraph.range.start, paragraph.range.end)).toBe(paragraph.text)
	const item = findInstructionSection(withEntries, 'AGENTS.md', 'UC7.2')
	if (item.status !== 'found') throw new Error('not found')
	expect(item).toMatchObject({ kind: 'entry', entryKind: 'list-item', idPath: 'use-cases/UC7.2' })
	expect(item.text).toBe('- **UC7.2** item one\n  continued\n  <!-- ail depends: #use-cases -->\n')
	expect(findInstructionSection(withEntries, 'AGENTS.md', 'use-cases')).toMatchObject({ kind: 'section' })
})

it("E15: an entry's range is of the file as it is, with a BOM and CRLF line ends (R57)", () => {
	const crlf = `\uFEFF${withEntries.replace(/\n/g, '\r\n')}`
	const found = findInstructionSection(crlf, 'AGENTS.md', 'UC7.1')
	if (found.status !== 'found') throw new Error('not found')
	expect(found.text).toBe('The first case.\r\n<!-- ail id: UC7.1 -->\r\n')
	expect(crlf.slice(found.range.start, found.range.end)).toBe(found.text)
})

it('E16: an address ambiguous for an edge is ambiguous for find, and one nothing matches finds nothing (R57, UC9.7)', () => {
	const text =
		'<!-- ail 1.0 -->\n# T\n\n## X\n<!-- ail id: x -->\n\n## A\n<!-- ail id: a -->\n\nText.\n<!-- ail id: x -->\n'
	const model = parseInstructionFile(text, 'AGENTS.md')
	expect(model?.entries?.map((entry) => entry.idPath)).toEqual(['a/x'])
	expect(findInstructionSection(text, 'AGENTS.md', 'x')).toEqual({ status: 'ambiguous', paths: ['x', 'a/x'] })
	const edge = resolveInstructionEdges(
		parseInstructionFile(`${text}\n## B\n<!-- ail id: b; depends: #x -->\n`, 'AGENTS.md')!,
	)
	expect(edge.edges[0]).toMatchObject({ status: 'unresolved', reason: 'ambiguous' })
	expect(findInstructionSection(text, 'AGENTS.md', 'a/x')).toMatchObject({ status: 'found', kind: 'entry' })
	expect(findInstructionSection(text, 'AGENTS.md', 'nope')).toEqual({ status: 'not-found' })
})
