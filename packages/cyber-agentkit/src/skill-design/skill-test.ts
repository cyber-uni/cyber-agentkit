import { execFile } from 'node:child_process'
import { createHash } from 'node:crypto'
import {
	existsSync,
	mkdirSync,
	mkdtempSync,
	readdirSync,
	readFileSync,
	renameSync,
	rmSync,
	statSync,
	writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { basename, dirname, isAbsolute, join, relative, resolve } from 'node:path'
import { stringify } from 'yaml'
import { writeJsonFile } from '../repository-format/write-json-file.js'
import { readAttestations } from './attestation.js'
import { besideProblems } from './beside-skills.js'
import { evalFolderNames, rootScope, triggerScope } from './eval-suite.js'
import {
	type EvalSet,
	type ExpectedEntry,
	type ExpectedFile,
	expectedView,
	finishedCases,
	fromLegacy,
	isExpectedFile,
	mergeEntries,
} from './expected-result.js'
import { judgeRubrics, labelsConfig, readAgreement, readLabels } from './judge-agreement.js'
import { allEntries, caseRanOn, entriesForModel, type RanOn } from './model-entries.js'
import { checkPluginsLoad, type DependencySources, type PluginList, resolveDependencyPlugins } from './plugin-load.js'
import { promptfooConfig, promptfooPackages } from './promptfoo-config.js'
import { promptfooHookSource, promptfooProviderSource } from './promptfoo-provider-source.js'
import type { CaseCost } from './run-cost.js'
import { recognizeSandboxFault } from './sandbox-faults.js'
import { installSandboxRuntime } from './script-sandbox-install.js'
import { readSkill, type SkillFiles } from './skill-files.js'
import { copyPlugin, evalFolders, findSkillPlugin, pluginSkills } from './skill-plugin.js'
import { type SkillTestHarness, skillTestHarness, subagentsWarning } from './skill-test-harness.js'
import { slashNamesSkill } from './slash-prompt.js'
import { combineBatchResults } from './test-batch-result.js'
import type { TestPlan } from './test-plan.js'
import { type ProgressWatch, plannedRuns, watchProgress } from './test-progress.js'
import {
	compareWithHistory,
	compareWithPrevious,
	limitReached,
	neverStarted,
	type Reply,
	type Row,
	type RunSlot,
	readPromptfooOutput,
	readReplies,
	readRows,
	type TestResult,
} from './test-result.js'
import { type RoundsRun, runRounds } from './test-rounds.js'
import { type SandboxSettings, sandboxLabel } from './test-sandbox.js'

/** Runs promptfoo on a config in a folder and answers its output JSON, or why it could not. */
export type PromptfooRun = (
	folder: string,
	config: string,
	output: string,
) => Promise<{ output: unknown } | { problem: string }>

/** promptfoo through pinned npx, with its telemetry and update check off, and the script sandbox installed for it. */
export const runPromptfoo: PromptfooRun = async (folder, config, output) => {
	const sandbox = await installSandboxRuntime(join(folder, 'script-sandbox'))
	if ('problem' in sandbox) return sandbox
	return new Promise((done) => {
		const args = ['-y', ...promptfooPackages.flatMap((name) => ['-p', name]), 'promptfoo', 'eval', '-c', config]
		args.push('--output', output, '--no-cache', '--no-progress-bar')
		execFile(
			process.platform === 'win32' ? 'npx.cmd' : 'npx',
			args,
			{
				cwd: folder,
				timeout: 60 * 60_000,
				maxBuffer: 64 * 1024 * 1024,
				env: {
					...process.env,
					PROMPTFOO_DISABLE_TELEMETRY: '1',
					PROMPTFOO_DISABLE_UPDATE: '1',
					SKILL_TEST_SANDBOX_CLI: sandbox.cli,
				},
			},
			(error, _stdout, stderr) => {
				// promptfoo exits non-zero when an assertion fails; the output file is the answer either way.
				const path = join(folder, output)
				if (existsSync(path)) return done({ output: JSON.parse(readFileSync(path, 'utf8')) })
				done({
					problem: (stderr || error?.message || 'promptfoo wrote no output').trim().split('\n').slice(-3).join(' '),
				})
			},
		)
	})
}

export type TestOptions = {
	plan: TestPlan
	/** Where the finished runs are kept when building the summary fails, so a paid run is never lost. */
	rescueFolder?: string | undefined
	skill: SkillFiles
	skillName: string
	baselineFolder?: string | undefined
	model?: string | undefined
	judge?: string | undefined
	verification: string
	at: string
	run: PromptfooRun
	/** The harness each run drives; Claude Code when absent. */
	harness?: SkillTestHarness | undefined
	/** The sandbox settings each run takes, as `skill-design.test.sandbox` resolved them (#302). */
	sandbox: SandboxSettings
	/** What each case's runs last cost, per arm, by case ID, from its expected entry; a run's cost cap grows from it (#394). */
	costs?: Record<string, CaseCost> | undefined
	/** Where progress lines go while promptfoo runs (R98, R99); without it the run reports none. */
	progress?: Pick<ProgressWatch, 'write' | 'heartbeatMs' | 'pollMs' | 'now'> | undefined
	/** Where the plugins the skill's plugin depends on are found; without it only `--plugin` folders, of which there are none. */
	dependencies?: DependencySources | undefined
	/** How the test checks that every plugin a run loads does load before it runs a case; without it, it does not check. */
	listPlugins?: PluginList | undefined
	/**
	 * Resume an incomplete result (R163): run only the runs it has `left`, and merge them with the `rows` it finished.
	 * `from` is its `at`, and `durationMs` how long it took.
	 */
	resume?: { rows: Row[]; left: RunSlot[]; from: string; durationMs?: number | undefined } | undefined
	/** The cases of each round, in run order (R241); every case in one round when absent. */
	rounds?: string[][] | undefined
	/** Run every round, even after one with a failed case (R248). */
	keepGoing?: boolean | undefined
}

/** The runs an incomplete result has left, as one slot per case and run, with the arms that run is left in. */
export function resumeSlots(left: RunSlot[]): { case: string; run: number; arms: string[] }[] {
	const slots = new Map<string, { case: string; run: number; arms: string[] }>()
	for (const item of left) {
		const key = `${item.case}|${item.run}`
		const slot = slots.get(key) ?? { case: item.case, run: item.run, arms: [] }
		if (!slot.arms.includes(item.arm)) slot.arms.push(item.arm)
		slots.set(key, slot)
	}
	return [...slots.values()]
}

/**
 * What a resume checks has not changed since the incomplete result (R163): the plan, apart from how many runs go at
 * once, and every file of the skill's folder but its expected and accepted results.
 */
export function testFingerprint(plan: TestPlan, skillFolder: string): string {
	const hash = createHash('sha256')
	const { concurrency: _concurrency, ...rest } = plan
	// Which cases reuse a baseline decides which runs are made; the result it is reused from does not (#551), since a
	// run the stopped test finished may have rewritten that entry. Why a baseline runs again changes no run (#562).
	// Grading saved baseline runs again makes no run either (#565).
	// The saved runs a case keeps decide which runs are made (#923), by their count alone.
	const cases = rest.cases.map(
		({ baselineFrom, baselineRerun: _rerun, baselineRegrade, reused, runsRerun: _runs, ...item }) => ({
			...item,
			...(baselineFrom || baselineRegrade ? { reusesBaseline: true } : {}),
			...(reused ? { reusesRuns: reused.runs } : {}),
		}),
	)
	hash.update(JSON.stringify({ ...rest, cases }))
	const walk = (folder: string): string[] =>
		readdirSync(folder, { withFileTypes: true })
			.flatMap((entry) => {
				const path = join(folder, entry.name)
				if (entry.isDirectory()) return walk(path)
				return entry.isFile() ? [path] : []
			})
			.sort()
	for (const path of walk(skillFolder)) {
		const name = relative(skillFolder, path).split('\\').join('/')
		if (/^evals\/([^/]+\/)?(expected\.json$|accepted\/)/.test(name)) continue
		hash.update(`\0${name}\0`)
		hash.update(readFileSync(path))
	}
	return hash.digest('hex')
}

/** The cases of `ids` whose finished runs fall below the threshold with no mark that says so (R244). */
export function failedCases(rows: unknown[], plan: TestPlan, ids: string[]): string[] {
	return readPromptfooOutput(
		{ results: { results: rows } },
		{ ...plan, cases: plan.cases.filter((item) => ids.includes(item.id)), notRun: [] },
		{ skill: '', at: '', verification: '', baseline: '', baselineRan: false },
	).cases.flatMap((item) => (item.status === 'fail' ? [item.case] : []))
}

/** The plan as if the cases a stop kept from running were never planned: its result covers the others only (R246). */
export function withoutCases(plan: TestPlan, ids: string[]): TestPlan {
	if (!ids.length) return plan
	const only = plan.only ?? [...plan.cases.map((item) => item.id), ...plan.notRun.map((item) => item.case)]
	return {
		...plan,
		cases: plan.cases.filter((item) => !ids.includes(item.id)),
		only: only.filter((id) => !ids.includes(id)),
	}
}

/** What a result says of its rounds; nothing when one round ran every case. */
export function roundsRun(
	of: number,
	ran: number,
	failed: string[],
	notReached: string[],
	problem?: string,
): RoundsRun | undefined {
	if (of < 2 && !notReached.length) return undefined
	return {
		ran,
		of,
		...(failed.length ? { failed } : {}),
		...(notReached.length ? { notReached } : {}),
		...(problem ? { problem } : {}),
	}
}

/** What a result run with `--no-baseline` says of its baseline (#551). */
export const noBaselineLabel = 'not run: the test ran with --no-baseline'

/** Why a test stopped before any run: a cause every run would share. */
export type TestProblemCode =
	| 'evals-invalid'
	| 'login'
	| 'sandbox'
	| 'dependency-missing'
	| 'plugin-load'
	| 'summary-failed'

/** Runs a plan and reads the result; the baseline falls back to a run without the skill when its folder holds no skill (R35). */
export async function runTest(
	options: TestOptions,
): Promise<
	| { result: TestResult; replies: Reply[]; rows: Row[]; warnings: string[] }
	| { problem: string; code?: TestProblemCode }
> {
	const warnings: string[] = []
	let baselineFolder = options.baselineFolder
	if (baselineFolder !== undefined && !readSkill(baselineFolder)) {
		warnings.push(`the baseline ${baselineFolder} holds no SKILL.md; results are reported without it`)
		baselineFolder = undefined
	}
	const folder = mkdtempSync(join(tmpdir(), 'skill-test-'))
	try {
		writeFileSync(join(folder, 'provider.mjs'), promptfooProviderSource)
		writeFileSync(join(folder, 'progress-hook.mjs'), promptfooHookSource)
		const progressFile = join(folder, 'progress.jsonl')
		const slots = options.resume ? resumeSlots(options.resume.left) : undefined
		// A skill developed in a plugin runs inside a copy of that plugin, with its references and other skills (R91).
		const found = findSkillPlugin(options.skill.folder)
		const harness = options.harness ?? (skillTestHarness('claude-code') as SkillTestHarness)
		let plugin:
			| {
					name: string
					withSkill: string
					baseline: string
					dependencies?: string[]
					dependencyNames?: string[]
					evals?: { at: string; from: string }[]
			  }
			| undefined
		if (found) {
			plugin = {
				name: found.name,
				withSkill: join(folder, 'plugin-with'),
				baseline: join(folder, 'plugin-baseline'),
				// The copies hold no eval folder (#574); a run's checks get them back from the original (#582).
				evals: evalFolders(found.root).map((from) => ({ at: relative(resolve(found.root), from), from })),
			}
			copyPlugin(found.root, plugin.withSkill)
			copyPlugin(found.root, plugin.baseline, options.skill.folder, baselineFolder)
		}
		// Only Claude Code lets a plugin declare the plugins it needs, and it does not start one without them (E-CC-X1,
		// E-CC-H10): both arms load them, and the test stops when one cannot be found or a plugin does not load.
		if (found && plugin && harness.id === 'claude-code') {
			const resolved = await resolveDependencyPlugins(found.root, found.name, options.dependencies ?? {})
			if ('problem' in resolved) return { code: 'dependency-missing', problem: resolved.problem }
			const dependencies = resolved.plugins.map((dependency) => {
				const path = join(folder, 'dependencies', dependency.name)
				copyPlugin(dependency.path, path)
				return { name: dependency.name, path }
			})
			plugin.dependencies = dependencies.map((dependency) => dependency.path)
			plugin.dependencyNames = dependencies.map((dependency) => dependency.name)
			// A `beside` skill may not take the name of a dependency's skill either (#803).
			const taken = besideProblems(
				options.skill.folder,
				options.plan.cases.map((item) => ({ id: item.id, beside: item.beside?.map(({ file }) => file) })),
				join(options.skill.folder, 'evals'),
				dependencies.flatMap((dependency) => pluginSkills(dependency.path)),
			)
			if (taken.length) return { code: 'evals-invalid', problem: taken.join('; ') }
			if (options.listPlugins)
				for (const path of [plugin.withSkill, plugin.baseline]) {
					const checked = await checkPluginsLoad([{ name: found.name, path }, ...dependencies], options.listPlugins)
					if (checked && 'problem' in checked) return { code: 'plugin-load', problem: checked.problem }
					if (checked) {
						warnings.push(checked.warning)
						break
					}
				}
		}
		if (harness.leaks) warnings.push(`each ${harness.id} run still reads ${harness.leaks}`)
		// Only a harness whose definition declares containment is held to the run's folder (R107).
		if (!harness.isolation.containment)
			warnings.push(
				`skill test does not contain ${harness.id} runs: a run may read outside its folder, a case's \`network\` list does not apply, and the result lists nothing as blocked`,
			)
		// A typed `/<skill>` makes no Skill call (#437); only a harness that records the expansion can grade it.
		if (!harness.isolation.slashCommandRecord) {
			const typed = options.plan.cases.filter(
				(item) => item.kind === 'trigger' && slashNamesSkill(item.prompt, options.skillName),
			)
			if (typed.length)
				warnings.push(
					`${harness.id} keeps no record of a slash command it expands, so a trigger case typed as one cannot be graded by it and counts as fired only if the run reads the skill: ${typed.map((item) => item.id).join(', ')}`,
				)
		}
		const subagents = subagentsWarning(harness, options.plan)
		if (subagents) warnings.push(subagents)
		if (found && !harness.isolation.pluginFlag)
			warnings.push(
				`${harness.id} has no flag to load a local plugin, so each run gets the skills of ${found.name} as project skills, without its references`,
			)
		const limitFile = join(folder, 'usage-limit.json')
		const rows: Row[] = options.resume ? options.resume.rows.filter((row) => !limitReached(row)) : []
		const outputs: unknown[] = []
		const call = async (cases: string[]): Promise<{ rows: Row[] } | { problem: string; code?: TestProblemCode }> => {
			const config = promptfooConfig(
				{ ...options.plan, cases: options.plan.cases.filter((item) => cases.includes(item.id)) },
				{
					harness,
					plugin,
					skillName: options.skillName,
					skillFolder: options.skill.folder,
					baselineFolder,
					model: options.model,
					judge: options.judge,
					provider: './provider.mjs',
					progress: { file: progressFile, hook: './progress-hook.mjs' },
					limitFile,
					slots: slots?.filter((slot) => cases.includes(slot.case)),
					sandbox: options.sandbox,
					costs: options.costs,
				},
			)
			writeFileSync(join(folder, 'promptfooconfig.yaml'), stringify(config))
			// The answer of the round before must never be read as this one's.
			rmSync(join(folder, 'output.json'), { force: true })
			const ran = await options.run(folder, 'promptfooconfig.yaml', 'output.json')
			if ('problem' in ran) return { problem: `promptfoo did not run: ${ran.problem}` }
			const setup = setupProblem(ran.output)
			if (setup) return setup
			outputs.push(ran.output)
			const fresh = readRows(ran.output)
			if (!options.resume) return { rows: fresh }
			// A resume's runs take the numbers of the runs they stand for, beside the runs the incomplete result finished.
			return {
				rows: fresh
					.filter((row) => !row.response?.metadata?.skipped)
					.map((row) => {
						const run = Number(row.testCase?.vars?.__run)
						return Number.isInteger(run) && run > 0 ? { ...row, repeatIndex: run - 1 } : row
					}),
			}
		}
		const started = Date.now()
		const watch = options.progress
			? watchProgress({
					...options.progress,
					file: progressFile,
					total: options.resume ? options.resume.left.length : plannedRuns(options.plan),
				})
			: undefined
		const planned = (options.rounds ?? [options.plan.cases.map((item) => item.id)])
			.map((round) => (slots ? round.filter((id) => slots.some((slot) => slot.case === id)) : round))
			.filter((round, _index, all) => round.length || all.length === 1)
		let broken: { problem: string; code?: TestProblemCode } | undefined
		let limited = false
		// A round whose output cannot be read stops the rounds, and the summary below says so and keeps the runs (#401).
		let unread: { error: unknown } | undefined
		let ended: { ran: number; failed: string[] }
		try {
			ended = await runRounds(
				planned,
				async (cases, number) => {
					if (planned.length > 1) options.progress?.write(`round ${number} of ${planned.length}: ${cases.join(', ')}`)
					let ran: Awaited<ReturnType<typeof call>>
					let failed: string[]
					try {
						ran = await call(cases)
						if ('problem' in ran) {
							broken = ran
							return { failed: [], stop: true }
						}
						rows.push(...ran.rows)
						failed = failedCases(rows, options.plan, cases)
					} catch (error) {
						if (outputs.length < number) throw error
						unread = { error }
						return { failed: [], stop: true }
					}
					// A failure decides over the limit (R245). Otherwise no later round starts, and its runs count as left (R162).
					const reached = ran.rows.find(limitReached)
					if (reached && (!failed.length || options.keepGoing)) {
						limited = true
						rows.push(...neverStarted(options.plan, planned.slice(number).flat(), reached, options.resume?.left))
						return { failed, stop: true }
					}
					return { failed }
				},
				options.keepGoing,
			)
		} finally {
			watch?.stop()
		}
		const durationMs = Date.now() - started + (options.resume?.durationMs ?? 0)
		// Nothing was paid for before the first round broke; a later one keeps what the rounds before it ran.
		if (broken && ended.ran === 1) return broken
		if (broken) warnings.push(`round ${ended.ran} of ${planned.length} did not run: ${broken.problem}`)
		const later = limited ? [] : planned.slice(broken ? ended.ran - 1 : ended.ran).flat()
		const notReached = options.plan.cases
			.map((item) => item.id)
			.filter((id) => later.includes(id) || (!!options.resume && !rows.some((row) => row.testCase?.description === id)))
		const plan = withoutCases(options.plan, notReached)
		let stage = 'reading the runs'
		try {
			if (unread) throw unread.error
			const dropped = options.baselineFolder !== undefined && baselineFolder === undefined
			const kept = rows.filter((row) => !notReached.includes(row.testCase?.description ?? ''))
			const output = { results: { results: kept } }
			stage = 'building the result'
			const result = readPromptfooOutput(output, plan, {
				skill: options.skillName,
				at: options.at,
				verification: options.verification,
				baseline: options.plan.noBaseline
					? noBaselineLabel
					: plan.compare
						? plan.compare
						: baselineFolder
							? `the skill at ${baselineFolder}`
							: dropped
								? 'not run: the baseline folder holds no skill'
								: 'without the skill',
				baselineRan: !dropped,
			})
			stage = 'reading the replies'
			const replies = readReplies(output)
			stage = 'grading the labeled replies'
			const agreement = await gradeLabels(options, harness, folder, warnings)
			const evalIds = outputs.flatMap((item) => {
				const id = (item as { evalId?: unknown } | undefined)?.evalId
				return typeof id === 'string' && id ? [id] : []
			})
			const rounds = roundsRun(
				planned.length,
				broken ? ended.ran - 1 : ended.ran,
				ended.failed,
				notReached,
				broken?.problem,
			)
			return {
				result: {
					...result,
					...(agreement ? { agreement } : {}),
					...(sandboxLabel(options.sandbox) ? { sandbox: sandboxLabel(options.sandbox) } : {}),
					...(harness.leaks ? { leaks: harness.leaks } : {}),
					durationMs,
					totalRuns: plannedRuns(plan),
					...(rounds ? { rounds } : {}),
					...(evalIds.length === 1 ? { evalId: evalIds[0] as string } : evalIds.length ? { evalIds } : {}),
					...(options.resume ? { resumedFrom: options.resume.from } : {}),
				},
				replies,
				rows: kept,
				warnings,
			}
		} catch (error) {
			// The runs are paid for: keep them, and say which part of the summary could not be built.
			const message = error instanceof Error ? error.message : String(error)
			const file = keepRuns(options.rescueFolder, options.at, outputs.length === 1 ? outputs[0] : outputs)
			return {
				code: 'summary-failed',
				problem: `the runs finished but ${stage} failed: ${message}${file ? `; the runs are kept in ${file}` : ''}`,
			}
		}
	} finally {
		rmSync(folder, { recursive: true, force: true })
	}
}

/**
 * Grades the replies a person labeled in `evals/labels.yaml` with the same judge and rubric as the run, so the result
 * shows how often the judge agrees (#495). Nothing runs without a judge, a label, or a criterion with a `judge` rubric
 * in a case that ran; a failed grading is a warning, never a failed test.
 */
async function gradeLabels(options: TestOptions, harness: SkillTestHarness, folder: string, warnings: string[]) {
	const judge = options.plan.judge
	if (!judge || options.resume) return undefined
	const rubrics = judgeRubrics(options.plan)
	const labels = Object.fromEntries(Object.entries(readLabels(options.skill.folder)).filter(([id]) => id in rubrics))
	if (!Object.keys(labels).length) return undefined
	for (const [id, item] of Object.entries(rubrics))
		if (id in labels && item.others)
			warnings.push(
				`${id} has ${item.others + 1} different judge rubrics; its labeled replies are graded with the first, in the first case that holds it`,
			)
	writeFileSync(
		join(folder, 'labels.yaml'),
		stringify(
			labelsConfig(labels, rubrics, {
				harness,
				judge,
				provider: './provider.mjs',
				timeout: options.plan.timeout,
				skillName: options.skillName,
			}),
		),
	)
	const ran = await options.run(folder, 'labels.yaml', 'labels-output.json')
	if ('problem' in ran) {
		warnings.push(`labels-not-graded: the labeled replies could not be graded: ${ran.problem}`)
		return undefined
	}
	const agreement = readAgreement(ran.output, labels, rubrics, judge)
	return Object.keys(agreement).length ? agreement : undefined
}

/** Writes a run's raw output beside the results, answering where, or undefined when there is no folder or the write fails. */
function keepRuns(folder: string | undefined, at: string, output: unknown): string | undefined {
	if (!folder) return undefined
	try {
		mkdirSync(folder, { recursive: true })
		const path = join(folder, `${stem(at)}.raw-runs.json`)
		writeFileSync(path, `${JSON.stringify(output)}\n`)
		return path
	} catch {
		return undefined
	}
}

/**
 * A cause every run shares, said in plain words instead of one "not run" per run: the provider found the runs are not
 * logged in (its reason starts with `login: `), or Claude Code's sandbox could not start, so no command could be
 * contained (R107, R108).
 */
export function setupProblem(output: unknown): { problem: string; code: 'login' | 'sandbox' } | undefined {
	const rows = ((output as { results?: { results?: { response?: { error?: string } }[] } })?.results?.results ??
		[]) as { response?: { error?: string } }[]
	const errors = rows.map((row) => row.response?.error).filter((error): error is string => !!error)
	const login = errors.find((error) => error.startsWith('login: '))
	if (login) return { code: 'login', problem: login.slice('login: '.length) }
	// The provider's own word that the script sandbox cannot start (R157): no setup script or script check runs.
	const scripts = errors.find((error) => error.startsWith('sandbox: '))
	if (scripts) return { code: 'sandbox', problem: scripts.slice('sandbox: '.length) }
	// A known fault that broke one run's shell is that run's sandbox failure (R154), not a sandbox that could not start.
	const sandbox = errors.find(
		(error) =>
			!recognizeSandboxFault(error) &&
			!error.startsWith('setup script failed: ') &&
			/sandbox/i.test(error) &&
			/unavailable|cannot|missing|not supported|bubblewrap|bwrap/i.test(error),
	)
	if (sandbox)
		return {
			code: 'sandbox',
			problem: `Claude Code's sandbox could not start, so no run can be contained: ${sandbox.split('\n')[0]}. On Linux and WSL it needs bubblewrap and socat installed.`,
		}
	return undefined
}

/** Where a skill's results live: `.agents/skill-design/results/<skill>/` under the repository root, or the home folder. */
export function resultsFolder(base: string, skill: string): string {
	return join(base, '.agents', 'skill-design', 'results', skill)
}

/**
 * The skill's expected result, written by an author's `--accept`, or by the first run that passes when there is none
 * (R80): `evals/expected.json`, which holds the entries of the trigger and root scopes, the settings of the last write,
 * and the attested passes. Each eval folder's scope keeps its own beside its cases (`scopeExpectedPath`, R181).
 */
export function expectedPath(skillFolder: string): string {
	return join(skillFolder, 'evals', 'expected.json')
}

/**
 * Where one scope's expected result lives (R181): `evals/<scope>/expected.json` for the scope of an instructions file,
 * `evals/expected.json` for the trigger and root scopes.
 */
export function scopeExpectedPath(skillFolder: string, scope: string): string {
	return scope === triggerScope || scope === rootScope
		? expectedPath(skillFolder)
		: join(skillFolder, 'evals', scope, 'expected.json')
}

/** Each eval folder of the skill that holds an expected result of its own, by scope name. */
function scopeExpectedFiles(skillFolder: string): { scope: string; path: string }[] {
	return evalFolderNames(skillFolder).flatMap((scope) => {
		const path = scopeExpectedPath(skillFolder, scope)
		return existsSync(path) ? [{ scope, path }] : []
	})
}

function readJson(path: string): unknown {
	try {
		return JSON.parse(readFileSync(path, 'utf8'))
	} catch {
		return undefined
	}
}

/**
 * The skill's expected result laid out as a saved result (`expectedView`): the per-case form with each criterion
 * computed from its entries (R182), or a version 1 file as it is. With eval folders that keep their own, it is every
 * scope's entries as one. With `ranOn`, each case is read from the entry of the model it names when there is one (#575). A file that holds only attested passes (#323), or that cannot be read, holds none.
 */
export function readExpected(skillFolder: string, ranOn?: (id: string) => RanOn): TestResult | undefined {
	if (!scopeExpectedFiles(skillFolder).length) return readResult(expectedPath(skillFolder), ranOn)
	const file = readExpectedFile(skillFolder, undefined)
	return file ? expectedView(ranOn ? entriesForModel(file, ranOn) : file) : undefined
}

/**
 * The skill's expected result in the per-case form, for a write to merge into: `evals/expected.json` with the entries
 * of each eval folder's own (R181), in `evalSet`'s order when given. A version 1 file is read as entries (`fromLegacy`),
 * with `evalSet` telling which criteria each case tests; it is the single-file form, whose entries all live at the root.
 * Undefined when no file holds a run result.
 */
export function readExpectedFile(skillFolder: string, evalSet: EvalSet | undefined): ExpectedFile | undefined {
	const value = readJson(expectedPath(skillFolder))
	let root: ExpectedFile | undefined
	if (isExpectedFile(value)) root = value
	else {
		const old = expectedView(value)
		root = old ? fromLegacy(old, evalSet) : undefined
	}
	const parts = scopeExpectedFiles(skillFolder).flatMap(({ path }) => {
		const part = readJson(path)
		return isExpectedFile(part) ? [part] : []
	})
	if (!parts.length) return root
	const base = root ?? (parts[0] as ExpectedFile)
	const entries: Record<string, ExpectedEntry> = { ...(root?.entries ?? {}) }
	const otherModels: Record<string, ExpectedEntry[]> = { ...(root?.otherModels ?? {}) }
	let inputs: Record<string, Record<string, string>> = { ...(root?.inputs ?? {}) }
	for (const part of parts) {
		Object.assign(entries, part.entries)
		Object.assign(otherModels, part.otherModels)
		inputs = { ...inputs, ...(part.inputs ?? {}) }
	}
	const ordered = evalSet
		? Object.fromEntries([
				...evalSet.cases.flatMap((c) => (entries[c.id] ? [[c.id, entries[c.id] as ExpectedEntry]] : [])),
				...Object.entries(entries).filter(([id]) => !evalSet.cases.some((c) => c.id === id)),
			])
		: entries
	const { inputs: _inputs, otherModels: _otherModels, ...rest } = base
	return {
		...rest,
		entries: ordered,
		...(Object.keys(otherModels).length ? { otherModels } : {}),
		...(Object.keys(inputs).length ? { inputs } : {}),
	}
}

/**
 * Where a scope's past accepted results live, each as `<its at>.json`, beside its expected result: `evals/accepted/`
 * for the trigger and root scopes, `evals/<scope>/accepted/` for an eval folder's.
 */
export function acceptedFolder(skillFolder: string, scope: string = rootScope): string {
	return join(scopeExpectedPath(skillFolder, scope), '..', 'accepted')
}

/** How many past accepted results each scope keeps in its `accepted/` folder beside its expected result, the newest. */
export const keptAcceptedResults = 3

/**
 * The skill's kept accepted results, every scope's, oldest first, with the expected result last; a file that cannot be
 * read is skipped. With `ranOn`, each is read as `readExpected` reads the expected one. A past result of one eval folder holds that scope's cases only, which is all a case's trend reads.
 */
export function acceptedHistory(skillFolder: string, ranOn?: (id: string) => RanOn): TestResult[] {
	const scopes = [rootScope, ...evalFolderNames(skillFolder)]
	const past = scopes
		.flatMap((scope) => {
			const folder = acceptedFolder(skillFolder, scope)
			return existsSync(folder)
				? readdirSync(folder)
						.filter((name) => name.endsWith('.json'))
						.map((name) => ({ name, path: join(folder, name) }))
				: []
		})
		.sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0))
		.flatMap(({ path }) => {
			const read = readResult(path, ranOn)
			return read ? [read] : []
		})
	const expected = readExpected(skillFolder, ranOn)
	return expected ? [...past, expected] : past
}

