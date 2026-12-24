import { describe, expect, it } from 'vitest'
import { mergeInstructionSection, mergeInstructionSectionAcross } from './merge-instruction-section.js'
import { moveInstructionSection } from './move-instruction-section.js'
import { splitInstructionSection, splitInstructionSectionAcross } from './split-instruction-section.js'

const home = (notes = '') => `<!-- ail 1.0 -->
# Example

## Setup

intro

### Extra

more

## Configure

last

## Other

## Notes
${notes}`

const depends = (items: string) => home(`<!-- ail depends: ${items} -->\n\nSee [#setup] and [#configure].\n`)
const itemsIn = (text: string) => /ail depends: ([^>]*) -->/.exec(text)?.[1]

const merged = (items: string) => {
	const answer = mergeInstructionSection(depends(items), 'm.md', 'setup', 'configure')
	return answer.status === 'rewritten' ? itemsIn(answer.text) : answer
}

describe('merge writes each target of a depends list once, in the place of the first', () => {
	it.each([
		['#setup, #configure', '#setup'],
		['#configure, #setup', '#setup'],
		['#setup, #configure, #other', '#setup, #other'],
		['#other, #setup, #configure', '#other, #setup'],
		['#setup, #other, #configure', '#setup, #other'],
		['#configure, #configure', '#setup'],
		['#setup,\n  #configure', '#setup'],
		['#example/setup, #configure', '#example/setup'],
		['m.md#setup, #configure', 'm.md#setup'],
		['#{setup, configure}', '#{setup}'],
		['#{setup, configure, other}', '#{setup, other}'],
		['#setup, #{configure, other}', '#setup, #{other}'],
		['#setup, #{other, configure}', '#setup, #{other}'],
		['#setup, #{configure}, #other', '#setup, #other'],
	])('%s', (before, after) => {
		expect(merged(before)).toBe(after)
	})

	it('keeps a repeat the merge does not touch, and one in another list', () => {
		expect(merged('#other, #other, #configure')).toBe('#other, #other, #setup')
		const two = home('<!-- ail depends: #setup -->\n').replace(
			'## Other\n',
			'## Other\n<!-- ail depends: #configure -->\n',
		)
		const answer = mergeInstructionSection(two, 'm.md', 'setup', 'configure')
		expect(answer.status === 'rewritten' && answer.text.match(/depends: #setup -->/g)).toHaveLength(2)
	})

	it('keeps repeated mentions', () => {
		const answer = mergeInstructionSection(depends('#setup, #configure'), 'm.md', 'setup', 'configure')
		expect(answer.status === 'rewritten' && answer.text).toContain('See [#setup] and [#setup].')
	})

	it('drops the target a range already names, when the range comes later', () => {
		const text = `<!-- ail 1.0 -->
# Example

## **S1** One

## **S2** Two

## **S3** Three

## Notes
<!-- ail depends: #S3, #{S1..S2} -->
`
		const answer = mergeInstructionSection(text, 'm.md', 'S1', 'S3')
		expect(answer.status === 'rewritten' && itemsIn(answer.text)).toBe('#{S1..S2}')
	})
})

const front = (value: string) => `---
name: example
metadata:
  ail: "1.0"
  ail.depends: ${value}
  owner: me
---
# Example skill
`

describe('merge writes each target once in another file', () => {
	it.each([
		['a plain string', 'm.md#setup, m.md#configure, m.md#other', 'm.md#setup, m.md#other'],
		['a quoted string', '"m.md#setup, m.md#configure"', '"m.md#setup"'],
		['a flow list', `["m.md#setup", 'm.md#configure', m.md#other]`, `["m.md#setup", m.md#other]`],
		[
			'a block list',
			'\n    - m.md#setup # the first\n    - "m.md#configure"\n    - m.md#other',
			'\n    - m.md#setup # the first\n    - m.md#other',
		],
		['a block list that ends with it', '\n    - m.md#configure\n    - m.md#setup', '\n    - m.md#setup'],
	])('in front matter, as %s', (_name, before, after) => {
		const others = [{ path: 'SKILL.md', text: front(before) }]
		const answer = mergeInstructionSectionAcross(home(), 'm.md', 'setup', 'configure', others)
		expect(answer.status === 'rewritten' ? answer.others : answer).toEqual([{ path: 'SKILL.md', text: front(after) }])
	})

	it('in a comment, with the line breaks the file has', () => {
		const text = (items: string) => `<!-- ail 1.0 -->\r\n# Notes\r\n<!-- ail depends: ${items} -->\r\n`
		const others = [{ path: 'n.md', text: text('m.md#setup, m.md#configure') }]
		const answer = mergeInstructionSectionAcross(home(), 'm.md', 'setup', 'configure', others)
		expect(answer.status === 'rewritten' && answer.others).toEqual([{ path: 'n.md', text: text('m.md#setup') }])
	})
})

describe('split', () => {
	const choice = { at: 'Extra', nextId: 'extra', edges: { notes: 'extra' } }

	it('writes a target once when the chosen part is named already', () => {
		const answer = splitInstructionSection(depends('#setup, #setup/extra, #other'), 'm.md', 'setup', choice)
		expect(answer.status === 'rewritten' && itemsIn(answer.text)).toBe('#extra, #other')
	})

	it('does the same in another file', () => {
		const text = (items: string) => `<!-- ail 1.0 -->\n# Other\n\n## Notes\n<!-- ail depends: ${items} -->\n`
		const others = [{ path: 'n.md', text: text('m.md#setup, m.md#setup/extra'), edges: choice.edges }]
		const answer = splitInstructionSectionAcross(home(), 'm.md', 'setup', { ...choice, edges: {} }, others)
		expect(answer.status === 'rewritten' ? answer.others : answer).toEqual([{ path: 'n.md', text: text('m.md#extra') }])
	})
})

it('move writes a target once when two spellings of it would read the same', () => {
	const answer = moveInstructionSection(depends('#setup/extra, #extra'), 'm.md', 'setup/extra', 'configure')
	expect(answer.status === 'rewritten' ? itemsIn(answer.text) : answer).toBe('#configure/extra')
})
