import { createHash } from 'node:crypto'
import { calledSkillHashes, gradingHashes, keyedModel, pluginWithoutSkillHash } from './baseline-reuse.js'
import { type EvalSet, type ExpectedEntry, type ExpectedFile, entryOf, finishedCases } from './expected-result.js'
import { caseEntries } from './model-entries.js'
import { promptfooProviderVersion, stubReplyScriptVersion } from './promptfoo-provider-source.js'
import { stubNeedsScript, stubReplies } from './stub-skill.js'
import type { PlannedCase, ReusedRuns, TestPlan } from './test-plan.js'
import type { Failure, InputHashes, TestResult } from './test-result.js'
import type { SandboxSettings } from './test-sandbox.js'

/**
 * A run with the skill, or with a wording, stays valid at any run count while everything it rests on is the same
 * (#923): the skill or wording, the case, its checks, the harness and how a run is made, the model, and the judge. A
 * test that asks for more runs than a saved result holds keeps those and makes only the rest, so the verdict counts
 * them all. A run count no larger than the saved one runs afresh, and no run is ever made because a count is low. The
 * harness's own version is no part of it, as for a baseline (#551).
 */

/** The parts of a run's record, in the order a report names them. */
export const runPartNames = [
	'case',
	'skill',
	'checks',
	'timeout',
	'harness',
	'provider',
	'sandbox',
	'model',
	'judge',
	'plugin',
] as const

export type RunParts = Partial<Record<(typeof runPartNames)[number], string>>

export const partHash = (value: unknown) =>
	createHash('sha256').update(JSON.stringify(value)).digest('hex').slice(0, 16)

export type RunContext = {
	/** The harness the runs drive. */
	harness: string
	/** The sandbox settings each run takes. */
	sandbox: SandboxSettings
	/** The model ID each name passed to the harness stands for, as the harness says (#567). */
	models?: Record<string, string> | undefined
	/** The model each case's runs reported they ran on (#567), by case ID, over `models`. */
	ranOn?: Record<string, string> | undefined
}

/** The parts of one case's record that every command shares; `case`, `skill`, and `plugin` are the caller's. */
export function runParts(
	plan: TestPlan,
	item: PlannedCase,
	context: RunContext,
	own: { case: unknown; skill: unknown; plugin?: unknown },
): RunParts {
	const scripted = Object.values(item.stubs ?? {}).some((stub) => stubNeedsScript(stubReplies(stub, () => '')))
	const values: Record<(typeof runPartNames)[number], unknown> = {
		case: own.case,
		skill: own.skill,
		checks: gradingHashes(item),
		timeout: plan.timeout,
		harness: context.harness,
		provider: scripted ? `${promptfooProviderVersion}+stub-reply-${stubReplyScriptVersion}` : promptfooProviderVersion,
		sandbox: context.sandbox,
		model: keyedModel(item, plan, context),
		judge: Object.keys(item.judged).length ? (plan.judge ?? null) : null,
		plugin: own.plugin ?? null,
	}
	return Object.fromEntries(runPartNames.map((name) => [name, partHash(values[name])])) as RunParts
}

/** The parts that differ between two records, none when the runs of one stand for the other's. */
export function changedRunParts(was: RunParts, now: RunParts): string[] {
	return runPartNames.filter((name) => was[name] !== now[name])
}

export type SkillRunContext = RunContext & {
	/** The skill's folder, to find the plugin it is developed in. */
	skillFolder: string
	/** The hash of the skill's built scripts, when it has any. */
	scripts?: string | undefined
}

/** Each planned case's record, by case ID; a case whose definition or scope was not hashed gets none. */
export function runRecords(plan: TestPlan, inputs: InputHashes, context: SkillRunContext): Record<string, RunParts> {
	const plugin = [pluginWithoutSkillHash(context.skillFolder), calledSkillHashes(context.skillFolder, ['*'])]
	return Object.fromEntries(
		plan.cases.flatMap((item): [string, RunParts][] => {
			const definition = inputs.cases[item.id]
			const scope = inputs.scopeOf?.[item.id]
			const hash = scope ? inputs.scopes[scope] : undefined
			if (!scope || !definition || !hash) return []
			const skill = [hash, inputs.bases?.[scope] ?? null, context.scripts ?? null]
			return [[item.id, runParts(plan, item, context, { case: definition, skill, plugin })]]
		}),
	)
}

/** A saved record of one case's runs: its entry, and the run count the test that made it planned. */
export type SavedRuns = { entry: ExpectedEntry; planned: number; failures?: Record<string, Failure[]> }

/**
 * Each planned case's saved runs, the newest first: those of the results saved on this machine, and of its expected
 * entry on each model (#575).
 */
