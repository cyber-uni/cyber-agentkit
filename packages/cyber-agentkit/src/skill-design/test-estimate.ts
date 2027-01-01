import { baselineRegradeLines, baselineRerunLines, regradeBaselines, rerunBaselines } from './baseline-reuse.js'
import { type CaseCost, expectedRunCost } from './run-cost.js'
import { runsRerunLines, runsReusedLines } from './run-reuse.js'
import { armRuns, caseArms, skillRunsLeft, type TestPlan } from './test-plan.js'
import { plannedRuns } from './test-progress.js'
import type { TestResult } from './test-result.js'

/** The test budget `skill-design.autonomy` ships with: a test estimated at or under it runs without asking (#214). */
export const defaultTestBudget = { cost: 5, runs: 60 } as const

/** What a recent full run of a skill cost per run on Claude Code, in US dollars, for a skill with no saved result. */
export const defaultCostPerRun: Partial<Record<string, number>> = { 'claude-code': 0.18 }

export type TestBudget = { cost: number; runs: number }

/** Where the budget came from: `--budget-cost`/`--budget-runs`, the loaded `skill-design.autonomy`, or neither (#238). */
export type BudgetSource = 'flags' | 'reference' | 'default'

/**
 * The text under a `## <heading>` heading of a reference, up to the next heading at its level or above; `undefined`
 * when there is no such heading.
 */
export function budgetSection(content: string | undefined, heading: string): string | undefined {
	return new RegExp(`^##[ \\t]+${heading}[ \\t]*$([\\s\\S]*?)(?=^#{1,2}[ \\t]|(?![\\s\\S]))`, 'im').exec(
		content ?? '',
	)?.[1]
}

/**
 * The budget under a `## <heading>` heading, written as `$<cost> or <runs> runs`. Either half alone takes the other from
 * `defaults`; no heading, or neither half, is no budget.
 */
export function parseBudget(
	content: string | undefined,
	heading: string,
	defaults: TestBudget,
): TestBudget | undefined {
	const section = budgetSection(content, heading)
	if (section === undefined) return undefined
	const cost = /\$[ \t]*(\d+(?:\.\d+)?)/.exec(section)?.[1]
	const runs = /(\d+)[ \t]+runs?\b/i.exec(section)?.[1]
	if (cost === undefined && runs === undefined) return undefined
	return {
		cost: cost === undefined ? defaults.cost : Number(cost),
		runs: runs === undefined ? defaults.runs : Number(runs),
	}
}

/** The budget under `## test budget`, either half alone keeping the shipped default for the other. */
export function parseTestBudget(content: string | undefined): TestBudget | undefined {
	return parseBudget(content, 'test budget', defaultTestBudget)
}

export type TestEstimate = {
	skill: string
	/** How many runs the test plans. */
	runs: number
	/** The estimated cost in US dollars, or `null` when no cost is known and the run count stands in for it. */
	estimate: number | null
	/** When the test compares two versions of the skill (#907): the other one, which makes half of `runs`. */
	compare?: string
	/**
	 * `per-case` sums each planned case's recorded cost per arm (#394), pricing a run with no recorded cost at the
	 * average of the runs the entries record (#552), else the last saved result's average, else the default; `last-result` scales the last saved result's cost; `per-run-default`
	 * multiplies the harness's default per-run cost.
	 */
	basis: 'per-case' | 'last-result' | 'per-run-default' | 'none'
	/** With the `per-case` basis: how many planned runs had no recorded cost and took the fallback price. */
	unrecordedRuns?: number
	/** The last saved result, when there is one: how many runs it made, what they cost, and how long they took. */
	last?: { runs?: number; cost?: number; durationMs?: number }
	budget: TestBudget & { from: BudgetSource }
	/** The estimate is at or under the budget's cost, when one is known, and the run count is at or under its runs. */
	within: boolean
	/** The cases the plan leaves out without running, with the reason, so their runs are not counted (#555). */
	skipped?: { case: string; reason: string }[]
	/** The cases that keep saved runs, so only the rest are counted and priced (#923). */
	runsReused?: { case: string; from: string; runs: number; added: number }[]
	/** The cases asked for more runs than they have saved that run them all again, each with why (#923). */
	runsRerun?: { case: string; reason: string }[]
	/** The outcome cases whose recorded baseline the test runs again, each with why (#562). */
	baselineRerun?: { case: string; reason: string }[]
	/** The outcome cases whose saved baseline runs the test grades again instead of running them, each with why (#565). */
	baselineRegrade?: { case: string; reason: string }[]
	/** The line a skill reports as printed: `Test budget: <within|over> (<runs> runs, <estimate>; budget <cost> or <runs> runs)`. */
	line: string
}

/**
 * Estimates what `skill test` will cost before any run (#214). Each planned case's runs cost what its expected entry
 * recorded per arm (#394). A run with no recorded cost takes the average price of the runs the expected entries record,
 * so the price comes from the runs those entries describe (#552); when no entry records a cost, the price of a saved
 * result that records its cost and run count, that cost over its runs; otherwise the harness's default per-run cost. With none of these no cost is known. The test is within the budget only when both the estimate and the run
 * count are.
 */
