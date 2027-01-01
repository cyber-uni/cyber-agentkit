import { join } from 'node:path'
import type { Attestation } from './attestation.js'
import type { BaselineParts } from './baseline-reuse.js'
import { readEvalSuite, rootScope, suiteCases, triggerScope } from './eval-suite.js'
import { allEntries, sameModel } from './model-entries.js'
import type { CaseCost } from './run-cost.js'
import type { RunParts } from './run-reuse.js'
import type {
	Carried,
	CaseCriterion,
	CaseStatus,
	CriterionResult,
	InputHashes,
	KnownFailure,
	Reported,
	SandboxFailure,
	Status,
	TestResult,
	TriggerResult,
} from './test-result.js'

/**
 * A skill's expected result as one entry per case, keyed by its ID (R181): what `evals/expected.json` holds from version
 * 2 on. An accept writes the entries of the cases a run finished and leaves every other entry as it was; a case with no
 * entry whose runs pass gets one without an accept (R80). Every reader takes it through `expectedView`, which lays it out
 * as a saved result, so the comparison, the trend, and `skill report` read it as they read a run.
 */

/** One case's expected entry (R181): its result, the model, when it was recorded, and the hashes it was recorded against. */
export type ExpectedEntry = {
	/** The scope the case belongs to (K11): `trigger`, `root`, or the name of an instructions file. */
	scope: string
	status: Status
	passed?: number
	ran?: number
	sandboxFailed?: number
	/** For a trigger case. */
	prompt?: string
	expect?: 'fire' | 'skip'
	fired?: number
	/** For a trigger case with `beside` skills: the runs each one took. */
	beside?: Record<string, number>
	/** For an outcome case: each criterion it tests, as its runs decided it. */
	criteria?: Record<string, CaseCriterion>
	guard?: true
	baseline?: { passed: number; ran: number }
	/** The marks of known failures on the case that its runs judged (#329). */
	knownFailures?: KnownFailure[]
	/** Its runs the sandbox broke, which the author accepted after seeing them (R154). */
	sandboxFailures?: SandboxFailure[]
	/** The portable tier or pinned model ID its runs used (R161); left out when the run did not record one. */
	model?: string
	/**
	 * The model ID its runs ran on, as the harness reported it (#567), such as `claude-sonnet-5-5` for `sonnet`; left out
	 * when the harness reported none, and the model is then recorded by the name passed.
	 */
	actualModel?: string
	/** The harness its runs drove (#575), since a tier names another model on another harness; older entries lack it. */
	harness?: string
	/** Set when `--runs` chose the run count of the run it comes from (#536): the runs and threshold it rests on. */
	runCount?: { runs: number; threshold: number }
	/** What its runs cost per arm (#394), the next run's cap and estimate grow from; entries written before it lack it. */
	cost?: CaseCost
	/** When the run it comes from was made. */
	at: string
	/** The hashes of its own definition and of its scope's inputs when it was recorded (R178, R180); left out when unknown. */
	hashes?: {
		case: string
		scope: string
		/** Set to `edges` when its scope's inputs were taken by edges (R181); left out when by the headings its text names. */
		basis?: 'edges'
		/** The state marks of the text it covers when it was recorded (D14); left out when it had none. */
		states?: Record<string, string>
		/** What its runs with the skill depend on, each part hashed (#923), so a later test with more runs can keep them. */
		run?: RunParts
		/** A hash of the text outside its scope's inputs (R229), set with `basis` or when a file it reads declares a short key (R257). */
		outside?: string
		/** The baseline key its baseline counts were recorded against (#551); left out when it has none, or the run had no key. */
		baseline?: string
		/** The hash of each part of that key (#562), so a later run whose key differs names the part that changed. */
		baselineParts?: BaselineParts
		/**
		 * The hash of the whole folder of each other skill its baseline runs called (#566) or opened the files of (#830),
		 * by name: the skills its key covers beyond every skill's name and description. Left out when there is none.
		 * Whether the opened ones were recorded shows in the key's `skills` part.
		 */
		baselineSkills?: Record<string, string>
		/**
		 * The paths of the plugin its baseline runs opened (#869), from the plugin root, or `*` for every file. Left out
		 * when its key covers the plugin as a whole.
		 */
		baselineOpened?: string[]
		/** The hash of each file of the plugin its baseline key covers (#869), by path, so a rerun names the changed one. */
		baselineFiles?: Record<string, string>
		/** The hash of each criterion's checks its baseline counts were graded with (#565), so a later run grades them again when only those changed. */
		baselineGrading?: Record<string, string>
	}
	/** Set when its baseline counts were reused from an earlier result (#551): that result's `at`. */
	baselineAt?: string
	/**
	 * How many baseline runs its baseline counts are over (#568), so a later test with more runs makes only the rest;
	 * left out when it records no baseline key.
	 */
	baselineRuns?: number
	/** Set when the author carried it forward to the current inputs without a run (R183). */
	carried?: Carried
}

