import { availableParallelism } from 'node:os'
import { join, resolve } from 'node:path'
import { besideProblems, readBesideSkill } from './beside-skills.js'
import { unclassifiedFields } from './case-fields.js'
import { type Category, resolveCategory } from './category-score.js'
import { commandStubs, skillStubs } from './command-stubs.js'
import { mergedEvals, readEvalSuite } from './eval-suite.js'
import type { ArmCost } from './run-cost.js'
import { criteriaItems, type SkillFiles } from './skill-files.js'
import { mapStubFiles, type Stub } from './stub-skill.js'
import type { Failure } from './test-result.js'
import { type EvalsFile, triggerCaseId } from './verification-checks.js'

export const defaultRuns = 3
/** The pass mark of evals that set no `threshold`: more than half of the runs (#926). */
export function majorityOf(runs: number): number {
	return Math.floor(runs / 2) + 1
}
/** Seconds one run may take before it is stopped. */
export const defaultTimeout = 300

/** One case `skill test` hands to promptfoo. */
export type PlannedCase = {
	id: string
	kind: 'trigger' | 'outcome'
	prompt: string
	expect?: 'fire' | 'skip'
	/**
	 * The model its runs use, over the test's (R161): the tier or model ID `evals.yaml` names, until `resolvePlanModels`
	 * turns a tier into the harness's model.
	 */
	model?: string
	/**
	 * The portable name the result records for this case (R161): a tier, a versioned ID, or `default`, set by
	 * `resolvePlanModels` when the case named its own model.
	 */
	recorded?: string
	/** The most one run of the case may cost, in US dollars: the case's own cap, which wins over the one its recorded cost sets (#394). */
	costCap?: number
	/** The most turns one run of the outcome case may take, over the default of 20 (#600). */
	turnCap?: number
	/** The folder whose copy each run starts in. */
	files?: string
	/** For an outcome case: the setup script each run runs in its folder before the model starts (R155). */
	setup?: string
	/**
	 * For an outcome case: the skills it replaces with a stub, each name with the absolute path of the file holding the
	 * stub's reply (#484, R198), or a stub object whose files are absolute paths (#588).
	 */
	stubs?: Record<string, Stub>
	/** For an outcome case: the commands its runs replace with a stand-in that records each call (#749). */
	commandStubs?: string[]
	/**
	 * For a trigger case: the skills offered beside the skill under test (#803), each by the name its saved copy gives
	 * and the copy's absolute path.
	 */
	beside?: { name: string; file: string }[]
	/** For an outcome case: the hosts its runs may reach; none by default (R107). */
	network?: string[]
	/** For an outcome case: set when its runs, in both arms, get the harness's subagent tool (#439). */
	subagents?: true
	/** For an outcome case: set when it is a regression guard, expected to pass without the skill too (R160). */
	guard?: true
	/** For an outcome case: the criteria it tests that have a rubric, with the checks a run decides. */
	rubrics: Record<string, Record<string, unknown>[]>
	/** For an outcome case: the criteria whose rubric needs a judge. */
	judged: Record<string, string>
	/**
	 * Marked known to fail (#329): for a trigger case, the reason; for an outcome case, each criterion marked, with its
	 * reason. A mark is judged at the same threshold: below it is a known failure, at or above it the mark is out of date.
	 */
	fails?: string | Record<string, string>
	/** The category the result's score weighs this case in (#637). Set when the plan is built. */
	category?: Category
	/**
	 * The criteria this outcome case named (#639). Left out when the case omits `criteria`, which tests every criterion,
	 * so the load-bearing signal is empty until a scheduled case names the criteria it informs.
	 */
	namedCriteria?: string[]
	/**
	 * For an outcome case: the baseline runs it reuses instead of running its baseline arm again (#551), read from its
	 * expected entry, recorded when nothing a run without the skill depends on was different.
	 */
	baselineFrom?: ReusedBaseline
	/**
	 * For an outcome case whose expected entry holds baseline runs it cannot reuse: why (#562), such as the parts of its
	 * baseline key that changed, so the estimate and the report say why its baseline runs again.
	 */
	baselineRerun?: string
	/**
	 * For an outcome case whose baseline key matches but some criteria's checks changed (#565): the saved baseline runs to
	 * grade again with the current checks instead of running them. `skill test` grades them before it runs, and turns
	 * this into `baselineFrom`, or into `baselineRerun` when they cannot be graded.
	 */
	baselineRegrade?: BaselineRegrade
	/** The saved runs with the skill the case keeps, when the test asks for more runs than they were made with (#923). */
	reused?: ReusedRuns
	/** Why a case asked for more runs than it has saved runs them all again (#923). */
	runsRerun?: string
}

