import { describe, expect, it } from 'vitest'
import { deleteInstructionId, deleteInstructionIdAcross } from './delete-instruction-id.js'
import { mergeInstructionSectionAcross } from './merge-instruction-section.js'
import { moveInstructionSectionAcross } from './move-instruction-section.js'
import { parseInstructionFile } from './parse-instruction-file.js'
import { renameInstructionId, renameInstructionIdAcross } from './rename-instruction-id.js'
import { splitInstructionSectionAcross } from './split-instruction-section.js'
import { traceInstructionIdAcross } from './trace-instruction-id.js'

const cites = ['sdd.from']
const spec = 'spec/README.md'
const other = 'spec/verdicts.md'

const home = `<!-- ail 1.0 -->
# Spec

## Rules

- **R4** Row.
- **R5** Next.
  <!-- ail from: #R4; sdd.from: R4, R9, cyber#795 Q10; sdd.why: #R4 -->
`

const verdicts = `---
metadata:
  ail: "1.0"
  ail.imports.spec: ./README.md
  sdd.from: spec#R4
---
# Verdicts

## Row
<!-- ail sdd.from: README.md#{R4, R5}, spec#R4, R4 -->
`

const named = [{ path: other, text: verdicts }]

describe('rename', () => {
	it('follows `from` always, bare items of its own file included', () => {
		const renamed = renameInstructionId(home, spec, 'R4', 'R6')
		expect(renamed).toEqual({
			status: 'rewritten',
			text: home.replace('**R4**', '**R6**').replace('from: #R4; sdd.from', 'from: #R6; sdd.from'),
		})
	})

	it('follows each named key in comments and `metadata`, and leaves what names no id of the changed file', () => {
		const renamed = renameInstructionIdAcross(home, spec, 'R4', 'R6', named, undefined, cites)
		expect(renamed).toEqual({
			status: 'rewritten',
			text: home.replace('**R4**', '**R6**').replace('from: #R4; sdd.from: R4,', 'from: #R6; sdd.from: R6,'),
			// The bare `R4` of the other file is an id of that file, so it stays.
			others: [
				{
					path: other,
					text: verdicts
						.replace('sdd.from: spec#R4\n', 'sdd.from: spec#R6\n')
						.replace('README.md#{R4, R5}, spec#R4', 'README.md#{R6, R5}, spec#R6'),
				},
			],
		})
	})

	it('refuses the whole change for a range it cannot rewrite, and names the key', () => {
		const text = `${verdicts}\n## More\n<!-- ail sdd.from: spec#{R4..R5} -->\n`
		expect(renameInstructionIdAcross(home, spec, 'R4', 'R6', [{ path: other, text }], undefined, cites)).toEqual({
			status: 'unlocated-edge',
			path: other,
			target: 'spec#R4',
			key: 'sdd.from',
		})
	})
})

describe('trace', () => {
	it('lists cited uses with the key each was found in', () => {
		const traced = traceInstructionIdAcross(home, spec, 'R4', named, undefined, cites)
		expect(traced.status === 'found' && traced.dependents.map((one) => [one.file, one.target, one.key])).toEqual([
			[undefined, '#R4', 'from'],
			[undefined, 'R4', 'sdd.from'],
			[other, 'spec#R4', 'sdd.from'],
			[other, 'README.md#R4', 'sdd.from'],
			[other, 'spec#R4', 'sdd.from'],
		])
	})

	it('reads only `from` when the caller names no key', () => {
		const traced = traceInstructionIdAcross(home, spec, 'R4', named)
		expect(traced.status === 'found' && traced.dependents).toEqual([
			expect.objectContaining({ target: '#R4', key: 'from' }),
		])
	})

	it('lists the uses that go through an id, marked', () => {
		const text = '<!-- ail 1.0; depends: #A1/B1 -->\n# T\n\n## **A1** a\n\n### **B1** b\n\nSee [#A1].\n'
		const traced = traceInstructionIdAcross(text, spec, 'A1')
		expect(traced.status === 'found' && traced.dependents).toEqual([
			{ target: '#A1/B1', line: 1, through: true },
			{ target: '#A1', line: 8, mention: true, section: 2 },
		])
	})
})

describe('delete', () => {
	it('is refused while a cited item names the id, and names the key', () => {
		expect(deleteInstructionId(home, spec, 'R4')).toEqual({
			status: 'has-dependents',
			dependents: [{ target: '#R4', line: 8, key: 'from' }],
		})
		const free = home.replace('from: #R4; ', '')
		expect(deleteInstructionIdAcross(free, spec, 'R4', named, undefined, cites)).toMatchObject({
			status: 'has-dependents',
		})
		expect(deleteInstructionId(free, spec, 'R4')).toMatchObject({ status: 'rewritten' })
	})
})

