import type { PlannedCase, TestPlan } from './test-plan.js'

/** The most one batch of a test may run and cost (#620): the test budget, or the ceiling `--batch-cost` and `--batch-runs` set. */
export type BatchCeiling = { cost: number; runs: number }

/** One batch: whole cases, with the runs they make and what they are estimated to cost. */
export type TestBatch = { cases: string[]; runs: number; estimate: number | null; weight?: number }

/** What a plan, split by `splitIntoBatches`, runs in each batch. */
export type PlannedBatches = {
	ceiling: BatchCeiling
	batches: TestBatch[]
}

type Priced = { id: string; weight?: number; runs: number; cost: number | null }

/**
 * Splits the cases of a plan that is over `ceiling`, or that spans more than one weight, into batches (#620, #639). A
 * case is never split: its runs, and its baseline runs, stay in one batch. Cases stay in plan order, which is the
 * phase order `orderCases` set. A batch does not mix weights, so a leftover of the ceiling never starts the next
 * phase. A case bigger than the ceiling gets a batch of its own.
 *
 * `price` gives the runs and estimated cost of one planned case, `null` when no cost is known, in which case only the
 * run count bounds the batch.
 */
export function splitIntoBatches(
	plan: TestPlan,
	options: {
		ceiling: BatchCeiling
		/** The phase weight of each case by ID; a change of weight closes the current batch. */
		weightOf?: Record<string, number>
		price: (item: PlannedCase) => { runs: number; estimate: number | null }
	},
): PlannedBatches {
	const priced: Priced[] = plan.cases.map((item) => {
		const { runs, estimate } = options.price(item)
		return {
			id: item.id,
			...(options.weightOf && options.weightOf[item.id] !== undefined ? { weight: options.weightOf[item.id] } : {}),
			runs,
			cost: estimate,
		}
	})
	const { ceiling } = options
	const fits = (runs: number, cost: number, more: Priced[]): boolean =>
		runs + more.reduce((sum, item) => sum + item.runs, 0) <= ceiling.runs &&
		cost + more.reduce((sum, item) => sum + (item.cost ?? 0), 0) <= ceiling.cost
	const batches: Priced[][] = []
	let current: Priced[] = []
	const load = () => ({
		runs: current.reduce((sum, item) => sum + item.runs, 0),
		cost: current.reduce((sum, item) => sum + (item.cost ?? 0), 0),
	})
	const close = () => {
		if (current.length) batches.push(current)
		current = []
	}
	for (const item of priced) {
		const held = load()
		const weightChanged = current.length > 0 && current[0]?.weight !== undefined && item.weight !== current[0].weight
		if (current.length && (weightChanged || !fits(held.runs, held.cost, [item]))) close()
		current.push(item)
	}
	close()
	return {
		ceiling,
		batches: batches.map((items) => ({
			cases: items.map((item) => item.id),
			runs: items.reduce((sum, item) => sum + item.runs, 0),
			estimate: items.some((item) => item.cost !== null)
				? Math.round(items.reduce((sum, item) => sum + (item.cost ?? 0), 0) * 100) / 100
				: null,
			...(items[0]?.weight !== undefined ? { weight: items[0].weight } : {}),
		})),
	}
}