/** The saved baseline runs of a case to grade again (#565), because only how some criteria are graded changed. */
export type BaselineRegrade = {
	/** When the result the runs come from was made: the entry's `baselineAt`, else its `at`. */
	at: string
	/** How many baseline runs the entry's counts are over (#568): the saved runs to grade again. */
	runs: number
	/** The `at` of each saved result whose replies hold the runs, the newest first. */
	results: string[]
	/** The criteria whose checks changed, or that have no baseline count: each graded by a judge alone. */
	criteria: string[]
	/** The recorded baseline count of every other criterion the case tests, kept as it is. */
	kept: Record<string, { passed: number; ran: number }>
	/** What those baseline runs cost when they ran. */
	cost?: ArmCost
	/** Why they are graded again, such as which criteria's checks changed. */
	reason: string
}

/** The saved runs of a case that a test with more runs keeps, making only the rest (#923): with the skill, or one wording's. */
export type ReusedRuns = {
	/** When the result those runs come from was made. */
	at: string
	/** How many saved runs the counts are over. */
	runs: number
	/** The runs that went right, or in which every criterion the case tests passed. */
	passed: number
	/** For a trigger case: the runs in which the skill fired. */
	fired?: number
	/** For a trigger case with `beside` skills: the runs each one took. */
	beside?: Record<string, number>
	/** For an outcome case: each criterion's count. */
	criteria: Record<string, { passed: number; ran: number }>
	/** What the runs cost, kept so the case's recorded cost covers every run its counts are over. */
	cost?: ArmCost
	/** Each criterion's failed runs among them, when the source result lists them. */
	failures?: Record<string, Failure[]>
}

/** The baseline runs of a case's expected entry, reused when its baseline key matches (#551). */
export type ReusedBaseline = {
	/** When the result those runs come from was made: the entry's `at`. */
	at: string
	/**
	 * How many baseline runs the counts are over (#568). A plan with more runs makes only the rest and adds their counts;
	 * one with fewer reuses them all.
	 */
	runs: number
	/** Each criterion's baseline count. */
	criteria: Record<string, { passed: number; ran: number }>
	/** A guard's own baseline count: the runs in which every criterion it tests passed. */
	baseline?: { passed: number; ran: number }
	/** What those baseline runs cost, kept so a later estimate and cost cap grow from it. */
	cost?: ArmCost
	/** Set when the runs were graded again with the current checks (#565): the criteria graded again. */
	regraded?: { criteria: string[] }
}

