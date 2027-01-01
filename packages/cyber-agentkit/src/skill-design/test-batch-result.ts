import type { BaselinePass, CriterionResult, InputHashes, Status, TestResult } from './test-result.js'
import type { RoundsRun } from './test-rounds.js'
import { type VersionComparison, versionVerdicts } from './version-verdict.js'

/**
 * One saved result for a command that ran several batches (#638). The cases stay in the order the batches ran, on the
 * last batch's result. A usage limit stops the command on its last batch, so that batch's resume record stays and the
 * result holds the prefix that finished.
 */
export function combineBatchResults(results: TestResult[]): TestResult {
	const last = results.at(-1)
	if (!last || results.length < 2) return last ?? results[0]!
	const {
		trigger: _trigger,
		criteria: _criteria,
		cases: _cases,
		notRun: _notRun,
		knownFailures: _knownFailures,
		baselinePasses: _baselinePasses,
		blocked: _blocked,
		wroteOutside: _wroteOutside,
		sandboxFailures: _sandboxFailures,
		runsReused: _runsReused,
		runsRerun: _runsRerun,
		baselineReused: _baselineReused,
		baselineRerun: _baselineRerun,
		baselineRegraded: _baselineRegraded,
		baselineCalls: _baselineCalls,
		baselineOpened: _baselineOpened,
		baselineOpenedFiles: _baselineOpenedFiles,
		partial: _partial,
		cost: _cost,
		durationMs: _durationMs,
		totalRuns: _totalRuns,
		inputs: _inputs,
		agreement: _agreement,
		changed: _changed,
		modelChanged: _modelChanged,
		comparedCarried: _comparedCarried,
		moved: _moved,
		comparison: _comparison,
		comparedWith: _comparedWith,
		noPrevious: _noPrevious,
		rounds: _rounds,
		evalId: _evalId,
		evalIds: _evalIds,
		...header
	} = last
	const comparedWith = results.some((item) => item.comparedWith === 'expected')
		? 'expected'
		: results.some((item) => item.comparedWith === 'previous')
			? 'previous'
			: undefined
	const cost = sumOf(results.map((item) => item.cost))
	const durationMs = sumOf(results.map((item) => item.durationMs))
	const totalRuns = sumOf(results.map((item) => item.totalRuns))
	const inputs = mergeInputs(results)
	const rounds = mergeRounds(results)
	const evalIds = results.flatMap((item) => item.evalIds ?? (item.evalId ? [item.evalId] : []))
	const agreement = mergeRecords(results.map((item) => item.agreement))
	const baselineCalls = mergeRecords(results.map((item) => item.baselineCalls))
	const baselineOpened = mergeRecords(results.map((item) => item.baselineOpened))
	const baselineOpenedFiles = mergeRecords(results.map((item) => item.baselineOpenedFiles))
	const knownFailures = joinBy(results, (item) => item.knownFailures)
	const baselinePasses = mergeBaselinePasses(results)
	const blocked = joinBy(results, (item) => item.blocked)
	const wroteOutside = joinBy(results, (item) => item.wroteOutside)
	const sandboxFailures = joinBy(results, (item) => item.sandboxFailures)
	const runsReused = joinBy(results, (item) => item.runsReused)
	const runsRerun = joinBy(results, (item) => item.runsRerun)
	const baselineReused = joinBy(results, (item) => item.baselineReused)
	const baselineRerun = joinBy(results, (item) => item.baselineRerun)
	const baselineRegraded = joinBy(results, (item) => item.baselineRegraded)
	const modelChanged = joinBy(results, (item) => item.modelChanged)
	const comparedCarried = joinBy(results, (item) => item.comparedCarried)
	const moved = joinBy(results, (item) => item.moved)
	const comparison = mergeComparisons(results)
	const changed = present(results, (item) => item.changed) ? (joinBy(results, (item) => item.changed) ?? []) : undefined
	const partial = results.every((item) => item.partial)
		? { cases: [...new Set(results.flatMap((item) => item.partial?.cases ?? []))] }
		: undefined
	return {
		...header,
		trigger: results.flatMap((item) => item.trigger),
		criteria: mergeCriteria(results),
		cases: results.flatMap((item) => item.cases),
		notRun: results.flatMap((item) => item.notRun),
		...(knownFailures ? { knownFailures } : {}),
		...(baselinePasses ? { baselinePasses } : {}),
		...(blocked ? { blocked } : {}),
		...(wroteOutside ? { wroteOutside } : {}),
		...(sandboxFailures ? { sandboxFailures } : {}),
		...(runsReused ? { runsReused } : {}),
		...(runsRerun ? { runsRerun } : {}),
		...(baselineReused ? { baselineReused } : {}),
		...(baselineRerun ? { baselineRerun } : {}),
		...(baselineRegraded ? { baselineRegraded } : {}),
		...(baselineCalls ? { baselineCalls } : {}),
		...(baselineOpened ? { baselineOpened } : {}),
		...(baselineOpenedFiles ? { baselineOpenedFiles } : {}),
		...(partial ? { partial } : {}),
		...(cost !== undefined ? { cost: Math.round(cost * 10000) / 10000 } : {}),
		...(durationMs !== undefined ? { durationMs } : {}),
		...(totalRuns !== undefined ? { totalRuns } : {}),
		rounds,
		...(evalIds.length ? { evalIds } : {}),
		...(inputs ? { inputs } : {}),
		...(agreement ? { agreement } : {}),
		...(changed ? { changed } : {}),
		...(modelChanged ? { modelChanged } : {}),
		...(comparedCarried ? { comparedCarried } : {}),
		...(moved ? { moved } : {}),
		...(comparison ? { comparison } : {}),
		...(comparedWith ? { comparedWith } : {}),
		...(comparedWith || !results.some((item) => item.noPrevious) ? {} : { noPrevious: true as const }),
	}
}

