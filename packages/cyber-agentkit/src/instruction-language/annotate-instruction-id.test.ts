import { describe, expect, it } from 'vitest'
import { annotateInstructionId } from './annotate-instruction-id.js'

const file = `<!-- ail 1.0 -->
# Spec

## A
<!-- ail id: a;  sdd.state: draft ; depends: b.md, #b -->

## **UC1** one

Text.
<!-- ail id: p -->

- **R1** first
  more
  - nested
- **R2** second
  <!-- ail sdd.from: UC1 -->
1. **R10** ten

## B
<!-- ail id: b -->
`
const set = (address: string, key: string, ...items: string[]) =>
	annotateInstructionId(file, 'spec.md', address, key, items)
/** The lines that differ, as `-old` and `+new`. */
const changed = (answer: ReturnType<typeof annotateInstructionId>) => {
	if (answer.status !== 'rewritten') return answer
	const was = file.split('\n')
	const now = answer.text.split('\n')
	return [
		...was.filter((line) => !now.includes(line)).map((l) => `-${l}`),
		...now.filter((line) => !was.includes(line)).map((l) => `+${l}`),
	]
}

describe('annotateInstructionId (instruction-annotate)', () => {
	it('R1: replaces the value of a key where it stands, and keeps the rest of the comment as written', () => {
		expect(changed(set('a', 'sdd.state', 'ready'))).toEqual([
			'-<!-- ail id: a;  sdd.state: draft ; depends: b.md, #b -->',
			'+<!-- ail id: a;  sdd.state: ready ; depends: b.md, #b -->',
		])
		expect(changed(set('a', 'depends', 'c.md#{R1, R3..R5}', '#b'))).toContain(
			'+<!-- ail id: a;  sdd.state: draft ; depends: c.md#{R1, R3..R5}, #b -->',
		)
	})

	it('R1: adds a key to the annotation the declaration has', () => {
		expect(changed(set('p', 'sdd.state', 'draft'))).toEqual([
			'-<!-- ail id: p -->',
			'+<!-- ail id: p; sdd.state: draft -->',
		])
	})

	it('R2: adds an annotation where the language places one when the declaration has none', () => {
		const text = (answer: ReturnType<typeof annotateInstructionId>) =>
			answer.status === 'rewritten' ? answer.text : answer
		expect(text(set('UC1', 'sdd.state', 'draft'))).toContain('## **UC1** one\n\n<!-- ail sdd.state: draft -->\n\nText.')
		expect(text(set('R1', 'sdd.from', 'UC1', 'x.md#y'))).toContain(
			'  - nested\n  <!-- ail sdd.from: UC1, x.md#y -->\n- **R2** second',
		)
		expect(text(set('R10', 'sdd.state', 'draft'))).toContain('1. **R10** ten\n   <!-- ail sdd.state: draft -->\n\n## B')
	})

	it('R3: removes a key, and the whole comment when nothing else is in it', () => {
		expect(changed(set('a', 'sdd.state'))).toContain('+<!-- ail id: a;  depends: b.md, #b -->')
		expect(changed(set('a', 'depends'))).toContain('+<!-- ail id: a;  sdd.state: draft  -->')
		expect(changed(set('R2', 'sdd.from'))).toEqual(['-  <!-- ail sdd.from: UC1 -->'])
		expect(set('R1', 'sdd.from')).toEqual({ status: 'unchanged', text: file })
	})

	it('R4: refuses a key or a value that would not read back, and changes no id', () => {
		expect(set('a', 'id', 'z').status).toBe('invalid-key')
		expect(set('a', 'not a key', 'z').status).toBe('invalid-key')
		for (const value of ['x; id: z', 'x --> y', 'one, two', 'a\nb', ' x'])
			expect(set('a', 'sdd.state', value).status).toBe('invalid-value')
	})

	it('R5: names what stops it', () => {
		expect(annotateInstructionId('# T\n', 'a.md', 'a', 'x.y', ['z'])).toEqual({ status: 'not-opted-in' })
		expect(set('nope', 'x.y', 'z')).toEqual({ status: 'not-found' })
		const twice = '<!-- ail 1.0 -->\n# T\n\n## A\n<!-- ail id: a; x.y: 1 -->\n<!-- ail x.y: 2 -->\n'
		expect(annotateInstructionId(twice, 'a.md', 'a', 'x.y', ['3'])).toEqual({ status: 'repeated-key', lines: [5, 6] })
	})

	it('R6: keeps the byte order mark and line endings', () => {
		const windows = `\uFEFF${file.replace(/\n/g, '\r\n')}`
		const answer = annotateInstructionId(windows, 'spec.md', 'R1', 'x.y', ['z'])
		expect(answer.status === 'rewritten' && answer.text.replace(/\r\n/g, '')).not.toMatch(/[\r\n]/)
		expect(answer.status === 'rewritten' && answer.text.startsWith('\uFEFF')).toBe(true)
	})

	const head = '<!-- ail 1.0 -->\n# T\n\n'
	const on = (body: string, address: string, key: string, ...items: string[]) => {
		const answer = annotateInstructionId(head + body, 'a.md', address, key, items)
		return answer.status === 'rewritten' ? answer.text.slice(head.length) : answer.status
	}

	it('R3: keeps the text after an entry out of it when the comment removed was what ended it', () => {
		expect(on('- **R1** x\n  <!-- ail x.y: one -->\nOutside.\n', 'R1', 'x.y')).toBe('- **R1** x\n\nOutside.\n')
	})

	it('R1, R3: works on an annotation that holds a problem, and can repair it', () => {
		expect(on('## A\n<!-- ail id: a; x.y: "one" -->\n', 'a', 'x.y', 'one')).toBe('## A\n<!-- ail id: a; x.y: one -->\n')
		expect(on('## A\n<!-- ail id: a; x.y: "one" -->\n', 'a', 'x.y')).toBe('## A\n<!-- ail id: a -->\n')
		expect(on('## **U1** t\n<!-- ail x.y: one --> note\n', 'U1', 'x.y')).toBe('## **U1** t\n note\n')
	})

	it('R2: reads and extends an annotation indented by a tab', () => {
		expect(on('- **R1** x\n\t<!-- ail x.y: one -->\n', 'R1', 'x.y', 'two')).toBe(
			'- **R1** x\n\t<!-- ail x.y: two -->\n',
		)
		expect(on('-\t**R1** x\n', 'R1', 'x.y', 'two')).toBe('-\t**R1** x\n    <!-- ail x.y: two -->\n')
	})

	it('R2, R8: goes after a blank line below HTML, and is refused where nothing would read it', () => {
		expect(on('- **R1** x\n  <div>\n  a\n  </div>\n', 'R1', 'x.y', 'z')).toBe(
			'- **R1** x\n  <div>\n  a\n  </div>\n\n  <!-- ail x.y: z -->\n',
		)
		expect(on('- **R1** x\n  ```\n  a\n', 'R1', 'x.y', 'z')).toBe('unplaceable')
	})

	it('R4: refuses a bare key the language does not define, and a quoted value', () => {
		expect(on('- **R1** x\n', 'R1', 'state', 'z')).toBe('invalid-key')
		expect(on('- **R1** x\n', 'R1', 'x.y', '"z"')).toBe('invalid-value')
		expect(on('- **R1** x\n', 'R1', 'x.y', 'z', 'z')).toBe('- **R1** x\n  <!-- ail x.y: z, z -->\n')
	})

	it('R6: leaves each line its own ending in a file that mixes them', () => {
		const mixed = `${head}## **U1** t\n\ntext\n\nmore\r\n`
		const answer = annotateInstructionId(mixed, 'a.md', 'U1', 'x.y', ['z'])
		expect(answer.status === 'rewritten' && answer.text.endsWith('\n\ntext\n\nmore\r\n')).toBe(true)
	})

	it('R7: changes nothing when the items are those the key holds, however they are written', () => {
		expect(on('## A\n<!-- ail id: a; depends: b.md,c.md -->\n', 'a', 'depends', 'b.md', 'c.md')).toBe('unchanged')
	})
})