export type TestPlan = {
	/**
	 * The model every case runs on unless it names its own (R161), set by `resolvePlanModels`: the model passed to the
	 * harness, or `default` when the harness picks it. A plan not resolved leaves it out.
	 */
	model?: string
	/**
	 * The portable name the result records for the test's model (R161): a tier (`mid` when none was named), a versioned
	 * ID, or `default`. Set by `resolvePlanModels`.
	 */
	recorded?: string
	/** The model that grades `judge` checks (#357), left out when no case that runs has one or there is no judge. */
	judge?: string
	/**
	 * The portable name the result records for the judge (R161): a tier, a versioned ID, or `default`. Left out when
	 * there is no judge.
	 */
	recordedJudge?: string
	runs: number
	threshold: number
	/** Set when the evals name no pass mark of their own: no `threshold`, or the default 2 of 3 runs (#923). */
	defaultMark?: true
	/** Set when `--runs` replaced the skill's run count (#536): the runs and threshold its evals configure. */
	configured?: { runs: number; threshold: number }
	/** Seconds one run may take. */
	timeout: number
	/** Runs at once (R103). */
	concurrency: number
	/** Set when only the named cases run (R176): their IDs, in plan order. */
	only?: string[]
	cases: PlannedCase[]
	/** Every criterion ID the skill lists, in order. */
	criteria: string[]
	/**
	 * Criteria reported as not tested before anything runs, with the reason, and the cases that cite one with no checks
	 * for it while another case gives it checks: the cases that dropped it (#555).
	 */
	notTested: { id: string; reason: string; missingChecks?: string[] }[]
	/** Cases the plan leaves out before running, with the reason: every one a planned skip (#327). */
	notRun: { case: string; reason: string; kind: 'skipped' }[]
	/** Set by `--no-baseline` (#551): only the arm with the skill runs, so no case has a baseline. */
	noBaseline?: true
	/**
	 * Set when the test compares the skill with another version of it in the same session (#907): what the report calls
	 * that version. It takes the baseline's arm, and runs every case as often as the skill does, a trigger case included.
	 */
	compare?: string
}

/**
 * How many baseline runs an outcome case of the plan makes: all its runs, or with a reused baseline only those it lacks
 * to reach the plan's run count (#568); none for a trigger case or with `--no-baseline`. When the plan compares two
 * versions (#907), the other version's runs: every run of every case.
 */
export function baselineRunsLeft(plan: TestPlan, item: PlannedCase): number {
	if (plan.compare) return plan.runs
	if (item.kind === 'trigger' || plan.noBaseline) return 0
	// Saved runs graded again count as reused ones (#565).
	const reused = item.baselineFrom ?? item.baselineRegrade
	return reused ? Math.max(0, plan.runs - reused.runs) : plan.runs
}

/**
 * The arms an outcome case of the plan runs: the skill's alone with `--no-baseline` or a reused baseline that covers
 * the plan's run count (#551, #568).
 */
export function caseArms(plan: TestPlan, item: PlannedCase): ('skill' | 'baseline')[] {
	return baselineRunsLeft(plan, item) ? ['skill', 'baseline'] : ['skill']
}

/** How many runs a case of the plan makes in one arm: the plan's run count, or for the baseline those it has left (#568). */
export function armRuns(plan: TestPlan, item: PlannedCase, arm: 'skill' | 'baseline'): number {
	return arm === 'baseline' ? baselineRunsLeft(plan, item) : skillRunsLeft(plan, item)
}

/** How many runs with the skill a case makes: all, or only those its reused runs lack (#923). */
export function skillRunsLeft(plan: TestPlan, item: PlannedCase): number {
	return Math.max(0, plan.runs - (item.reused?.runs ?? 0))
}

/**
 * The plan with `runs` runs per case instead of the skill's own count (#536). A skill that keeps the default pass mark
 * passes on more than half of them, as `instruction compare` does, so 3 runs added to 5 decide as 5 from the start do
 * (#923). A mark of its own keeps its share of the runs, rounded up, so never less than the skill asks for. The
 * configured runs and threshold are kept for the record.
 */
export function withRuns(plan: TestPlan, runs: number): TestPlan {
	if (runs === plan.runs) return plan
	const configured = plan.configured ?? { runs: plan.runs, threshold: plan.threshold }
	return {
		...plan,
		runs,
		threshold: plan.defaultMark
			? majorityOf(runs)
			: Math.min(runs, Math.ceil((configured.threshold * runs) / configured.runs)),
		configured,
	}
}

export type PlanResult =
	| { plan: TestPlan; warnings: string[] }
	| { problem: string; code: 'no-cases' | 'evals-invalid' | 'unknown-case' }

/** The most runs that go at once (R103): the largest whole number strictly below half the hardware threads, and at least 1. */
export function concurrencyBound(threads: number): number {
	return Math.max(1, Math.ceil(threads / 2) - 1)
}

/**
 * Reads the skill's evals, the root `evals/evals.yaml` and each eval folder's (K11), and decides what runs: which
 * cases, which checks, and what is reported without a run.
 */
