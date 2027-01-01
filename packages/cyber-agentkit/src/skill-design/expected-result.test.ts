import { describe, expect, it } from 'vitest'
import { evalReport, reportMarkdown } from './eval-report.js'
import {
	carryEntries,
	type EvalSet,
	type ExpectedFile,
	entryIsStale,
	expectedView,
	finishedCases,
	fromLegacy,
	mergeEntries,
	noWorseThanEntry,
	recordedCosts,
} from './expected-result.js'
import type { CaseStatus, TestResult } from './test-result.js'

const evalSet: EvalSet = {
	cases: [
		{ id: 'fire-1', kind: 'trigger', scope: 'trigger', criteria: [] },
		{ id: 'one-pr', kind: 'outcome', scope: 'root', criteria: ['C1', 'C2'] },
		{ id: 'two-prs', kind: 'outcome', scope: 'root', criteria: ['C1'] },
	],
}
const inputs = {
	scopes: { trigger: 'sha256:t', root: 'sha256:r' },
	cases: { 'fire-1': 'sha256:f', 'one-pr': 'sha256:o', 'two-prs': 'sha256:p' },
}
const outcome = (id: string, status: CaseStatus['status'], c1: number, c2?: number): CaseStatus => ({
	case: id,
	status,
	passed: Math.min(c1, c2 ?? c1),
	ran: 3,
	criteria: {
		C1: { status: c1 >= 2 ? 'pass' : 'fail', passed: c1, ran: 3, baseline: { passed: 0, ran: 3 } },
		...(c2 === undefined
			? {}
			: { C2: { status: c2 >= 2 ? 'pass' : 'fail', passed: c2, ran: 3, baseline: { passed: 1, ran: 3 } } }),
	},
})
/** A run of the given cases, at `at`. */
const run = (at: string, cases: CaseStatus[], extra: Partial<TestResult> = {}): TestResult => ({
	version: 1,
	skill: 'release-notes',
	at,
	verification: 'v',
	model: 'mid-model',
	runs: 3,
	threshold: 2,
	baseline: 'without the skill',
	trigger: cases.some((c) => c.case === 'fire-1')
		? [{ case: 'fire-1', prompt: 'write release notes', expect: 'fire', fired: 3, ran: 3, status: 'pass' }]
		: [],
	criteria: [
		{ id: 'C1', status: 'pass' },
		{ id: 'C2', status: 'pass' },
	],
	cases,
	notRun: [],
	inputs,
	...extra,
})

