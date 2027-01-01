import { armCaps, type CaseCost, runCostCap } from './run-cost.js'
import { sandboxFaults } from './sandbox-faults.js'
import { harnessDefault, type SkillTestHarness, subagentTool } from './skill-test-harness.js'
import { baselineRunsLeft, caseArms, type PlannedCase, skillRunsLeft, type TestPlan } from './test-plan.js'
import type { SandboxSettings } from './test-sandbox.js'
import { usageLimits } from './usage-limits.js'

/** The promptfoo and Agent SDK versions `skill test` runs through npx (research E20). */
export const promptfooPackages = ['promptfoo@0.125.1', '@anthropic-ai/claude-agent-sdk@0.3.322'] as const

export type ConfigOptions = {
	/** What each case's runs last cost, per arm, by case ID: a run's cost cap grows from it (#394). */
	costs?: Record<string, CaseCost> | undefined
	skillName: string
	skillFolder: string
	/** The other version to compare with; without it the baseline is a run without the skill. */
	baselineFolder?: string | undefined
	model?: string | undefined
	judge?: string | undefined
	/** The provider file's path, relative to the config. */
	provider: string
	/** The progress file's absolute path, and the `afterEach` hook file's path relative to the config (R98): without them a run reports no progress. */
	progress?: { file: string; hook: string } | undefined
	/**
	 * The plugin the skill is developed in (R91): each arm loads its own copy of it, `withSkill` holding the skill and
	 * `baseline` holding the baseline's version or none. The skill is then not copied into the run folder. Both arms
	 * also load `dependencies`, the folders of the plugins it depends on (E-CC-H10).
	 */
	plugin?:
		| {
				name: string
				withSkill: string
				baseline: string
				dependencies?: string[] | undefined
				/** The manifest name of each of `dependencies`, in order, which a case's `stubs` key `<plugin>:<skill>` is matched against (#484). */
				dependencyNames?: string[] | undefined
				/**
				 * Each skill's eval folder in the original plugin (`from`) and where it goes in a run's copy (`at`, relative to
				 * it). A copy holds none while the run runs (#574); the provider places them after the run, before its checks,
				 * so a `script` check reaches a helper at `$SKILL_TEST_PLUGIN/skills/<skill>/evals/` (#582).
				 */
				evals?: { at: string; from: string }[] | undefined
		  }
		| undefined
	/** The harness each run drives, with where it keeps its config, skills, plugins, and login. */
	harness: SkillTestHarness
	/**
	 * Arms that each load an instruction instead of the skill and its baseline (`instruction compare`): `label` names the
	 * arm in promptfoo's output, `arm` in the progress lines, and `instruction` is the text put in the project
	 * instruction file. `skillFolder`, `baselineFolder`, and `plugin` are then not used.
	 */
	arms?: { label: string; arm: string; instruction: string }[] | undefined
	/** The file the first run that reaches the usage limit writes, so no later run starts (R162); absolute. */
	limitFile?: string | undefined
	/**
	 * The runs each arm of a case makes, by arm, when it keeps saved ones (#923); `instruction compare` sets it, since
	 * each wording may lack a different count.
	 */
	armRuns?: ((item: PlannedCase) => Record<string, number> | undefined) | undefined
	/**
	 * Only these runs, for a resume (R163): each is one run of a case, by its number, in the arms named (`skill`,
	 * `baseline`). Each becomes a test of its own that runs once, and the provider skips the arms it does not name.
	 */
	slots?: { case: string; run: number; arms: string[] }[] | undefined
	/** The sandbox settings each run takes, as `skill-design.test.sandbox` resolved them (#302). */
	sandbox: SandboxSettings
	/** The config's description; `skill test: <skill name>` when absent. */
	description?: string | undefined
}

/** The Agent SDK options for every run: only the run folder's own skills and settings, no web, a turn cap. */
function inner(model: string | undefined): Record<string, unknown> {
	return {
		...(model ? { model } : {}),
		apiKeyRequired: false,
		max_turns: 20,
		setting_sources: ['project'],
		skills: 'all',
		permission_mode: 'acceptEdits',
		append_allowed_tools: ['Write', 'Edit', 'Bash'],
		// No one answers a question in a run, so asking would wait until the time limit.
		disallowed_tools: ['WebFetch', 'WebSearch', 'AskUserQuestion'],
	}
}

