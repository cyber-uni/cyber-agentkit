import { describe, expect, it } from 'vitest'
import { checkInstructionFile } from './check-instruction-file.js'
import { deleteInstructionId } from './delete-instruction-id.js'
import { formatInstructionFile } from './format-instruction-file.js'
import { parseInstructionFile } from './parse-instruction-file.js'
import { renameInstructionId } from './rename-instruction-id.js'

const path = 'AGENTS.md'
const file = (...blocks: string[]) => `<!-- ail 0.1 -->\n\n# T\n\n${blocks.join('\n\n')}\n`
const model = (text: string, at = path) => parseInstructionFile(text, at)!
const ids = (text: string) => model(text).sections.map((one) => one.id)
const check = (text: string) => {
	const answer = checkInstructionFile(text, path)
	if (!answer.optedIn) throw new Error('not opted in')
	return {
		failing: answer.failing.map((one) => one.code),
		warnings: answer.warnings.map((one) => one.code),
	}
}
const clean = { failing: [], warnings: [] }
const format = (text: string) => {
	const answer = formatInstructionFile(text, path)
	if (answer.status !== 'formatted') throw new Error(JSON.stringify(answer))
	return answer.text
}

describe('a section is named by its heading (D15)', () => {
	it('takes the Markdown anchor of its heading as its id', () => {
		expect(ids(file('## Commit Discipline', '## `id` & its_key - v2!', '## Café', '## 2026.'))).toEqual([
			't',
			'commit-discipline',
			'id--its_key---v2',
			'café',
			undefined,
		])
		expect(check(file('## A B', 'See [#a-b] and [#t/a-b].'))).toEqual(clean)
	})

	it('tells a repeated heading apart by its id path, and reports it only when something refers to it', () => {
		const repeated = file('## A', '### References', '### References', '## B', '### References')
		expect(ids(repeated)).toEqual(['t', 'a', 'references', 'references', 'b', 'references'])
		expect(check(repeated)).toEqual(clean)
		expect(check(`${repeated}\nSee [#b/references].\n`)).toEqual(clean)
		for (const address of ['a/references', 'references'])
			expect(check(`${repeated}\nSee [#${address}].\n`).failing, address).toEqual(['unresolved-mention'])
		// no `-1` suffix, which would depend on the order of the headings
		expect(check(`${repeated}\nSee [#references-1].\n`).failing).toEqual(['unresolved-mention'])
	})

	it('takes a bold ID in the heading in place of the anchor, which a new heading text keeps', () => {
		for (const heading of ['Testing', 'Checking']) {
			const text = file(`## **S1** ${heading}`)
			expect(ids(text)).toEqual(['t', 'S1'])
			expect(check(`${text}\nSee [#S1].\n`)).toEqual(clean)
			expect(check(`${text}\nSee [#${heading.toLowerCase()}].\n`).failing).toEqual(['unresolved-mention'])
		}
	})

	it('takes a bold ID at the start of a paragraph, as of a list item', () => {
		const text = file('**R7** Keep one type per file.', '- **R8** item', 'See [#R7] and [#R8].')
		expect(model(text).entries?.map((one) => [one.kind, one.id])).toEqual([
			['paragraph', 'R7'],
			['list-item', 'R8'],
		])
		expect(check(text)).toEqual(clean)
	})

	it('declares with no `#`, which belongs to a reference', () => {
		expect(model(file('**#R7** Text.')).entries).toBeUndefined()
	})

	it('no longer reads the key `id`, of a section or a paragraph, and only warns of it', () => {
		const text = file('## A\n\n<!-- ail id: other -->', 'Text.\n<!-- ail id: note -->')
		expect(ids(text)).toEqual(['t', 'a'])
		expect(model(text).entries?.[0]?.id).toBeUndefined()
		expect(check(text)).toEqual({ failing: [], warnings: ['removed-id-key', 'removed-id-key'] })
		expect(check(`${text}\nSee [#other].\n`).failing).toEqual(['unresolved-mention'])
	})

	it('lets a plugin claim its section, by a name a new heading text keeps', () => {
		for (const heading of ['Delegation', 'Handing off']) {
			const text = file(`## ${heading}\n\n<!-- ail plugin: buddy:delegation -->`, 'See [#buddy:delegation].')
			expect(model(text).sections[1]).toMatchObject({ namespace: 'buddy', idPath: 'buddy:delegation' })
			expect(check(text)).toEqual(clean)
		}
	})

	it('makes a unit, which owns its text, only of a bold ID, a claim, or a section a `depends` names', () => {
		const text = file(
			'## Anchor',
			'## **S1** Bold',
			'## Claimed\n\n<!-- ail plugin: p:c -->',
			'## Named',
			'## Uses\n\n<!-- ail depends: #named -->',
			'See [#anchor].',
		)
		expect(
			model(text)
				.sections.filter((one) => one.unit)
				.map((one) => one.name),
		).toEqual(['S1', 'p:c', 'named'])
		expect(model(text).owned.sections).toHaveLength(3)
	})
})