describe('the per-case expected result (R181)', () => {
	it('keeps one entry per case: its result per criterion, the model, when, and the hashes it was recorded against', () => {
		const { file, written } = mergeEntries(
			undefined,
			run('2026-11-20T00:00:00.000Z', [
				{ case: 'fire-1', status: 'pass', passed: 3, ran: 3 },
				outcome('one-pr', 'pass', 3, 3),
			]),
			['fire-1', 'one-pr'],
			evalSet,
		)
		expect(written).toEqual(['fire-1', 'one-pr'])
		expect(file.entries['one-pr']).toEqual({
			scope: 'root',
			status: 'pass',
			passed: 3,
			ran: 3,
			criteria: {
				C1: { status: 'pass', passed: 3, ran: 3, baseline: { passed: 0, ran: 3 } },
				C2: { status: 'pass', passed: 3, ran: 3, baseline: { passed: 1, ran: 3 } },
			},
			model: 'mid-model',
			at: '2026-11-20T00:00:00.000Z',
			hashes: { case: 'sha256:o', scope: 'sha256:r' },
		})
		expect(file.entries['fire-1']).toMatchObject({
			scope: 'trigger',
			prompt: 'write release notes',
			hashes: { case: 'sha256:f', scope: 'sha256:t' },
		})
	})

	it('writes only the cases named and leaves every other entry as it was, and drops a case no longer in the evals', () => {
		const first = mergeEntries(
			undefined,
			run('2026-11-20T00:00:00.000Z', [outcome('one-pr', 'pass', 3, 3), outcome('two-prs', 'pass', 3)]),
			['one-pr', 'two-prs'],
			evalSet,
		).file
		const second = mergeEntries(
			first,
			run('2026-11-21T00:00:00.000Z', [outcome('two-prs', 'fail', 0)], { partial: { cases: ['two-prs'] } }),
			['two-prs'],
			evalSet,
		)
		expect(second.replaced).toEqual(['two-prs'])
		expect(second.file.entries['one-pr']).toEqual(first.entries['one-pr'])
		expect(second.file.entries['two-prs']).toMatchObject({ status: 'fail', at: '2026-11-21T00:00:00.000Z' })
		const gone = mergeEntries(second.file, run('2026-11-22T00:00:00.000Z', []), [], {
			cases: evalSet.cases.filter((c) => c.id !== 'one-pr'),
		})
		expect(gone.dropped).toEqual(['one-pr'])
		expect(Object.keys(gone.file.entries)).toEqual(['two-prs'])
	})

	const priced = (id: string, status: CaseStatus['status'], c1: number, total: number, durationMs?: number) => ({
		...outcome(id, status, c1),
		cost: {
			skill: { runs: 3, total, max: total / 2, ...(durationMs ? { durationMs } : {}) },
			baseline: { runs: 3, total: total / 3, max: total / 6 },
		},
	})

	it("gives a whole run's cost, run count, and duration when every entry comes from it (#552)", () => {
		const whole = mergeEntries(
			undefined,
			run('2026-11-20T00:00:00.000Z', [priced('one-pr', 'pass', 3, 0.9), priced('two-prs', 'pass', 3, 0.6)], {
				cost: 2,
				totalRuns: 12,
				durationMs: 60_000,
			}),
			['one-pr', 'two-prs'],
			evalSet,
		).file
		expect(whole).toMatchObject({ cost: 2, totalRuns: 12, durationMs: 60_000 })
		expect(whole).not.toHaveProperty('totalsFrom')
	})

	it('sums the header over the entries after a --case run, and names the runs it comes from (#552)', () => {
		const whole = mergeEntries(
			undefined,
			run('2026-11-20T00:00:00.000Z', [priced('one-pr', 'pass', 3, 0.9), priced('two-prs', 'pass', 3, 0.6)], {
				cost: 2,
				totalRuns: 12,
				durationMs: 60_000,
			}),
			['one-pr', 'two-prs'],
			evalSet,
		).file
		const partial = mergeEntries(
			whole,
			run('2026-11-21T00:00:00.000Z', [priced('two-prs', 'pass', 3, 0.3)], {
				cost: 0.4,
				totalRuns: 6,
				durationMs: 20_000,
				partial: { cases: ['two-prs'] },
			}),
			['two-prs'],
			evalSet,
		).file
		// one-pr: 0.9 + 0.3 over 6 runs; two-prs: 0.3 + 0.1 over 6 runs.
		expect(partial).toMatchObject({
			cost: 1.6,
			totalRuns: 12,
			totalsFrom: { runs: ['2026-11-20T00:00:00.000Z', '2026-11-21T00:00:00.000Z'], entries: 2 },
			at: '2026-11-21T00:00:00.000Z',
		})
		expect(partial).not.toHaveProperty('durationMs')
	})

	it('sums the header over the entries when one reused an earlier baseline, and names that result too (#551, #552)', () => {
		const reused = {
			...priced('one-pr', 'pass', 3, 0.9),
			baselineReused: { at: '2026-11-19T00:00:00.000Z', runs: 3 },
		}
		const file = mergeEntries(
			undefined,
			run('2026-11-20T00:00:00.000Z', [reused, priced('two-prs', 'pass', 3, 0.6)], {
				cost: 1.7,
				totalRuns: 9,
				durationMs: 60_000,
			}),
			['one-pr', 'two-prs'],
			evalSet,
		).file
		expect(file.entries['one-pr']?.baselineAt).toBe('2026-11-19T00:00:00.000Z')
		// one-pr: 0.9 + 0.3 (its baseline from 11-19) over 6 runs; two-prs: 0.6 + 0.2 over 6 runs
		expect(file).toMatchObject({
			cost: 2,
			totalRuns: 12,
			totalsFrom: { runs: ['2026-11-19T00:00:00.000Z', '2026-11-20T00:00:00.000Z'], entries: 2 },
		})
		expect(file).not.toHaveProperty('durationMs')
	})

	it('sums the header over the entries a run stopped at the usage limit wrote, not over its planned runs (#552)', () => {
		const stopped = mergeEntries(
			undefined,
			run(
				'2026-11-21T00:00:00.000Z',
				[priced('one-pr', 'pass', 3, 0.9), { case: 'two-prs', status: 'fail', passed: 0, ran: 1 }],
				{
					cost: 1.5,
					totalRuns: 12,
					durationMs: 30_000,
					incomplete: { reason: 'limit reached', text: 'limit', left: [{ case: 'two-prs', arm: 'skill', run: 2 }] },
				},
			),
			['one-pr'],
			evalSet,
		).file
		expect(stopped).toMatchObject({
			cost: 1.2,
			totalRuns: 6,
			totalsFrom: { runs: ['2026-11-21T00:00:00.000Z'], entries: 1 },
		})
		expect(stopped).not.toHaveProperty('durationMs')
	})

	it('drops a stale header when no entry records a cost to sum (#552)', () => {
		const old: ExpectedFile = {
			version: 2,
			skill: 'release-notes',
			at: '2026-11-20T00:00:00.000Z',
			verification: 'v',
			runs: 3,
			threshold: 2,
			baseline: 'without the skill',
			cost: 22.9,
			totalRuns: 246,
			durationMs: 915_444,
			criteria: ['C1', 'C2'],
			entries: { 'one-pr': { scope: 'root', status: 'pass', passed: 3, ran: 3, at: '2026-11-20T00:00:00.000Z' } },
		}
		expect(expectedView(old)).toMatchObject({ cost: 22.9, totalRuns: 246 })
		const partial = mergeEntries(
			old,
			run('2026-11-21T00:00:00.000Z', [outcome('two-prs', 'pass', 3)], { cost: 0.2, partial: { cases: ['two-prs'] } }),
			['two-prs'],
			evalSet,
		).file
		for (const key of ['cost', 'totalRuns', 'durationMs', 'totalsFrom']) expect(partial).not.toHaveProperty(key)
	})

	it('finishes no case with a run at the usage limit, nor one not run or not tested (R162)', () => {
		const result = run('2026-11-20T00:00:00.000Z', [
			outcome('one-pr', 'pass', 3, 3),
			outcome('two-prs', 'pass', 2),
			{ case: 'fire-1', status: 'not-run' },
		])
		result.incomplete = { reason: 'limit reached', text: 'x', left: [{ case: 'two-prs', arm: 'baseline', run: 3 }] }
		expect(finishedCases(result)).toEqual(['one-pr'])
	})
})

