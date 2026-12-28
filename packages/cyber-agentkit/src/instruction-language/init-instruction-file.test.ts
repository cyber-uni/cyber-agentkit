import { expect, it } from 'vitest'
import { proposeInstructionInit } from './init-instruction-file.js'
import { parseInstructionFile } from './parse-instruction-file.js'

const skill = `---
name: release-notes
description: Write release notes for a release.
---

# Release notes

## Route a command

See [api](references/api.md).
`

it("R2, R3, R4: a SKILL.md is proposed metadata.ail and a depends edge from its link, under the heading's anchor", () => {
	const proposed = proposeInstructionInit(skill, 'skills/release-notes/SKILL.md')
	expect(proposed.status).toBe('proposed')
	if (proposed.status !== 'proposed') return
	expect(proposed.proposal.optIn).toBe('frontmatter')
	expect(proposed.proposal.sections).toEqual(
		expect.arrayContaining([
			expect.objectContaining({ heading: 'Route a command', id: 'route-a-command', depends: ['references/api.md'] }),
		]),
	)
	expect(proposed.text).toContain('ail: "0.1"')
	expect(proposed.text).toContain('<!-- ail depends: references/api.md -->')
	expect(proposed.text).toContain('See [api](references/api.md).')
	const model = parseInstructionFile(proposed.text, 'skills/release-notes/SKILL.md')
	expect(model?.sections.find((section) => section.heading === 'Route a command')?.id).toBe('route-a-command')
})

it('R2: an AGENTS.md without frontmatter is proposed the comment form and gains no frontmatter', () => {
	const proposed = proposeInstructionInit('# Notes\n\n## Setup\n\nText.\n', 'AGENTS.md')
	expect(proposed.status).toBe('proposed')
	if (proposed.status !== 'proposed') return
	expect(proposed.proposal.optIn).toBe('comment')
	expect(proposed.text.startsWith('<!-- ail 0.1 -->')).toBe(true)
	expect(proposed.text.startsWith('---')).toBe(false)
	// a heading has its anchor, so no section is given anything
	expect(proposed.proposal.sections).toEqual([])
	expect(proposed.text).toBe('<!-- ail 0.1 -->\n\n# Notes\n\n## Setup\n\nText.\n')
})

it('R7: a file that already opts in is given nothing: a section has its id, and its edges are its author’s', () => {
	const text = `<!-- ail 0.1 -->

# Notes

## Setup

## Extra

See [api](references/api.md).
`
	const proposed = proposeInstructionInit(text, 'AGENTS.md')
	expect(proposed).toEqual({ status: 'unchanged', proposal: { optIn: 'already', sections: [] }, text })
})

it('R8: a second run on a file init already wrote changes nothing', () => {
	const first = proposeInstructionInit('# Notes\n\n## Setup\n\nText.\n', 'AGENTS.md')
	expect(first.status).toBe('proposed')
	if (first.status !== 'proposed') return
	const second = proposeInstructionInit(first.text, 'AGENTS.md')
	expect(second.status).toBe('unchanged')
	if (second.status !== 'unchanged') return
	expect(second.text).toBe(first.text)
})

it('R5: wording inside a section stays as written', () => {
	const proposed = proposeInstructionInit('# Notes\n\n## Setup\n\nKeep this wording.\n', 'AGENTS.md')
	expect(proposed.status).toBe('proposed')
	if (proposed.status !== 'proposed') return
	expect(proposed.text).toContain('Keep this wording.')
})

it('Q3: a URL and a link inside a fence are not proposed as depends', () => {
	const text = `# Notes

## Setup

See [site](https://example.com) and:

\`\`\`
[api](references/api.md)
\`\`\`
`
	const proposed = proposeInstructionInit(text, 'AGENTS.md')
	expect(proposed.status).toBe('proposed')
	if (proposed.status !== 'proposed') return
	// with nothing to depend on, the section is not listed
	expect(proposed.proposal.sections).toEqual([])
	expect(proposed.text).not.toContain('depends')
})

it('opts a file in with its line endings kept and no link title in depends', () => {
	const init = proposeInstructionInit('\uFEFF# T\r\n\r\n## A\r\n\r\nSee [b](b.md "The b file").\r\n', 'a.md')
	if (init.status !== 'proposed') throw new Error(init.status)
	expect(init.text.startsWith('\uFEFF')).toBe(true)
	expect(init.text.replace(/\r\n/g, '')).not.toMatch(/[\r\n]/)
	expect(init.proposal.sections.find((one) => one.heading === 'A')?.depends).toEqual(['b.md'])
})

it("writes an underlined heading's edge under the underline, and reads no link in code as depends", () => {
	const text =
		'# T\n\nSetup\n-----\n\nSee [a](a.md) and `[code](no.md)`.\n\n1. x\n   - y\n\n     ```md\n     [f](fenced.md)\n     ```\n'
	const init = proposeInstructionInit(text, 'a.md')
	if (init.status !== 'proposed') throw new Error(JSON.stringify(init))
	expect(init.text).toContain('Setup\n-----\n\n<!-- ail depends: a.md -->\n\nSee')
	expect(init.text.endsWith(text.slice(text.indexOf('See')))).toBe(true)
})

it('leaves a file on the deprecated version 1.0 as it is, in either form', () => {
	for (const text of ['---\nname: s\nmetadata:\n  ail: "1.0"\n---\n\n# T\n', 'Intro.\n\n<!-- ail 1.0 -->\n\n# T\n'])
		expect(proposeInstructionInit(text, 'AGENTS.md')).toMatchObject({ status: 'unchanged', text })
})
