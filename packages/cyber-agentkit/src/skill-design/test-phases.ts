/**
 * The order and gate of a skill-test run (#639). Phases follow category weight. corpus and acceptance share the
 * heaviest phase. Inside a phase, a load-bearing case (the only scheduled case for a criterion) comes before a case
 * that repeats coverage, then stability from saved history on this harness and this model, then corpus before
 * acceptance, fire before skip, then file order. An unmarked failure in the heaviest phase stops later phases. A
 * lighter phase over the budget keeps every load-bearing case, then a prefix of the rest (#640).
 */
import { type Category, resolveCategory } from './category-score.js'
import type { PlannedCase, TestPlan } from './test-plan.js'
import { caseRates, type TestResult } from './test-result.js'

export type StabilityShape = 'always passing' | 'always failing' | 'thin' | 'mixed'

/** The weight a phase-stop treats as the gate: the heaviest of the resolved weights, 5 with the shipped defaults. */
export function gateWeight(weights: Record<Category, number>): number {
	return Math.max(...Object.values(weights))
}

/** Whether this case is in the heaviest phase. */
export function isGateCase(item: PlannedCase, weights: Record<Category, number>): boolean {
	return weights[categoryOf(item)] === gateWeight(weights)
}

/** The category a planned case scores in: the one it names, else the kind's default. */
export function categoryOf(item: PlannedCase): Category {
	return item.category ?? resolveCategory(item.kind, undefined)
}

/**
 * The cases that uniquely cover a scheduled criterion. A case that omits `criteria` tests every criterion, so no
 * criterion has a sole case until a scheduled case names the criteria it informs.
 */
export function loadBearingIds(cases: PlannedCase[], criteria: string[]): Set<string> {
	const scheduled = cases.filter((item) => item.kind === 'outcome')
	if (!criteria.length || scheduled.some((item) => !item.namedCriteria)) return new Set()
	const covering = (criterion: string) =>
		scheduled.filter((item) =>
			item.namedCriteria ? item.namedCriteria.includes(criterion) : criteria.includes(criterion),
		)
	const ids = new Set<string>()
	for (const criterion of criteria) {
		const found = covering(criterion)
		const id = found[0]?.id
		if (found.length === 1 && id) ids.add(id)
	}
	return ids
}

/** Whether a saved result ran on this harness and this model. A result that names neither is another configuration. */
export function sameRunConfiguration(result: TestResult, harness: string, model?: string): boolean {
	const recorded = result.inputs?.reported?.harness ?? result.incomplete?.options?.harness
	if (recorded !== harness) return false
	const named = result.model
	const actual = result.actualModel
	if (model === undefined) return named === undefined && actual === undefined
	return named === model || actual === model
}

/**
 * The pass-rate shape of one case on this harness and this model. Fewer than three matching results, or only results
 * from another configuration, is thin. Always passing and always failing rank the same, ahead of thin, then mixed.
 */
export function stabilityOf(caseId: string, history: TestResult[], harness: string, model?: string): StabilityShape {
	const points = history
		.filter((item) => sameRunConfiguration(item, harness, model))
		.flatMap((item) => {
			const rate = caseRates(item).get(caseId)
			return rate ? [{ ...rate, threshold: item.threshold }] : []
		})
	if (points.length < 3) return 'thin'
	const failing = points.map((point) => point.passed < point.threshold)
	if (failing.every(Boolean)) return 'always failing'
	if (failing.some(Boolean)) return 'mixed'
	return 'always passing'
}

const stabilityRank: Record<StabilityShape, number> = {
	'always passing': 0,
	'always failing': 0,
	thin: 1,
	mixed: 2,
}

const categoryTie = (category: Category): number => (category === 'corpus' ? 0 : category === 'acceptance' ? 1 : 2)

const fireSkip = (item: PlannedCase): number => (item.expect === 'skip' ? 1 : 0)

/**
 * The planned cases in run order (#639): heaviest weight first, then load-bearing coverage, then stability, then
 * corpus before acceptance, fire before skip, then file order.
 */