function readResult(path: string, ranOn?: (id: string) => RanOn): TestResult | undefined {
	try {
		const value: unknown = JSON.parse(readFileSync(path, 'utf8'))
		return expectedView(ranOn && isExpectedFile(value) ? entriesForModel(value, ranOn) : value)
	} catch {
		return undefined
	}
}

/** The file name a result saved at `at` is kept under once a newer one replaces it. */
export function stem(at: string): string {
	return at.replace(/[:]/g, '-')
}

/**
 * Saves the result as `latest.json`, moving the previous one beside it as `<its at>.json`, and adds the cases that
 * changed since the skill's expected result, else the previous one. Every run's reply goes beside it in
 * `<its at>.replies.json`, which the result names (R138).
 */
export function saveResult(
	folder: string,
	result: TestResult,
	skillFolder: string,
	replies?: Reply[],
	rows?: Row[],
): TestResult {
	mkdirSync(folder, { recursive: true })
	// Each run's result stays local: the results folder ignores itself.
	const ignore = join(folder, '..', '.gitignore')
	if (!existsSync(ignore)) writeFileSync(ignore, '*\n')
	const latest = join(folder, 'latest.json')
	let previous: TestResult | undefined
	if (existsSync(latest)) {
		previous = JSON.parse(readFileSync(latest, 'utf8')) as TestResult
		renameSync(latest, join(folder, `${stem(previous.at)}.json`))
	}
	// The result is compared with the entries of the model it ran on, where there are any (#575).
	const ranOn = (id: string) => caseRanOn(result, id)
	const expected = readExpected(skillFolder, ranOn)
	const ran = new Set(finishedCases(result))
	const carried = (expected?.cases ?? []).flatMap((item) =>
		item.carried && ran.has(item.case) ? [{ case: item.case, reason: item.carried.reason }] : [],
	)
	const compared = expected
		? {
				...compareWithPrevious(result, expected, 'expected', entryDefinitions(skillFolder, ranOn)),
				...(carried.length ? { comparedCarried: carried } : {}),
			}
		: compareWithPrevious(result, previous, 'previous')
	const saved: TestResult = {
		...compareWithHistory(compared, acceptedHistory(skillFolder, ranOn)),
		folder: skillFolder,
	}
	if (replies) {
		saved.replies = `${stem(result.at)}.replies.json`
		writeFileSync(join(folder, saved.replies), `${JSON.stringify(replies, null, '\t')}\n`)
	}
	// An incomplete result keeps the runs it finished beside it, for a resume to merge with its own (R163).
	if (saved.incomplete && rows) {
		saved.incomplete = { ...saved.incomplete, runs: `${stem(result.at)}.runs.json` }
		writeFileSync(join(folder, saved.incomplete.runs as string), `${JSON.stringify(rows)}\n`)
	}
	writeFileSync(latest, `${JSON.stringify(saved, null, '\t')}\n`)
	pruneHistory(folder)
	removeVanished(join(folder, '..'), basename(folder))
	return saved
}