export type ExpectedFile = {
	version: 2
	skill: string
	/** When the file was last written. */
	at: string
	verification: string
	runs: number
	threshold: number
	baseline: string
	model?: string
	judge?: string
	/**
	 * The cost and run count the entries describe (#552). When every entry comes from one whole run they are that run's,
	 * with its duration; otherwise they are summed over the entries that record a cost, `totalsFrom` names the runs those
	 * entries come from, and the duration is left out, since the runs of different cases overlap in time.
	 */
	cost?: number
	totalRuns?: number
	durationMs?: number
	/** Set when `cost` and `totalRuns` are summed over entries (#552): the `at` of each run they come from, and how many entries. */
	totalsFrom?: { runs: string[]; entries: number }
	/** Every criterion ID the skill listed at the last write, in order. */
	criteria: string[]
	/** Why a criterion was not tested, as the last whole run said, for a criterion no entry tests. */
	notTested?: Record<string, string>
	entries: Record<string, ExpectedEntry>
	/**
	 * The entries of the same cases on other models than the one in `entries` (#575), by case ID, one per model. Left out
	 * when every case was recorded on one model, as in every file from before.
	 */
	otherModels?: Record<string, ExpectedEntry[]>
	/**
	 * The inputs of each scope an entry was recorded against, by that scope hash, each input by name to its hash, so a
	 * later run names the input that changed (R177). Only the hashes some entry records are kept.
	 */
	inputs?: Record<string, Record<string, string>>
	/** What the last write's run depended on that selects no case (R179), to report when it changes. */
	reported?: Reported
	attested?: Attestation[]
}

/** A skill's eval set as an expected result needs it: each case ID in order, its kind, its scope, and the criteria it tests. */
export type EvalSet = {
	cases: {
		id: string
		kind: 'trigger' | 'outcome'
		scope: string
		criteria: string[]
		/** True for a case with an outside effect, which `skill test` never runs. */
		outside?: true
	}[]
}

/** Reads a skill's eval set from its evals, the root file and each eval folder's (K11), or undefined when it cannot be read. */
export function readEvalSet(skillFolder: string, criteria: string[]): EvalSet | undefined {
	const suite = readEvalSuite(skillFolder)
	if ('problem' in suite) return undefined
	return {
		cases: suiteCases(suite, join(skillFolder, 'evals')).map((item) => ({
			id: item.id,
			kind: item.kind,
			scope: item.scope,
			criteria: item.kind === 'outcome' ? (item.item.criteria ?? criteria) : [],
			...(item.kind === 'outcome' && item.item.effects === 'outside' ? { outside: true as const } : {}),
		})),
	}
}

/** Whether a parsed `evals/expected.json` is the per-case form. */
export function isExpectedFile(value: unknown): value is ExpectedFile {
	const file = value as Partial<ExpectedFile> | undefined
	return file?.version === 2 && typeof file.entries === 'object' && file.entries !== null
}

/**
 * The cases of a run whose entries it can write (R181, R162): each that finished, meaning it ran and was decided, and
 * had no run at the usage limit.
 */
export function finishedCases(result: TestResult): string[] {
	const limited = new Set((result.incomplete?.left ?? []).map((item) => item.case))
	return result.cases
		.filter((item) => item.status !== 'not-run' && item.status !== 'not-tested' && !limited.has(item.case))
		.map((item) => item.case)
}

/** The cases of a run that had a run the sandbox broke, in either arm (R154). */
export function sandboxFailedCases(result: TestResult): Set<string> {
	return new Set((result.sandboxFailures ?? []).map((item) => item.case))
}

/**
 * Whether a case's stored entry is behind the inputs a run recorded (K12): it records no hashes, its scope moved, or its
 * own definition or its scope's inputs differ. False when the run recorded no inputs, so staleness is unknown.
 */