describe('a criterion computed from the entries (R182)', () => {
	const file = (): ExpectedFile => {
		const first = mergeEntries(
			undefined,
			run('2026-11-20T00:00:00.000Z', [outcome('one-pr', 'pass', 3, 3)]),
			['one-pr'],
			evalSet,
		).file
		return mergeEntries(first, run('2026-11-21T00:00:00.000Z', [outcome('two-prs', 'fail', 1)]), ['two-prs'], evalSet)
			.file
	}

	it('sums the runs of the cases that test it, fails when one fails, and gives the oldest date when they differ', () => {
		const view = expectedView(file()) as TestResult
		expect(view.criteria).toEqual([
			{
				id: 'C1',
				status: 'fail',
				passed: 4,
				ran: 6,
				baseline: { passed: 0, ran: 6 },
				recorded: '2026-11-20T00:00:00.000Z',
			},
			{ id: 'C2', status: 'pass', passed: 3, ran: 3, baseline: { passed: 1, ran: 3 } },
		])
		expect(view.at).toBe('2026-11-21T00:00:00.000Z')
		expect(view.cases.map((c) => [c.case, c.at])).toEqual([
			['one-pr', '2026-11-20T00:00:00.000Z'],
			['two-prs', '2026-11-21T00:00:00.000Z'],
		])
	})

	it('reports a criterion no entry tests as not tested, with the reason the last whole run gave', () => {
		const only = mergeEntries(
			undefined,
			run('2026-11-20T00:00:00.000Z', [outcome('two-prs', 'pass', 3)], {
				criteria: [
					{ id: 'C1', status: 'pass' },
					{ id: 'C2', status: 'not-tested', reason: 'it has no rubric' },
				],
			}),
			['two-prs'],
			evalSet,
		).file
		expect((expectedView(only) as TestResult).criteria[1]).toEqual({
			id: 'C2',
			status: 'not-tested',
			reason: 'it has no rubric',
		})
	})

	it('dates the report from its oldest entry to its newest', () => {
		const out = reportMarkdown(evalReport('release-notes', expectedView(file())))
		expect(out).toContain('Tested 2026-11-20 to 2026-11-21:')
		expect(out).toContain('oldest entry 2026-11-20T00:00:00.000Z')
	})
})

