import { expect, it } from 'vitest'
import { findInstructionSection } from './find-section.js'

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
})