export function entryIsStale(result: TestResult, id: string, stored: ExpectedEntry): boolean {
	if (!result.inputs) return false
	if (!stored.hashes) return true
	const now = entryOf(result, id)
	if (!now?.hashes) return false
	return (
		now.scope !== stored.scope ||
		now.hashes.case !== stored.hashes.case ||
		now.hashes.scope !== stored.hashes.scope ||
		now.hashes.basis !== stored.hashes.basis
	)
}

/** Whether `now` went right in at least the share of runs `before` did; false when either lacks counts. */
function rateAtLeast(now: { passed?: number; ran?: number }, before: { passed?: number; ran?: number }): boolean {
	if (now.passed === undefined || !now.ran || before.passed === undefined || !before.ran) return false
	return now.passed * before.ran >= before.passed * now.ran
}

/**
 * Whether a run of a case is no worse than its stored entry (#458): the case passed, and for each criterion it tests,
 * in the run or in the entry, its pass rate with the skill is at least the entry's; a trigger case compares its own
 * rate. A criterion either side lacks, or a count either side lacks, is no comparison, so it is not no worse.
 */
export function noWorseThanEntry(result: TestResult, id: string, stored: ExpectedEntry): boolean {
	const item = result.cases.find((c) => c.case === id)
	if (item?.status !== 'pass') return false
	const ids = new Set([...Object.keys(item.criteria ?? {}), ...Object.keys(stored.criteria ?? {})])
	if (!ids.size) return !stored.criteria && !item.criteria && rateAtLeast(item, stored)
	for (const criterion of ids) {
		const now = item.criteria?.[criterion]
		const before = stored.criteria?.[criterion]
		if (!now || !before || !rateAtLeast(now, before)) return false
	}
	return true
}

/** One case's entry, from a run's result. */
export function entryOf(result: TestResult, id: string): ExpectedEntry | undefined {
	const item = result.cases.find((c) => c.case === id)
	if (!item) return undefined
	const trigger = result.trigger.find((t) => t.case === id)
	const scope = result.inputs?.scopeOf?.[id] ?? (trigger ? triggerScope : rootScope)
	const model = item.model ?? result.model
	const actualModel = item.actualModel ?? result.actualModel
	const caseHash = result.inputs?.cases[id]
	const scopeHash = result.inputs?.scopes[scope]
	const basis = result.inputs?.bases?.[scope]
	const outside = result.inputs?.outside?.[scope]
	const states = result.inputs?.states?.[scope]
	// Only baseline counts from a run without the skill are recorded against a baseline key, to be reused (#551).
	const baselineKey =
		result.baseline === 'without the skill' && !result.noBaseline && item.criteria
			? result.inputs?.baselines?.[id]
			: undefined
	const baselineParts = baselineKey ? result.inputs?.baselineParts?.[id] : undefined
	const baselineSkills = baselineKey ? result.inputs?.baselineSkills?.[id] : undefined
	const covered = baselineKey ? result.inputs?.baselineFiles?.[id] : undefined
	const baselineGrading = baselineKey ? result.inputs?.baselineGrading?.[id] : undefined
	const run = result.inputs?.runRecords?.[id]
	const harness = result.inputs?.reported?.harness
	const counted = Object.values(item.criteria ?? {})
	const hasBaseline = counted.length > 0 && counted.every((criterion) => criterion.baseline)
	const knownFailures = result.knownFailures?.filter((k) => k.case === id) ?? []
	const sandboxFailures = result.sandboxFailures?.filter((s) => s.case === id) ?? []
	return {
		scope,
		status: item.status,
		...(item.passed !== undefined ? { passed: item.passed } : {}),
		...(item.ran !== undefined ? { ran: item.ran } : {}),
		...(item.sandboxFailed ? { sandboxFailed: item.sandboxFailed } : {}),
		...(trigger ? { prompt: trigger.prompt, expect: trigger.expect, fired: trigger.fired } : {}),
		...(trigger?.beside ? { beside: trigger.beside } : {}),
		...(item.criteria ? { criteria: item.criteria } : {}),
		...(item.guard ? { guard: true as const } : {}),
		...(item.baseline ? { baseline: item.baseline } : {}),
		...(knownFailures.length ? { knownFailures } : {}),
		...(sandboxFailures.length ? { sandboxFailures } : {}),
		...(model ? { model } : {}),
		...(actualModel ? { actualModel } : {}),
		...(harness ? { harness } : {}),
		...(item.cost ? { cost: item.cost } : {}),
		...(result.configured ? { runCount: { runs: result.runs, threshold: result.threshold } } : {}),
		at: result.at,
		...(item.baselineReused ? { baselineAt: item.baselineReused.at } : {}),
		...(baselineKey && hasBaseline && item.baselineRuns !== undefined ? { baselineRuns: item.baselineRuns } : {}),
		...(caseHash && scopeHash
			? {
					hashes: {
						case: caseHash,
						scope: scopeHash,
						...(basis ? { basis } : {}),
						...(outside ? { outside } : {}),
						...(states ? { states } : {}),
						...(run ? { run } : {}),
						...(baselineKey && hasBaseline ? { baseline: baselineKey } : {}),
						...(baselineKey && hasBaseline && baselineParts ? { baselineParts } : {}),
						...(baselineKey && hasBaseline && baselineSkills ? { baselineSkills } : {}),
						...(baselineKey && hasBaseline && covered
							? { baselineOpened: covered.opened, baselineFiles: covered.files }
							: {}),
						...(baselineKey && hasBaseline && baselineGrading ? { baselineGrading } : {}),
					},
				}
			: {}),
	}
}

