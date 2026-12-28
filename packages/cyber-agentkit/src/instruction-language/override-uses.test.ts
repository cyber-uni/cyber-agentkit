import { describe, expect, it } from 'vitest'
import { deleteInstructionIdAcross } from './delete-instruction-id.js'
import { deleteInstructionTextAcross } from './delete-instruction-text.js'
import type { InstructionReferenceOf } from './overrides.js'
import { traceInstructionIdAcross } from './trace-instruction-id.js'

const guide = 'acme/references/guide.md'
const repo = '.agents/references/guide.md'
const strict = 'strict/references/guide.md'

/** `<plugin>/references/<name>.md`, or `.agents/references/<name>.md`. */
const referenceOf: InstructionReferenceOf = (path) => {
	const [, folder = '', name = ''] = /^([\w.]+)\/references\/([\w-]+)\.md$/.exec(path) ?? []
	if (name === '') return undefined
	return folder === '.agents' ? { name, tier: 'repo' } : { name, tier: 'plugin', plugin: folder }
}

const author = `<!-- ail 0.1 -->
# Guide

## Steps

- **R1** Run the tests.
- **R2** Write a changeset.

## Notes

- **R9** Keep notes.
`

const trace = (address: string, others: { path: string; text: string }[], text = author) =>
	traceInstructionIdAcross(text, guide, address, others, undefined, [], referenceOf)

describe('instruction-model/trace-across-files', () => {
	const override = `<!-- ail 0.1; extends: ref:acme/guide#guide/steps -->
# Guide

## Steps
<!-- ail remove: #R2 -->

- **R1** Run the unit tests.
- **R3** As [ref:acme/guide#R1] says.
  <!-- ail depends: ref:acme/guide#R2 -->
`

	it('R16, R17: lists where an override replaces, removes, and cites a statement, each with its file and line', () => {
		expect(trace('R1', [{ path: repo, text: override }])).toMatchObject({
			dependents: [
				{ target: '**R1**', line: 7, override: 'replacement', file: repo, section: 1, entry: 0 },
				{ target: 'ref:acme/guide#R1', line: 8, override: 'citation', mention: true, file: repo },
			],
		})
		expect(trace('R2', [{ path: repo, text: override }])).toMatchObject({
			dependents: [
				{ target: 'remove: #R2', line: 5, override: 'removal', file: repo },
				{ target: 'ref:acme/guide#R2', line: 9, override: 'citation', file: repo },
			],
		})
	})

	it('R17: a citation by a short key is one too', () => {
		const text =
			'<!-- ail 0.1; imports.base: ref:acme/guide; extends: [combine, base#steps] -->\n# Guide\n\n## More\n\n- **R3** As [base#R1] says.\n  <!-- ail depends: base#R2 -->\n'
		expect(trace('R1', [{ path: repo, text }])).toMatchObject({
			dependents: [{ target: 'base#R1', line: 6, override: 'citation', mention: true, file: repo }],
		})
		expect(trace('R2', [{ path: repo, text }])).toMatchObject({
			dependents: [{ target: 'base#R2', line: 7, override: 'citation', file: repo }],
		})
		expect(trace('steps', [{ path: repo, text }])).toMatchObject({
			dependents: [{ target: 'base#steps', line: 1, override: 'citation' }],
		})
	})

	it('R17: a section that matches is a replacement, and an item of the list that names it a citation', () => {
		expect(trace('steps', [{ path: repo, text: override }])).toMatchObject({
			dependents: [
				{ target: 'ref:acme/guide#guide/steps', line: 1, override: 'citation' },
				{ target: 'Steps', line: 4, override: 'replacement' },
			],
		})
	})

	it('R17: under a section that replaces the whole one, a statement stands in for none', () => {
		const text = '<!-- ail 0.1 -->\n# Guide\n\n## Steps\n<!-- merge: replace -->\n\n- **R1** Run the unit tests.\n'
		expect(trace('R1', [{ path: repo, text }])).toMatchObject({ dependents: [] })
		expect(trace('steps', [{ path: repo, text }])).toMatchObject({ dependents: [{ override: 'replacement', line: 4 }] })
	})

	it('R15: a file that lists the traced one is an override, through a third named file too', () => {
		const top = '<!-- ail 0.1; extends: ref:strict/guide -->\n# Guide\n\n## Steps\n\n- **R1** Mine.\n'
		const middle = '<!-- ail 0.1; extends: ref:acme/guide -->\n# Guide\n'
		const both = [
			{ path: 'top/references/other.md', text: top },
			{ path: strict, text: middle },
		]
		expect(trace('R1', both)).toMatchObject({ dependents: [{ file: 'top/references/other.md', line: 6 }] })
		const byFrontMatter = '---\nextends: acme\nmetadata:\n  ail: "0.1"\n---\n# Guide\n\n## Steps\n\n- **R1** Mine.\n'
		expect(trace('R1', [{ path: strict, text: byFrontMatter }])).toMatchObject({ dependents: [{ file: strict }] })
	})

	it('R15: two files that do not show which applies above the other are no override, and the answer says so', () => {
		const text = '<!-- ail 0.1 -->\n# Guide\n\n## Steps\n\n- **R1** Mine.\n'
		expect(trace('R1', [{ path: strict, text }])).toMatchObject({ dependents: [], unclear: [strict] })
		// The list names a file that was not given, which may lead to the traced one.
		const listed = text.replace('0.1 -->', '0.1; extends: ref:strict/guide -->')
		expect(trace('R1', [{ path: repo, text: listed }])).toMatchObject({ dependents: [], unclear: [repo] })
		expect(trace('R1', [{ path: 'notes.md', text }])).not.toHaveProperty('unclear')
	})

	it('R15: the file below, and one that does not opt in, are no override', () => {
		const text = '<!-- ail 0.1 -->\n# Guide\n\n## Steps\n\n- **R1** Mine.\n'
		const plain = text.replace('<!-- ail 0.1 -->\n', '')
		expect(trace('R1', [{ path: repo, text: plain }])).toMatchObject({ dependents: [] })
		const up = traceInstructionIdAcross(text, repo, 'R1', [{ path: guide, text }], undefined, [], referenceOf)
		expect(up).toMatchObject({ dependents: [] })
		expect(up).not.toHaveProperty('unclear')
	})
})

