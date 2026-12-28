import { expect, it } from 'vitest'
import { deleteInstructionText, deleteInstructionTextAcross } from './delete-instruction-text.js'

const spec = 'spec.md'

const removed = (source: string, address: string) => {
	const result = deleteInstructionText(source, spec, address)
	if (result.status !== 'rewritten') throw new Error(result.status)
	return result
}
const dependents = (
	source: string,
	address: string,
	others: { path: string; text: string }[] = [],
	cites?: string[],
) => {
	const result = deleteInstructionTextAcross(source, spec, address, others, undefined, cites)
	return result.status === 'has-dependents'
		? result.dependents.map(({ file = spec, line, target, key }) => `${file}:${line} ${target}${key ? ` ${key}` : ''}`)
		: result.status
}

const entries = `<!-- ail 0.1 -->
# Spec

- **R1** one.
- **R2** two, see [#R2.1].
  <!-- ail depends: #R2.1 -->
  - **R2.1** nested.
    <!-- ail from: #R2 -->
- **R3** three.
`

it('E1: an entry goes whole, with what is nested in it and its comments', () => {
	expect(removed(entries, 'R2')).toEqual({
		status: 'rewritten',
		text: '<!-- ail 0.1 -->\n# Spec\n\n- **R1** one.\n- **R3** three.\n',
		removed:
			'- **R2** two, see [#R2.1].\n  <!-- ail depends: #R2.1 -->\n  - **R2.1** nested.\n    <!-- ail from: #R2 -->\n',
	})
})

const sections = `<!-- ail 0.1 -->
# Spec

Kept prose.

## Old rules
<!-- ail from: #Old-rules -->

- **R4** four.
  - **R4.1** nested.

### Detail

More of [#R4.1].

## Next

Last.
`

it('E2: a section named by its heading anchor goes with everything under it', () => {
	const result = removed(sections, 'old-rules')
	expect(result.text).toBe('<!-- ail 0.1 -->\n# Spec\n\nKept prose.\n\n## Next\n\nLast.\n')
	expect(result.removed).toContain('## Old rules\n<!-- ail from: #Old-rules -->')
	expect(result.removed).toContain('### Detail\n\nMore of [#R4.1].\n\n')
})

it('E3: a use outside the text of anything in it refuses, and each one is listed', () => {
	const used = `<!-- ail 0.1 -->
# Spec
<!-- ail from: #R4.1 -->

## **S1** Old
<!-- ail depends: #R4 -->

- **R4** four.
  - **R4.1** nested.

## Next
<!-- ail depends: #S1, #S1/R4; sdd.from: #R4 -->

See [#{R3..R5}] and [#R4.1].
`
	const other = {
		path: 'verdicts.md',
		text: '<!-- ail 0.1 -->\n# Verdicts\n<!-- ail depends: spec.md#R4.1 -->\n\n[spec.md#S1]\n',
	}
	expect(dependents(used, 'S1', [other], ['sdd.from'])).toEqual([
		'spec.md:3 #R4.1 from',
		'spec.md:12 #S1',
		'spec.md:12 #S1/R4',
		'spec.md:12 #R4 sdd.from',
		'spec.md:14 #R4',
		'spec.md:14 #R4.1',
		'verdicts.md:3 spec.md#R4.1',
		'verdicts.md:5 spec.md#S1',
	])
})

it('E3: a use that goes through the id of a section in the text refuses', () => {
	const through = '<!-- ail 0.1 -->\n# Spec\n\n## **S1** A\n\n### **S2** B\n\n## Other\n\n[#S1/S2]\n'
	expect(dependents(through, 'S1')).toEqual(['spec.md:10 #S1/S2'])
})

it('E4: uses inside the removed text do not count', () => {
	expect(deleteInstructionText(sections, spec, 'old-rules').status).toBe('rewritten')
	expect(deleteInstructionText(entries, spec, 'R2').status).toBe('rewritten')
})

it('E5: a named file that does not opt in adds no use, and a named file is checked, never rewritten', () => {
	const others = [{ path: 'notes.md', text: '# Notes\n\n[spec.md#R1]\n' }]
	expect(dependents(entries, 'R1', others)).toBe('rewritten')
})