/**
 * The entries a version 1 expected result, one saved run, holds for each case it decided. Their hashes are unknown, so
 * they read as behind their inputs until a run or a carry records them. `evalSet` tells which criteria an outcome case
 * tests; a criterion's counts are kept only when one case tests it, since the old form summed them over its cases.
 */
export function legacyEntries(old: TestResult, evalSet: EvalSet | undefined): Record<string, ExpectedEntry> {
	const entries: Record<string, ExpectedEntry> = {}
	const testedBy = (criterion: string) =>
		(evalSet?.cases ?? []).filter((c) => c.kind === 'outcome' && c.criteria.includes(criterion)).map((c) => c.id)
	for (const item of old.cases ?? []) {
		if (item.status === 'not-run' || item.status === 'not-tested') continue
		const trigger = (old.trigger ?? []).find((t) => t.case === item.case)
		const outcome = evalSet?.cases.find((c) => c.id === item.case && c.kind === 'outcome')
		let criteria: Record<string, CaseCriterion> | undefined
		if (outcome) {
			criteria = {}
			for (const criterion of old.criteria ?? []) {
				if (!outcome.criteria.includes(criterion.id) || criterion.status === 'not-tested') continue
				const failedHere = (criterion.failures ?? []).some((f) => f.case === item.case)
				const status: Status =
					item.status === 'pass' || !failedHere
						? 'pass'
						: criterion.status === 'known-failure'
							? 'known-failure'
							: 'fail'
				const only = testedBy(criterion.id).length === 1
				criteria[criterion.id] = {
					status,
					...(only && criterion.passed !== undefined ? { passed: criterion.passed, ran: criterion.ran ?? 0 } : {}),
					...(only && criterion.baseline ? { baseline: criterion.baseline } : {}),
				}
			}
		}
		const knownFailures = (old.knownFailures ?? []).filter((k) => k.case === item.case)
		const sandboxFailures = (old.sandboxFailures ?? []).filter((s) => s.case === item.case)
		const model = item.model ?? old.model
		const actualModel = item.actualModel ?? old.actualModel
		entries[item.case] = {
			scope: evalSet?.cases.find((c) => c.id === item.case)?.scope ?? (trigger ? triggerScope : rootScope),
			status: item.status,
			...(item.passed !== undefined ? { passed: item.passed } : {}),
			...(item.ran !== undefined ? { ran: item.ran } : {}),
			...(item.sandboxFailed ? { sandboxFailed: item.sandboxFailed } : {}),
			...(trigger ? { prompt: trigger.prompt, expect: trigger.expect, fired: trigger.fired } : {}),
			...(criteria ? { criteria } : {}),
			...(item.guard ? { guard: true as const } : {}),
			...(item.baseline ? { baseline: item.baseline } : {}),
			...(knownFailures.length ? { knownFailures } : {}),
			...(sandboxFailures.length ? { sandboxFailures } : {}),
			...(model ? { model } : {}),
			...(actualModel ? { actualModel } : {}),
			at: old.at,
		}
	}
	return entries
}

