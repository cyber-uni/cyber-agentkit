import { describe, expect, it } from 'vitest'
import { type Category, defaultWeights } from './category-score.js'
import {
	loadBearingIds,
	orderCases,
	orderPlan,
	sameRunConfiguration,
	sampleLighterPhases,
	stabilityOf,
	unmarkedGateFailure,
} from './test-phases.js'
import type { PlannedCase } from './test-plan.js'
import type { TestResult } from './test-result.js'

const weights = defaultWeights

const outcome = (
	id: string,
	extra: Partial<PlannedCase> & { category?: Category; namedCriteria?: string[] } = {},
): PlannedCase => ({
	id,
	kind: 'outcome',
	prompt: id,
	rubrics: {},
	judged: {},
	category: extra.category ?? 'acceptance',
	...extra,
})

const trigger = (id: string, expect: 'fire' | 'skip', category: Category = 'trigger'): PlannedCase => ({
	id,
	kind: 'trigger',
	prompt: id,
	expect,
	category,
	rubrics: {},
	judged: {},
})

const saved = (
	at: string,
	cases: { case: string; passed: number; ran?: number }[],
	extra: Partial<TestResult> = {},
): TestResult =>
	({
		version: 1,
		skill: 's',
		at,
		verification: 'v',
		runs: 3,
		threshold: 2,
		baseline: 'without the skill',
		model: 'sonnet',
		trigger: [],
		criteria: [],
		cases: cases.map((item) => ({
			case: item.case,
			status: item.passed >= 2 ? 'pass' : 'fail',
			passed: item.passed,
			ran: item.ran ?? 3,
		})),
		notRun: [],
		inputs: { scopes: {}, cases: {}, reported: { harness: 'claude-code' } },
		...extra,
	}) as TestResult

describe('loadBearingIds (#639)', () => {
	it('is empty until a case names the criteria it informs', () => {
		expect(loadBearingIds([outcome('a'), outcome('b')], ['C1', 'C2'])).toEqual(new Set())
	})

	it('ranks the sole scheduled case for a named criterion as load-bearing', () => {
		expect(
			loadBearingIds(
				[outcome('only-c1', { namedCriteria: ['C1'] }), outcome('both', { namedCriteria: ['C1', 'C2'] })],
				['C1', 'C2'],
			),
		).toEqual(new Set(['both']))
	})

	it('is empty when a case that omits criteria covers every criterion', () => {
		expect(loadBearingIds([outcome('named', { namedCriteria: ['C1'] }), outcome('all')], ['C1', 'C2'])).toEqual(
			new Set(),
		)
	})
})

describe('stabilityOf (#639)', () => {
	const history = [
		saved('a', [{ case: 'c', passed: 3 }]),
		saved('b', [{ case: 'c', passed: 3 }]),
		saved('c', [{ case: 'c', passed: 3 }]),
	]
	it('is always passing on three matching passes', () => {
		expect(stabilityOf('c', history, 'claude-code', 'sonnet')).toBe('always passing')
	})
	it('is thin when matching results are fewer than three, including another configuration', () => {
		expect(stabilityOf('c', history.slice(0, 2), 'claude-code', 'sonnet')).toBe('thin')
		const other = saved('d', [{ case: 'c', passed: 0 }], {
			model: 'opus',
			inputs: { scopes: {}, cases: {}, reported: { harness: 'claude-code' } },
		})
		expect(stabilityOf('c', [...history.slice(0, 2), other], 'claude-code', 'sonnet')).toBe('thin')
		expect(sameRunConfiguration(other, 'claude-code', 'sonnet')).toBe(false)
	})
	it('is mixed when some matching points pass and some fail', () => {
		const mixed = [
			saved('a', [{ case: 'c', passed: 3 }]),
			saved('b', [{ case: 'c', passed: 0 }]),
			saved('c', [{ case: 'c', passed: 3 }]),
		]
		expect(stabilityOf('c', mixed, 'claude-code', 'sonnet')).toBe('mixed')
	})
})

describe('orderCases (#639)', () => {
	const options = { weights, history: [] as TestResult[], harness: 'claude-code', model: 'sonnet' }

	it('runs corpus and acceptance before trigger, unit, and edge', () => {
		const ordered = orderCases(
			[trigger('t', 'fire'), outcome('u', { category: 'unit' }), outcome('a'), outcome('c', { category: 'corpus' })],
			[],
			options,
		)
		expect(ordered.map((item) => item.id)).toEqual(['c', 'a', 't', 'u'])
	})

	it('runs a load-bearing case before a corroborating one, then corpus before acceptance', () => {
		const ordered = orderCases(
			[
				outcome('repeat-c1', { namedCriteria: ['C1'] }),
				outcome('corpus-c1', { category: 'corpus', namedCriteria: ['C1'] }),
				outcome('only-c2', { namedCriteria: ['C2'] }),
			],
			['C1', 'C2'],
			options,
		)
		expect(ordered.map((item) => item.id)).toEqual(['only-c2', 'corpus-c1', 'repeat-c1'])
	})

	it('runs a stable history before a thin one, then mixed, and fire before skip', () => {
		const history = [
			saved('a', [
				{ case: 'stable', passed: 3 },
				{ case: 'flaky', passed: 3 },
			]),
			saved('b', [
				{ case: 'stable', passed: 3 },
				{ case: 'flaky', passed: 0 },
			]),
			saved('c', [
				{ case: 'stable', passed: 3 },
				{ case: 'flaky', passed: 3 },
			]),
		]
		const ordered = orderCases(
			[trigger('skip-1', 'skip'), trigger('fire-1', 'fire'), trigger('flaky', 'fire'), trigger('stable', 'fire')],
			[],
			{ ...options, history },
		)
		expect(ordered.map((item) => item.id)).toEqual(['stable', 'fire-1', 'skip-1', 'flaky'])
	})

	it("keeps a partial plan's only list in that run order", () => {
		const ordered = orderPlan(
			{
				runs: 3,
				threshold: 2,
				timeout: 300,
				concurrency: 1,
				only: ['t', 'a'],
				cases: [trigger('t', 'fire'), outcome('a')],
				criteria: [],
				notTested: [],
				notRun: [],
			},
			options,
		)
		expect(ordered.cases.map((item) => item.id)).toEqual(['a', 't'])
		expect(ordered.only).toEqual(['a', 't'])
	})
})