export function planTest(
	skill: SkillFiles,
	{
		judge,
		noJudge,
		cases: only,
		keepUnchecked,
		threads = availableParallelism(),
	}: {
		judge?: string | undefined
		/** Plan an outcome case left with no criterion to check instead of skipping it, as `skill case try` does (#555). */
		keepUnchecked?: boolean | undefined
		/** Why a criterion whose checks need a judge is not tested when there is none, over the default reason. */
		noJudge?: string | undefined
		/** Run only the cases with these IDs (R176). */
		cases?: string[] | undefined
		/** The machine's hardware threads; tests set it. */
		threads?: number | undefined
	} = {},
): PlanResult {
	const items = criteriaItems(skill)
	// A mark on a case with no `criteria` names one of the skill's criteria (#329).
	const criteria = items ? items.ids.filter((id): id is string => id !== undefined) : []
	const suite = readEvalSuite(skill.folder, items ? criteria : undefined)
	if ('problem' in suite) return suite
	const evalsFolder = join(skill.folder, 'evals')
	const evals = mergedEvals(suite, evalsFolder)
	// A `beside` file that cannot be offered is reported before any run (#803).
	const beside = besideProblems(
		skill.folder,
		(evals.trigger ?? []).map((item, index) => ({ id: triggerCaseId(item, index), beside: item.beside })),
		evalsFolder,
	)
	if (beside.length) return { code: 'evals-invalid', problem: `evals/evals.yaml: ${beside.join('; ')}` }
	if (!evals.trigger?.length && !evals.outcome?.length)
		return { code: 'no-cases', problem: 'evals/evals.yaml lists no case' }
	return planEvals(evals, {
		criteria,
		...(items ? {} : { noCriteria: 'the skill has no `## Done when`; run `/skill check` and `/skill fix`' }),
		folder: evalsFolder,
		file: 'evals/evals.yaml',
		judge,
		noJudge,
		cases: only,
		keepUnchecked,
		threads,
	})
}

/**
 * Decides what runs from cases already read and checked: which cases, which checks, and what is reported without a
 * run. `skill test` reads them from a skill's `evals/evals.yaml`; `instruction compare` from its cases file.
 */