describe('a rename rewrites what a heading is named by (D15)', () => {
	const text = file('## Old name\n\nText.', 'See [#old-name].')
	const renamed = (next: string) => {
		const answer = renameInstructionId(text, path, 'old-name', next)
		return answer?.status === 'rewritten' ? answer.text : answer
	}

	it('writes the new heading text, and rewrites each reference to its anchor', () => {
		expect(renamed('New name')).toBe(file('## New name\n\nText.', 'See [#new-name].'))
	})

	it('puts a bold ID in front of the heading', () => {
		expect(renamed('S1')).toBe(file('## **S1** Old name\n\nText.', 'See [#S1].'))
	})
})

describe('`format` takes the key `id` out (D15)', () => {
	const settled = (text: string) => {
		expect(check(text)).toEqual(clean)
		expect(formatInstructionFile(text, path).status).toBe('canonical')
		return text
	}

	it('drops an id that is the anchor', () => {
		expect(settled(format(file('## A b\n\n<!-- ail id: a-b -->', 'See [#a-b].')))).toBe(file('## A b', 'See [#a-b].'))
	})

	it('writes a plugin id as its claim, and a nested one as the whole path', () => {
		const text = file('## D\n\n<!-- ail id: p:delegation -->', '### R\n\n<!-- ail id: rules -->')
		expect(settled(format(text))).toBe(
			file('## D\n\n<!-- ail plugin: p:delegation -->', '### R\n\n<!-- ail plugin: p:delegation/rules -->'),
		)
	})

	it('writes an Identifier as a bold ID, on a heading or a paragraph', () => {
		const text = file('## Testing\n\n<!-- ail id: S1 -->', 'Text.\n<!-- ail id: R7 -->', 'See [#S1] and [#R7].')
		expect(settled(format(text))).toBe(file('## **S1** Testing', '**R7** Text.', 'See [#S1] and [#R7].'))
	})

	it('rewrites each use in the file of another id to the anchor, in edges and mentions', () => {
		const text = file(
			'## Implementation notes\n\n<!-- ail id: impl -->',
			'## B\n\n<!-- ail depends: #impl -->\n\nSee [#impl].',
		)
		expect(settled(format(text))).toBe(
			file(
				'## Implementation notes',
				'## B\n\n<!-- ail depends: #implementation-notes -->\n\nSee [#implementation-notes].',
			),
		)
	})

	it('rewrites the file edges in front matter', () => {
		const text =
			'---\nmetadata:\n  ail: "0.1"\n  ail.depends: "#impl"\n---\n\n# T\n\n## Notes\n\n<!-- ail id: impl -->\n'
		expect(format(text)).toBe('---\nmetadata:\n  ail: "0.1"\n  ail.depends: "#notes"\n---\n\n# T\n\n## Notes\n')
	})

	it('drops the id of a list item, and of a paragraph nothing names', () => {
		const text = file('- item\n  <!-- ail id: x1 -->', 'Text.\n<!-- ail id: note -->')
		expect(settled(format(text))).toBe(file('- item', 'Text.'))
	})

	it('refuses when a paragraph id that is named is no Identifier, for nothing can take its place', () => {
		const answer = formatInstructionFile(file('Text.\n<!-- ail id: note -->', 'See [#note].'), path)
		expect(answer).toMatchObject({ status: 'refused', problems: [{ code: 'unsafe-format' }] })
	})
})

