import { readFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import type { HarnessId } from '../harness/harness-id.js'
import {
	deprecatedModelTiers,
	type HeadlessIsolation,
	type HeadlessModelTiers,
	headlessCommand,
	headlessInvocation,
	type ModelTier,
	modelTiers,
} from '../headless/headless-invocation.js'
import type { PlannedCase, TestPlan } from './test-plan.js'

/** The harnesses `skill test` can drive: Claude Code through the Agent SDK, the others through their own CLI. */
export const skillTestHarnesses = [
	'claude-code',
	'codex',
	'copilot-cli',
	'gemini-cli',
	'qwen-code',
] as const satisfies readonly HarnessId[]

/**
 * How a harness driven through its own CLI runs a case: its permission mode, the output format `readCliEvent` reads,
 * and arguments of its own.
 */
const cliRuns: Partial<Record<HarnessId, { permission?: string; outputFormat: string; args?: readonly string[] }>> = {
	// Codex writes only inside the run folder, and keeps the user's config out (E-CODEX-H6).
	codex: { permission: 'workspace-write', outputFormat: 'jsonl' },
	// Every tool runs unasked, but a file tool keeps to the run's folder, unlike with `--allow-all` (E-COPILOT-H1). The
	// built-in GitHub server acts as the account the token belongs to, so a run goes without it (E-COPILOT-H8).
	'copilot-cli': { outputFormat: 'json', args: ['--allow-all-tools', '--disable-builtin-mcps'] },
	'gemini-cli': { permission: 'yolo', outputFormat: 'stream-json' },
	'qwen-code': { permission: 'yolo', outputFormat: 'stream-json' },
}

/** A harness `skill test` drives, with where a run keeps its config, skills, plugins, and login. */
export type SkillTestHarness = {
	id: HarnessId
	isolation: HeadlessIsolation
	/**
	 * The command line before the prompt, for a harness driven through its CLI, with the flag that selects the model so
	 * a case that names its own model can replace the run's, the flag the prompt follows, and the flag that loads the
	 * run's own plugin copy.
	 */
	command?:
		| { executable: string; args: string[]; modelFlag?: string; promptFlag?: string; pluginFlag?: string }
		| undefined
	/** The model each tier names on this harness, when its definition says (R161). */
	tiers?: HeadlessModelTiers | undefined
	/** What still reaches a run from the user's setup, to report as a warning. */
	leaks?: string | undefined
}

/**
 * The driver for one harness, from its headless definition (`headlessInvocation`): its isolation, and for a CLI
 * driver the command line that runs it unattended inside the run folder, writing no transcript. Answers a problem
 * for a harness `skill test` has no driver for, or whose isolation is not verified.
 */
export function skillTestHarness(id: HarnessId, model?: string): SkillTestHarness | { problem: string } {
	const mode = headlessInvocation(id)
	const known = skillTestHarnesses.join(', ')
	if (!(skillTestHarnesses as readonly HarnessId[]).includes(id) || mode.supported !== true || !mode.isolation)
		return {
			problem: `skill test cannot drive ${id}${mode.supported === true && mode.isolationGap ? `: ${mode.isolationGap.reason}` : ''}; it drives ${known}`,
		}
	const isolation = mode.isolation
	const leaks = harnessLeaks(isolation)
	const tiers = mode.modelTiers ? { tiers: mode.modelTiers } : {}
	if (id === 'claude-code') return { id, isolation, leaks, ...tiers }
	const run = cliRuns[id]
	if (!run) return { problem: `skill test has no command line for ${id}; it drives ${known}` }
	const command = headlessCommand(id, {
		prompt: '',
		model,
		...(run.permission === undefined ? {} : { permission: run.permission }),
		outputFormat: run.outputFormat,
	}) as { executable: string; args: readonly string[] }
	// The prompt goes last, after what the provider adds for one run, so its flag does too.
	const args = command.args.slice(0, mode.promptFlag === undefined ? -1 : -2)
	args.push(...(run.args ?? []), ...(mode.transcript?.disable ?? []))
	if ('args' in isolation.login) args.push(...isolation.login.args)
	return {
		id,
		isolation,
		command: {
			executable: command.executable,
			args,
			...(mode.modelFlag === undefined ? {} : { modelFlag: mode.modelFlag }),
			...(mode.promptFlag === undefined ? {} : { promptFlag: mode.promptFlag }),
			...(isolation.pluginFlag === undefined ? {} : { pluginFlag: isolation.pluginFlag }),
		},
		leaks,
		...tiers,
	}
}

/**
 * Whether a run of a harness that keeps its login in its config folder still gets an empty one, since a variable carries
 * the login (`login.passEnv`).
 */
export function loginFromEnv(isolation: HeadlessIsolation, env: NodeJS.ProcessEnv = process.env): boolean {
	return isolation.login.store === 'config-dir' && isolation.login.passEnv.some((name) => !!env[name]?.trim())
}

/**
 * What still reaches each run from the user's setup, in words, or `undefined` when nothing does on this machine: the
 * config folder is empty for the run, or none of the files the definition names holds text.
 */
export function harnessLeaks(isolation: HeadlessIsolation, env: NodeJS.ProcessEnv = process.env): string | undefined {
	if (!isolation.leaks || loginFromEnv(isolation, env)) return undefined
	if (!isolation.leakFiles) return isolation.leaks
	const { configDir } = isolation
	const folder = env[configDir.env] || configDir.default.replace(/^~(?=\/|$)/, () => homedir())
	const holdsText = (name: string) => {
		try {
			return readFileSync(join(folder, name), 'utf8').trim() !== ''
		} catch (error) {
			// A file that is there but cannot be read here may still reach a run.
			return !['ENOENT', 'ENOTDIR', 'EISDIR'].includes((error as NodeJS.ErrnoException).code ?? '')
		}
	}
	return isolation.leakFiles.some(holdsText) ? isolation.leaks : undefined
}

/**
 * The harness as the record of a run names it, to tell which saved runs stand for a new one: a run with an empty config
 * folder read no user instructions, so it never stands for one that kept the folder, nor the other way round.
 */
export function recordedHarness(harness: Pick<SkillTestHarness, 'id' | 'isolation'>): string {
	return loginFromEnv(harness.isolation) ? `${harness.id}+empty-config` : harness.id
}

/** How a result names the model when the harness picked it (R161). */
export const harnessDefault = 'default'

/** The tier `skill test` runs on when no model is named (R161). */
export const defaultTier: ModelTier = 'mid'

/**
 * The portable name a result records for a model the harness ran (R161): a tier the harness maps that alias to, else
 * the name itself, so a family alias such as `sonnet` is stored as `mid` and a versioned ID is stored as given.
 */
export function recordedFromExecution(harness: Pick<SkillTestHarness, 'tiers'>, execution: string): string {
	if (execution === harnessDefault) return execution
	const tiers = harness.tiers
	if (!tiers) return execution
	for (const tier of modelTiers) if (tiers[tier] === execution) return tier
	return execution
}

/**
 * The model a run passes to the harness for a model or tier the author named (R161): a tier the harness's definition
 * maps becomes its model, and anything else is a model ID, passed as given. With none named it is the harness's
 * mid-tier model, or `undefined`, the harness's own default, when its tiers are not known. A tier the harness does
 * not map is a problem. An old tier word (`small`) names its new tier and adds a warning (civitas 0014). `recorded` is
 * the portable name the result stores: a tier (`mid` when none was named), a versioned ID, or `default`.
 */
export function resolveModel(
	harness: Pick<SkillTestHarness, 'id' | 'tiers'>,
	named: string | undefined,
): { model: string | undefined; recorded: string; renamed?: RenamedTier } | { problem: string } {
	if (named === undefined) {
		const model = harness.tiers?.[defaultTier]
		return { model, recorded: model === undefined ? harnessDefault : defaultTier }
	}
	const renamed = Object.hasOwn(deprecatedModelTiers, named) ? deprecatedModelTiers[named] : undefined
	const tier = renamed ?? named
	if (!(modelTiers as readonly string[]).includes(tier))
		return { model: named, recorded: recordedFromExecution(harness, named) }
	const model = harness.tiers?.[tier as ModelTier]
	if (!model) return { problem: `${harness.id} has no known ${tier}-tier model; name a model ID instead of the tier` }
	return renamed ? { model, recorded: renamed, renamed: { from: named, to: renamed } } : { model, recorded: tier }
}

/** An old tier word an author named, and the tier it now is (civitas 0014). */
export type RenamedTier = { from: string; to: ModelTier }

/** The warning for an old tier word, where `where` names what carries it, such as `--model` or `case trigger-1`. */
export function renamedTierWarning(where: string, renamed: RenamedTier) {
	return `deprecated-tier: ${where} names the tier ${renamed.from}, which is now ${renamed.to}; ${renamed.from} stops working in a later release, so name ${renamed.to}`
}

/**
 * The plan with each case's own model or tier turned into the model its runs pass, and the test's model, from the
 * model or tier the author named (R161). A tier the harness does not map, for the test or a case, is a problem. The
 * warnings name each case's old tier word; the test's own is the caller's to report.
 */
export function resolvePlanModels(
	plan: TestPlan,
	harness: Pick<SkillTestHarness, 'id' | 'tiers'>,
	named: string | undefined,
): { plan: TestPlan; model: string | undefined; warnings: string[] } | { problem: string } {
	const run = resolveModel(harness, named)
	if ('problem' in run) return run
	const cases: TestPlan['cases'] = []
	const warnings: string[] = []
	for (const item of plan.cases) {
		if (item.model === undefined) {
			cases.push(item)
			continue
		}
		const own = resolveModel(harness, item.model)
		if ('problem' in own) return { problem: `case ${item.id}: ${own.problem}` }
		if (own.renamed) warnings.push(renamedTierWarning(`case ${item.id}`, own.renamed))
		cases.push({ ...item, model: own.model as string, recorded: own.recorded })
	}
	return {
		plan: { ...plan, model: run.model ?? harnessDefault, recorded: run.recorded, cases },
		model: run.model,
		warnings,
	}
}

/**
 * The family a model belongs to, for telling when the judge grades its own family's work (civitas 0013): a Claude,
 * GPT, or Gemini model by its alias or ID, the harness's default as one model of its own, and any other name as
 * itself.
 */
export function modelFamily(model: string, harness: string): string {
	if (model === harnessDefault) return `${harness}'s default`
	if (/claude|haiku|sonnet|opus|fable/i.test(model)) return 'Claude'
	if (/^(gpt|o\d|codex)/i.test(model)) return 'GPT'
	if (/gemini/i.test(model)) return 'Gemini'
	return model
}

/**
 * The warning `skill test` gives when the judge is of the same family as a model the runs take (civitas 0013), or
 * `undefined` when it is not, or no judge runs. `models` are the test's model and each case's own.
 */
export function sameFamilyJudge(judge: string | undefined, models: string[], harness: string): string | undefined {
	if (judge === undefined) return undefined
	const family = modelFamily(judge, harness)
	const same = [...new Set(models)].filter((model) => modelFamily(model, harness) === family)
	if (!same.length) return undefined
	return `same-family-judge: the judge (${judge}) is of the ${family} family, as the runs (${same.join(', ')}) are, so the result is that family grading its own work; name a judge of another family with --judge where ${harness} can run one, or weigh the result as a self-grade`
}

/**
 * The tool name a run of a case marked `subagents: true` adds to its tools (#439), or `undefined` when the harness
 * names none: every run has its subagent tool, or its definition does not say how a run gets one.
 */
export function subagentTool(harness: Pick<SkillTestHarness, 'isolation'>, item: Pick<PlannedCase, 'subagents'>) {
	const subagents = harness.isolation.subagents
	return item.subagents && subagents && 'tool' in subagents ? subagents.tool : undefined
}

/**
 * The warning `skill test` gives when a case asks for the subagent tool and the harness's definition does not say how
 * a run gets one (#439), or `undefined`: those cases run without it, in both arms.
 */
export function subagentsWarning(harness: Pick<SkillTestHarness, 'id' | 'isolation'>, plan: TestPlan) {
	if (harness.isolation.subagents) return undefined
	const asking = plan.cases.filter((item) => item.subagents).map((item) => item.id)
	if (!asking.length) return undefined
	return `subagents-unavailable: skill test does not know how a ${harness.id} run gets a subagent tool, so these cases run without one, in both arms: ${asking.join(', ')}`
}