it('E6: a file that does not opt in, and an address that names nothing or more than one, remove nothing', () => {
	expect(deleteInstructionText('# Title\n\n- **R1** one.\n', spec, 'R1').status).toBe('not-opted-in')
	expect(deleteInstructionText(entries, spec, 'R9').status).toBe('not-found')
	const twice = '<!-- ail 0.1 -->\n## **S1** A\n\n- **R1** one.\n\n## **S2** B\n\n- **R1** one.\n'
	expect(deleteInstructionText(twice, spec, 'R1').status).toBe('ambiguous')
})

it('E7: where two blank lines would meet, one is left', () => {
	const source = '<!-- ail 0.1 -->\n# Spec\n\nbefore\n\n**R1** gone.\n\n\nafter  \n'
	expect(removed(source, 'R1').text).toBe('<!-- ail 0.1 -->\n# Spec\n\nbefore\n\nafter  \n')
})

it('E8: a byte order mark and the line breaks of the file stay, in the text and in the removed text', () => {
	const source = '\uFEFF<!-- ail 0.1 -->\r\n# Spec\r\n\r\n- **R1** one.\r\n- **R2** two.\r\n'
	expect(removed(source, 'R1')).toEqual({
		status: 'rewritten',
		text: '\uFEFF<!-- ail 0.1 -->\r\n# Spec\r\n\r\n- **R2** two.\r\n',
		removed: '- **R1** one.\r\n',
	})
})

it('E9: the last lines of a file with no final line break can be removed', () => {
	const source = '<!-- ail 0.1 -->\n# Spec\n\n- **R1** one.\n- **R2** two.'
	expect(removed(source, 'R2')).toMatchObject({
		text: '<!-- ail 0.1 -->\n# Spec\n\n- **R1** one.\n',
		removed: '- **R2** two.',
	})
})

it('E9: a nested entry goes by where it is written, though its id path does not nest under the removed one', () => {
	const source = '<!-- ail 0.1 -->\n# Spec\n\n- **R4** four.\n  - **R4.1** nested.\n\nSee [#R4.1].\n'
	expect(dependents(source, 'R4')).toEqual(['spec.md:7 #R4.1'])
})

it.each([
	['the next item of an ordered list would become part of a paragraph', 'Steps:\n1. **R1** a\n2. **R2** b\n'],
	['a line would become a heading', 'Intro text\n- **R1** a\n---\n'],
	['a code block would move into a list item', '- keep\n\n**R1** x\n\n    code block\n'],
	['a state line would reach its heading', '## **S1** A\n\n**R1** x.\n\n(approved)\n\nmore\n'],
	['an annotation would reach the heading', '## A\n\n**R1** p.\n\n<!-- ail from: somewhere -->\n'],
	['a dependency would reach the heading', '## A\n\n**R1** p.\n\n<!-- ail depends: x.md -->\n'],
	['a link would lose its definition', 'See [docs][d].\n\n- **R1** a\n\n  [d]: https://example.com\n'],
])('E10: removes nothing when %s', (_, body) => {
	const source = `<!-- ail 0.1 -->\n# Spec\n\n${body}`
	expect(deleteInstructionText(source, spec, 'R1')).toEqual({ status: 'changes-kept-text' })
})

it('E10: two lists left side by side may become one, and an item of an ordered list may go', () => {
	const lists = '<!-- ail 0.1 -->\n# Spec\n\n- a\n\n**R1** p.\n\n- b\n'
	expect(removed(lists, 'R1').text).toBe('<!-- ail 0.1 -->\n# Spec\n\n- a\n\n- b\n')
	const steps = '<!-- ail 0.1 -->\n# Spec\n\n1. **R1** a\n2. **R2** b\n3. **R3** c\n'
	expect(removed(steps, 'R2').text).toBe('<!-- ail 0.1 -->\n# Spec\n\n1. **R1** a\n3. **R3** c\n')
})

it('E11: a comment right above the next heading stays, and one set apart from it goes with the section', () => {
	const source =
		'<!-- ail 0.1 -->\n# Spec\n\n## **S1** A\n\n<!-- inside -->\n\nx\n\n<!-- p:begin -->\n<!-- lint -->\n## B\n\ny\n'
	expect(removed(source, 'S1')).toMatchObject({
		text: '<!-- ail 0.1 -->\n# Spec\n\n<!-- p:begin -->\n<!-- lint -->\n## B\n\ny\n',
		removed: '## **S1** A\n\n<!-- inside -->\n\nx\n\n',
	})
})

