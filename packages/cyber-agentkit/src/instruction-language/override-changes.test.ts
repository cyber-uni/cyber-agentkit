import { describe, expect, it } from 'vitest'
import { mergeInstructionSectionAcross } from './merge-instruction-section.js'
import { moveInstructionSectionAcross } from './move-instruction-section.js'
import { type InstructionReferenceOf, readInstruction } from './overrides.js'
import { renameInstructionIdAcross } from './rename-instruction-id.js'
import { splitInstructionSectionAcross } from './split-instruction-section.js'

const guide = 'acme/references/guide.md'
const repo = '.agents/references/guide.md'
const notes = 'notes.md'

const referenceOf: InstructionReferenceOf = (path) =>
	path === guide
		? { name: 'guide', tier: 'plugin', plugin: 'acme' }
		: path === repo
			? { name: 'guide', tier: 'repo' }
			: undefined

const list = '<!-- ail 0.1; extends: ref:acme/guide -->'
/** The same list by a short key. */
const keyed = '<!-- ail 0.1; imports.base: ref:acme/guide; extends: base -->'
type Named = { path: string; text: string }
type Answer = { status: string; text?: string; others?: Named[] }
const textOf = (answer: Answer, path: string) => answer.others?.find((one) => one.path === path)?.text
/** What the statement `id` of a text says, as an `over` holds it. */
const printOf = (text: string, id: string) => {
	const read = readInstruction(text, guide)
	return read?.printOf(read.model.entries?.findIndex((one) => one.id === id) ?? -1) ?? ''
}
const also = (text: string, ...more: Named[]) => [{ path: repo, text }, ...more]

