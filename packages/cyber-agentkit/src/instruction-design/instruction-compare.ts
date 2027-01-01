import {
	existsSync,
	mkdirSync,
	mkdtempSync,
	readdirSync,
	readFileSync,
	renameSync,
	rmSync,
	writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { stringify } from 'yaml'
import { promptfooConfig } from '../skill-design/promptfoo-config.js'
import { promptfooHookSource, promptfooProviderSource } from '../skill-design/promptfoo-provider-source.js'
import type { RunParts } from '../skill-design/run-reuse.js'
import { type PromptfooRun, pruneHistory, setupProblem, stem } from '../skill-design/skill-test.js'
import { type SkillTestHarness, skillTestHarness } from '../skill-design/skill-test-harness.js'
import type { TestPlan } from '../skill-design/test-plan.js'
import { type ProgressWatch, watchProgress } from '../skill-design/test-progress.js'
import {
	type Failure,
	type NotRun,
	type Reply,
	readPromptfooOutput,
	readReplies,
	type Status,
	type TestResult,
} from '../skill-design/test-result.js'
import type { SandboxSettings } from '../skill-design/test-sandbox.js'
import { type ArmRecord, armPlan, type CaseRecords, type CompareReuse, compareRuns } from './compare-reuse.js'
import { textHash, type Wording } from './wording.js'

/** The two arms of a comparison, in the order the author named the wordings. */
export const armLabels = ['A', 'B'] as const
export type ArmLabel = (typeof armLabels)[number]

/** One arm's count for a criterion: its runs that met it, of those that ran, against the threshold. */
export type ArmCount = { passed: number; ran: number; status: Status }

export type CompareCriterion = {
	id: string
	/** The outcome the criterion states, from the cases file. */
	statement: string
	/** `not-tested` (with a `reason`) when no run could decide it; else `tested`. */
	status: 'tested' | 'not-tested'
	reason?: string
	A?: ArmCount
	B?: ArmCount
	/** The arm whose pass rate is higher, or `tie`; absent when not tested or when an arm made no run. */
	winner?: ArmLabel | 'tie'
	failures?: { A?: Failure[]; B?: Failure[] }
}

/** What a run tried that its containment refused, with the arm that tried it. */
export type CompareBlocked = { case: string; arm: ArmLabel; run: number; what: string; target: string }

/** The saved result of `instruction compare`, kept as a `skill test` result is (`compare.md`). */
export type CompareResult = {
	version: 1
	/** The name its cases and results go under. */
	instruction: string
	at: string
	verification: string
	runs: number
	threshold: number
	/** The cases file, as the author named it or as found by default. */
	cases: string
	/** Each wording as named, with the hash of the text its runs loaded. */
	wordings: Record<ArmLabel, { source: string; sha256: string }>
	criteria: CompareCriterion[]
	/** What each case's runs in each wording rest on, and their counts, so a later comparison with more runs keeps them (#923). */
	caseRecords?: CaseRecords
	/** The cases that kept saved runs of both wordings and made only the rest, each with the `at` they come from (#923). */
	runsReused?: { case: string; from: string; runs: Record<ArmLabel, number>; added: Record<ArmLabel, number> }[]
	/** The cases asked for more runs than they have saved that ran them all again, each with why (#923). */
	runsRerun?: { case: string; reason: string }[]
	/** Each case's status in each arm: it passes when every criterion it tests meets the threshold there. */
	caseStatus: { case: string; A: Status; B: Status }[]
	/** The arm that won more criteria, or `tie`; `none` when no criterion was decided in both arms. */
	winner: ArmLabel | 'tie' | 'none'
	/** Criteria won by each arm, and tied. */
	score: { A: number; B: number; tie: number }
	notRun: NotRun[]
	blocked?: CompareBlocked[]
	/** What reached every run from the user's own setup, in words (#278); left out when nothing did. */
	leaks?: string
	cost?: number
	durationMs?: number
	totalRuns?: number
	/** The file beside this result holding the reply of every run, in both arms. */
	replies?: string
	evalId?: string
}

const rate = (count: ArmCount) => count.passed / count.ran

/** The arm with the higher pass rate, or `tie`; none when either arm made no run. */
function criterionWinner(a: ArmCount, b: ArmCount): ArmLabel | 'tie' | undefined {
	if (!a.ran || !b.ran) return undefined
	if (rate(a) === rate(b)) return 'tie'
	return rate(a) > rate(b) ? 'A' : 'B'
}

/**
 * Turns promptfoo's output into the comparison, reading each arm as `skill test` reads its arm with the skill, so a
 * criterion counts, passes, and fails the same way in both.
 */
export function readCompareOutput(
	output: unknown,
	plan: TestPlan,
	meta: {
		instruction: string
		at: string
		verification: string
		cases: string
		statements: Record<string, string>
		wordings: Record<ArmLabel, Wording>
		/** The saved runs each case keeps, and what each case's runs rest on (#923). */
		reuse?: CompareReuse | undefined
		records?: Record<string, Record<ArmLabel, RunParts>> | undefined
	},
): CompareResult {
	const kept = meta.reuse?.kept ?? {}
	const read = (main: ArmLabel, other: ArmLabel): TestResult =>
		readPromptfooOutput(output, armPlan(plan, kept, main), {
			skill: meta.instruction,
			at: meta.at,
			verification: meta.verification,
			baseline: other,
			baselineRan: false,
			arms: { main, other },
		})
	const a = read('A', 'B')
	const b = read('B', 'A')
	const score = { A: 0, B: 0, tie: 0 }
	const criteria: CompareCriterion[] = a.criteria.map((itemA) => {
		const itemB = b.criteria.find((item) => item.id === itemA.id)
		const statement = meta.statements[itemA.id] ?? ''
		if (itemA.status === 'not-tested')
			return { id: itemA.id, statement, status: 'not-tested', reason: itemA.reason ?? 'not tested' }
		const countA: ArmCount = { passed: itemA.passed ?? 0, ran: itemA.ran ?? 0, status: itemA.status }
		const countB: ArmCount = { passed: itemB?.passed ?? 0, ran: itemB?.ran ?? 0, status: itemB?.status ?? 'not-run' }
		const winner = criterionWinner(countA, countB)
		if (winner) score[winner === 'tie' ? 'tie' : winner]++
		const failures = {
			...(itemA.failures?.length ? { A: itemA.failures } : {}),
			...(itemB?.failures?.length ? { B: itemB.failures } : {}),
		}
		return {
			id: itemA.id,
			statement,
			status: 'tested',
			A: countA,
			B: countB,
			...(winner ? { winner } : {}),
			...(Object.keys(failures).length ? { failures } : {}),
		}
	})
	const decided = score.A + score.B + score.tie
	const winner: CompareResult['winner'] = !decided
		? 'none'
		: score.A === score.B
			? 'tie'
			: score.A > score.B
				? 'A'
				: 'B'
	const statusIn = (result: TestResult, id: string): Status =>
		result.cases.find((item) => item.case === id)?.status ?? 'not-run'
	const caseStatus = a.cases.map((item) => ({ case: item.case, A: item.status, B: statusIn(b, item.case) }))
	const rows = ((output as { results?: { results?: unknown[] } })?.results?.results ?? []) as {
		provider?: { label?: string }
		testCase?: { description?: string }
		repeatIndex?: number
		response?: { metadata?: { blocked?: { what: string; target: string }[] } }
	}[]
	const blocked: CompareBlocked[] = rows.flatMap((row) =>
		(row.response?.metadata?.blocked ?? []).map((item) => ({
			case: row.testCase?.description ?? '?',
			arm: (row.provider?.label === 'B' ? 'B' : 'A') as ArmLabel,
			run: (row.repeatIndex ?? 0) + 1,
			what: item.what,
			target: item.target,
		})),
	)
	const caseRecords = recordsOf({ A: a, B: b }, meta.records ?? {})
	const runsReused = a.cases.flatMap((item) => {
		const mine = kept[item.case]
		const other = b.cases.find((entry) => entry.case === item.case)
		return mine
			? [
					{
						case: item.case,
						from: mine.A.at,
						runs: { A: mine.A.runs, B: mine.B.runs },
						added: { A: item.runsReused?.added ?? 0, B: other?.runsReused?.added ?? 0 },
					},
				]
			: []
	})
	return {
		version: 1,
		instruction: meta.instruction,
		at: meta.at,
		verification: meta.verification,
		...(Object.keys(caseRecords).length ? { caseRecords } : {}),
		...(runsReused.length ? { runsReused } : {}),
		...(meta.reuse?.rerun.length ? { runsRerun: meta.reuse.rerun } : {}),
		runs: plan.runs,
		threshold: plan.threshold,
		cases: meta.cases,
		wordings: {
			A: { source: meta.wordings.A.source, sha256: textHash(meta.wordings.A.text) },
			B: { source: meta.wordings.B.source, sha256: textHash(meta.wordings.B.text) },
		},
		criteria,
		caseStatus,
		winner,
		score,
		notRun: a.notRun,
		...(blocked.length ? { blocked } : {}),
		...(a.cost ? { cost: a.cost } : {}),
	}
}

/** What a later comparison keeps: each case's counts in both wordings, for the cases both arms decided in full. */
function recordsOf(
	arms: Record<ArmLabel, TestResult>,
	records: Record<string, Record<ArmLabel, RunParts>>,
): CaseRecords {
	const stopped = new Set(armLabels.flatMap((label) => arms[label].incomplete?.left ?? []).map((item) => item.case))
	const armRecord = (label: ArmLabel, id: string, record: RunParts): ArmRecord | undefined => {
		const item = arms[label].cases.find((entry) => entry.case === id)
		if (!item?.ran || !item.criteria) return undefined
		const failures = Object.fromEntries(
			arms[label].criteria.flatMap((criterion) => {
				const mine = (criterion.failures ?? [])
					.filter((failure) => failure.case === id)
					.map((failure) => ({ ...failure, from: failure.from ?? arms[label].at }))
				return mine.length ? [[criterion.id, mine]] : []
			}),
		)
		return {
			record,
			runs: item.ran,
			passed: item.passed ?? 0,
			criteria: Object.fromEntries(
				Object.entries(item.criteria).map(([criterion, count]) => [
					criterion,
					{ passed: count.passed ?? 0, ran: count.ran ?? 0 },
				]),
			),
			...(item.cost?.skill ? { cost: item.cost.skill } : {}),
			...(Object.keys(failures).length ? { failures } : {}),
		}
	}
	return Object.fromEntries(
		Object.entries(records).flatMap(([id, record]): [string, CaseRecords[string]][] => {
			const A = armRecord('A', id, record.A)
			const B = armRecord('B', id, record.B)
			return A && B && !stopped.has(id) ? [[id, { A, B }]] : []
		}),
	)
}

/** The model ID each case's runs ran on, as the harness reported it (#567). */
function ranOn(output: unknown, plan: TestPlan): Record<string, string> {
	const read = readPromptfooOutput(output, plan, {
		skill: '',
		at: '',
		verification: '',
		baseline: 'B',
		baselineRan: false,
		arms: { main: 'A', other: 'B' },
	})
	return Object.fromEntries(
		read.cases.flatMap((item) => {
			const model = item.actualModel ?? read.actualModel
			return model ? [[item.case, model] as const] : []
		}),
	)
}

export type CompareOptions = {
	/** The saved runs each case keeps (#923). */
	reuse?: CompareReuse | undefined
	/** What each case's runs rest on, by case ID and wording, given what they ran on (#923). */
	records?: ((ranOn: Record<string, string>) => Record<string, Record<ArmLabel, RunParts>>) | undefined
	plan: TestPlan
	instruction: string
	cases: string
	statements: Record<string, string>
	wordings: Record<ArmLabel, Wording>
	model?: string | undefined
	judge?: string | undefined
	verification: string
	at: string
	run: PromptfooRun
	/** The harness each run drives; Claude Code when absent. */
	harness?: SkillTestHarness | undefined
	/** The sandbox settings each run takes, as `skill-design.test.sandbox` resolved them (#302). */
	sandbox: SandboxSettings
	progress?: Pick<ProgressWatch, 'write' | 'heartbeatMs' | 'pollMs' | 'now'> | undefined
}

/** Runs each case with each wording loaded as the harness's project instruction file, on promptfoo, and reads the comparison. */
export async function runCompare(
	options: CompareOptions,
): Promise<
	{ result: CompareResult; replies: Reply[]; warnings: string[] } | { problem: string; code?: 'login' | 'sandbox' }
> {
	const warnings: string[] = []
	if (options.wordings.A.text === options.wordings.B.text)
		warnings.push('the two wordings are the same text; any difference between them is noise')
	const folder = mkdtempSync(join(tmpdir(), 'instruction-compare-'))
	try {
		writeFileSync(join(folder, 'provider.mjs'), promptfooProviderSource)
		writeFileSync(join(folder, 'progress-hook.mjs'), promptfooHookSource)
		const progressFile = join(folder, 'progress.jsonl')
		const harness = options.harness ?? (skillTestHarness('claude-code') as SkillTestHarness)
		if (harness.leaks) warnings.push(`each ${harness.id} run still reads ${harness.leaks}`)
		if (!harness.isolation.containment)
			warnings.push(
				`instruction compare does not contain ${harness.id} runs: a run may read outside its folder, a case's \`network\` list does not apply, and the result lists nothing as blocked`,
			)
		const config = promptfooConfig(options.plan, {
			harness,
			skillName: options.instruction,
			skillFolder: '',
			arms: armLabels.map((label) => ({ label, arm: label, instruction: options.wordings[label].text })),
			description: `instruction compare: ${options.instruction}`,
			sandbox: options.sandbox,
			model: options.model,
			judge: options.judge,
			provider: './provider.mjs',
			progress: { file: progressFile, hook: './progress-hook.mjs' },
			armRuns: (item) => {
				const mine = options.reuse?.kept[item.id]
				return mine ? { A: options.plan.runs - mine.A.runs, B: options.plan.runs - mine.B.runs } : undefined
			},
		})
		writeFileSync(join(folder, 'promptfooconfig.yaml'), stringify(config))
		const started = Date.now()
		const total = compareRuns(options.plan, options.reuse?.kept)
		const watch = options.progress ? watchProgress({ ...options.progress, file: progressFile, total }) : undefined
		let ran: Awaited<ReturnType<PromptfooRun>>
		try {
			ran = await options.run(folder, 'promptfooconfig.yaml', 'output.json')
		} finally {
			watch?.stop()
		}
		const durationMs = Date.now() - started
		if ('problem' in ran) return { problem: `promptfoo did not run: ${ran.problem}` }
		const setup = setupProblem(ran.output)
		if (setup) return setup
		const result = readCompareOutput(ran.output, options.plan, {
			...options,
			records: options.records?.(ranOn(ran.output, options.plan)),
		})
		const evalId = (ran.output as { evalId?: unknown } | undefined)?.evalId
		return {
			result: {
				...result,
				durationMs,
				totalRuns: total,
				...(harness.leaks ? { leaks: harness.leaks } : {}),
				...(typeof evalId === 'string' && evalId ? { evalId } : {}),
			},
			replies: readReplies(ran.output, (label) => label ?? '?'),
			warnings,
		}
	} finally {
		rmSync(folder, { recursive: true, force: true })
	}
}

/** Where a comparison's results live: `.agents/instruction-design/results/<name>/` under the repository root, or home. */
export function compareResultsFolder(base: string, name: string): string {
	return join(base, '.agents', 'instruction-design', 'results', name)
}

/**
 * Saves the result as `skill test` saves its own: `latest.json`, the previous one moved beside it as `<its at>.json`,
 * the 5 most recent past results kept, every run's reply in `<its at>.replies.json`, and the results folder ignored by git.
 */
export function saveCompare(folder: string, result: CompareResult, replies?: Reply[]): CompareResult {
	mkdirSync(folder, { recursive: true })
	const ignore = join(folder, '..', '.gitignore')
	if (!existsSync(ignore)) writeFileSync(ignore, '*\n')
	const latest = join(folder, 'latest.json')
	if (existsSync(latest)) {
		const previous = JSON.parse(readFileSync(latest, 'utf8')) as { at: string }
		renameSync(latest, join(folder, `${stem(previous.at)}.json`))
	}
	const saved: CompareResult = { ...result }
	if (replies) {
		saved.replies = `${stem(result.at)}.replies.json`
		writeFileSync(join(folder, saved.replies), `${JSON.stringify(replies, null, '\t')}\n`)
	}
	writeFileSync(latest, `${JSON.stringify(saved, null, '\t')}\n`)
	pruneHistory(folder)
	return saved
}

/** The last saved comparison under a name, if there is one. */
export function readLatestCompare(folder: string): CompareResult | undefined {
	try {
		return JSON.parse(readFileSync(join(folder, 'latest.json'), 'utf8')) as CompareResult
	} catch {
		return undefined
	}
}

/** The last comparison saved under a name, and the repository root or home folder its results are kept under. */
export type SavedCompare = { base: string; name: string; result: CompareResult }

/** Whether a saved file holds what tells which texts it compared. */
const isCompared = (result: CompareResult | undefined): result is CompareResult =>
	armLabels.every((label) => typeof result?.wordings?.[label]?.sha256 === 'string')

/** The last comparison saved under each name in a base folder, namespace folders included, sorted by name. */
export function savedCompares(base: string): SavedCompare[] {
	const walk = (name: string): SavedCompare[] => {
		const folder = compareResultsFolder(base, name)
		if (!existsSync(folder)) return []
		const result = readLatestCompare(folder)
		return [
			...(isCompared(result) ? [{ base, name, result }] : []),
			...readdirSync(folder, { withFileTypes: true })
				.filter((entry) => entry.isDirectory())
				.flatMap((entry) => walk(name === '' ? entry.name : `${name}/${entry.name}`)),
		]
	}
	return walk('').sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0))
}