export function planEvals(
	evals: EvalsFile,
	{
		criteria,
		noCriteria,
		noRubric = 'it has no rubric; run `/skill fix`',
		folder,
		file,
		judge,
		noJudge = 'its rubric needs a judge, and none was named',
		cases: only,
		keepUnchecked,
		threads = availableParallelism(),
	}: {
		/** Every criterion ID, in order. */
		criteria: string[]
		/** Set when there are no criteria to test: why, reported against every criterion. */
		noCriteria?: string | undefined
		/** Why a criterion with no rubric is not tested. */
		noRubric?: string | undefined
		/** The folder a case's `files` is relative to. */
		folder: string
		/** The cases file, as messages name it. */
		file: string
		judge?: string | undefined
		/** Why a criterion whose checks need a judge is not tested when there is none. */
		noJudge?: string | undefined
		cases?: string[] | undefined
		/** Plan an outcome case left with no criterion to check instead of skipping it (#555). */
		keepUnchecked?: boolean | undefined
		threads?: number | undefined
	},
): PlanResult {
	const rubrics = evals.rubrics ?? {}
	const notTested: TestPlan['notTested'] = []
	if (noCriteria !== undefined) notTested.push({ id: '*', reason: noCriteria })
	const outcomeCases = evals.outcome ?? []
	for (const id of criteria) {
		const testing = outcomeCases.filter((item) => (item.criteria ?? criteria).includes(id))
		const lists = [
			...(rubrics[id] ? [rubrics[id]] : []),
			...testing.flatMap((item) => (item.checks?.[id] ? [item.checks[id]] : [])),
		]
		const covered = !!rubrics[id] || (testing.length > 0 && testing.every((item) => item.checks?.[id]))
		// When some case gives the criterion checks, the cases that give it none are what dropped it (#555).
		const missing = testing.some((item) => item.checks?.[id])
			? testing.filter((item) => !item.checks?.[id]).map((item) => item.id)
			: []
		if (!covered)
			notTested.push({
				id,
				reason: missing.length
					? `${missing.length === 1 ? 'case' : 'cases'} ${missing.join(', ')} ${missing.length === 1 ? 'has' : 'have'} no \`checks.${id}\` and ${id} has no rubric; give ${missing.length === 1 ? 'it' : 'each'} \`checks.${id}\`, or ${id} a rubric`
					: noRubric,
				...(missing.length ? { missingChecks: missing } : {}),
			})
		else if (!judge && lists.some((list) => list.some((check) => 'judge' in check)))
			notTested.push({ id, reason: noJudge })
	}
	const untested = new Set(notTested.map(({ id }) => id))

	const cases: PlannedCase[] = []
	const notRun: TestPlan['notRun'] = []
	;(evals.trigger ?? []).forEach((item, index) => {
		cases.push({
			id: triggerCaseId(item, index),
			kind: 'trigger',
			prompt: item.prompt,
			expect: item.expect,
			category: resolveCategory('trigger', item.category),
			...(item.model ? { model: item.model } : {}),
			...(item.costCap ? { costCap: item.costCap } : {}),
			...(item.fails !== undefined ? { fails: item.fails } : {}),
			...(item.beside?.length
				? {
						beside: item.beside.map((path) => {
							const file = resolve(folder, path)
							const read = readBesideSkill(file)
							return { name: 'name' in read ? read.name : path, file }
						}),
					}
				: {}),
			rubrics: {},
			judged: {},
		})
	})
	for (const item of evals.outcome ?? []) {
		if (item.effects === 'outside') {
			const stubbed = commandStubs(item.stubs).length
				? '; it stubs commands, so remove `effects: outside` to run it'
				: ''
			notRun.push({
				case: item.id,
				reason: `it has an outside effect the run cannot contain${stubbed}`,
				kind: 'skipped',
			})
			continue
		}
		const cited = (item.criteria ?? criteria).filter((id) => criteria.includes(id))
		const ids = cited.filter((id) => !untested.has(id))
		// A case left with no criterion to check would run and check nothing, so it is not run (#555).
		if (!ids.length && !keepUnchecked) {
			notRun.push({ case: item.id, reason: checksNothing(cited, notTested), kind: 'skipped' })
			continue
		}
		const planned: PlannedCase = {
			id: item.id,
			kind: 'outcome',
			prompt: item.prompt,
			category: resolveCategory('outcome', item.category),
			rubrics: {},
			judged: {},
		}
		if (item.criteria) planned.namedCriteria = item.criteria
		if (item.model) planned.model = item.model
		if (item.costCap) planned.costCap = item.costCap
		if (item.turnCap) planned.turnCap = item.turnCap
		if (item.files !== undefined) planned.files = resolve(folder, item.files)
		if (item.setup !== undefined) planned.setup = resolve(folder, item.setup)
		const stubs = skillStubs(item.stubs)
		if (Object.keys(stubs).length)
			planned.stubs = Object.fromEntries(
				Object.entries(stubs).map(([name, stub]) => [name, mapStubFiles(stub, (file) => resolve(folder, file))]),
			)
		const commands = commandStubs(item.stubs)
		if (commands.length) planned.commandStubs = commands
		if (item.network?.length) planned.network = item.network
		if (item.subagents) planned.subagents = true
		if (item.guard) planned.guard = true
		if (item.fails && Object.keys(item.fails).length) planned.fails = item.fails
		for (const id of ids) {
			const list = item.checks?.[id] ?? rubrics[id]
			if (!list) continue
			const decided = list.filter((check) => !('judge' in check))
			const judged = list.find((check) => 'judge' in check)
			if (decided.length) planned.rubrics[id] = decided
			if (judged) planned.judged[id] = String(judged['judge'])
		}
		cases.push(planned)
	}
	const warnings: string[] = []
	// A field no list classifies is not hashed (#628), so say so instead of letting an edit to it go unseen.
	const items: [string, Record<string, unknown>][] = [
		...(evals.trigger ?? []).map((item, index): [string, Record<string, unknown>] => [
			triggerCaseId(item, index),
			item,
		]),
		...(evals.outcome ?? []).map((item): [string, Record<string, unknown>] => [item.id, item]),
	]
	for (const [id, item] of items)
		for (const field of unclassifiedFields(item))
			warnings.push(
				`unclassified-field: case ${id} has \`${field}\`, which is neither behavioral nor an annotation; it is not hashed, so editing it does not stale the case`,
			)
	const runs = evals.runs ?? defaultRuns
	const bound = concurrencyBound(threads)
	let concurrency = bound
	if (evals.concurrency !== undefined) {
		if (evals.concurrency > bound)
			warnings.push(
				`${file.split('/').pop()} asks for ${evals.concurrency} runs at once; running ${bound}, fewer than half of the ${threads} hardware threads`,
			)
		else concurrency = evals.concurrency
	}
	let chosen = cases
	let skipped = notRun
	if (only?.length) {
		const known = new Set([...cases.map((item) => item.id), ...notRun.map((item) => item.case)])
		const unknown = [...new Set(only)].filter((id) => !known.has(id))
		if (unknown.length)
			return {
				code: 'unknown-case',
				problem: `no case ${unknown.join(', ')} in ${file}; the cases are ${[...known].join(', ')}`,
			}
		chosen = cases.filter((item) => only.includes(item.id))
		skipped = notRun.filter((item) => only.includes(item.case))
	}
	return {
		plan: {
			runs,
			threshold: evals.threshold ?? majorityOf(runs),
			...(evals.threshold === undefined || (runs === defaultRuns && evals.threshold === majorityOf(defaultRuns))
				? { defaultMark: true as const }
				: {}),
			timeout: evals.timeout ?? defaultTimeout,
			concurrency,
			// The judge is named only when a case it grades runs, so a result names the judge it used (#357).
			...(judge && chosen.some((item) => Object.keys(item.judged).length) ? { judge } : {}),
			...(only?.length ? { only: [...chosen.map((item) => item.id), ...skipped.map((item) => item.case)] } : {}),
			cases: chosen,
			criteria,
			notTested,
			notRun: skipped,
		},
		warnings,
	}
}

