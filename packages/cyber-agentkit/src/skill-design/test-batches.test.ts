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

describe('splitIntoBatches (#620, #639)', () => {
	it('puts whole cases in each batch, within the run ceiling, in plan order', () => {
		const { batches } = splitIntoBatches(planOf('a', 'b', 'c', 'd', 'e'), {
			ceiling: { runs: 12, cost: 100 },
			price,
		})
		expect(batches.map((batch) => batch.cases)).toEqual([['a', 'b'], ['c', 'd'], ['e']])
		expect(batches.map((batch) => batch.runs)).toEqual([12, 12, 6])
	})

	it('holds each batch to the cost ceiling, and bounds by runs alone when no cost is known', () => {
		const costly = splitIntoBatches(planOf('a', 'b', 'c'), {
			ceiling: { runs: 100, cost: 2 },
			price: () => ({ runs: 6, estimate: 1.5 }),
		})
		expect(costly.batches.map((batch) => batch.cases)).toEqual([['a'], ['b'], ['c']])
		const unknown = splitIntoBatches(planOf('a', 'b', 'c'), {
			ceiling: { runs: 12, cost: 0.01 },
			price: () => ({ runs: 6, estimate: null }),
		})
		expect(unknown.batches.map((batch) => batch.cases)).toEqual([['a', 'b'], ['c']])
		expect(unknown.batches[0]?.estimate).toBeNull()
	})

	it('never splits a case, giving one bigger than the ceiling a batch of its own', () => {
		const { batches } = splitIntoBatches(planOf('a', 'big', 'c'), {
			ceiling: { runs: 10, cost: 100 },
			price: (item) => ({ runs: item.id === 'big' ? 30 : 6, estimate: 1 }),
		})
		expect(batches.map((batch) => batch.cases)).toEqual([['a'], ['big'], ['c']])
	})

	it('closes a batch when the phase weight changes, even with ceiling left', () => {
		const { batches } = splitIntoBatches(planOf('heavy', 'light-1', 'light-2'), {
			ceiling: { runs: 100, cost: 100 },
			weightOf: { heavy: 5, 'light-1': 3, 'light-2': 3 },
			price,
		})
		expect(batches.map((batch) => batch.cases)).toEqual([['heavy'], ['light-1', 'light-2']])
		expect(batches.map((batch) => batch.weight)).toEqual([5, 3])
	})

	it('makes one batch of a plan within the ceiling', () => {
		const { batches } = splitIntoBatches(planOf('a', 'b'), { ceiling: { runs: 100, cost: 100 }, price })
		expect(batches).toHaveLength(1)
	})
})