/**
 * The provider that decides `judge` rubrics. It runs on the harness the runs drive (#357): Claude Code through the Agent
 * SDK, another through its own CLI. `default` leaves the model to the harness.
 */
export function judgeProvider(
	options: Pick<ConfigOptions, 'harness' | 'judge' | 'provider'>,
	timeout: number,
): Record<string, unknown> {
	const judgeModel = options.judge === harnessDefault ? undefined : options.judge
	return options.harness.id === 'claude-code' || !options.harness.command
		? {
				id: 'anthropic:claude-agent-sdk',
				config: {
					...(judgeModel ? { model: judgeModel } : {}),
					apiKeyRequired: false,
					setting_sources: [],
					max_turns: 2,
				},
			}
		: {
				id: `file://${options.provider}`,
				label: 'judge',
				config: {
					judge: true,
					harness: options.harness.id,
					isolation: options.harness.isolation,
					command: options.harness.command,
					timeout,
					...(judgeModel ? { model: judgeModel } : {}),
				},
			}
}

/** One saved reply to grade again by `skill rescore`: its key, the reply, and the judged criteria with their current rubrics. */
export type RescoreItem = { key: string; reply: string; judged: Record<string, string> }

/**
 * The promptfoo config of a rescore: no skill runs. Each saved reply is echoed back as the output of the `echo` provider,
 * and the current rubric of each of its judged criteria grades it, as in a test.
 */
export function rescoreConfig(
	items: RescoreItem[],
	options: Pick<ConfigOptions, 'harness' | 'judge' | 'provider'> & { timeout: number },
): Record<string, unknown> {
	const judge = judgeProvider(options, options.timeout)
	return {
		description: 'skill rescore',
		prompts: ['{{reply}}'],
		providers: ['echo'],
		tests: items.map((item) => ({
			description: item.key,
			vars: { reply: item.reply },
			assert: Object.entries(item.judged).map(([id, rubric]) => ({
				type: 'llm-rubric',
				value: rubric,
				metric: id,
				provider: judge,
			})),
		})),
	}
}