describe('instruction-model/rename-across-files', () => {
	const author = `<!-- ail 0.1 -->
# Guide

## Steps

- **R1** Run the tests.
- **R2** Write a changeset, as [#R1] says.
- **R3** Open a pull request.
`
	const rename = (from: string, to: string, others: Named[], text = author) =>
		renameInstructionIdAcross(text, guide, from, to, others, undefined, [], referenceOf)

	it('R4, R19, R20, R22: renames the label of the statement that replaces it, with every citation of either', () => {
		const override = `${list}
# Guide

## Steps

- **R1** Run the unit tests.   
- **R9** As [ref:acme/guide#R1] and [#R1] say; R1 in prose stays.
`
		const citing = '<!-- ail 0.1 -->\n# Notes\n\nSee [.agents/references/guide.md#R1].\n'
		const renamed = rename('R1', 'R7', also(override, { path: notes, text: citing }))
		expect(renamed).toMatchObject({ status: 'rewritten', text: author.replaceAll('R1', 'R7') })
		expect(textOf(renamed, repo)).toBe(`${list}
# Guide

## Steps

- **R7** Run the unit tests.   
- **R9** As [ref:acme/guide#R7] and [#R7] say; R1 in prose stays.
`)
		expect(textOf(renamed, notes)).toBe(citing.replace('R1', 'R7'))
	})

	it('R20, R21: renames an ID of remove, and updates an over only when it matched', () => {
		const override = (id: string, over: string) => `${list}
# Guide

## Steps
<!-- ail remove: #R3, #${id}; over: 00000000, ${over} -->
`
		const renamed = rename('R1', 'R7', also(override('R2', printOf(author, 'R2'))))
		const next = printOf(author.replaceAll('R1', 'R7'), 'R2')
		expect(next).not.toBe(printOf(author, 'R2'))
		expect(textOf(renamed, repo)).toBe(override('R2', next))
		expect(textOf(rename('R2', 'R8', also(override('R2', printOf(author, 'R2')))), repo)).toContain(
			`remove: #R3, #R8; over: 00000000, ${printOf(author, 'R2')} -->`,
		)
	})

	it('R21: updates the over of a statement written over one that mentions the renamed ID', () => {
		const override = (over: string) => `${list}
# Guide

## Steps

- **R2** Mine.
  <!-- ail over: ${over} -->
`
		const renamed = rename('R1', 'R7', also(override(printOf(author, 'R2'))))
		expect(textOf(renamed, repo)).toBe(override(printOf(author.replaceAll('R1', 'R7'), 'R2')))
		expect(textOf(rename('R1', 'R7', also(override('00000000'))), repo)).toBeUndefined()
	})

	it('R22: renames the section that matches the renamed one by that id, by its heading or its bold ID', () => {
		const override = `${list}\n# Guide\n\n## Steps\n\n- **R1** Mine, as [#steps/R2] of [ref:acme/guide#steps/R2].\n`
		const kept = override.replace(' [#steps/R2] of', '')
		const renamed = rename('steps', 'Actions', also(kept))
		expect(textOf(renamed, repo)).toBe(kept.replace('## Steps', '## Actions').replace('#steps/', '#actions/'))
		const labelled = author.replace('## Steps', '## **UC1** Steps')
		const mine = `${list}\n# Guide\n\n## **UC1** What we do\n\n- **R1** Mine.\n`
		expect(textOf(rename('UC1', 'UC4', also(mine), labelled), repo)).toBe(mine.replace('UC1', 'UC4'))
	})

	it('R22: a citation by a short key, an edge, and an item of the list follow the rename', () => {
		const override = `${keyed}\n# Guide\n\n## More\n\n- **R9** As [base#R1] says.\n  <!-- ail depends: base#R1, ref:acme/guide#steps/R1 -->\n`
		expect(textOf(rename('R1', 'R7', also(override)), repo)).toBe(override.replaceAll('R1', 'R7'))
		const taken = `${list.replace('guide', 'guide#steps')}\n# Guide\n`
		expect(textOf(rename('steps', 'Actions', also(taken)), repo)).toBe(taken.replace('#steps', '#actions'))
	})

	it('R11, R23: refuses, and names the override, when it already has the new ID or a remove range takes in the old one', () => {
		const broken = { status: 'broken-override', path: repo }
		expect(rename('R1', 'R7', also(`${list}\n# Guide\n\n## Steps\n\n- **R7** Added.\n`))).toEqual(broken)
		expect(rename('R1', 'R7', also(`${list}\n# Guide\n\n## Steps\n\n- **R1** A.\n- **R7** B.\n`))).toEqual(broken)
		expect(rename('R2', 'R7', also(`${list}\n# Guide\n\n## Steps\n<!-- ail remove: #{R1..R3} -->\n`))).toEqual(broken)
		expect(rename('steps', 'Actions', also(`${list}\n# Guide\n\n## Actions\n\nMine.\n`))).toEqual(broken)
	})

	it('R19: the renamed file may be an override itself, whose replacement then is an added statement', () => {
		const own = `${list}\n# Guide\n\n## Steps\n\n- **R1** Mine.\n`
		const renamed = renameInstructionIdAcross(
			own,
			repo,
			'R1',
			'R7',
			[{ path: guide, text: author }],
			undefined,
			[],
			referenceOf,
		)
		expect(renamed).toMatchObject({ status: 'rewritten', text: own.replace('R1', 'R7'), others: [] })
	})

	it('R19: names a file it could not tell of, and leaves it', () => {
		const strict = 'strict/references/guide.md'
		const text = '<!-- ail 0.1 -->\n# Guide\n\n## Steps\n\n- **R1** Mine.\n'
		const place: InstructionReferenceOf = (path) =>
			path === strict ? { name: 'guide', tier: 'plugin', plugin: 'strict' } : referenceOf(path)
		expect(
			renameInstructionIdAcross(author, guide, 'R1', 'R7', [{ path: strict, text }], undefined, [], place),
		).toMatchObject({ status: 'rewritten', others: [], unclear: [strict] })
	})
})