/** The cases every batch compared as one comparison, its verdicts decided over them all (#906). */
function mergeComparisons(results: TestResult[]): VersionComparison | undefined {
	if (!present(results, (item) => item.comparison)) return undefined
	const cases = results.flatMap((item) => item.comparison?.cases ?? [])
	const leftOut = joinBy(results, (item) => item.comparison?.leftOut)
	const against = results.find((item) => item.comparison?.against)?.comparison?.against
	return { ...(against ? { against } : {}), cases, ...(leftOut ? { leftOut } : {}), verdicts: versionVerdicts(cases) }
}

/** The rounds of every batch as one count, a batch that records none being one round (R246). */
export function mergeRounds(results: TestResult[]): RoundsRun {
	const failed = joinBy(results, (item) => item.rounds?.failed)
	const notReached = joinBy(results, (item) => item.rounds?.notReached)
	const problem = results.find((item) => item.rounds?.problem)?.rounds?.problem
	return {
		ran: results.reduce((sum, item) => sum + (item.rounds?.ran ?? 1), 0),
		of: results.reduce((sum, item) => sum + (item.rounds?.of ?? 1), 0),
		...(failed ? { failed } : {}),
		...(notReached ? { notReached } : {}),
		...(problem ? { problem } : {}),
	}
}

/** The lists a field holds across batches, when any batch recorded the field. An empty list stays empty. */
function joinBy<T>(results: TestResult[], read: (result: TestResult) => T[] | undefined): T[] | undefined {
	if (!present(results, read)) return undefined
	return results.flatMap((item) => read(item) ?? [])
}

function present<T>(results: TestResult[], read: (result: TestResult) => T | undefined): boolean {
	return results.some((item) => read(item) !== undefined)
}

function sumOf(values: (number | undefined)[]): number | undefined {
	const presentValues = values.filter((item): item is number => item !== undefined)
	return presentValues.length ? presentValues.reduce((sum, item) => sum + item, 0) : undefined
}

/** A criterion's status across the batches that tested it: a failure wins, as one batch's own cases do. */
function mergedStatus(statuses: Status[]): Status {
	if (statuses.includes('fail')) return 'fail'
	if (statuses.includes('known-failure')) return 'known-failure'
	if (statuses.every((status) => status === 'not-run')) return 'not-run'
	if (statuses.every((status) => status === 'not-tested')) return 'not-tested'
	return 'pass'
}