/** The promptfoo config for a plan: one provider per arm and one test per case, each criterion an assertion named by its ID. */
export function promptfooConfig(plan: TestPlan, options: ConfigOptions): Record<string, unknown> {
	const plugin = options.plugin
	const provider = (label: string, arm: string, skillDir: string | undefined, instruction?: string) => ({
		id: `file://${options.provider}`,
		label,
		config: {
			arm,
			skillName: options.skillName,
			timeout: plan.timeout,
			// The errors the provider watches each shell command's output for (R154).
			sandboxFaults: sandboxFaults.map(({ id, pattern }) => ({ id, pattern })),
			// The usage-limit messages that end a run as limit reached, and stop the runs after it (R162).
			usageLimits: usageLimits.map(({ id, pattern }) => ({ id, pattern })),
			...(options.limitFile ? { limitFile: options.limitFile } : {}),
			harness: options.harness.id,
			isolation: options.harness.isolation,
			...(options.harness.command ? { command: options.harness.command } : {}),
			...(options.progress ? { progressFile: options.progress.file } : {}),
			...(instruction !== undefined
				? { instruction }
				: plugin
					? {
							pluginName: plugin.name,
							pluginDir: arm === 'skill' ? plugin.withSkill : plugin.baseline,
							...(plugin.dependencies?.length ? { dependencyDirs: plugin.dependencies } : {}),
							...(plugin.dependencyNames?.length ? { dependencyNames: plugin.dependencyNames } : {}),
							...(plugin.evals?.length ? { pluginEvals: plugin.evals } : {}),
						}
					: skillDir
						? { skillDir }
						: {}),
			sandbox: options.sandbox,
			costCap: runCostCap,
			inner: inner(options.model),
		},
	})
	const judge = judgeProvider(options, plan.timeout)
	const testOf = (item: TestPlan['cases'][number]) => {
		const assert: Record<string, unknown>[] = []
		const tool = subagentTool(options.harness, item)
		if (item.kind === 'trigger') {
			const fired = 'context.providerResponse.metadata.skipped || context.providerResponse.metadata.fired'
			assert.push({
				type: 'javascript',
				value:
					item.expect === 'fire'
						? `!!(${fired})`
						: '!!context.providerResponse.metadata.skipped || !context.providerResponse.metadata.fired',
				metric: 'fired',
			})
		}
		for (const id of Object.keys(item.rubrics))
			assert.push({
				type: 'javascript',
				value: `!!context.providerResponse.metadata.checks?.[${JSON.stringify(id)}]?.pass`,
				metric: id,
			})
		for (const [id, rubric] of Object.entries(item.judged))
			assert.push({
				type: 'llm-rubric',
				value: rubric,
				metric: id,
				provider: judge,
			})
		return {
			description: item.id,
			vars: {
				prompt: item.prompt,
				kind: item.kind,
				// A case's own model wins over the run's (R161).
				...(item.model ? { model: item.model } : {}),
				// The most each arm's run may cost: the case's own cap, else its recorded cost with headroom (#394).
				costCap: JSON.stringify(armCaps(item.costCap, options.costs?.[item.id])),
				// The most turns a run of the case may take, when the case names its own (#600).
				...(item.turnCap ? { turnCap: String(item.turnCap) } : {}),
				...(item.files ? { files: item.files } : {}),
				...(item.setup ? { setup: item.setup } : {}),
				// The skills the case stubs, by name, each with the file holding the stub's reply (#484, R198).
				...(item.stubs && Object.keys(item.stubs).length ? { stubs: JSON.stringify(item.stubs) } : {}),
				// The commands the case replaces with a stand-in that records each call (#749).
				...(item.commandStubs?.length ? { commandStubs: JSON.stringify(item.commandStubs) } : {}),
				// The skills offered beside the skill under test (#803), each by name with its saved copy.
				...(item.beside?.length ? { beside: JSON.stringify(item.beside) } : {}),
				...(item.network?.length ? { network: JSON.stringify(item.network) } : {}),
				// The harness's subagent tool, for a case that hands a step to a fresh subagent; both arms get it (#439).
				...(tool ? { subagentTool: tool } : {}),
				// The other arm holds another version of the skill, so a trigger case runs there too (#907).
				...(plan.compare ? { __bothArms: 'true' } : {}),
				rubrics: JSON.stringify(item.rubrics),
			},
			assert,
		}
	}
	const tests = options.slots
		? options.slots.flatMap((slot) => {
				const item = plan.cases.find((planned) => planned.id === slot.case)
				if (!item) return []
				const test = testOf(item)
				const arms = slot.arms.filter((arm) => (caseArms(plan, item) as string[]).includes(arm))
				return [{ ...test, vars: { ...test.vars, __run: String(slot.run), __arms: JSON.stringify(arms) } }]
			})
		: plan.cases.map((item) => {
				const made = testOf(item)
				const armRunsLeft = options.armRuns?.(item) ?? (item.reused ? { skill: skillRunsLeft(plan, item) } : undefined)
				const test = armRunsLeft ? { ...made, vars: { ...made.vars, __armRuns: JSON.stringify(armRunsLeft) } } : made
				if (!item.baselineFrom) return test
				// A case that reuses its baseline runs its arm with the skill alone (#551), or, short of the plan's run
				// count, its baseline only in the runs it lacks (#568).
				const left = baselineRunsLeft(plan, item)
				return {
					...test,
					vars: { ...test.vars, ...(left ? { __baselineRuns: String(left) } : { __arms: JSON.stringify(['skill']) }) },
				}
			})
	return {
		description: options.description ?? `skill test: ${options.skillName}`,
		prompts: ['{{prompt}}'],
		...(options.progress ? { extensions: [`file://${options.progress.hook}:afterEach`] } : {}),
		evaluateOptions: { maxConcurrency: plan.concurrency, repeat: options.slots ? 1 : plan.runs },
		providers: options.arms
			? options.arms.map((item) => provider(item.label, item.arm, undefined, item.instruction))
			: [
					provider('with-skill', 'skill', options.skillFolder),
					// --no-baseline runs the arm with the skill alone (#551).
					...(plan.noBaseline
						? []
						: [
								options.baselineFolder
									? provider('baseline', 'baseline', options.baselineFolder)
									: provider('baseline', 'baseline', undefined),
							]),
				],
		tests,
	}
}
