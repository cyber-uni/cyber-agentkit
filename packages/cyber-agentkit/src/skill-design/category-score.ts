/**
 * The weighted score of one skill-test result (#637). Each case has one category. A category is weighed once, and the
 * cases inside it that have a verdict count equally. The score is the weighted mean of those pass rates, over the
 * categories that have a verdict. Coverage is separate: the share of a category, and of the weight, that has a verdict.
 *
 * A case passes when its status is `pass`, the threshold `skill test` already uses. `known-failure`, `not-run`, and
 * `not-tested` are not verdicts. A case recorded on another model than the result's is another configuration, so it is
 * not averaged into this score. `guard` is a mark, not a category.
 */

export const categories = ['corpus', 'acceptance', 'trigger', 'unit', 'edge'] as const

export type Category = (typeof categories)[number]

/** The shipped weight of each category. A skill may override these in the root `evals/evals.yaml`. */
export const defaultWeights: Record<Category, number> = {
	corpus: 5,
	acceptance: 5,
	trigger: 3,
	unit: 2,
	edge: 1,
}

/** A case's category: the one it names, else `acceptance` for an outcome case and `trigger` for a trigger case. */
export function resolveCategory(kind: 'trigger' | 'outcome', named: unknown): Category {
	if (typeof named === 'string' && (categories as readonly string[]).includes(named)) return named as Category
	return kind === 'trigger' ? 'trigger' : 'acceptance'
}

/** The shipped weights with a skill's override applied. A category the override omits keeps its shipped weight. */
export function resolveWeights(override?: Partial<Record<Category, number>>): Record<Category, number> {
	const weights = { ...defaultWeights }
	if (!override) return weights
	for (const category of categories) {
		const value = override[category]
		if (typeof value === 'number') weights[category] = value
	}
	return weights
}

export type ScoredCase = { category: Category; verdict?: 'pass' | 'fail' }

export type CategoryLine = {
	category: Category
	weight: number
	passed: number
	verdicts: number
	cases: number
}

/** One result's score. `value` is left out when no category has a verdict. */
export type CategoryScore = {
	value?: number
	/** The weight of the cases that have a verdict, each case an equal share of its category's weight. */
	covered: number
	/** The weight of every category that has a case. */
	weight: number
	categories: CategoryLine[]
}

/** The weighted score and coverage of these cases. Categories with no case are left out. */
export function categoryScore(cases: ScoredCase[], weights: Record<Category, number>): CategoryScore {
	const groups = new Map<Category, { passed: number; verdicts: number; cases: number }>()
	for (const item of cases) {
		const group = groups.get(item.category) ?? { passed: 0, verdicts: 0, cases: 0 }
		group.cases++
		if (item.verdict) {
			group.verdicts++
			if (item.verdict === 'pass') group.passed++
		}
		groups.set(item.category, group)
	}
	const lines: CategoryLine[] = categories.flatMap((category) => {
		const group = groups.get(category)
		return group ? [{ category, weight: weights[category], ...group }] : []
	})
	const scored = lines.filter((line) => line.verdicts > 0)
	const weightSum = scored.reduce((sum, line) => sum + line.weight, 0)
	const value =
		weightSum > 0
			? scored.reduce((sum, line) => sum + line.weight * (line.passed / line.verdicts), 0) / weightSum
			: undefined
	return {
		...(value === undefined ? {} : { value }),
		covered: lines.reduce((sum, line) => sum + line.weight * (line.verdicts / line.cases), 0),
		weight: lines.reduce((sum, line) => sum + line.weight, 0),
		categories: lines,
	}
}

/** The cases a result can score, and the categories and weights the skill's evals give them. */
export type ScoreSource = {
	weights?: Partial<Record<Category, number>>
	cases: { id: string; kind: 'trigger' | 'outcome'; category?: string }[]
}

/** The verdicts of one result. A case with its own `model` ran on another configuration than the result's. */
export type ScoreResult = {
	model?: string
	actualModel?: string
	cases: { case: string; status: string; model?: string; actualModel?: string }[]
	trigger?: { case: string; status: string }[]
}

/** Whether a case's recorded model is the result's. A case with none of its own is. */
function sameConfiguration(result: ScoreResult, item: { model?: string; actualModel?: string }): boolean {
	if (item.model !== undefined && item.model !== result.model) return false
	if (item.actualModel !== undefined && result.actualModel !== undefined && item.actualModel !== result.actualModel)
		return false
	return true
}

function verdictOf(status: string): 'pass' | 'fail' | undefined {
	return status === 'pass' || status === 'fail' ? status : undefined
}

/**
 * The score of one result against the skill's current categories and weights. A case the result does not hold, or that
 * ran on another model, has no verdict here. Reweighting and recategorizing score the saved verdicts again.
 */
export function scoreResult(result: ScoreResult, source: ScoreSource): CategoryScore {
	const byId = new Map(result.cases.map((item) => [item.case, item]))
	const triggerStatus = new Map((result.trigger ?? []).map((item) => [item.case, item.status]))
	const cases: ScoredCase[] = source.cases.map((item) => {
		const found = byId.get(item.id)
		const status = found?.status ?? triggerStatus.get(item.id)
		const verdict = status !== undefined && (!found || sameConfiguration(result, found)) ? verdictOf(status) : undefined
		return { category: resolveCategory(item.kind, item.category), verdict }
	})
	return categoryScore(cases, resolveWeights(source.weights))
}

/** A number as the report shows it: up to four decimal places, with trailing zeros dropped. */
export function shown(n: number): string {
	return String(Math.round((n + Number.EPSILON) * 10000) / 10000)
}

/** The text report's score block: one line for the score and coverage, then one line per category that has a case. */
export function scoreText(score: CategoryScore): string[] {
	if (!score.categories.length) return []
	const head =
		score.value === undefined
			? `score: no verdict, coverage ${shown(score.covered)} of ${shown(score.weight)} weight`
			: `score ${shown(score.value)}, coverage ${shown(score.covered)} of ${shown(score.weight)} weight`
	return [
		head,
		...score.categories.map((line) => {
			const passed = line.verdicts === 0 ? 'no verdict' : `${line.passed} of ${line.verdicts} passed`
			return `category ${line.category} (weight ${shown(line.weight)}): ${passed}, coverage ${line.verdicts} of ${line.cases}`
		}),
	]
}
