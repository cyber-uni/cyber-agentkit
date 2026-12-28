import { describe, expect, it } from 'vitest'
import { checkInstructionFile } from './check-instruction-file.js'
import { formatInstructionFile } from './format-instruction-file.js'
import { sealInstructionSection, sealInstructionStatement } from './statement-records.js'

const path = 'AGENTS.md'

/** Sealed by the published cyber-agentkit 3.2.0 (`instruction seal --yes` on `testing`, `S1`, and `notes`), unedited. */
const sealedBy320 = `<!-- ail 1.0 -->

# Rules

## Testing

<!-- ail seal: 79b23b39 -->

(approved)

Keep every test small.

- Name files \`*.test.ts\`.
- **R2** (derived) Run them with vitest.
  <!-- ail from: package.json -->

### Coverage

Cover each branch.

## **S1** Export

<!-- ail from: owner 2026-12-23; seal: 16e791e9 -->

(decided)

Export is CSV.

## Notes

<!-- ail seal: e728ec8d -->

(accepted)

Rows are newest first.
`

const answers = (text: string) => {
	const answer = checkInstructionFile(text, path)
	if (!answer.optedIn) throw new Error('not opted in')
	return [...answer.failing, ...answer.warnings].map((one) => `${one.severity} ${one.code} ${one.line}`)
}
/** What 3.2.0 said of the file, and the warning of its version, which later became an alias. */
const said = ['warning deprecated-version 1', 'warning unrecorded-source 5', 'warning unrecorded-source 29']

describe('a section seal written by 3.2.0', () => {
	it('checks, renews, and formats as it did', () => {
		expect(answers(sealedBy320)).toEqual(said)
		for (const id of ['testing', 'S1', 'notes'])
			expect(sealInstructionSection(sealedBy320, path, id).status, id).toBe('unchanged')
		// 3.2.0 refused to format the file, as it did any comment with `from` before `seal`; it now reorders that one.
		const formatted = formatInstructionFile(sealedBy320, path)
		if (formatted.status !== 'formatted') throw new Error(formatted.status)
		expect(formatted.text).toBe(
			sealedBy320.replace('from: owner 2026-12-23; seal: 16e791e9', 'seal: 16e791e9; from: owner 2026-12-23'),
		)
		expect(answers(formatted.text)).toEqual(said)
	})

	it('breaks on the same edits, and on no others', () => {
		for (const [was, now] of [
			['Keep every test small.', 'Keep tests small.'],
			['Cover each branch.', 'Cover most branches.'],
			['Export is CSV.', 'Export is JSON.'],
			['newest first', 'oldest first'],
		] as const)
			expect(
				answers(sealedBy320.replace(was, now)).filter((one) => one.includes('broken-seal')),
				now,
			).toHaveLength(1)
		for (const [was, now] of [
			['(approved)', '(decided)'],
			['owner 2026-12-23', 'me'],
			['Run them with vitest.', 'Run them with jest.'],
		] as const)
			expect(answers(sealedBy320.replace(was, now)).join(), now).not.toContain('broken-seal')
	})

	it('stays whole when a statement under it is sealed', () => {
		const answer = sealInstructionStatement(sealedBy320, path, 'R2')
		if (answer.status !== 'rewritten') throw new Error(answer.status)
		expect(answers(answer.text).join()).not.toContain('broken-seal')
	})
})
