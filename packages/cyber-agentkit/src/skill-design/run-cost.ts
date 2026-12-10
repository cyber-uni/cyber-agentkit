/**
 * What a case's runs cost and the cap a run is held to (#394). A cost cap is the provider's, in US dollars, never the
 * Agent SDK's `max_budget_usd`: Claude Code shows that budget to the model, and a run that sees it stops for that
 * reason instead of the skill's own (#238).
 */

/** What one run may spend when its case has recorded no cost and names no cap of its own. Also the least a cap is. */
export const runCostCap = 0.5

/** How far above its case's recorded cost a run may go before it is stopped. */
export const costHeadroom = 2

/**
 * What one arm's runs of a case cost: how many ran, what they cost together, and what the dearest one cost. With them,
 * when the runs reported them (#496), the tokens they used and the time they took, summed over the runs that did.
 */
export type ArmCost = { runs: number; total: number; max: number; input?: number; output?: number; durationMs?: number }

/** What one run reported: its cost in US dollars, its tokens, and its time. Each is left out when the run gave none. */
export type RunUsage = { cost?: number; input?: number; output?: number; durationMs?: number }

/** What a case's runs cost, per arm, as an expected entry records it. */
export type CaseCost = { skill?: ArmCost; baseline?: ArmCost }

/** A run's cost in US dollars, rounded to the 4 places a result keeps. */
const round = (value: number) => Math.round(value * 10000) / 10000

/** The sum of a field over the runs that report it, or undefined when none does. */
function sumOf(runs: RunUsage[], pick: (run: RunUsage) => number | undefined): number | undefined {
	const known = runs.map(pick).filter((value): value is number => typeof value === 'number' && value > 0)
	return known.length ? known.reduce((sum, value) => sum + value, 0) : undefined
}

/** The cost, tokens, and time of one arm's runs, from each run's; undefined when no run reports a cost. */
export function armCost(runs: RunUsage[]): ArmCost | undefined {
	const known = runs.map((run) => run.cost).filter((cost): cost is number => typeof cost === 'number' && cost > 0)
	if (!known.length) return undefined
	const input = sumOf(runs, (run) => run.input)
	const output = sumOf(runs, (run) => run.output)
	const durationMs = sumOf(runs, (run) => run.durationMs)
	return {
		runs: known.length,
		total: round(known.reduce((sum, cost) => sum + cost, 0)),
		max: round(Math.max(...known)),
		...(input ? { input } : {}),
		...(output ? { output } : {}),
		...(durationMs ? { durationMs: Math.round(durationMs) } : {}),
	}
}

/** Two counts of one arm's runs as one (#568), such as a reused baseline and the runs that topped it up. */
export function addArmCost(a: ArmCost | undefined, b: ArmCost | undefined): ArmCost | undefined {
	if (!a || !b) return a ?? b
	const sum = (pick: (arm: ArmCost) => number | undefined) => (pick(a) ?? 0) + (pick(b) ?? 0) || undefined
	const input = sum((arm) => arm.input)
	const output = sum((arm) => arm.output)
	const durationMs = sum((arm) => arm.durationMs)
	return {
		runs: a.runs + b.runs,
		total: round(a.total + b.total),
		max: Math.max(a.max, b.max),
		...(input ? { input } : {}),
		...(output ? { output } : {}),
		...(durationMs ? { durationMs } : {}),
	}
}

/** What one arm's passing runs cost (#496): its totals over the cases both arms ran, and its passing runs. */
export type ArmUsage = { runs: number; passed: number; cost: number; tokens?: number; durationMs?: number }

/** Each arm's usage over the cases that ran in both arms with a cost and a pass count in each. */
export type LiftUsage = { skill: ArmUsage; baseline: ArmUsage }

/** The part of a case status that usage is read from. */
type UsageCase = {
	passed?: number
	ran?: number
	baseline?: { passed: number; ran: number }
	cost?: CaseCost
}

const tokensOf = (arm: ArmCost) => (arm.input ?? 0) + (arm.output ?? 0) || undefined

/**
 * What each arm's runs cost and how many passed (#496), summed over the cases that ran in both arms with a cost and a
 * pass count in each, so the two arms are compared over the same cases. Undefined when no case qualifies.
 */
export function liftUsage(cases: UsageCase[]): LiftUsage | undefined {
	const both = cases.filter((item) => item.cost?.skill && item.cost.baseline && item.ran !== undefined && item.baseline)
	if (!both.length) return undefined
	const sum = (pick: (item: UsageCase) => number | undefined) =>
		both.reduce((total, item) => total + (pick(item) ?? 0), 0) || undefined
	const arm = (which: 'skill' | 'baseline'): ArmUsage => {
		const tokens = sum((item) => tokensOf(item.cost?.[which] as ArmCost))
		const durationMs = sum((item) => item.cost?.[which]?.durationMs)
		return {
			runs: both.reduce((total, item) => total + (which === 'skill' ? (item.ran ?? 0) : (item.baseline?.ran ?? 0)), 0),
			passed: both.reduce(
				(total, item) => total + (which === 'skill' ? (item.passed ?? 0) : (item.baseline?.passed ?? 0)),
				0,
			),
			cost: round(both.reduce((total, item) => total + (item.cost?.[which]?.total ?? 0), 0)),
			...(tokens ? { tokens } : {}),
			...(durationMs ? { durationMs } : {}),
		}
	}
	return { skill: arm('skill'), baseline: arm('baseline') }
}

