import type { PlannedCase, TestPlan } from './test-plan.js'

/** The most one batch of a test may run and cost (#620): the test budget, or the ceiling `--batch-cost` and `--batch-runs` set. */
export type BatchCeiling = { cost: number; runs: number }

/** One batch: whole rounds, with the runs they make and what they are estimated to cost. */
export type TestBatch = { cases: string[]; rounds: string[][]; runs: number; estimate: number | null }

/** What a plan, split by `splitIntoBatches`, runs in each batch. */
export type PlannedBatches = {
	ceiling: BatchCeiling
	batches: TestBatch[]
}

/**
 * Splits the rounds of a plan that is over `ceiling` into batches (#620, #793, R251). A round is never split, and rounds
 * keep their order. A round over the ceiling, which holds one case, gets a batch of its own.
 *
 * `price` gives the runs and estimated cost of one planned case, `null` when no cost is known, in which case only the
 * run count bounds the batch.
 */
export function splitIntoBatches(
	plan: TestPlan,
	options: {
		ceiling: BatchCeiling
		rounds: string[][]
		price: (item: PlannedCase) => { runs: number; estimate: number | null }
	},
): PlannedBatches {
	const { ceiling } = options
	const load = (rounds: string[][]) => {
		const priced = plan.cases.filter((item) => rounds.flat().includes(item.id)).map(options.price)
		const known = priced.some((item) => item.estimate !== null)
		return {
			runs: priced.reduce((sum, item) => sum + item.runs, 0),
			estimate: known ? priced.reduce((sum, item) => sum + (item.estimate ?? 0), 0) : null,
		}
	}
	const batches: string[][][] = []
	for (const round of options.rounds) {
		const current = batches.at(-1)
		const next = current && load([...current, round])
		if (current && next && next.runs <= ceiling.runs && (next.estimate ?? 0) <= ceiling.cost) current.push(round)
		else batches.push([round])
	}
	return {
		ceiling,
		batches: batches.map((rounds) => {
			const { runs, estimate } = load(rounds)
			return {
				cases: rounds.flat(),
				rounds,
				runs,
				estimate: estimate === null ? null : Math.round(estimate * 100) / 100,
			}
		}),
	}
}