export function orderCases(
	cases: PlannedCase[],
	criteria: string[],
	options: { weights: Record<Category, number>; history: TestResult[]; harness: string; model?: string },
): PlannedCase[] {
	const bearing = loadBearingIds(cases, criteria)
	const ranked = cases.map((item, index) => ({
		item,
		index,
		weight: options.weights[categoryOf(item)],
		coverage: bearing.has(item.id) ? 0 : 1,
		stability: stabilityRank[stabilityOf(item.id, options.history, options.harness, options.model)],
		categoryTie: categoryTie(categoryOf(item)),
		fireSkip: fireSkip(item),
	}))
	return ranked
		.sort(
			(a, b) =>
				b.weight - a.weight ||
				a.coverage - b.coverage ||
				a.stability - b.stability ||
				a.categoryTie - b.categoryTie ||
				a.fireSkip - b.fireSkip ||
				a.index - b.index,
		)
		.map((entry) => entry.item)
}

/** The plan with its cases in run order. A partial plan's `only` list follows that order too. */
export function orderPlan(
	plan: TestPlan,
	options: { weights: Record<Category, number>; history: TestResult[]; harness: string; model?: string },
): TestPlan {
	const cases = orderCases(plan.cases, plan.criteria, options)
	if (!plan.only) return { ...plan, cases }
	const ordered = cases.map((item) => item.id)
	const skipped = plan.only.filter((id) => !ordered.includes(id))
	return { ...plan, cases, only: [...ordered, ...skipped] }
}

/** The most a lighter-phase sample may run and cost (#640): the test budget, or the batch ceiling. */
export type PhaseCeiling = { cost: number; runs: number }

/**
 * After the heaviest phase, each lighter phase keeps every load-bearing case, then the prefix of the rest that
 * `ceiling` can still pay for (#640). The heaviest phase is never sampled. A truncated lighter phase's ran cases
 * are `sampled`, so they are not written as the expected result. A phase the ceiling covers is kept whole.
 */
export function sampleLighterPhases(
	cases: PlannedCase[],
	criteria: string[],
	options: {
		weights: Record<Category, number>
		ceiling: PhaseCeiling
		price: (item: PlannedCase) => { runs: number; estimate: number | null }
	},
): { cases: PlannedCase[]; sampled: string[] } {
	const gate = gateWeight(options.weights)
	const bearing = loadBearingIds(cases, criteria)
	const phases: PlannedCase[][] = []
	for (const item of cases) {
		const weight = options.weights[categoryOf(item)]
		const last = phases.at(-1)?.[0]
		if (last !== undefined && options.weights[categoryOf(last)] === weight) phases.at(-1)?.push(item)
		else phases.push([item])
	}
	const selected: PlannedCase[] = []
	const sampled: string[] = []
	for (const phase of phases) {
		const first = phase[0]
		if (first !== undefined && options.weights[categoryOf(first)] === gate) {
			selected.push(...phase)
			continue
		}
		const loadBearing = phase.filter((item) => bearing.has(item.id))
		const rest = phase.filter((item) => !bearing.has(item.id))
		const kept = [...loadBearing]
		const load = () => ({
			runs: kept.reduce((sum, item) => sum + options.price(item).runs, 0),
			cost: kept.reduce((sum, item) => sum + (options.price(item).estimate ?? 0), 0),
		})
		for (const item of rest) {
			const held = load()
			const more = options.price(item)
			if (held.runs + more.runs > options.ceiling.runs || held.cost + (more.estimate ?? 0) > options.ceiling.cost) break
			kept.push(item)
		}
		selected.push(...kept)
		if (kept.length < phase.length) sampled.push(...kept.map((item) => item.id))
	}
	return { cases: selected, sampled }
}

/** An unmarked `fail` in the heaviest phase. A known failure is not `fail`, so it does not stop the run. */
export function unmarkedGateFailure(
	result: Pick<TestResult, 'cases'>,
	cases: PlannedCase[],
	weights: Record<Category, number>,
): boolean {
	const byId = new Map(cases.map((item) => [item.id, item]))
	const gate = gateWeight(weights)
	return result.cases.some((item) => {
		if (item.status !== 'fail') return false
		const planned = byId.get(item.case)
		return planned !== undefined && weights[categoryOf(planned)] === gate
	})
}