export function savedRuns(
	plan: TestPlan,
	results: TestResult[],
	file: ExpectedFile | undefined,
): Record<string, SavedRuns[]> {
	return Object.fromEntries(
		plan.cases.map((item) => {
			const found: SavedRuns[] = results.flatMap((result): SavedRuns[] => {
				if (!finishedCases(result).includes(item.id)) return []
				const entry = entryOf(result, item.id)
				if (!entry) return []
				const failures = Object.fromEntries(
					result.criteria.flatMap((criterion) => {
						const mine = (criterion.failures ?? [])
							.filter((failure) => failure.case === item.id)
							.map((failure) => ({ ...failure, from: failure.from ?? result.at }))
						return mine.length ? [[criterion.id, mine]] : []
					}),
				)
				return [{ entry, planned: result.runs, ...(Object.keys(failures).length ? { failures } : {}) }]
			})
			for (const entry of caseEntries(file, item.id))
				if (file) found.push({ entry, planned: entry.runCount?.runs ?? file.runs })
			return [item.id, found.sort((a, b) => (a.entry.at < b.entry.at ? 1 : a.entry.at > b.entry.at ? -1 : 0))]
		}),
	)
}

/** The saved counts a planned case can keep, or undefined when the record holds no decided count for all it checks. */
function keptRuns(item: PlannedCase, { entry, failures }: SavedRuns): ReusedRuns | undefined {
	if (entry.status === 'not-run' || entry.status === 'not-tested' || !entry.ran) return undefined
	const cost = entry.cost?.skill ? { cost: entry.cost.skill } : {}
	const base = { at: entry.at, runs: entry.ran, passed: entry.passed ?? 0, ...cost }
	if (item.kind === 'trigger') {
		if (entry.fired === undefined || (item.beside && !entry.beside)) return undefined
		return { ...base, fired: entry.fired, ...(entry.beside ? { beside: entry.beside } : {}), criteria: {} }
	}
	const criteria: ReusedRuns['criteria'] = {}
	for (const id of new Set([...Object.keys(item.rubrics), ...Object.keys(item.judged)])) {
		const counted = entry.criteria?.[id]
		if (counted?.passed === undefined || !counted.ran) return undefined
		criteria[id] = { passed: counted.passed, ran: counted.ran }
	}
	return { ...base, criteria, ...(failures ? { failures } : {}) }
}

/**
 * The plan with each case that asks for more runs than its newest matching record was made with marked to keep them,
 * and each that asks for more but matches none marked with why. `entries` holds the entry each kept case comes from,
 * whose baseline runs the test can keep too.
 */
export function withReusedRuns(
	plan: TestPlan,
	records: Record<string, RunParts>,
	saved: Record<string, SavedRuns[]>,
): { plan: TestPlan; entries: Record<string, ExpectedEntry> } {
	const entries: Record<string, ExpectedEntry> = {}
	const cases = plan.cases.map((item): PlannedCase => {
		const now = records[item.id]
		const mine = saved[item.id] ?? []
		if (!now) return item
		const match = mine.find(({ entry }) => entry.hashes?.run && !changedRunParts(entry.hashes.run, now).length)
		if (match) {
			const reused = match.planned < plan.runs ? keptRuns(item, match) : undefined
			if (!reused || reused.runs >= plan.runs) return item
			entries[item.id] = match.entry
			return { ...item, reused }
		}
		const latest = mine[0]
		if (!latest || latest.planned >= plan.runs) return item
		const was = latest.entry.hashes?.run
		return {
			...item,
			runsRerun: was
				? `${changedRunParts(was, now).join(', ')} changed`
				: 'its saved runs record nothing to compare with',
		}
	})
	return { plan: { ...plan, cases }, entries }
}

/**
 * The expected file a test reads its baselines from: each kept case's entry is the one its runs come from, when that
 * one counts a baseline, so the runs without the skill are kept as the runs with it are.
 */
export function withKeptEntries(
	file: ExpectedFile | undefined,
	entries: Record<string, ExpectedEntry>,
	evalSet: EvalSet | undefined,
): ExpectedFile | undefined {
	const counted = Object.entries(entries).filter(([, entry]) => entry.hashes?.baseline)
	if (!counted.length) return file
	const base: ExpectedFile = file ?? {
		version: 2,
		skill: '',
		at: '',
		verification: '',
		runs: 0,
		threshold: 0,
		baseline: '',
		criteria: [...new Set(evalSet?.cases.flatMap((item) => item.criteria) ?? [])],
		entries: {},
	}
	return { ...base, entries: { ...base.entries, ...Object.fromEntries(counted) } }
}

/** One line per reason the saved runs are not kept, naming the cases it holds for. */
export function runsRerunLines(items: { case: string; reason: string }[]): string[] {
	const byReason = new Map<string, string[]>()
	for (const item of items) byReason.set(item.reason, [...(byReason.get(item.reason) ?? []), item.case])
	return [...byReason].map(([reason, cases]) => `runs rerun: ${cases.join(', ')} — ${reason}`)
}

/** One line per case that keeps saved runs: how many, from which result, and how many are new. */
export function runsReusedLines(items: { case: string; from: string; runs: number; added: number }[]): string[] {
	return items.map(
		(item) =>
			`runs reused: ${item.case} — ${item.runs} ${item.runs === 1 ? 'run' : 'runs'} with the skill from the result of ${item.from}, ${item.added} new`,
	)
}