/** The hash of each case's own definition when its expected entry was recorded; a carried one takes the current hash. */
function entryDefinitions(skillFolder: string, ranOn: (id: string) => RanOn): Record<string, string> {
	return Object.fromEntries(
		Object.entries(entriesForModel(readExpectedFile(skillFolder, undefined), ranOn)?.entries ?? {}).flatMap(
			([id, entry]) => (entry.hashes ? [[id, entry.hashes.case]] : []),
		),
	)
}

/** Report fields added after a result is saved. The combined batch file is a saved result, so they stay off it (#638). */
function withoutReportFields(result: TestResult): TestResult {
	const saved = { ...result }
	delete saved.expectedWritten
	delete saved.notSavedAsExpected
	delete saved.expectedHeld
	delete saved.overLimit
	delete saved.models
	delete saved.exitReasons
	delete saved.attested
	return saved
}

/**
 * The batch just saved, with the replies it wrote. Read them now: the next batch's save keeps only the newest past
 * results, and drops the older reply files (#638).
 */
export function holdBatchResult(folder: string, result: TestResult): { result: TestResult; replies: Reply[] } {
	const saved = withoutReportFields(result)
	if (!saved.replies) return { result: saved, replies: [] }
	try {
		const parsed = JSON.parse(readFileSync(join(folder, saved.replies), 'utf8'))
		return { result: saved, replies: Array.isArray(parsed) ? (parsed as Reply[]) : [] }
	} catch {
		return { result: saved, replies: [] }
	}
}

