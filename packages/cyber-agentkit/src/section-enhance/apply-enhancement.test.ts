import { describe, expect, it } from 'vitest'
import { formatInstructionFile } from '../instruction-language/format-instruction-file.js'
import { applyEnhancement } from './apply-enhancement.js'

const head = '<!-- ail 0.1 -->\n# Project\n\n'
const block = (id: string, heading: string, body: string) =>
	`## ${heading}\n${id.includes(':') ? `<!-- ail plugin: ${id} -->\n` : ''}\n${body}\n\n`
const path = 'AGENTS.md'
/** The opening of a file in format's canonical form. */
const canon = '<!-- ail 0.1 -->\n\n# Project\n\n'
const written = (result: ReturnType<typeof applyEnhancement>) => {
	if (result.status !== 'written') throw new Error(`${result.code}: ${result.message}`)
	return result.text
}

describe('apply enhancement', () => {
	it('E1: a replace reaches the section by its id after its heading was reworded, and keeps the heading, the id comment, and the rest of the file', () => {
		const text = `${head}## Reworded by the owner\n<!-- ail plugin: plug:s -->\n\nOld body.\n\n${block('mine', 'Mine', 'Keep me.')}`
		const next = written(
			applyEnhancement({ text, path, change: { kind: 'replace', key: 'plug:s', body: 'New body.' } }),
		)
		expect(next).toBe(
			`${head}## Reworded by the owner\n<!-- ail plugin: plug:s -->\n\nNew body.\n\n${block('mine', 'Mine', 'Keep me.')}`,
		)
	})

	it('E2: a file that does not opt in is refused and its text is not returned', () => {
		const result = applyEnhancement({
			text: '# Plain\n\n## S\n\nBody.\n',
			path,
			change: { kind: 'replace', key: 'plug:s', body: 'x' },
		})
		expect(result).toMatchObject({ status: 'refused', code: 'not-opted-in' })
	})

	it('E3: an add writes the section with its id comment at the end of the file, found by its id afterwards', () => {
		const text = `${head}${block('mine', 'Mine', 'Keep me.')}`
		const next = written(
			applyEnhancement({ text, path, change: { kind: 'add', key: 'plug:s', section: '## Tests\n\nRun them.\n' } }),
		)
		expect(next).toBe(
			`${head}${block('mine', 'Mine', 'Keep me.')}## Tests\n\n<!-- ail plugin: plug:s -->\n\nRun them.\n`,
		)
		expect(
			applyEnhancement({ text: next, path, change: { kind: 'replace', key: 'plug:s', body: 'Run all.' } }).status,
		).toBe('written')
	})

	it('E4: a nested add goes at the end of its parent section, and is refused when the parent is missing', () => {
		const text = `${head}${block('plug:p', 'Parent', 'Parent body.')}## Other\n\nOther.\n`
		const next = written(
			applyEnhancement({ text, path, change: { kind: 'add', key: 'plug:p/c', section: '### Child\n\nChild body.\n' } }),
		)
		expect(next.indexOf('### Child')).toBeLessThan(next.indexOf('## Other'))
		expect(next).toContain('### Child\n\n<!-- ail plugin: plug:p/c -->\n\nChild body.')
		expect(
			applyEnhancement({
				text: `${head}`,
				path,
				change: { kind: 'add', key: 'plug:p/c', section: '### Child\n\nx\n' },
			}),
		).toMatchObject({ status: 'refused', code: 'parent-missing' })
	})

	it('E5: an add of a section the file holds is refused, and so is a write to a section held twice', () => {
		const text = `${head}${block('plug:s', 'A', 'Body.')}`
		expect(
			applyEnhancement({ text, path, change: { kind: 'add', key: 'plug:s', section: '## A\n\nx\n' } }),
		).toMatchObject({
			status: 'refused',
			code: 'section-exists',
		})
		const twice = `${text}${block('plug:s', 'B', 'Body.')}`
		expect(
			applyEnhancement({ text: twice, path, change: { kind: 'replace', key: 'plug:s', body: 'x' } }),
		).toMatchObject({
			status: 'refused',
			code: 'held-twice',
		})
		expect(applyEnhancement({ text, path, change: { kind: 'replace', key: 'plug:none', body: 'x' } })).toMatchObject({
			status: 'refused',
			code: 'section-not-found',
		})
	})

	it('E6: a BOM and CRLF line endings are kept', () => {
		const text = `﻿${head}${block('plug:s', 'A', 'Old.')}`.replaceAll('\n', '\r\n')
		const next = written(applyEnhancement({ text, path, change: { kind: 'replace', key: 'plug:s', body: 'New.' } }))
		expect(next.startsWith('﻿')).toBe(true)
		expect(next.replaceAll('\r\n', '')).not.toMatch(/\n/)
		expect(next).toContain('New.')
	})

	it('E7: a subsection with an id of its own is not touched, and the owner subsection without one is part of the text replaced', () => {
		const text = `${head}${block('plug:s', 'A', 'Old.')}### **S1** Sub\n\nSub body.\n\n## After\n\nAfter body.\n`
		const next = written(applyEnhancement({ text, path, change: { kind: 'replace', key: 'plug:s', body: 'New.' } }))
		expect(next).toContain('New.')
		expect(next).toContain('### **S1** Sub\n\nSub body.')
		expect(next).toContain('## After\n\nAfter body.')
		expect(next).not.toContain('Old.')
	})

	it('E8: applying is pure: the input text is unchanged and the same input gives the same result', () => {
		const text = `${head}${block('plug:s', 'A', 'Old.')}`
		const change = { kind: 'replace', key: 'plug:s', body: 'New.' } as const
		expect(applyEnhancement({ text, path, change })).toEqual(applyEnhancement({ text, path, change }))
	})

	it('E9: a rewrite over an id-less owner subsection keeps the heading and the id comment', () => {
		const text = `${head}## Reworded\n<!-- ail plugin: plug:s -->\n\nOld.\n\n### Mine, no id\n\nOwner words.\n\n### **S1** Sub\n\nSub body.\n`
		const next = written(applyEnhancement({ text, path, change: { kind: 'replace', key: 'plug:s', body: 'New.' } }))
		expect(next).toContain('## Reworded\n<!-- ail plugin: plug:s -->\n\nNew.')
		expect(next).not.toContain('Owner words.')
		expect(next).toContain('### **S1** Sub\n\nSub body.')
	})

	it("E9: an owner's subsection without an id that sat after a subsection with an id stays after it", () => {
		const text = `${head}## A\n<!-- ail plugin: plug:s -->\n\nOld.\n\n### **C1** Child\n\nChild body.\n\n### Notes\n\nMine.\n\n## After\n\nz\n`
		const next = written(
			applyEnhancement({ text, path, change: { kind: 'replace', key: 'plug:s', body: 'New.\n\n### Notes\n\nMine.' } }),
		)
		expect(next).toBe(
			`${head}## A\n<!-- ail plugin: plug:s -->\n\nNew.\n\n### **C1** Child\n\nChild body.\n\n### Notes\n\nMine.\n\n## After\n\nz\n`,
		)
	})

	it('E5: a replace whose body opens with a heading line is refused as heading-in-body', () => {
		const text = `${head}${block('plug:s', 'Testing', 'Old.')}`
		for (const body of ['## Testing\n\nNew.', '# Testing\n\nNew.', 'Testing\n=======\n\nNew.'])
			expect(applyEnhancement({ text, path, change: { kind: 'replace', key: 'plug:s', body } })).toMatchObject({
				status: 'refused',
				code: 'heading-in-body',
			})
	})

	it('E10: a top-level addition goes before a managed region at the end of the file, so the region stays last', () => {
		const region = '<!-- buddy-agent-harness:begin -->\n\nSkills are canonical.\n\n<!-- buddy-agent-harness:end -->\n'
		const text = `${head}${block('plug:a', 'A', 'One.')}${region}`
		const next = written(
			applyEnhancement({ text, path, change: { kind: 'add', key: 'plug:b', section: '## B\n\nTwo.\n' } }),
		)
		expect(next).toBe(`${head}${block('plug:a', 'A', 'One.')}## B\n\n<!-- ail plugin: plug:b -->\n\nTwo.\n\n${region}`)
		const again = written(
			applyEnhancement({ text: next, path, change: { kind: 'add', key: 'plug:c', section: '## C\n\nThree.\n' } }),
		)
		expect(again.endsWith(region)).toBe(true)
		// outside the always-loaded profile the region is the section's own text, and the addition goes at the end
		const reference = applyEnhancement({
			text: `${head}${block('a', 'A', 'One.')}${region}`,
			path: 'notes.md',
			change: { kind: 'add', key: 'b', section: '## B\n\nTwo.\n' },
		})
		expect(written(reference).endsWith('Two.\n')).toBe(true)
	})

	it('E11: a child added under the last section before a managed region keeps one blank line before the region', () => {
		const region = '<!-- buddy-agent-harness:begin -->\n\nSkills are canonical.\n\n<!-- buddy-agent-harness:end -->\n'
		const text = `${head}${block('plug:a', 'A', 'One.')}${region}`
		const next = written(
			applyEnhancement({ text, path, change: { kind: 'add', key: 'plug:a/b', section: '### B\n\nTwo.\n' } }),
		)
		expect(next).toBe(
			`${head}## A\n<!-- ail plugin: plug:a -->\n\nOne.\n\n### B\n\n<!-- ail plugin: plug:a/b -->\n\nTwo.\n\n${region}`,
		)
	})

	it('E12: after format, a rewrite and an addition succeed and the file stays canonical', () => {
		const formatted = formatInstructionFile(`${head}## A\n<!-- ail plugin: plug:s -->\nOld.\n`, path)
		expect(formatted).toMatchObject({ status: 'formatted' })
		const text = (formatted as { text: string }).text
		expect(text).toContain('## A\n\n<!-- ail plugin: plug:s -->\nOld.')
		const replaced = written(applyEnhancement({ text, path, change: { kind: 'replace', key: 'plug:s', body: 'New.' } }))
		expect(replaced).toContain('## A\n\n<!-- ail plugin: plug:s -->\n\nNew.')
		expect(formatInstructionFile(replaced, path).status).toBe('canonical')
		const added = written(
			applyEnhancement({ text, path, change: { kind: 'add', key: 'plug:b', section: '## B\n\nTwo.\n' } }),
		)
		expect(formatInstructionFile(added, path).status).toBe('canonical')
		const nested = written(
			applyEnhancement({ text, path, change: { kind: 'add', key: 'plug:s/c', section: '### C\nThree.\n' } }),
		)
		expect(formatInstructionFile(nested, path).status).toBe('canonical')
	})

	it("E13: a rewrite keeps the run that holds the id under the heading, another tool's comment in it too, CRLF and a comment over several lines included", () => {
		const text = `${head}## A\r\n\r\n<!-- note\r\nmore -->\r\n<!-- ail plugin: plug:s -->\r\n\r\nOld.\r\n`.replaceAll(
			/(?<!\r)\n/g,
			'\r\n',
		)
		const next = written(applyEnhancement({ text, path, change: { kind: 'replace', key: 'plug:s', body: 'New.' } }))
		expect(next).toContain('## A\r\n\r\n<!-- note\r\nmore -->\r\n<!-- ail plugin: plug:s -->\r\n\r\nNew.\r\n')
		expect(next).not.toContain('Old.')
	})

	it("E13: a rewrite keeps another tool's comment after a blank line under the heading, and replaces a comment indented as code", () => {
		for (const old of ['<!-- toc: false -->\n\nOld.', '<!-- toc:\nfalse -->\n\nOld.']) {
			const text = `${head}## A\n\n<!-- ail plugin: plug:s -->\n\n${old}\n`
			const next = written(applyEnhancement({ text, path, change: { kind: 'replace', key: 'plug:s', body: 'New.' } }))
			expect(next, old).toContain('<!-- ail plugin: plug:s -->')
			expect(next, old).toContain(old.split('\n\n')[0] as string)
			expect(next, old).toContain('New.')
			expect(next, old).not.toContain('Old.')
		}
		const indented = `${head}## A\n<!-- ail plugin: plug:s -->\n    <!-- x -->\nOld.\n`
		const next = written(
			applyEnhancement({ text: indented, path, change: { kind: 'replace', key: 'plug:s', body: 'New.' } }),
		)
		expect(next).toBe(`${head}## A\n<!-- ail plugin: plug:s -->\n\nNew.\n`)
	})

	it('E15: a rewrite of the last section, holding only its run, writes one blank line after the run and one line break at the end', () => {
		for (const text of [
			`${canon}## A\n\n<!-- ail plugin: plug:s -->`,
			`${canon}## A\n\n<!-- ail plugin: plug:s -->\n`,
			`${canon}## A\n\n<!-- ail plugin: plug:s -->\n\n\n`,
		]) {
			for (const body of ['New.', '\n\nNew.\n\n']) {
				const next = written(applyEnhancement({ text, path, change: { kind: 'replace', key: 'plug:s', body } }))
				expect(next, JSON.stringify([text, body])).toBe(`${canon}## A\n\n<!-- ail plugin: plug:s -->\n\nNew.\n`)
				expect(formatInstructionFile(next, path).status).toBe('canonical')
			}
		}
	})

	it('E15: a rewrite of a canonical section with text after it stays canonical, one blank line after the run', () => {
		const text = `${canon}## A\n\n<!-- ail plugin: plug:s -->\n\n\nOld.\n\n## B\n\n<!-- ail plugin: plug:t -->\n\nKeep.\n`
		const next = written(applyEnhancement({ text, path, change: { kind: 'replace', key: 'plug:s', body: '\nNew.\n' } }))
		expect(next).toBe(
			`${canon}## A\n\n<!-- ail plugin: plug:s -->\n\nNew.\n\n## B\n\n<!-- ail plugin: plug:t -->\n\nKeep.\n`,
		)
		expect(formatInstructionFile(next, path).status).toBe('canonical')
	})

	it('E14: an addition writes the id first in the run of comments the section holds, so each of them is still read', () => {
		const next = written(
			applyEnhancement({
				text: canon,
				path,
				change: { kind: 'add', key: 'plug:b', section: '## B\n<!-- ail owner: me -->\n\nTwo.\n' },
			}),
		)
		expect(next).toContain('## B\n\n<!-- ail plugin: plug:b; owner: me -->\n\nTwo.\n')
		expect(formatInstructionFile(next, path).status).toBe('canonical')
	})

	it('E14: an addition merges the id into the annotation the section holds, id first, around another tool comment, so the file stays canonical', () => {
		const section = '## B\n\n<!-- toc -->\n<!-- ail owner: me -->\n<!-- ail x.tool: y -->\n\nTwo.\n'
		const next = written(applyEnhancement({ text: canon, path, change: { kind: 'add', key: 'plug:b', section } }))
		expect(next).toContain(
			'## B\n\n<!-- toc -->\n<!-- ail plugin: plug:b; owner: me -->\n<!-- ail x.tool: y -->\n\nTwo.\n',
		)
		expect(formatInstructionFile(next, path).status).toBe('canonical')
	})

	it('E14: an addition leaves the blank lines inside the section as they are, a code block too', () => {
		const section = '## B\n\n\n\nTwo.\n\n```\na\n\n\n\nb\n```\n'
		const next = written(applyEnhancement({ text: head, path, change: { kind: 'add', key: 'plug:b', section } }))
		expect(next).toContain('## B\n\n<!-- ail plugin: plug:b -->\n\nTwo.\n\n```\na\n\n\n\nb\n```\n')
	})

	it('E16: an addition of a section whose annotation already carries an id is refused as not-accepted', () => {
		const section = '## B\n\n<!-- ail id: other; owner: me -->\n\nTwo.\n'
		const result = applyEnhancement({ text: canon, path, change: { kind: 'add', key: 'plug:b', section } })
		expect(result).toMatchObject({ status: 'refused', code: 'not-accepted' })
	})
})
