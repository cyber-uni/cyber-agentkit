import { spawn } from 'node:child_process'
import {
	chmodSync,
	copyFileSync,
	existsSync,
	mkdirSync,
	mkdtempSync,
	readFileSync,
	rmSync,
	writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { extname, join } from 'node:path'
import { stringify } from 'yaml'
import { readPluginDependencies } from '../dependencies/plugin-dependencies.js'
import { dropCallerGitVariables } from './caller-git-variables.js'
import { checkPluginsLoad, type PluginList } from './plugin-load.js'
import { exec, installSandboxRuntime } from './script-sandbox-install.js'
import { readSkill, type SkillFiles } from './skill-files.js'
import { copyPlugin, copySkill, findSkillPlugin } from './skill-plugin.js'
import { failedCases, roundsRun, withoutCases } from './skill-test.js'
import { type SkillTestHarness, skillTestHarness, subagentTool } from './skill-test-harness.js'
import { slashCommandOf, slashCommandPattern, slashNamesSkill } from './slash-prompt.js'
import {
	type Stub,
	type StubReplies,
	stubNeedsScript,
	stubReplies,
	stubReplyScript,
	stubSkillText,
} from './stub-skill.js'
import { offersBesideSkills, runsPluginPerRun, stubsCommands } from './test-backends.js'
import type { TestPlan } from './test-plan.js'
import { plannedRuns } from './test-progress.js'
import {
	limitReached,
	neverStarted,
	type Reply,
	type Row,
	readPromptfooOutput,
	readReplies,
	type TestResult,
} from './test-result.js'
import { runRounds } from './test-rounds.js'
import { type SandboxSettings, sandboxLabel } from './test-sandbox.js'
import { recognizeUsageLimit } from './usage-limits.js'

/**
 * `skill test` on Claude Code's own `claude plugin eval` (E-CC-H8). The plan becomes an eval suite in a copy of the
 * skill's plugin (or a plugin made for the skill), `claude plugin eval` runs it, and its JSON result (E-CC-H9) is
 * read into the same result a promptfoo run gives.
 */

/** The folder, below the plugin, that holds the suite, so a plugin's own `evals/` is left alone. */
export const pluginEvalDir = 'skill-test-evals'

/** The harness `claude plugin eval` drives, whose definition names its subagent tool (E-CC-H15). */
const claudeCode = skillTestHarness('claude-code') as SkillTestHarness

/** The name of the plugin made for a skill that is not developed in one. */
const madePlugin = 'skill-test'

/** Runs `claude plugin eval` with these arguments and answers its JSON result, or why it could not. */
export type PluginEvalRun = (
	args: string[],
	output: string,
	progress?: ((line: string) => void) | undefined,
) => Promise<{ output: unknown } | { problem: string }>

/**
 * `claude plugin eval` as a child process; its stderr lines go to `progress`. It starts without the caller's git
 * variables, so the scaffold, the setup script in it, and the agent use the run's own home for git (#991).
 */
export const runPluginEval: PluginEvalRun = (args, output, progress) =>
	new Promise((done) => {
		const env = dropCallerGitVariables({ ...process.env })
		const child = spawn('claude', ['plugin', 'eval', ...args], { env, stdio: ['ignore', 'ignore', 'pipe'] })
		let tail: string[] = []
		let buffer = ''
		child.stderr.setEncoding('utf8')
		child.stderr.on('data', (chunk: string) => {
			buffer += chunk
			const lines = buffer.split('\n')
			buffer = lines.pop() ?? ''
			for (const line of lines.filter((l) => l.trim() !== '')) {
				progress?.(`claude plugin eval: ${line}`)
				tail = [...tail, line].slice(-3)
			}
		})
		child.on('error', (error) => done({ problem: error.message }))
		// It exits non-zero when a case scores below the threshold or a run errors; the JSON file is the answer either way.
		child.on('close', (code) => {
			if (existsSync(output)) return done({ output: JSON.parse(readFileSync(output, 'utf8')) })
			done({ problem: tail.join(' ') || `claude plugin eval exited ${code} and wrote no result` })
		})
	})

/** Where the script sandbox's CLI is, run with the `node` named, for a scaffold to contain a setup script in (R157). */
export type ScriptSandbox = { node: string; cli: string }

/**
 * Installs the script sandbox (research E22) into a folder and checks it starts, answering where its CLI is or why it
 * cannot run. A scaffold runs with the run's own temporary home (E-CC-H12), so it calls `node` and the CLI by their
 * absolute paths.
 */
export type ScriptSandboxInstall = (folder: string) => Promise<ScriptSandbox | { problem: string }>

/** An install of the script sandbox, then a probe that runs `true` in it. */
export const installScriptSandbox: ScriptSandboxInstall = async (folder) => {
	const installed = await installSandboxRuntime(folder)
	if ('problem' in installed) return installed
	const { cli } = installed
	const settings = join(folder, 'probe.json')
	writeFileSync(settings, JSON.stringify(scriptSandboxSettings(folder)))
	const probe = await exec(process.execPath, [cli, '--settings', settings, '-c', 'true'], folder)
	if (!probe.ok)
		return {
			problem: `the script sandbox cannot start, so no setup script can be contained: ${probe.said.split('\n')[0]}. On Linux and WSL it needs bubblewrap, socat, and ripgrep installed.`,
		}
	return { node: process.execPath, cli }
}

/**
 * The script sandbox's settings for a setup script: it writes only to `folder`, and reaches no network (E22). The
 * sandbox starts outside `folder` so it puts no placeholder there (E23), which leaves the protection of the
 * repository's `.git/config` and `.git/hooks` to these settings.
 */
export function scriptSandboxSettings(folder: string): Record<string, unknown> {
	return {
		network: { allowedDomains: [], deniedDomains: [] },
		filesystem: {
			denyRead: [],
			allowWrite: [folder],
			denyWrite: [`${folder}/.git/config`, `${folder}/.git/hooks`],
		},
	}
}

/** The grader that decides a trigger case typed as the skill's slash command; it counts as `fired`. */
export const slashFiredGrader = 'fired-slash'

/** The line a scaffold prints when the case's setup script failed, so its run is read as not run (R156). */
export const setupFailedMarker = 'skill-test: setup script failed'

/** A check of `evals.yaml` as a grader, or `undefined` for one `claude plugin eval` cannot run (a `script`). */
export function checkGrader(check: Record<string, unknown>): Record<string, unknown> | undefined {
	const [kind, value] = Object.entries(check)[0] ?? []
	const literal = (text: unknown) => String(text).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
	switch (kind) {
		case 'contains':
			return { type: 'regex', pattern: literal(value) }
		case 'not-contains':
			return { type: 'regex', pattern: literal(value), match: 'not_contains' }
		case 'regex':
			return { type: 'regex', pattern: String(value) }
		case 'not-regex':
			return { type: 'regex', pattern: String(value), match: 'not_contains' }
		// `file_exists` sees only files the run created; a regex over the file passes for any file there at the end.
		case 'file-exists':
			return { type: 'regex', pattern: '^', target: { source: 'file', path: String(value) } }
		case 'file-contains': {
			const { path, text } = value as { path: string; text: string }
			return { type: 'regex', pattern: literal(text), target: { source: 'file', path } }
		}
		default:
			return undefined
	}
}

/** A grader's name: the criterion it decides, then `--<n>` or `--judge`. */
const safe = (id: string) => id.replace(/[^\w.-]/g, '_')
const graderName = (id: string, suffix: string) => `${safe(id)}--${suffix}`

/** Leaves out the criteria whose checks `claude plugin eval` cannot run, reporting them as not tested. */
export function pluginEvalPlan(plan: TestPlan): TestPlan {
	const unrunnable = new Set(
		plan.cases.flatMap((item) =>
			Object.entries(item.rubrics)
				.filter(([, list]) => list.some((check) => checkGrader(check) === undefined))
				.map(([id]) => id),
		),
	)
	if (!unrunnable.size) return plan
	const drop = <T>(record: Record<string, T>) =>
		Object.fromEntries(Object.entries(record).filter(([id]) => !unrunnable.has(id)))
	return {
		...plan,
		cases: plan.cases.map((item) => ({ ...item, rubrics: drop(item.rubrics), judged: drop(item.judged) })),
		notTested: [
			...plan.notTested,
			...[...unrunnable].map((id) => ({
				id,
				reason:
					'its rubric runs a `script` or tool-call check, and `claude plugin eval` has no custom-code or tool-call graders',
			})),
		],
	}
}

/** The cases a suite holds: `claude plugin eval` refuses a case with no grader, so an outcome case with nothing to grade stays out, reported as not tested. */
function runnableCases(plan: TestPlan): TestPlan['cases'] {
	return plan.cases.filter(
		(item) => item.kind === 'trigger' || Object.keys(item.rubrics).length + Object.keys(item.judged).length > 0,
	)
}

const quote = (text: string) => `'${text.replace(/'/g, `'\\''`)}'`

/** A stub's skill (bare) and the replies it gives (#588). */
export type PlacedStub = { skill: string; reply: StubReplies }

/**
 * Writes a stub's folder: its SKILL.md and, for a stub with replies picked by the call (#588), the script that picks
 * one, which here takes the call's text on standard input since this backend keeps no Skill call log. `at` is where
 * the run finds the folder, when that differs from `folder`, such as a project skill the scaffold copies.
 */
function writeStubFolder(
	folder: string,
	skill: string,
	replaced: string | undefined,
	reply: StubReplies,
	at = folder,
): void {
	rmSync(folder, { recursive: true, force: true })
	mkdirSync(folder, { recursive: true })
	let command: string | undefined
	if (stubNeedsScript(reply)) {
		mkdirSync(join(folder, 'scripts'))
		writeFileSync(join(folder, 'scripts', 'stub-reply.mjs'), stubReplyScript(skill, reply, undefined))
		command = `node ${JSON.stringify(join(at, 'scripts', 'stub-reply.mjs'))}`
	}
	writeFileSync(join(folder, 'SKILL.md'), stubSkillText(skill, replaced, reply.reply ?? '', command))
}

/**
 * Puts a case group's stubs in a plugin copy (#484, R198): `skills/<skill>/` becomes a folder of the stub's SKILL.md
 * alone, with the replaced skill's description as written, when the key is bare or names this plugin and the copy
 * holds that skill. Answers the stubs it could not place, for the scaffold to write as project skills.
 */
function placeStubs(plugin: string, pluginName: string, stubs: Record<string, Stub>): PlacedStub[] {
	const unplaced: PlacedStub[] = []
	for (const [key, stub] of Object.entries(stubs)) {
		const colon = key.indexOf(':')
		const owner = colon < 0 ? undefined : key.slice(0, colon)
		const skill = colon < 0 ? key : key.slice(colon + 1)
		const reply = stubReplies(stub, (file) => readFileSync(file, 'utf8'))
		const folder = join(plugin, 'skills', skill)
		const replaced = join(folder, 'SKILL.md')
		if ((owner === undefined || owner === pluginName) && existsSync(replaced))
			writeStubFolder(folder, skill, readFileSync(replaced, 'utf8'), reply)
		else unplaced.push({ skill, reply })
	}
	return unplaced
}

/** The key a case's stubs group under: the same stubs, the same group; none is its own group. */
const stubSet = (item: TestPlan['cases'][number]) =>
	JSON.stringify(Object.entries(item.stubs ?? {}).sort(([a], [b]) => a.localeCompare(b)))

/**
 * Writes the plan as a suite under `<plugin>/skill-test-evals/`: one `case.yaml` per case, tagged `trigger` or
 * `outcome`, with a scaffold script that copies the case's files and commits them in a new git repository, as a
 * promptfoo run's folder starts. A case's setup script, copied beside the scaffold, then runs in the workspace inside
 * the script sandbox, writing only there and reaching no network (R155, R157), or, with `sandbox` `none` (the
 * `folder-only` template, #302), as a plain command in the workspace; its output goes to stderr, which
 * `claude plugin eval` keeps as the run's error when it fails (E-CC-H12). A trigger case has one grader, `fired`, on
 * the Skill tool, plus `fired-slash` on the trace when its prompt types the skill's slash command; an outcome case has one grader per check, named after its criterion.
 * A stub that no plugin copy holds (`unplaced`, by case ID) is written by the scaffold as a project skill after the
 * case's files are committed, and kept out of git status (#484, R198).
 */
export function writePluginEvalSuite(
	plan: TestPlan,
	plugin: string,
	skillName: string,
	model?: string,
	sandbox?: ScriptSandbox | 'none',
	unplaced?: Record<string, PlacedStub[]>,
): void {
	const root = join(plugin, pluginEvalDir)
	rmSync(root, { recursive: true, force: true })
	for (const item of runnableCases(plan)) {
		const folder = join(root, item.id)
		mkdirSync(folder, { recursive: true })
		const script = ['#!/bin/bash', 'set -e']
		if (item.files) script.push(`cp -R ${quote(item.files)}/. .`)
		script.push(
			'git -c init.defaultBranch=main init -q',
			'git config user.name skill-test',
			'git config user.email skill-test@example.invalid',
			'git config commit.gpgsign false',
			'git add -A',
			"git commit -q -m 'case files' --allow-empty",
		)
		const stubs = unplaced?.[item.id] ?? []
		if (stubs.length) script.push('mkdir -p .git/info', "echo '/.claude/skills/' >> .git/info/exclude")
		// A stub with replies keeps its record of calls in .skill-test/ of the workspace, out of git status (#588).
		if (Object.values(item.stubs ?? {}).some((stub) => typeof stub !== 'string' && stub.replies?.length))
			script.push('mkdir -p .git/info', "echo '/.skill-test/' >> .git/info/exclude")
		stubs.forEach((stub, index) => {
			const at = `.claude/skills/${stub.skill}`
			const text = join(folder, `skill-test-stub-${index + 1}`)
			writeStubFolder(text, stub.skill, undefined, stub.reply, at)
			script.push(`mkdir -p ${quote(at)}`, `cp -R ${quote(text)}/. ${quote(at)}`)
		})
		if (item.setup) {
			if (!sandbox) throw new Error(`case ${item.id} has a setup script, and no script sandbox was given`)
			// The copy keeps the setup's own extension, so a runtime that reads it, such as Node for an `.mjs` module, still
			// loads it through its hashbang (#433).
			const setup = join(folder, `skill-test-setup${extname(item.setup)}`)
			copyFileSync(item.setup, setup)
			chmodSync(setup, 0o755)
			if (sandbox === 'none')
				script.push(`${quote(setup)} >&2 || { status=$?; echo ${quote(setupFailedMarker)} >&2; exit $status; }`)
			else {
				const settings = JSON.stringify(scriptSandboxSettings('%s'))
				const folders = ' "$PWD"'.repeat(settings.split('%s').length - 1)
				// The sandbox starts in an empty folder of its own, and the script changes into the workspace first, so it
				// sees no placeholder for what the sandbox protects (E23).
				const command = `cd "$SKILL_TEST_WORKSPACE" || exit 1\n${quote(setup)}`
				script.push(
					'settings=$(mktemp -d)',
					`printf '${settings}'${folders} > "$settings/srt.json"`,
					'mkdir "$settings/start"',
					`(export SKILL_TEST_WORKSPACE="$PWD" && cd "$settings/start" && ${quote(sandbox.node)} ${quote(sandbox.cli)} --settings "$settings/srt.json" -c ${quote(command)}) >&2 || { status=$?; echo ${quote(setupFailedMarker)} >&2; exit $status; }`,
					'rm -rf "$settings"',
				)
			}
		}
		writeFileSync(join(folder, 'setup.sh'), `${script.join('\n')}\n`, { mode: 0o755 })
		const graders: Record<string, unknown>[] = []
		if (item.kind === 'trigger') {
			graders.push({
				name: 'fired',
				type: 'tool_used',
				tool: 'Skill',
				input_match: `"skill"\\s*:\\s*"(?:[\\w-]+:)?${skillName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}"`,
			})
			// A typed `/<skill>` is expanded with no Skill call (#437). The trace keeps no user message, but its init event
			// lists the commands the harness resolves, a user-invocable skill among them and nothing it would not expand
			// (E-CC-H14), so a prompt that types the skill's command fired when that list holds it.
			const command = slashCommandOf(item.prompt)
			if (command !== undefined && slashNamesSkill(item.prompt, skillName))
				graders.push({
					name: slashFiredGrader,
					type: 'regex',
					pattern: `"slash_commands"\\s*:\\s*\\[[^\\]]*"${slashCommandPattern(command)}"`,
					target: 'trace',
				})
		}
		for (const [id, list] of Object.entries(item.rubrics))
			list.forEach((check, index) => {
				graders.push({ name: graderName(id, String(index + 1)), ...checkGrader(check) })
			})
		for (const [id, rubric] of Object.entries(item.judged))
			graders.push({ name: graderName(id, 'judge'), type: 'llm', criteria: rubric })
		const tool = subagentTool(claudeCode, item)
		const execution: Record<string, unknown> = {
			prompt: item.prompt,
			// A trigger case only needs to know which skill the request chose.
			max_turns: item.kind === 'trigger' ? 3 : 20,
			timeout_seconds: Math.min(plan.timeout, 3600),
			// A case that hands a step to a subagent names the subagent tool too (#439). claude plugin eval leaves it
			// callable in every case (E-CC-H16), so listing it changes no tool set, only says the case needs it.
			allowed_tools: ['Read', 'Glob', 'Grep', 'Skill', 'Write', 'Edit', 'Bash', ...(tool ? [tool] : [])],
			// A case's own model wins over the run's (R161); each case carries its model, so no --model flag is passed.
			...((item.model ?? model) ? { model: item.model ?? model } : {}),
		}
		const yaml = {
			schema_version: '1.1',
			name: item.id,
			tags: [item.kind],
			runs: plan.runs,
			context: { scaffold_script: 'setup.sh' },
			execution,
			graders,
		}
		writeFileSync(join(folder, 'case.yaml'), stringify(yaml))
	}
}

/** The fields of one run in a `claude plugin eval` result that `skill test` reads (E-CC-H9). */
type EvalRun = {
	error?: string | null
	costUsd?: number
	judgeCostUsd?: number
	durationSeconds?: number
	graders?: { name: string; passed: boolean; explanation?: string }[]
}
type EvalCase = { name: string; arms?: { with?: EvalRun[]; without?: EvalRun[] } }

/**
 * Turns `claude plugin eval` runs into the rows `readPromptfooOutput` reads: each arm is `with-skill` or `baseline`,
 * each grader a component result under its criterion. A trigger run that ended at its turn cap but was graded is not
 * an error: ending there is its normal end.
 */
export function pluginEvalRows(output: unknown, plan: TestPlan, arms: { with?: string; without?: string }): unknown[] {
	const kinds = new Map(plan.cases.map((item) => [item.id, item.kind]))
	const criteria = new Map(plan.criteria.map((id) => [safe(id), id]))
	const rows: unknown[] = []
	for (const item of ((output as { cases?: EvalCase[] })?.cases ?? []) as EvalCase[]) {
		const kind = kinds.get(item.name)
		if (!kind) continue
		for (const [arm, label] of Object.entries(arms) as [keyof NonNullable<EvalCase['arms']>, string][]) {
			;(item.arms?.[arm] ?? []).forEach((run, index) => {
				const graders = run.graders ?? []
				// A trigger run that errored after its graders ran is still graded, unless the usage limit ended it (R162).
				const graded = kind === 'trigger' && graders.length > 0
				const error = run.error && (!graded || recognizeUsageLimit(run.error)) ? run.error : undefined
				// A scaffold whose setup script failed (R156): `claude plugin eval` gives its stderr, lines joined by spaces
				// (E-CC-H12), and the scaffold sends the script's stdout there too, so what comes before the marker is the
				// script's output.
				const setup = error?.includes(setupFailedMarker)
					? error
							.slice(0, error.indexOf(setupFailedMarker))
							.replace(/^scaffold failed \(exit \d+\):\s*/, '')
							.trim()
					: undefined
				const parts = graders
					.filter((grader) => grader.name !== 'fired' && grader.name !== slashFiredGrader)
					.map((grader) => ({
						pass: grader.passed,
						reason: grader.explanation ?? '',
						assertion: { metric: criteria.get(grader.name.replace(/--[^-]+$/, '')) ?? grader.name },
					}))
				rows.push({
					provider: { label },
					testCase: { description: item.name, vars: { kind } },
					repeatIndex: index,
					cost: (run.costUsd ?? 0) + (run.judgeCostUsd ?? 0),
					...(run.durationSeconds ? { latencyMs: Math.round(run.durationSeconds * 1000) } : {}),
					response: {
						output: '',
						...(error
							? { error: setup === undefined ? error : `setup script failed: ${setup || 'it exited non-zero'}` }
							: {}),
						metadata: {
							fired: graders.some(
								(grader) => (grader.name === 'fired' || grader.name === slashFiredGrader) && grader.passed,
							),
							...(setup === undefined ? {} : { setupFailed: { text: setup } }),
						},
					},
					gradingResult: { componentResults: parts },
				})
			})
		}
	}
	return rows
}

export type PluginEvalTestOptions = {
	plan: TestPlan
	skill: SkillFiles
	skillName: string
	baselineFolder?: string | undefined
	model?: string | undefined
	judge?: string | undefined
	verification: string
	at: string
	run: PluginEvalRun
	progress?: ((line: string) => void) | undefined
	/** How the test checks that the plugin loads before it runs a case; without it, it does not check. */
	listPlugins?: PluginList | undefined
	/**
	 * `--sequential` (#484, R198): the cases that stub a skill run in one `claude plugin eval` call per stub set, each on a
	 * plugin copy with that set placed. Without it those cases do not run, since one copy serves every case.
	 */
	sequential?: boolean | undefined
	/** The cases of each round, in run order (R241); every case in one round when absent. */
	rounds?: string[][] | undefined
	/** Run every round, even after one with a failed case (R248). */
	keepGoing?: boolean | undefined
	/** How the test gets the script sandbox a case's setup script runs in; `installScriptSandbox` when absent. */
	scriptSandbox?: ScriptSandboxInstall | undefined
	/**
	 * The sandbox settings (#302): with `scripts.sandbox` false each setup script runs without the script sandbox. The
	 * shell and file-tool settings do not reach `claude plugin eval`, which runs each case itself. The claude-code template when absent.
	 */
	sandbox?: SandboxSettings | undefined
}

/** A plugin holding just the skill, for a skill not developed in one. */
function makePlugin(target: string, skillName: string, skillFolder: string): void {
	mkdirSync(join(target, '.claude-plugin'), { recursive: true })
	writeFileSync(
		join(target, '.claude-plugin', 'plugin.json'),
		`${JSON.stringify({ name: madePlugin, version: '0.0.0' })}\n`,
	)
	copySkill(skillFolder, join(target, 'skills', skillName))
}

/**
 * Runs a plan on `claude plugin eval` and reads the result. With no baseline named and no plugin the skill is
 * developed in, the baseline is the run's own no-plugin arm. Otherwise the baseline is a second suite run on a copy
 * of the plugin holding the baseline's version of the skill, or none of it (R91), with one arm each.
 */
export async function runPluginEvalTest(
	options: PluginEvalTestOptions,
): Promise<
	| { result: TestResult; replies: Reply[]; warnings: string[] }
	| { problem: string; code?: 'dependency-unsupported' | 'plugin-load' | 'sandbox' }
> {
	const warnings: string[] = []
	const found = findSkillPlugin(options.skill.folder)
	// claude plugin eval loads the target plugin alone, so a plugin that needs another loads no skill (E-CC-H11).
	if (found) {
		const read = await readPluginDependencies(found.root)
		if (read.dependencies.length)
			return {
				code: 'dependency-unsupported',
				problem: `${found.name} depends on ${read.dependencies.map((dependency) => dependency.name).join(', ')}, and claude plugin eval loads no plugin but the one it tests, so none of its skills would load; run skill test without --backend plugin-eval`,
			}
	}
	let baselineFolder = options.baselineFolder
	if (baselineFolder !== undefined && !readSkill(baselineFolder)) {
		warnings.push(`the baseline ${baselineFolder} holds no SKILL.md; results are reported without it`)
		baselineFolder = undefined
	}
	// claude plugin eval runs each case itself, so skill test's containment (R107) does not reach it.
	warnings.push(
		"claude plugin eval runs each case itself, so skill test does not contain it: a run may read outside its folder, a case's `network` list does not apply, and the result lists nothing as blocked",
	)
	let plan = pluginEvalPlan(options.plan)
	const besides = plan.cases.filter((item) => item.beside?.length)
	if (besides.length && !offersBesideSkills('plugin-eval')) {
		const reason =
			'beside-unsupported: plugin-eval cannot offer a skill beside the one under test for one case; use a backend that can, such as promptfoo'
		plan = {
			...plan,
			cases: plan.cases.filter((item) => !besides.includes(item)),
			notRun: [...plan.notRun, ...besides.map((item) => ({ case: item.id, reason, kind: 'skipped' as const }))],
		}
		warnings.push(`beside-unsupported: ${besides.map((item) => item.id).join(', ')} not run; run them on promptfoo`)
	}
	// The real command would run, so the case does not, --sequential or not (#749).
	const commanded = plan.cases.filter((item) => item.commandStubs?.length)
	if (commanded.length && !stubsCommands('plugin-eval')) {
		const reason =
			'command-stubs-unsupported: plugin-eval cannot replace a command for one case, so the run would reach the real one; use a backend that can, such as promptfoo'
		plan = {
			...plan,
			cases: plan.cases.filter((item) => !commanded.includes(item)),
			notRun: [...plan.notRun, ...commanded.map((item) => ({ case: item.id, reason, kind: 'skipped' as const }))],
		}
		warnings.push(
			`command-stubs-unsupported: ${commanded.map((item) => item.id).join(', ')} not run; run them on promptfoo`,
		)
	}
	// One plugin copy serves every case of a call, so a case with stubs runs only under --sequential, which gives each
	// stub set its own call. Otherwise it is not run, and the result says so (#484, R198).
	if (!options.sequential && !runsPluginPerRun('plugin-eval')) {
		const stubbed = plan.cases.filter((item) => item.stubs && Object.keys(item.stubs).length)
		if (stubbed.length) {
			const reason =
				'stubs-unsupported: plugin-eval runs every case on one plugin copy, so it cannot stub a skill for one case; rerun these cases with --sequential, or use a backend that copies the plugin per run, such as promptfoo'
			plan = {
				...plan,
				cases: plan.cases.filter((item) => !stubbed.includes(item)),
				notRun: [...plan.notRun, ...stubbed.map((item) => ({ case: item.id, reason, kind: 'skipped' as const }))],
			}
			warnings.push(
				`stubs-unsupported: ${stubbed.map((item) => item.id).join(', ')} not run; rerun them with: skill test ${options.skill.folder} --backend plugin-eval --sequential ${stubbed.map((item) => `--case ${item.id}`).join(' ')}`,
			)
		}
	}
	const folder = mkdtempSync(join(tmpdir(), 'skill-test-'))
	try {
		const withSkill = join(folder, 'plugin-with')
		const baseline = join(folder, 'plugin-baseline')
		const pluginName = found?.name ?? madePlugin
		// A fresh copy of the plugin with the skill (or the baseline's version of it), for a call of its own.
		const copyWith = (target: string) =>
			found ? copyPlugin(found.root, target) : makePlugin(target, options.skillName, options.skill.folder)
		const copyBaseline = (target: string) => {
			if (found) copyPlugin(found.root, target, options.skill.folder, baselineFolder)
			else if (baselineFolder) makePlugin(target, options.skillName, baselineFolder)
		}
		copyWith(withSkill)
		copyBaseline(baseline)
		if (options.listPlugins)
			for (const path of found ? [withSkill, baseline] : [withSkill]) {
				const checked = await checkPluginsLoad([{ name: found?.name ?? madePlugin, path }], options.listPlugins)
				if (checked && 'problem' in checked) return { code: 'plugin-load', problem: checked.problem }
				if (checked) {
					warnings.push(checked.warning)
					break
				}
			}
		// A setup script runs only contained (R157): when the sandbox cannot start, no case runs. A folder-only test
		// (#302) runs it without one.
		let sandbox: ScriptSandbox | 'none' | undefined = options.sandbox?.scripts.sandbox === false ? 'none' : undefined
		if (!sandbox && plan.cases.some((item) => item.setup)) {
			const got = await (options.scriptSandbox ?? installScriptSandbox)(join(folder, 'script-sandbox'))
			if ('problem' in got) return { code: 'sandbox', problem: got.problem }
			sandbox = got
		}
		const dropped = options.baselineFolder !== undefined && baselineFolder === undefined
		// The run's own no-plugin arm is the baseline only when that is a run without the skill.
		const ownArm = !found && !baselineFolder && !dropped
		const baselineSuite = !ownArm && !dropped
		const common = (target: string, out: string) => [
			target,
			'--eval-dir',
			pluginEvalDir,
			'--trust-plugin',
			'--scaffold',
			'--no-publish',
			'--threshold',
			'0',
			'--runs',
			String(plan.runs),
			'--concurrency',
			String(Math.min(plan.concurrency, 8)),
			'--allow-tools',
			'Bash',
			'Write',
			'Edit',
			'--disallow-tools',
			'WebFetch',
			'WebSearch',
			'AskUserQuestion',
			...(options.judge ? ['--judge-model', options.judge] : []),
			'--output-dir',
			join(folder, 'results'),
			'--json',
			out,
		]
		const rows: unknown[] = []
		const started = Date.now()
		let calls = 0
		// A suite is one `claude plugin eval` call on one plugin copy; `suitePlan` holds the cases its copy serves.
		const suite = async (
			target: string,
			tag: 'trigger' | 'outcome',
			ablation: string,
			arms: Record<string, string>,
			suitePlan: TestPlan,
			unplaced?: Record<string, PlacedStub[]>,
		) => {
			writePluginEvalSuite(suitePlan, target, options.skillName, options.model, sandbox, unplaced)
			const out = join(folder, `${tag}-${calls++}.json`)
			const ran = await options.run(
				[...common(target, out), '--tag', tag, '--ablation', ablation],
				out,
				options.progress,
			)
			if ('problem' in ran) return ran.problem
			const result = ran.output as { partial?: boolean; partialReason?: string }
			if (result.partial) warnings.push(`claude plugin eval did not finish the ${tag} cases: ${result.partialReason}`)
			rows.push(...pluginEvalRows(ran.output, plan, arms))
			return undefined
		}
		let made = 0
		/** Runs the cases of one round, and answers why it could not. */
		const runCases = async (roundPlan: TestPlan): Promise<string | undefined> => {
			const kinds = new Set(runnableCases(roundPlan).map((item) => item.kind))
			const problems: (string | undefined)[] = []
			if (kinds.has('trigger'))
				problems.push(await suite(withSkill, 'trigger', 'none', { with: 'with-skill' }, roundPlan))
			if (kinds.has('outcome')) {
				// One call per stub set, one after another; the cases with no stubs are one group, on the copy already made. With
				// no --sequential every case left is a group of that kind (#484, R198).
				const outcomes = runnableCases(roundPlan).filter((item) => item.kind === 'outcome')
				const groups = new Map<string, TestPlan['cases']>()
				for (const item of outcomes) groups.set(stubSet(item), [...(groups.get(stubSet(item)) ?? []), item])
				const none = stubSet({} as TestPlan['cases'][number])
				for (const [key, cases] of groups) {
					const groupPlan = { ...plan, cases }
					const stubs = cases[0]?.stubs
					const place = async (
						target: string,
						copy: (target: string) => void,
						tag: 'outcome',
						ablation: string,
						arms: Record<string, string>,
					) => {
						if (key === none) return suite(target, tag, ablation, arms, groupPlan)
						const own = join(folder, `plugin-group-${made++}`)
						copy(own)
						const placed = placeStubs(own, pluginName, stubs ?? {})
						return suite(
							own,
							tag,
							ablation,
							arms,
							groupPlan,
							Object.fromEntries(cases.map((item) => [item.id, placed])),
						)
					}
					problems.push(
						await place(
							withSkill,
							copyWith,
							'outcome',
							ownArm ? 'with-without' : 'none',
							ownArm ? { with: 'with-skill', without: 'baseline' } : { with: 'with-skill' },
						),
					)
					if (baselineSuite) problems.push(await place(baseline, copyBaseline, 'outcome', 'none', { with: 'baseline' }))
				}
			}
			return problems.find((item) => item !== undefined)
		}
		const runnable = plan.cases.map((item) => item.id)
		const planned = (options.rounds ?? [runnable])
			.map((round) => round.filter((id) => runnable.includes(id)))
			.filter((round, _index, all) => round.length || all.length === 1)
		let problem: string | undefined
		let limited = false
		const ended = await runRounds(
			planned,
			async (cases, number) => {
				if (planned.length > 1) options.progress?.(`round ${number} of ${planned.length}: ${cases.join(', ')}`)
				const before = rows.length
				problem = await runCases({ ...plan, cases: plan.cases.filter((item) => cases.includes(item.id)) })
				if (problem) {
					rows.length = before
					return { failed: [], stop: true }
				}
				const failed = failedCases(rows, plan, cases)
				// As on promptfoo: a failure decides over the limit, else no later round starts and its runs count as left (R245).
				const reached = (rows.slice(before) as Row[]).find(limitReached)
				if (reached && (!failed.length || options.keepGoing)) {
					limited = true
					// Only the runs this backend would have made: no case it cannot grade, and no baseline when none runs.
					const later = new Set(planned.slice(number).flat())
					const cases = runnableCases(plan).flatMap((item) => (later.has(item.id) ? [item.id] : []))
					rows.push(...neverStarted(dropped ? { ...plan, noBaseline: true } : plan, cases, reached))
					return { failed, stop: true }
				}
				return { failed }
			},
			options.keepGoing,
		)
		if (problem && ended.ran === 1) return { problem: `claude plugin eval did not run: ${problem}` }
		if (problem) warnings.push(`round ${ended.ran} of ${planned.length} did not run: ${problem}`)
		const finished = problem ? ended.ran - 1 : ended.ran
		const notReached = limited ? [] : planned.slice(finished).flat()
		const reached = withoutCases(plan, notReached)
		const rounds = roundsRun(planned.length, finished, ended.failed, notReached, problem)
		const output = { results: { results: rows } }
		const result = readPromptfooOutput(output, reached, {
			skill: options.skillName,
			at: options.at,
			verification: options.verification,
			baseline: baselineFolder
				? `the skill at ${baselineFolder}`
				: dropped
					? 'not run: the baseline folder holds no skill'
					: 'without the skill',
			baselineRan: !dropped,
		})
		return {
			result: {
				...result,
				...(options.sandbox && sandboxLabel(options.sandbox) ? { sandbox: sandboxLabel(options.sandbox) } : {}),
				durationMs: Date.now() - started,
				totalRuns: plannedRuns(reached),
				...(rounds ? { rounds } : {}),
			},
			// `claude plugin eval` keeps no reply in its result, so each entry carries the graders' explanations alone.
			replies: readReplies(output),
			warnings,
		}
	} finally {
		rmSync(folder, { recursive: true, force: true })
	}
}