describe('sampleLighterPhases (#640)', () => {
	const price = (item: PlannedCase) => ({ runs: item.kind === 'outcome' ? 6 : 3, estimate: 1 })

	it('keeps the weight-5 phase whole, even when it is over the ceiling', () => {
		const sampled = sampleLighterPhases(
			[
				outcome('h1', { category: 'corpus' }),
				outcome('h2'),
				trigger('t1', 'fire'),
				trigger('t2', 'fire'),
				trigger('t3', 'fire'),
			],
			[],
			{ weights, ceiling: { runs: 6, cost: 100 }, price },
		)
		expect(sampled.cases.map((item) => item.id)).toEqual(['h1', 'h2', 't1', 't2'])
		expect(sampled.sampled).toEqual(['t1', 't2'])
	})

	it('runs every load-bearing case in a lighter phase, then a budget prefix of the rest', () => {
		const sampled = sampleLighterPhases(
			[
				outcome('heavy', { namedCriteria: ['C1'] }),
				outcome('only-c2', { category: 'unit', namedCriteria: ['C2'] }),
				outcome('repeat-c1', { category: 'unit', namedCriteria: ['C1'] }),
				outcome('repeat-c1-b', { category: 'unit', namedCriteria: ['C1'] }),
			],
			['C1', 'C2'],
			{ weights, ceiling: { runs: 12, cost: 100 }, price },
		)
		expect(sampled.cases.map((item) => item.id)).toEqual(['heavy', 'only-c2', 'repeat-c1'])
		expect(sampled.sampled).toEqual(['only-c2', 'repeat-c1'])
	})

	it('takes a prefix of the lighter-phase order, not a later case that would fit after a skip', () => {
		const sampled = sampleLighterPhases(
			[outcome('heavy'), trigger('t1', 'fire'), trigger('t2', 'fire'), trigger('t3', 'fire')],
			[],
			{
				weights,
				ceiling: { runs: 9, cost: 100 },
				price: (item) => ({ runs: item.id === 't2' ? 12 : item.kind === 'outcome' ? 6 : 3, estimate: 1 }),
			},
		)
		expect(sampled.cases.map((item) => item.id)).toEqual(['heavy', 't1'])
		expect(sampled.sampled).toEqual(['t1'])
	})

	it('runs a lighter phase whole when the budget covers it, and samples nothing', () => {
		const sampled = sampleLighterPhases([outcome('heavy'), trigger('t1', 'fire'), trigger('t2', 'fire')], [], {
			weights,
			ceiling: { runs: 100, cost: 100 },
			price,
		})
		expect(sampled.cases.map((item) => item.id)).toEqual(['heavy', 't1', 't2'])
		expect(sampled.sampled).toEqual([])
	})

	it('still runs every load-bearing case when they exceed the ceiling', () => {
		const sampled = sampleLighterPhases(
			[
				outcome('heavy', { namedCriteria: ['C1'] }),
				outcome('only-c2', { category: 'unit', namedCriteria: ['C2'] }),
				outcome('repeat', { category: 'unit', namedCriteria: ['C1'] }),
			],
			['C1', 'C2'],
			{ weights, ceiling: { runs: 3, cost: 100 }, price },
		)
		expect(sampled.cases.map((item) => item.id)).toEqual(['heavy', 'only-c2'])
		expect(sampled.sampled).toEqual(['only-c2'])
	})
})

describe('unmarkedGateFailure (#639)', () => {
	const cases = [outcome('heavy', { category: 'corpus' }), trigger('light', 'fire')]
	it('is true for an unmarked fail in the weight-5 phase', () => {
		expect(unmarkedGateFailure({ cases: [{ case: 'heavy', status: 'fail' }] } as TestResult, cases, weights)).toBe(true)
	})
	it('is false for a lighter-phase fail or a known failure', () => {
		expect(unmarkedGateFailure({ cases: [{ case: 'light', status: 'fail' }] } as TestResult, cases, weights)).toBe(
			false,
		)
		expect(
			unmarkedGateFailure({ cases: [{ case: 'heavy', status: 'known-failure' }] } as TestResult, cases, weights),
		).toBe(false)
	})
})
