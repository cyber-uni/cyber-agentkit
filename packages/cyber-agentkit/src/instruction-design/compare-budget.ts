import { isAbsolute, relative, sep } from 'node:path'
import type { ReferenceLayers } from '../references/reference-layers.js'
import { resolveReference } from '../references/resolve-reference.js'
import {
	budgetSection,
	defaultCostPerRun,
	defaultTestBudget,
	parseBudget,
	type TestBudget,
} from '../skill-design/test-estimate.js'
import type { TestPlan } from '../skill-design/test-plan.js'
import { type CompareReuse, compareRuns } from './compare-reuse.js'
import type { CompareResult } from './instruction-compare.js'

/** The budget of a comparison no one set one for: a limit on its cost, judging included, and one on its agent runs. */
export const defaultCompareBudget: TestBudget = { cost: 10, runs: 100 }

/**
 * What one call to the judge costs, in US dollars, on a harness whose judge usage was recorded. A judge call reads one
 * reply and a rubric, so it costs far less than a run. From 11,932 Sonnet judge calls recorded in promptfoo's own
 * results (2026-12-26), priced at the per-token rates the provider holds a run's cost cap to: mean $0.027, median
 * $0.026, 90th percentile $0.032. A harness with no figure prices a judge call as a run.
 */
export const defaultCostPerJudgeCall: Partial<Record<string, number>> = { 'claude-code': 0.03 }

/**
 * A judge's price over a Sonnet judge's, from the per-token rates the provider holds a run's cost cap to. A model the
 * name does not tell, such as `default` or a tier, takes the dearest, so the estimate asks rather than under-prices.
 */
function judgeRate(model: string | undefined): number {
	if (/haiku/i.test(model ?? '')) return 1 / 3
	return /sonnet/i.test(model ?? '') ? 1 : 5 / 3
}

export type CompareBudget = TestBudget & {
	/** The heading of `skill-design.autonomy` the budget was read from, or the built-in default. */
	from: 'compare budget' | 'test budget' | 'default'
}

/**
 * The budget a comparison is held to: `## compare budget` of `skill-design.autonomy`, else its `## test budget`, else
 * the default. Only what the repository or user set counts, so no plugin's copy and no skill's default is read. A
 * project section counts for work in its folder, the deepest first, over the main document. `unread` lists each
 * heading that was there and named no limit.
 */
export function compareBudget(source: ReferenceLayers, cwd: string): { budget: CompareBudget; unread: string[] } {
	const resolved = resolveReference('skill-design.autonomy', {
		...source,
		layers: source.layers.filter(({ tier }) => tier !== 'plugin' && tier !== 'default'),
	})
	const inside = (folder: string) => {
		if (source.root === undefined) return false
		const path = relative(`${source.root}${sep}${folder}`, cwd)
		return path !== '..' && !path.startsWith(`..${sep}`) && !isAbsolute(path)
	}
	const documents = [
		...resolved.projectSections
			.filter(({ folder, plugin }) => plugin === undefined && inside(folder))
			.reverse()
			.map(({ content }) => content),
		resolved.content,
	]
	const unread: string[] = []
	const headings = [
		['compare budget', defaultCompareBudget],
		['test budget', defaultTestBudget],
	] as const
	for (const [heading, defaults] of headings)
		for (const content of documents) {
			if (budgetSection(content, heading) === undefined) continue
			const budget = parseBudget(content, heading, defaults)
			if (budget) return { budget: { ...budget, from: heading }, unread }
			if (!unread.includes(heading)) unread.push(heading)
		}
	return { budget: { ...defaultCompareBudget, from: 'default' }, unread }
}

/** The limits the author gave for one comparison. */
export type GivenLimits = { cost?: number | undefined; runs?: number | undefined }

export type CompareEstimate = {
	/** The runs the comparison plans, over every case and both wordings. */
	runs: number
	/** The requests to the judge: one per judged criterion per run per wording. */
	judgeCalls: number
	/** The estimated cost in US dollars, or `null` when no price for a run is known. */
	cost: number | null
	budget: CompareBudget
	/** The limits of `budget` the author gave for this comparison. */
	given: (keyof TestBudget)[]
	/** The agent runs, and the cost when one is known, are at or under the budget; judge calls count toward cost only. */
	within: boolean
}

/**
 * What a comparison is expected to make and cost, before its first run, against its budget. A run costs what the last
 * saved comparison cost per run, else the harness's default; a judge call, which that saved cost leaves out, costs the
 * harness's recorded figure at the judge model's rate, else the same as a run.
 */
export function estimateCompare(
	plan: TestPlan,
	harness: string,
	last: Pick<CompareResult, 'cost' | 'totalRuns'> | undefined,
	configured: CompareBudget,
	given: GivenLimits = {},
	kept: CompareReuse['kept'] = {},
): CompareEstimate {
	// Only new runs are counted, judged, and priced (#923).
	const runs = compareRuns(plan, kept)
	const judgeCalls = plan.cases.reduce(
		(sum, item) => sum + Object.keys(item.judged).length * compareRuns({ ...plan, cases: [item] }, kept),
		0,
	)
	const perRun = last?.cost && last.totalRuns ? last.cost / last.totalRuns : defaultCostPerRun[harness]
	const recorded = defaultCostPerJudgeCall[harness]
	const perCall = recorded === undefined ? perRun : recorded * judgeRate(plan.judge)
	const cost =
		perRun === undefined || perCall === undefined
			? null
			: Math.round((perRun * runs + perCall * judgeCalls) * 100) / 100
	const budget = { ...configured, cost: given.cost ?? configured.cost, runs: given.runs ?? configured.runs }
	return {
		runs,
		judgeCalls,
		cost,
		budget,
		given: (['cost', 'runs'] as const).filter((limit) => given[limit] !== undefined),
		within: runs <= budget.runs && (cost === null || cost <= budget.cost),
	}
}

/** Where each limit of the estimate's budget came from. */
function budgetOrigin({ budget, given }: CompareEstimate): string {
	const configured =
		budget.from === 'default' ? 'the built-in default' : `\`## ${budget.from}\` of skill-design.autonomy`
	if (!given.length) return `from ${configured}`
	const flags = given.map((limit) => `--budget-${limit}`).join(' and ')
	return given.length === 2 ? `from ${flags}` : `from ${flags}, the other limit from ${configured}`
}

/** The estimate and the budget in one line: what the plan and the refusal both say. */
export function compareEstimateText(estimate: CompareEstimate): string {
	const { runs, judgeCalls, cost, budget } = estimate
	const about = cost === null ? 'no cost known' : `about $${cost.toFixed(2)}`
	return `estimate ${runs} runs and ${judgeCalls} judge calls, ${about}; budget $${budget.cost} or ${budget.runs} runs, ${budgetOrigin(estimate)}: ${estimate.within ? 'within' : 'over'}`
}

/** What an author whose comparison is over budget is told. */
export function overBudgetText(estimate: CompareEstimate): string {
	return `no run was started: ${compareEstimateText(estimate)}. To go on, give this comparison a larger budget with --budget-cost <dollars> or --budget-runs <n>, make fewer runs with --runs <n>, or set \`## compare budget\` in the skill-design.autonomy reference`
}
