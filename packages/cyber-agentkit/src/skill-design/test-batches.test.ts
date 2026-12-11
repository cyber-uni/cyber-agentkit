import { describe, expect, it } from 'vitest'
import { splitIntoBatches } from './test-batches.js'
import type { PlannedCase, TestPlan } from './test-plan.js'

const planOf = (...ids: string[]): TestPlan =>
	({
		runs: 3,
		threshold: 2,
		timeout: 300,
		concurrency: 4,
		cases: ids.map((id) => ({ id, kind: 'outcome', prompt: 'x', rubrics: {}, judged: {} }) satisfies PlannedCase),
		criteria: [],
		notTested: [],
		notRun: [],
	}) as TestPlan

/** Every case costs 6 runs and $1. */
const price = () => ({ runs: 6, estimate: 1 })

describe('splitIntoBatches (#620)', () => {
	it('puts whole cases in each batch, within the run ceiling', () => {
		const { batches } = splitIntoBatches(planOf('a', 'b', 'c', 'd', 'e'), {
			ceiling: { runs: 12, cost: 100 },
			scopeOf: {},
			price,
		})
		expect(batches.map((batch) => batch.cases)).toEqual([['a', 'b'], ['c', 'd'], ['e']])
		expect(batches.map((batch) => batch.runs)).toEqual([12, 12, 6])
	})

	it('holds each batch to the cost ceiling, and bounds by runs alone when no cost is known', () => {
		const costly = splitIntoBatches(planOf('a', 'b', 'c'), {
			ceiling: { runs: 100, cost: 2 },
			scopeOf: {},
			price: () => ({ runs: 6, estimate: 1.5 }),
		})
		expect(costly.batches.map((batch) => batch.cases)).toEqual([['a'], ['b'], ['c']])
		const unknown = splitIntoBatches(planOf('a', 'b', 'c'), {
			ceiling: { runs: 12, cost: 0.01 },
			scopeOf: {},
			price: () => ({ runs: 6, estimate: null }),
		})
		expect(unknown.batches.map((batch) => batch.cases)).toEqual([['a', 'b'], ['c']])
		expect(unknown.batches[0]?.estimate).toBeNull()
	})

	it('keeps a scope whole in one batch when it fits, starting the next batch rather than dividing it', () => {
		const { batches } = splitIntoBatches(planOf('r1', 'w1', 'w2', 'w3'), {
			ceiling: { runs: 20, cost: 100 },
			scopeOf: { r1: 'root', w1: 'write', w2: 'write', w3: 'write' },
			price,
		})
		expect(batches.map((batch) => batch.cases)).toEqual([['r1'], ['w1', 'w2', 'w3']])
	})

	it('groups the cases of a scope together even when the plan interleaves them', () => {
		const { batches } = splitIntoBatches(planOf('a1', 'b1', 'a2', 'b2'), {
			ceiling: { runs: 12, cost: 100 },
			scopeOf: { a1: 'a', a2: 'a', b1: 'b', b2: 'b' },
			price,
		})
		expect(batches.map((batch) => batch.cases)).toEqual([
			['a1', 'a2'],
			['b1', 'b2'],
		])
	})

	it('splits a scope bigger than the ceiling by case', () => {
		const { batches } = splitIntoBatches(planOf('w1', 'w2', 'w3'), {
			ceiling: { runs: 12, cost: 100 },
			scopeOf: { w1: 'write', w2: 'write', w3: 'write' },
			price,
		})
		expect(batches.map((batch) => batch.cases)).toEqual([['w1', 'w2'], ['w3']])
	})

	it('never splits a case, giving one bigger than the ceiling a batch of its own', () => {
		const { batches } = splitIntoBatches(planOf('a', 'big', 'c'), {
			ceiling: { runs: 10, cost: 100 },
			scopeOf: {},
			price: (item) => ({ runs: item.id === 'big' ? 30 : 6, estimate: 1 }),
		})
		expect(batches.map((batch) => batch.cases)).toEqual([['a'], ['big'], ['c']])
	})

	it('runs the cases that failed in the last result after the others', () => {
		const { batches } = splitIntoBatches(planOf('a', 'b', 'c', 'd'), {
			ceiling: { runs: 12, cost: 100 },
			scopeOf: {},
			failedLast: new Set(['a']),
			price,
		})
		expect(batches.map((batch) => batch.cases)).toEqual([
			['b', 'c'],
			['d', 'a'],
		])
	})

	it('makes one batch of a plan within the ceiling', () => {
		const { batches } = splitIntoBatches(planOf('a', 'b'), { ceiling: { runs: 100, cost: 100 }, scopeOf: {}, price })
		expect(batches).toHaveLength(1)
	})
})