/** A version 1 expected result in the per-case form, for a write to merge into. */
export function fromLegacy(old: TestResult, evalSet: EvalSet | undefined): ExpectedFile {
	const notTested = Object.fromEntries(
		(old.criteria ?? []).flatMap((c) => (c.status === 'not-tested' && c.reason ? [[c.id, c.reason]] : [])),
	)
	return {
		version: 2,
		skill: old.skill,
		at: old.at,
		verification: old.verification,
		runs: old.runs,
		threshold: old.threshold,
		baseline: old.baseline,
		...(old.model ? { model: old.model } : {}),
		...(old.judge ? { judge: old.judge } : {}),
		...(typeof old.cost === 'number' ? { cost: old.cost } : {}),
		...(typeof old.totalRuns === 'number' ? { totalRuns: old.totalRuns } : {}),
		...(typeof old.durationMs === 'number' ? { durationMs: old.durationMs } : {}),
		criteria: (old.criteria ?? []).map((c) => c.id),
		...(Object.keys(notTested).length ? { notTested } : {}),
		entries: legacyEntries(old, evalSet),
	}
}

/** What a write of entries did: the cases it wrote, the entries it dropped, and the cases an entry of which it replaced. */
export type MergeOutcome = { file: ExpectedFile; written: string[]; dropped: string[]; replaced: string[] }

/**
 * A result of two versions of the skill (#907) as one that ran no baseline: an expected entry's baseline is what the
 * model does without the skill, which the other version's runs do not say.
 */
function withoutOtherVersion(result: TestResult): TestResult {
	if (!result.comparison?.against) return result
	return {
		...result,
		baseline: 'not run: the test compared two versions of the skill',
		cases: result.cases.map(({ baseline: _baseline, baselineRuns: _runs, cost, ...item }) => ({
			...item,
			...(item.criteria
				? {
						criteria: Object.fromEntries(
							Object.entries(item.criteria).map(([id, { baseline: _base, ...rest }]) => [id, rest]),
						),
					}
				: {}),
			...(cost?.skill ? { cost: { skill: cost.skill } } : {}),
		})),
	}
}

/**
 * Merges the entries of `cases` from a run into an expected result (R181): those cases' entries are replaced or added,
 * every other entry stays as it was, and an entry of a case `evalSet` no longer holds is dropped. An entry replaces only
 * the one recorded on its own model (#575): that of another model moves to `otherModels` when the author accepted the run
 * (`lead` is `always`) or when it is stale, and otherwise stays in `entries`, with the new one in `otherModels`. Entries follow the eval
 * set's order. The file's settings become the run's; its cost, run count, and duration are the run's when the run was
 * whole and every entry comes from it, and otherwise are summed over the entries (#552).
 */
export function mergeEntries(
	previous: ExpectedFile | undefined,
	ran: TestResult,
	cases: string[],
	evalSet: EvalSet | undefined,
	lead: 'always' | 'when-stale' = 'always',
): MergeOutcome {
	const result = withoutOtherVersion(ran)
	const entries: Record<string, ExpectedEntry> = { ...(previous?.entries ?? {}) }
	const others: Record<string, ExpectedEntry[]> = { ...(previous?.otherModels ?? {}) }
	const written: string[] = []
	const replaced: string[] = []
	let led = false
	for (const id of cases) {
		const entry = entryOf(result, id)
		if (!entry) continue
		const main = entries[id]
		const before = others[id] ?? []
		const kept = before.filter((item) => !sameModel(item, entry))
		const own = !main || sameModel(main, entry)
		if (own || lead === 'always' || entryIsStale(result, id, main)) {
			entries[id] = entry
			if (main) replaced.push(id)
			if (main && !own) kept.push(main)
			led = true
		} else {
			if (kept.length < before.length) replaced.push(id)
			kept.push(entry)
		}
		others[id] = kept
		written.push(id)
	}
	const dropped: string[] = []
	let ordered = entries
	if (evalSet) {
		const known = new Set(evalSet.cases.map((c) => c.id))
		for (const id of Object.keys(entries)) if (!known.has(id)) dropped.push(id)
		ordered = Object.fromEntries(
			evalSet.cases.flatMap((c) => (entries[c.id] ? [[c.id, entries[c.id] as ExpectedEntry]] : [])),
		)
	}
	const otherModels = Object.fromEntries(Object.entries(others).filter(([id, list]) => list.length && ordered[id]))
	const held = { entries: ordered, ...(Object.keys(otherModels).length ? { otherModels } : {}) }
	// A run that wrote no entry of `entries` leaves what the file says of them as it was.
	if (previous && !led) {
		const { inputs: _inputs, otherModels: _otherModels, ...rest } = previous
		const file = { ...rest, at: written.length ? result.at : previous.at, ...held }
		return { file: { ...file, ...keptInputs(file, previous.inputs, result.inputs) }, written, dropped, replaced }
	}
	const whole = !result.partial && !result.incomplete
	const notTested = whole
		? Object.fromEntries(
				result.criteria.flatMap((c) => (c.status === 'not-tested' && c.reason ? [[c.id, c.reason]] : [])),
			)
		: (previous?.notTested ?? {})
	const totals = headerTotals(ordered, whole ? result : undefined)
	const file: ExpectedFile = {
		version: 2,
		skill: result.skill,
		at: result.at,
		verification: result.verification,
		runs: result.configured?.runs ?? result.runs,
		threshold: result.configured?.threshold ?? result.threshold,
		baseline: result.baseline,
		...(result.model ? { model: result.model } : {}),
		...(result.judge ? { judge: result.judge } : previous?.judge ? { judge: previous.judge } : {}),
		...totals,
		criteria: result.criteria.map((c) => c.id),
		...(Object.keys(notTested).length ? { notTested } : {}),
		...held,
		...keptInputs(held, previous?.inputs, result.inputs),
		...(result.inputs?.reported
			? { reported: result.inputs.reported }
			: previous?.reported
				? { reported: previous.reported }
				: {}),
		...(previous?.attested?.length ? { attested: previous.attested } : {}),
	}
	return { file, written, dropped, replaced }
}