export function estimateTest(
	skill: string,
	plan: TestPlan,
	last: Pick<TestResult, 'cost' | 'totalRuns' | 'durationMs'> | undefined,
	harness: string,
	budget: TestBudget = defaultTestBudget,
	from: BudgetSource = 'default',
	costs: Record<string, CaseCost> = {},
): TestEstimate {
	const runs = plannedRuns(plan)
	const perRun = defaultCostPerRun[harness]
	const entryPrice = averageRunCost(costs)
	const lastPrice = last?.cost && last.totalRuns ? last.cost / last.totalRuns : undefined
	const fallback = entryPrice ?? lastPrice ?? perRun
	// Each planned run is one case, one arm; a trigger case, a reused baseline, and --no-baseline run the skill's only (#551),
	// and a reused baseline short of the plan's run count runs only the rest (#568).
	let recordedSum = 0
	let recordedRuns = 0
	for (const item of plan.cases) {
		const recorded = costs[item.id]
		for (const arm of caseArms(plan, item)) {
			const each = expectedRunCost(recorded?.[arm])
			if (each === undefined) continue
			// A case topping up a reused baseline prices only the baseline runs it makes (#568).
			recordedSum += each * armRuns(plan, item, arm)
			recordedRuns += armRuns(plan, item, arm)
		}
	}
	const unrecorded = runs - recordedRuns
	const perCase = entryPrice !== undefined || (recordedRuns > 0 && (unrecorded === 0 || fallback !== undefined))
	const fromLast = lastPrice === undefined ? undefined : lastPrice * runs
	const estimate = perCase
		? recordedSum + unrecorded * (fallback ?? 0)
		: (fromLast ?? (perRun === undefined ? null : perRun * runs))
	const basis = perCase
		? 'per-case'
		: fromLast !== undefined
			? 'last-result'
			: estimate === null
				? 'none'
				: 'per-run-default'
	const rounded = estimate === null ? null : Math.round(estimate * 100) / 100
	const lastSeen = last
		? {
				...(last.totalRuns ? { runs: last.totalRuns } : {}),
				...(last.cost ? { cost: last.cost } : {}),
				...(last.durationMs ? { durationMs: last.durationMs } : {}),
			}
		: undefined
	const within = runs <= budget.runs && (rounded === null || rounded <= budget.cost)
	const cost = rounded === null ? 'no cost known' : `$${rounded.toFixed(2)}`
	const unset = from === 'default' ? '; no budget configured, default used' : ''
	return {
		skill,
		runs,
		...(plan.compare ? { compare: plan.compare } : {}),
		estimate: rounded,
		basis,
		...(basis === 'per-case' && unrecorded ? { unrecordedRuns: unrecorded } : {}),
		...(lastSeen && Object.keys(lastSeen).length ? { last: lastSeen } : {}),
		...(plan.notRun?.length ? { skipped: plan.notRun.map(({ case: id, reason }) => ({ case: id, reason })) } : {}),
		...(plan.cases.some((item) => item.reused)
			? {
					runsReused: plan.cases.flatMap((item) =>
						item.reused
							? [{ case: item.id, from: item.reused.at, runs: item.reused.runs, added: skillRunsLeft(plan, item) }]
							: [],
					),
				}
			: {}),
		...(plan.cases.some((item) => item.runsRerun)
			? {
					runsRerun: plan.cases.flatMap((item) => (item.runsRerun ? [{ case: item.id, reason: item.runsRerun }] : [])),
				}
			: {}),
		...(rerunBaselines(plan).length ? { baselineRerun: rerunBaselines(plan) } : {}),
		...(regradeBaselines(plan).length ? { baselineRegrade: regradeBaselines(plan) } : {}),
		budget: { ...budget, from },
		within,
		line: `Test budget: ${within ? 'within' : 'over'} (${runs} runs, ${cost}; budget $${budget.cost} or ${budget.runs} runs${unset})`,
	}
}

/** The average cost of one run over every run the entries record, either arm, or undefined when none records a cost. */
function averageRunCost(costs: Record<string, CaseCost>): number | undefined {
	const arms = Object.values(costs)
		.flatMap((cost) => [cost.skill, cost.baseline])
		.filter((arm) => arm?.runs)
	const runs = arms.reduce((sum, arm) => sum + (arm?.runs ?? 0), 0)
	return runs ? arms.reduce((sum, arm) => sum + (arm?.total ?? 0), 0) / runs : undefined
}

/** One line for the text format: the runs, the estimate and its basis, the budget, and how long the last run took. */
export function estimateText(estimate: TestEstimate): string {
	const cost =
		estimate.estimate === null
			? 'no cost known'
			: `about $${estimate.estimate.toFixed(2)} (${
					estimate.basis === 'per-case'
						? `from each case's recorded cost${estimate.unrecordedRuns ? `, ${estimate.unrecordedRuns} runs at the average price` : ''}`
						: estimate.basis === 'last-result'
							? 'from the last result'
							: 'at the default per-run cost'
				})`
	const both = estimate.compare
		? ` (${estimate.runs / 2} with this version, ${estimate.runs / 2} with ${estimate.compare})`
		: ''
	let line = `skill test: ${estimate.runs} runs${both}, ${cost}; budget $${estimate.budget.cost} or ${estimate.budget.runs} runs: ${estimate.within ? 'within' : 'over'}`
	const took = estimate.last?.durationMs
	if (took)
		line += `; last time ${estimate.last?.runs ?? 'an unknown number of'} runs took about ${Math.max(1, Math.round(took / 60_000))} min`
	const skipped = (estimate.skipped ?? []).map((item) => `skipped: ${item.case} — ${item.reason}\n`).join('')
	const rerun = baselineRerunLines(estimate.baselineRerun ?? [])
		.map((text) => `${text}\n`)
		.join('')
	const regrade = baselineRegradeLines(estimate.baselineRegrade ?? [])
		.map((text) => `${text}\n`)
		.join('')
	const runs = [...runsReusedLines(estimate.runsReused ?? []), ...runsRerunLines(estimate.runsRerun ?? [])]
		.map((text) => `${text}\n`)
		.join('')
	return `${line}\n${estimate.line}\n${skipped}${runs}${rerun}${regrade}`
}
