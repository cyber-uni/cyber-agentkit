import { describe, expect, it } from 'vitest'
import { combineBatchResults } from './test-batch-result.js'
import type { TestResult } from './test-result.js'

const result = (over: Partial<TestResult> & Pick<TestResult, 'at' | 'cases'>): TestResult => ({
	version: 1,
	skill: 'release-notes',
	verification: 'verification',
	runs: 3,
	threshold: 2,
	baseline: 'without the skill',
	trigger: [],
	criteria: [],
	notRun: [],
	...over,
})

describe('combineBatchResults (#638)', () => {
	it('keeps every case, and a criterion only a later batch tested', () => {
		const combined = combineBatchResults([
			result({
				at: '2026-12-13T00:00:00.000Z',
				cases: [{ case: 'trigger-1', status: 'pass', passed: 3, ran: 3 }],
				criteria: [{ id: 'C1', status: 'not-tested', reason: 'none of the cases named tests it' }],
				partial: { cases: ['trigger-1'] },
				cost: 0.1,
				durationMs: 10,
				totalRuns: 3,
				noPrevious: true,
			}),
			result({
				at: '2026-12-13T00:00:01.000Z',
				cases: [{ case: 'two-prs', status: 'pass', passed: 3, ran: 3 }],
				criteria: [{ id: 'C1', status: 'pass', passed: 3, ran: 3, baseline: { passed: 0, ran: 3 } }],
				partial: { cases: ['two-prs'] },
				cost: 0.2,
				durationMs: 20,
				totalRuns: 6,
				comparedWith: 'expected',
				changed: [],
			}),
		])
		expect(combined.cases.map((item) => item.case)).toEqual(['trigger-1', 'two-prs'])
		expect(combined.criteria).toEqual([
			{ id: 'C1', status: 'pass', passed: 3, ran: 3, baseline: { passed: 0, ran: 3 } },
		])
		expect(combined.partial?.cases).toEqual(['trigger-1', 'two-prs'])
		expect(combined.cost).toBe(0.3)
		expect(combined.durationMs).toBe(30)
		expect(combined.totalRuns).toBe(9)
		expect(combined.at).toBe('2026-12-13T00:00:01.000Z')
		expect(combined.comparedWith).toBe('expected')
		expect(combined.noPrevious).toBeUndefined()
	})

	it('decides one verdict over the cases every batch compared (#906)', () => {
		const batch = (at: string, ids: string[]) =>
			result({
				at,
				cases: [],
				comparedWith: 'expected',
				comparison: {
					cases: ids.map((id) => ({
						case: id,
						model: 'sonnet',
						from: { passed: 0, ran: 3 },
						to: { passed: 3, ran: 3 },
					})),
					verdicts: [],
				},
			})
		const combined = combineBatchResults([batch('1', ['a', 'b', 'c']), batch('2', ['d', 'e', 'f'])])
		expect(combined.comparison?.verdicts).toMatchObject([{ verdict: 'improved', compared: 6 }])
	})

	it('keeps the resume record of the batch a usage limit stopped, and the cases that finished before it', () => {
		const combined = combineBatchResults([
			result({
				at: '2026-12-13T00:00:00.000Z',
				cases: [{ case: 'trigger-1', status: 'pass', passed: 3, ran: 3 }],
				partial: { cases: ['trigger-1'] },
			}),
			result({
				at: '2026-12-13T00:00:01.000Z',
				cases: [{ case: 'trigger-4', status: 'not-run' }],
				partial: { cases: ['trigger-4'] },
				incomplete: {
					reason: 'limit reached',
					text: 'limit',
					left: [{ case: 'trigger-4', arm: 'skill', run: 3 }],
					options: { harness: 'claude-code', backend: 'promptfoo', cases: ['trigger-4'] },
					runs: '2026-12-13T00-00-01.000Z.runs.json',
				},
			}),
		])
		expect(combined.cases.map((item) => item.case)).toEqual(['trigger-1', 'trigger-4'])
		expect(combined.incomplete).toMatchObject({
			text: 'limit',
			runs: '2026-12-13T00-00-01.000Z.runs.json',
			options: { cases: ['trigger-4'] },
		})
	})

	it('merges what each batch records of its inputs, leaving none of it out (#878)', () => {
		const batch = (at: string, scope: string, edge: string) =>
			result({
				at,
				cases: [],
				inputs: {
					scopes: { [scope]: 'hash' },
					cases: {},
					bases: { [scope]: 'edges' },
					outside: { [scope]: 'outside' },
					states: { [scope]: { 'SKILL.md#a': 'draft' } },
					unresolvedEdges: ['shared', edge],
				},
			})
		const combined = combineBatchResults([
			batch('2026-12-13T00:00:00.000Z', 'write', 'one'),
			batch('2026-12-13T00:00:01.000Z', 'audit', 'two'),
		])
		expect(combined.inputs).toEqual({
			scopes: { write: 'hash', audit: 'hash' },
			cases: {},
			bases: { write: 'edges', audit: 'edges' },
			outside: { write: 'outside', audit: 'outside' },
			states: { write: { 'SKILL.md#a': 'draft' }, audit: { 'SKILL.md#a': 'draft' } },
			unresolvedEdges: ['one', 'shared', 'two'],
		})
	})
})
