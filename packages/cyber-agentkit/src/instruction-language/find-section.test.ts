import { expect, it } from 'vitest'
import { findInstructionSection } from './find-section.js'
import { parseInstructionFile } from './parse-instruction-file.js'

const agents = `<!-- instruction-lang: 1.0 -->
# Project

Intro.

## Commit Discipline
<!-- id: commits -->

Commit each unit.

### Messages

Use Conventional Commits.

## Testing
<!-- id: testing -->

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
		'## Commit Discipline\n<!-- id: commits -->\n\nCommit each unit.\n\n### Messages\n\nUse Conventional Commits.\n\n',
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
	expect(findInstructionSection('# Plain\n\n## A\n<!-- id: a -->\n', 'AGENTS.md', 'a')).toEqual({
		status: 'not-opted-in',
	})
	const empty = findInstructionSection('<!-- instruction-lang: 1.0 -->\n# T\n<!-- id: t -->\n', 'AGENTS.md', 't')
	expect(empty.status).toBe('found')
})

it('E5: a duplicated id finds the first section, and the model still reports the duplicate', () => {
	const twice = `${agents}\n## Other\n<!-- id: commits -->\n\nSecond.\n`
	const found = findInstructionSection(twice, 'AGENTS.md', 'commits')
	if (found.status !== 'found') throw new Error('not found')
	expect(found.heading).toBe('Commit Discipline')
	expect(found.text).not.toContain('Second.')
	const duplicate = parseInstructionFile(twice, 'AGENTS.md')?.problems.find((p) => p.code === 'duplicate-id')
	expect(duplicate?.line).toBe(21)
})

it('E6: a CLAUDE.md that opts in with the comment gets a model, and its ids are found', () => {
	const claude = '<!-- instruction-lang: 1.0 -->\n# CLAUDE.md\n\n## Style\n<!-- id: style -->\n\nBe brief.\n'
	expect(parseInstructionFile(claude, 'CLAUDE.md')).toMatchObject({ optIn: 'comment' })
	const found = findInstructionSection(claude, 'CLAUDE.md', 'style')
	expect(found).toMatchObject({ status: 'found', heading: 'Style' })
})

it('E7: the range and the text are of the file as it is, with a BOM and with CRLF line ends', () => {
	const plain = '<!-- instruction-lang: 1.0 -->\n# T\n\n## A\n<!-- id: a -->\n\nOne.\n\n## B\n\nTwo.\n'
	for (const text of [`\uFEFF${plain}`, plain.replace(/\n/g, '\r\n'), `\uFEFF${plain.replace(/\n/g, '\r\n')}`]) {
		const found = findInstructionSection(text, 'AGENTS.md', 'a')
		if (found.status !== 'found') throw new Error('not found')
		expect(found.text).toBe(
			text.includes('\r') ? '## A\r\n<!-- id: a -->\r\n\r\nOne.\r\n\r\n' : '## A\n<!-- id: a -->\n\nOne.\n\n',
		)
		expect(text.slice(found.range.start, found.range.end)).toBe(found.text)
		expect(found.range.startLine).toBe(4)
	}
	const model = parseInstructionFile(`\uFEFF${plain.replace(/\n/g, '\r\n')}`, 'AGENTS.md')
	expect(model?.sections[1]?.range.start).toBe(plain.indexOf('## A'))
})
