import type { PlannedCase, TestPlan } from './test-plan.js'

/** The most one batch of a test may run and cost (#620): the test budget, or the ceiling `--batch-cost` and `--batch-runs` set. */
export type BatchCeiling = { cost: number; runs: number }

/** One batch: whole cases, with the runs they make and what they are estimated to cost. */
export type TestBatch = { cases: string[]; runs: number; estimate: number | null }

/** What a plan, split by `splitIntoBatches`, runs in each batch. */
export type PlannedBatches = { ceiling: BatchCeiling; batches: TestBatch[] }

type Priced = { id: string; scope: number; position: number; failedLast: boolean; runs: number; cost: number | null }

/**
 * Splits the cases of a plan that is over `ceiling` into batches, each within it (#620). A case is never split: its
 * runs, and its baseline runs, stay in one batch, so each batch ends with whole cases that can be accepted.
 *
 * Batches split by scope first: a scope that fits a batch whole is not divided, and starts a new batch when it does not
 * fit what the current one has left. Only a scope bigger than the ceiling is split, by case. A case bigger than the
 * ceiling gets a batch of its own. A case that failed in the last saved result goes after the others, so a plain rerun
 * after a batch gets past it instead of running it first again.
 *
 * `price` gives the runs and estimated cost of one planned case, `null` when no cost is known, in which case only the
 * run count bounds the batch.
 */
export function splitIntoBatches(
	plan: TestPlan,
	options: {
		ceiling: BatchCeiling
		/** The scope of each case by ID; a case with none is in the scope `''`. */
		scopeOf: Record<string, string>
		/** The cases that failed in the last saved result. */
		failedLast?: ReadonlySet<string>
		price: (item: PlannedCase) => { runs: number; estimate: number | null }
	},
): PlannedBatches {
	const scopes = [...new Set(plan.cases.map((item) => options.scopeOf[item.id] ?? ''))]
	const priced: Priced[] = plan.cases.map((item, position) => {
		const { runs, estimate } = options.price(item)
		return {
			id: item.id,
			scope: scopes.indexOf(options.scopeOf[item.id] ?? ''),
			position,
			failedLast: options.failedLast?.has(item.id) ?? false,
			runs,
			cost: estimate,
		}
	})
	const ordered = [...priced].sort(
		(a, b) => Number(a.failedLast) - Number(b.failedLast) || a.scope - b.scope || a.position - b.position,
	)
	// The contiguous groups of one scope, in order: failed cases form groups of their own at the end.
	const groups: Priced[][] = []
	for (const item of ordered) {
		const last = groups.at(-1)
		const head = last?.[0]
		if (last && head && head.scope === item.scope && head.failedLast === item.failedLast) last.push(item)
		else groups.push([item])
	}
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
	for (const group of groups) {
		const now = load()
		if (fits(now.runs, now.cost, group)) {
			current.push(...group)
			continue
		}
		// The group does not fit what is left: a group that fits a batch whole starts the next one.
		if (fits(0, 0, group)) {
			close()
			current.push(...group)
			continue
		}
		// A group bigger than the ceiling splits by case.
		for (const item of group) {
			const held = load()
			if (current.length && !fits(held.runs, held.cost, [item])) close()
			current.push(item)
		}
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
		})),
	}
}