/**
 * Rewrites the last saved result so it holds every batch of this command (#638). Each batch already saved the cases
 * that passed. The last batch's resume record stays, so a usage limit still resumes that batch.
 */
export function saveCombinedBatches(folder: string, batches: { result: TestResult; replies: Reply[] }[]): TestResult {
	const combined = combineBatchResults(batches.map((item) => item.result))
	const replies = batches.flatMap((item) => item.replies)
	if (replies.length) {
		combined.replies = combined.replies ?? `${stem(combined.at)}.replies.json`
		writeFileSync(join(folder, combined.replies), `${JSON.stringify(replies, null, '\t')}\n`)
	}
	writeFileSync(join(folder, 'latest.json'), `${JSON.stringify(combined, null, '\t')}\n`)
	return combined
}

/** How many past results (`<at>.json`) a skill keeps beside `latest.json`. */
export const keptPastResults = 5

/**
 * Deletes all but the most recent past results of one skill, and the replies of every result it no longer keeps. Only
 * the latest result's runs file stays: a resume reads no other (R163).
 */
export function pruneHistory(folder: string): void {
	const names = readdirSync(folder)
	const past = names
		.filter(
			(name) =>
				name.endsWith('.json') &&
				!name.endsWith('.replies.json') &&
				!name.endsWith('.runs.json') &&
				name !== 'latest.json',
		)
		.sort()
	const dropped = past.slice(0, Math.max(0, past.length - keptPastResults))
	for (const name of dropped) rmSync(join(folder, name), { force: true })
	const kept = new Set(past.slice(dropped.length).map((name) => name.slice(0, -'.json'.length)))
	const latest = readLatest(folder)
	if (latest?.at) kept.add(stem(latest.at))
	for (const name of names) {
		if (name.endsWith('.replies.json') && !kept.has(name.slice(0, -'.replies.json'.length)))
			rmSync(join(folder, name), { force: true })
		if (name.endsWith('.runs.json') && name !== latest?.incomplete?.runs) rmSync(join(folder, name), { force: true })
	}
}

