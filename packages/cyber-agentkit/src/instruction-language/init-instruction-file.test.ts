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

it('R2, R3, R4: a SKILL.md is proposed metadata.ail, a slug id, and a depends edge from its link', () => {
	const proposed = proposeInstructionInit(skill, 'skills/release-notes/SKILL.md')
	expect(proposed.status).toBe('proposed')
	if (proposed.status !== 'proposed') return
	expect(proposed.proposal.optIn).toBe('frontmatter')
	expect(proposed.proposal.sections).toEqual(
		expect.arrayContaining([
			expect.objectContaining({ heading: 'Route a command', id: 'route-a-command', depends: ['references/api.md'] }),
		]),
	)
	expect(proposed.text).toContain('ail: "1.0"')
	expect(proposed.text).toContain('<!-- ail id: route-a-command; depends: references/api.md -->')
	expect(proposed.text).toContain('See [api](references/api.md).')
	const model = parseInstructionFile(proposed.text, 'skills/release-notes/SKILL.md')
	expect(model?.sections.find((section) => section.heading === 'Route a command')?.id).toBe('route-a-command')
})

it('R2: an AGENTS.md without frontmatter is proposed the comment form and gains no frontmatter', () => {
	const proposed = proposeInstructionInit('# Notes\n\n## Setup\n\nText.\n', 'AGENTS.md')
	expect(proposed.status).toBe('proposed')
	if (proposed.status !== 'proposed') return
	expect(proposed.proposal.optIn).toBe('comment')
	expect(proposed.text.startsWith('<!-- ail 1.0 -->')).toBe(true)
	expect(proposed.text.startsWith('---')).toBe(false)
	expect(proposed.text).toContain('<!-- ail id: setup -->')
})

it('R7: a file that already opts in gains ids only on sections that lack one', () => {
	const text = `<!-- ail 1.0 -->

# Notes

## Setup
<!-- ail id: setup -->

## Extra

See [api](references/api.md).
`
	const proposed = proposeInstructionInit(text, 'AGENTS.md')
	expect(proposed.status).toBe('proposed')
	if (proposed.status !== 'proposed') return
	expect(proposed.proposal.optIn).toBe('already')
	expect(proposed.proposal.sections).toEqual(
		expect.arrayContaining([expect.objectContaining({ heading: 'Extra', id: 'extra', depends: [] })]),
	)
	expect(proposed.proposal.sections.every((section) => section.depends.length === 0)).toBe(true)
	expect(proposed.text).toContain('<!-- ail id: setup -->')
	expect(proposed.text).toContain('<!-- ail id: extra -->')
	expect(proposed.text).not.toContain('depends: references/api.md')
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
	expect(proposed.proposal.sections.find((section) => section.heading === 'Setup')?.depends).toEqual([])
})

it('opts a file in with its line endings kept and no link title in depends', () => {
	const init = proposeInstructionInit('\uFEFF# T\r\n\r\n## A\r\n\r\nSee [b](b.md "The b file").\r\n', 'a.md')
	if (init.status !== 'proposed') throw new Error(init.status)
	expect(init.text.startsWith('\uFEFF')).toBe(true)
	expect(init.text.replace(/\r\n/g, '')).not.toMatch(/[\r\n]/)
	expect(init.proposal.sections.find((one) => one.heading === 'A')?.depends).toEqual(['b.md'])
})

it('gives an underlined heading its id under the underline, and reads no link in code as depends', () => {
	const text =
		'# T\n\nSetup\n-----\n\nSee [a](a.md) and `[code](no.md)`.\n\n1. x\n   - y\n\n     ```md\n     [f](fenced.md)\n     ```\n'
	const init = proposeInstructionInit(text, 'a.md')
	if (init.status !== 'proposed') throw new Error(JSON.stringify(init))
	expect(init.text).toContain('Setup\n-----\n\n<!-- ail id: setup; depends: a.md -->\n\nSee')
	expect(init.text.endsWith(text.slice(text.indexOf('See')))).toBe(true)
})
