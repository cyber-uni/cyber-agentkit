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

describe('splitIntoBatches (#620, #793)', () => {
	const each = (...ids: string[]) => ids.map((id) => [id])

	it('R251: puts whole rounds in each batch, within the run ceiling, in round order', () => {
		const { batches } = splitIntoBatches(planOf('a', 'b', 'c', 'd', 'e'), {
			ceiling: { runs: 18, cost: 100 },
			rounds: [['a', 'b'], ['c', 'd'], ['e']],
			price,
		})
		expect(batches.map((batch) => batch.rounds)).toEqual([[['a', 'b']], [['c', 'd'], ['e']]])
		expect(batches.map((batch) => batch.cases)).toEqual([
			['a', 'b'],
			['c', 'd', 'e'],
		])
		expect(batches.map((batch) => batch.runs)).toEqual([12, 18])
		expect(batches.map((batch) => batch.estimate)).toEqual([2, 3])
	})

	it('holds each batch to the cost ceiling, and bounds by runs alone when no cost is known', () => {
		const costly = splitIntoBatches(planOf('a', 'b', 'c'), {
			ceiling: { runs: 100, cost: 2 },
			rounds: each('a', 'b', 'c'),
			price: () => ({ runs: 6, estimate: 1.5 }),
		})
		expect(costly.batches.map((batch) => batch.cases)).toEqual([['a'], ['b'], ['c']])
		const unknown = splitIntoBatches(planOf('a', 'b', 'c'), {
			ceiling: { runs: 12, cost: 0.01 },
			rounds: each('a', 'b', 'c'),
			price: () => ({ runs: 6, estimate: null }),
		})
		expect(unknown.batches.map((batch) => batch.cases)).toEqual([['a', 'b'], ['c']])
		expect(unknown.batches.map((batch) => batch.estimate)).toEqual([null, null])
	})

	it('R251: gives a round over the ceiling a batch of its own', () => {
		const { batches } = splitIntoBatches(planOf('a', 'big', 'c'), {
			ceiling: { runs: 12, cost: 100 },
			rounds: each('a', 'big', 'c'),
			price: (item) => ({ runs: item.id === 'big' ? 30 : 6, estimate: 1 }),
		})
		expect(batches.map((batch) => batch.cases)).toEqual([['a'], ['big'], ['c']])
	})

	it('answers one batch for a plan within the ceiling', () => {
		const { batches } = splitIntoBatches(planOf('a', 'b'), {
			ceiling: { runs: 100, cost: 100 },
			rounds: each('a', 'b'),
			price,
		})
		expect(batches).toHaveLength(1)
	})
})