/**
 * Criteria in the order the batches first named them. A batch that did not run a criterion records it as not tested;
 * the batches that did test it decide its status and its counts.
 */
function mergeCriteria(results: TestResult[]): CriterionResult[] {
	const ids: string[] = []
	for (const result of results) for (const item of result.criteria) if (!ids.includes(item.id)) ids.push(item.id)
	return ids.map((id) => {
		const items = results.flatMap((result) => result.criteria.filter((item) => item.id === id))
		const tested = items.filter((item) => item.status !== 'not-tested')
		const source = tested.length ? tested : items
		const status = mergedStatus(source.map((item) => item.status))
		const failures = source.flatMap((item) => item.failures ?? [])
		const counted = source.filter((item) => item.passed !== undefined || item.ran !== undefined)
		const baseline = source.filter((item) => item.baseline)
		const reason = source.find((item) => item.reason)?.reason
		const merged: CriterionResult = { id, status }
		if ((status === 'not-tested' || status === 'not-run') && reason) merged.reason = reason
		if (counted.length) {
			merged.passed = counted.reduce((sum, item) => sum + (item.passed ?? 0), 0)
			merged.ran = counted.reduce((sum, item) => sum + (item.ran ?? 0), 0)
		}
		if (source.length > 0 && source.every((item) => item.guard)) merged.guard = true
		if (baseline.length)
			merged.baseline = baseline.reduce(
				(sum, item) => ({
					passed: sum.passed + (item.baseline?.passed ?? 0),
					ran: sum.ran + (item.baseline?.ran ?? 0),
				}),
				{ passed: 0, ran: 0 },
			)
		if (failures.length) merged.failures = failures
		return merged
	})
}

function mergeBaselinePasses(results: TestResult[]): BaselinePass[] | undefined {
	const found = new Map<string, string[]>()
	for (const result of results)
		for (const item of result.baselinePasses ?? []) {
			const cases = found.get(item.criterion) ?? []
			for (const id of item.cases) if (!cases.includes(id)) cases.push(id)
			found.set(item.criterion, cases)
		}
	const merged = [...found].map(([criterion, cases]) => ({ criterion, cases }))
	return merged.length ? merged : undefined
}

/**
 * The inputs of every batch as one, so accepting the combined result records what saving each batch did (#878). The
 * mapped type makes a field added to `InputHashes` a type error here until the merge says how it combines.
 */
function mergeInputs(results: TestResult[]): InputHashes | undefined {
	const presentInputs = results.flatMap((item) => (item.inputs ? [item.inputs] : []))
	if (!presentInputs.length) return undefined
	const record = <T>(pick: (item: InputHashes) => Record<string, T> | undefined) =>
		mergeRecords(presentInputs.map(pick))
	const unresolvedEdges = [...new Set(presentInputs.flatMap((item) => item.unresolvedEdges ?? []))].sort()
	const merged: { [K in keyof Required<InputHashes>]: InputHashes[K] | undefined } = {
		scopes: record((item) => item.scopes) ?? {},
		cases: record((item) => item.cases) ?? {},
		caseRuns: record((item) => item.caseRuns),
		runRecords: record((item) => item.runRecords),
		scopeOf: record((item) => item.scopeOf),
		inputs: record((item) => item.inputs),
		bases: record((item) => item.bases),
		outside: record((item) => item.outside),
		states: record((item) => item.states),
		unresolvedEdges: unresolvedEdges.length ? unresolvedEdges : undefined,
		reported: [...presentInputs].reverse().find((item) => item.reported)?.reported,
		baselines: record((item) => item.baselines),
		baselineParts: record((item) => item.baselineParts),
		baselineSkills: record((item) => item.baselineSkills),
		baselineFiles: record((item) => item.baselineFiles),
		baselineGrading: record((item) => item.baselineGrading),
	}
	return Object.fromEntries(Object.entries(merged).filter(([, value]) => value !== undefined)) as InputHashes
}

function mergeRecords<T>(records: (Record<string, T> | undefined)[]): Record<string, T> | undefined {
	const merged: Record<string, T> = {}
	for (const record of records) if (record) Object.assign(merged, record)
	return Object.keys(merged).length ? merged : undefined
}