const sections = `<!-- ail 1.0 -->
# Spec

## **S1** One

- **R1** a

## **S2** Two

### **T1** Inner

- **R2** b

## **S3** Three
<!-- ail from: R2, #S2, #S1 -->
`

describe('move, merge, and split', () => {
	it('move leaves a bare item that keeps its id, and writes the new path of the others', () => {
		const moved = moveInstructionSectionAcross(sections, spec, 'S2', 'S1')
		expect(moved.status === 'rewritten' && moved.text).toContain('<!-- ail from: R2, #S1/S2, #S1 -->')
	})

	it('merge leaves no item naming the dropped id, and writes one item of a list once', () => {
		const merged = mergeInstructionSectionAcross(sections, spec, 'S1', 'S2')
		expect(merged.status === 'rewritten' && merged.text).toContain('<!-- ail from: R2, #S1 -->')
	})

	it('split needs a part for a cited use of the section, by name of its holder', () => {
		const choice = { at: 'T1', nextId: 'T1' }
		expect(splitInstructionSectionAcross(sections, spec, 'S2', { ...choice, edges: {} })).toMatchObject({
			status: 'missing-edge',
			uses: [{ target: '#S2', key: 'from' }],
		})
		const split = splitInstructionSectionAcross(sections, spec, 'S2', { ...choice, edges: { S3: 'T1' } })
		expect(split.status === 'rewritten' && split.text).toContain('<!-- ail from: R2, #T1, #S1 -->')
	})
})

it('a cited use is never an edge, so it enters no dependency closure', () => {
	const model = parseInstructionFile(home, spec)
	expect(model?.edges).toEqual([])
	expect(model?.mentions ?? []).toEqual([])
})

describe('a cited use in a named other file refuses the whole change', () => {
	const file = (items: string) => [
		{ path: other, text: `<!-- ail 1.0 -->\n# Notes\n\n## Row\n<!-- ail sdd.from: ${items} -->\n` },
	]
	const refused = (target: string) => ({ status: 'unlocated-edge', path: other, target, key: 'sdd.from' })
	// A range writes only its ends, so an id inside it cannot be changed where it is written.
	const range = file('README.md#{R4..R5}')

	it('delete, while it names the id', () => {
		const free = home.replace('from: #R4; ', '').replace('sdd.from: R4, ', 'sdd.from: ')
		const plain = free.replace('sdd.why: #R4', 'sdd.why: x')
		expect(deleteInstructionIdAcross(plain, spec, 'R4', file('README.md#R4'), undefined, cites)).toEqual({
			status: 'has-dependents',
			dependents: [{ target: 'README.md#R4', line: 5, file: other, key: 'sdd.from' }],
		})
	})

	it('move', () => {
		const moved = moveInstructionSectionAcross(sections, spec, 'S2', 'S1', file('README.md#{S2..S3}'), undefined, cites)
		expect(moved).toEqual(refused('README.md#S2'))
	})

	it('merge', () => {
		const merged = mergeInstructionSectionAcross(
			sections,
			spec,
			'S1',
			'S2',
			file('README.md#{S2..S3}'),
			undefined,
			cites,
		)
		expect(merged).toEqual(refused('README.md#S2'))
	})

	it('split, without a chosen part', () => {
		const choice = { at: 'T1', nextId: 'T1', edges: { S3: 'T1' } }
		const others = file('README.md#S2').map((one) => ({ ...one, edges: {} }))
		expect(splitInstructionSectionAcross(sections, spec, 'S2', choice, others, undefined, cites)).toMatchObject({
			status: 'missing-edge',
			uses: [{ file: other, target: 'README.md#S2', key: 'sdd.from' }],
		})
	})

	it('split, for a range it cannot rewrite', () => {
		const choice = { at: 'T1', nextId: 'T1', edges: { S3: 'T1' } }
		const others = file('README.md#{S2..S3}').map((one) => ({ ...one, edges: { Row: 'T1', row: 'T1' } }))
		expect(splitInstructionSectionAcross(sections, spec, 'S2', choice, others, undefined, cites)).toEqual(
			refused('README.md#S2'),
		)
	})

	it('rename', () => {
		expect(renameInstructionIdAcross(home, spec, 'R4', 'R6', range, undefined, cites)).toEqual(refused('README.md#R4'))
	})
})

it('delete is refused by a cited use that only goes through the id', () => {
	const text = '<!-- ail 1.0 -->\n# T\n\n## **A1** a\n\n### **B1** b\n\n## C\n<!-- ail from: #A1/B1 -->\n'
	expect(deleteInstructionId(text, spec, 'A1')).toEqual({
		status: 'has-dependents',
		dependents: [{ target: '#A1/B1', line: 9, key: 'from' }],
	})
})