/** The line written before the first run: how many runs, and about how long and how much the last comparison took. */
export function comparePlanLine(
	plan: TestPlan,
	last?: Pick<CompareResult, 'durationMs' | 'cost' | 'totalRuns'> | undefined,
	kept: CompareReuse['kept'] = {},
): string {
	const total = compareRuns(plan, kept)
	const reusing = Object.keys(kept).length
		? `, ${Object.keys(kept).length} ${Object.keys(kept).length === 1 ? 'case keeps its' : 'cases keep their'} saved runs`
		: ''
	let line = `instruction compare: ${total} runs (${plan.cases.length} cases × ${plan.runs} runs × 2 wordings${reusing}); ${plan.concurrency} at once`
	const before: string[] = []
	if (last?.durationMs) {
		const minutes = last.durationMs / 60_000
		before.push(minutes < 1 ? `${Math.max(1, Math.round(last.durationMs / 1000))} s` : `${Math.round(minutes)} min`)
	}
	if (last?.cost) before.push(`$${last.cost.toFixed(2)}`)
	if (before.length)
		line +=
			last?.totalRuns === total
				? `; last time about ${before.join(', ')}`
				: `; last time ${last?.totalRuns ?? 'an unknown number of'} runs took about ${before.join(', ')}`
	return line
}