/** Why an outcome case is not run when none of the criteria it cites is left to check (#555). */
function checksNothing(cited: string[], notTested: TestPlan['notTested']): string {
	if (!cited.length) return "it checks nothing: it cites none of the skill's criteria"
	const all = notTested.find((entry) => entry.id === '*')
	if (all) return `it checks nothing: ${all.reason}`
	const byReason = new Map<string, string[]>()
	for (const id of cited) {
		const reason = notTested.find((entry) => entry.id === id)?.reason ?? 'it is not tested'
		byReason.set(reason, [...(byReason.get(reason) ?? []), id])
	}
	const each = [...byReason].map(([reason, ids]) => `${ids.join(', ')} — ${reason}`)
	return `it checks nothing, as no criterion it cites is tested: ${each.join('; ')}`
}

/** A script a case runs: its setup script (`setup`, a path) or a `script` check (`check`, a command). */
export type CaseScript = { case: string; kind: 'setup' | 'check'; script: string }

/** Every setup script and `script` check the plan's cases run, in plan order (R158). */
export function planScripts(plan: TestPlan): CaseScript[] {
	return plan.cases.flatMap((item) => [
		...(item.setup ? [{ case: item.id, kind: 'setup' as const, script: item.setup }] : []),
		...[
			...new Set(
				Object.values(item.rubrics).flatMap((list) =>
					list.flatMap((check) => ('script' in check ? [String(check['script'])] : [])),
				),
			),
		].map((script) => ({ case: item.id, kind: 'check' as const, script })),
	])
}

/** The plan with every case that runs a script moved to the cases not run, with the reason (R158). */
export function withoutScripts(plan: TestPlan, reason: string): TestPlan {
	const scripted = new Set(planScripts(plan).map((item) => item.case))
	if (!scripted.size) return plan
	return {
		...plan,
		cases: plan.cases.filter((item) => !scripted.has(item.id)),
		notRun: [...plan.notRun, ...[...scripted].map((id) => ({ case: id, reason, kind: 'skipped' as const }))],
	}
}