/**
 * Deletes the results folder of every other skill whose `latest.json` names a skill folder that no longer exists.
 * A folder whose `latest.json` is missing, unparsable, or has no `folder` is left alone.
 */
function removeVanished(resultsRoot: string, current: string): void {
	for (const entry of readdirSync(resultsRoot, { withFileTypes: true })) {
		if (!entry.isDirectory() || entry.name === current) continue
		try {
			const latest = JSON.parse(readFileSync(join(resultsRoot, entry.name, 'latest.json'), 'utf8')) as {
				folder?: unknown
			}
			if (typeof latest.folder === 'string' && latest.folder !== '' && !existsSync(latest.folder))
				rmSync(join(resultsRoot, entry.name), { recursive: true, force: true })
		} catch {}
	}
}

/**
 * Writes the entries of `cases` from a saved result into the skill's expected result (R181), leaving every other entry
 * as it was and dropping the entry of a case `evalSet` no longer holds. Each entry keeps what a run decided, never its
 * replies or an absolute path, since the file is committed. Each scope's entries go to its own file
 * (`writeExpectedFile`). When the write replaces or drops an entry a file holds, that file moves to its scope's
 * `accepted/<its at>.json` first, unless it is the same run, and only the newest `keptAcceptedResults` stay there. A
 * write of no case changes nothing. `lead` is `mergeEntries`'s.
 */