describe('at most one language comment for each block (D16)', () => {
	const twice = (first: string, second: string) =>
		[
			file(`## A\n\n<!-- ail ${first} -->\n<!-- ail ${second} -->`),
			file(`Text.\n<!-- ail ${first} -->\n<!-- ail ${second} -->`),
			file(`- item\n  <!-- ail ${first} -->\n  <!-- ail ${second} -->`),
		] as const

	it('warns of two on a section, a paragraph, a list item, or the file, and reads both', () => {
		for (const text of twice('depends: a.md', 'depends: b.md')) {
			expect(check(text)).toMatchObject({ failing: [], warnings: ['multiple-comments'] })
			expect(model(text).edges.map((one) => one.target)).toEqual(['a.md', 'b.md'])
		}
		const top = '<!-- ail 0.1 -->\n<!-- ail depends: a.md -->\n\n# T\n'
		expect(check(top).warnings).toEqual(['multiple-comments'])
	})

	it.each(['from', 'seal'])('fails two that disagree on `%s`, and not two that agree', (key) => {
		for (const text of twice(`${key}: a`, `${key}: b`)) expect(check(text).failing).toContain('conflicting-annotation')
		for (const text of twice(`${key}: a`, `${key}: a`))
			expect(check(text).failing).not.toContain('conflicting-annotation')
	})

	it('fails two plugins claiming one section', () => {
		expect(check(twice('plugin: p:a', 'plugin: p:b')[0]).failing).toEqual(['conflicting-annotation'])
	})

	it('counts a comment that holds only prefixed keys, and `format` merges it', () => {
		const text = file('## A\n\n<!-- ail depends: #a -->\n<!-- ail sdd.state: draft -->')
		expect(check(text).warnings).toEqual(['multiple-comments'])
		expect(format(text)).toContain('<!-- ail depends: #a; sdd.state: draft -->')
	})

	it('is merged by `format`: `depends` joined, equal records once, in the canonical order', () => {
		for (const text of twice('from: x; depends: a.md', 'depends: b.md; from: x')) {
			const merged = format(text)
			expect(merged.match(/<!-- ail [^>]*depends[^>]*-->/g)).toEqual(['<!-- ail depends: a.md, b.md; from: x -->'])
			expect(check(merged).warnings).not.toContain('multiple-comments')
		}
	})

	it('is not merged by `format` when the two disagree', () => {
		const answer = formatInstructionFile(twice('seal: a', 'seal: b')[0], path)
		expect(answer.status).toBe('refused')
	})
})

describe('deleting a bold ID (D15)', () => {
	it('takes the space after the label with it', () => {
		const deleted = deleteInstructionId('<!-- ail 0.1 -->\n\n## **S1** Other\n\nText.\n', 'AGENTS.md', 'S1')
		expect(deleted).toMatchObject({ text: expect.stringContaining('\n## Other\n') })
	})
})

describe('a reference from another file after a migration (D15)', () => {
	it('is warned of by format, with the address to use', () => {
		const formatted = formatInstructionFile(
			'<!-- ail 0.1 -->\n\n# T\n\n## Commit Discipline\n\n<!-- ail id: commits -->\n\nText.\n',
			'AGENTS.md',
		)
		expect(formatted).toMatchObject({
			problems: [
				{ code: 'renamed-address', message: expect.stringContaining('`#commits` is now `#commit-discipline`') },
			],
		})
	})
})

describe('what else names a section or a paragraph (D15)', () => {
	it('takes the anchor of a heading that is a bare label, which declares nothing', () => {
		const text = file('### UC18')
		expect(ids(text)).toEqual(['t', 'uc18'])
		expect(model(text).sections[1]?.unit).toBeUndefined()
	})

	it('declares nothing for a paragraph that writes `#` before its bold label', () => {
		expect(model(file('**#R7** Text.')).entries).toBeUndefined()
		expect(check(`${file('**#R7** Text.')}\nSee [#R7].\n`).failing).toEqual(['unresolved-mention'])
	})

	it('names two units that would share a name by their whole paths', () => {
		const text = file('## A', '### **S1** One', '## B', '### **S1** Two')
		expect(
			model(text)
				.sections.filter((one) => one.unit)
				.map((one) => one.name),
		).toEqual(['t/a/S1', 't/b/S1'])
	})
})

describe("a paragraph's bold ID (D15)", () => {
	const file = '<!-- ail 0.1 -->\n\n## A\n\n**R7** Keep one type per file.\n'

	it('is renamed', () => {
		const renamed = renameInstructionId(file, 'AGENTS.md', 'R7', 'R8')
		expect(renamed).toMatchObject({ text: expect.stringContaining('\n**R8** Keep one type per file.\n') })
	})

	it('is deleted with the space after it', () => {
		const deleted = deleteInstructionId(file, 'AGENTS.md', 'R7')
		expect(deleted).toMatchObject({ text: expect.stringContaining('\nKeep one type per file.\n') })
	})
})