/** The cost and run count recorded in an entry, over both arms, or undefined when it records none (#394). */
function entryTotals(entry: ExpectedEntry): { cost: number; runs: number } | undefined {
	const arms = [entry.cost?.skill, entry.cost?.baseline].filter((arm) => arm !== undefined)
	if (!arms.length) return undefined
	return { cost: arms.reduce((sum, arm) => sum + arm.total, 0), runs: arms.reduce((sum, arm) => sum + arm.runs, 0) }
}

/**
 * The cost, run count, and duration the header gives for `entries` (#552): those of `whole`, the run that wrote them,
 * when every entry comes from it alone, none reusing an earlier baseline (#551); otherwise the cost and run count summed over the entries that record one, with the
 * runs they come from, and no duration.
 */
function headerTotals(
	entries: Record<string, ExpectedEntry>,
	whole: TestResult | undefined,
): Pick<ExpectedFile, 'cost' | 'totalRuns' | 'durationMs' | 'totalsFrom'> {
	const all = Object.values(entries)
	// An entry that reused its baseline (#551) holds runs of an earlier result too, so it is not that run's alone.
	if (whole && all.every((entry) => entry.at === whole.at && !entry.baselineAt))
		return {
			...(typeof whole.cost === 'number' ? { cost: whole.cost } : {}),
			...(typeof whole.totalRuns === 'number' ? { totalRuns: whole.totalRuns } : {}),
			...(typeof whole.durationMs === 'number' ? { durationMs: whole.durationMs } : {}),
		}
	const counted = all.flatMap((entry) => {
		const totals = entryTotals(entry)
		// A reused baseline's cost and runs come from the result it was reused from (#551), which is named too.
		const ats = entry.baselineAt && entry.cost?.baseline ? [entry.at, entry.baselineAt] : [entry.at]
		return totals ? [{ ats, ...totals }] : []
	})
	if (!counted.length) return {}
	return {
		cost: Math.round(counted.reduce((sum, item) => sum + item.cost, 0) * 10000) / 10000,
		totalRuns: counted.reduce((sum, item) => sum + item.runs, 0),
		totalsFrom: { runs: [...new Set(counted.flatMap((item) => item.ats))].sort(), entries: counted.length },
	}
}

/**
 * The inputs of each scope hash the entries record (R177): those `known` kept, with the ones `now` gives for its
 * scopes, and none an entry no longer records.
 */
function keptInputs(
	file: Pick<ExpectedFile, 'entries' | 'otherModels'>,
	known: ExpectedFile['inputs'],
	now: InputHashes | undefined,
): Pick<ExpectedFile, 'inputs'> {
	const byHash: Record<string, Record<string, string>> = { ...(known ?? {}) }
	for (const [scope, hash] of Object.entries(now?.scopes ?? {})) {
		const list = now?.inputs?.[scope]
		if (list) byHash[hash] = list
	}
	const used = [...new Set(allEntries(file).flatMap((entry) => (entry.hashes ? [entry.hashes.scope] : [])))]
	const inputs = Object.fromEntries(used.flatMap((hash) => (byHash[hash] ? [[hash, byHash[hash]]] : [])))
	return Object.keys(inputs).length ? { inputs } : {}
}