describe('carrying entries forward (R183)', () => {
	const file = () =>
		mergeEntries(
			undefined,
			run('2026-11-20T00:00:00.000Z', [outcome('one-pr', 'pass', 3, 3), outcome('two-prs', 'pass', 3)]),
			['one-pr', 'two-prs'],
			evalSet,
		).file
	const now = { ...inputs, scopes: { ...inputs.scopes, root: 'sha256:r2' } }
	const carried = { reason: 'fixed a typo', at: '2026-11-22T00:00:00.000Z' }

	it('takes the current hashes, keeps the result and the date, and marks it carried with the reason', () => {
		const out = carryEntries(file(), ['two-prs'], now, carried)
		expect(out.carried).toEqual(['two-prs'])
		expect(out.file.entries['two-prs']).toMatchObject({
			status: 'pass',
			at: '2026-11-20T00:00:00.000Z',
			hashes: { case: 'sha256:p', scope: 'sha256:r2' },
			carried,
		})
		expect(out.file.entries['one-pr']).toEqual(file().entries['one-pr'])
	})

	it('names a case with no entry instead of carrying it', () => {
		expect(carryEntries(file(), ['fire-1'], now, carried).missing).toEqual(['fire-1'])
	})

	it('shows a carried entry as carried in the report, never as a pass from a run', () => {
		const view = expectedView(carryEntries(file(), ['two-prs'], now, carried).file)
		expect(view?.criteria.find((c) => c.id === 'C1')).toMatchObject({ carried: true })
		const report = evalReport('release-notes', view)
		expect(report.cases?.find((c) => c.case === 'two-prs')?.result).toBe('pass; carried, not run (fixed a typo)')
		expect(report.cases?.find((c) => c.case === 'one-pr')?.result).toBe('pass')
		expect(report.criteria?.find((c) => c.id === 'C1')?.result).toContain('carried, not run')
	})
})

describe('a version 1 expected result (R185)', () => {
	const old: TestResult = {
		...run('2026-11-01T00:00:00.000Z', [
			{ case: 'fire-1', status: 'pass', passed: 3, ran: 3 },
			{ case: 'one-pr', status: 'fail', passed: 1, ran: 3 },
			{ case: 'two-prs', status: 'pass', passed: 3, ran: 3 },
		]),
		criteria: [
			{
				id: 'C1',
				status: 'fail',
				passed: 4,
				ran: 6,
				failures: [{ case: 'one-pr', run: 1, output: 'x' }],
			},
			{ id: 'C2', status: 'pass', passed: 3, ran: 3, baseline: { passed: 0, ran: 3 } },
		],
	}
	delete old.inputs

	it('is read as it is', () => {
		expect(expectedView(old)).toBe(old)
	})

	it('becomes entries with no hashes, keeping the counts of a criterion only one case tests', () => {
		const file = fromLegacy(old, evalSet)
		expect(Object.keys(file.entries)).toEqual(['fire-1', 'one-pr', 'two-prs'])
		expect(file.entries['one-pr']).toMatchObject({
			status: 'fail',
			at: old.at,
			criteria: { C1: { status: 'fail' }, C2: { status: 'pass', passed: 3, ran: 3 } },
		})
		expect(file.entries['one-pr']?.criteria?.['C1']).not.toHaveProperty('passed')
		expect(file.entries['two-prs']).toMatchObject({ criteria: { C1: { status: 'pass' } } })
		expect(file.entries['two-prs']).not.toHaveProperty('hashes')
	})
})

describe('what a case cost (#394)', () => {
	it("records each case's cost in its entry, and reads it back for the next cap and estimate", () => {
		const cost = { skill: { runs: 3, total: 0.9, max: 0.4 }, baseline: { runs: 3, total: 0.3, max: 0.2 } }
		const { file } = mergeEntries(
			undefined,
			run('2026-01-01T00:00:00Z', [{ ...outcome('one-pr', 'pass', 3, 3), cost }, outcome('two-prs', 'pass', 3)]),
			['one-pr', 'two-prs'],
			evalSet,
		)
		expect(file.entries['one-pr']?.cost).toEqual(cost)
		expect(file.entries['two-prs']).not.toHaveProperty('cost')
		expect(recordedCosts(file)).toEqual({ 'one-pr': cost })
		expect(expectedView(file)?.cases.find((item) => item.case === 'one-pr')?.cost).toEqual(cost)
		expect(recordedCosts(undefined)).toEqual({})
	})
})