/** How many times dearer a passing run may be with the skill than without it before the report warns (#496). */
export const costPerPassWarn = 2

/** An arm's figure per passing run, or undefined when no run passed or the figure was not recorded. */
const perPass = (arm: ArmUsage, total: number | undefined) => (arm.passed && total ? total / arm.passed : undefined)

/** What one passing run cost in each arm, with the lift beside it (#496). */
export function perPassingRun(usage: LiftUsage) {
	return {
		skill: {
			cost: perPass(usage.skill, usage.skill.cost),
			tokens: perPass(usage.skill, usage.skill.tokens),
			durationMs: perPass(usage.skill, usage.skill.durationMs),
		},
		baseline: {
			cost: perPass(usage.baseline, usage.baseline.cost),
			tokens: perPass(usage.baseline, usage.baseline.tokens),
			durationMs: perPass(usage.baseline, usage.baseline.durationMs),
		},
	}
}

/**
 * Set when a passing run costs at least `costPerPassWarn` times as much with the skill as without it, in dollars or in
 * tokens (#496): the skill's lift is paid for dearly. A warning, never a failure. Empty when either arm has no passing
 * run to divide by, or when the skill does not raise the pass rate.
 */
export function liftCostWarning(usage: LiftUsage): { measure: 'cost' | 'tokens'; times: number }[] {
	const rate = (arm: ArmUsage) => (arm.runs ? arm.passed / arm.runs : 0)
	if (rate(usage.skill) <= rate(usage.baseline)) return []
	const each = perPassingRun(usage)
	const found: { measure: 'cost' | 'tokens'; times: number }[] = []
	for (const measure of ['cost', 'tokens'] as const) {
		const skill = each.skill[measure]
		const baseline = each.baseline[measure]
		if (skill && baseline && skill / baseline >= costPerPassWarn)
			found.push({ measure, times: Math.round((skill / baseline) * 10) / 10 })
	}
	return found
}

/**
 * The most one run may cost (#394): the case's own cap when it names one; otherwise twice what its dearest run last
 * cost, and never below the default. A case with no recorded cost gets the default.
 */
export function costCapOf(own: number | undefined, recorded: ArmCost | undefined): number {
	if (own !== undefined) return own
	return recorded ? Math.max(runCostCap, round(recorded.max * costHeadroom)) : runCostCap
}

/** The caps of one case's two arms, as a run reads them from its case's variables. */
export type ArmCaps = { skill: number; baseline: number }

/** Both arms' caps for a case, from its own cap and its recorded cost. */
export function armCaps(own: number | undefined, recorded: CaseCost | undefined): ArmCaps {
	return { skill: costCapOf(own, recorded?.skill), baseline: costCapOf(own, recorded?.baseline) }
}

/** What a run of a case is expected to cost in one arm, its recorded average, or undefined when none is recorded. */
export function expectedRunCost(recorded: ArmCost | undefined): number | undefined {
	return recorded?.runs ? recorded.total / recorded.runs : undefined
}

/** A figure as a reader reads it: `$0.12`, `4.2k tokens`, `31 s`. */
const money = (value: number) => `$${value.toFixed(value < 0.1 ? 3 : 2)}`
const count = (value: number) => (value >= 1000 ? `${(value / 1000).toFixed(1)}k` : String(Math.round(value)))
const seconds = (ms: number) => `${Math.round(ms / 1000)} s`

/** One arm's cost, tokens, and time per passing run, for a report line (#496). */
function armText(arm: ArmUsage, each: { cost?: number; tokens?: number; durationMs?: number }): string {
	if (!arm.passed) return `no run passed of ${arm.runs}`
	const parts = [
		each.cost !== undefined ? money(each.cost) : undefined,
		each.tokens !== undefined ? `${count(each.tokens)} tokens` : undefined,
		each.durationMs !== undefined ? seconds(each.durationMs) : undefined,
	].filter(Boolean)
	return `${parts.join(', ') || 'not recorded'} per passing run (${arm.passed} of ${arm.runs} passed)`
}

/** The report's line on what a passing run cost with the skill and without it, beside the lift (#496). */
export function perPassingLine(usage: LiftUsage): string {
	const each = perPassingRun(usage)
	return `cost: with the skill ${armText(usage.skill, each.skill)}; without it ${armText(usage.baseline, each.baseline)}`
}

/** The warning line for a lift that costs much more than it gains (#496), or undefined when it does not. */
export function liftCostLine(usage: LiftUsage): string | undefined {
	const found = liftCostWarning(usage)
	if (!found.length) return undefined
	const how = found
		.map((item) => `${item.times} times the ${item.measure === 'cost' ? 'dollars' : 'tokens'}`)
		.join(' and ')
	return `warning: lift-cost: a passing run takes ${how} with the skill that it does without it; weigh the higher pass rate against that, or trim what the skill makes the model read and do`
}
