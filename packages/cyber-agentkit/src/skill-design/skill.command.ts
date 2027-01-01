import { existsSync, mkdirSync, readFileSync, realpathSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { basename, isAbsolute, join, relative, resolve } from 'node:path'
import type { cli } from 'clibuilder'
import { command, exitCodes, t } from 'clibuilder'
import { type Answer, CliError, type Format, printAnswer, result } from 'clibuilder/axi'
import { collapseHome } from '../command-output/collapse-home.js'
import { type PresentHarnessSource, presentHarnesses } from '../detection/present-harnesses.js'
import { type HarnessId, harnessIds } from '../harness/harness-id.js'
import { type InstalledPlugin, installedPlugins } from '../plugins/installed-plugins.js'
import { findRoot, type ReferencePlugin, referenceLayers } from '../references/reference-layers.js'
import { knownBy } from '../references/reference-loads.js'
import { resolveReference } from '../references/resolve-reference.js'
import { withDefault } from '../references/skill-defaults.js'
import { findSkill } from '../skills/find-skill.js'
import {
	type Attestation,
	type AttestationView,
	attestedTarget,
	readAttestations,
	recordAttestation,
	skillFingerprint,
	viewAttestations,
} from './attestation.js'
import { regradePlanBaselines, withRegradedReplies } from './baseline-regrade.js'
import {
	baselineCalls,
	baselineKeys,
	baselineOpenedPaths,
	baselineRerunLines,
	recordedCalls,
	recordedOpenedPaths,
	withReusedBaselines,
} from './baseline-reuse.js'
import { resolveWeights, scoreText } from './category-score.js'
import { type FailOn, failOnPolicies, failsPolicy, type SkillCheckReport } from './check-skill.js'
import { combineReports, defaultSkillDirs, findSkills, type RepositoryCheckReport } from './check-skills.js'
import { unsandboxedEffectProblem } from './declared-effects.js'
import { addCase, addTriggerCase, type CaseChange, type CaseCheck, removeCase } from './eval-case.js'
import { type MigrationPlan, type MigrationWrite, planMigration, writeMigration } from './eval-migration.js'
import {
	type EvalReport,
	modelLines,
	modelScores,
	readEvalReport,
	reportMarkdown,
	resultScore,
	skillCriteria,
} from './eval-report.js'
import { readEvalSuite, triggerScope } from './eval-suite.js'
import {
	carryEntries,
	type ExpectedEntry,
	type ExpectedFile,
	entryIsStale,
	finishedCases,
	noWorseThanEntry,
	readEvalSet,
	recordedCosts,
	sandboxFailedCases,
} from './expected-result.js'
import {
	builtScriptsHash,
	inputHashes,
	runAssetFile,
	runInputOptions,
	runReferenceOptions,
	runResolver,
} from './input-hashes.js'
import { agreementLines, withMovement } from './judge-agreement.js'
import {
	clearKnownFailure,
	type KnownFailureMark,
	listKnownFailures,
	type MarkProblem,
	markKnownFailure,
} from './known-failures.js'
import { allEntries, caseRanOn, entriesForModel, modelEntry, type RanOn } from './model-entries.js'
import { type ModelResolve, resolveModels } from './model-probe.js'
import { type OtherVersion, type OtherVersions, otherVersions } from './other-version.js'
import {
	type PluginEvalRun,
	runPluginEval,
	runPluginEvalTest,
	type ScriptSandboxInstall,
} from './plugin-eval-backend.js'
import { dependencySkillFolders, listPlugins, type PluginList } from './plugin-load.js'
import { siblingSkills } from './repeated-guidance-checks.js'
import { runCheckScript } from './run-check-script.js'
import { liftCostLine, liftUsage, perPassingLine } from './run-cost.js'
import { runRecords, runsRerunLines, runsReusedLines, savedRuns, withKeptEntries, withReusedRuns } from './run-reuse.js'
import { type TriedSetup, trySetup } from './setup-try.js'
import { aspectNames, loadAspect } from './skill-aspects.js'
import { checkSkill } from './skill-check.js'
import { doctorSkills, type SkillDoctorReport } from './skill-doctor.js'
import { criteriaItems, readSkill, type SkillFiles } from './skill-files.js'
import { rescoreText, runRescore } from './skill-rescore.js'
import {
	acceptResult,
	holdBatchResult,
	lastResult,
	listSavedResults,
	lookupSavedResult,
	type PromptfooRun,
	type ResultLookupProblem,
	readExpectedFile,
	readLatest,
	readSavedReplies,
	resultsFolder,
	runPromptfoo,
	runTest,
	type SavedResult,
	saveCombinedBatches,
	saveResult,
	testFingerprint,
	writeExpectedFile,
} from './skill-test.js'
import {
	harnessDefault,
	recordedHarness,
	renamedTierWarning,
	resolveModel,
	resolvePlanModels,
	type SkillTestHarness,
	sameFamilyJudge,
	skillTestHarness,
	skillTestHarnesses,
} from './skill-test-harness.js'
import { type TriageCase, triageCase, triageText } from './skill-triage.js'
import { type SkillVetReport, vetSkill } from './skill-vet.js'
import {
	explainLine,
	type Selection,
	selectionLines,
	selectStale,
	sharedInputHint,
	withExplain,
} from './stale-cases.js'
import {
	measureStructure,
	type StructureMeasure,
	type StructureSources,
	structureSource,
	structureSummary,
} from './structure-measure.js'
import { sequentialPlan, testBackend, testBackends } from './test-backends.js'
import { mergeRounds } from './test-batch-result.js'
import { type PlannedBatches, splitIntoBatches } from './test-batches.js'
import { defaultTestBudget, estimateTest, estimateText, parseTestBudget } from './test-estimate.js'
import { categoryOf, orderPlan, sampleLighterPhases } from './test-phases.js'
import { type PlannedCase, planScripts, planTest, type TestPlan, withoutScripts, withRuns } from './test-plan.js'
import { planLine } from './test-progress.js'
import type {
	BaselinePass,
	CaseStatus,
	Incomplete,
	InputHashes,
	KnownFailure,
	Reply,
	ResumeOptions,
	ReuseSnapshot,
	Row,
	TestResult,
} from './test-result.js'
import { caseActualModel, notRunKind, notRunLine } from './test-result.js'
import {
	planRounds,
	type RoundsRun,
	roundsLeft,
	roundsText,
	sharedChangedScopes,
	stopHint,
	withLaterRounds,
} from './test-rounds.js'
import {
	defaultTemplate,
	resolveTestSandbox,
	type SandboxSettings,
	sandboxReferenceName,
	sandboxTemplatePrefix,
} from './test-sandbox.js'
import { verdictLines } from './version-verdict.js'
import { type GitHubGet, githubGet, type JsonGet, jsonGet, type SupplyChainSignals } from './vet-signals.js'
import { cloneSource, type FetchSource, parseVetSource } from './vet-source.js'
import { readTrustList, trustListName } from './vet-trust.js'

export type SkillCommandOptions = {
	plugin?: ReferencePlugin | undefined
	/** How promptfoo runs; tests pass a fake. */
	runPromptfoo?: PromptfooRun | undefined
	/** How `claude plugin eval` runs; tests pass a fake. */
	runPluginEval?: PluginEvalRun | undefined
	/** How the plugin-eval backend gets the sandbox a setup script runs in; tests pass a fake. */
	scriptSandbox?: ScriptSandboxInstall | undefined
	/** How `skill test` lists the plugins a run loads, to check each one does; tests pass a fake. */
	listPlugins?: PluginList | undefined
	/** How `skill test` asks the harness which model each name passed stands for (#567); tests pass a fake. */
	resolveModels?: ModelResolve | undefined
	/** The plugins Claude Code has installed, where a plugin's dependencies are found; tests pass a fake. */
	installedPlugins?: (() => Promise<readonly InstalledPlugin[]>) | undefined
	/** How `skill test` polls the progress file and spaces its "still running" lines; tests shorten them. */
	progress?: { heartbeatMs?: number | undefined; pollMs?: number | undefined } | undefined
	/** The machine's hardware threads, which bound how many runs go at once (R103); tests set it. */
	threads?: number | undefined
	/** How `skill vet` puts a source's files in its temporary folder; tests pass a fake. */
	fetchSource?: FetchSource | undefined
	/** How `skill vet` reads the GitHub API; tests pass a fake. */
	githubGet?: GitHubGet | undefined
	/** How `skill vet` reads the skills.sh install count; tests pass a fake. */
	skillsShGet?: JsonGet | undefined
	/** The time `skill vet` measures maintenance from; tests fix it. */
	now?: (() => Date) | undefined
}

function answerThenFail(answer: Answer<any>, format: Format): never {
	const text = printAnswer(answer, format)
	if (text !== undefined) process.stdout.write(text)
	throw CliError.reported(exitCodes.error)
}

function textReport(report: SkillCheckReport): string {
	const lines = [
		`${report.skill}: ${report.status} (${report.passed} passed, ${report.failed} failed of which ${report.critical} critical, ${report.notChecked} not checked, ${report.skipped} skipped)`,
	]
	for (const aspect of report.aspects) {
		lines.push(`${aspect.aspect} (${aspect.implementation}): ${aspect.status}`)
		for (const check of aspect.checks) {
			if (check.status === 'pass') continue
			const where = check.file ? ` [${check.file}]` : ''
			const needs = check.needs ? ` (needs /skill ${check.needs})` : ''
			const severity = check.status === 'fail' && check.severity ? ` (${check.severity})` : ''
			lines.push(
				`  ${check.id} ${check.status}${severity}: ${check.message ?? ''}${where}${check.status === 'not-checked' ? needs : ''}`,
			)
		}
	}
	return `${lines.join('\n')}\n`
}

function repositoryText(report: RepositoryCheckReport): string {
	const parts = report.reports.map((skill) =>
		textReport(skill).replace(/^[^:\n]+:/, `${skill.skill} (${skill.folder}):`),
	)
	parts.push(
		`${report.skills} skills: ${report.status} (${report.skillsFailed} failed; ${report.passed} checks passed, ${report.failed} failed of which ${report.critical} critical, ${report.notChecked} not checked, ${report.skipped} skipped)\n`,
	)
	return parts.join('\n')
}

function checkCommand({ plugin }: SkillCommandOptions): cli.Command {
	return command({
		name: 'check',
		description:
			'Check a skill folder against every aspect without running it: the checks a script decides pass or fail, each critical or a warning, and every other check is listed as not checked. Given no folder, checks every skill under `--dir`, by default `skills` and `.agents/skills`, and adds a summary. Exits 1 when a critical check fails, or with `--fail-on any` when any check does.',
		arguments: [
			{
				name: 'folder',
				description: 'The skill folder, holding its SKILL.md. Leave it out to check every skill under `--dir`.',
				type: t.string().optional(),
			},
		],
		options: {
			dir: {
				description: `A folder to find skills in, relative to the root; a glob such as \`plugins/*/skills\` names several, and \`**\` matches any depth. Each folder that is a skill is checked, else each skill directly under it, and a skill reached twice through a symlink is checked once. Repeat it for more. Defaults to ${defaultSkillDirs.map((dir) => `\`${dir}\``).join(' and ')}.`,
				type: t.array(t.string()).optional(),
			},
			root: {
				description:
					'The repository root whose references choose each aspect. Defaults to the nearest folder at or above the current directory holding `.git`.',
				type: t.string().optional(),
			},
			'fail-on': {
				description:
					'Which failures exit 1: `critical` (the default), which reports warnings and exits 0 on them, or `any`.',
				type: t.string().optional(),
			},
		},
		examples: [
			{ command: 'cyber-agentkit skill check .agents/skills/release-notes', description: 'Check one skill' },
			{
				command: 'cyber-agentkit skill check .agents/skills/release-notes --fail-on any',
				description: 'Fail on warnings too',
			},
			{ command: 'cyber-agentkit skill check', description: 'Check every skill under skills and .agents/skills' },
			{
				command: "cyber-agentkit skill check --dir .agents/skills --dir 'plugins/*/skills'",
				description: 'Check every skill in a monorepo',
			},
		],
		async run(
			this: { format: Format },
			args: {
				folder?: string | undefined
				dir?: string[] | undefined
				root?: string | undefined
				'fail-on'?: string | undefined
			},
		) {
			const failOn = (args['fail-on'] ?? 'critical') as FailOn
			if (!failOnPolicies.includes(failOn)) {
				process.stderr.write(
					`error: unknown-fail-on: no --fail-on ${args['fail-on']}; use ${failOnPolicies.join(' or ')}\n`,
				)
				throw CliError.reported(exitCodes.usage)
			}
			if (args.folder !== undefined && args.dir?.length) {
				process.stderr.write('error: folder-and-dir: give a skill folder or --dir, not both\n')
				throw CliError.reported(exitCodes.usage)
			}
			const skill = args.folder === undefined ? undefined : readSkill(args.folder)
			if (args.folder !== undefined && !skill) {
				process.stderr.write(`error: skill-missing: no SKILL.md in ${args.folder}\n`)
				throw CliError.reported(exitCodes.error)
			}
			const root = args.root === undefined ? findRoot(process.cwd()) : resolve(args.root)
			const dirs = args.dir?.length ? args.dir : defaultSkillDirs
			const found = skill ? [] : findSkills(root, dirs)
			if (!skill && found.length === 0) {
				process.stderr.write(`error: no-skills: no skill under ${dirs.join(', ')} in ${root}\n`)
				throw CliError.reported(exitCodes.error)
			}
			const home = homedir()
			const layers = await referenceLayers({
				root: args.root,
				cwd: process.cwd(),
				home,
				platform: process.platform,
				env: process.env,
				plugin,
			})
			const display = (path: string) => collapseHome(home, path)
			const aspects = aspectNames(layers).map((name) => loadAspect(name, layers, display))
			for (const aspect of aspects)
				for (const warning of aspect.warnings) process.stderr.write(`warning: ${aspect.aspect}: ${warning}\n`)
			const knownIn = (folder: string) => {
				const skillLayers = withDefault(layers, folder)
				return knownBy((name) => resolveReference(name, skillLayers).status === 'found')
			}
			if (skill) {
				const report = checkSkill(
					skill,
					aspects,
					runCheckScript,
					knownIn(skill.folder),
					runResolver(layers, skill.folder),
					siblingSkills(skill),
					runAssetFile(layers, skill.folder),
				)
				const answer = result(report, { render: { text: textReport } })
				if (failsPolicy(report, failOn)) answerThenFail(answer, this.format)
				return answer
			}
			const reports = found.flatMap(({ folder }) => {
				const files = readSkill(folder)
				return files
					? [
							{
								folder,
								report: checkSkill(
									files,
									aspects,
									runCheckScript,
									knownIn(folder),
									runResolver(layers, folder),
									siblingSkills(files),
									runAssetFile(layers, folder),
								),
							},
						]
					: []
			})
			const combined = combineReports(root, dirs, reports)
			const answer = result(combined, { render: { text: repositoryText } })
			if (failsPolicy(combined, failOn)) answerThenFail(answer, this.format)
			return answer
		},
	})
}

/** Whether `folder` is `root` or inside it, following links, so a link cannot pass a folder from elsewhere as inside. */
function isInside(root: string, folder: string): boolean {
	const real = (path: string) => {
		try {
			return realpathSync(path)
		} catch {
			return resolve(path)
		}
	}
	const path = relative(real(root), real(folder))
	return path === '' || (!path.startsWith('..') && !isAbsolute(path))
}

/** The folder results live under: the repository root, or the home folder outside a repository. */
function resultsBase(rootOption: string | undefined, home: string): string {
	const root = rootOption === undefined ? findRoot(process.cwd()) : resolve(rootOption)
	return existsSync(join(root, '.git')) ? root : home
}

/**
 * A regression guard's line (R160): a pass on both arms is what a guard is for, so it says so instead of reading as a
 * skill that adds nothing; a fail with the skill is still a fail.
 */
function guardLine(item: CaseStatus, threshold: number): string {
	const rate = item.ran === undefined ? '' : ` ${item.passed} of ${item.ran}`
	const base = item.baseline ? `, baseline ${item.baseline.passed} of ${item.baseline.ran}` : ''
	const note =
		item.status === 'fail'
			? 'a guard that fails with the skill is a failure'
			: item.status === 'pass' && item.baseline?.ran && item.baseline.passed >= Math.min(threshold, item.baseline.ran)
				? 'passes without the skill too, as a guard is expected to'
				: ''
	return `guard ${item.case}: ${item.status}${rate}${base}${note ? ` — ${note}` : ''}`
}

/**
 * The sandbox settings a test, a try, or a compare runs in (#302), as `skill-design.test.sandbox` or `--sandbox`
 * resolves them. Writes its warnings, and a warning for each sandbox the runs go without; exits on an unknown template
 * or settings it cannot read.
 */
export function testSandbox(
	layers: Parameters<typeof resolveTestSandbox>[0],
	flag: string | undefined,
): SandboxSettings {
	const chosen = resolveTestSandbox(layers, flag)
	if ('problem' in chosen) {
		process.stderr.write(`error: ${chosen.code}: ${chosen.problem}\n`)
		throw CliError.reported(chosen.code === 'unknown-sandbox' ? exitCodes.usage : exitCodes.error)
	}
	for (const warning of chosen.warnings) process.stderr.write(`warning: ${warning}\n`)
	const { shell, scripts } = chosen.settings
	const without =
		!shell.sandbox && !scripts.sandbox
			? 'shell commands, setup scripts, and script checks'
			: !shell.sandbox
				? 'shell commands'
				: !scripts.sandbox
					? 'setup scripts and script checks'
					: undefined
	if (without) {
		const source =
			chosen.from === 'flag'
				? '--sandbox'
				: chosen.from === 'plugin'
					? sandboxReferenceName
					: `${sandboxReferenceName} in the ${chosen.from} tier`
		const template = chosen.templates[0] ? `the ${chosen.templates[0]} template (${source})` : source
		process.stderr.write(
			`warning: no-sandbox: ${template} runs ${without} without a sandbox${shell.network === 'open' || scripts.network === 'open' ? ', with the network open' : ''}\n`,
		)
	}
	return chosen.settings
}

/** The settings, unless the skill declares a system effect and its runs would go without a sandbox (#749); exits then. */
function containedSandbox(skill: SkillFiles, settings: SandboxSettings, contained = true): SandboxSettings {
	const problem = unsandboxedEffectProblem(skill, settings, contained)
	if (!problem) return settings
	process.stderr.write(`error: effect-uncontained: ${problem}\n`)
	throw CliError.reported(exitCodes.error)
}

const sandboxOption = {
	description: `The sandbox template each run takes: the name of a \`${sandboxTemplatePrefix}<template>\` reference, such as \`folder-only\`, which runs shell commands, setup scripts, and \`script\` checks without a sandbox for a machine that cannot run one, or \`default\` (\`${defaultTemplate}\`). Without it, the runs take what \`${sandboxReferenceName}\` holds in the managed, repo, or user tier, else the plugin's, which extends \`${defaultTemplate}\`.`,
	type: t.string().optional(),
}

/**
 * The entries the first-pass rule reads (#322), with a `not-tested` one that has a current attested pass (#323) counted
 * as passed: an attested pass is a skipped variant, not a failure. A stale one counts for nothing, and a run's own `fail` or
 * `not-run` is never changed.
 */
/** A `test` report with the skill's attested passes beside the run (#323), each marked stale when the skill changed since. */
function withAttested(result: TestResult, skillFolder: string): TestResult {
	const attested = readAttestations(skillFolder)
	return attested.length ? { ...result, attested: viewAttestations(attested, skillFingerprint(skillFolder)) } : result
}

/**
 * An attested pass's line in a `test` report (#323): where it was seen, never a pass rate. When this run fails the same
 * criterion or case, the line says the run decides, so an older attested pass hides no failure.
 */
export function attestedLine(item: AttestationView, result: Pick<TestResult, 'criteria' | 'cases'>): string {
	const run =
		item.case !== undefined
			? result.cases.find((other) => other.case === item.case)?.status
			: result.criteria.find((other) => other.id === item.id)?.status
	const parts = [
		`${attestedTarget(item)}: attested${item.stale ? ', stale: skill changed since' : ''} (${item.evidence})`,
	]
	if (item.note) parts.push(` — ${item.note}`)
	parts.push(` (${item.by ? `by ${item.by}, ` : ''}${item.at.slice(0, 10)})`)
	if (run === 'fail') parts.push('; this run fails it, and the run decides')
	return parts.join('')
}

/** A known failure's line in a `test` report (#329): what is marked, how its runs went, and why it is known to fail. */
export function knownFailureLine(item: KnownFailure): string {
	return `known failure: ${markTarget(item)} ${item.passed} of ${item.ran} — ${item.reason}`
}

/** A mark the run passed, in a `test` report (#329): it asks for the mark to be cleared, with the command. */
export function fixedLine(item: KnownFailure, folder: string | undefined): string {
	return `fixed? remove the mark: ${markTarget(item)} passed ${item.passed} of ${item.ran}, marked known to fail (${item.reason}); clear it with \`${clearMarkCommand(folder, item)}\``
}

/**
 * A criterion the run without the skill passes too (R196, #464), in a `test` report: a warning, not a failure, naming the
 * cases that do not show what the skill adds and the two ways out.
 */
export function baselinePassLine(item: BaselinePass): string {
	return `warning: baseline-passes: ${item.criterion} passes without the skill too in ${item.cases.join(', ')}; draft a harder case where the natural move without the skill breaks it, or mark ${item.cases.length === 1 ? 'the case' : 'the cases'} \`guard: true\` if the behavior is meant to hold without the skill`
}

/**
 * What the report adds to the model a result names (#567): the model ID its runs ran on, when that is not the name, or
 * that the harness reported none, so the model is recorded by the name passed.
 */
export function modelNote(result: Pick<TestResult, 'model' | 'actualModel' | 'modelRecordedBy'>): string {
	if (result.actualModel && result.actualModel !== result.model) return ` (ran on ${result.actualModel})`
	if (result.modelRecordedBy === 'name')
		return ' (recorded by the name passed: the harness reported no model the runs ran on)'
	return ''
}

/** The model ID each case's runs ran on in a result (#567), by case ID, for the cases whose harness reported one. */
function ranModels(result: TestResult): Record<string, string> {
	return Object.fromEntries(
		result.cases.flatMap((item) => {
			const model = caseActualModel(result, item.case)
			return model ? [[item.case, model]] : []
		}),
	)
}

/** The text report; `folder` is where the result was saved, so the replies file is named in full. */
function testText(result: TestResult, folder?: string): string {
	const lines = [
		`${result.skill}: ${result.runs} runs per case, threshold ${result.threshold}${result.configured ? ` (--runs; the skill's own is ${result.configured.threshold} of ${result.configured.runs})` : ''}, baseline ${result.baseline}${result.model ? `, model ${result.model === harnessDefault ? "the harness's default" : result.model}${modelNote(result)}` : ''}${result.judge ? `, judge ${result.judge === harnessDefault ? "the harness's default" : result.judge}` : ''}`,
	]
	// Saved runs a test with more runs kept, by the result they come from, and why others ran them all (#923).
	lines.push(...runsReusedLines(result.runsReused ?? []), ...runsRerunLines(result.runsRerun ?? []))
	// A reused baseline is named by the result its runs come from (#551), with how many runs it reused and added (#568).
	for (const item of result.baselineReused ?? [])
		lines.push(
			`baseline reused: ${item.case} — ${item.runs} ${item.runs === 1 ? 'run' : 'runs'} without the skill from the result of ${item.from}${item.added ? `, ${item.added} new` : ''}`,
		)
	// A reused baseline graded again says which criteria and how many runs (#565).
	for (const item of result.baselineRegraded ?? [])
		lines.push(
			`baseline regraded: ${item.case} — ${item.criteria.join(', ')} graded again on its ${item.runs} saved ${item.runs === 1 ? 'run' : 'runs'} without the skill, with the current checks`,
		)
	// A recorded baseline that ran again says why, such as the parts of its key that changed (#562).
	lines.push(...baselineRerunLines(result.baselineRerun ?? []))
	// How often the judge matched a person's labels, beside the pass rates it grades (#495).
	if (result.agreement) lines.push(...agreementLines(result.agreement))
	// Each case on a model of its own says so, so its result is not read as the run's model's (R161).
	for (const item of result.cases) if (item.model) lines.push(`model ${item.case}: ${item.model}`)
	// Sandbox failures come first, so the pass rates below are not read as the skill's (R154).
	const sandbox = result.sandboxFailures ?? []
	if (sandbox.length) {
		lines.push(
			`warning: ${sandbox.length} ${sandbox.length === 1 ? 'run was a sandbox failure' : 'runs were sandbox failures'}: the test sandbox broke ${sandbox.length === 1 ? 'its' : 'their'} shell, so no pass rate counts ${sandbox.length === 1 ? 'it' : 'them'}`,
		)
		const byCase = new Map<string, { skill: number; baseline: number }>()
		for (const item of sandbox) {
			const counts = byCase.get(item.case) ?? { skill: 0, baseline: 0 }
			counts[item.arm]++
			byCase.set(item.case, counts)
		}
		for (const [id, counts] of byCase)
			lines.push(
				`sandbox failure: ${id} — ${counts.skill} with the skill, ${counts.baseline} without — ${sandbox.find((item) => item.case === id)?.text}`,
			)
	}
	// A reached usage limit comes first too: the runs it left count toward no pass rate below (R162).
	const incomplete = result.incomplete
	if (incomplete) {
		const left = incomplete.left
			.map((item) => `${item.case} (${item.arm === 'skill' ? 'with skill' : 'without skill'}, run ${item.run})`)
			.join(', ')
		lines.push(
			`warning: incomplete: the usage limit was reached (${incomplete.text})${incomplete.resets && !incomplete.text.includes(incomplete.resets) ? `; it resets ${incomplete.resets}` : ''}; ${incomplete.left.length} ${incomplete.left.length === 1 ? 'run is' : 'runs are'} left and count toward no pass rate: ${left}`,
		)
	}
	lines.push(...roundsText(result.rounds))
	// After the warnings, so a score is not read as covering a run the sandbox or the limit left out (#637).
	lines.push(...scoreText(resultScore(result, result.folder)))
	lines.push(...modelLines(result.models))
	const known = result.knownFailures ?? []
	for (const item of result.trigger) {
		const mark = known.find((entry) => entry.case === item.case && entry.criterion === undefined)
		const status = item.status === 'known-failure' ? `known failure (${mark?.reason ?? 'marked'})` : item.status
		lines.push(
			`trigger ${item.case} (${item.expect}): ${status}, fired ${item.fired} of ${item.ran}${besideText(item)} — ${item.prompt}`,
		)
	}
	for (const item of result.criteria) {
		const rate = item.ran === undefined ? '' : ` ${item.passed} of ${item.ran}`
		const base = item.baseline ? `, baseline ${item.baseline.passed} of ${item.baseline.ran}` : ''
		lines.push(
			`${item.id}${item.guard ? ' (guard)' : ''}: ${item.status === 'known-failure' ? 'known failure' : item.status}${rate}${base}${item.reason ? ` — ${item.reason}` : ''}`,
		)
		for (const failure of item.failures ?? [])
			lines.push(
				`  ${failure.case} run ${failure.run}${failure.from ? ` of the result of ${failure.from}` : ''}: ${failure.output.split('\n').slice(0, 3).join(' ').slice(0, 200)}`,
			)
	}
	// Known failures stand apart from the passes and failures (#329); a mark the run passed asks to be cleared.
	for (const item of known.filter((entry) => entry.criterion !== undefined && entry.status === 'known-failure'))
		lines.push(knownFailureLine(item))
	for (const item of known.filter((entry) => entry.status === 'fixed')) lines.push(fixedLine(item, result.folder))
	for (const item of result.cases) if (item.guard) lines.push(guardLine(item, result.threshold))
	for (const item of result.baselinePasses ?? []) lines.push(baselinePassLine(item))
	const usage = liftUsage(result.cases)
	if (usage) {
		lines.push(perPassingLine(usage))
		const costly = liftCostLine(usage)
		if (costly) lines.push(costly)
	}
	for (const item of result.attested ?? []) lines.push(attestedLine(item, result))
	for (const item of result.notRun) lines.push(notRunLine(item))
	for (const item of result.overLimit ?? []) lines.push(`skipped: ${item.case} — ${item.reason}`)
	if (result.sandbox)
		lines.push(
			`sandbox: ${result.sandbox} — ${{ none: 'no sandbox around shell commands or scripts', 'shell-only': 'setup scripts and script checks ran without the script sandbox', 'scripts-only': 'shell commands ran without the OS sandbox' }[result.sandbox]}`,
		)
	if (result.leaks) lines.push(`not isolated: every run read ${result.leaks}`)
	for (const item of result.wroteOutside ?? [])
		lines.push(`wrote outside: ${item.case} run ${item.run} (${item.arm}) changed ${item.target}`)
	for (const item of result.blocked ?? [])
		lines.push(
			`blocked: ${item.case} run ${item.run} (${item.arm}) tried to ${item.what === 'network' ? 'reach' : item.what} ${item.target}`,
		)
	if (result.replies) lines.push(`replies of every run: ${folder ? join(folder, result.replies) : result.replies}`)
	// Which scopes ran and why, when the current cases were left out (R177).
	if (result.selected?.current || result.selected?.notSelecting?.length) lines.push(...selectionLines(result.selected))
	else if (result.selected?.explain) lines.push(explainLine(result.selected.explain))
	if (result.partial)
		lines.push(`partial: only ${result.partial.cases.join(', ')} ran; compared with their expected entries only`)
	if (incomplete)
		lines.push(
			`incomplete: a case with a run at the limit gets no expected entry; run \`skill test --resume\` on the skill${incomplete.resets ? ` after the limit resets (${incomplete.resets})` : ' after the limit resets'} to run only the runs left`,
		)
	if (result.resumedFrom) lines.push(`resumed: holds the runs of ${result.resumedFrom} and the runs it had left`)
	for (const group of result.expectedWritten ?? [])
		lines.push(
			group.by === 'accept'
				? `accepted into evals/expected.json: ${group.cases.join(', ')}`
				: group.by === 'no-worse'
					? `stale, and no worse on every criterion: saved in evals/expected.json: ${group.cases.join(', ')}`
					: `no expected entry yet, and passed: saved in evals/expected.json: ${group.cases.join(', ')}`,
		)
	for (const item of result.notSavedAsExpected ?? [])
		lines.push(
			`${item.hasEntry ? 'expected entry not updated' : `no expected entry${item.otherModel ? ' on this model' : ''}`} for ${item.case}: ${item.reason}; run \`skill accept${item.reason === failedReason ? ' --allow-failing' : ''}\` on the skill to accept it anyway`,
		)
	if (result.expectedHeld?.length)
		lines.push(
			`not saved in evals/expected.json: ${result.expectedHeld.join(', ')} had sandbox failures; review them, then run \`skill accept\` on the skill to accept them`,
		)
	for (const item of result.comparedCarried ?? [])
		lines.push(`compared with a carried entry: ${item.case} was carried forward, not run (${item.reason})`)
	if (result.noPrevious) lines.push('no expected or previous result to compare with')
	else
		for (const item of result.changed ?? [])
			lines.push(`changed since ${result.comparedWith}: ${item.case} ${item.from} → ${item.to}`)
	// Whether the skill as a whole did better, by a rule that takes chance into account (#906).
	if (result.comparison)
		lines.push(
			...verdictLines(
				result.comparison,
				result.comparison.against ??
					(result.comparedWith === 'expected' ? 'the expected result' : 'the previous result'),
			),
		)
	// A comparison across models says so (R161): the same change and its models, one line for the cases sharing them.
	const models = new Map<string, string[]>()
	for (const item of result.modelChanged ?? []) {
		const key = `${item.from} → ${item.to}`
		models.set(key, [...(models.get(key) ?? []), item.case])
	}
	for (const [key, cases] of models)
		lines.push(
			`warning: model changed since ${result.comparedWith}: ${key} for ${cases.length === result.cases.filter((item) => item.status !== 'not-run').length ? 'every case that ran' : cases.join(', ')}; a change there may be the model's, not the skill's`,
		)
	for (const item of result.moved ?? [])
		lines.push(
			`moved across accepted results: ${item.case} ${item.rates.map((rate, index) => `${index === item.rates.length - 1 ? 'now ' : ''}${rate.passed} of ${rate.ran}`).join(' → ')}${item.inconclusive ? '; inconclusive: runs this few can differ that much by chance' : ''}`,
		)
	// Last, so the reason for exit 1 is not lost among the lines above (#877).
	if (result.exitReasons?.length) lines.push(`exit 1: ${result.exitReasons.join('; ')}`)
	return `${lines.join('\n')}\n`
}

type OverLimit = { case: string; reason: string }

type TestArgs = {
	folder: string
	harness?: string | undefined
	sandbox?: string | undefined
	backend?: string | undefined
	sequential?: boolean | undefined
	model?: string
	judge?: string
	'no-judge'?: boolean | undefined
	baseline?: string
	'no-baseline'?: boolean | undefined
	compare?: string | undefined
	plugin?: string[] | undefined
	root?: string | undefined
	accept?: boolean | undefined
	'accept-passing'?: boolean | undefined
	resume?: boolean | undefined
	'trust-scripts'?: boolean | undefined
	case?: string[] | undefined
	all?: boolean | undefined
	estimate?: boolean | undefined
	runs?: number | undefined
	'budget-cost'?: number | undefined
	'budget-runs'?: number | undefined
	batches?: string | undefined
	'batch-cost'?: number | undefined
	'batch-runs'?: number | undefined
	'keep-going'?: boolean | undefined
}

function testCommand({
	plugin,
	runPromptfoo: run = runPromptfoo,
	runPluginEval: pluginEval = runPluginEval,
	scriptSandbox,
	listPlugins: list = listPlugins,
	resolveModels: askModels = resolveModels,
	installedPlugins: installed = async () => (await installedPlugins('claude-code')).plugins,
	progress,
	threads,
}: SkillCommandOptions): cli.Command {
	type Executed =
		| {
				kind: 'done'
				data: unknown
				text: () => string
				fails: boolean
				incomplete: boolean
				/** Set when a failure, or a round that could not run, stops the batches after this one (R244). */
				stops?: boolean
		  }
		| { kind: 'split'; planned: PlannedBatches; sampled?: string[]; overLimit: OverLimit[] }
	/** One test of the planned cases: the whole test, or one batch of it (#620). */
	const execute = async function (
		this: { ui?: { displayLevel?: string } },
		args: TestArgs,
		batch?: {
			number: number
			of: number
			rounds: string[][]
			later: string[][]
			sampled?: string[]
			accepting?: boolean
		},
		versions: OtherVersions = otherVersions(),
	): Promise<Executed> {
		const skill = readSkill(args.folder)
		if (!skill) {
			process.stderr.write(`error: skill-missing: no SKILL.md in ${args.folder}\n`)
			throw CliError.reported(exitCodes.error)
		}
		// A resume runs again with the options the incomplete result was made with (R163).
		let resume: { rows: Row[]; latest: TestResult; incomplete: Incomplete } | undefined
		if (args.resume) {
			const given = (
				[
					'case',
					'all',
					'model',
					'judge',
					'no-judge',
					'baseline',
					'compare',
					'no-baseline',
					'harness',
					'backend',
					'sequential',
					'sandbox',
					'estimate',
					'runs',
					'batches',
					'batch-cost',
					'batch-runs',
					'keep-going',
				] as const
			).filter((key) => args[key] !== undefined)
			if (given.length) {
				process.stderr.write(
					`error: resume-options: --resume runs with the options of the result it resumes; drop ${given.map((key) => `--${key}`).join(', ')}\n`,
				)
				throw CliError.reported(exitCodes.usage)
			}
			const name =
				typeof skill.frontmatter?.['name'] === 'string' ? (skill.frontmatter['name'] as string) : skill.folderName
			const folder = resultsFolder(resultsBase(args.root, homedir()), name)
			const latest = readLatest(folder)
			const incomplete = latest?.incomplete
			if (!latest || !incomplete) {
				process.stderr.write(
					`error: nothing-to-resume: the last test of ${name} is ${latest ? 'not incomplete' : 'not saved'}; run \`skill test\` without --resume\n`,
				)
				throw CliError.reported(exitCodes.error)
			}
			let rows: Row[] | undefined
			try {
				rows = incomplete.runs ? (JSON.parse(readFileSync(join(folder, incomplete.runs), 'utf8')) as Row[]) : undefined
			} catch {
				rows = undefined
			}
			if (!rows || !incomplete.options || !incomplete.fingerprint) {
				process.stderr.write(
					`error: resume-unavailable: the last test of ${name} kept no runs to resume from; run the whole test again\n`,
				)
				throw CliError.reported(exitCodes.error)
			}
			resume = { rows, latest, incomplete }
			args.harness = incomplete.options.harness
			args.backend = incomplete.options.backend
			args.sequential = incomplete.options.sequential
			args.case = incomplete.options.cases
			args.model = incomplete.options.model
			args.judge = incomplete.options.judge
			args['no-judge'] = incomplete.options.noJudge
			args.baseline = incomplete.options.baseline
			args['trust-scripts'] = incomplete.options.trustScripts
			args.sandbox = incomplete.options.sandbox
			args.runs = incomplete.options.runs
			args['no-baseline'] = incomplete.options.noBaseline
			args.compare = incomplete.options.compare
			args['keep-going'] = incomplete.options.keepGoing
		}
		if (args.runs !== undefined && (!Number.isInteger(args.runs) || args.runs < 1)) {
			process.stderr.write(`error: runs-invalid: --runs takes a whole number of at least 1, not ${args.runs}\n`)
			throw CliError.reported(exitCodes.usage)
		}
		if (args.batches !== undefined && args.batches !== 'all') {
			process.stderr.write(`error: batches-invalid: --batches takes \`all\`, not ${args.batches}\n`)
			throw CliError.reported(exitCodes.usage)
		}
		if (args['batch-cost'] !== undefined && !(args['batch-cost'] > 0)) {
			process.stderr.write(
				`error: batch-cost-invalid: --batch-cost takes an amount over 0, not ${args['batch-cost']}\n`,
			)
			throw CliError.reported(exitCodes.usage)
		}
		if (args['batch-runs'] !== undefined && (!Number.isInteger(args['batch-runs']) || args['batch-runs'] < 1)) {
			process.stderr.write(
				`error: batch-runs-invalid: --batch-runs takes a whole number of at least 1, not ${args['batch-runs']}\n`,
			)
			throw CliError.reported(exitCodes.usage)
		}
		const harnessId = args.harness ?? 'claude-code'
		if (!(harnessIds as readonly string[]).includes(harnessId)) {
			process.stderr.write(
				`error: unknown-harness: no harness ${harnessId}; skill test drives ${skillTestHarnesses.join(', ')}\n`,
			)
			throw CliError.reported(exitCodes.usage)
		}
		const driver = skillTestHarness(harnessId as HarnessId)
		if ('problem' in driver) {
			process.stderr.write(`error: unsupported-harness: ${driver.problem}\n`)
			throw CliError.reported(exitCodes.usage)
		}
		// A tier becomes the harness's model, and with none named the runs take its mid tier (R161).
		const runModel = resolveModel(driver, args.model)
		if ('problem' in runModel) {
			process.stderr.write(`error: unknown-tier: ${runModel.problem}\n`)
			throw CliError.reported(exitCodes.usage)
		}
		if (runModel.renamed) process.stderr.write(`warning: ${renamedTierWarning('--model', runModel.renamed)}\n`)
		const harness =
			runModel.model === undefined
				? driver
				: (skillTestHarness(harnessId as HarnessId, runModel.model) as SkillTestHarness)
		if (runModel.model === undefined)
			process.stderr.write(
				`warning: harness-default-model: ${harness.id} has no known mid-tier model, so each run uses its default; name one with --model\n`,
			)
		const backend = args.backend ?? 'promptfoo'
		if (!testBackend(backend)) {
			process.stderr.write(
				`error: unknown-backend: no backend ${backend}; use ${testBackends.map((item) => item.id).join(' or ')}\n`,
			)
			throw CliError.reported(exitCodes.usage)
		}
		if (backend === 'plugin-eval' && harness.id !== 'claude-code') {
			process.stderr.write(
				`error: unsupported-harness: the plugin-eval backend drives claude-code only, not ${harness.id}\n`,
			)
			throw CliError.reported(exitCodes.usage)
		}
		// The judge runs on the harness the runs drive, and with none named takes its mid tier, as the runs do (#357).
		if (args.judge !== undefined && args['no-judge']) {
			process.stderr.write('error: judge-conflict: --judge and --no-judge cannot be used together\n')
			throw CliError.reported(exitCodes.usage)
		}
		let judge: string | undefined
		let recordedJudge: string | undefined
		if (!args['no-judge']) {
			const resolved = resolveModel(driver, args.judge)
			if ('problem' in resolved) {
				process.stderr.write(`error: unknown-tier: judge: ${resolved.problem}\n`)
				throw CliError.reported(exitCodes.usage)
			}
			if (resolved.renamed) process.stderr.write(`warning: ${renamedTierWarning('--judge', resolved.renamed)}\n`)
			judge = resolved.model ?? harnessDefault
			recordedJudge = resolved.recorded
		}
		if (args['no-baseline'] && args.baseline !== undefined) {
			process.stderr.write(
				'error: baseline-conflict: --baseline names a version to compare with and --no-baseline runs none; drop one\n',
			)
			throw CliError.reported(exitCodes.usage)
		}
		if (args['no-baseline'] && backend !== 'promptfoo') {
			process.stderr.write(
				`error: unsupported-backend: --no-baseline runs on the promptfoo backend only, not ${backend}\n`,
			)
			throw CliError.reported(exitCodes.usage)
		}
		let other: OtherVersion | undefined
		if (args.compare !== undefined) {
			if (args.baseline !== undefined || args['no-baseline']) {
				process.stderr.write(
					'error: compare-conflict: --compare runs another version of the skill in place of the baseline; drop --baseline or --no-baseline\n',
				)
				throw CliError.reported(exitCodes.usage)
			}
			if (backend !== 'promptfoo') {
				process.stderr.write(
					`error: unsupported-backend: --compare runs on the promptfoo backend only, not ${backend}\n`,
				)
				throw CliError.reported(exitCodes.usage)
			}
			const opened = versions.open(skill, args.compare)
			if ('problem' in opened) {
				process.stderr.write(`error: compare-version: ${opened.problem}\n`)
				throw CliError.reported(exitCodes.error)
			}
			// A resume opens the commit, and keeps the name the stopped test gave it.
			other = { ...opened, label: resume?.latest.comparison?.against ?? opened.label }
			// A verdict rests on many cases, and the estimate counts them all, so a failed case stops none of them.
			args['keep-going'] = true
		}
		if (args.accept && args['accept-passing']) {
			process.stderr.write(
				'error: accept-conflict: --accept writes the entry of every finished case and --accept-passing only those that passed; drop one\n',
			)
			throw CliError.reported(exitCodes.usage)
		}
		if (args.all && args.case?.length) {
			process.stderr.write('error: case-conflict: --all runs every case; drop it, or drop --case\n')
			throw CliError.reported(exitCodes.usage)
		}
		const home = homedir()
		const layers = await referenceLayers({
			root: args.root,
			cwd: process.cwd(),
			home,
			platform: process.platform,
			env: process.env,
			plugin,
		})
		const verification = loadAspect('skill-design.aspects.verification', layers, (path) => collapseHome(home, path))
		const planOptions = {
			judge,
			...(args['no-judge'] ? { noJudge: 'it needs a judge, and the test ran with --no-judge' } : {}),
			threads,
		}
		let planned = planTest(skill, { ...planOptions, cases: args.case })
		if ('problem' in planned) {
			process.stderr.write(`error: ${planned.code}: ${planned.problem}\n`)
			throw CliError.reported(planned.code === 'unknown-case' ? exitCodes.usage : exitCodes.error)
		}
		// What the run's inputs hash to, recorded with it (R181), and what it depends on that selects nothing (R179).
		const hashed = inputHashes(
			skill,
			planned.plan.criteria,
			await runInputOptions(layers, skill.folder, { harness: harness.id, plugins: args.plugin, installed }),
		)
		const scriptsHash = builtScriptsHash(skill)
		const inputs: InputHashes | undefined = hashed && {
			...hashed,
			reported: {
				...(scriptsHash ? { scripts: scriptsHash } : {}),
				harness: harness.id,
				verification: `${verification.name} from ${verification.implementation}`,
			},
		}
		// With no case named, only the stale cases run (R177); a resume runs what the stopped test planned.
		let selection: Selection | undefined
		const evalSet = readEvalSet(skill.folder, planned.plan.criteria)
		const staleness =
			!resume && !batch && inputs && evalSet
				? selectStale(evalSet, inputs, readExpectedFile(skill.folder, evalSet))
				: undefined
		if (!args.case?.length && !args.all && staleness && evalSet) {
			selection = withExplain(staleness, `${args.folder.replace(/\/+$/, '')}/SKILL.md`)
			// A case with an outside effect is still planned, so the report names it as skipped.
			const named = [...selection.stale, ...(selection.outside ?? [])]
			if (named.length < evalSet.cases.length) {
				if (named.length) planned = planTest(skill, { ...planOptions, cases: named })
				else {
					const { judge: _judge, ...rest } = planned.plan
					planned = { plan: { ...rest, cases: [], notRun: [], only: [] }, warnings: planned.warnings }
				}
				if ('problem' in planned) {
					process.stderr.write(`error: ${planned.code}: ${planned.problem}\n`)
					throw CliError.reported(exitCodes.error)
				}
			}
		}
		for (const warning of planned.warnings) process.stderr.write(`warning: ${warning}\n`)
		// --runs replaces the skill's run count for this test (#536); the estimate and the result take the chosen one.
		if (args.runs !== undefined) planned.plan = withRuns(planned.plan, args.runs)
		if (planned.plan.judge === harnessDefault)
			process.stderr.write(
				`warning: harness-default-judge: ${harness.id} has no known mid-tier model, so the judge uses its default; name one with --judge\n`,
			)
		const modelled = resolvePlanModels(planned.plan, harness, args.model)
		if ('problem' in modelled) {
			process.stderr.write(`error: unknown-tier: ${modelled.problem}\n`)
			throw CliError.reported(exitCodes.usage)
		}
		for (const warning of modelled.warnings) process.stderr.write(`warning: ${warning}\n`)
		planned.plan =
			recordedJudge === undefined || modelled.plan.judge === undefined
				? modelled.plan
				: { ...modelled.plan, recordedJudge }
		// A judge of the runs' own family grades its family's work, so the test says so (civitas 0013).
		const selfGrade = sameFamilyJudge(
			planned.plan.judge,
			[planned.plan.model ?? harnessDefault, ...planned.plan.cases.flatMap((item) => (item.model ? [item.model] : []))],
			harness.id,
		)
		if (selfGrade) process.stderr.write(`warning: ${selfGrade}\n`)
		// The scripts of a skill from outside the repository are listed, and run only when the author trusts them (R158).
		const repository = args.root === undefined ? findRoot(process.cwd()) : resolve(args.root)
		const scripts = planScripts(planned.plan)
		if (scripts.length && !isInside(repository, skill.folder)) {
			const listed = scripts
				.map(
					(item) =>
						`case ${item.case}: ${item.kind === 'setup' ? `setup script ${item.script}` : `script check \`${item.script}\``}`,
				)
				.join('; ')
			if (args['trust-scripts'])
				process.stderr.write(
					`warning: untrusted-scripts: ${skill.folder} is outside ${repository}; running its scripts, as --trust-scripts asks: ${listed}\n`,
				)
			else {
				process.stderr.write(
					`warning: untrusted-scripts: ${skill.folder} is outside ${repository}, so its scripts run only with --trust-scripts; read them first: ${listed}\n`,
				)
				planned.plan = withoutScripts(
					planned.plan,
					'it runs a script from outside this repository; read it, then pass --trust-scripts',
				)
			}
		}
		// --no-baseline runs only the arm with the skill; otherwise a case reuses its entry's baseline when its key holds (#551),
		// and one that cannot says why (#562).
		// A key covers the other skills the entry's baseline called or opened (#566, #830); the one recorded covers those
		// the runs did.
		const sandbox = containedSandbox(skill, testSandbox(layers, args.sandbox), backend !== 'plugin-eval')
		if (other) planned.plan = { ...planned.plan, compare: other.label }
		const keyed = inputs && backend === 'promptfoo' && args.baseline === undefined && !other
		const recordable = inputs && backend === 'promptfoo'
		const expectedRead = recordable
			? readExpectedFile(skill.folder, readEvalSet(skill.folder, planned.plan.criteria))
			: undefined
		const skillName =
			typeof skill.frontmatter?.['name'] === 'string' ? (skill.frontmatter['name'] as string) : skill.folderName
		const resultFolderForHistory = resultsFolder(resultsBase(args.root, home), skillName)
		// A test asked for more runs than a saved record holds keeps its runs and makes only the rest (#923). A resume
		// keeps what the stopped test planned to keep.
		const savedByCase =
			// Two versions are compared by the runs of one session, so none is kept from an earlier one (#907).
			recordable && !resume && !other
				? savedRuns(
						planned.plan,
						listSavedResults(resultFolderForHistory).flatMap(({ result: item }) =>
							item.folder === undefined || item.folder === skill.folder ? [item] : [],
						),
						expectedRead,
					)
				: {}
		const adding = Object.values(savedByCase).some((records) =>
			records.some((item) => item.planned < planned.plan.runs && item.entry.hashes?.run),
		)
		// The key names the model each name stands for now (#567), so a new model behind an alias or `default` runs
		// the baseline again. Only a case whose entry holds a baseline key can reuse one, so only then is the harness asked,
		// and when a test adds runs to saved ones (#923).
		let models: Record<string, string> | undefined
		const recordsBaseline = (expectedRead ? allEntries(expectedRead) : []).some((entry) => entry.hashes?.baseline)
		if ((keyed && !args['no-baseline'] && recordsBaseline) || adding) {
			const names = [
				...new Set([planned.plan.model, ...planned.plan.cases.map((item) => item.model)].flatMap((name) => name ?? [])),
			]
			const asked = await askModels(harness, names)
			if ('problem' in asked)
				process.stderr.write(
					`warning: model-unresolved: could not ask ${harness.id} which model ${names.join(', ')} stands for (${asked.problem}); runs recorded on the model they ran on run again\n`,
				)
			else models = asked.models
		}
		const runContext = {
			harness: recordedHarness(harness),
			sandbox,
			models,
			skillFolder: skill.folder,
			scripts: scriptsHash,
		}
		let kept: Record<string, ExpectedEntry> = {}
		if (recordable && !resume) {
			const added = withReusedRuns(planned.plan, runRecords(planned.plan, inputs, runContext), savedByCase)
			planned.plan = added.plan
			kept = added.entries
		}
		// Each case is read from the entry of the model it is about to run on, where it has one (#575).
		const willRunOn = (id: string): RanOn => {
			const item = planned.plan.cases.find((found) => found.id === id)
			const name = item?.model ?? planned.plan.model
			return {
				harness: harness.id,
				model: item?.recorded ?? item?.model ?? planned.plan.recorded ?? planned.plan.model,
				actualModel: name === undefined ? undefined : models?.[name],
			}
		}
		const expectedFile = keyed
			? withKeptEntries(
					entriesForModel(expectedRead, willRunOn),
					kept,
					readEvalSet(skill.folder, planned.plan.criteria),
				)
			: undefined
		const baselineContext = { harness: recordedHarness(harness), sandbox, skillFolder: skill.folder, models }
		const baselines =
			inputs && keyed
				? baselineKeys(
						planned.plan,
						inputs,
						baselineContext,
						recordedCalls(expectedFile),
						recordedOpenedPaths(expectedFile),
					)
				: undefined
		// A resume plans each case's kept runs as the stopped test did, not from the entries that test wrote since (#620).
		if (resume) planned.plan = withSnapshotBaselines(planned.plan, resume.incomplete.reuse)
		if (args['no-baseline']) planned.plan = { ...planned.plan, noBaseline: true }
		else if (!resume && baselines) planned.plan = withReusedBaselines(planned.plan, baselines, expectedFile)
		const reuse = reuseSnapshot(planned.plan)
		const fingerprint =
			backend === 'promptfoo'
				? [skill.folder, ...(other ? [other.folder] : [])]
						.map((folder) => testFingerprint(planned.plan, folder))
						.join('+')
				: undefined
		if (resume && resume.incomplete.fingerprint !== fingerprint) {
			process.stderr.write(
				`error: resume-changed: ${other ? 'a version of the skill' : 'the skill'} or its eval cases changed since the test ${resume.latest.at} stopped, so its runs cannot be merged; run the whole test again\n`,
			)
			throw CliError.reported(exitCodes.error)
		}
		// With no budget option, the budget is the one `skill-design.autonomy` sets, resolved as `reference load`
		// resolves it, so the skill reports the line as printed instead of reading the reference itself (#238).
		const flagged = args['budget-cost'] !== undefined || args['budget-runs'] !== undefined
		const configured = flagged ? undefined : parseTestBudget(resolveReference('skill-design.autonomy', layers).content)
		const budget = configured ?? {
			cost: args['budget-cost'] ?? defaultTestBudget.cost,
			runs: args['budget-runs'] ?? defaultTestBudget.runs,
		}
		const budgetFrom = flagged ? 'flags' : configured ? 'reference' : 'default'
		const lastSaved = lastResult(resultFolderForHistory, skill.folder)
		const recordedEntryCosts = recordedCosts(
			entriesForModel(readExpectedFile(skill.folder, readEvalSet(skill.folder, planned.plan.criteria)), willRunOn),
		)
		// The other version's runs cost what the skill's do, not what runs without the skill did (#907).
		const entryCosts = other
			? Object.fromEntries(
					Object.entries(recordedEntryCosts).map(([id, { skill: cost }]) => [
						id,
						cost ? { skill: cost, baseline: cost } : {},
					]),
				)
			: recordedEntryCosts
		const suite = readEvalSuite(skill.folder)
		const weights = resolveWeights(!('code' in suite) ? suite.root.weights : undefined)
		// Phases follow category weight. corpus and acceptance share the first phase (#639). A resume or an already-split
		// batch keeps the order it was given.
		if (!resume && !batch) {
			planned.plan = orderPlan(planned.plan, {
				weights,
				history: listSavedResults(resultFolderForHistory).map((item) => item.result),
				harness: harness.id,
				model: planned.plan.model,
			})
		}
		// A test over its budget, or over the ceiling `--batch-cost` and `--batch-runs` set, splits into batches (#620).
		// A batch holds whole rounds, in their order (R251).
		// A resume finishes the test it resumes, and a batch is one already. A lighter phase over the ceiling keeps every
		// load-bearing case, then a budget prefix of the rest; the heaviest phase is never sampled (#640).
		const ceiling = { cost: args['batch-cost'] ?? budget.cost, runs: args['batch-runs'] ?? budget.runs }
		const pricePlan = (plan: TestPlan) =>
			estimateTest(skillName, plan, lastSaved, harness.id, ceiling, budgetFrom, entryCosts)
		const priceCase = (item: PlannedCase) => {
			const one = pricePlan({ ...planned.plan, cases: [item] })
			return { runs: one.runs, estimate: one.estimate }
		}
		let sampledLighter = batch?.sampled ?? []
		// The cases the sample leaves out, so the report can name them. `--batches all` samples none (#877).
		let overLimit: OverLimit[] = []
		const sampling = !resume && !batch && !args.case?.length && args.batches !== 'all'
		if (sampling && planned.plan.cases.length >= 2 && !pricePlan(planned.plan).within) {
			const sampled = sampleLighterPhases(planned.plan.cases, planned.plan.criteria, {
				weights,
				ceiling,
				price: priceCase,
			})
			sampledLighter = sampled.sampled
			const kept = new Set(sampled.cases.map((item) => item.id))
			overLimit = planned.plan.cases
				.filter((item) => !kept.has(item.id))
				.map((item) => ({
					case: item.id,
					reason: `its category (${categoryOf(item)}) is over the limit of ${ceiling.runs} runs or $${ceiling.cost}; add --batches all to run every case`,
				}))
			planned.plan = {
				...planned.plan,
				cases: sampled.cases,
				...(sampled.sampled.length ? { only: sampled.cases.map((item) => item.id) } : {}),
			}
		}
		// Cases run a few related ones at a time (#793): first those that failed last time, then a probe of text that several
		// scopes share, then the rest. A resume takes up the stopped test's rounds (R163), and a batch brings its own.
		const scopes = new Map(evalSet?.cases.map((item) => [item.id, inputs?.scopeOf?.[item.id] ?? item.scope]))
		const prices = new Map(planned.plan.cases.map((item) => [item.id, priceCase(item)]))
		const rounds =
			batch?.rounds ??
			(resume &&
				roundsLeft(
					// A result from before rounds were recorded ran every case at once, so what is left of it is one round.
					resume.incomplete.rounds ?? [planned.plan.cases.map((item) => item.id)],
					resume.incomplete.left,
				)) ??
			planRounds(planned.plan.cases, {
				scopeOf: (id) => scopes.get(id) ?? 'root',
				weightOf: (item) => weights[categoryOf(item)],
				failedLast: new Set(lastSaved?.cases.flatMap((item) => (item.status === 'fail' ? [item.case] : []))),
				probeScopes: sharedChangedScopes(staleness?.scopes ?? []),
				fits: (cases) => {
					const each = cases.map((item) => prices.get(item.id))
					return (
						each.reduce((sum, item) => sum + (item?.runs ?? 0), 0) <= ceiling.runs &&
						each.reduce((sum, item) => sum + (item?.estimate ?? 0), 0) <= ceiling.cost
					)
				},
			}).map((round) => round.cases)
		if (!resume) {
			const order = rounds.flat()
			planned.plan = {
				...planned.plan,
				cases: [...planned.plan.cases].sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id)),
			}
		}
		const split = (): PlannedBatches | undefined => {
			if (resume || batch || planned.plan.cases.length < 2) return undefined
			if (pricePlan(planned.plan).within) return undefined
			return splitIntoBatches(planned.plan, { ceiling, rounds, price: priceCase })
		}
		const batches = split()
		if (args.estimate) {
			const prefix =
				batches && args.batches !== 'all' && batches.batches[0]
					? {
							...planned.plan,
							cases: batches.batches[0].cases.flatMap((id) => {
								const found = planned.plan.cases.find((item) => item.id === id)
								return found ? [found] : []
							}),
						}
					: planned.plan
			const priced = estimateTest(skillName, prefix, lastSaved, harness.id, budget, budgetFrom, entryCosts)
			const estimate = overLimit.length ? { ...priced, skipped: [...(priced.skipped ?? []), ...overLimit] } : priced
			const hint = selection
				? sharedInputHint(selection, [
						...new Set(
							readEvalSet(skill.folder, planned.plan.criteria)
								?.cases.filter((item) => !item.outside)
								.map((item) => item.scope)
								.filter((scope) => scope !== triggerScope),
						),
					])
				: undefined
			const showBatches = batches && batches.batches.length > 1
			const estimatedRounds = (prefix === planned.plan ? rounds : (batches?.batches[0]?.rounds ?? rounds)).length
			const answered = {
				...estimate,
				rounds: estimatedRounds,
				...(selection ? { selected: selection } : {}),
				...(hint ? { hint } : {}),
				...(showBatches ? { batches } : {}),
			}
			return {
				kind: 'done',
				data: answered,
				fails: false,
				incomplete: false,
				text: () =>
					`${
						selection
							? selectionLines(selection)
									.map((line) => `${line}\n`)
									.join('')
							: ''
					}${hint ? `hint: ${hint}\n` : ''}${estimateText(estimate)}rounds: ${estimatedRounds}, one after another${args['keep-going'] ? '' : '; a failed case stops the ones after it'}\n${showBatches ? batchesText(batches) : ''}`,
			}
		}
		// Every case is current: nothing runs, and the report says so (R177). A skill whose every case has an outside
		// effect has none that is current, so it goes on and reports each one as skipped.
		if (selection && !selection.stale.length && (selection.current || !selection.outside)) {
			const nothing = {
				skill:
					typeof skill.frontmatter?.['name'] === 'string' ? (skill.frontmatter['name'] as string) : skill.folderName,
				ran: 0,
				selected: selection,
				notRun: planned.plan.notRun,
			}
			return {
				kind: 'done',
				data: nothing,
				fails: false,
				incomplete: false,
				text: () =>
					`${[
						`${nothing.skill}: nothing to run; every case${selection.outside ? ' `skill test` runs' : ''} is current with its expected entry`,
						...selectionLines(selection),
						...planned.plan.notRun.map((item) => notRunLine(item)),
						'run `skill test --all` to run every case',
					].join('\n')}\n`,
			}
		}
		if (batches && batches.batches.length > 1)
			return {
				kind: 'split',
				planned: batches,
				overLimit,
				...(sampledLighter.length ? { sampled: sampledLighter } : {}),
			}
		// --sequential on a backend that copies the plugin per run is one run at a time (#484, R198).
		planned.plan = sequentialPlan(backend, planned.plan, args.sequential)
		const name =
			typeof skill.frontmatter?.['name'] === 'string' ? (skill.frontmatter['name'] as string) : skill.folderName
		// Progress goes to stderr, never into the result, and `--silent` turns it off (R100).
		const report =
			this.ui?.displayLevel === 'none' ? undefined : (line: string) => void process.stderr.write(`${line}\n`)
		const resultFolder = resultsFolder(resultsBase(args.root, home), name)
		// A case whose baseline differs only in how it is graded has its saved baseline runs graded again (#565);
		// one whose runs cannot be graded runs its baseline again instead, and says why.
		const regraded = await regradePlanBaselines({
			plan: planned.plan,
			folder: resultFolder,
			judge: planned.plan.judge,
			harness,
			run,
		})
		planned.plan = regraded.plan
		if (resume)
			report?.(
				`skill test: resuming ${resume.latest.at}: ${resume.incomplete.left.length} runs left of ${resume.latest.totalRuns ?? 'an unknown number'}; ${planned.plan.concurrency} at once`,
			)
		else {
			if (batch) report?.(`skill test: batch ${batch.number} of ${batch.of}`)
			report?.(planLine(planned.plan, lastResult(resultFolder, skill.folder)))
		}
		const common = {
			plan: planned.plan,
			skill,
			skillName: name,
			baselineFolder: other?.folder ?? (args.baseline === undefined ? undefined : resolve(args.baseline)),
			model: modelled.model,
			judge,
			verification: `${verification.name} from ${verification.implementation}`,
			at: new Date().toISOString(),
			rounds,
			keepGoing: args['keep-going'],
		}
		const ran =
			backend === 'plugin-eval'
				? await runPluginEvalTest({
						...common,
						run: pluginEval,
						progress: report,
						listPlugins: list,
						scriptSandbox,
						sandbox,
						sequential: args.sequential,
					})
				: await runTest({
						...common,
						harness,
						sandbox,
						rescueFolder: resultFolder,
						costs: entryCosts,
						run,
						listPlugins: list,
						dependencies: {
							folders: (args.plugin ?? []).map((folder) => resolve(folder)),
							installed: await installed(),
						},
						progress: report ? { ...progress, write: report } : undefined,
						resume: resume && {
							rows: resume.rows,
							left: resume.incomplete.left,
							from: resume.latest.at,
							durationMs: resume.latest.durationMs,
						},
					})
		if ('problem' in ran) {
			process.stderr.write(`error: ${('code' in ran && ran.code) || `${backend}-failed`}: ${ran.problem}\n`)
			throw CliError.reported(exitCodes.error)
		}
		for (const warning of ran.warnings) process.stderr.write(`warning: ${warning}\n`)
		// An incomplete result keeps what a resume needs: the options it ran with, and what the skill and plan were (R163).
		const options: ResumeOptions = {
			harness: harness.id,
			backend,
			...(args.case?.length ? { cases: args.case } : planned.plan.only?.length ? { cases: planned.plan.only } : {}),
			...(args.model !== undefined ? { model: args.model } : {}),
			...(args.judge !== undefined ? { judge: args.judge } : {}),
			...(args['no-judge'] ? { noJudge: true as const } : {}),
			...(args.baseline !== undefined ? { baseline: args.baseline } : {}),
			...(args['trust-scripts'] ? { trustScripts: true } : {}),
			...(args.sequential ? { sequential: true as const } : {}),
			...(args.sandbox !== undefined ? { sandbox: args.sandbox } : {}),
			...(args.runs !== undefined ? { runs: args.runs } : {}),
			...(args['no-baseline'] ? { noBaseline: true as const } : {}),
			...(other ? { compare: other.pin } : {}),
			...(args['keep-going'] ? { keepGoing: true as const } : {}),
		}
		// The run records what its inputs hashed to, so the entries it writes say what they were recorded against (R181).
		const before = lastResult(resultFolder, skill.folder)
		// The runs are paid for: a key that cannot be built leaves the result unkeyed, so it is still saved (#579).
		let ranKeys: ReturnType<typeof baselineKeys> | undefined
		try {
			ranKeys =
				inputs && baselines
					? baselineKeys(
							planned.plan,
							inputs,
							{ ...baselineContext, ranOn: ranModels(ran.result) },
							baselineCalls(planned.plan, ran.result, expectedFile),
							baselineOpenedPaths(planned.plan, ran.result, expectedFile),
						)
					: undefined
		} catch (error) {
			process.stderr.write(
				`warning: baseline-keys-failed: the result is saved without baseline keys, so no later test reuses its baselines: ${error instanceof Error ? error.message : String(error)}\n`,
			)
		}
		// What each case's runs with the skill rest on, so a later test with more runs can keep them (#923).
		let ranRecords: ReturnType<typeof runRecords> | undefined
		try {
			ranRecords = recordable
				? runRecords(planned.plan, inputs, { ...runContext, ranOn: ranModels(ran.result) })
				: undefined
		} catch (error) {
			process.stderr.write(
				`warning: run-records-failed: the result is saved without them, so no later test keeps its runs: ${error instanceof Error ? error.message : String(error)}\n`,
			)
		}
		// The first batch's result is the whole test's so far; `drive` adds up the batches when more than one ran.
		const batchRounds = batch?.number === 1 && withLaterRounds(ran.result, batch.later, !!args['keep-going'])
		const recorded: TestResult = {
			...ran.result,
			...(batchRounds ? { rounds: batchRounds } : {}),
			...(ran.result.agreement ? { agreement: withMovement(ran.result.agreement, before?.agreement) } : {}),
			...(inputs
				? {
						inputs: {
							...inputs,
							...(ranRecords && Object.keys(ranRecords).length ? { runRecords: ranRecords } : {}),
							...(ranKeys && Object.keys(ranKeys.keys).length
								? {
										baselines: ranKeys.keys,
										baselineParts: ranKeys.parts,
										...(Object.keys(ranKeys.skills).length ? { baselineSkills: ranKeys.skills } : {}),
										...(ranKeys.files ? { baselineFiles: ranKeys.files } : {}),
										...(ranKeys.grading ? { baselineGrading: ranKeys.grading } : {}),
									}
								: {}),
						},
					}
				: {}),
			...(selection ? { selected: selection } : {}),
		}
		const toSave: TestResult =
			recorded.incomplete && fingerprint
				? {
						...recorded,
						incomplete: {
							...recorded.incomplete,
							fingerprint,
							options,
							rounds,
							...(Object.keys(reuse).length ? { reuse } : {}),
						},
					}
				: recorded
		const saved = saveResult(
			resultFolder,
			toSave,
			skill.folder,
			// The baseline replies graded again are kept beside the run's own, so a later test grades them again (#565).
			ran.replies && withRegradedReplies(ran.replies, regraded.replies),
			'rows' in ran ? (ran.rows as Row[]) : undefined,
		)
		// Any unmarked failure fails the test, whatever its category (R244).
		const failed = saved.cases.some((item) => item.status === 'fail')
		const broken = !!saved.rounds?.problem
		// A test in which no run finished is no pass (#322): every case not run.
		const noneRan = saved.cases.length > 0 && saved.cases.every((item) => item.status === 'not-run')
		// A planned skip is no failure, but a harness failure is (#327): a run that started and errored, a run the
		// sandbox broke (R154), even with the rest passing, or a test in which no run finished though the plan ran some case.
		const skipped = new Set(saved.notRun.filter((item) => notRunKind(item) === 'skipped').map((item) => item.case))
		const harnessFailed =
			saved.notRun.some((item) => notRunKind(item) === 'failed') ||
			!!saved.sandboxFailures?.length ||
			(noneRan && saved.cases.some((item) => !skipped.has(item.case)))
		const written = writeExpectedEntries(
			saved,
			skill.folder,
			planned.plan.criteria,
			args.accept ? 'all' : args['accept-passing'] ? 'passing' : undefined,
			sampledLighter,
			batch && !batch.accepting ? 'when-stale' : undefined,
		)
		const byModel = modelScores(readExpectedFile(skill.folder, undefined), skill.folder, saved)
		const exitReasons = failureReasons(saved, harnessFailed)
		const reported: TestResult = withAttested(
			{
				...saved,
				...written,
				...(overLimit.length ? { overLimit } : {}),
				...(byModel ? { models: byModel } : {}),
				...(exitReasons.length ? { exitReasons } : {}),
			},
			skill.folder,
		)
		return {
			kind: 'done',
			data: reported,
			text: () => testText(reported, resultFolder),
			fails: exitReasons.length > 0,
			incomplete: !!saved.incomplete,
			stops: broken || (failed && !args['keep-going']),
		}
	}
	/**
	 * Runs the test, or when it is over its budget its first batch, or with `--batches all` every batch one after
	 * another, stopping at the usage limit (#620) or a failed case (R244). Each batch keeps the cases that pass, so a
	 * plain rerun runs what is left. `--batches all` then rewrites the last saved result so it holds every case that
	 * command ran, or the prefix that finished when one of them stops it (#638).
	 */
	const drive = async function (this: { format: Format; ui?: { displayLevel?: string } }, args: TestArgs) {
		const versions = otherVersions()
		try {
			return await driveWith.call(this, args, versions)
		} finally {
			versions.close()
		}
	}
	const driveWith = async function (
		this: { format: Format; ui?: { displayLevel?: string } },
		args: TestArgs,
		versions: OtherVersions,
	) {
		const finish = (data: unknown, text: () => string, fails: boolean) => {
			const answer = result(data as Record<string, unknown>, { render: { text } })
			if (fails) answerThenFail(answer, this.format)
			return answer
		}
		const first = await execute.call(this, args, undefined, versions)
		if (first.kind === 'done') {
			// `--estimate` counts its rounds in the same field; `stopHint` finds nothing to say of a number.
			const hint = stopHint((first.data as { rounds?: RoundsRun }).rounds, { resumed: !!args.resume })
			return finish(
				hint ? { ...(first.data as Record<string, unknown>), hint } : first.data,
				hint ? () => `${first.text()}${hint}\n` : first.text,
				first.fails,
			)
		}
		const { batches } = first.planned
		const runAll = args.batches === 'all'
		const done: Extract<Executed, { kind: 'done' }>[] = []
		const held: { result: TestResult; replies: Reply[] }[] = []
		for (const [index, item] of batches.entries()) {
			if (!runAll && index > 0) break
			const sampled = (first.sampled ?? []).filter((id) => item.cases.includes(id))
			const ran = await execute.call(
				this,
				{ ...args, case: item.cases, all: undefined, accept: undefined, 'accept-passing': true, batches: undefined },
				{
					number: index + 1,
					of: batches.length,
					rounds: item.rounds,
					later: batches.slice(index + 1).flatMap((next) => next.rounds),
					...(sampled.length ? { sampled } : {}),
					accepting: !!args.accept || !!args['accept-passing'],
				},
				versions,
			)
			if (ran.kind !== 'done') break
			done.push(ran)
			// The replies are read before the next batch's save drops the older ones (#638).
			if (runAll) {
				const reported = ran.data as TestResult
				held.push(holdBatchResult(resultsFolder(resultsBase(args.root, homedir()), reported.skill), reported))
			}
			if (ran.incomplete || ran.stops) break
		}
		const later = batches.slice(done.length).flatMap((item) => item.rounds)
		const lastHeld = held.at(-1)
		if (held.length > 1 && lastHeld) {
			const rounds = withLaterRounds(lastHeld.result, later, !!args['keep-going'])
			if (rounds) lastHeld.result = { ...lastHeld.result, rounds }
			const name = held[0]?.result.skill
			if (name) saveCombinedBatches(resultsFolder(resultsBase(args.root, homedir()), name), held)
		}
		const last = done.at(-1)
		const stopped = !!last?.incomplete
		const failed = !!last?.stops
		const notReached = failed ? batches.slice(done.length).flatMap((item) => item.cases) : []
		const command = `cyber-agentkit skill test ${args.folder}`
		const allRounds = held.length > 1 ? mergeRounds(held.map((item) => item.result)) : undefined
		const total = allRounds?.notReached
			? `; in all batches, ran ${allRounds.ran} of ${allRounds.of} rounds, not reached: ${allRounds.notReached.join(', ')}`
			: ''
		const closing = stopped
			? `batch ${done.length} of ${batches.length} stopped by the usage limit${total}: run \`${command} --resume\` after the limit resets to finish it, then \`${command}\` for the next batch`
			: notReached.length || total
				? `batch ${done.length} of ${batches.length} stopped by a failure${total}. Fix it, then run \`${command}\` again`
				: done.length === batches.length
					? `ran ${batches.length === 1 ? 'the 1 batch' : `all ${batches.length} batches`}`
					: `batch ${done.length} of ${batches.length} done, and its passing cases are saved: run \`${command}\` for the next batch, or add --batches all to run the rest`
		// Cases of the batches this command does not run, and why (#877).
		const left = notReached.length ? [] : batches.slice(done.length).flatMap((item) => item.cases)
		const leftWhy = stopped ? 'the usage limit stopped the test' : 'without --batches all only one batch runs'
		const skippedText = [
			...first.overLimit.map((item) => `skipped: ${item.case} — ${item.reason}\n`),
			...(left.length ? [`not run yet: ${left.join(', ')} — ${leftWhy}\n`] : []),
		].join('')
		const batch = {
			number: done.length,
			of: batches.length,
			...(runAll ? { all: true } : {}),
			...(notReached.length ? { notReached } : {}),
			...(left.length ? { notRunYet: { cases: left, reason: leftWhy } } : {}),
			...(first.overLimit.length ? { overLimit: first.overLimit } : {}),
			...(allRounds ? { rounds: { ran: allRounds.ran, of: allRounds.of } } : {}),
		}
		// One hint for the whole command, counted over every batch it ran (R280).
		const hint = stopHint(allRounds ?? (done[0]?.data as TestResult | undefined)?.rounds, { split: !runAll })
		const data = {
			...(runAll || done.length !== 1
				? { batches: done.map((item) => item.data), batch }
				: { ...(done[0]?.data as Record<string, unknown>), batch }),
			...(hint ? { hint } : {}),
		}
		return finish(
			data,
			() => `${done.map((item) => item.text()).join('')}${skippedText}${closing}\n${hint ? `${hint}\n` : ''}`,
			done.some((item) => item.fails),
		)
	}

	return command({
		name: 'test',
		description:
			"Run a skill's evals (evals/evals.yaml, and evals/<name>/evals.yaml for each instructions file's scope) on promptfoo or `claude plugin eval`, several runs per case, each in a fresh folder, beside a run without the skill, and save the result. With no --case or --all, only the stale cases run: those with no expected entry, or whose own definition or a scope input changed since their entry was recorded; the report names, per scope, what changed. When the test is over the budget (`--budget-cost`, `--budget-runs`, or `skill-design.autonomy` `## test budget`), it splits into batches of whole rounds within the ceiling (`--batch-cost`, `--batch-runs`), runs the first, saves the cases that passed, and prints the line for the next; `--batches all` runs every selected case in them all, and the last saved result holds every case that command ran. Cases run in rounds of at most four, all of one scope and one category: first those that failed last time, then, when a changed input made cases of several scopes stale, one case from each of up to four of them, then the rest, heaviest category first (corpus and acceptance, then trigger, unit, and edge). A round with an unmarked failure stops the test: no later round starts, the report names the failed cases and the cases not reached, and the command exits 1; `--keep-going` runs every round. Without `--batches all`, a lighter category over the ceiling runs every load-bearing case, then a budget prefix of the rest; that sample is partial and is not written as the expected result, and the report names the cases left out and the passes left unsaved. The heaviest category is never sampled. `--estimate` prices the prefix this command would run and says how many rounds it takes. Makes model calls. Exits 1 when an unmarked case fails, a run errors or is a sandbox failure, the usage limit stops the test, or a `fixed?` mark is still set; a case the plan skips, such as one with an outside effect, is no failure. When it exits 1 after running, the report says why.",
		arguments: [
			{ name: 'folder', description: 'The skill folder, holding its SKILL.md and evals/.', type: t.string() },
		],
		options: {
			harness: {
				description: `The harness each run drives: ${skillTestHarnesses.join(' or ')}. Defaults to claude-code.`,
				type: t.string().optional(),
			},
			sandbox: sandboxOption,
			backend: {
				description:
					"What runs the cases: `promptfoo` (the default), or `plugin-eval` for Claude Code's own `claude plugin eval`, which drives claude-code only and cannot run `script` checks.",
				type: t.string().optional(),
			},
			sequential: {
				description:
					'Run one run at a time. On promptfoo that is concurrency 1. On plugin-eval, which runs every case of a call on one plugin copy, it makes one `claude plugin eval` call per stub set, one after another, so a case can stub a skill it calls (`stubs`); without it plugin-eval does not run those cases. Inside a call the cases keep the normal concurrency.',
				type: t.boolean().optional(),
			},
			model: {
				description:
					"The model each run uses: a tier (`low`, `mid`, `top`) or a model ID. Defaults to the harness's mid-tier model, or its own default when its tiers are not known. A case's own `model` in evals.yaml wins over it. The judge keeps --judge.",
				type: t.string().optional(),
			},
			judge: {
				description:
					"The model that decides `judge` rubrics, on the harness the runs drive: a tier (`low`, `mid`, `top`) or a model ID. Defaults to the harness's mid-tier model, or its own default when its tiers are not known.",
				type: t.string().optional(),
			},
			'no-judge': {
				description: 'Run without a judge: the criteria whose checks are all `judge` are reported as not tested.',
				type: t.boolean().optional(),
			},
			baseline: {
				description: 'Another version of the skill to compare with, instead of a run without the skill.',
				type: t.string().optional(),
			},
			compare: {
				description:
					"Run another version of the skill beside this one in the same session, and report whether the skill improved, worsened, or is inconclusive against it. Takes a folder holding its SKILL.md, or a git revision such as `main`, read from the skill's own folder in its repository. Both run the same cases, a trigger case included, on the same model, with their runs mixed in time, so a change in the model from day to day is not read as the skill's. It makes twice the runs, which the estimate counts, runs every round even after a failed case, and reuses no saved run. Only the skill's own folder differs between the two. Runs on the promptfoo backend, in place of the run without the skill, so not with --baseline or --no-baseline.",
				type: t.string().optional(),
			},
			'no-baseline': {
				description:
					'Run only the arm with the skill, as for a quick rerun after a fix: no case runs without the skill, the result records that it has no baseline, and it reports no `baseline-passes`. `--estimate` prices it that way. Without it, a case whose expected entry holds baseline runs recorded against the same case definition, shared settings, plugin files that count, harness, model, and judge reuses them instead of running its baseline again, at any run count: with more runs than the entry records it makes only the rest. The report names the result they come from, and how many runs it reused and added. A plugin file outside the skills counts only when a baseline run opened it or every run loads it (manifests, components, hooks, agents, commands, servers, `bin/`); every file counts when that cannot be told. A rerun names the file that changed.',
				type: t.boolean().optional(),
			},
			plugin: {
				description:
					"A plugin folder to load a dependency from, instead of the installed one: when the skill's plugin declares `dependencies`, each run loads them, and theirs, from these folders or else from Claude Code's installed plugins. Repeat it for more.",
				type: t.array(t.string()).optional(),
			},
			root: {
				description: 'The repository root the result is saved under. Defaults to the nearest folder holding `.git`.',
				type: t.string().optional(),
			},
			case: {
				description:
					"Run only the case with this ID: a case's own `id`, or `trigger-<n>` for the nth trigger case when it has none; repeat it for more. The result is marked partial and is compared with those cases' expected entries only; accepting it writes theirs only.",
				type: t.array(t.string()).optional(),
			},
			all: {
				description:
					"Which cases run: every case, including those already current, not only the stale ones. Without it or --case, a case whose expected entry is current with its definition and its scope's inputs does not run. It does not change where the test stops after a failure (--keep-going).",
				type: t.boolean().optional(),
			},
			'trust-scripts': {
				description:
					"Run the setup scripts and `script` checks of a skill whose folder is outside the repository (`--root`, else the one holding the current directory). Without it, test lists them and reports the cases that need them as not run. Read them first: they run on this machine, contained to each run's folder with no network.",
				type: t.boolean().optional(),
			},
			resume: {
				description:
					'Run only the runs the last result left when the usage limit stopped it, with the options that run had, and merge them into it. Refused when the last result is not incomplete, or when the skill or its eval cases changed since; takes no --case, --all, --model, --judge, --no-judge, --baseline, --no-baseline, --compare, --harness, --backend, or --sequential.',
				type: t.boolean().optional(),
			},
			accept: {
				description:
					"After the run, also write the entry of each case it finished to the skill's `evals/expected.json`, the expected result that later runs compare with, leaving every other case's entry as it was. A case whose runs had sandbox failures is held back: accept it with `skill accept` once you have seen it. A case with no entry yet that failed gets none: keep its failing result only with `skill accept --allow-failing`. A case with a run at the usage limit gets no entry.",
				type: t.boolean().optional(),
			},
			'accept-passing': {
				description:
					"Like --accept, but write an entry only for each finished case that passed, leaving a failing case's entry as it was, or absent. A stopped or failing test then keeps every case that passed, and a plain rerun runs only the failures and the cases left. A case whose runs had sandbox failures is held back, and one with a run at the usage limit gets no entry, as with --accept. Cannot be used with --accept.",
				type: t.boolean().optional(),
			},
			'batch-cost': {
				description:
					'The most one batch costs, in US dollars, when a test over its budget is split into batches. Defaults to the budget, as --budget-cost or `skill-design.autonomy` sets it.',
				type: t.number().optional(),
			},
			'batch-runs': {
				description:
					'The most runs one batch makes, when a test over its budget is split into batches. Defaults to the budget, as --budget-runs or `skill-design.autonomy` sets it.',
				type: t.number().optional(),
			},
			'keep-going': {
				description:
					'What happens after a failure: the run carries on through every round, to see every failure at once, instead of stopping after the first round with a failed case. In a test split into batches, add --batches all to run every batch too. The command still exits 1, and the budget still applies.',
				type: t.boolean().optional(),
			},
			batches: {
				description:
					'How much of a split test runs: with `all`, run every selected case, sampling none: every batch of a test split into batches, one after another. It still stops at the usage limit or a failed case (add --keep-going to run on after a failure), and leaves the last saved result holding every case that command ran, or the prefix that finished when one of them stops it. Without it only the first batch runs: it saves the cases that passed, and prints the line that runs the next batch.',
				type: t.string().optional(),
			},
			runs: {
				description:
					"Run each case this many times, for this test only, instead of the skill's own count (`runs` in evals/evals.yaml, 3 by default). A skill that keeps the default pass mark (no `threshold`, or 2 of 3) passes on more than half of the runs, so 3 of 5; a mark of its own keeps its share, rounded up. A case with fewer saved runs keeps them and makes only the missing ones while nothing they rest on changed. Name the cases with --case to run only them more times. The result and the expected entries it writes record the count, and --estimate counts the runs it plans. Takes no --resume; a resume runs with the count its test had.",
				type: t.number().optional(),
			},
			estimate: {
				description:
					'Make no run: print how many runs the prefix this command would run plans (the stale cases only, unless --case or --all; when the test is over the budget, the first batch), its estimated cost (from the last saved result, else the default per-run cost), whether that is within the budget, and the `Test budget:` line to report. The budget is the one `skill-design.autonomy` sets under `## test budget`, unless --budget-cost or --budget-runs gives one.',
				type: t.boolean().optional(),
			},
			'budget-cost': {
				description: `The budget --estimate holds the cost to, in US dollars, instead of the one skill-design.autonomy sets. Defaults to ${defaultTestBudget.cost} when neither sets one.`,
				type: t.number().optional(),
			},
			'budget-runs': {
				description: `The budget --estimate holds the run count to when no cost is known, instead of the one skill-design.autonomy sets. Defaults to ${defaultTestBudget.runs} when neither sets one.`,
				type: t.number().optional(),
			},
		},
		examples: [
			{
				command: 'cyber-agentkit skill test .agents/skills/release-notes',
				description: 'Test one skill: run its stale cases only',
			},
			{
				command: 'cyber-agentkit skill test .agents/skills/release-notes --all',
				description: 'Run every case, current or not',
			},
			{
				command: 'cyber-agentkit skill test .agents/skills/release-notes --case two-prs --case trigger-1',
				description: 'Try a change on two cases only',
			},
			{
				command: 'cyber-agentkit skill test .agents/skills/release-notes --harness codex --model gpt-5.6-luna',
				description: 'Test it on Codex',
			},
			{
				command: 'cyber-agentkit skill test .agents/skills/release-notes --backend plugin-eval',
				description: 'Test it on `claude plugin eval`',
			},
			{
				command: 'cyber-agentkit skill test .agents/skills/release-notes --resume',
				description: 'Finish a test the usage limit stopped, once the limit resets',
			},
			{
				command: 'cyber-agentkit skill test .agents/skills/release-notes --accept',
				description: "Test it and keep the result as the skill's expected result",
			},
			{
				command: 'cyber-agentkit skill test .agents/skills/release-notes --case two-prs --runs 5',
				description:
					"Run one case 5 times instead of the skill's own count, to check a fix to a case that passes only some runs",
			},
			{
				command: 'cyber-agentkit skill test .agents/skills/release-notes --estimate',
				description:
					'Estimate what the test costs, and whether it is within the configured test budget, without running it',
			},
		],
		async run(this: { format: Format; ui?: { displayLevel?: string } }, args: TestArgs) {
			return drive.call(this, args)
		},
	})
}

/** The lines the text format adds to an estimate that splits into batches (#620). */
function batchesText(planned: PlannedBatches): string {
	const cost = (estimate: number | null) => (estimate === null ? 'no cost known' : `about $${estimate.toFixed(2)}`)
	return `batches: ${planned.batches.length}, each within $${planned.ceiling.cost} or ${planned.ceiling.runs} runs\n${planned.batches
		.map((item, index) => `batch ${index + 1}: ${item.cases.join(', ')} (${item.runs} runs, ${cost(item.estimate)})\n`)
		.join('')}`
}

/** What the plan decided about each case's saved baseline runs, for a resume to plan the same (#620). */
function reuseSnapshot(plan: TestPlan): Record<string, ReuseSnapshot> {
	return Object.fromEntries(
		plan.cases.flatMap((item) => {
			const { baselineFrom, baselineRerun, baselineRegrade, reused, runsRerun } = item
			return baselineFrom || baselineRerun || baselineRegrade || reused || runsRerun
				? [[item.id, { baselineFrom, baselineRerun, baselineRegrade, reused, runsRerun }]]
				: []
		}),
	)
}

/** The plan with each case's baseline decision set to the snapshot's, so a resume plans what the stopped test did (#620). */
function withSnapshotBaselines(plan: TestPlan, snapshot: Record<string, ReuseSnapshot> | undefined): TestPlan {
	if (!snapshot) return plan
	return {
		...plan,
		cases: plan.cases.map((item) => {
			const kept = snapshot[item.id]
			if (!kept) return item
			return {
				...item,
				...(kept.baselineFrom ? { baselineFrom: kept.baselineFrom } : {}),
				...(kept.baselineRerun ? { baselineRerun: kept.baselineRerun } : {}),
				...(kept.baselineRegrade ? { baselineRegrade: kept.baselineRegrade } : {}),
				...(kept.reused ? { reused: kept.reused } : {}),
				...(kept.runsRerun ? { runsRerun: kept.runsRerun } : {}),
			}
		}),
	}
}

/**
 * Writes the expected entries a test earns (R80, R181) and answers what the report says of them. With `accept`, every
 * case the run finished gets its entry, but a case whose runs had sandbox failures is held back until the author accepts
 * it with `skill accept` (R154), and a case with no entry that failed gets none: only `skill accept --allow-failing`
 * records it (#479). Without it, only a finished case whose known-failure mark the run did not find fixed
 * (#329) gets one, and only when it has no entry and its runs passed, or when its entry is stale and the run is no worse
 * on every criterion it tests and passed (#458); a case that
 * ran with no entry and did not pass gets none, and the report says why (#322). A case with a run at the usage limit
 * gets none either way (R162).
 */
/** Why the test exits 1, one reason each; none when it passes. */
function failureReasons(result: TestResult, harnessFailed: boolean): string[] {
	const failed = result.cases.filter((item) => item.status === 'fail').map((item) => item.case)
	const fixed = (result.knownFailures ?? []).filter((item) => item.status === 'fixed').map(markTarget)
	const errored = result.notRun.filter((item) => notRunKind(item) === 'failed').map((item) => item.case)
	const broken = [...new Set((result.sandboxFailures ?? []).map((item) => item.case))]
	const reasons = [
		...(failed.length ? [`failed: ${failed.join(', ')}`] : []),
		...(result.rounds?.problem ? [`a round could not run: ${result.rounds.problem}`] : []),
		...(fixed.length ? [`marked as known to fail but passed, so clear the mark: ${fixed.join(', ')}`] : []),
		...(result.incomplete ? ['the usage limit stopped the test'] : []),
		...(errored.length ? [`runs errored: ${errored.join(', ')}`] : []),
		...(broken.length ? [`sandbox failures: ${broken.join(', ')}`] : []),
	]
	return harnessFailed && !errored.length && !broken.length ? [...reasons, 'no run finished'] : reasons
}

/** Why a case with no entry that failed got none, the reason `skill accept --allow-failing` overrides (#479). */
const failedReason = 'it failed'

/**
 * The cases of `cases` that failed in `result` and have no expected entry yet on the model they ran on: an accept records
 * none of them unasked (#479, #575).
 */
function failingWithoutEntry(result: TestResult, skillFolder: string, cases: string[]): string[] {
	const hasEntry = ranEntries(ownEntries(result, readExpectedFile(skillFolder, undefined)))
	const failed = new Set(result.cases.filter((item) => item.status === 'fail').map((item) => item.case))
	return cases.filter((id) => failed.has(id) && !hasEntry.has(id))
}

/** The expected entry of each case of `result` on the model the case ran on (#575): what another model did is none of its. */
function ownEntries(result: TestResult, file: ExpectedFile | undefined): Record<string, ExpectedEntry> {
	return Object.fromEntries(
		result.cases.flatMap((item) => {
			const entry = modelEntry(file, item.case, caseRanOn(result, item.case))
			return entry ? [[item.case, entry]] : []
		}),
	)
}

/** The cases of `entries` whose entry is one that ran. */
function ranEntries(entries: Record<string, ExpectedEntry>): Set<string> {
	return new Set(
		Object.entries(entries)
			.filter(([, entry]) => entry.status !== 'not-run' && entry.status !== 'not-tested')
			.map(([id]) => id),
	)
}

/** Why a sampled lighter-phase case is not written as the expected result (#640). */
const spotCheckReason = 'it is a spot check of a lighter phase'

function writeExpectedEntries(
	saved: TestResult,
	skillFolder: string,
	criteria: string[],
	mode: 'all' | 'passing' | undefined,
	sampledLighter: string[] = [],
	lead: 'always' | 'when-stale' = mode === undefined ? 'when-stale' : 'always',
): Pick<TestResult, 'expectedWritten' | 'notSavedAsExpected' | 'expectedHeld'> {
	const accept = mode !== undefined
	const evalSet = readEvalSet(skillFolder, criteria)
	const file = readExpectedFile(skillFolder, evalSet)
	const entries = ownEntries(saved, file)
	const hasEntry = ranEntries(entries)
	const finished = new Set(finishedCases(saved))
	const broken = sandboxFailedCases(saved)
	const statusOf = new Map(saved.cases.map((item) => [item.case, item.status]))
	// A case whose known-failure mark the run found fixed fails the test until the mark is cleared (#329).
	const outdated = new Set((saved.knownFailures ?? []).filter((k) => k.status === 'fixed').map((k) => k.case))
	// A case with no entry that failed is never accepted here: only `skill accept --allow-failing` records it (#479).
	// With `--accept-passing` only a case that passed gets an entry, so a failing one keeps its entry or has none (#620).
	const failing = mode === 'all' ? failingWithoutEntry(saved, skillFolder, [...finished]) : []
	const skip = mode === 'all' ? new Set<string>() : new Set(sampledLighter)
	const firstPass = (
		accept
			? [...finished].filter((id) =>
					mode === 'passing' ? statusOf.get(id) === 'pass' && !outdated.has(id) : !failing.includes(id),
				)
			: [...finished].filter((id) => !hasEntry.has(id) && statusOf.get(id) === 'pass' && !outdated.has(id))
	).filter((id) => !skip.has(id))
	const held = firstPass.filter((id) => broken.has(id))
	const cases = firstPass.filter((id) => !broken.has(id))
	// A stale entry is replaced without an accept when the rerun is no worse (#458); a sandbox failure holds it as before.
	const stored = accept ? undefined : entries
	const noWorse = stored
		? [...finished].filter((id) => {
				const entry = stored[id]
				return (
					!skip.has(id) &&
					hasEntry.has(id) &&
					!!entry &&
					!broken.has(id) &&
					!outdated.has(id) &&
					entryIsStale(saved, id, entry) &&
					noWorseThanEntry(saved, id, entry)
				)
			})
		: []
	const out: Pick<TestResult, 'expectedWritten' | 'notSavedAsExpected' | 'expectedHeld'> = {}
	if (cases.length || noWorse.length) {
		const { written } = acceptResult(saved, skillFolder, [...cases, ...noWorse], evalSet, lead)
		const groups: NonNullable<TestResult['expectedWritten']> = [
			{ by: accept ? 'accept' : 'pass', cases: written.filter((id) => cases.includes(id)) },
			{ by: 'no-worse', cases: written.filter((id) => noWorse.includes(id)) },
		]
		const kept = groups.filter((group) => group.cases.length)
		if (kept.length) out.expectedWritten = kept
	}
	if (held.length) out.expectedHeld = held
	if (failing.length) out.notSavedAsExpected = failing.map((id) => ({ case: id, reason: failedReason }))
	if (mode !== 'all') {
		const limited = new Set((saved.incomplete?.left ?? []).map((item) => item.case))
		const reasons: Record<string, string> = {
			fail: failedReason,
			'known-failure': 'it is known to fail',
			'not-run': 'it was not run',
			'not-tested': 'it tests no criterion with a rubric',
		}
		const unsaved = saved.cases.flatMap((item): NonNullable<TestResult['notSavedAsExpected']> => {
			if (hasEntry.has(item.case)) {
				// A pass that leaves a case out of date is named too: the next test would pay to run it again (#877).
				const entry = entries[item.case]
				if (item.status !== 'pass' || cases.includes(item.case) || noWorse.includes(item.case)) return []
				const reason = skip.has(item.case)
					? spotCheckReason
					: !entry || !entryIsStale(saved, item.case, entry)
						? undefined
						: broken.has(item.case)
							? 'it had sandbox failures'
							: outdated.has(item.case)
								? 'its known-failure mark is out of date; clear it first'
								: 'it did worse than its recorded entry on some criterion'
				return reason ? [{ case: item.case, reason, hasEntry: true as const }] : []
			}
			if (broken.has(item.case)) return []
			if (item.status === 'pass')
				return skip.has(item.case)
					? [{ case: item.case, reason: spotCheckReason }]
					: outdated.has(item.case)
						? [{ case: item.case, reason: 'its known-failure mark is out of date; clear it first' }]
						: []
			if (saved.partial && !saved.partial.cases.includes(item.case)) return []
			const skipped = saved.notRun.find((entry) => entry.case === item.case)
			const reason = limited.has(item.case)
				? 'it has a run at the usage limit'
				: item.status === 'not-run' && skipped
					? `it was not run: ${skipped.reason}`
					: reasons[item.status]
			const otherModel = file?.entries[item.case] ? { otherModel: true as const } : {}
			return reason ? [{ case: item.case, reason, ...otherModel }] : []
		})
		if (unsaved.length) out.notSavedAsExpected = unsaved
	}
	return out
}

function attestCommand(_options: SkillCommandOptions): cli.Command {
	return command({
		name: 'attest',
		description:
			"Record that a `## Done when` criterion or an eval case passed in the skill's real use, where the link shows, instead of in a run. Writes it to the `attested` list of `evals/expected.json` with the link, the time, and a fingerprint of SKILL.md and its references, and keeps any run result there. Runs nothing. Only the skill's author attests a pass; an agent never records one on its own judgment.",
		arguments: [
			{ name: 'folder', description: 'The skill folder, holding its SKILL.md.', type: t.string() },
			{
				name: 'target',
				description: 'The criterion that passed, such as `C3`, or the ID of the case that passed.',
				type: t.string(),
			},
			{
				name: 'url',
				description: 'The link to where it passed, such as a merge request thread or a pipeline: an http or https URL.',
				type: t.string(),
			},
		],
		options: {
			note: { description: 'What happened there, in a sentence.', type: t.string().optional() },
			by: { description: 'Who saw it pass.', type: t.string().optional() },
		},
		examples: [
			{
				command:
					'cyber-agentkit skill attest .agents/skills/review-mr C3 https://gitlab.example.com/group/app/-/merge_requests/58#note_16308023 --note "held the design-question thread"',
				description: 'Attest that C3 passed on a real merge request',
			},
			{
				command:
					'cyber-agentkit skill attest .agents/skills/review-mr mixed-round https://gitlab.example.com/group/app/-/merge_requests/61',
				description: 'Attest that the case mixed-round passed',
			},
		],
		async run(
			this: { format: Format },
			args: { folder: string; target: string; url: string; note?: string | undefined; by?: string | undefined },
		) {
			const skill = readSkill(args.folder)
			if (!skill) {
				process.stderr.write(`error: skill-missing: no SKILL.md in ${args.folder}\n`)
				throw CliError.reported(exitCodes.error)
			}
			const name =
				typeof skill.frontmatter?.['name'] === 'string' ? (skill.frontmatter['name'] as string) : skill.folderName
			const usage = (code: string, message: string): never => {
				process.stderr.write(`error: ${code}: ${message}\n`)
				throw CliError.reported(exitCodes.usage)
			}
			let url: URL | undefined
			try {
				url = new URL(args.url)
			} catch {}
			if (!url || !/^https?:$/.test(url.protocol))
				usage('attest-evidence', `the link to where it passed must be an http or https URL; got ${args.url}`)
			// A criterion ID names a criterion; anything else names a case.
			const criteria = Object.keys(skillCriteria(skill))
			const plan = planTest(skill)
			const cases =
				'problem' in plan
					? []
					: [...plan.plan.cases.map((item) => item.id), ...plan.plan.notRun.map((item) => item.case)]
			const isCriterion = criteria.includes(args.target)
			if (!isCriterion && !cases.includes(args.target))
				usage(
					'unknown-target',
					`${args.target} is neither a criterion of ${name}'s \`## Done when\` (${criteria.join(', ') || 'none'}) nor one of its cases (${cases.join(', ') || 'none'})`,
				)
			const entry = {
				...(isCriterion ? { id: args.target } : { case: args.target }),
				status: 'pass',
				source: 'attested',
				evidence: args.url,
				...(args.note ? { note: args.note } : {}),
				...(args.by ? { by: args.by } : {}),
				at: new Date().toISOString(),
				skillFingerprint: skillFingerprint(skill.folder),
			} as Attestation
			let path: string
			try {
				path = recordAttestation(skill.folder, name, entry)
			} catch (error) {
				process.stderr.write(`error: result-unreadable: ${(error as Error).message}\n`)
				throw CliError.reported(exitCodes.error)
			}
			return result(
				{ skill: name, attested: entry, expected: path },
				{ render: { text: () => `attested ${attestedTarget(entry)} (${entry.evidence}) in ${path}\n` } },
			)
		},
	})
}

/** A mark as a line names it: `trigger-2`, or `mixed-round C3`. */
const markTarget = (mark: { case: string; criterion?: string | undefined }) =>
	mark.criterion === undefined ? mark.case : `${mark.case} ${mark.criterion}`

/** The command that clears a mark, for a `fixed?` line (#329). */
export function clearMarkCommand(folder: string | undefined, mark: { case: string; criterion?: string | undefined }) {
	return `cyber-agentkit skill fails ${folder ?? '<skill folder>'} ${markTarget(mark)} --clear`
}

function failsCommand(_options: SkillCommandOptions): cli.Command {
	return command({
		name: 'fails',
		description:
			"List, add, or clear the marks of the eval cases known to fail, as `it.fails` marks a test. A mark is the case's `fails` in the eval file that lists it (`evals/evals.yaml`, or `evals/<name>/evals.yaml` of a scope), with the reason, so the case is found in any scope and its file edited: a trigger case's takes no criterion, an outcome case's names one of the criteria it tests. `skill test` judges a mark at the same threshold as a pass: below it, a known failure, which exits 0; at or above it, `fixed?`, which exits 1 until the mark is cleared. Marking one already marked replaces its reason. The edit keeps every comment and the layout of the rest of the file. Only the skill's author marks a known failure, with a reason; an agent never adds one to make a test pass.",
		arguments: [
			{ name: 'folder', description: 'The skill folder, holding its SKILL.md and evals/.', type: t.string() },
			{
				name: 'case',
				description:
					"The case to mark or clear, by its ID: a case's own `id`, or `trigger-<n>` for the nth trigger case when it has none. Leave it out to list every mark of every scope, each with the file it is in.",
				type: t.string().optional(),
			},
			{
				name: 'criterion',
				description:
					'For an outcome case, the criterion known to fail, such as `C3`. With --clear and no criterion, every mark of the case is cleared.',
				type: t.string().optional(),
			},
		],
		options: {
			reason: {
				description: 'Why it is known to fail: a sentence or a link, such as an issue. Required to mark one.',
				type: t.string().optional(),
			},
			clear: { description: 'Clear the mark instead of adding one.', type: t.boolean().optional() },
		},
		examples: [
			{
				command: 'cyber-agentkit skill fails .agents/skills/review-mr',
				description: 'List every mark, with its reason',
			},
			{
				command:
					'cyber-agentkit skill fails .agents/skills/review-mr mixed-round C3 --reason "resolves the design thread before the author answers (#341)"',
				description: 'Mark C3 of the case mixed-round as known to fail',
			},
			{
				command:
					'cyber-agentkit skill fails .agents/skills/review-mr trigger-2 --reason "description misses \'changelog\' (#340)"',
				description: 'Mark the second trigger case as known to fail',
			},
			{
				command: 'cyber-agentkit skill fails .agents/skills/review-mr mixed-round C3 --clear',
				description: 'Clear the mark once the skill is fixed',
			},
		],
		async run(
			this: { format: Format },
			args: {
				folder: string
				case?: string | undefined
				criterion?: string | undefined
				reason?: string | undefined
				clear?: boolean | undefined
			},
		) {
			const skill = readSkill(args.folder)
			if (!skill) {
				process.stderr.write(`error: skill-missing: no SKILL.md in ${args.folder}\n`)
				throw CliError.reported(exitCodes.error)
			}
			const name =
				typeof skill.frontmatter?.['name'] === 'string' ? (skill.frontmatter['name'] as string) : skill.folderName
			const fail = (problem: MarkProblem): never => {
				process.stderr.write(`error: ${problem.code}: ${problem.problem}\n`)
				throw CliError.reported(problem.code === 'evals-invalid' ? exitCodes.error : exitCodes.usage)
			}
			if (args.case === undefined) {
				if (args.reason !== undefined || args.clear || args.criterion !== undefined)
					fail({ code: 'unknown-case', problem: 'name the case to mark or clear' })
				const listed = listKnownFailures(skill.folder)
				if ('problem' in listed) return fail(listed)
				return result(
					{ skill: name, evals: listed.evals, files: listed.files, marks: listed.marks },
					{
						render: {
							text: () =>
								listed.marks.length
									? `${listed.marks.length === 1 ? '1 mark' : `${listed.marks.length} marks`} of a known failure in ${[...new Set(listed.marks.map((mark) => mark.file))].join(', ')}:\n${listed.marks.map((mark) => `${markTarget(mark)} — ${mark.reason}${listed.files.length > 1 ? ` (${mark.file})` : ''}\n`).join('')}`
									: `no case of ${name} is marked known to fail\n`,
						},
					},
				)
			}
			const target = { case: args.case, criterion: args.criterion }
			if (args.clear) {
				if (args.reason !== undefined)
					fail({ code: 'no-reason', problem: 'give --reason to mark a case, or --clear to clear its mark, not both' })
				const cleared = clearKnownFailure(skill.folder, target)
				if ('problem' in cleared) return fail(cleared)
				return result(
					{ skill: name, evals: cleared.evals, cleared: cleared.cleared },
					{
						render: {
							text: () =>
								cleared.cleared
									.map(
										(mark: KnownFailureMark) =>
											`cleared the mark on ${markTarget(mark)} (${mark.reason}) in ${cleared.evals}\n`,
									)
									.join(''),
						},
					},
				)
			}
			if (args.reason === undefined || args.reason.trim() === '')
				fail({
					code: 'no-reason',
					problem: `a mark needs the reason ${markTarget(target)} is known to fail: give --reason with a sentence or a link`,
				})
			const items = criteriaItems(skill)
			const criteria = items ? items.ids.filter((id): id is string => id !== undefined) : []
			const marked = markKnownFailure(skill.folder, target, args.reason as string, criteria)
			if ('problem' in marked) return fail(marked)
			return result(
				{
					skill: name,
					evals: marked.evals,
					mark: marked.mark,
					...(marked.replaced !== undefined ? { replaced: marked.replaced } : {}),
				},
				{
					render: {
						text: () =>
							`marked ${markTarget(marked.mark)} known to fail (${marked.mark.reason}) in ${marked.evals}${marked.replaced !== undefined ? `, replacing its reason (${marked.replaced})` : ''}\n`,
					},
				},
			)
		},
	})
}

/** Says why a saved-result lookup failed, and stops. `replies` is triage and rescore; `result` is accept. */
function savedResultError(
	name: string,
	code: ResultLookupProblem,
	options: { caseId?: string | undefined; file?: string | undefined },
	kind: 'replies' | 'result',
): never {
	if (code === 'result-missing') process.stderr.write(`error: result-missing: no saved result at ${options.file}\n`)
	else if (code === 'result-unreadable')
		process.stderr.write(`error: result-unreadable: ${options.file} is not a saved test result\n`)
	else if (code === 'case-not-in-result')
		process.stderr.write(
			`error: case-not-in-result: ${options.file ? `${options.file} did not run ${options.caseId}` : `no saved result of ${name} ran ${options.caseId}`}; run \`skill test --case ${options.caseId}\` first\n`,
		)
	else if (kind === 'replies')
		process.stderr.write(`error: no-replies: the last test of ${name} is not saved; run \`skill test\` first\n`)
	else process.stderr.write(`error: no-result: no saved test result for ${name}; run \`skill test\` first\n`)
	throw CliError.reported(code === 'result-missing' || code === 'result-unreadable' ? exitCodes.usage : exitCodes.error)
}

/** Stops because the chosen result names no replies that can be read. */
function missingReplies(name: string, file: string): never {
	process.stderr.write(`error: no-replies: ${file} of ${name} is saved without its replies; run \`skill test\` first\n`)
	throw CliError.reported(exitCodes.error)
}

/** The saved result triage, rescore, and accept read, or a stop that already reported why. */
function requireSavedResult(
	name: string,
	folder: string,
	options: { caseId?: string | undefined; file?: string | undefined },
	kind: 'replies' | 'result',
): SavedResult {
	const looked = lookupSavedResult(folder, options)
	if (!looked.ok) savedResultError(name, looked.code, options, kind)
	return looked.saved
}

function acceptCommand(_options: SkillCommandOptions): cli.Command {
	return command({
		name: 'accept',
		description:
			"Write the entry of each case a saved test result finished to its `evals/expected.json`, without running the test or spending anything, and leave every other case's entry as it was. It reads the newest saved result, or with `--case` the newest one that ran that case and writes that case only, and names the result file it used. `--result <file>` reads that saved result instead of searching. A result the usage limit stopped writes no entry for a case with a run at the limit; an entry of a case the evals no longer hold is dropped. A case with no entry yet that failed gets none unless `--allow-failing` is given. The expected result an accept changes moves to `evals/accepted/`, which keeps the 3 newest. Fails when there is no saved result, when it finished no case, or when every case it finished failed with no entry yet and `--allow-failing` is not given.",
		arguments: [{ name: 'folder', description: 'The skill folder, holding its SKILL.md.', type: t.string() }],
		options: {
			'allow-failing': {
				description:
					'Also write the entry of a case that has none yet and failed, so its failing result becomes the expected result later runs compare with. Without it such a case gets no entry, and the accept warns which.',
				type: t.boolean().optional(),
			},
			case: {
				description:
					'Write the entry of this case from the newest saved result that ran it. With --result, that file must have run the case.',
				type: t.string().optional(),
			},
			result: {
				description:
					"Read this saved result file instead of searching. A path, or a file name in the skill's results folder.",
				type: t.string().optional(),
			},
			root: {
				description: 'The repository root the result was saved under. Defaults to the nearest folder holding `.git`.',
				type: t.string().optional(),
			},
		},
		examples: [
			{
				command: 'cyber-agentkit skill accept .agents/skills/release-notes',
				description: 'Keep the cases of the newest saved result as their expected entries',
			},
			{
				command: 'cyber-agentkit skill accept .agents/skills/release-notes --allow-failing',
				description: 'Keep them all, a new case that failed included',
			},
		],
		async run(
			this: { format: Format },
			args: {
				folder: string
				root?: string | undefined
				case?: string | undefined
				result?: string | undefined
				'allow-failing'?: boolean | undefined
			},
		) {
			const skill = readSkill(args.folder)
			if (!skill) {
				process.stderr.write(`error: skill-missing: no SKILL.md in ${args.folder}\n`)
				throw CliError.reported(exitCodes.error)
			}
			const name =
				typeof skill.frontmatter?.['name'] === 'string' ? (skill.frontmatter['name'] as string) : skill.folderName
			const saved = requireSavedResult(
				name,
				resultsFolder(resultsBase(args.root, homedir()), name),
				{ caseId: args.case, file: args.result },
				'result',
			)
			const latest = saved.result
			const resultFile = basename(saved.path)
			const finished = finishedCases(latest).filter((id) => args.case === undefined || id === args.case)
			if (!finished.length) {
				process.stderr.write(
					`error: nothing-finished: ${resultFile} of ${name} finished no case, so it has no entry to accept; run \`skill test\`${latest.incomplete ? ' --resume after the limit resets' : ''}\n`,
				)
				throw CliError.reported(exitCodes.error)
			}
			const limited = [...new Set((latest.incomplete?.left ?? []).map((item) => item.case))]
			if (limited.length)
				process.stderr.write(
					`warning: limit-reached: the usage limit stopped ${resultFile} of ${name}, so ${limited.join(', ')} get no entry; run \`skill test --resume\` to finish them\n`,
				)
			if (latest.sandboxFailures?.length)
				process.stderr.write(
					`warning: sandbox-failures: ${latest.sandboxFailures.length} runs of this result were sandbox failures and count toward no pass rate; accepted as you asked\n`,
				)
			// A case with no entry that failed is not made its baseline unasked (#479).
			const failing = failingWithoutEntry(latest, skill.folder, finished)
			const refused = args['allow-failing'] ? [] : failing
			const cases = finished.filter((id) => !refused.includes(id))
			if (!cases.length) {
				process.stderr.write(
					`error: failing-without-entry: every case ${resultFile} of ${name} finished failed and has no expected entry yet: ${refused.join(', ')}; fix and rerun them, or pass --allow-failing to save the failing result as their expected entry\n`,
				)
				throw CliError.reported(exitCodes.error)
			}
			if (refused.length)
				process.stderr.write(
					`warning: failing-without-entry: ${refused.join(', ')} failed and have no expected entry yet, so they get none; fix and rerun them, or pass --allow-failing to save the failing result as their expected entry\n`,
				)
			else if (failing.length)
				process.stderr.write(
					`warning: failing-accepted: ${failing.join(', ')} failed and had no expected entry; their failing result is now the expected result later runs compare with, as you asked\n`,
				)
			const accepted = acceptResult(
				latest,
				skill.folder,
				cases,
				readEvalSet(
					skill.folder,
					latest.criteria.map((item) => item.id),
				),
			)
			return result(
				{
					skill: name,
					accepted: latest.at,
					result: resultFile,
					expected: accepted.path,
					cases: accepted.written,
					...(accepted.dropped.length ? { dropped: accepted.dropped } : {}),
					...(refused.length ? { refused } : {}),
				},
				{
					render: {
						text: () =>
							`accepted ${latest.at} (${resultFile}) into ${accepted.path}: ${accepted.written.join(', ')}\n${accepted.dropped.length ? `dropped the entries of cases no longer in the evals: ${accepted.dropped.join(', ')}\n` : ''}${refused.length ? `not accepted, failed with no expected entry yet: ${refused.join(', ')}\n` : ''}`,
					},
				},
			)
		},
	})
}

function carryCommand({
	plugin,
	installedPlugins: installed = async () => (await installedPlugins('claude-code')).plugins,
}: SkillCommandOptions): cli.Command {
	return command({
		name: 'carry',
		description:
			"Carry expected entries forward to the skill's current inputs without a run, for a change that alters no behavior, such as a typo fix: each entry named takes the hashes of the case and its scope as they are now, and is marked carried with the reason, keeping its result and the date it was recorded. `test` and `report` show a carried entry as carried, never as a pass from a run. Name the cases with --case, or a whole scope with --scope: `trigger`, `root`, or the name of an instructions file with an eval folder. Runs nothing.",
		arguments: [
			{ name: 'folder', description: 'The skill folder, holding its SKILL.md and evals/.', type: t.string() },
		],
		options: {
			reason: {
				description: 'Why the change alters no behavior, kept with each entry carried.',
				type: t.string(),
			},
			case: {
				description: 'Carry the entry of the case with this ID; repeat it for more.',
				type: t.array(t.string()).optional(),
			},
			scope: {
				description:
					'Carry every entry of this scope: `trigger` for the trigger cases, `root` for the outcome cases of evals/evals.yaml, or `<name>` for those of evals/<name>/.',
				type: t.string().optional(),
			},
		},
		examples: [
			{
				command:
					"cyber-agentkit skill carry .agents/skills/release-notes --scope root --reason 'fixed a typo in the steps'",
				description: 'Carry every outcome entry past a typo fix',
			},
		],
		async run(
			this: { format: Format },
			args: { folder: string; reason: string; case?: string[] | undefined; scope?: string | undefined },
		) {
			const skill = readSkill(args.folder)
			if (!skill) {
				process.stderr.write(`error: skill-missing: no SKILL.md in ${args.folder}\n`)
				throw CliError.reported(exitCodes.error)
			}
			if (!args.reason.trim()) {
				process.stderr.write('error: no-reason: give the reason the change alters no behavior with --reason\n')
				throw CliError.reported(exitCodes.usage)
			}
			if (!args.case?.length === !args.scope) {
				process.stderr.write('error: carry-what: name the cases with --case, or one scope with --scope, not both\n')
				throw CliError.reported(exitCodes.usage)
			}
			const name =
				typeof skill.frontmatter?.['name'] === 'string' ? (skill.frontmatter['name'] as string) : skill.folderName
			const criteria = (criteriaItems(skill)?.ids ?? []).filter((id): id is string => id !== undefined)
			const evalSet = readEvalSet(skill.folder, criteria)
			// The inputs as a test hashes them, so a carried entry is current for the next test (R183).
			const home = homedir()
			const layers = await referenceLayers({
				cwd: process.cwd(),
				home,
				platform: process.platform,
				env: process.env,
				plugin,
			})
			const otherSkills = await dependencySkillFolders(skill.folder, { installed: await installed().catch(() => []) })
			const inputs = inputHashes(skill, criteria, {
				...runReferenceOptions(layers, skill.folder),
				otherSkills,
			})
			if (inputs && args.scope !== undefined && !(args.scope in inputs.scopes)) {
				process.stderr.write(
					`error: unknown-scope: no scope ${args.scope}; the scopes are ${Object.keys(inputs.scopes).join(', ')}\n`,
				)
				throw CliError.reported(exitCodes.usage)
			}
			const file = readExpectedFile(skill.folder, evalSet)
			if (!file || !inputs || !evalSet) {
				process.stderr.write(
					`error: no-expected: ${name} has ${file ? 'no readable evals/evals.yaml' : 'no expected result to carry'}\n`,
				)
				throw CliError.reported(exitCodes.error)
			}
			const ids = args.scope
				? Object.entries(file.entries).flatMap(([id, entry]) =>
						(inputs.scopeOf?.[id] ?? entry.scope) === args.scope ? [id] : [],
					)
				: [...new Set(args.case ?? [])]
			const carried = carryEntries(file, ids, inputs, { reason: args.reason.trim(), at: new Date().toISOString() })
			if (carried.missing.length) {
				process.stderr.write(
					`error: no-entry: ${carried.missing.join(', ')} ${carried.missing.length === 1 ? 'has' : 'have'} no expected entry to carry; run \`skill test\` on ${carried.missing.length === 1 ? 'it' : 'them'} instead\n`,
				)
				throw CliError.reported(exitCodes.error)
			}
			if (!carried.carried.length) {
				process.stderr.write(`error: no-entry: the ${args.scope} scope has no expected entry to carry\n`)
				throw CliError.reported(exitCodes.error)
			}
			const paths = writeExpectedFile(skill.folder, carried.file)
			return result(
				{ skill: name, expected: paths, carried: carried.carried, reason: args.reason.trim() },
				{
					render: {
						text: () => `carried ${carried.carried.join(', ')} in ${paths.join(', ')}: ${args.reason.trim()}\n`,
					},
				},
			)
		},
	})
}

/** The lines of a structure measure the agent reports: each scope's isolation, and the parts with the widest blast radius. */
export function structureText(skill: string, measure: StructureMeasure, taken?: StructureSources): string {
	const lines = [`${skill}: ${measure.scopes.length} scopes, ${measure.cases} cases`]
	if (taken) {
		lines.push(`source: ${taken.source}`)
		if (taken.sources)
			for (const [scope, source] of Object.entries(taken.sources).sort(([a], [b]) => a.localeCompare(b)))
				lines.push(`scope ${scope} source: ${source}`)
	}
	lines.push(...structureSummary(measure))
	for (const scope of measure.scopes) {
		const shared = Object.entries(scope.sharedWith)
			.map(([other, parts]) => `${other} (${parts})`)
			.join(', ')
		lines.push(
			`scope ${scope.scope}: ${scope.cases} cases, isolation ${scope.isolation} (${scope.private} of ${scope.files} files private, ${scope.parts} parts)${shared ? `, shares parts with ${shared}` : ''}`,
		)
	}
	const wide = measure.parts.filter((part) => !part.global && part.scopes.length > 1)
	for (const part of wide.slice(0, 10))
		lines.push(
			`part ${part.part}: an edit makes ${part.cases} cases stale in ${part.scopes.join(', ')}, cohesion ${part.cohesion}${part.required ? ', required in every routed skill' : ''}`,
		)
	return `${lines.join('\n')}\n`
}

function structureCommand({
	plugin,
	installedPlugins: installed = async () => (await installedPlugins('claude-code')).plugins,
}: SkillCommandOptions): cli.Command {
	return command({
		name: 'structure',
		description:
			"Measure how isolated a skill's parts are, from the inputs each eval scope depends on, with no model and no run: per scope, its cases and isolation (the share of its files no other scope reads, leaving out the front matter, shared text, `## Done when` and eval settings every routed skill has), and per shared part, the cases an edit to it makes stale and its cohesion. For a skill that opts in, those inputs are the declared edges; otherwise they are guessed from headings and links. The report names that source, and opens with a summary to quote: each scope's isolation, and the blast radius and cohesion of the widest shared part. Low isolation or a wide blast radius means one edit makes unrelated cases stale. Reports and never fails on the score.",
		arguments: [
			{ name: 'folder', description: 'The skill folder, holding its SKILL.md and evals/.', type: t.string() },
		],
		examples: [
			{ command: 'cyber-agentkit skill structure .agents/skills/release-notes', description: 'Measure a skill' },
		],
		async run(this: { format: Format }, args: { folder: string }) {
			const skill = readSkill(args.folder)
			if (!skill) {
				process.stderr.write(`error: skill-missing: no SKILL.md in ${args.folder}\n`)
				throw CliError.reported(exitCodes.error)
			}
			const name =
				typeof skill.frontmatter?.['name'] === 'string' ? (skill.frontmatter['name'] as string) : skill.folderName
			const criteria = (criteriaItems(skill)?.ids ?? []).filter((id): id is string => id !== undefined)
			const layers = await referenceLayers({
				cwd: process.cwd(),
				home: homedir(),
				platform: process.platform,
				env: process.env,
				plugin,
			})
			const otherSkills = await dependencySkillFolders(skill.folder, { installed: await installed().catch(() => []) })
			const inputs = inputHashes(skill, criteria, {
				...runReferenceOptions(layers, skill.folder),
				otherSkills,
			})
			if (!inputs) {
				process.stderr.write(`error: no-evals: ${name} has no readable evals/evals.yaml to measure\n`)
				throw CliError.reported(exitCodes.error)
			}
			const neverRun = readEvalSet(skill.folder, criteria)?.cases.filter((item) => item.outside)
			const measure = measureStructure(inputs, new Set(neverRun?.map((item) => item.id)))
			const taken = structureSource(inputs)
			return result(
				{ skill: name, summary: structureSummary(measure), ...taken, ...measure },
				{ render: { text: () => structureText(name, measure, taken) } },
			)
		},
	})
}

/** The text of a migration's plan, and of what it wrote when it wrote it (R184). */
/** Where the request went for a trigger case with `beside` skills (#803): which of them took it, or that none did. */
function besideText(item: TestResult['trigger'][number]): string {
	if (!item.beside || !item.ran) return ''
	const took = Object.entries(item.beside).filter(([, runs]) => runs > 0)
	return took.length
		? `; ${took.map(([name, runs]) => `${name} took ${runs} of ${item.ran}`).join(', ')}`
		: '; no `beside` skill took it'
}

/** How the plan names a moved path: its key, or for a stub reply the skill it stubs (#484). */
const pathLabel = (path: MigrationPlan['paths'][number]) => (path.key === 'stubs' ? `stub ${path.stub}` : path.key)

function migrationText(plan: MigrationPlan, written: MigrationWrite | undefined): string {
	if (plan.nothing) return `${plan.skill}: the evals are already in scopes; nothing to migrate\n`
	const lines: string[] = [`${written ? 'migrated' : 'plan to migrate'} ${plan.skill}'s evals into scopes`]
	if (plan.triggerIds.length) {
		lines.push('trigger cases given an ID from their prompt (change one with --id <from>=<id>):')
		for (const item of plan.triggerIds)
			lines.push(`  ${item.from} → ${item.id}${item.named ? ' (yours)' : ''}: ${JSON.stringify(item.prompt)}`)
	}
	const scopes = [...new Set(plan.moves.map((move) => move.scope))]
	for (const scope of scopes)
		lines.push(
			`into evals/${scope}/: ${plan.moves
				.filter((move) => move.scope === scope)
				.map((move) => move.case)
				.join(', ')}`,
		)
	if (plan.stay.length) lines.push(`stay at the root, naming no instructions file: ${plan.stay.join(', ')}`)
	for (const path of plan.paths)
		lines.push(
			path.moved
				? `  ${path.case}'s ${pathLabel(path)} evals/${path.from} moves into its folder`
				: `  ${path.case}'s ${pathLabel(path)} evals/${path.from} stays, named as ${path.to}, since other cases name it`,
		)
	if (plan.expected) {
		lines.push(`expected result (recorded ${plan.expected.from}), per scope:`)
		for (const scope of plan.expected.scopes) {
			const parts = [
				...(scope.carried.length ? [`${scope.carried.length} carried by migration`] : []),
				...(scope.behind.length ? [`already behind, left stale: ${scope.behind.join(', ')}`] : []),
				...(scope.noEntry.length ? [`no entry, stale: ${scope.noEntry.join(', ')}`] : []),
			]
			lines.push(`  ${scope.scope} → ${scope.file}: ${parts.join('; ') || 'no case'}`)
		}
		if (plan.expected.dropped.length)
			lines.push(`  old entries matching no case, not carried: ${plan.expected.dropped.join(', ')}`)
	} else lines.push('no expected result to split')
	if (!written) lines.push('nothing written; run again with --write to apply it')
	else {
		lines.push(`wrote ${[...written.evals, ...written.expected].join(', ')}`)
		if (written.moved.length) lines.push(`moved ${written.moved.join(', ')}`)
		if (written.kept) lines.push(`kept the old expected result as ${written.kept}`)
		if (written.rewritten.length)
			lines.push(
				`rewrote ${written.rewritten.join(', ')} whole, since an edit could not be placed in its own text; review its formatting`,
			)
	}
	return `${lines.join('\n')}\n`
}

function migrateCommand({
	plugin,
	installedPlugins: installed = async () => (await installedPlugins('claude-code')).plugins,
}: SkillCommandOptions): cli.Command {
	return command({
		name: 'migrate',
		description:
			"Move a skill's evals from one list into scopes, without a run. Reports a plan and writes it only with --write: each trigger case with no `id` gets one made from its prompt, which --id changes; each outcome case of evals/evals.yaml whose ID names an instructions file (`<name>` or `<name>-...` for `references/<name>.md`) moves into evals/<name>/evals.yaml with the files folder and setup script only it names, and the cases that name none stay at the root; and the expected result splits into one per scope, each case's known-failure marks with it. An old trigger entry is matched by its prompt and an old outcome entry by its ID; each is carried to the new inputs, marked carried by migration with the date it was recorded, and a case whose old entry no longer matches gets none, so the next `skill test` runs it. Runs nothing.",
		arguments: [
			{ name: 'folder', description: 'The skill folder, holding its SKILL.md and evals/.', type: t.string() },
		],
		options: {
			write: {
				description: 'Write the plan: the eval files, the moved files, and the expected result per scope.',
				type: t.boolean().optional(),
			},
			id: {
				description:
					'Give a trigger case the ID of your choosing instead of one made from its prompt, as <from>=<id> with its positional ID, such as trigger-3=fire-on-changelog; repeat it for more.',
				type: t.array(t.string()).optional(),
			},
		},
		examples: [
			{ command: 'cyber-agentkit skill migrate .agents/skills/release-notes', description: 'Show the plan' },
			{
				command: 'cyber-agentkit skill migrate .agents/skills/release-notes --id trigger-2=fire-changelog --write',
				description: 'Name one trigger case, and write the plan',
			},
		],
		async run(
			this: { format: Format },
			args: { folder: string; write?: boolean | undefined; id?: string[] | undefined },
		) {
			const skill = readSkill(args.folder)
			if (!skill) {
				process.stderr.write(`error: skill-missing: no SKILL.md in ${args.folder}\n`)
				throw CliError.reported(exitCodes.error)
			}
			const ids: Record<string, string> = {}
			for (const pair of args.id ?? []) {
				const at = pair.indexOf('=')
				if (at < 1 || at === pair.length - 1) {
					process.stderr.write(
						`error: bad-case-id: --id takes <from>=<id>, such as trigger-3=fire-on-changelog, not ${JSON.stringify(pair)}\n`,
					)
					throw CliError.reported(exitCodes.usage)
				}
				ids[pair.slice(0, at)] = pair.slice(at + 1)
			}
			const criteria = (criteriaItems(skill)?.ids ?? []).filter((id): id is string => id !== undefined)
			const layers = await referenceLayers({
				cwd: process.cwd(),
				home: homedir(),
				platform: process.platform,
				env: process.env,
				plugin,
			})
			const otherSkills = await dependencySkillFolders(skill.folder, { installed: await installed().catch(() => []) })
			const before = inputHashes(skill, criteria, {
				...runReferenceOptions(layers, skill.folder),
				otherSkills,
			})
			const plan = planMigration(skill, criteria, { ids, before })
			if ('problem' in plan) {
				process.stderr.write(`error: ${plan.code}: ${plan.problem}\n`)
				throw CliError.reported(plan.code === 'bad-case-id' ? exitCodes.usage : exitCodes.error)
			}
			let written: MigrationWrite | undefined
			if (args.write && !plan.nothing) {
				const done = writeMigration(
					skill,
					criteria,
					plan,
					() => {
						const now = readSkill(skill.folder)
						return now
							? inputHashes(now, criteria, { ...runReferenceOptions(layers, skill.folder), otherSkills })
							: undefined
					},
					new Date().toISOString(),
					before,
				)
				if ('problem' in done) {
					process.stderr.write(`error: ${done.code}: ${done.problem}\n`)
					throw CliError.reported(exitCodes.error)
				}
				written = done
			}
			return result({ ...plan, written: written ?? null }, { render: { text: () => migrationText(plan, written) } })
		},
	})
}

function reportCommand(_options: SkillCommandOptions): cli.Command {
	return command({
		name: 'report',
		description:
			"Report a skill's accepted eval results for its docs: the weighted category score and its coverage, the summary and cost, the gap over the no-skill baseline, the trigger cases, each criterion with the skill and without, the outcome cases, runs the sandbox broke, and the trend over the kept accepted results. Reads `evals/expected.json` and `evals/accepted/` and runs nothing. Prints Markdown ready to paste into a docs page or README by default, or JSON for a site generator with `--format json`. Says so plainly when the skill has no accepted result.",
		arguments: [
			{ name: 'folder', description: 'The skill folder, holding its SKILL.md and evals/.', type: t.string() },
		],
		options: {
			'test-link': {
				description: 'Where the Markdown links `skill test`. Defaults to its page on the cyber-agentkit docs site.',
				type: t.string().optional(),
			},
		},
		examples: [
			{
				command: 'cyber-agentkit skill report .agents/skills/release-notes',
				description: "Print the skill's eval results as Markdown",
			},
			{
				command: 'cyber-agentkit skill report .agents/skills/release-notes --format json',
				description: 'Print them as JSON for a site generator',
			},
		],
		async run(this: { format: Format }, args: { folder: string; 'test-link'?: string | undefined }) {
			const skill = readSkill(args.folder)
			if (!skill) {
				process.stderr.write(`error: skill-missing: no SKILL.md in ${args.folder}\n`)
				throw CliError.reported(exitCodes.error)
			}
			const name =
				typeof skill.frontmatter?.['name'] === 'string' ? (skill.frontmatter['name'] as string) : skill.folderName
			let report: EvalReport
			try {
				report = readEvalReport(name, skill.folder, skillCriteria(skill))
			} catch (error) {
				process.stderr.write(`error: result-unreadable: ${(error as Error).message}\n`)
				throw CliError.reported(exitCodes.error)
			}
			return result(report, {
				render: { text: () => reportMarkdown(report, args['test-link'] ? { testLink: args['test-link'] } : {}) },
			})
		},
	})
}

function signalLines(signals: SupplyChainSignals): string[] {
	const lines: string[] = []
	const { publisher, maintenance, license } = signals
	if (publisher.available)
		lines.push(
			`publisher: ${publisher.login} (${publisher.kind}${publisher.verified ? ', verified' : ''}), ${publisher.trusted ? 'trusted' : 'not on the trust list'}`,
		)
	else lines.push(`publisher: unknown, ${publisher.reason}`)
	if (maintenance.available) {
		const commit =
			maintenance.lastCommit === null
				? 'no commit found'
				: `last commit ${maintenance.lastCommit.slice(0, 10)} (${maintenance.daysSinceCommit} days ago)`
		const release = maintenance.latestRelease
			? `latest release ${maintenance.latestRelease.tag} ${maintenance.latestRelease.published.slice(0, 10)}`
			: 'no release'
		lines.push(`maintenance: ${maintenance.status}, ${commit}, ${release}`)
	} else lines.push(`maintenance: unknown, ${maintenance.reason}`)
	if (license.available) lines.push(`license: ${license.repository ?? 'none'}`)
	else lines.push(`license: unknown, ${license.reason}`)
	return lines
}

function verdictText(report: SkillVetReport): string {
	if (report.blockedBy === 'untrusted-warning')
		return 'blocked: a Security check failed at warning, and no entry on the trust list covers the source'
	if (report.verdict === 'blocked') return 'blocked: a Security check failed at critical'
	return 'not blocked by a script check'
}

function trustLines({ trust }: SkillVetReport): string[] {
	const who = trust.by ? `trusted, covered by ${trust.by}` : 'not trusted, no entry on the trust list covers the source'
	const list =
		trust.list.length === 0
			? 'none'
			: trust.list.map(({ label, from }) => `${label} (from ${from.join(', ')})`).join('; ')
	return [`trust: ${who}`, `trusted sources: ${list}`]
}

function vetText(report: SkillVetReport): string {
	const { source } = report
	const at = [source.ref, source.commit?.slice(0, 12)].filter(Boolean).join(' at ')
	const lines = [
		`${source.repository ?? source.url}${source.path ? `/${source.path}` : ''}${at ? ` (${at})` : ''}: install ${verdictText(report)}`,
	]
	for (const skill of report.skills) {
		const r = skill.report
		lines.push(
			`${skill.path} (${r.skill}): ${r.failed} failed of which ${r.critical} critical, ${r.notChecked} not checked${skill.license ? `, license ${skill.license}` : ''}`,
		)
		if (skill.installs?.available)
			lines.push(`  installs via the skills CLI (skills.sh, opt-in telemetry): ${skill.installs.count}`)
		else if (skill.installs) lines.push(`  installs: not shown, ${skill.installs.reason}`)
		for (const aspect of r.aspects)
			for (const check of aspect.checks) {
				if (check.status === 'pass' || check.status === 'skipped') continue
				const where = check.file ? ` [${skill.path}/${check.file}]` : ''
				const severity = check.status === 'fail' && check.severity ? ` (${check.severity})` : ''
				lines.push(`  ${check.id} ${check.status}${severity}: ${check.message ?? ''}${where}`)
			}
	}
	if (report.signals) lines.push(...signalLines(report.signals))
	else lines.push(`signals: not read, the source is ${source.local ? 'a local folder' : 'not on GitHub'}`)
	lines.push(...trustLines(report))
	return `${lines.join('\n')}\n`
}

function vetCommand({
	plugin,
	fetchSource = cloneSource,
	githubGet: get = githubGet,
	skillsShGet = jsonGet,
	now = () => new Date(),
}: SkillCommandOptions): cli.Command {
	return command({
		name: 'vet',
		description: `Vet a third-party skill before installing it: check its source out (or copy a local folder) to a temporary folder, run every Security check on each skill in it, read who publishes it, whether it is maintained, its license, and its skills.sh install count, and remove the folder. Runs nothing from the source. Trusted sources come from the \`${trustListName}\` reference, merged across its tiers, and \`--trust\`. Exits 1 when the install is blocked: a critical Security check fails, or a warning one does and no trusted entry covers the source.`,
		arguments: [
			{
				name: 'source',
				description:
					'The source: `owner/repo`, `owner/repo/<path>`, a GitHub URL (with `/tree/<ref>/<path>`), an `https://` git URL, or a local folder written as a path (`./skills/x`, `/abs/path`, `~/x`).',
				type: t.string(),
			},
		],
		options: {
			ref: {
				description: 'The branch or tag to check out. Defaults to the default branch.',
				type: t.string().optional(),
			},
			path: {
				description:
					'The folder inside the repository holding the skill, or several. Defaults to the whole repository.',
				type: t.string().optional(),
			},
			trust: {
				description: `A source to trust for this run, on top of the \`${trustListName}\` reference: \`owner/repo\`, \`owner/*\`, an \`https://\` git URL, an absolute folder, or a \`{ source: github, repo: owner/repo, ref: v1 }\` mapping. It matches exactly, ref and path included; repeat it for more.`,
				type: t.array(t.string()).optional(),
			},
			root: {
				description:
					'The repository root whose references choose the Security aspect. Defaults to the nearest folder at or above the current directory holding `.git`.',
				type: t.string().optional(),
			},
		},
		examples: [
			{ command: 'cyber-agentkit skill vet acme/skills/release-notes', description: 'Vet one skill on GitHub' },
			{
				command: "cyber-agentkit skill vet acme/skills/release-notes --trust 'acme/*'",
				description: 'Vet a skill from an owner trusted for this run',
			},
			{
				command: 'cyber-agentkit skill vet ./vendor/skills/release-notes',
				description: 'Vet a skill in a local folder',
			},
		],
		async run(
			this: { format: Format },
			args: {
				source: string
				ref?: string | undefined
				path?: string | undefined
				trust?: string[] | undefined
				root?: string | undefined
			},
		) {
			const source = parseVetSource(
				args.source,
				{ ref: args.ref, path: args.path },
				{ cwd: process.cwd(), home: homedir() },
			)
			if ('problem' in source) {
				process.stderr.write(`error: bad-source: ${source.problem}\n`)
				throw CliError.reported(exitCodes.usage)
			}
			const home = homedir()
			const layers = await referenceLayers({
				root: args.root,
				cwd: process.cwd(),
				home,
				platform: process.platform,
				env: process.env,
				plugin,
			})
			const security = loadAspect('skill-design.aspects.security', layers, (path) => collapseHome(home, path))
			for (const warning of security.warnings) process.stderr.write(`warning: security: ${warning}\n`)
			const trust = readTrustList(layers, args.trust ?? [], (path) => collapseHome(home, path))
			for (const warning of trust.warnings) process.stderr.write(`warning: trust: ${warning}\n`)
			const vetted = await vetSkill({
				source,
				security,
				fetch: fetchSource,
				runScript: runCheckScript,
				github: get,
				skillsSh: skillsShGet,
				trusted: trust.sources,
				now: now(),
			})
			if ('problem' in vetted) {
				process.stderr.write(`error: ${vetted.code}: ${vetted.problem}\n`)
				throw CliError.reported(exitCodes.error)
			}
			const answer = result(vetted, { render: { text: vetText } })
			if (vetted.verdict === 'blocked') answerThenFail(answer, this.format)
			return answer
		},
	})
}

function caseText(verb: 'added' | 'removed', change: CaseChange): string {
	const lines = [`${verb} case ${change.case} ${verb === 'added' ? 'to' : 'from'} ${change.evals}`]
	for (const path of change.paths) lines.push(`${verb === 'added' ? 'made' : 'deleted'} ${path}`)
	return `${lines.join('\n')}\n`
}

function triedText(tried: TriedSetup): string {
	const lines = [
		`${tried.failed ? 'setup failed' : 'setup ran'} for case ${tried.case}; kept the run's folder at ${tried.folder} and its home at ${tried.home}`,
		'git status --porcelain:',
		tried.status.trimEnd() || '(clean)',
	]
	if (tried.said) lines.push('the setup printed:', tried.said)
	return `${lines.join('\n')}\n`
}

function caseFailure(failed: { code: string; problem: string }): never {
	process.stderr.write(`error: ${failed.code}: ${failed.problem}\n`)
	throw CliError.reported(
		['bad-case-id', 'bad-criterion', 'bad-check', 'bad-expect', 'outside-evals', 'unknown-scope'].includes(failed.code)
			? exitCodes.usage
			: exitCodes.error,
	)
}

function caseCommand({ runPromptfoo: run = runPromptfoo, plugin }: SkillCommandOptions): cli.Command {
	const skillOf = (folder: string) => {
		const skill = readSkill(folder)
		if (!skill) {
			process.stderr.write(`error: skill-missing: no SKILL.md in ${folder}\n`)
			throw CliError.reported(exitCodes.error)
		}
		return skill
	}
	const add = command({
		name: 'add',
		description:
			"Add an outcome case to a skill: its entry in `evals/evals.yaml`, its files folder `evals/files/<case>/`, and with `--setup` a setup script `evals/setup/<case>.sh` that each run runs before the model starts, or with `--from` a copy of another case's. With `--scope <name>`, the case goes in the eval folder of that instructions file instead: `evals/<name>/evals.yaml`, with its folders `evals/<name>/files/<case>/` and `evals/<name>/setup/<case>.sh`. With `--expect`, add a trigger case instead: only its entry in `evals/evals.yaml`, with its ID. The entry goes after the last case of its kind, and every other entry keeps its formatting. Touches nothing outside the skill's `evals/` folder, and changes nothing when a case of that ID exists in any scope.",
		arguments: [
			{ name: 'folder', description: 'The skill folder, holding its SKILL.md.', type: t.string() },
			{
				name: 'case',
				description:
					"The case's ID, unique in the skill: letters, digits, '.', '_', and '-', not `trigger-<n>`. It names an outcome case's files folder and setup script.",
				type: t.string(),
			},
		],
		options: {
			prompt: { description: "The case's request, as a user would type it.", type: t.string() },
			expect: {
				description:
					'Add a trigger case that expects the skill to `fire` or `skip` on the prompt, instead of an outcome case. It takes none of the other options.',
				type: t.string().optional(),
			},
			scope: {
				description:
					'The scope of an outcome case: the name of an instructions file, `references/<name>.md`, whose eval folder `evals/<name>/` takes the case (its `evals.yaml` is made when missing). `root`, the default, is `evals/evals.yaml`. Refused with `unknown-scope` when there is no such instructions file, and for `trigger`, since trigger cases are always in `evals/evals.yaml`. A trigger case (`--expect`) takes no scope.',
				type: t.string().optional(),
			},
			setup: {
				description:
					'Also scaffold a setup script, for a case that needs a state plain files cannot hold, such as git history. With it, no files folder is made unless `--files` is given too.',
				type: t.boolean().optional(),
			},
			files: {
				description: 'Make the files folder too when `--setup` or `--from` is given.',
				type: t.boolean().optional(),
			},
			from: {
				description:
					"Start from another outcome case's setup, in any scope: the new setup script `evals/setup/<case>.sh` is a copy of that case's, to edit, and the new case names that case's files folder unless `--files` is given. Implies `--setup`.",
				type: t.string().optional(),
			},
			criteria: {
				description: "The criteria the case tests, as comma-separated IDs from the skill's Criteria, such as `C1,C2`.",
				type: t.string().optional(),
			},
			check: {
				description:
					"A `script` check on a criterion, as `<ID>=<script>`: a shell command run in the run's folder that exits 0 to pass. Repeat it for more; its criterion joins the case's criteria.",
				type: t.array(t.string()).optional(),
			},
		},
		examples: [
			{
				command:
					"cyber-agentkit skill case add .agents/skills/release-notes two-prs --prompt 'write the release notes'",
				description: 'Add a case with a files folder',
			},
			{
				command:
					"cyber-agentkit skill case add .agents/skills/commit red-check --prompt 'commit the parser change' --setup",
				description: 'Add a case whose setup script makes its git history',
			},
			{
				command:
					"cyber-agentkit skill case add .agents/skills/commit clean-tree --prompt 'commit my change' --criteria C1 --check 'C2=test -z \"$(git status --porcelain)\"'",
				description: 'Add a case with its criteria and a script check',
			},
			{
				command:
					"cyber-agentkit skill case add .agents/skills/commit red-check-amend --prompt 'amend the last commit' --from red-check",
				description: "Add a case that starts from another case's setup script",
			},
			{
				command:
					"cyber-agentkit skill case add .agents/skills/release-notes keepachangelog --prompt 'write the changelog entry' --scope changelog",
				description: 'Add a case to the eval folder of the instructions file references/changelog.md',
			},
			{
				command:
					"cyber-agentkit skill case add .agents/skills/release-notes changelog-v2 --prompt 'draft the changelog for v2' --expect fire",
				description: 'Add a trigger case with its own ID',
			},
		],
		async run(
			this: { format: Format },
			args: {
				folder: string
				case: string
				prompt: string
				expect?: string | undefined
				scope?: string | undefined
				setup?: boolean | undefined
				files?: boolean | undefined
				from?: string | undefined
				criteria?: string | undefined
				check?: string[] | undefined
			},
		) {
			const skill = skillOf(args.folder)
			if (args.expect !== undefined) {
				if (args.expect !== 'fire' && args.expect !== 'skip')
					caseFailure({
						code: 'bad-expect',
						problem: `--expect ${JSON.stringify(args.expect)} is not \`fire\` or \`skip\``,
					})
				const outcomeOnly = (['scope', 'setup', 'files', 'from', 'criteria', 'check'] as const).filter(
					(name) => args[name] !== undefined,
				)
				if (outcomeOnly.length)
					caseFailure({
						code: 'bad-expect',
						problem: `a trigger case takes no ${outcomeOnly.map((name) => `--${name}`).join(', ')}; those are for an outcome case`,
					})
				const added = addTriggerCase(skill.folder, args.case, { prompt: args.prompt, expect: args.expect })
				if ('problem' in added) caseFailure(added)
				return result(added, { render: { text: () => caseText('added', added) } })
			}
			const checks: CaseCheck[] = []
			for (const given of args.check ?? []) {
				const at = given.indexOf('=')
				if (at < 1 || at === given.length - 1)
					caseFailure({
						code: 'bad-check',
						problem: `--check ${JSON.stringify(given)} is not <ID>=<script>, such as C2='test -f notes.md'`,
					})
				checks.push({ criterion: given.slice(0, at).trim(), script: given.slice(at + 1) })
			}
			const added = addCase(skill.folder, args.case, {
				prompt: args.prompt,
				from: args.from,
				scope: args.scope,
				setup: args.setup || args.from !== undefined,
				files: args.files === true || (!args.setup && args.from === undefined),
				criteria: args.criteria
					?.split(',')
					.map((id) => id.trim())
					.filter(Boolean),
				checks,
			})
			if ('problem' in added) caseFailure(added)
			return result(added, { render: { text: () => caseText('added', added) } })
		},
	})
	const remove = command({
		name: 'remove',
		description:
			"Remove an outcome case from a skill: its entry in the eval file that lists it (`evals/evals.yaml`, or the `evals/<name>/evals.yaml` of its scope), and the files folder and setup script it names, relative to that file, when no other case names them. Refuses, changing nothing, when one of them is outside the skill's `evals/` folder.",
		arguments: [
			{ name: 'folder', description: 'The skill folder, holding its SKILL.md.', type: t.string() },
			{ name: 'case', description: "The outcome case's ID.", type: t.string() },
		],
		examples: [
			{
				command: 'cyber-agentkit skill case remove .agents/skills/release-notes two-prs',
				description: 'Remove a case and its files',
			},
		],
		async run(this: { format: Format }, args: { folder: string; case: string }) {
			const skill = skillOf(args.folder)
			const removed = removeCase(skill.folder, args.case)
			if ('problem' in removed) caseFailure(removed)
			return result(removed, { render: { text: () => caseText('removed', removed) } })
		},
	})
	const tryIt = command({
		name: 'try',
		description:
			"Run one outcome case's setup script alone, as `skill test` runs it: in a git repository holding the case's files, in the same script sandbox and empty home, with no model call. Prints the folder's `git status --porcelain` and what the setup printed, and keeps the run's folder and home under the skill's results path (`try/<case>/folder` and `try/<case>/home`, replaced by the next try), so nothing needs deleting. Exits 1 when the setup script fails.",
		arguments: [
			{ name: 'folder', description: 'The skill folder, holding its SKILL.md.', type: t.string() },
			{ name: 'case', description: 'The outcome case whose setup to try.', type: t.string() },
		],
		options: {
			sandbox: sandboxOption,
			harness: {
				description: `The harness whose isolation the run takes, which sets where its home and config live: ${skillTestHarnesses.join(', ')}. Defaults to claude-code.`,
				type: t.string().optional(),
			},
			root: {
				description:
					'The repository root, where the results path is and which decides whether the skill is inside the repository. Defaults to the one holding the current directory.',
				type: t.string().optional(),
			},
			'trust-scripts': {
				description:
					"Run the setup script of a skill whose folder is outside the repository. Read it first: it runs on this machine, contained to the run's folder with no network.",
				type: t.boolean().optional(),
			},
		},
		examples: [
			{
				command: 'cyber-agentkit skill case try .agents/skills/commit red-check',
				description: 'See the state the setup of red-check makes, without a model run',
			},
		],
		async run(
			this: { format: Format },
			args: {
				folder: string
				case: string
				harness?: string | undefined
				sandbox?: string | undefined
				root?: string | undefined
				'trust-scripts'?: boolean | undefined
			},
		) {
			const skill = skillOf(args.folder)
			const harnessId = args.harness ?? 'claude-code'
			const harness = (harnessIds as readonly string[]).includes(harnessId)
				? skillTestHarness(harnessId as HarnessId)
				: undefined
			if (!harness || 'problem' in harness) {
				process.stderr.write(
					`error: unknown-harness: no harness ${harnessId}; skill case try takes ${skillTestHarnesses.join(', ')}\n`,
				)
				throw CliError.reported(exitCodes.usage)
			}
			const planned = planTest(skill, { cases: [args.case], keepUnchecked: true })
			if ('problem' in planned) {
				process.stderr.write(`error: ${planned.code}: ${planned.problem}\n`)
				throw CliError.reported(planned.code === 'unknown-case' ? exitCodes.usage : exitCodes.error)
			}
			const repository = args.root === undefined ? findRoot(process.cwd()) : resolve(args.root)
			if (!isInside(repository, skill.folder) && !args['trust-scripts']) {
				process.stderr.write(
					`error: untrusted-scripts: ${skill.folder} is outside ${repository}, so its setup script runs only with --trust-scripts; read it first\n`,
				)
				throw CliError.reported(exitCodes.error)
			}
			const name =
				typeof skill.frontmatter?.['name'] === 'string' ? (skill.frontmatter['name'] as string) : skill.folderName
			const results = resultsFolder(resultsBase(args.root, homedir()), name)
			// The try folder sits beside the skill's results, which ignore themselves.
			const ignore = join(results, '..', '.gitignore')
			mkdirSync(join(results, '..'), { recursive: true })
			if (!existsSync(ignore)) writeFileSync(ignore, '*\n')
			const layers = await referenceLayers({
				root: args.root,
				cwd: process.cwd(),
				home: homedir(),
				platform: process.platform,
				env: process.env,
				plugin,
			})
			const tried = await trySetup({
				plan: planned.plan,
				skillFolder: skill.folder,
				skillName: name,
				harness,
				keep: join(results, 'try', args.case),
				run,
				sandbox: containedSandbox(skill, testSandbox(layers, args.sandbox)),
			})
			if ('problem' in tried) {
				process.stderr.write(`error: ${tried.code}: ${tried.problem}\n`)
				throw CliError.reported(tried.code === 'no-setup' ? exitCodes.usage : exitCodes.error)
			}
			const answer = result(tried, { render: { text: () => triedText(tried) } })
			if (tried.failed) answerThenFail(answer, this.format)
			return answer
		},
	})
	return command({
		name: 'case',
		description:
			"Add, remove, or try one outcome case of a skill: add and remove change its files and its `evals/evals.yaml` entry, without touching anything outside the skill's `evals/` folder; try runs its setup alone.",
		commands: [add, remove, tryIt],
	})
}

function whereCommand({ plugin }: SkillCommandOptions): cli.Command {
	return command({
		name: 'where',
		description:
			"Find a skill's folder from its name, among the folders each detected harness reads skills from and the repository's `skills` and `.agents/skills`. Given a folder holding a SKILL.md, gives that folder. Other commands that read a skill, such as the `reference` commands `advise`, `uses`, and `defaults`, take the folder this gives.",
		arguments: [{ name: 'skill', description: "The skill's name, or its folder.", type: t.string() }],
		options: {
			root: {
				description:
					'The repository root to search. Defaults to the nearest folder at or above the current directory holding `.git`.',
				type: t.string().optional(),
			},
		},
		examples: [{ command: 'cyber-agentkit skill where release-notes', description: "Find a skill's folder" }],
		async run(args: { skill: string; root?: string | undefined }) {
			const home = homedir()
			const layers = await referenceLayers({
				root: args.root,
				cwd: process.cwd(),
				home,
				platform: process.platform,
				env: process.env,
				plugin,
			})
			const found = findSkill({
				skill: args.skill,
				cwd: process.cwd(),
				root: layers.root ?? findRoot(process.cwd()),
				harnesses: layers.harnesses,
				also: layers.skills?.skills.map((skill) => skill.folder),
				home,
			})
			if ('found' in found) return result({ name: found.found.name, folder: collapseHome(home, found.found.folder) })
			process.stderr.write(`error: ${found.code}: ${found.message}\n`)
			if (found.code === 'skill-ambiguous')
				for (const folder of found.folders) process.stderr.write(`  ${collapseHome(home, folder)}\n`)
			throw CliError.reported(found.code === 'skill-not-found' ? exitCodes.usage : exitCodes.error)
		},
	})
}

/** One harness's examination: the skills it loads, checked as it reads them. */
export type HarnessDoctorReport = SkillDoctorReport & {
	/** The harness checked, or `unknown` when none is detected and only the harness-neutral files are read. */
	harness: HarnessId | 'unknown'
	/** How it was found: running this process, set in the environment beside another, installed on `PATH`, or declared. */
	source?: PresentHarnessSource
	/** Every way it was found, so a harness detected and declared lists both. */
	sources?: readonly PresentHarnessSource[]
}

/** `skill doctor`'s answer: one examination per harness checked. */
export type DoctorRunReport = {
	status: SkillDoctorReport['status']
	/** The harness running this process, as `detectHarness()` reports it. */
	running: HarnessId | 'unknown'
	harnesses: HarnessDoctorReport[]
}

function doctorSkillText(skill: SkillDoctorReport['skills'][number], lines: string[]): void {
	lines.push(
		`${skill.skill} (${skill.folder}): ${skill.status}${skill.references.length ? '' : ', loads no reference'}`,
	)
	for (const reference of skill.references) {
		const by = reference.answeredBy.length ? reference.answeredBy.join(' < ') : 'no tier'
		const file = reference.file ? ` [${reference.file}]` : ''
		lines.push(`  ${reference.name}: ${reference.status}, answered by ${by}${file}`)
		for (const { code, message, action } of reference.failures ?? [])
			lines.push(`    fail ${code}: ${message}`, `      ${action}`)
		for (const { code, message, action } of reference.warnings ?? [])
			lines.push(`    warning ${code}: ${message}`, `      ${action}`)
	}
	for (const { code, message, action } of skill.warnings ?? [])
		lines.push(`  warning ${code}: ${message}`, `    ${action}`)
	for (const note of skill.notes ?? []) lines.push(`  note: ${note}`)
}

/** `detected: running` or `declared`, or both, so the text marks how each harness came to be checked. */
function sourceLabel(sources: readonly PresentHarnessSource[]): string {
	const detected = sources.filter((source) => source !== 'declared')
	return [
		...(detected.length ? [`detected: ${detected.join(', ')}`] : []),
		...(sources.includes('declared') ? ['declared'] : []),
	].join('; ')
}

function doctorText(report: DoctorRunReport): string {
	const lines: string[] = []
	for (const section of report.harnesses) {
		if (report.harnesses.length > 1 || section.harness === 'unknown' || (section.sources ?? []).join() !== 'running')
			lines.push(
				section.harness === 'unknown'
					? 'harness unknown: no harness is detected running here, so only the harness-neutral files are read (SKILL.md and what it loads)'
					: `== ${section.harness} (${sourceLabel(section.sources ?? [section.source ?? 'running'])})`,
			)
		for (const skill of section.skills) doctorSkillText(skill, lines)
		const failed = section.skills.filter(({ status }) => status === 'failed').length
		const warned = section.skills.filter(({ status }) => status === 'warned').length
		lines.push(`${section.skills.length} skills: ${section.status} (${failed} failed, ${warned} warned)`)
		if (section.unverified) lines.push(`note: ${section.unverified}`)
	}
	return `${lines.join('\n')}\n`
}

function doctorCommand({ plugin }: SkillCommandOptions): cli.Command {
	return command({
		name: 'doctor',
		description:
			"Examine whether each skill's references work as installed and configured here, for the harness running now. Lists the references the skill loads, as `reference uses` does, and checks each one as `reference check` composes it through the managed, repo, user, plugin, and default tiers; for an interface whose implementations it loads, checks the interface and each implementation. For Codex it also checks the skill's `agents/openai.yaml`. Reports, per reference, the tiers that answer it, the file on top, and each failure or warning with what to do. Changes nothing. Given no skill, examines every skill the harness loads here. When no harness is detected, says so and reads only the harness-neutral files. `--all-harnesses` checks each harness detected on this machine or declared with `harness add` instead, one report per harness. Exits 1 when a reference fails; a warning alone exits 0.",
		arguments: [
			{
				name: 'skills',
				description: 'Skill names or folders. Leave them out to examine every skill each checked harness loads here.',
				type: t.array(t.string()).optional(),
			},
		],
		options: {
			root: {
				description:
					'The repository root whose references answer. Defaults to the nearest folder at or above the current directory holding `.git`.',
				type: t.string().optional(),
			},
			'all-harnesses': {
				description:
					'Check against every harness detected on this machine or declared, not only the one running now: the running harness, any other whose environment signals are set, each whose command is on PATH (`claude`, `codex`, `copilot`, `cursor-agent`, `gemini`, `qwen`), and each the repo or the user declares with `harness add`. Reports per harness.',
				type: t.boolean().optional(),
			},
		},
		examples: [
			{ command: 'cyber-agentkit skill doctor issue', description: "Examine one skill's references" },
			{ command: 'cyber-agentkit skill doctor', description: 'Examine every skill loaded here' },
			{
				command: 'cyber-agentkit skill doctor --all-harnesses',
				description: 'Examine every skill each harness on this machine loads',
			},
		],
		async run(
			this: { format: Format },
			args: { skills?: string[] | undefined; root?: string | undefined; 'all-harnesses'?: boolean | undefined },
		) {
			const home = homedir()
			const present = presentHarnesses({
				env: process.env,
				platform: process.platform,
				all: args['all-harnesses'],
				root: args.root,
				home,
			})
			for (const { message } of present.rejected ?? [])
				process.stderr.write(`warning: harness-declaration: ${message}\n`)
			const targets: {
				harness: HarnessId | 'unknown'
				source?: PresentHarnessSource
				sources?: readonly PresentHarnessSource[]
			}[] = present.harnesses.length
				? present.harnesses.map(({ harness, source, sources }) => ({ harness, source, sources }))
				: [{ harness: 'unknown' }]
			const layered = await Promise.all(
				targets.map(async (target) => ({
					...target,
					layers: await referenceLayers({
						root: args.root,
						cwd: process.cwd(),
						home,
						platform: process.platform,
						env: process.env,
						plugin,
						harnesses: target.harness === 'unknown' ? [] : [target.harness],
					}),
				})),
			)
			const first = (layered[0] as (typeof layered)[number]).layers
			const root = first.root ?? findRoot(process.cwd())
			const named = args.skills ?? []
			const skills = named.map((name) => {
				const found = findSkill({
					skill: name,
					cwd: process.cwd(),
					root,
					harnesses: present.harnesses.map(({ harness }) => harness),
					also: layered.flatMap(({ layers }) => layers.skills?.loaded?.map((skill) => skill.folder) ?? []),
					home,
				})
				if ('found' in found) return found.found
				process.stderr.write(`error: ${found.code}: ${found.message}\n`)
				if (found.code === 'skill-ambiguous')
					for (const folder of found.folders) process.stderr.write(`  ${collapseHome(home, folder)}\n`)
				throw CliError.reported(found.code === 'skill-not-found' ? exitCodes.usage : exitCodes.error)
			})
			if (!named.length && !layered.some(({ layers }) => layers.skills?.loaded?.length)) {
				const why = layered.flatMap(({ layers }) => (layers.skills?.unverified ? [layers.skills.unverified] : []))
				process.stderr.write(`error: no-skills: no skill is loaded here${why.length ? `: ${why.join('; ')}` : ''}\n`)
				throw CliError.reported(exitCodes.error)
			}
			const display = (path: string) => collapseHome(home, path)
			const harnesses = layered.map(({ harness, source, sources, layers }): HarnessDoctorReport => {
				const examined = named.length ? skills : (layers.skills?.loaded ?? [])
				const report = doctorSkills(examined, layers, { display, harness })
				return {
					harness,
					...(source ? { source } : {}),
					...(sources ? { sources } : {}),
					...report,
					...(!named.length && layers.skills?.unverified ? { unverified: layers.skills.unverified } : {}),
				}
			})
			const full: DoctorRunReport = {
				status: harnesses.some(({ status }) => status === 'failed')
					? 'failed'
					: harnesses.some(({ status }) => status === 'warned')
						? 'warned'
						: 'passed',
				running: present.running,
				harnesses,
			}
			const answer = result(full, { render: { text: doctorText } })
			if (full.status === 'failed') answerThenFail(answer, this.format)
			return answer
		},
	})
}

/** `skill rescore`: grade the saved replies of a saved test again with the current rubrics and judge, with no skill run. */
function rescoreCommand({ runPromptfoo: run = runPromptfoo }: SkillCommandOptions): cli.Command {
	return command({
		name: 'rescore',
		description:
			'Grade the saved replies of a saved test again with the current `judge` rubrics and judge, without running the skill, and list each verdict that differs from the saved one. It reads the newest saved result, or with `--case` the newest one that ran that case, and names the result file it used. `--result <file>` reads that saved result instead of searching. A criterion with a shell or script check is left as saved, since its verdict depends on what the run did. Makes judge calls only. Writes no result and no expected entry: to record the outcome, run `skill test`.',
		arguments: [
			{ name: 'folder', description: 'The skill folder, holding its SKILL.md and evals/.', type: t.string() },
		],
		options: {
			harness: {
				description: `The harness the judge runs on: ${skillTestHarnesses.join(' or ')}. Defaults to the one the last test drove, else claude-code.`,
				type: t.string().optional(),
			},
			judge: {
				description:
					"The model that decides `judge` rubrics: a tier (`low`, `mid`, `top`) or a model ID. Defaults to the harness's mid-tier model, or its own default when its tiers are not known.",
				type: t.string().optional(),
			},
			case: {
				description:
					'Grade the newest saved result that ran this case. With --result, that file must have run the case.',
				type: t.string().optional(),
			},
			result: {
				description:
					"Read this saved result file instead of searching. A path, or a file name in the skill's results folder.",
				type: t.string().optional(),
			},
			root: {
				description: 'The repository root the result is saved under. Defaults to the nearest folder holding `.git`.',
				type: t.string().optional(),
			},
		},
		examples: [
			{
				command: 'cyber-agentkit skill rescore .agents/skills/release-notes',
				description: 'Grade the newest saved result again after tightening a rubric',
			},
		],
		async run(
			this: { format: Format },
			args: {
				folder: string
				harness?: string | undefined
				judge?: string | undefined
				case?: string | undefined
				result?: string | undefined
				root?: string | undefined
			},
		) {
			const skill = readSkill(args.folder)
			if (!skill) {
				process.stderr.write(`error: skill-missing: no SKILL.md in ${args.folder}\n`)
				throw CliError.reported(exitCodes.error)
			}
			const name =
				typeof skill.frontmatter?.['name'] === 'string' ? (skill.frontmatter['name'] as string) : skill.folderName
			const folder = resultsFolder(resultsBase(args.root, homedir()), name)
			const saved = requireSavedResult(name, folder, { caseId: args.case, file: args.result }, 'replies')
			const latest = saved.result
			const replies = readSavedReplies(saved)
			if (!replies) missingReplies(name, basename(saved.path))
			const harnessId = args.harness ?? latest.inputs?.reported?.harness ?? 'claude-code'
			if (!(harnessIds as readonly string[]).includes(harnessId)) {
				process.stderr.write(
					`error: unknown-harness: no harness ${harnessId}; skill rescore drives ${skillTestHarnesses.join(', ')}\n`,
				)
				throw CliError.reported(exitCodes.usage)
			}
			const driver = skillTestHarness(harnessId as HarnessId)
			if ('problem' in driver) {
				process.stderr.write(`error: unsupported-harness: ${driver.problem}\n`)
				throw CliError.reported(exitCodes.usage)
			}
			const resolved = resolveModel(driver, args.judge)
			if ('problem' in resolved) {
				process.stderr.write(`error: unknown-tier: judge: ${resolved.problem}\n`)
				throw CliError.reported(exitCodes.usage)
			}
			if (resolved.renamed) process.stderr.write(`warning: ${renamedTierWarning('--judge', resolved.renamed)}\n`)
			const judge = resolved.model ?? harnessDefault
			const planned = planTest(skill, { judge })
			if ('problem' in planned) {
				process.stderr.write(`error: ${planned.code}: ${planned.problem}\n`)
				throw CliError.reported(exitCodes.error)
			}
			const report = await runRescore({
				plan: planned.plan,
				replies,
				skill: name,
				of: latest.at,
				judge,
				harness: driver,
				run,
			})
			if ('problem' in report) {
				process.stderr.write(`error: rescore-failed: ${report.problem}\n`)
				throw CliError.reported(exitCodes.error)
			}
			const named = { ...report, result: basename(saved.path) }
			return result(named, { render: { text: () => rescoreText(named) } })
		},
	})
}

/** `skill triage`: whose fault a failing case is, from the newest saved result that ran it and its replies, with no run. */
function triageCommand(_options: SkillCommandOptions): cli.Command {
	return command({
		name: 'triage',
		description:
			"Say whose fault a failing case is, from the newest saved result that ran it and that result's replies, without running anything. The report names the result file it used. `--result <file>` reads that saved result instead of searching. It says whether the runs are a verdict at all (cap, sandbox, setup), the case's pass rate across the kept results, each failed check's pattern tested against the reply it judged, and the run without the skill. Prints the evidence and a lean; whether the reply obeys the skill's instruction is left to the agent. Writes nothing.",
		arguments: [
			{ name: 'folder', description: 'The skill folder, holding its SKILL.md and evals/.', type: t.string() },
			{ name: 'case', description: 'The ID of the failing outcome or trigger case.', type: t.string() },
		],
		options: {
			result: {
				description:
					"Read this saved result file instead of searching. A path, or a file name in the skill's results folder.",
				type: t.string().optional(),
			},
			root: {
				description: 'The repository root the result is saved under. Defaults to the nearest folder holding `.git`.',
				type: t.string().optional(),
			},
		},
		examples: [
			{
				command: 'cyber-agentkit skill triage .agents/skills/release-notes two-prs',
				description: 'Judge whose fault the failing case two-prs is, from the newest saved result that ran it',
			},
		],
		async run(
			this: { format: Format },
			args: { folder: string; case: string; result?: string | undefined; root?: string | undefined },
		) {
			const skill = readSkill(args.folder)
			if (!skill) {
				process.stderr.write(`error: skill-missing: no SKILL.md in ${args.folder}\n`)
				throw CliError.reported(exitCodes.error)
			}
			const name =
				typeof skill.frontmatter?.['name'] === 'string' ? (skill.frontmatter['name'] as string) : skill.folderName
			const folder = resultsFolder(resultsBase(args.root, homedir()), name)
			const planned = planTest(skill, {})
			if ('problem' in planned) {
				process.stderr.write(`error: ${planned.code}: ${planned.problem}\n`)
				throw CliError.reported(exitCodes.error)
			}
			const item = planned.plan.cases.find((candidate) => candidate.id === args.case)
			if (!item) {
				process.stderr.write(
					`error: unknown-case: no case ${args.case} in ${name}; its cases are ${planned.plan.cases.map((c) => c.id).join(', ')}\n`,
				)
				throw CliError.reported(exitCodes.usage)
			}
			const saved = requireSavedResult(name, folder, { caseId: item.id, file: args.result }, 'replies')
			const latest = saved.result
			const replies = readSavedReplies(saved)
			if (!replies) missingReplies(name, basename(saved.path))
			const history = listSavedResults(folder)
				.filter((candidate) => candidate.path !== saved.path)
				.map((candidate) => candidate.result)
			const skillText = skill.files
				.filter((file) => file === 'SKILL.md' || (file.startsWith('references/') && file.endsWith('.md')))
				.map((file) => readFileSync(join(skill.folder, file), 'utf8'))
				.join('\n')
			const triaged: TriageCase = {
				id: item.id,
				kind: item.kind,
				expect: item.expect,
				stubs: item.stubs ? Object.keys(item.stubs) : undefined,
				rubrics: item.rubrics,
				judged: Object.keys(item.judged),
			}
			const report = {
				...triageCase({ skill: name, planned: triaged, latest, replies, history, skillText }),
				result: basename(saved.path),
			}
			return result(report, { render: { text: () => triageText(report) } })
		},
	})
}

/** `skill`: the commands `/skill` runs without an agent. */
export function createSkillCommand(options: SkillCommandOptions = {}): cli.Command {
	return command({
		name: 'skill',
		description:
			"Work on agent skills as /skill does: find a skill's folder from its name, examine whether a skill's references work here, check a skill folder without running it, test it by running its evals, grade a test's saved replies again with the current rubrics, triage a failing case from the saved result, add or remove one of its eval cases, accept the cases of a test result as their expected entries, carry entries forward past a change that alters no behavior, measure how isolated its parts are, migrate its evals into scopes, attest a criterion or case that passed in real use, mark a case known to fail, report its accepted results for docs, or vet a third-party skill before installing it.",
		commands: [
			whereCommand(options),
			doctorCommand(options),
			checkCommand(options),
			testCommand(options),
			rescoreCommand(options),
			triageCommand(options),
			caseCommand(options),
			acceptCommand(options),
			carryCommand(options),
			structureCommand(options),
			migrateCommand(options),
			attestCommand(options),
			failsCommand(options),
			reportCommand(options),
			vetCommand(options),
		],
	})
}
