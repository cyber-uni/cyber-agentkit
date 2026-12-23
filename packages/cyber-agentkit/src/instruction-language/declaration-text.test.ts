import { describe, expect, it } from 'vitest'
import { declarationSpans, withoutDeclarationKeys, withoutDeclarations } from './declaration-text.js'

const read = (text: string) => text.replace(/\s+/g, ' ').trim()
/** The text with the declarations cut, and what it should read the same as; the text after the line keeps its place. */
const cuts = (text: string, same: string) => {
	const out = withoutDeclarations(text)
	expect(read(out)).toBe(read(same))
	expect(out).toHaveLength(text.length)
	expect(out.indexOf('# Title')).toBe(text.indexOf('# Title'))
}

describe('the text of a file without its declarations (skill-design/test R253, R256)', () => {
	const front = (lines: string) => `---\nname: a\nmetadata:\n  ail: "1.0"\n${lines}---\n\n# Title\n\nText.\n`

	it('E1: cuts each declaration of the front matter', () => {
		cuts(front('  ail.imports.ctl: references/ctl.md\n'), front(''))
		cuts(
			front('  ail.imports.ctl: a.md # a note\n  ail.depends: ctl#x\n  "ail.implements.rec": ref:a@1\n'),
			front('  ail.depends: ctl#x\n'),
		)
		cuts(front('  ail.imports.ctl:\n    - a.md\n    - b.md\n  other: x\n'), front('  other: x\n'))
		cuts(front('  ail.imports.ctl: >-\n    a.md\n  other: x\n'), front('  other: x\n'))
		cuts(front('  ail.imports.ctl:\n'), front(''))
	})

	it('E1: cuts a declaration of a map written in braces', () => {
		const flow = (map: string) => `---\nmetadata: ${map}\n---\n# Title\n`
		cuts(flow('{ ail: "1.0", ail.imports.ctl: a.md, x: y }'), flow('{ ail: "1.0", x: y }'))
		cuts(flow('{ail.imports.ctl: a.md, ail: "1.0"}'), flow('{ail: "1.0"}'))
		cuts(flow('{ail.imports.a: a.md, ail.imports.b: b.md, ail: "1.0"}'), flow('{ail: "1.0"}'))
		cuts(flow('{ail: "1.0", ail.imports.a: a.md, ail.imports.b: b.md}'), flow('{ail: "1.0"}'))
		cuts(
			flow('{ail.imports.a: a.md, ail: "1.0", ail.imports.b: b.md, ail.imports.c: c.md, x: y, ail.imports.d: d.md}'),
			flow('{ail: "1.0", x: y}'),
		)
		cuts(flow('{\n  ail: "1.0",\n  ail.imports.a: a.md,\n  ail.imports.b: b.md\n}'), flow('{\n  ail: "1.0"\n}'))
	})

	it('E1: cuts each declaration of the opt-in comment, whatever its place', () => {
		const file = (comment: string) => `${comment}\n# Title\n`
		cuts(file('<!-- ail 1.0; imports.ctl: a.md -->'), file('<!-- ail 1.0 -->'))
		cuts(file('<!-- ail 1.0; imports.ctl: a.md; depends: #x -->'), file('<!-- ail 1.0; depends: #x -->'))
		cuts(file('<!-- ail 1.0;imports.ctl: a.md;depends: #x-->'), file('<!-- ail 1.0;depends: #x-->'))
		cuts(file('<!-- ail 1.0; imports.a: a.md; implements.b: ref:b -->'), file('<!-- ail 1.0 -->'))
		cuts(file('<!-- ail 1.0; imports.a.b: a.md; imports.1: b.md; -->'), file('<!-- ail 1.0 -->'))
		cuts(file('<!-- ail 1.0; imports.k; depends: a.md; implements. -->'), file('<!-- ail 1.0; depends: a.md -->'))
		cuts(
			file('<!-- toc: false -->\n<!-- ail 1.0;\n  imports.a: a.md;\n  depends: a#x\n-->'),
			file('<!-- toc: false -->\n<!-- ail 1.0;\n  depends: a#x\n-->'),
		)
		cuts(file('<!-- ail 1.0;\n  imports.a: a.md;\n-->'), file('<!-- ail 1.0\n-->'))
		cuts(file('<!-- ail 1.0; imports.a: a.md; depends: a#x; -->'), file('<!-- ail 1.0; depends: a#x; -->'))
	})

	it('E2: answers the very text of a file that declares nothing', () => {
		for (const text of [
			'\uFEFF<!-- ail 1.0 -->\r\n# Title\r\n',
			'<!-- ail 1.0 -->\n# Title\n<!-- ail id: t; imports.ctl: a.md -->\n',
			'<!-- ail 1.0 -->\n<!-- ail imports.ctl: a.md -->\n# Title\n',
			'---\nmetadata:\n  ail.imports.ctl: a.md\n---\n# Title\n',
			'---\nmetadata:\n  ail: "1.0"\n---\n<!-- ail 1.0; imports.ctl: a.md -->\n# Title\n',
			'---\nimplements: a.b@1\nmetadata:\n  ail: "1.0"\n---\n# Title\n',
			'# Title\n\nail.imports.ctl: a.md\n',
		]) {
			expect(declarationSpans(text)).toEqual([])
			expect(withoutDeclarations(text)).toBe(text)
		}
	})

	it('E1: reads the comment only when the front matter given in place of its own does not opt in', () => {
		const text = '<!-- ail 1.0; imports.ctl: a.md -->\n# Title\n'
		expect(withoutDeclarations(text, { metadata: { ail: '1.0' } })).toBe(text)
		expect(read(withoutDeclarations(text, {}))).toBe('<!-- ail 1.0 --> # Title')
	})

	it('E3: leaves the declarations out of front matter that is read already', () => {
		expect(
			withoutDeclarationKeys({ implements: 'a@1', metadata: { ail: '1.0', 'ail.imports.a': 'x', other: 1 } }),
		).toEqual({ implements: 'a@1', metadata: { ail: '1.0', other: 1 } })
		const none = { implements: 'a@1', metadata: { ail: '1.0' } }
		expect(withoutDeclarationKeys(none)).toBe(none)
	})
})
