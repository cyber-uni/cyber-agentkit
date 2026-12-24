import { expect, it } from 'vitest'
import { findInstructionSection } from './find-section.js'
import * as fixtures from './instruction-fixtures.js'
import { parseInstructionFile } from './parse-instruction-file.js'
import { resolveInstructionEdges } from './resolve-edges.js'

const agents = `<!-- ail 1.0 -->
# Project

Intro.

## **S1** Commit Discipline

Commit each unit.

### Messages

Use Conventional Commits.

## Testing

Run the tests.
`

it('E1: finds a section of a comment-opted AGENTS.md by id', () => {
	const found = findInstructionSection(agents, 'AGENTS.md', 'testing')
	if (found.status !== 'found') throw new Error('not found')
	expect(found.heading).toBe('Testing')
	expect(found.text).toContain('Run the tests.')
})

it('E2: answers the heading, the range, and the text of the section with its subsections', () => {
	const found = findInstructionSection(agents, 'AGENTS.md', 'S1')
	if (found.status !== 'found') throw new Error('not found')
	expect(found.heading).toBe('**S1** Commit Discipline')
	expect(found.text).toBe(
		'## **S1** Commit Discipline\n\nCommit each unit.\n\n### Messages\n\nUse Conventional Commits.\n\n',
	)
	expect(agents.slice(found.range.start, found.range.end)).toBe(found.text)
	expect(found.range.startLine).toBe(6)
})

it('E3: the same bold ID finds the same section after its heading is reworded', () => {
	const reworded = agents.replace('Commit Discipline', 'How we commit')
	const found = findInstructionSection(reworded, 'AGENTS.md', 'S1')
	if (found.status !== 'found') throw new Error('not found')
	expect(found.heading).toBe('**S1** How we commit')
	expect(found.text).toContain('Commit each unit.')
	expect(found.text.startsWith('## **S1** How we commit')).toBe(true)
	// an anchor follows the heading's text
	expect(findInstructionSection(reworded, 'AGENTS.md', 'commit-discipline')).toEqual({ status: 'not-found' })
})

it('E4: an unknown id and a file that does not opt in are told apart from a section', () => {
	expect(findInstructionSection(agents, 'AGENTS.md', 'nothing')).toEqual({ status: 'not-found' })
	expect(findInstructionSection('# Plain\n\n## A\n', 'AGENTS.md', 'a')).toEqual({
		status: 'not-opted-in',
	})
	const empty = findInstructionSection('<!-- ail 1.0 -->\n# T\n', 'AGENTS.md', 't')
	expect(empty.status).toBe('found')
})

it('E5: a duplicated id finds the first section, and the model still reports the duplicate', () => {
	const twice = `${agents}\n## **S1** Other\n\nSecond.\n`
	const found = findInstructionSection(twice, 'AGENTS.md', 'S1')
	if (found.status !== 'found') throw new Error('not found')
	expect(found.heading).toBe('**S1** Commit Discipline')
	expect(found.text).not.toContain('Second.')
	const duplicate = parseInstructionFile(twice, 'AGENTS.md')?.problems.find((p) => p.code === 'duplicate-id')
	expect(duplicate?.line).toBe(18)
})

it('E6: a CLAUDE.md that opts in with the comment gets a model, and its ids are found', () => {
	const claude = '<!-- ail 1.0 -->\n# CLAUDE.md\n\n## Style\n\nBe brief.\n'
	expect(parseInstructionFile(claude, 'CLAUDE.md')).toMatchObject({ optIn: 'comment' })
	const found = findInstructionSection(claude, 'CLAUDE.md', 'style')
	expect(found).toMatchObject({ status: 'found', heading: 'Style' })
})