export function acceptResult(
	result: TestResult,
	skillFolder: string,
	cases: string[] = finishedCases(result),
	evalSet?: EvalSet,
	lead: 'always' | 'when-stale' = 'always',
): { path: string; written: string[]; dropped: string[] } {
	const path = expectedPath(skillFolder)
	const previous = readExpectedFile(skillFolder, evalSet)
	const merged = mergeEntries(previous, result, cases, evalSet, lead)
	if (!merged.written.length && !merged.dropped.length) return { path, written: [], dropped: [] }
	// The passes the author attested (#323) outlive the expected result they were recorded beside.
	const attested = readAttestations(skillFolder)
	const changed = new Set([...merged.replaced, ...merged.dropped])
	for (const stored of storedExpected(skillFolder)) {
		if (stored.at === result.at || !stored.ids.some((id) => changed.has(id))) continue
		const folder = acceptedFolder(skillFolder, stored.scope)
		mkdirSync(folder, { recursive: true })
		renameSync(stored.path, join(folder, `${stem(stored.at)}.json`))
		pruneAccepted(folder)
	}
	writeExpectedFile(skillFolder, merged.file, attested)
	return { path, written: merged.written, dropped: merged.dropped }
}

/** Each expected result file the skill holds now, with its scope, when it was written, and the cases it has entries of. */
function storedExpected(skillFolder: string): { scope: string; path: string; at: string; ids: string[] }[] {
	return [{ scope: rootScope, path: expectedPath(skillFolder) }, ...scopeExpectedFiles(skillFolder)].flatMap(
		({ scope, path }) => {
			const value = readJson(path)
			if (isExpectedFile(value)) return [{ scope, path, at: value.at, ids: Object.keys(value.entries) }]
			const old = expectedView(value)
			return old ? [{ scope, path, at: old.at, ids: old.cases.map((item) => item.case) }] : []
		},
	)
}