/**
 * Marks entries carried forward to the current inputs, without a run (R183): each takes the hashes `inputs` gives now
 * and the reason, and keeps its result and the date it was recorded. The entry of another model goes with it only when it
 * was recorded against the same inputs (#575), since the reason is about the change since those. Answers the IDs carried and those with no entry.
 */
export function carryEntries(
	file: ExpectedFile,
	ids: string[],
	inputs: InputHashes,
	carried: Carried,
): { file: ExpectedFile; carried: string[]; missing: string[] } {
	const entries = { ...file.entries }
	const otherModels = { ...(file.otherModels ?? {}) }
	const done: string[] = []
	const missing: string[] = []
	for (const id of ids) {
		const entry = entries[id]
		const caseHash = inputs.cases[id]
		const scope = entry ? (inputs.scopeOf?.[id] ?? entry.scope) : undefined
		const scopeHash = scope ? inputs.scopes[scope] : undefined
		if (!entry || !scope || !caseHash || !scopeHash) {
			missing.push(id)
			continue
		}
		const basis = inputs.bases?.[scope]
		const outside = inputs.outside?.[scope]
		const states = inputs.states?.[scope]
		const carry = (from: ExpectedEntry): ExpectedEntry => {
			const baseline = from.hashes?.baseline
			const baselineParts = from.hashes?.baselineParts
			const baselineSkills = from.hashes?.baselineSkills
			const baselineOpened = from.hashes?.baselineOpened
			const baselineFiles = from.hashes?.baselineFiles
			const baselineGrading = from.hashes?.baselineGrading
			return {
				...from,
				scope,
				hashes: {
					case: caseHash,
					scope: scopeHash,
					...(basis ? { basis } : {}),
					...(outside ? { outside } : {}),
					...(states ? { states } : {}),
					...(baseline ? { baseline } : {}),
					...(baseline && baselineParts ? { baselineParts } : {}),
					...(baseline && baselineSkills ? { baselineSkills } : {}),
					...(baseline && baselineOpened ? { baselineOpened } : {}),
					...(baseline && baselineFiles ? { baselineFiles } : {}),
					...(baseline && baselineGrading ? { baselineGrading } : {}),
				},
				carried,
			}
		}
		entries[id] = carry(entry)
		const others = otherModels[id]
		if (others) otherModels[id] = others.map((other) => (sameInputs(other, entry) ? carry(other) : other))
		done.push(id)
	}
	const { inputs: _inputs, otherModels: _otherModels, ...rest } = file
	const held = { entries, ...(Object.keys(otherModels).length ? { otherModels } : {}) }
	return { file: { ...rest, ...held, ...keptInputs(held, file.inputs, inputs) }, carried: done, missing }
}

/** Whether two entries of a case were recorded against the same inputs; false when either does not say. */
export function sameInputs(a: ExpectedEntry, b: ExpectedEntry): boolean {
	return (
		!!a.hashes &&
		!!b.hashes &&
		a.hashes.case === b.hashes.case &&
		a.hashes.scope === b.hashes.scope &&
		a.hashes.basis === b.hashes.basis
	)
}

const sum = (values: (number | undefined)[]) => values.reduce<number>((total, value) => total + (value ?? 0), 0)

/** A criterion's result beside the expected one, from the entries of the cases that test it (R182). */
function criterionOf(id: string, file: ExpectedFile): CriterionResult {
	const covering = Object.values(file.entries).filter((entry) => entry.criteria?.[id])
	if (!covering.length)
		return {
			id,
			status: 'not-tested',
			reason: file.notTested?.[id] ?? 'no case that tests it has an expected entry',
		}
	const results = covering.map((entry) => entry.criteria?.[id] as CaseCriterion)
	const statuses = results.map((r) => r.status)
	const status: Status = statuses.includes('fail')
		? 'fail'
		: statuses.includes('known-failure')
			? 'known-failure'
			: statuses.every((s) => s === 'not-run')
				? 'not-run'
				: 'pass'
	const criterion: CriterionResult = { id, status }
	if (results.some((r) => r.passed !== undefined)) {
		criterion.passed = sum(results.map((r) => r.passed))
		criterion.ran = sum(results.map((r) => r.ran))
	}
	if (results.every((r) => r.baseline))
		criterion.baseline = {
			passed: sum(results.map((r) => r.baseline?.passed)),
			ran: sum(results.map((r) => r.baseline?.ran)),
		}
	if (covering.every((entry) => entry.guard)) criterion.guard = true
	const dates = [...new Set(covering.map((entry) => entry.at))].sort()
	if (dates.length > 1) criterion.recorded = dates[0] as string
	if (covering.some((entry) => entry.carried)) criterion.carried = true
	return criterion
}

