import { describe, expect, it } from 'vitest'
import { parseAnnotation, renderAnnotation } from './annotations.js'
import type { InstructionModel } from './instruction-model.js'
import { moveInstructionSection } from './move-instruction-section.js'
import { parseInstructionFile } from './parse-instruction-file.js'
import { targetMembers } from './parse-target.js'
import { renameInstructionId } from './rename-instruction-id.js'

const named = (item: string) => targetMembers(item).map((member) => member.target)

describe('the declarations one item names', () => {
	it.each([
		['a.md#R1', ['a.md#R1']],
		['a.md', ['a.md']],
		['a.md#{R1}', ['a.md#R1']],
		['#{R1, UC2.1,setup/notes}', ['#R1', '#UC2.1', '#setup/notes']],
		['ref:api#{E1, E3}', ['ref:api#E1', 'ref:api#E3']],
		['a.md#{R2..R4}', ['a.md#R2', 'a.md#R3', 'a.md#R4']],
		['a.md#{R1, UC1.9..UC1.11}', ['a.md#R1', 'a.md#UC1.9', 'a.md#UC1.10', 'a.md#UC1.11']],
		['a.md#{E08..E10}', ['a.md#E08', 'a.md#E09', 'a.md#E10']],
	])('%s', (item, targets) => expect(named(item)).toEqual(targets))

	it.each(['#{}', '#{R1,}', '#{R4..R2}', '#{R1..E3}', '#{R1.1..R2.2}', '#{setup..notes}', '#{R1..R99999}'])(
		'%s is no group, so it is one item that names nothing',
		(item) => {
			expect(named(item)).toEqual([item])
			const model = parseInstructionFile(`<!-- ail 1.0; depends: ${item} -->\n# T\n`, 'a.md')
			expect(model?.edges).toMatchObject([{ target: item, reason: 'invalid-target' }])
		},
	)
})

const file = (depends: string) => `<!-- ail 1.0 -->
# T

## Rules
<!-- ail id: rules -->

- **R1** one
- **R2** two
- **R3** three

## User
<!-- ail id: user; depends: ${depends} -->
`
const edges = (text: string) => (parseInstructionFile(text, 'a.md') as InstructionModel).edges

it('reads a comma inside braces as part of the item, for every key', () => {
	const comment = '<!-- ail depends: a.md#{R1, R2}, b.md; sdd.from: spec#{R1, R2..R3}, Council 2026-12-09 {Q1, O2} -->'
	const parsed = parseAnnotation(comment)
	expect(parsed?.keys.map((key) => key.items)).toEqual([
		['a.md#{R1, R2}', 'b.md'],
		['spec#{R1, R2..R3}', 'Council 2026-12-09 {Q1, O2}'],
	])
	expect(renderAnnotation([parsed as NonNullable<typeof parsed>])).toBe(comment)
	expect(parseAnnotation('<!-- ail sdd.note: a {b, c -->')?.keys[0]?.items).toEqual(['a {b', 'c'])
})

it('gives each member an edge of its own, which resolves or not by itself', () => {
	expect(edges(file('#{R1, R2..R4}'))).toMatchObject([
		{ target: '#R1', group: '#{R1, R2..R4}', status: 'resolved' },
		{ target: '#R2', status: 'resolved' },
		{ target: '#R3', status: 'resolved' },
		{ target: '#R4', status: 'unresolved', reason: 'missing-section' },
	])
	const front = '---\nmetadata:\n  ail: "1.0"\n  ail.depends: "b.md#{R1, R2}, c.md"\n---\n# T\n'
	expect(edges(front).map((edge) => edge.target)).toEqual(['b.md#R1', 'b.md#R2', 'c.md'])
})

it('rewrites one member and leaves the others as written', () => {
	const text = file('#{ R1,R2 }, #R1')
	expect(renameInstructionId(text, 'a.md', 'R1', 'R9')).toMatchObject({
		text: file('#{ R9,R2 }, #R9').replace('**R1**', '**R9**'),
	})
	const moved = moveInstructionSection(file('#{user, R2}'), 'a.md', 'rules', 'user')
	expect(moved).toMatchObject({ status: 'rewritten' })
	expect(moved?.status === 'rewritten' && moved.text).toContain('depends: #{user, user/rules/R2} -->')
})

it('stops when the changed id is named through a range', () => {
	expect(renameInstructionId(file('#{R1..R3}'), 'a.md', 'R2', 'R9')).toEqual({
		status: 'unlocated-edge',
		path: 'a.md',
		target: '#R2',
	})
	expect(renameInstructionId(file('#{R1..R2}'), 'a.md', 'R3', 'R9')).toMatchObject({ status: 'rewritten' })
})