describe('instruction-model/move-across-files', () => {
	const author = `<!-- ail 0.1 -->
# Guide

## Build

### Checks

- **R1** Run the tests.
- **R2** As [#build/checks/R1] says.

## Release

- **R5** Tag it.
`
	const move = (from: string, to: string | undefined, others: Named[], text = author) =>
		moveInstructionSectionAcross(text, guide, from, to, others, undefined, [], referenceOf)

	it('R4, R20, R21, R22: moves its section too, adds the heading of the new parent, and drops one left empty', () => {
		const override = `${list}
# Guide

## Build

### Checks
<!-- ail remove: #R2; over: ${printOf(author, 'R2')} -->

Our own words.

- **R1** Run the unit tests.
- **R3** Also lint.
`
		const citing = '<!-- ail 0.1 -->\n# Notes\n\nSee [.agents/references/guide.md#build/checks/R3].\n'
		const moved = move('checks', 'release', also(override, { path: notes, text: citing }))
		const after = printOf((moved as { text: string }).text, 'R2')
		expect(after).not.toBe(printOf(author, 'R2'))
		expect(textOf(moved, repo)).toBe(`${list}
# Guide

## Release

### Checks
<!-- ail remove: #R2; over: ${after} -->

Our own words.

- **R1** Run the unit tests.
- **R3** Also lint.
`)
		expect(textOf(moved, notes)).toBe(citing.replace('build/', 'release/'))
		const words = (text: string) => text.split('\n').filter((line) => line !== '')
		expect(words((moved as { text: string }).text)).toEqual([
			'<!-- ail 0.1 -->',
			'# Guide',
			'## Build',
			'## Release',
			'- **R5** Tag it.',
			'### Checks',
			'- **R1** Run the tests.',
			'- **R2** As [#release/checks/R1] says.',
		])
	})

	it('R22: the override still cites the statements it cited, in full, by a short key, or of its own', () => {
		const override = `${keyed}
# Guide

## Build

### Checks
<!-- merge: combine -->

- **R3** Also lint.

## Release

- **R6** As [base#build/checks/R1], [ref:acme/guide#build/checks/R2], [#build/checks/R3], and [base#R5] say.
  <!-- ail depends: base#build/checks/R1 -->
`
		expect(textOf(move('checks', 'release', also(override)), repo)).toBe(`${keyed}
# Guide

## Release

- **R6** As [base#release/checks/R1], [ref:acme/guide#release/checks/R2], [#release/checks/R3], and [base#R5] say.
  <!-- ail depends: base#release/checks/R1 -->

### Checks
<!-- merge: combine -->

- **R3** Also lint.
`)
	})

	it('R22: a section that keeps other text stays, and an item of its list names the new place', () => {
		const override = `<!-- ail 0.1; extends: ref:acme/guide#build/checks -->
# Guide

## Build

Read this first.

### Checks

- **R1** Mine.

## Release

- **R5** Mine too.
`
		expect(
			textOf(move('checks', 'release', also(override)), repo),
		).toBe(`<!-- ail 0.1; extends: ref:acme/guide#release/checks -->
# Guide

## Build

Read this first.

## Release

- **R5** Mine too.

### Checks

- **R1** Mine.
`)
	})

	it('R22: an emptied heading that a named file cites stays', () => {
		const override = `${list}\n# Guide\n\n## Build\n\n### Checks\n\n- **R1** Mine.\n`
		const citing = '<!-- ail 0.1 -->\n# Notes\n\nSee [.agents/references/guide.md#build].\n'
		const moved = move('checks', 'release', also(override, { path: notes, text: citing }))
		expect(textOf(moved, repo)).toBe(`${list}\n# Guide\n\n## Build\n\n## Release\n\n### Checks\n\n- **R1** Mine.\n`)
	})

	it('R12, R23: refuses when a section it replaces or takes would gain or lose the moved one', () => {
		const broken = { status: 'broken-override', path: repo }
		const replaced = (heading: string) => `${list}\n# Guide\n\n## ${heading}\n<!-- merge: replace -->\n\nMine.\n`
		expect(move('checks', 'release', also(replaced('Build')))).toEqual(broken)
		expect(move('checks', 'release', also(replaced('Release')))).toEqual(broken)
		const removed = (heading: string) => `${list}\n# Guide\n\n## ${heading}\n<!-- merge: remove -->\n`
		expect(move('checks', 'release', also(removed('Build')))).toEqual(broken)
		expect(move('checks', 'release', also(removed('Release')))).toEqual(broken)
		const taken = `${list.replace('guide', 'guide#build')}\n# Guide\n`
		expect(move('checks', 'release', also(taken))).toEqual(broken)
	})

	it('R22: an override with nothing for the moved section is left as written', () => {
		expect(move('checks', 'release', also(`${list}\n# Guide\n\n## Release\n\n- **R5** Mine.\n`))).toMatchObject({
			status: 'rewritten',
			others: [],
		})
	})
})