/**
 * Writes the per-case expected result as it is, one file per scope (R181): the entries of each eval folder's scope to
 * `evals/<scope>/expected.json`, and the trigger and root entries, with the passes the author attested (#323), those in
 * the file now by default, to `evals/expected.json`. An entry of a scope with no eval folder stays at the root. An eval
 * folder left with no entry has its file removed. Answers each file it wrote, the root's first.
 */
export function writeExpectedFile(
	skillFolder: string,
	file: ExpectedFile,
	attested = readAttestations(skillFolder),
): string[] {
	const { attested: _attested, entries, otherModels, inputs, ...rest } = file
	const folders = new Set(evalFolderNames(skillFolder))
	const byScope = new Map<string, Record<string, ExpectedEntry>>([[rootScope, {}]])
	for (const scope of folders) byScope.set(scope, {})
	for (const [id, entry] of Object.entries(entries)) {
		const scope = folders.has(entry.scope) ? entry.scope : rootScope
		;(byScope.get(scope) as Record<string, ExpectedEntry>)[id] = entry
	}
	const written: string[] = []
	for (const [scope, own] of byScope) {
		const path = scopeExpectedPath(skillFolder, scope)
		if (scope !== rootScope && !Object.keys(own).length) {
			rmSync(path, { force: true })
			continue
		}
		const others = Object.fromEntries(Object.entries(otherModels ?? {}).filter(([id]) => id in own))
		const held = { entries: own, ...(Object.keys(others).length ? { otherModels: others } : {}) }
		const used = new Set(allEntries(held).flatMap((entry) => (entry.hashes ? [entry.hashes.scope] : [])))
		const kept = Object.fromEntries(Object.entries(inputs ?? {}).filter(([hash]) => used.has(hash)))
		const part = { ...rest, ...held, ...(Object.keys(kept).length ? { inputs: kept } : {}) }
		writeJsonFile(path, scope === rootScope && attested.length ? { ...part, attested } : part)
		written.push(path)
	}
	return written
}

