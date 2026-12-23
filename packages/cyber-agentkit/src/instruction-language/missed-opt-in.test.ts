import { describe, expect, it } from 'vitest'
import { checkInstructionFile } from './check-instruction-file.js'

const rest = '\n\n# Rules\n\n## Setup\n\n<!-- ail depends: #gone -->\n\nText.\n'
const missed = (text: string, path = 'AGENTS.md') => {
	const checked = checkInstructionFile(text, path)
	return checked.optedIn ? 'opted in' : checked.missed
}

describe('a file with ail comments that does not opt in (instruction-check R42)', () => {
	it.each([
		'<!-- ail1.0 -->',
		'<!-- ail: 1.0 -->',
		'<!-- ail v1.0 -->',
		'<!-- ail -->',
		'<!--ail-->',
		'<!-- AIL 1.0 -->',
	])('E27: warns of a misspelled opt-in comment on its own line: %s', (comment) => {
		expect(missed(`${comment}\n\n# Rules\n`)).toMatchObject({ severity: 'warning', code: 'missed-opt-in', line: 1 })
		expect(missed(`${comment}${rest}`)).toMatchObject({ line: 1 })
	})

	it('E27: warns of an annotation in a file with no opt-in at all, at the first one, saying what to write', () => {
		expect(missed(rest.trimStart())).toMatchObject({
			line: 5,
			message: expect.stringContaining('`<!-- ail 1.0 -->` before the first heading'),
		})
	})

	it('E27: in a file with front matter, which alone can opt it in, says to write the key there', () => {
		expect(missed('---\nname: s\n---\n\n<!-- ail 1.0 -->\n\n# S\n', 'SKILL.md')).toMatchObject({
			line: 5,
			message: expect.stringContaining('`metadata.ail: "1.0"` in its front matter'),
		})
	})

	it.each([
		['no comment', '# Rules\n\nail 1.0\n'],
		['another comment', '<!-- toc: false -->\n\n# Rules\n'],
		['a word that starts with ail', '<!-- ailments: 3 -->\n<!-- ail-tool: x -->\n\n# Rules\n'],
		['an example in a code block', '# Rules\n\n```md\n<!-- ail1.0 -->\n```\n\n    <!-- ail 1.0 -->\n'],
		['an example in a code span', '# Rules\n\nWrite `<!-- ail 1.0 -->` first.\n'],
		['the untagged forms from before the tag (R19)', '<!-- instruction-lang: 1.0 -->\n\n# Rules\n\n<!-- id: a -->\n'],
	])('E28: says nothing of a file with %s', (_, text) => {
		expect(checkInstructionFile(text, 'AGENTS.md')).toEqual({ optedIn: false })
	})

	it('E28: says nothing of a file that opts in, or whose version is unknown', () => {
		expect(missed(`<!-- ail 1.0 -->${rest}`)).toBe('opted in')
		expect(missed(`<!-- ail 9.0 -->${rest}`)).toBe('opted in')
	})
})