describe('instruction-model/split-across-files', () => {
	const author = `<!-- ail 0.1 -->
# Guide

## Steps

- **R1** Run the tests.

### Release

- **R2** Tag it.

### After

- **R3** Tell them.
`
	const split = (others: Named[], nextId = 'release') =>
		splitInstructionSectionAcross(
			author,
			guide,
			'steps',
			{ at: 'Release', nextId, edges: {} },
			others.map((other) => ({ ...other, edges: {} })),
			undefined,
			[],
			referenceOf,
		)
	const override = `${list}
# Guide

## Steps

- **R1** Mine.

### Release
<!-- ail remove: #R2; over: ${printOf(author, 'R2')} -->

### Ours

- **R8** Kept with the first part.

### After
<!-- merge: combine -->

- **R9** Said after.
`
	it('R4, R26, R27, R28: what it writes under a heading of the second part goes with that part', () => {
		expect(textOf(split([{ path: repo, text: override }]), repo)).toBe(`${list}
# Guide

## Steps

- **R1** Mine.

### Ours

- **R8** Kept with the first part.

## Release
<!-- ail remove: #R2; over: ${printOf(author, 'R2')} -->

## After
<!-- merge: combine -->

- **R9** Said after.
`)
	})

	it('R4, R28: every citation of what the split moves follows it, in the override and the other named files', () => {
		const text = `${keyed}
# Guide

## Steps

- **R1** As [base#steps/release/R2] and [#steps/after/R9] say.

### After

- **R9** Said after.
`
		const citing = '<!-- ail 0.1 -->\n# Notes\n\nSee   [.agents/references/guide.md#steps/after/R9].\n'
		const made = split([
			{ path: repo, text },
			{ path: notes, text: citing },
		])
		expect(textOf(made, repo)).toBe(`${keyed}
# Guide

## Steps

- **R1** As [base#release/R2] and [#after/R9] say.

## After

- **R9** Said after.
`)
		expect(textOf(made, notes)).toBe(citing.replace('steps/after', 'after'))
	})

	it('R28: its heading takes the label the second part then has', () => {
		const next = textOf(split([{ path: repo, text: override }], 'UC2'), repo)
		expect(next).toContain('\n## **UC2** Release\n')
	})

	it('R28: an item that takes a section the split only moves names its new place', () => {
		const text = `${list.replace('guide', 'guide#steps/after')}\n# Guide\n`
		expect(textOf(split([{ path: repo, text }]), repo)).toBe(text.replace('steps/after', 'after'))
	})

	it('R13, R29: refuses when it replaces the original with all under it, or takes it', () => {
		const broken = { status: 'broken-override', path: repo }
		const text = `${list}\n# Guide\n\n## Steps\n<!-- merge: replace -->\n\nMine.\n`
		expect(split([{ path: repo, text }])).toEqual(broken)
		const removed = `${list}\n# Guide\n\n## Steps\n<!-- merge: remove -->\n`
		expect(split([{ path: repo, text: removed }])).toEqual(broken)
		expect(split([{ path: repo, text: `${list.replace('guide', 'guide#steps')}\n# Guide\n` }])).toEqual(broken)
	})
})