/**
 * An expected result laid out as a saved run's result, so every reader reads it as one: a version 1 file as it is, and a
 * per-case one with each case from its entry and each criterion computed from the entries that test it (R182). Its `at`
 * is when the file was last written. Undefined for anything else, such as a file that holds only attested passes.
 */
export function expectedView(value: unknown): TestResult | undefined {
	if (isExpectedFile(value)) {
		const file = value
		const entries = Object.entries(file.entries)
		const trigger: TriggerResult[] = entries.flatMap(([id, entry]) =>
			entry.prompt !== undefined && entry.expect
				? [
						{
							case: id,
							prompt: entry.prompt,
							expect: entry.expect,
							fired: entry.fired ?? 0,
							ran: entry.ran ?? 0,
							status: entry.status,
						},
					]
				: [],
		)
		const cases: CaseStatus[] = entries.map(([id, entry]) => ({
			case: id,
			status: entry.status,
			...(entry.passed !== undefined ? { passed: entry.passed } : {}),
			...(entry.ran !== undefined ? { ran: entry.ran } : {}),
			...(entry.sandboxFailed ? { sandboxFailed: entry.sandboxFailed } : {}),
			...(entry.guard ? { guard: true as const } : {}),
			...(entry.baseline ? { baseline: entry.baseline } : {}),
			...(entry.model && entry.model !== file.model ? { model: entry.model } : {}),
			...(entry.actualModel ? { actualModel: entry.actualModel } : {}),
			...(entry.harness ? { harness: entry.harness } : {}),
			...(entry.criteria ? { criteria: entry.criteria } : {}),
			...(entry.cost ? { cost: entry.cost } : {}),
			at: entry.at,
			...(entry.carried ? { carried: entry.carried } : {}),
		}))
		const known = entries.flatMap(([, entry]) => entry.knownFailures ?? [])
		const broken = entries.flatMap(([, entry]) => entry.sandboxFailures ?? [])
		const ids = [
			...file.criteria,
			...new Set(entries.flatMap(([, entry]) => Object.keys(entry.criteria ?? {}))),
		].filter((id, index, all) => all.indexOf(id) === index)
		return {
			version: 1,
			skill: file.skill,
			at: file.at,
			verification: file.verification,
			...(file.model ? { model: file.model } : {}),
			...(file.judge ? { judge: file.judge } : {}),
			runs: file.runs,
			threshold: file.threshold,
			baseline: file.baseline,
			trigger,
			criteria: ids.map((id) => criterionOf(id, file)),
			cases,
			...(known.length ? { knownFailures: known } : {}),
			notRun: [],
			...(broken.length ? { sandboxFailures: broken } : {}),
			...(typeof file.cost === 'number' ? { cost: file.cost } : {}),
			...(typeof file.totalRuns === 'number' ? { totalRuns: file.totalRuns } : {}),
			...(typeof file.durationMs === 'number' ? { durationMs: file.durationMs } : {}),
		}
	}
	const old = value as TestResult | undefined
	return typeof old?.at === 'string' ? old : undefined
}

/** The cases whose entries were carried forward, each with why (R183), in an expected result's view. */
export function carriedCases(view: TestResult): { case: string; carried: Carried }[] {
	return view.cases.flatMap((item) => (item.carried ? [{ case: item.case, carried: item.carried }] : []))
}

/** What each case's runs last cost, per arm, by case ID, from the entries that record it (#394). */
export function recordedCosts(file: ExpectedFile | undefined): Record<string, CaseCost> {
	return Object.fromEntries(
		Object.entries(file?.entries ?? {}).flatMap(([id, entry]) => (entry.cost ? [[id, entry.cost]] : [])),
	)
}