/** Deletes all but the newest `keptAcceptedResults` past accepted results of one scope; its expected result is never one. */
function pruneAccepted(folder: string): void {
	if (!existsSync(folder)) return
	const past = readdirSync(folder)
		.filter((name) => name.endsWith('.json'))
		.sort()
	for (const name of past.slice(0, Math.max(0, past.length - keptAcceptedResults)))
		rmSync(join(folder, name), { force: true })
}

/** The last saved result of a skill, if there is one. */
export function readLatest(folder: string): TestResult | undefined {
	const latest = join(folder, 'latest.json')
	return existsSync(latest) ? (JSON.parse(readFileSync(latest, 'utf8')) as TestResult) : undefined
}

/** A saved test result and the file it was read from. */
export type SavedResult = { result: TestResult; path: string }

/** Why `lookupSavedResult` could not choose a result. */
export type ResultLookupProblem = 'no-result' | 'result-missing' | 'result-unreadable' | 'case-not-in-result'

/** A result file: `latest.json` or `<at>.json`, never a replies or runs file beside one. */
export function isSavedResultName(name: string): boolean {
	return name.endsWith('.json') && !name.endsWith('.replies.json') && !name.endsWith('.runs.json')
}

/** Whether `result` ran `caseId`: the case is among its outcome cases or its trigger cases. */
export function resultRanCase(result: TestResult, caseId: string): boolean {
	return (
		(result.cases ?? []).some((item) => item.case === caseId) ||
		(result.trigger ?? []).some((item) => item.case === caseId)
	)
}

/** The skill's saved results, newest first by `at`. A file that cannot be read, or has no `at`, is left out. */
export function listSavedResults(folder: string): SavedResult[] {
	if (!existsSync(folder)) return []
	const found: SavedResult[] = []
	for (const name of readdirSync(folder)) {
		if (!isSavedResultName(name)) continue
		try {
			const result = JSON.parse(readFileSync(join(folder, name), 'utf8')) as TestResult
			if (typeof result?.at === 'string') found.push({ result, path: join(folder, name) })
		} catch {}
	}
	return found.sort((a, b) => {
		if (a.result.at !== b.result.at) return a.result.at < b.result.at ? 1 : -1
		return (basename(b.path) === 'latest.json' ? 1 : 0) - (basename(a.path) === 'latest.json' ? 1 : 0)
	})
}

function isFile(path: string): boolean {
	try {
		return statSync(path).isFile()
	} catch {
		return false
	}
}

/** `file` as given when it is a file, else that name inside the skill's results folder. */
function resolveResultPath(folder: string, file: string): string | undefined {
	const direct = isAbsolute(file) ? file : resolve(file)
	if (isFile(direct)) return direct
	const named = join(folder, file)
	return named !== direct && isFile(named) ? named : undefined
}

/**
 * The saved result `skill triage`, `skill rescore`, and `skill accept` read (#626). `file` is `--result` and is read
 * as named. Otherwise the newest saved result, or, when `caseId` is given, the newest one that ran that case.
 */
export function lookupSavedResult(
	folder: string,
	options: { caseId?: string; file?: string } = {},
): { ok: true; saved: SavedResult } | { ok: false; code: ResultLookupProblem } {
	if (options.file !== undefined) {
		const path = resolveResultPath(folder, options.file)
		if (!path) return { ok: false, code: 'result-missing' }
		try {
			const result = JSON.parse(readFileSync(path, 'utf8')) as TestResult
			if (typeof result?.at !== 'string') return { ok: false, code: 'result-unreadable' }
			if (options.caseId !== undefined && !resultRanCase(result, options.caseId))
				return { ok: false, code: 'case-not-in-result' }
			return { ok: true, saved: { result, path } }
		} catch {
			return { ok: false, code: 'result-unreadable' }
		}
	}
	const saved = listSavedResults(folder)
	if (!saved.length) return { ok: false, code: 'no-result' }
	if (options.caseId === undefined) return { ok: true, saved: saved[0] as SavedResult }
	const found = saved.find((item) => resultRanCase(item.result, options.caseId as string))
	return found ? { ok: true, saved: found } : { ok: false, code: 'case-not-in-result' }
}

/** The replies a saved result names, read from beside its file. Undefined when it names none or the file cannot be read. */
export function readSavedReplies(saved: SavedResult): Reply[] | undefined {
	const name = saved.result.replies
	if (!name) return undefined
	try {
		const parsed = JSON.parse(readFileSync(join(dirname(saved.path), name), 'utf8'))
		return Array.isArray(parsed) ? (parsed as Reply[]) : undefined
	} catch {
		return undefined
	}
}

/** The result a new run is measured against for the plan line (R97): the latest saved one, else the skill's expected result. */
export function lastResult(folder: string, skillFolder: string): TestResult | undefined {
	const latest = readLatest(folder)
	if (latest) return latest
	return readExpected(skillFolder)
}