describe('instruction-model/delete-across-files', () => {
	const others = [
		{
			path: repo,
			text: '<!-- ail 0.1 -->\n# Guide\n\n## Steps\n<!-- ail remove: #R2 -->\n\n- **R1** Mine.\n- **R3** See [ref:acme/guide#R9].\n',
		},
	]
	const remove = (
		address: string,
		by: typeof deleteInstructionIdAcross | typeof deleteInstructionTextAcross = deleteInstructionIdAcross,
	) => by(author, guide, address, others, undefined, [], referenceOf)

	it('R10, R24, R25, R26: a statement an override replaces, removes, or cites is not deleted, and each place is named', () => {
		expect(remove('R1')).toMatchObject({
			status: 'has-dependents',
			dependents: [{ file: repo, line: 7, override: 'replacement' }],
		})
		expect(remove('R2')).toMatchObject({ status: 'has-dependents', dependents: [{ line: 5, override: 'removal' }] })
		expect(remove('R9')).toMatchObject({ status: 'has-dependents', dependents: [{ line: 8, override: 'citation' }] })
	})

	it('R24: with its text, what an override says of anything under it counts too', () => {
		expect(remove('steps', deleteInstructionTextAcross)).toMatchObject({
			status: 'has-dependents',
			dependents: [
				{ line: 4, override: 'replacement' },
				{ line: 5, override: 'removal' },
				{ line: 7, override: 'replacement' },
			],
		})
	})

	it('R26: with its text, a citation of anything under it refuses too', () => {
		const text = '<!-- ail 0.1; imports.base: ref:acme/guide -->\n# Guide\n\n## More\n\n- **R3** See [base#R9].\n'
		expect(
			deleteInstructionTextAcross(author, guide, 'notes', [{ path: repo, text }], undefined, [], referenceOf),
		).toMatchObject({ status: 'has-dependents', dependents: [{ file: repo, line: 6, override: 'citation' }] })
	})

	it('R24: a deleted file that is an override itself is changed like any other', () => {
		const [own] = others
		expect(
			deleteInstructionTextAcross(
				own?.text as string,
				repo,
				'R1',
				[{ path: guide, text: author }],
				undefined,
				[],
				referenceOf,
			),
		).toMatchObject({ status: 'rewritten' })
	})
})

describe('a plain citation in an override (trace-across-files R18)', () => {
	const others = [{ path: repo, text: '<!-- ail 0.1 -->\n# Guide\n\n## More\n\n- **R9** As [#R2] says.\n' }]

	it('trace lists it, and delete refuses and names it', () => {
		const dependents = [{ target: '#R2', line: 6, override: 'citation', mention: true, file: repo }]
		expect(trace('R2', others)).toMatchObject({ dependents })
		for (const by of [deleteInstructionIdAcross, deleteInstructionTextAcross])
			expect(by(author, guide, 'R2', others, undefined, [], referenceOf)).toMatchObject({
				status: 'has-dependents',
				dependents,
			})
	})
})