it('E7: the range and the text are of the file as it is, with a BOM and with CRLF line ends', () => {
	const plain = '<!-- ail 1.0 -->\n# T\n\n## A\n<!-- note -->\n\nOne.\n\n## B\n\nTwo.\n'
	for (const text of [`\uFEFF${plain}`, plain.replace(/\n/g, '\r\n'), `\uFEFF${plain.replace(/\n/g, '\r\n')}`]) {
		const found = findInstructionSection(text, 'AGENTS.md', 'a')
		if (found.status !== 'found') throw new Error('not found')
		expect(found.text).toBe(
			text.includes('\r') ? '## A\r\n<!-- note -->\r\n\r\nOne.\r\n\r\n' : '## A\n<!-- note -->\n\nOne.\n\n',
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

### References

Commit notes.

## Skills

### References

Skill refs.
`

it('E8: an id path or a trailing part finds the one section; the full path is always unique', () => {
	for (const [address, heading, text] of [
		['skills/references', 'References', 'Skill refs.'],
		['commit-discipline/references', 'References', 'Commit notes.'],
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
		paths: ['project/commit-discipline/references', 'project/skills/references'],
	})
	expect(findInstructionSection(scoped, 'AGENTS.md', 'a//b')).toEqual({ status: 'not-found' })
})

it('E10: a duplicate under one parent finds the first, and the second is not a second match', () => {
	const twice = `${scoped}\n### **R1** One\n\nFirst one.\n\n### **R1** Again\n\nAgain.\n`
	const found = findInstructionSection(twice, 'AGENTS.md', 'skills/R1')
	if (found.status !== 'found') throw new Error('not found')
	expect(found.text).toContain('First one.')
	expect(found.text).not.toContain('Again.')
	expect(parseInstructionFile(twice, 'AGENTS.md')?.problems.map((problem) => problem.code)).toEqual(['duplicate-id'])
	const entries = `${scoped}\n**X1** First.\n\n**X1** Later.\n`
	const entry = findInstructionSection(entries, 'AGENTS.md', 'X1')
	if (entry.status !== 'found') throw new Error('not found')
	expect(entry.text).toContain('First.')
	expect(entry.text).not.toContain('Later.')
})

it('E11: a found section answers the id it declares and its full id path', () => {
	const found = findInstructionSection(scoped, 'AGENTS.md', 'skills/references')
	if (found.status !== 'found') throw new Error('not found')
	expect(found).toMatchObject({ id: 'references', idPath: 'project/skills/references' })
})

it("E12: an address with no namespace finds the one match or the owner's own section, and is ambiguous with each full id path when two plugins match", () => {
	const found = findInstructionSection(fixtures.namespacedAgents, 'AGENTS.md', 'rules')
	if (found.status !== 'found') throw new Error('not found')
	expect(found.idPath).toBe('buddy-agent-harness:delegation/rules')
	expect(findInstructionSection(fixtures.namespacedAgents, 'AGENTS.md', 'delegation')).toMatchObject({
		status: 'found',
		idPath: 'agents/delegation',
	})
	expect(findInstructionSection(fixtures.namespacedAgents, 'AGENTS.md', 'agents/delegation')).toMatchObject({
		status: 'found',
		idPath: 'agents/delegation',
	})
	const own = findInstructionSection(fixtures.namespacedAgents, 'AGENTS.md', 'other-plugin:delegation')
	expect(own).toMatchObject({ status: 'found', id: 'delegation' })
	const two = '<!-- ail 1.0 -->\n# T\n\n## D\n<!-- ail plugin: a:d -->\n\n## D\n<!-- ail plugin: b:d -->\n'
	expect(findInstructionSection(two, 'AGENTS.md', 'd')).toEqual({ status: 'ambiguous', paths: ['a:d', 'b:d'] })
	const one = '<!-- ail 1.0 -->\n# T\n\n## D\n<!-- ail plugin: plug:delegation -->\n\nBody.\n'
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
	expect(found).toMatchObject({ status: 'found', id: 'references', idPath: 'project/skills/references' })
	expect(found).not.toHaveProperty('namespace')
	expect(findInstructionSection(agents, 'AGENTS.md', 'S1')).toMatchObject({ status: 'found', idPath: 'project/S1' })
	expect(findInstructionSection(scoped, 'AGENTS.md', 'references')).toEqual({
		status: 'ambiguous',
		paths: ['project/commit-discipline/references', 'project/skills/references'],
	})
	expect(findInstructionSection(agents, 'AGENTS.md', 'plug:S1')).toEqual({ status: 'not-found' })
})

const withEntries = [
	'<!-- ail 1.0 -->',
	'# T',
	'',
	'## Use cases',
	'',
	'**UC7.1** The first case.',
	'<!-- ail owner: me -->',
	'',
	'- **UC7.2** item one',
	'  continued',
	'  <!-- ail depends: #use-cases -->',
	'- item two',
	'',
	'## Other',
	'',
	'Last.',
	'',
].join('\n')

it("E15: an address that names an entry finds it with its own range and text, as a section's is found (R57, instruction-model#UC9.6)", () => {
	const paragraph = findInstructionSection(withEntries, 'AGENTS.md', 'use-cases/UC7.1')
	if (paragraph.status !== 'found') throw new Error('not found')
	expect(paragraph).toMatchObject({
		kind: 'entry',
		entryKind: 'paragraph',
		id: 'UC7.1',
		idPath: 't/use-cases/UC7.1',
		heading: 'Use cases',
	})
	expect(paragraph.text).toBe('**UC7.1** The first case.\n<!-- ail owner: me -->\n')
	expect(paragraph.range).toMatchObject({ startLine: 6, endLine: 7 })
	expect(withEntries.slice(paragraph.range.start, paragraph.range.end)).toBe(paragraph.text)
	const item = findInstructionSection(withEntries, 'AGENTS.md', 'UC7.2')
	if (item.status !== 'found') throw new Error('not found')
	expect(item).toMatchObject({ kind: 'entry', entryKind: 'list-item', idPath: 't/use-cases/UC7.2' })
	expect(item.text).toBe('- **UC7.2** item one\n  continued\n  <!-- ail depends: #use-cases -->\n')
	expect(findInstructionSection(withEntries, 'AGENTS.md', 'use-cases')).toMatchObject({ kind: 'section' })
})

it("E15: an entry's range is of the file as it is, with a BOM and CRLF line ends (R57)", () => {
	const crlf = `\uFEFF${withEntries.replace(/\n/g, '\r\n')}`
	const found = findInstructionSection(crlf, 'AGENTS.md', 'UC7.1')
	if (found.status !== 'found') throw new Error('not found')
	expect(found.text).toBe('**UC7.1** The first case.\r\n<!-- ail owner: me -->\r\n')
	expect(crlf.slice(found.range.start, found.range.end)).toBe(found.text)
})

it('E16: an address ambiguous for an edge is ambiguous for find, and one nothing matches finds nothing (R57, instruction-model#UC9.7)', () => {
	const text = '<!-- ail 1.0 -->\n# T\n\n## **X1** X\n\n## A\n\n**X1** Text.\n'
	const model = parseInstructionFile(text, 'AGENTS.md')
	expect(model?.entries?.map((entry) => entry.idPath)).toEqual(['t/a/X1'])
	expect(findInstructionSection(text, 'AGENTS.md', 'X1')).toEqual({ status: 'ambiguous', paths: ['t/X1', 't/a/X1'] })
	const edge = resolveInstructionEdges(parseInstructionFile(`${text}\n## B\n<!-- ail depends: #X1 -->\n`, 'AGENTS.md')!)
	expect(edge.edges[0]).toMatchObject({ status: 'unresolved', reason: 'ambiguous' })
	expect(findInstructionSection(text, 'AGENTS.md', 'a/X1')).toMatchObject({ status: 'found', kind: 'entry' })
	expect(findInstructionSection(text, 'AGENTS.md', 'nope')).toEqual({ status: 'not-found' })
})