describe('a stale entry a rerun is no worse than (#458)', () => {
	const stored = (cases: CaseStatus[]) =>
		mergeEntries(
			undefined,
			run('2026-11-20T00:00:00.000Z', cases),
			cases.map((c) => c.case),
			evalSet,
		).file.entries
	const later = { ...inputs, scopes: { ...inputs.scopes, root: 'sha256:r2' } }

	it('is stale when its scope or own definition changed, or it records no hashes, and not when the run hashed nothing', () => {
		const entry = stored([outcome('one-pr', 'pass', 3, 3)])['one-pr']!
		const now = (extra: Partial<TestResult>) =>
			run('2026-11-21T00:00:00.000Z', [outcome('one-pr', 'pass', 3, 3)], extra)
		expect(entryIsStale(now({}), 'one-pr', entry)).toBe(false)
		expect(entryIsStale(now({ inputs: later }), 'one-pr', entry)).toBe(true)
		expect(
			entryIsStale(now({ inputs: { ...inputs, cases: { ...inputs.cases, 'one-pr': 'sha256:o2' } } }), 'one-pr', entry),
		).toBe(true)
		const { hashes: _hashes, ...unhashed } = entry
		expect(entryIsStale(now({}), 'one-pr', unhashed)).toBe(true)
		const { inputs: _inputs, ...noInputs } = now({})
		expect(entryIsStale(noInputs, 'one-pr', entry)).toBe(false)
	})

	it('is no worse when the case passes and each criterion keeps or raises its rate', () => {
		const entry = stored([outcome('one-pr', 'pass', 2, 3)])['one-pr']!
		const now = (item: CaseStatus) => run('2026-11-21T00:00:00.000Z', [item], { inputs: later })
		expect(noWorseThanEntry(now(outcome('one-pr', 'pass', 3, 3)), 'one-pr', entry)).toBe(true)
		expect(noWorseThanEntry(now(outcome('one-pr', 'pass', 2, 3)), 'one-pr', entry)).toBe(true)
		// C2 drops from 3/3 to 2/3: still a pass, but worse
		expect(noWorseThanEntry(now(outcome('one-pr', 'pass', 2, 2)), 'one-pr', entry)).toBe(false)
		expect(noWorseThanEntry(now(outcome('one-pr', 'fail', 3, 3)), 'one-pr', entry)).toBe(false)
	})

	it('is not no worse when a criterion or a count is missing on either side', () => {
		const entry = stored([outcome('one-pr', 'pass', 3, 3)])['one-pr']!
		const now = (item: CaseStatus) => run('2026-11-21T00:00:00.000Z', [item], { inputs: later })
		// C2 is no longer tested by the run
		expect(noWorseThanEntry(now(outcome('one-pr', 'pass', 3)), 'one-pr', entry)).toBe(false)
		const legacy = { ...entry, criteria: { C1: { status: 'pass' as const }, C2: { status: 'pass' as const } } }
		expect(noWorseThanEntry(now(outcome('one-pr', 'pass', 3, 3)), 'one-pr', legacy)).toBe(false)
	})

	it('compares a trigger case by its own rate', () => {
		const entry = stored([{ case: 'fire-1', status: 'pass', passed: 3, ran: 3 }])['fire-1']!
		const now = (passed: number) =>
			run('2026-11-21T00:00:00.000Z', [{ case: 'fire-1', status: 'pass', passed, ran: 3 }], { inputs: later })
		expect(noWorseThanEntry(now(3), 'fire-1', entry)).toBe(true)
		expect(noWorseThanEntry(now(2), 'fire-1', entry)).toBe(false)
	})
})

describe('the states a result ran with (D14)', () => {
	const stated = (state: string) => ({ ...inputs, states: { root: { 'SKILL.md#Style': state } } })
	const recorded = () =>
		mergeEntries(
			undefined,
			run('2026-11-20T00:00:00.000Z', [outcome('one-pr', 'pass', 3, 3)], { inputs: stated('assumed') }),
			['one-pr'],
			evalSet,
		).file

	it('keeps them in the entry of each case', () => {
		expect(recorded().entries['one-pr']?.hashes?.states).toEqual({ 'SKILL.md#Style': 'assumed' })
	})

	it('takes the states of now for an entry carried forward', () => {
		const { file } = carryEntries(recorded(), ['one-pr'], stated('decided'), {
			reason: 'r',
			at: '2026-11-21T00:00:00.000Z',
		})
		expect(file.entries['one-pr']?.hashes?.states).toEqual({ 'SKILL.md#Style': 'decided' })
	})
})