describe('instruction-model/merge-across-files', () => {
	const author = `<!-- ail 0.1 -->
# Guide

## Build

- **R1** Run the tests.

## Checks

- **R2** Lint.

### Slow

- **R3** Run the long ones.
`
	const merge = (others: Named[]) =>
		mergeInstructionSectionAcross(author, guide, 'build', 'checks', others, undefined, [], referenceOf)

	it('R4, R21, R22, R23: its section for the dropped one goes under its section for the kept one', () => {
		const override = `<!-- ail 0.1; extends: ref:acme/guide#checks/slow -->
# Guide

## Checks

Our words.

- **R2** Mine, as [#checks/R4] says.
- **R4** Added.
`
		const merged = merge(also(override))
		expect(textOf(merged, repo)).toBe(`<!-- ail 0.1; extends: ref:acme/guide#build/checks/slow -->
# Guide

## Build

### Checks

Our words.

- **R2** Mine, as [#build/checks/R4] says.
- **R4** Added.
`)
	})

	it('R22, R23: what it removes and was written over goes along, and an over that matched still does', () => {
		const text = author.replace('Lint.', 'Lint, as [#checks/slow/R3] says.')
		const override = (lead: string, over: string) => `${list}
# Guide

## Build

- **R1** Mine.

${lead} Checks
<!-- ail remove: #R2; over: ${over} -->

${lead}# Slow

- **R3** Mine too.
  <!-- ail over: ${printOf(text, 'R3')} -->
`
		const merged = mergeInstructionSectionAcross(
			text,
			guide,
			'build',
			'checks',
			also(override('##', printOf(text, 'R2'))),
			undefined,
			[],
			referenceOf,
		)
		const after = printOf((merged as { text: string }).text, 'R2')
		expect(after).not.toBe(printOf(text, 'R2'))
		expect(textOf(merged, repo)).toBe(override('###', after))
	})

	it('R4, R23: it becomes a subsection of the one it has for the kept one, with every citation of what moves', () => {
		const override = `${keyed}
# Guide

## Build

- **R1** Mine, as [base#checks/R2] and [ref:acme/guide#checks/slow/R3] say.

## Checks
<!-- merge: combine -->

- **R4** Added.
`
		const citing = '<!-- ail 0.1 -->\n# Notes\n\nSee   [.agents/references/guide.md#checks/R4].\n'
		const merged = merge(also(override, { path: notes, text: citing }))
		expect(textOf(merged, repo)).toBe(`${keyed}
# Guide

## Build

- **R1** Mine, as [base#build/checks/R2] and [ref:acme/guide#build/checks/slow/R3] say.

### Checks
<!-- merge: combine -->

- **R4** Added.
`)
		expect(textOf(merged, notes)).toBe(citing.replace('checks', 'build/checks'))
	})

	it('R12, R24: refuses when it replaces the kept one with all under it, or its list takes the kept or the dropped one', () => {
		const broken = { status: 'broken-override', path: repo }
		expect(merge(also(`${list}\n# Guide\n\n## Build\n<!-- merge: replace -->\n\nMine.\n`))).toEqual(broken)
		expect(merge(also(`${list}\n# Guide\n\n## Build\n<!-- merge: remove -->\n`))).toEqual(broken)
		for (const id of ['build', 'checks'])
			expect(merge(also(`${list.replace('guide', `guide#${id}`)}\n# Guide\n`))).toEqual(broken)
	})
})

describe('a plain citation in an override of a statement its own text lacks (trace-across-files R18)', () => {
	const author = `<!-- ail 0.1 -->
# Guide

## Steps

- **R1** Run the tests.
- **R2** Write a changeset.

## Release

- **R5** Tag it.
`
	const override = `${list}
# Guide

## Mine

- **R9** As [#R2] says, and [#steps/R2].
  <!-- ail depends: #R2 -->
`

	it('rename rewrites it, as it rewrites one that names the file below', () => {
		const renamed = renameInstructionIdAcross(author, guide, 'R2', 'R7', also(override), undefined, [], referenceOf)
		expect(textOf(renamed, repo)).toBe(override.replaceAll('R2', 'R7'))
	})

	it('one the override declares itself names its own, and stays', () => {
		const own = `${list}\n# Guide\n\n## Mine\n\n- **R2** Ours.\n- **R9** As [#R2] says.\n`
		const renamed = renameInstructionIdAcross(author, guide, 'R2', 'R7', also(own), undefined, [], referenceOf)
		expect(renamed).toMatchObject({ status: 'rewritten', others: [] })
	})

	it('one in a named file that is no override stays', () => {
		const other = '<!-- ail 0.1 -->\n# Notes\n\nAs [#R2] says.\n'
		const renamed = renameInstructionIdAcross(
			author,
			guide,
			'R2',
			'R7',
			[{ path: notes, text: other }],
			undefined,
			[],
			referenceOf,
		)
		expect(renamed).toMatchObject({ status: 'rewritten', others: [] })
	})

	it('a rename that would make it name the override’s own statement is refused', () => {
		const text = `${list}\n# Guide\n\n## Mine\n\n- **R7** Ours.\n- **R9** As [#R2] says.\n`
		expect(renameInstructionIdAcross(author, guide, 'R2', 'R7', also(text), undefined, [], referenceOf)).toMatchObject({
			status: 'broken-edge',
			path: repo,
		})
	})

	it('move, split, and merge keep it naming the same statement', () => {
		const text = `${list}\n# Guide\n\n## Mine\n\nAs [#steps/R2] says.\n`
		const args = [also(text), undefined, [], referenceOf] as const
		expect(textOf(moveInstructionSectionAcross(author, guide, 'steps', 'release', ...args), repo)).toBe(
			text.replace('#steps/R2', '#release/steps/R2'),
		)
		const nested = author
			.replace('- **R2**', '### Release\n\n- **R2**')
			.replace('## Release\n\n- **R5**', '## Ship\n\n- **R5**')
		const plain = text.replace('#steps/R2', '#steps/release/R2')
		const split = splitInstructionSectionAcross(
			nested,
			guide,
			'steps',
			{ at: 'Release', nextId: 'release', edges: {} },
			[{ path: repo, text: plain, edges: {} }],
			undefined,
			[],
			referenceOf,
		)
		expect(textOf(split, repo)).toBe(plain.replace('#steps/release/R2', '#release/R2'))
		expect(textOf(mergeInstructionSectionAcross(author, guide, 'release', 'steps', ...args), repo)).toBe(
			text.replace('#steps/R2', '#release/steps/R2'),
		)
	})
})