it.each([
	['a paragraph would join a list item', '- **A1** a\n\n**R1** x\n\n  See the other note.\n'],
	['a list would nest under another', '- **A1** a\n\n**R1** x\n\n  - **B1** b\n'],
	['a quote would join a list item', '- keep\n\n**R1** x\n\n  > quote\n'],
])('E10: removes nothing when %s', (_, body) => {
	const source = `<!-- ail 0.1 -->\n# Spec\n\n${body}`
	expect(deleteInstructionText(source, spec, 'R1')).toEqual({ status: 'changes-kept-text' })
})

it('E11: an indented comment at the end of a section goes with the list item that holds it', () => {
	const source = '<!-- ail 0.1 -->\n# Spec\n\n## **S1** A\n\n- x\n  <!-- note -->\n## B\n\ny\n'
	expect(removed(source, 'S1').text).toBe('<!-- ail 0.1 -->\n# Spec\n\n## B\n\ny\n')
})

it('E12: removes nothing when one marker of a region would be left', () => {
	const source = '<!-- ail 0.1 -->\n# Spec\n\n<!-- p:begin -->\n## **S1** A\n\nx\n\n<!-- p:end -->\n\n## B\n\ny\n'
	expect(deleteInstructionText(source, spec, 'S1')).toEqual({ status: 'changes-kept-text' })
	const whole = '<!-- ail 0.1 -->\n# Spec\n\n## **S1** A\n\n<!-- p:begin -->\nx\n<!-- p:end -->\n\n## B\n'
	expect(removed(whole, 'S1').text).toBe('<!-- ail 0.1 -->\n# Spec\n\n## B\n')
})

it('E10: a repeated id may pass to the declaration that is left, state and all', () => {
	const source =
		'<!-- ail 0.1 -->\n# Spec\n\n## **S9** A\n\n- **R1** one.\n- **R1** (assumed) two.\n  <!-- ail from: x -->\n'
	expect(removed(source, 'R1').removed).toBe('- **R1** one.\n')
})

it('E12: a region that ends right above the next heading goes whole, and a comment with no partner refuses nothing', () => {
	const above = '<!-- ail 0.1 -->\n# Spec\n\n## **S1** A\n\n<!-- p:begin -->\nx\n<!-- p:end -->\n## B\n'
	expect(removed(above, 'S1').text).toBe('<!-- ail 0.1 -->\n# Spec\n\n## B\n')
	const lone = '<!-- ail 0.1 -->\n# Spec\n\n## **S1** A\n\n<!-- p:begin -->\n\nx\n\n## B\n'
	expect(removed(lone, 'S1').text).toBe('<!-- ail 0.1 -->\n# Spec\n\n## B\n')
})

it('E12: two regions of one name are two pairs, so the end of one and the begin of the next refuse', () => {
	const source =
		'<!-- ail 0.1 -->\n# Spec\n\n<!-- p:begin -->\n\n## **S1** A\n\n<!-- p:end -->\n\n<!-- p:begin -->\n\nx\n\n## B\n\n<!-- p:end -->\n'
	expect(deleteInstructionText(source, spec, 'S1')).toEqual({ status: 'changes-kept-text' })
})

it('E13: a place where an override replaces or removes something in the removed text refuses the removal', () => {
	const below = '<!-- ail 1.0 -->\n## Steps\n\n- **R1** One.\n\n## Notes\n'
	const over = { path: '.agents/references/guide.md', text: '<!-- ail 1.0 -->\n## Steps\n\n- **R1** Mine.\n' }
	const place = (path: string) =>
		path === over.path
			? ({ name: 'guide', tier: 'repo' } as const)
			: ({ name: 'guide', tier: 'plugin', plugin: 'acme' } as const)
	const remove = (address: string) =>
		deleteInstructionTextAcross(below, 'references/guide.md', address, [over], undefined, [], place)
	expect(remove('steps')).toMatchObject({ status: 'has-dependents', dependents: [{ line: 2 }, { line: 4 }] })
	expect(remove('notes')).toMatchObject({ status: 'rewritten' })
})
