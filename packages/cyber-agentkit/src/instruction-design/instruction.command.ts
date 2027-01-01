import { existsSync, readFileSync, realpathSync, statSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import type { cli } from 'clibuilder'
import { command, exitCodes, t } from 'clibuilder'
import { CliError, type Format, fullOption, result } from 'clibuilder/axi'
import { collapseHome } from '../command-output/collapse-home.js'
import { type HarnessId, harnessIds } from '../harness/harness-id.js'
import { injectCommand, installCommand } from '../instruction-install/install.command.js'
import { listCommand, uninstallCommand } from '../instruction-install/uninstall.command.js'
import { annotateInstructionId } from '../instruction-language/annotate-instruction-id.js'
import { splitItems } from '../instruction-language/annotations.js'
import { checkInstructionFile, type InstructionCheckProblem } from '../instruction-language/check-instruction-file.js'
import { deleteInstructionIdAcross } from '../instruction-language/delete-instruction-id.js'
import { deleteInstructionTextAcross } from '../instruction-language/delete-instruction-text.js'
import { findInstructionSection } from '../instruction-language/find-section.js'
import { proposeInstructionInit } from '../instruction-language/init-instruction-file.js'
import { mergeInstructionSectionAcross } from '../instruction-language/merge-instruction-section.js'
import { moveInstructionSectionAcross } from '../instruction-language/move-instruction-section.js'
import {
	type InstructionTreeNode,
	type InstructionUnlocatedEdge,
	parseInstructionTree,
} from '../instruction-language/parse-instruction-tree.js'
import { renameInstructionIdAcross } from '../instruction-language/rename-instruction-id.js'
import type { InstructionResealed } from '../instruction-language/renew-seals.js'
import {
	findRepeatedDeclaration,
	type InstructionRepeatedDeclaration,
} from '../instruction-language/repeated-declaration.js'
import type { InstructionBrokenEdge } from '../instruction-language/rewrite-uses.js'
import { sealedKey } from '../instruction-language/seals.js'
import { namespaceHint } from '../instruction-language/section-address.js'
import { splitInstructionSectionAcross } from '../instruction-language/split-instruction-section.js'
import {
	findStatementState,
	sealInstructionSection,
	sealInstructionStatement,
} from '../instruction-language/statement-records.js'
import { settledStates } from '../instruction-language/states.js'
import { traceInstructionIdAcross } from '../instruction-language/trace-instruction-id.js'
import { type InstalledPlugin, installedPlugins } from '../plugins/installed-plugins.js'
import { findRoot, type ReferencePlugin, referenceLayers } from '../references/reference-layers.js'
import { referencePlace } from '../references/reference-place.js'
import { enhanceCommand } from '../section-enhance/enhance.command.js'
import { createHistoryCommand } from '../section-history/section-history.command.js'
import { judgeCommand } from '../section-judge/judge.command.js'
import { type ModelResolve, resolveModels } from '../skill-design/model-probe.js'
import { runsRerunLines } from '../skill-design/run-reuse.js'
import { testSandbox } from '../skill-design/skill.command.js'
import { loadAspect } from '../skill-design/skill-aspects.js'
import { type PromptfooRun, runPromptfoo } from '../skill-design/skill-test.js'
import {
	harnessDefault,
	recordedHarness,
	skillTestHarness,
	skillTestHarnesses,
} from '../skill-design/skill-test-harness.js'
import { notRunLine } from '../skill-design/test-result.js'
import { compareBudget, compareEstimateText, estimateCompare, overBudgetText } from './compare-budget.js'
import { type CompareReuse, compareRecords, compareReuse, savedComparisons } from './compare-reuse.js'
import { composedReference } from './composed-reference.js'
import { type InstructionAssets, instructionAssets } from './instruction-assets.js'
import { defaultCasesPath, planCases, readCases } from './instruction-cases.js'
import { type CheckFileResult, checkInstructionPaths, failingCheckStatuses } from './instruction-check.js'
import {
	type CompareResult,
	comparePlanLine,
	compareResultsFolder,
	readLatestCompare,
	runCompare,
	type SavedCompare,
	saveCompare,
	savedCompares,
} from './instruction-compare.js'
import { explainInstruction, explainText, sharedContexts, skillContexts } from './instruction-explain.js'
import { type FormatFileResult, failingStatuses, formatInstructionPaths } from './instruction-format.js'
import { lookupInstructionFile } from './lookup-instruction-file.js'
import { comparisonName, readWording, type Wording } from './wording.js'

export type InstructionCommandOptions = {
	/** How `instruction compare` asks the harness which model each name passed stands for (#567); tests pass a fake. */
	resolveModels?: ModelResolve | undefined
	plugin?: ReferencePlugin | undefined
	/** The package's version, which a hook `instruction install` writes pins. */
	version?: string | undefined
	/** How promptfoo runs; tests pass a fake. */
	runPromptfoo?: PromptfooRun | undefined
	/** How the progress file is polled and "still running" lines spaced; tests shorten them. */
	progress?: { heartbeatMs?: number | undefined; pollMs?: number | undefined } | undefined
	/** The machine's hardware threads, which bound how many runs go at once; tests set it. */
	threads?: number | undefined
	/** The plugins Claude Code has installed, where a plugin's dependencies are found; tests pass a fake. */
	installedPlugins?: (() => Promise<readonly InstalledPlugin[]>) | undefined
	/** How `instruction format` writes a file; tests pass one that fails. */
	writeFile?: ((path: string, text: string) => void) | undefined
}

function fail(code: string, problem: string, exit: number = exitCodes.error): never {
	process.stderr.write(`error: ${code}: ${problem}\n`)
	throw CliError.reported(exit)
}

const percent = (passed: number, ran: number) => (ran ? `${Math.round((passed / ran) * 100)}%` : '-')

/** The text report; `folder` is where the result was saved, so the replies file is named in full. */
/** `3 per wording`, or each wording's own count when they differ. */
const armCounts = ({ A, B }: Record<'A' | 'B', number>) => (A === B ? `${A} per wording` : `A ${A} and B ${B}`)

/** What the plan says of the saved runs it keeps, before any run: each case's counts, and why others run again. */
function compareReuseLines(runs: number, { kept, rerun }: CompareReuse): string[] {
	return [
		...Object.entries(kept).map(
			([id, { A, B }]) =>
				`runs reused: ${id} — ${armCounts({ A: A.runs, B: B.runs })} from the result of ${A.at}, ${armCounts({ A: runs - A.runs, B: runs - B.runs })} new`,
		),
		...runsRerunLines(rerun),
	]
}

export function compareText(result: CompareResult, folder?: string): string {
	const { A, B } = result.wordings
	const lines = [
		`${result.instruction}: ${result.runs} runs per case per wording, threshold ${result.threshold}, cases ${result.cases}`,
		`A: ${A.source} (${A.sha256})`,
		`B: ${B.source} (${B.sha256})`,
	]
	for (const item of result.criteria) {
		if (item.status === 'not-tested') {
			lines.push(`${item.id}: not tested — ${item.reason}`)
			continue
		}
		const a = item.A ?? { passed: 0, ran: 0 }
		const b = item.B ?? { passed: 0, ran: 0 }
		const won = item.winner === undefined ? 'undecided' : item.winner === 'tie' ? 'tie' : `${item.winner} wins`
		lines.push(
			`${item.id}: A ${a.passed} of ${a.ran} (${percent(a.passed, a.ran)}), B ${b.passed} of ${b.ran} (${percent(b.passed, b.ran)}): ${won} — ${item.statement}`,
		)
		for (const arm of ['A', 'B'] as const)
			for (const failure of item.failures?.[arm] ?? [])
				lines.push(
					`  ${arm} ${failure.case} run ${failure.run}${failure.from ? ` of the result of ${failure.from}` : ''}: ${failure.output.split('\n').slice(0, 3).join(' ').slice(0, 200)}`,
				)
	}
	for (const item of result.runsReused ?? [])
		lines.push(
			`runs reused: ${item.case} — ${armCounts(item.runs)} from the result of ${item.from}, ${armCounts(item.added)} new`,
		)
	lines.push(...runsRerunLines(result.runsRerun ?? []))
	for (const item of result.notRun) lines.push(notRunLine(item))
	if (result.leaks) lines.push(`not isolated: every run read ${result.leaks}`)
	for (const item of result.blocked ?? [])
		lines.push(
			`blocked: ${item.case} run ${item.run} (${item.arm}) tried to ${item.what === 'network' ? 'reach' : item.what} ${item.target}`,
		)
	const { score } = result
	lines.push(
		result.winner === 'none'
			? 'winner: none, no criterion was decided in both wordings'
			: `winner: ${result.winner === 'tie' ? 'tie' : result.winner} (A won ${score.A}, B won ${score.B}, ${score.tie} tied)`,
	)
	if (result.replies) lines.push(`replies of every run: ${folder ? join(folder, result.replies) : result.replies}`)
	return `${lines.join('\n')}\n`
}

/** The folder results and default cases live under: the repository root, or the home folder outside a repository. */
function base(rootOption: string | undefined, home: string): string {
	const root = rootOption === undefined ? findRoot(process.cwd()) : resolve(rootOption)
	return existsSync(join(root, '.git')) ? root : home
}

/** The saved comparisons a file's change could stale: those of its own repository, and of the one worked in. */
function savedFor(path: string, home: string): SavedCompare[] {
	const bases = new Set([base(findRoot(dirname(path)), home), base(undefined, home)])
	return [...bases].flatMap(savedCompares)
}

function compareCommand({
	plugin,
	runPromptfoo: run = runPromptfoo,
	progress,
	threads,
	resolveModels: askModels = resolveModels,
}: InstructionCommandOptions): cli.Command {
	return command({
		name: 'compare',
		description:
			"Compare two wordings of an always-loaded instruction: run the same outcome cases with each one loaded as the project instruction file (`CLAUDE.md` on Claude Code, `AGENTS.md` on Codex), 5 runs per case unless the cases file or `--runs` says otherwise, each in a fresh folder, and save each criterion's pass rate per wording and the winner. Asked for more runs than the saved comparison made, it keeps the saved runs of both wordings and makes only the missing ones, while neither wording, the cases, the model, nor the judge changed. Before the first run it estimates the runs, the judge calls, and their cost, and starts nothing when that is over the budget: `## compare budget` of the `skill-design.autonomy` reference, else its `## test budget` as the repository or user set it, else $10 or 100 runs. Judge calls count toward the cost, not the runs. Makes model calls unless `--plan` is given.",
		arguments: [
			{
				name: 'a',
				description:
					'Wording A: a file, or a section of one as `<file>#<id>` (a section address; the id survives a reworded heading) or `<file>#<heading>`, such as `AGENTS.md#commits` or `AGENTS.md#Commit Discipline`.',
				type: t.string(),
			},
			{ name: 'b', description: 'Wording B, named the same way.', type: t.string() },
		],
		options: {
			cases: {
				description:
					"The cases file. Defaults to `.agents/instruction-design/cases/<name>.yaml` under the root, where `<name>` is wording A's section id, else its heading anchor, else its file name.",
				type: t.string().optional(),
			},
			runs: {
				description: "Runs per case per wording, in place of the cases file's `runs`; 5 when neither sets a count.",
				type: t.number().optional(),
			},
			'budget-cost': {
				description:
					'The most this comparison may be estimated to cost, in US dollars, in place of the cost limit of its budget.',
				type: t.number().optional(),
			},
			'budget-runs': {
				description: 'The most agent runs this comparison may make, in place of the run limit of its budget.',
				type: t.number().optional(),
			},
			name: {
				description:
					'The name the default cases file and the results go under, in place of the one taken from wording A.',
				type: t.string().optional(),
			},
			plan: {
				description:
					'Print the runs the comparison makes, its estimate, its budget, and whether it is within, and start none.',
				type: t.boolean().optional(),
			},
			harness: {
				description: `The harness each run drives: ${skillTestHarnesses.join(' or ')}. Defaults to claude-code.`,
				type: t.string().optional(),
			},
			model: {
				description: "The model each run uses. Defaults to the harness's default.",
				type: t.string().optional(),
			},
			judge: {
				description: 'The model that decides `judge` rubrics. Without it, those criteria are not tested.',
				type: t.string().optional(),
			},
			root: {
				description:
					'The repository root cases and results are found under. Defaults to the nearest folder holding `.git`.',
				type: t.string().optional(),
			},
		},
		examples: [
			{
				command: "cyber-agentkit instruction compare 'AGENTS.md#Commit Discipline' drafts/commit-discipline.md",
				description: 'Compare a section of AGENTS.md with a new wording of it',
			},
			{
				command: 'cyber-agentkit instruction compare AGENTS.md#commits drafts/commit-discipline.md --plan',
				description: 'Name the section by its id in an opted-in file, so a reworded heading keeps the comparison',
			},
			{
				command: "cyber-agentkit instruction compare 'AGENTS.md#Commit Discipline' drafts/commit-discipline.md --plan",
				description: 'Say how many runs it makes, without starting',
			},
			{
				command: 'cyber-agentkit instruction compare a.md b.md --cases evals/delegation.yaml --runs 5',
				description: 'Compare two files on a named cases file, five runs each',
			},
		],
		async run(
			this: { format: Format; ui?: { displayLevel?: string } },
			args: {
				a: string
				b: string
				cases?: string | undefined
				runs?: number | undefined
				'budget-cost'?: number | undefined
				'budget-runs'?: number | undefined
				name?: string | undefined
				plan?: boolean | undefined
				harness?: string | undefined
				model?: string | undefined
				judge?: string | undefined
				root?: string | undefined
			},
		) {
			if (args.runs !== undefined && (!Number.isInteger(args.runs) || args.runs < 1))
				fail('bad-runs', '--runs is not a positive whole number', exitCodes.usage)
			const given = { cost: args['budget-cost'], runs: args['budget-runs'] }
			if (given.cost !== undefined && !(Number.isFinite(given.cost) && given.cost > 0))
				fail('bad-budget', '--budget-cost is not a positive amount', exitCodes.usage)
			if (given.runs !== undefined && (!Number.isInteger(given.runs) || given.runs < 1))
				fail('bad-budget', '--budget-runs is not a positive whole number', exitCodes.usage)
			const wordings: Wording[] = []
			for (const source of [args.a, args.b]) {
				const read = readWording(source, process.cwd())
				if ('problem' in read) fail(read.code, read.problem)
				wordings.push(read)
			}
			const [a, b] = wordings as [Wording, Wording]
			const harnessId = args.harness ?? 'claude-code'
			if (!(harnessIds as readonly string[]).includes(harnessId))
				fail(
					'unknown-harness',
					`no harness ${harnessId}; instruction compare drives ${skillTestHarnesses.join(', ')}`,
					exitCodes.usage,
				)
			const harness = skillTestHarness(harnessId as HarnessId, args.model)
			if ('problem' in harness) fail('unsupported-harness', harness.problem, exitCodes.usage)
			const home = homedir()
			const where = base(args.root, home)
			const display = (path: string) => collapseHome(home, path)
			const name = args.name ?? comparisonName(a)
			const casesPath = args.cases === undefined ? defaultCasesPath(where, name) : resolve(args.cases)
			const casesShown = args.cases ?? display(casesPath)
			const cases = readCases(casesPath, casesShown)
			if ('problem' in cases) fail(cases.code, cases.problem)
			const planned = planCases(cases, { judge: args.judge, runs: args.runs, threads, display: casesShown })
			if ('problem' in planned) fail(planned.code, planned.problem)
			for (const warning of planned.warnings) process.stderr.write(`warning: ${warning}\n`)
			const resultFolder = compareResultsFolder(where, name)
			const last = readLatestCompare(resultFolder)
			const layers = await referenceLayers({
				root: args.root,
				cwd: process.cwd(),
				home,
				platform: process.platform,
				env: process.env,
				plugin,
			})
			const { budget, unread } = compareBudget(layers, process.cwd())
			for (const heading of unread)
				process.stderr.write(
					`warning: budget-unread: the \`## ${heading}\` heading of skill-design.autonomy names no limit that can be read, so it counts as not set\n`,
				)
			// Read only for a run or for saved runs to compare with: `--plan` needs it for nothing else.
			const saves = savedComparisons(resultFolder)
			const sandbox = !args.plan || saves.length ? testSandbox(layers, undefined) : undefined
			// A comparison asked for more runs than a saved one made keeps both wordings' runs and makes only the rest (#923).
			const adds = saves.some((item) => item.caseRecords && item.runs < planned.plan.runs)
			const model = args.model ?? harnessDefault
			let models: Record<string, string> | undefined
			const askedNames = [model, ...planned.plan.cases.flatMap((item) => item.model ?? [])]
			if (adds) {
				const asked = await askModels(harness, [...new Set(askedNames)])
				if ('problem' in asked)
					process.stderr.write(
						`warning: model-unresolved: could not ask ${harness.id} which model ${model} stands for (${asked.problem}); runs recorded on the model they ran on run again\n`,
					)
				else models = asked.models
			}
			const recordsFor = (ranOn?: Record<string, string>) =>
				sandbox
					? compareRecords(
							planned.plan,
							cases,
							{ A: a, B: b },
							{ harness: recordedHarness(harness), sandbox, models, model, ranOn },
						)
					: {}
			const reuse = compareReuse(planned.plan, recordsFor(), saves)
			const line = comparePlanLine(planned.plan, last, reuse.kept)
			const estimate = estimateCompare(planned.plan, harness.id, last, budget, given, reuse.kept)
			const reuseText = compareReuseLines(planned.plan.runs, reuse)
				.map((text) => `${text}\n`)
				.join('')
			const estimateLine = `instruction compare: ${compareEstimateText(estimate)}`
			if (args.plan)
				return result(
					{
						instruction: name,
						cases: casesShown,
						totalRuns: estimate.runs,
						caseCount: planned.plan.cases.length,
						runs: planned.plan.runs,
						concurrency: planned.plan.concurrency,
						wordings: { A: a.source, B: b.source },
						judgeCalls: estimate.judgeCalls,
						estimatedCost: estimate.cost,
						budget: estimate.budget,
						within: estimate.within,
						...(Object.keys(reuse.kept).length
							? {
									runsReused: Object.entries(reuse.kept).map(([id, arms]) => ({
										case: id,
										from: arms.A.at,
										runs: { A: arms.A.runs, B: arms.B.runs },
									})),
								}
							: {}),
						...(reuse.rerun.length ? { runsRerun: reuse.rerun } : {}),
					},
					{ render: { text: () => `${line}\n${estimateLine}\n${reuseText}` } },
				)
			if (!estimate.within) fail('over-budget', overBudgetText(estimate))
			const verification = loadAspect('skill-design.aspects.verification', layers, display)
			// Progress goes to stderr, never into the result, and `--silent` turns it off.
			const report =
				this.ui?.displayLevel === 'none' ? undefined : (text: string) => void process.stderr.write(`${text}\n`)
			report?.(line)
			report?.(estimateLine)
			for (const text of compareReuseLines(planned.plan.runs, reuse)) report?.(text)
			const ran = await runCompare({
				plan: planned.plan,
				instruction: name,
				cases: casesShown,
				statements: cases.cases.criteria,
				wordings: { A: a, B: b },
				model: args.model,
				judge: args.judge,
				verification: `${verification.name} from ${verification.implementation}`,
				at: new Date().toISOString(),
				harness,
				sandbox: sandbox as NonNullable<typeof sandbox>,
				reuse,
				records: recordsFor,
				run,
				progress: report ? { ...progress, write: report } : undefined,
			})
			if ('problem' in ran) fail(('code' in ran && ran.code) || 'promptfoo-failed', ran.problem)
			for (const warning of ran.warnings) process.stderr.write(`warning: ${warning}\n`)
			const saved = saveCompare(resultFolder, ran.result, ran.replies)
			return result(saved, { render: { text: () => compareText(saved, resultFolder) } })
		},
	})
}

/** The path of a file with every symlink in it followed, or the path as given when nothing is there. */
function realPath(path: string): string {
	try {
		return realpathSync.native(path)
	} catch {
		return path
	}
}

function sameInstructionPath(left: string, right: string): boolean {
	const fold = (path: string) => realPath(resolve(path.replace(/\\/g, '/')))
	return fold(left) === fold(right)
}

/** Writes every rewritten file, and restores any already written when a later write throws. */
function writeRewritten(
	write: (path: string, text: string) => void,
	files: { path: string; next: string; previous: string }[],
): string | undefined {
	const written: { path: string; previous: string }[] = []
	try {
		for (const file of files) {
			write(file.path, file.next)
			written.push(file)
		}
	} catch (error) {
		for (const file of written.reverse()) {
			try {
				write(file.path, file.previous)
			} catch {
				// The original failure is the one to report. A restore that also fails leaves that file changed.
			}
		}
		const failed = files[written.length]
		return `${failed?.path ?? 'a named file'} cannot be written: ${(error as Error).message}`
	}
	return undefined
}

function readTextFile(file: string): { text: string; path: string } {
	const path = resolve(file)
	try {
		return { text: readFileSync(path, 'utf8'), path }
	} catch (error) {
		return fail('file-unreadable', `${file} cannot be read: ${(error as Error).message}`)
	}
}

/**
 * Reads a file for a command that needs its model. One whose front matter writes a declaration twice has none, and the
 * command says so instead of saying that the file does not opt in (instruction-model/imports R5).
 */
function readInstructionFile(file: string): { text: string; path: string } {
	const read = readTextFile(file)
	const repeated = findRepeatedDeclaration(read.text)
	return repeated ? fail(repeated.code, `${file}:${repeated.line}: ${repeated.message}`) : read
}

/** Fails when a library function answers that a file writes a declaration twice, which `readInstructionFile` finds first. */
function refuseRepeated<Answer extends { status: string }>(
	answer: Answer,
): asserts answer is Exclude<Answer, InstructionRepeatedDeclaration> {
	if (answer.status !== 'repeated-declaration') return
	const { path, line, message } = answer as unknown as InstructionRepeatedDeclaration
	fail('repeated-declaration', `${path}:${line}: ${message}`)
}

/** What `check` and `format` report of a problem: the fields both kinds of problem carry. */
type ReportedProblem = Pick<InstructionCheckProblem, 'severity' | 'message' | 'line' | 'section'> & { code: string }

/** One problem as a line of a report, as `instruction check` and `instruction format` both write it. */
function problemLine(file: string, p: ReportedProblem): string {
	return `${file}:${p.line}: ${p.severity} ${p.code}: ${p.message}`
}

/** One problem as the flat record of a JSON report. */
function problemRecord({ severity, code, message, line, section }: ReportedProblem) {
	return { severity, code, message, line, section: section ?? null }
}

/** Whether a path is a folder; one that is missing or cannot be read is not, so reading it as a file says why. */
function isFolder(path: string): boolean {
	try {
		return statSync(resolve(path)).isDirectory()
	} catch {
		return false
	}
}

/** The answer of `instruction check` for one file named alone (instruction-check R38). */
function checkOneFile(file: string, strict: boolean | undefined, format: Format, assets: InstructionAssets) {
	const { text, path } = readTextFile(file)
	const checked = checkInstructionFile(text, path, lookupInstructionFile, { strict, assets: assets(path) })
	const { optedIn } = checked
	const line = (p: InstructionCheckProblem) => `${problemLine(file, p)}\n`
	const records = (list: InstructionCheckProblem[]) => list.map(problemRecord)
	const missed = !checked.optedIn && checked.missed ? [checked.missed] : []
	if (!checked.optedIn && !(strict && missed.length > 0))
		return result(
			{ file, optedIn, status: 'not-opted-in', failing: [], warnings: records(missed) },
			{
				render: {
					text: () =>
						`${missed.map(line).join('')}${file}: does not opt in to the instruction language, so nothing to check\n`,
				},
			},
		)
	const { failing, warnings } = checked.optedIn ? checked : { failing: missed, warnings: [] }
	const status = failing.length > 0 ? 'failed' : 'passed'
	const report = `${[...failing, ...warnings].map(line).join('')}${file}: ${status} (${failing.length} failing, ${warnings.length} warnings)\n`
	if (status === 'failed') {
		// The report is given in the format asked for, and the check still exits 1.
		if (format === 'text') {
			process.stdout.write(report)
			throw CliError.reported(exitCodes.error)
		}
		throw new CliError({
			message: `${file}: failed (${failing.length} failing, ${warnings.length} warnings)`,
			code: 'check-failed',
			details: {
				file,
				optedIn,
				status,
				failing: records(failing),
				warnings: records(warnings),
			},
		})
	}
	const data = {
		file,
		optedIn,
		status,
		failing: records(failing),
		warnings: records(warnings),
	}
	return result(data, { render: { text: () => report } })
}

/** The text report of a check over several files: each problem and one line per file, then the counts. */
function checkText(files: readonly CheckFileResult[], status: 'passed' | 'failed'): string {
	const lines = files.flatMap((one) => [
		...[...one.failing, ...one.warnings].map((p) => problemLine(one.file, p)),
		`${one.file}: ${one.status}${one.reason === undefined ? '' : `: ${one.reason}`}`,
	])
	const statuses = [...new Set(files.map((one) => one.status))].sort()
	const counts = statuses.map((key) => `${files.filter((one) => one.status === key).length} ${key}`)
	lines.push(`${status} (${files.length} files${counts.length > 0 ? `: ${counts.join(', ')}` : ''})`)
	return `${lines.join('\n')}\n`
}

/** The answer of `instruction check` for several paths or a folder (instruction-check R36, R37). */
function checkManyFiles(
	paths: readonly string[],
	strict: boolean | undefined,
	format: Format,
	assets: InstructionAssets,
) {
	const files = checkInstructionPaths(paths, { strict, assets })
	const status = files.some((one) => failingCheckStatuses.includes(one.status)) ? 'failed' : 'passed'
	const report = checkText(files, status)
	const records = (key: 'failing' | 'warnings') =>
		files.flatMap((one) => one[key].map((p) => ({ file: one.file, ...problemRecord(p) })))
	const data = {
		status,
		files: files.map((one) => ({ file: one.file, status: one.status, reason: one.reason ?? null })),
		failing: records('failing'),
		warnings: records('warnings'),
	}
	if (status === 'passed') return result(data, { render: { text: () => report } })
	if (format === 'text') {
		process.stdout.write(report)
		throw CliError.reported(exitCodes.error)
	}
	throw new CliError({
		message: report.trim().split('\n').at(-1) as string,
		code: 'check-failed',
		details: data,
	})
}

function checkCommand(plugin: ReferencePlugin | undefined): cli.Command {
	return command({
		name: 'check',
		description:
			'Check agent instruction files, such as an AGENTS.md or a SKILL.md, for structural problems: an id declared twice, an id that is not a name, an edge to nothing fail the check; other problems are warnings, which fail it too with `--strict`. A file that does not opt in is valid, with a warning when it holds an `ail` comment, as a file whose opt-in is misspelled does. Takes files and folders (a folder is walked for `.md` files, hidden folders, `node_modules`, and files git ignores skipped). A path that is missing or cannot be read fails, and the others are still checked. Changes no file.',
		arguments: [{ name: 'paths', description: 'The instruction files and folders.', type: t.array(t.string()) }],
		options: {
			strict: {
				description:
					'Fail on a warning too, such as an unknown key that may be a typo. For CI. A note that asks nothing of the author still passes.',
				type: t.boolean().optional(),
			},
		},
		examples: [
			{ command: 'cyber-agentkit instruction check AGENTS.md', description: 'Check an AGENTS.md' },
			{
				command: 'cyber-agentkit instruction check --strict AGENTS.md docs',
				description: 'In CI, check a file and a folder, and fail on a warning too',
			},
		],
		async run(this: { format: Format }, args: { paths: string[]; strict?: boolean | undefined }) {
			const [only, ...rest] = args.paths
			const assets = await instructionAssets(plugin)
			return only !== undefined && rest.length === 0 && !isFolder(only)
				? checkOneFile(only, args.strict, this.format, assets)
				: checkManyFiles(args.paths, args.strict, this.format, assets)
		},
	})
}

/** The statuses of `instruction format` in the order they are counted; a line of the text report and the count line name each by the same word. */
const formatStatusOrder = {
	formatted: true,
	canonical: true,
	'not-canonical': true,
	skipped: true,
	refused: true,
	'not-found': true,
	unreadable: true,
	unwritable: true,
} satisfies Record<FormatFileResult['status'], true>
const formatStatuses = Object.keys(formatStatusOrder) as FormatFileResult['status'][]

/** The text report of `instruction format`: a line per file, each problem of a refused file, then the counts. */
export function formatText(files: readonly FormatFileResult[], status: 'passed' | 'failed'): string {
	const lines = files.flatMap((one) => [
		`${one.file}: ${one.status}${one.reason === undefined ? '' : `: ${one.reason}`}`,
		...(one.problems ?? []).map((p) => problemLine(one.file, p)),
	])
	const counts = formatStatuses
		.map((key) => [key, files.filter((one) => one.status === key).length] as const)
		.filter(([, count]) => count > 0)
		.map(([key, count]) => `${count} ${key}`)
	lines.push(`${status} (${files.length} files${counts.length > 0 ? `: ${counts.join(', ')}` : ''})`)
	return `${lines.join('\n')}\n`
}

function formatCommand({ writeFile, plugin }: InstructionCommandOptions): cli.Command {
	return command({
		name: 'format',
		description:
			"Render each opted-in agent instruction file in canonical form, in place: a section's or an entry's annotations as one `ail` comment after it (after one blank line for a heading, as Prettier writes it; on the next line for a paragraph or a list item), `depends`, `plugin`, `seal`, `from`, then the other keys as written; the file's own opt-in comment, such as `<!-- ail 0.1 -->`, before the first heading, with the version it declares; one space inside each annotation; after a heading's comments, the blank line the source already had, or none, and one newline at the end. Wording, front matter, criterion markers, and comments that are not annotations are left as written. Takes files and folders (a folder is walked for `.md` files, hidden folders, `node_modules`, and files git ignores skipped) and skips a file that does not opt in. A file with an error `instruction check` fails on (a duplicate or invalid id, an edge to nothing), a misplaced annotation, or the same key in two annotations of one element is refused: left as it is, with its problems. With `--check`, writes nothing and lists each file not in canonical form. Fails when a file is refused, a path is missing, unreadable, or cannot be written, or, with `--check`, a file is not canonical.",
		arguments: [
			{
				name: 'paths',
				description: 'The instruction files and folders.',
				type: t.array(t.string()),
			},
		],
		options: {
			check: {
				description: 'Write nothing; list each opted-in file not in canonical form, and fail when there is one.',
				type: t.boolean().optional(),
			},
		},
		examples: [
			{ command: 'cyber-agentkit instruction format AGENTS.md', description: 'Put AGENTS.md in canonical form' },
			{
				command: 'cyber-agentkit instruction format --check AGENTS.md skills',
				description: 'In CI, fail when an opted-in file is not in canonical form',
			},
		],
		async run(this: { format: Format }, args: { paths: string[]; check?: boolean | undefined }) {
			const check = args.check === true
			const assets = await instructionAssets(plugin)
			const files = formatInstructionPaths(args.paths, { check, writeFile, assets })
			const status = files.some((one) => failingStatuses.includes(one.status)) ? 'failed' : 'passed'
			// Flat records, so a failing run gives the same fields in its error details.
			const records = files.map((one) => ({ file: one.file, status: one.status, reason: one.reason ?? null }))
			const problems = files.flatMap((one) =>
				(one.problems ?? []).map((p) => ({ file: one.file, ...problemRecord(p) })),
			)
			const report = formatText(files, status)
			if (status === 'failed') {
				// The report is given in the format asked for, and the run still exits 1.
				if (this.format === 'text') {
					process.stdout.write(report)
					throw CliError.reported(exitCodes.error)
				}
				throw new CliError({
					message: report.trim().split('\n').at(-1) as string,
					code: check ? 'format-check-failed' : 'format-failed',
					details: { check, status, files: records, problems },
				})
			}
			return result({ check, status, files: records, problems }, { render: { text: () => report } })
		},
	})
}

function countNodes(node: InstructionTreeNode): { nodes: number; identifiers: number; annotations: number } {
	const self = {
		nodes: 1,
		identifiers: node.ail?.identifier === undefined ? 0 : 1,
		annotations: node.ail?.annotation === undefined ? 0 : 1,
	}
	return node.children.reduce((sum, child) => {
		const next = countNodes(child)
		return {
			nodes: sum.nodes + next.nodes,
			identifiers: sum.identifiers + next.identifiers,
			annotations: sum.annotations + next.annotations,
		}
	}, self)
}

function treeCommand(): cli.Command {
	return command({
		name: 'tree',
		description:
			'Read an opted-in agent instruction file into a syntax tree of its Markdown nodes, each with its source range, plus the AIL annotations, Identifiers, sections, entries, edges, and mentions that overlay them. The default answer is the node counts. `--full` includes the tree. A file that does not opt in has no tree. Changes no file.',
		arguments: [{ name: 'file', description: 'The instruction file.', type: t.string() }],
		options: { full: { ...fullOption, description: 'Include the syntax tree, not only the node counts.' } },
		examples: [
			{ command: 'cyber-agentkit instruction tree AGENTS.md', description: 'Read the syntax tree of an AGENTS.md' },
		],
		async run(this: { format: Format }, args: { file: string; full?: boolean }) {
			const { text, path } = readInstructionFile(args.file)
			const tree = parseInstructionTree(text, path)
			if (tree === undefined)
				return fail(
					'not-opted-in',
					`${args.file} does not opt in to the instruction language, so it has no syntax tree`,
				)
			const counts = countNodes(tree.root)
			return result(
				{ file: args.file, optedIn: true, ...counts, ...(args.full ? { tree: tree.root } : {}) },
				{
					render: {
						text: () =>
							`${args.file}: ${counts.nodes} nodes, ${counts.identifiers} identifiers, ${counts.annotations} annotations\n`,
					},
				},
			)
		},
	})
}

function traceCommand(): cli.Command {
	return command({
		name: 'trace',
		description:
			'Find the section or entry an address names in an opted-in agent instruction file, and list every depends edge and mention that names that declaration: those in the file, and, with `--also`, those in each named other file whose path and address name it. A mention is a target in square brackets in the text, such as `[#R4]`. It also lists each item of the key `from`, and of each key named with `--cites`, that names the declaration, and every use whose address goes through it, marked `through`. For a reference file, it lists each place where a named file laid over it replaces, removes, or cites the declaration. A file that does not opt in has no trace. Changes no file.',
		arguments: [
			{ name: 'file', description: 'The instruction file.', type: t.string() },
			{
				name: 'id',
				description:
					'The address of a section or an entry: an id, an id path such as `commit-discipline/references`, or a trailing part of one.',
				type: t.string(),
			},
		],
		options: {
			also: {
				description:
					'Another file to search for depends edges and mentions that name the declaration. Repeat it for more files. A file that does not opt in adds no dependent.',
				type: t.array(t.string()).optional(),
			},
			cites: citesOption,
		},
		examples: [
			{
				command: 'cyber-agentkit instruction trace AGENTS.md commits',
				description: 'Trace the section with id commits',
			},
			{
				command: 'cyber-agentkit instruction trace spec.md R4 --also verdicts.md',
				description: 'Trace R4 in the spec and in the verdict file',
			},
		],
		async run(this: { format: Format }, args: { file: string; id: string; also?: string[]; cites?: string[] }) {
			const { text, path } = readInstructionFile(args.file)
			const others = (args.also ?? []).map((file) => readInstructionFile(file))
			const traced = traceInstructionIdAcross(text, path, args.id, others, realPath, args.cites, referencePlace)
			refuseRepeated(traced)
			if (traced.status === 'not-opted-in')
				return fail(
					'not-opted-in',
					`${args.file} does not opt in to the instruction language, so it has no ids to trace`,
				)
			if (traced.status === 'not-found')
				return fail('section-not-found', `no section or entry of ${args.file} matches the address ${args.id}`)
			if (traced.status === 'ambiguous')
				return fail(
					'section-ambiguous',
					`the address ${args.id} matches more than one section or entry of ${args.file}: ${traced.paths.join(', ')}; use a longer id path${namespaceHint(traced.paths)}`,
				)
			const lines = [
				`id path: ${traced.idPath}`,
				`kind: ${traced.kind}`,
				`dependents: ${traced.dependents.length}`,
				...traced.dependents.map(
					(one) =>
						`${one.file ?? args.file}:${one.line}: ${one.target}${one.mention ? ' (mention)' : ''}${inKey(one)}${one.through ? ' (through)' : ''}${one.override ? ` (override: ${one.override})` : ''}`,
				),
				...(traced.unclear ?? []).map((one) => unclearLine(one, args.file)),
			]
			return result(
				{
					file: args.file,
					id: args.id,
					kind: traced.kind,
					idPath: traced.idPath,
					sectionId: traced.id,
					range: traced.range,
					dependents: traced.dependents,
					...(traced.unclear === undefined ? {} : { unclear: traced.unclear }),
				},
				{ render: { text: () => `${lines.join('\n')}\n` } },
			)
		},
	})
}

function initText(
	file: string,
	status: string,
	proposal: { optIn: string; sections: { heading: string; id: string; depends: string[] }[] },
): string {
	const lines = [`${file}: ${status}`, `opt-in: ${proposal.optIn}`]
	for (const section of proposal.sections) {
		const depends = section.depends.length > 0 ? `; depends: ${section.depends.join(', ')}` : ''
		lines.push(`${section.heading}: ${section.id}${depends}`)
	}
	return `${lines.join('\n')}\n`
}

function initCommand({ writeFile }: InstructionCommandOptions): cli.Command {
	return command({
		name: 'init',
		description:
			'Opt an instruction file in to the language. Prints the proposal and writes nothing unless `--yes` is given. A file with front matter is proposed `metadata.ail: "0.1"`; a file without front matter is proposed `<!-- ail 0.1 -->` and gains no front matter. No section is given an id: its heading anchor names it. When the file does not yet opt in, each section is proposed `depends` from the relative links it already has. Wording inside a section is left as written. A second run changes nothing.',
		arguments: [{ name: 'file', description: 'The instruction file.', type: t.string() }],
		options: {
			yes: {
				description: 'Write the proposal. Without it, the file is unchanged.',
				type: t.boolean().optional(),
			},
		},
		examples: [
			{
				command: 'cyber-agentkit instruction init AGENTS.md',
				description: 'Show the opt-in and `depends` init would write',
			},
			{
				command: 'cyber-agentkit instruction init --yes AGENTS.md',
				description: 'Write the opt-in and `depends`',
			},
		],
		async run(this: { format: Format }, args: { file: string; yes?: boolean | undefined }) {
			const { text, path } = readInstructionFile(args.file)
			const proposed = proposeInstructionInit(text, path)
			if (proposed.status === 'blocked') return fail('init-blocked', `${args.file}: ${proposed.reason}`)
			const write = args.yes === true && proposed.status === 'proposed'
			if (write) {
				const writer = writeFile ?? ((at: string, content: string) => writeFileSync(at, content))
				try {
					writer(path, proposed.text)
				} catch (error) {
					return fail('file-unwritable', `${args.file} cannot be written: ${(error as Error).message}`)
				}
			}
			const status = proposed.status === 'unchanged' ? 'unchanged' : write ? 'written' : 'proposed'
			return result(
				{ file: args.file, status, optIn: proposed.proposal.optIn, sections: proposed.proposal.sections },
				{ render: { text: () => initText(args.file, status, proposed.proposal) } },
			)
		},
	})
}

function renameCommand({ writeFile }: InstructionCommandOptions): cli.Command {
	return command({
		name: 'rename',
		description:
			'Rename what a section or an entry is named by in an opted-in agent instruction file, and rewrite every depends edge and mention that named it, in that file and, with `--also`, in each named other file, leaving every other character as written. For a section named by its heading anchor, give the new heading text, which the heading takes, or a bold ID such as `S1`, which is put in front of the text. For a bold ID, give the new bold ID. Writes each rewritten file in place. A file that does not opt in is not rewritten. A named other file that does not opt in is left as written. Fails when the file does not opt in, the address names nothing or more than one declaration, the new id is not valid for that declaration, or the new id would duplicate another id. When the rename is refused, no named file is written. A write that fails is restored, so no named file is left changed. An item of the key `from`, or of a key named with `--cites`, that names a declaration follows as a mention does. A seal that was valid and whose words the command rewrites is written again, and named; a broken one stays broken.',
		arguments: [
			{ name: 'file', description: 'The instruction file.', type: t.string() },
			{
				name: 'id',
				description:
					'The address of a section or an entry: an id, an id path such as `commit-discipline/references`, or a trailing part of one.',
				type: t.string(),
			},
			{ name: 'nextId', description: 'The new heading text, or the new bold ID.', type: t.string() },
		],
		options: {
			also: {
				description:
					'Another file whose depends edges and mentions that name the declaration should follow the rename. Repeat it for more files. A file that does not opt in is left as written.',
				type: t.array(t.string()).optional(),
			},
			cites: citesOption,
		},
		examples: [
			{
				command: "cyber-agentkit instruction rename AGENTS.md notes 'Implementation notes'",
				description: 'Reword the Notes heading and the edges that name it',
			},
			{
				command: 'cyber-agentkit instruction rename spec.md R4 R5 --also verdicts.md',
				description: 'Rename R4 to R5 in the spec and in the verdict file',
			},
		],
		async run(
			this: { format: Format },
			args: { file: string; id: string; nextId: string; also?: string[]; cites?: string[] },
		) {
			const { text, path } = readInstructionFile(args.file)
			const others = (args.also ?? []).map((file) => readInstructionFile(file))
			const renamed = renameInstructionIdAcross(
				text,
				path,
				args.id,
				args.nextId,
				others,
				realPath,
				args.cites,
				referencePlace,
			)
			refuseRepeated(renamed)
			refuseBrokenOverride(renamed, args.file)
			if (renamed.status === 'not-opted-in')
				return fail(
					'not-opted-in',
					`${args.file} does not opt in to the instruction language, so it has no ids to rename`,
				)
			if (renamed.status === 'not-found')
				return fail('section-not-found', `no section or entry of ${args.file} matches the address ${args.id}`)
			if (renamed.status === 'unlocated-edge' || renamed.status === 'broken-edge')
				return fail(renamed.status, stoppedAt(renamed))
			if (renamed.status === 'ambiguous')
				return fail(
					'section-ambiguous',
					`the address ${args.id} matches more than one section or entry of ${args.file}: ${renamed.paths.join(', ')}; use a longer id path${namespaceHint(renamed.paths)}`,
				)
			if (renamed.status === 'invalid-id')
				return fail('invalid-id', `${args.nextId} is not a valid id for the declaration ${args.id} names`)
			if (renamed.status === 'duplicate-id')
				return fail('duplicate-id', `${args.nextId} is already declared in ${args.file}`)
			warnUnclear(renamed, args.file)
			writeChange(writeFile, { path, text }, others, renamed)
			return result(
				{
					file: args.file,
					id: args.id,
					nextId: args.nextId,
					status: 'rewritten',
					others: renamed.others.map((other) => other.path),
					...resealedField(renamed),
				},
				{
					render: {
						text: () =>
							`${args.file}: renamed ${args.id} to ${args.nextId}${rewrittenLines(renamed.others)}${resealedLines(renamed)}\n`,
					},
				},
			)
		},
	})
}

function annotateCommand({ writeFile }: InstructionCommandOptions): cli.Command {
	return command({
		name: 'annotate',
		description:
			"Set one key of a declared section's or entry's annotation in an opted-in agent instruction file, or remove it with `--remove`, leaving all other text as written. Adds an annotation where the language places one when the declaration has none, with blank lines around it as `format` writes them. Writes the file in place. The key is `depends`, `plugin`, `seal`, `from`, or another tool's, such as `sdd.state`; an id is changed with `rename` or `delete`. Fails, and writes nothing, when the file does not opt in, the address names nothing or more than one declaration, the declaration holds the key more than once, the value would not read back as given, or no place for the annotation leaves the rest of the file meaning what it did. Does not check that the value names something; `instruction check` does.",
		arguments: [
			{ name: 'file', description: 'The instruction file.', type: t.string() },
			{
				name: 'id',
				description:
					'The address of a section or an entry: an id, an id path such as `commit-discipline/references`, or a trailing part of one.',
				type: t.string(),
			},
			{ name: 'key', description: 'The key to set, such as `depends` or `sdd.state`.', type: t.string() },
			{
				name: 'value',
				description: 'The value, its items separated by commas. It takes the place of the whole value the key has.',
				type: t.string().optional(),
			},
		],
		options: {
			remove: { description: 'Remove the key instead of setting it.', type: t.boolean().optional() },
		},
		examples: [
			{
				command: 'cyber-agentkit instruction annotate spec.md R4 sdd.state approved',
				description: 'Record the state of R4',
			},
			{
				command: "cyber-agentkit instruction annotate AGENTS.md commits depends 'style.md#tone, #branches'",
				description: 'Set what the section with id commits depends on',
			},
			{
				command: 'cyber-agentkit instruction annotate spec.md R4 sdd.from --remove',
				description: 'Remove a key from R4',
			},
		],
		run(this: { format: Format }, args: { file: string; id: string; key: string; value?: string; remove?: boolean }) {
			const items = splitItems(args.value ?? '')
			if (args.remove ? args.value !== undefined : items.length === 0)
				return fail('invalid-value', 'give the value to set, or `--remove` with no value')
			const { text, path } = readInstructionFile(args.file)
			const answer = annotateInstructionId(text, path, args.id, args.key, items)
			refuseRepeated(answer)
			if (answer.status === 'not-opted-in')
				return fail(
					'not-opted-in',
					`${args.file} does not opt in to the instruction language, so it has no annotation to change`,
				)
			if (answer.status === 'not-found')
				return fail('section-not-found', `no section or entry of ${args.file} matches the address ${args.id}`)
			if (answer.status === 'ambiguous')
				return fail(
					'section-ambiguous',
					`the address ${args.id} matches more than one section or entry of ${args.file}: ${answer.paths.join(', ')}; use a longer id path${namespaceHint(answer.paths)}`,
				)
			if (answer.status === 'invalid-key')
				return fail(
					'invalid-key',
					args.key === 'id'
						? 'an id is changed with `instruction rename` or `instruction delete`'
						: `${args.key} is not a key to set: use \`depends\`, or a tool name and a key name, such as \`sdd.state\``,
				)
			if (answer.status === 'repeated-key')
				return fail(
					'repeated-key',
					`${args.id} has ${args.key} more than once (line ${answer.lines.join(', ')}); keep one of them first`,
				)
			if (answer.status === 'invalid-value')
				return fail(
					'invalid-value',
					'the value would not read back as given: an item holds no quoted text, `;`, line break, or `--`',
				)
			if (answer.status === 'unplaceable')
				return fail(
					'unplaceable',
					`no place for the annotation of ${args.id} leaves the rest of ${args.file} meaning what it did; look for an unclosed code block or HTML in it`,
				)
			if (answer.status === 'rewritten') (writeFile ?? writeFileSync)(path, answer.text)
			const did = answer.status === 'unchanged' ? 'unchanged' : args.remove ? 'removed' : 'set'
			return result(
				{ file: args.file, id: args.id, key: args.key, items, status: did },
				{
					render: {
						text: () =>
							`${args.file}: ${did === 'unchanged' ? `${args.id} already ${args.remove ? 'has no' : 'has this'} ${args.key}, so nothing changed` : `${did} ${args.key} of ${args.id}`}\n`,
					},
				},
			)
		},
	})
}

function deleteCommand({ writeFile }: InstructionCommandOptions): cli.Command {
	return command({
		name: 'delete',
		description:
			'Delete a declared id in an opted-in agent instruction file so that address no longer names a section or an entry, leaving every other character as written. Writes the file in place. A file that does not opt in is not rewritten. With `--also`, fails when a depends edge or a mention of a named other file still names the declaration. Fails when the file does not opt in, the address names nothing or more than one declaration, or a depends edge of that file or of a named other file still names the declaration. A failed delete writes no file. An item of the key `from`, or of a key named with `--cites`, that names the declaration or goes through its id counts as a use too. With `--with-text`, removes the whole entry, or the section with everything under it and the comments that describe something there; it prints that text and writes nothing unless `--yes` is also given. It is refused while a use outside the removed text still names an id in it, and every such use is listed.',
		arguments: [
			{ name: 'file', description: 'The instruction file.', type: t.string() },
			{
				name: 'id',
				description:
					'The address of a section or an entry: an id, an id path such as `commit-discipline/references`, or a trailing part of one.',
				type: t.string(),
			},
		],
		options: {
			also: {
				description:
					'Another file whose depends edges and mentions that name the declaration are checked before the delete. Repeat it for more files. A file that does not opt in adds no dependent.',
				type: t.array(t.string()).optional(),
			},
			cites: citesOption,
			'with-text': {
				description:
					'Remove the whole entry, or the section with everything under it, not only the id. Without `--yes`, print the text and write nothing.',
				type: t.boolean().optional(),
			},
			yes: {
				description: 'With `--with-text`, write the file without the text. It does nothing without `--with-text`.',
				type: t.boolean().optional(),
			},
		},
		examples: [
			{
				command: 'cyber-agentkit instruction delete AGENTS.md notes',
				description: 'Delete the section id notes',
			},
			{
				command: 'cyber-agentkit instruction delete spec.md R4 --also verdicts.md',
				description: 'Delete R4 after checking verdicts.md for a depends edge or a mention that still names it',
			},
			{
				command: 'cyber-agentkit instruction delete --with-text spec.md R4 --also verdicts.md',
				description: 'Show the text of the entry R4 that would be removed; add --yes to remove it',
			},
		],
		async run(
			this: { format: Format },
			args: {
				file: string
				id: string
				also?: string[]
				cites?: string[]
				'with-text'?: boolean | undefined
				yes?: boolean | undefined
			},
		) {
			const { text, path } = readInstructionFile(args.file)
			const others = (args.also ?? []).map((file) => readInstructionFile(file))
			const remove = args['with-text'] === true ? deleteInstructionTextAcross : deleteInstructionIdAcross
			const deleted = remove(text, path, args.id, others, realPath, args.cites, referencePlace)
			refuseRepeated(deleted)
			if (deleted.status === 'not-opted-in')
				return fail(
					'not-opted-in',
					`${args.file} does not opt in to the instruction language, so it has no ids to delete`,
				)
			if (deleted.status === 'not-found')
				return fail('section-not-found', `no section or entry of ${args.file} matches the address ${args.id}`)
			if (deleted.status === 'ambiguous')
				return fail(
					'section-ambiguous',
					`the address ${args.id} matches more than one section or entry of ${args.file}: ${deleted.paths.join(', ')}; use a longer id path${namespaceHint(deleted.paths)}`,
				)
			if (deleted.status === 'unlocated-edge' || deleted.status === 'broken-edge')
				return fail(deleted.status, stoppedAt(deleted))
			if (deleted.status === 'changes-kept-text')
				return fail(
					'broken-edge',
					`removing ${args.id} with its text would change how the text that stays in ${args.file} reads, such as a list item that becomes part of a paragraph or a link that loses its definition, so no file was changed; edit the file by hand`,
				)
			if (deleted.status === 'invalid-id')
				return fail(
					'invalid-id',
					`${args.id} is named by its heading anchor, which cannot be deleted apart from the heading; or without it, an id under it would be invalid`,
				)
			if (deleted.status === 'duplicate-id')
				return fail(deleted.status, `without ${args.id}, an id under it would be a duplicate in ${args.file}`)
			if (deleted.status === 'has-dependents')
				return fail(
					'has-dependents',
					`${args.id} is still named: ${deleted.dependents.map((one) => `${one.file ?? args.file}:${one.line}: ${one.target}${inKey(one)}${one.override ? ` (override: ${one.override})` : ''}`).join(', ')}`,
				)
			warnUnclear(deleted, args.file)
			const removed = 'removed' in deleted ? deleted.removed : undefined
			if (removed !== undefined && args.yes !== true)
				return result(
					{ file: args.file, id: args.id, status: 'proposed', removed },
					{
						render: {
							text: () =>
								`${args.file}: ${args.id}: would remove this text; nothing written, run with --yes to remove it\n${removed}`,
						},
					},
				)
			writeChange(writeFile, { path, text }, [], { text: deleted.text, others: [] })
			return result(
				{ file: args.file, id: args.id, status: 'rewritten', ...(removed === undefined ? {} : { removed }) },
				{ render: { text: () => `${args.file}: deleted ${args.id}\n` } },
			)
		},
	})
}

function moveCommand({ writeFile }: InstructionCommandOptions): cli.Command {
	return command({
		name: 'move',
		description:
			'Move a declared section and the subsections under it under another parent of the same opted-in agent instruction file, or to the file root when `--to` is omitted. Rewrites every depends edge and mention that named a moved declaration to the new full id path, in that file and, with `--also`, in each named other file. Writes each rewritten file in place. A file that does not opt in is not rewritten. A named other file that does not opt in is left as written. Fails when the file does not opt in, an address names nothing or more than one section, the destination is the section itself or a subsection under it, or the move would duplicate an id under the new parent. When the move is refused, no named file is written. A write that fails is restored, so no named file is left changed. An item of the key `from`, or of a key named with `--cites`, that names a declaration follows as a mention does. A seal that was valid and whose words the command rewrites is written again, and named; a broken one stays broken.',
		arguments: [
			{ name: 'file', description: 'The instruction file.', type: t.string() },
			{
				name: 'id',
				description:
					'The address of the section to move: an id, an id path such as `commit-discipline/references`, or a trailing part of one.',
				type: t.string(),
			},
		],
		options: {
			to: {
				description: 'The address of the destination section. Omit to move the section to the file root.',
				type: t.string().optional(),
			},
			also: {
				description:
					'Another file whose depends edges and mentions that name a moved declaration should follow the move. Repeat it for more files. A file that does not opt in is left as written.',
				type: t.array(t.string()).optional(),
			},
			cites: citesOption,
		},
		examples: [
			{
				command: 'cyber-agentkit instruction move AGENTS.md references --to api',
				description: 'Move the references section under the section with id api',
			},
			{
				command: 'cyber-agentkit instruction move spec.md api --to setup --also verdicts.md',
				description: 'Move the section api under setup and rewrite the verdict file',
			},
		],
		async run(
			this: { format: Format },
			args: { file: string; id: string; to?: string; also?: string[]; cites?: string[] },
		) {
			const { text, path } = readInstructionFile(args.file)
			const others = (args.also ?? []).map((file) => readInstructionFile(file))
			const moved = moveInstructionSectionAcross(
				text,
				path,
				args.id,
				args.to,
				others,
				realPath,
				args.cites,
				referencePlace,
			)
			refuseRepeated(moved)
			refuseBrokenOverride(moved, args.file)
			if (moved.status === 'not-opted-in')
				return fail(
					'not-opted-in',
					`${args.file} does not opt in to the instruction language, so it has no sections to move`,
				)
			if (moved.status === 'not-found')
				return fail('section-not-found', `no section of ${args.file} matches the address ${args.id} or the destination`)
			if (moved.status === 'unlocated-edge' || moved.status === 'broken-edge')
				return fail(moved.status, stoppedAt(moved))
			if (moved.status === 'ambiguous')
				return fail(
					'section-ambiguous',
					`an address of ${args.file} matches more than one section: ${moved.paths.join(', ')}; use a longer id path${namespaceHint(moved.paths)}`,
				)
			if (moved.status === 'invalid-destination')
				return fail('invalid-destination', `the destination is the section ${args.id} itself or a subsection under it`)
			if (moved.status === 'invalid-id')
				return fail(
					'invalid-id',
					`${args.id} would have an invalid id there: only a section at the top of ${args.file} takes a namespace`,
				)
			if (moved.status === 'duplicate-id')
				return fail('duplicate-id', `moving ${args.id} would duplicate an id under the new parent of ${args.file}`)
			if (moved.status === 'invalid-level')
				return fail('invalid-level', `moving ${args.id} would write a heading level outside 1 to 6`)
			warnUnclear(moved, args.file)
			writeChange(writeFile, { path, text }, others, moved)
			const dest = args.to === undefined ? 'the file root' : args.to
			return result(
				{
					file: args.file,
					id: args.id,
					to: args.to ?? null,
					status: 'rewritten',
					others: moved.others.map((other) => other.path),
					...resealedField(moved),
				},
				{
					render: {
						text: () =>
							`${args.file}: moved ${args.id} to ${dest}${rewrittenLines(moved.others)}${resealedLines(moved)}\n`,
					},
				},
			)
		},
	})
}

function splitCommand({ writeFile }: InstructionCommandOptions): cli.Command {
	return command({
		name: 'split',
		description:
			"Split a declared section of an opted-in agent instruction file at a heading inside it, give the second part a new id, and rewrite every depends edge and mention that named the original section to the part `--edge` chooses, in that file and, with `--also`, in each named other file. A depends edge that named a declaration in the second part follows that declaration's new id path, with no `--edge`. Writes each rewritten file in place. A file that does not opt in is not rewritten. A named other file that does not opt in is left as written. Fails when the file does not opt in, an address names nothing or more than one section, the split point is not a heading inside the section, the new id is invalid or would duplicate a sibling, or a depends edge that named the original has no `--edge`. When the split is refused, no named file is written. A write that fails is restored, so no named file is left changed. An item of the key `from`, or of a key named with `--cites`, follows as a mention does, and one that names the original section needs `--edge` too. A seal that was valid and whose words the command rewrites is written again, and named; a broken one stays broken.",
		arguments: [
			{ name: 'file', description: 'The instruction file.', type: t.string() },
			{
				name: 'id',
				description:
					'The address of the section to split: an id, an id path such as `commit-discipline/references`, or a trailing part of one.',
				type: t.string(),
			},
		],
		options: {
			at: {
				description:
					'The split point: the heading text when that heading has no id and the text is unique in the section, or the heading address when it already has an id.',
				type: t.string(),
			},
			'next-id': {
				description: 'The id of the second section.',
				type: t.string(),
			},
			edge: {
				description:
					'A depends edge or a mention to remap, as `<dependent>=<part>` in the split file, or `<file>#<dependent>=<part>` in a file named with `--also`. `<dependent>` is the id of the section or entry that holds the edge, or its line, as `line:12`, and `<part>` is the original id or the new id. Repeat for each edge that named the original section. A `<file>` that is not named with `--also` is an error.',
				type: t.array(t.string()).optional(),
			},
			also: {
				description:
					'Another file whose depends edges and mentions that named the original section should follow the split. Repeat it for more files. A file that does not opt in is left as written.',
				type: t.array(t.string()).optional(),
			},
			cites: citesOption,
		},
		examples: [
			{
				command:
					'cyber-agentkit instruction split AGENTS.md setup --at Configure --next-id configure --edge notes=configure',
				description: 'Split setup at the Configure heading and point the notes edge at configure',
			},
			{
				command:
					'cyber-agentkit instruction split spec.md setup --at Configure --next-id configure --edge notes=configure --edge verdicts.md#verdict=configure --also verdicts.md',
				description: 'Split setup and rewrite the verdict file',
			},
		],
		async run(
			this: { format: Format },
			args: {
				file: string
				id: string
				at: string
				'next-id': string
				edge?: string[]
				also?: string[]
				cites?: string[]
			},
		) {
			const { text, path } = readInstructionFile(args.file)
			const alsoFiles = (args.also ?? []).map((file) => readInstructionFile(file))
			const edges: Record<string, string> = {}
			// A file has one set of parts, whatever name of it `--edge` or `--also` gives.
			const edgesOf = new Map([[realPath(path), edges]])
			const edgesIn = (file: string) => {
				const found = edgesOf.get(realPath(file)) ?? {}
				edgesOf.set(realPath(file), found)
				return found
			}
			for (const item of args.edge ?? []) {
				const cut = item.indexOf('=')
				if (cut <= 0 || cut === item.length - 1)
					return fail('bad-edge', `--edge ${item} is not <dependent>=<part>`, exitCodes.usage)
				const left = item.slice(0, cut)
				const part = item.slice(cut + 1)
				const hash = left.lastIndexOf('#')
				if (hash > 0) {
					const token = left.slice(0, hash)
					const dependent = left.slice(hash + 1)
					if (dependent.length === 0)
						return fail('bad-edge', `--edge ${item} is not <file>#<dependent>=<part>`, exitCodes.usage)
					const match = alsoFiles.find((file) => sameInstructionPath(file.path, token))
					if (match === undefined)
						return fail(
							'bad-edge',
							`--edge ${item} names ${token}, which is not a file named with --also`,
							exitCodes.usage,
						)
					edgesIn(match.path)[dependent] = part
					continue
				}
				edges[left] = part
			}
			const split = splitInstructionSectionAcross(
				text,
				path,
				args.id,
				{ at: args.at, nextId: args['next-id'], edges },
				alsoFiles.map((file) => ({ text: file.text, path: file.path, edges: edgesIn(file.path) })),
				realPath,
				args.cites,
				referencePlace,
			)
			refuseRepeated(split)
			refuseBrokenOverride(split, args.file)
			if (split.status === 'not-opted-in')
				return fail(
					'not-opted-in',
					`${args.file} does not opt in to the instruction language, so it has no sections to split`,
				)
			if (split.status === 'not-found')
				return fail('section-not-found', `no section of ${args.file} matches the address ${args.id}`)
			if (split.status === 'unlocated-edge' || split.status === 'broken-edge')
				return fail(split.status, stoppedAt(split))
			if (split.status === 'ambiguous')
				return fail(
					'section-ambiguous',
					`an address of ${args.file} matches more than one section: ${split.paths.join(', ')}; use a longer id path${namespaceHint(split.paths)}`,
				)
			if (split.status === 'invalid-split-point')
				return fail('invalid-split-point', `${args.at} is not a heading inside the section ${args.id} names`)
			if (split.status === 'invalid-id')
				return fail('invalid-id', `${args['next-id']} is not a valid id for the second section`)
			if (split.status === 'duplicate-id')
				return fail('duplicate-id', `${args['next-id']} is already declared in ${args.file}`)
			if (split.status === 'missing-edge')
				return fail(
					'missing-edge',
					`choose a part with --edge for each use of ${args.id}: ${split.uses.map((one) => `${one.file ?? args.file}:${one.line}: ${one.target}${inKey(one)}`).join(', ')}`,
				)
			if (split.status === 'invalid-level')
				return fail('invalid-level', `splitting ${args.id} would write a heading level outside 1 to 6`)
			warnUnclear(split, args.file)
			writeChange(writeFile, { path, text }, alsoFiles, split)
			return result(
				{
					file: args.file,
					id: args.id,
					at: args.at,
					nextId: args['next-id'],
					status: 'rewritten',
					others: split.others.map((other) => other.path),
					...resealedField(split),
				},
				{
					render: {
						text: () =>
							`${args.file}: split ${args.id} at ${args.at} into ${args['next-id']}${rewrittenLines(split.others)}${resealedLines(split)}\n`,
					},
				},
			)
		},
	})
}

function mergeCommand({ writeFile }: InstructionCommandOptions): cli.Command {
	return command({
		name: 'merge',
		description:
			'Merge two declared sections of the same parent in an opted-in agent instruction file: keep the first id, place the second section under the first, drop the second id, and rewrite every depends edge and mention that named the dropped section, or a declaration under it, so it names what remains, in that file and, with `--also`, in each named other file. Writes each rewritten file in place. A file that does not opt in is not rewritten. A named other file that does not opt in is left as written. Fails when the file does not opt in, an address names nothing or more than one section, the two sections do not share a parent, an address names the same section twice, or the merge would duplicate an id or write a heading level outside 1 to 6. When the merge is refused, no named file is written. A write that fails is restored, so no named file is left changed. An item of the key `from`, or of a key named with `--cites`, that names a declaration follows as a mention does. A seal that was valid and whose words the command rewrites is written again, and named; a broken one stays broken.',
		arguments: [
			{ name: 'file', description: 'The instruction file.', type: t.string() },
			{
				name: 'keep',
				description:
					'The address of the section to keep: an id, an id path such as `commit-discipline/references`, or a trailing part of one.',
				type: t.string(),
			},
			{
				name: 'from',
				description: 'The address of the section to merge into the kept section, named the same way.',
				type: t.string(),
			},
		],
		options: {
			also: {
				description:
					'Another file whose depends edges and mentions that named the dropped section, or a declaration under it, should follow the merge. Repeat it for more files. A file that does not opt in is left as written.',
				type: t.array(t.string()).optional(),
			},
			cites: citesOption,
		},
		examples: [
			{
				command: 'cyber-agentkit instruction merge AGENTS.md setup configure',
				description: 'Merge the configure section into the setup section',
			},
			{
				command: 'cyber-agentkit instruction merge spec.md setup configure --also verdicts.md',
				description: 'Merge configure into setup and rewrite the verdict file',
			},
		],
		async run(
			this: { format: Format },
			args: { file: string; keep: string; from: string; also?: string[]; cites?: string[] },
		) {
			const { text, path } = readInstructionFile(args.file)
			const others = (args.also ?? []).map((file) => readInstructionFile(file))
			const merged = mergeInstructionSectionAcross(
				text,
				path,
				args.keep,
				args.from,
				others,
				realPath,
				args.cites,
				referencePlace,
			)
			refuseRepeated(merged)
			refuseBrokenOverride(merged, args.file)
			if (merged.status === 'not-opted-in')
				return fail(
					'not-opted-in',
					`${args.file} does not opt in to the instruction language, so it has no sections to merge`,
				)
			if (merged.status === 'not-found')
				return fail('section-not-found', `no section of ${args.file} matches the address ${args.keep} or ${args.from}`)
			if (merged.status === 'unlocated-edge' || merged.status === 'broken-edge')
				return fail(merged.status, stoppedAt(merged))
			if (merged.status === 'ambiguous')
				return fail(
					'section-ambiguous',
					`an address of ${args.file} matches more than one section: ${merged.paths.join(', ')}; use a longer id path${namespaceHint(merged.paths)}`,
				)
			if (merged.status === 'invalid-merge')
				return fail(
					'invalid-merge',
					`the sections ${args.keep} and ${args.from} of ${args.file} cannot be merged: they must be two different sections of the same parent`,
				)
			if (merged.status === 'invalid-id')
				return fail(
					'invalid-id',
					`merging ${args.from} into ${args.keep} would leave an id in ${args.file} that is not valid there`,
				)
			if (merged.status === 'duplicate-id')
				return fail('duplicate-id', `merging ${args.from} into ${args.keep} would duplicate an id in ${args.file}`)
			if (merged.status === 'invalid-level')
				return fail(
					'invalid-level',
					`merging ${args.from} into ${args.keep} would write a heading level outside 1 to 6`,
				)
			warnUnclear(merged, args.file)
			writeChange(writeFile, { path, text }, others, merged)
			return result(
				{
					file: args.file,
					keep: args.keep,
					from: args.from,
					status: 'rewritten',
					others: merged.others.map((other) => other.path),
					...resealedField(merged),
				},
				{
					render: {
						text: () =>
							`${args.file}: merged ${args.from} into ${args.keep}${rewrittenLines(merged.others)}${resealedLines(merged)}\n`,
					},
				},
			)
		},
	})
}

function stateCommand(): cli.Command {
	return command({
		name: 'state',
		description:
			'Print the state of a section or a statement of an opted-in agent instruction file, and who or what it came from (the key `from`). A section with no state of its own takes that of the nearest section above it, and the answer says which; a bold ID stands for itself. The qualifiers of a statement are printed with it, each under the slot name its file declares. It only reads: it never sets a state, and changes no file.',
		arguments: [
			{ name: 'file', description: 'The instruction file.', type: t.string() },
			{ name: 'id', description: 'The address of a section or an entry.', type: t.string() },
		],
		examples: [
			{ command: 'cyber-agentkit instruction state AGENTS.md R2', description: 'Say where the state of R2 came from' },
		],
		run(this: { format: Format }, args: { file: string; id: string }) {
			const { text, path } = readInstructionFile(args.file)
			const found = findStatementState(text, path, args.id)
			refuseRepeated(found)
			if (found.status === 'not-opted-in')
				return fail('not-opted-in', `${args.file} does not opt in to the instruction language, so it has no states`)
			if (found.status === 'not-found')
				return fail('section-not-found', `no section or entry of ${args.file} matches the address ${args.id}`)
			if (found.status === 'ambiguous')
				return fail(
					'section-ambiguous',
					`the address ${args.id} matches more than one section or entry of ${args.file}: ${found.paths.join(', ')}; use a longer id path${namespaceHint(found.paths)}`,
				)
			const { kind, idPath, state, from, inheritedFrom, qualifiers } = found
			const beside = Object.entries(qualifiers ?? {})
				.map(([name, value]) => `, ${name} ${value}`)
				.join('')
			const above = inheritedFrom === undefined ? '' : ` (from the section ${inheritedFrom})`
			const said =
				state === undefined
					? 'no state'
					: `${state}${above}, ${from === undefined ? 'no source recorded' : `from ${from}`}`
			return result(
				{
					file: args.file,
					id: args.id,
					kind,
					idPath,
					state: state ?? null,
					from: from ?? null,
					inheritedFrom: inheritedFrom ?? null,
					...(qualifiers === undefined ? {} : { qualifiers }),
				},
				{ render: { text: () => `${args.file}: ${idPath}: ${said}${beside}\n` } },
			)
		},
	})
}

function sealCommand({ writeFile }: InstructionCommandOptions): cli.Command {
	return command({
		name: 'seal',
		description:
			"Seal a section whose state is `approved`, `decided`, or `accepted`, or a statement (a list item or paragraph with a bold ID) in any state: the `seal` is the fingerprint of the text covered now, which `check` compares. A statement's seal covers its state too. Without `--yes`, prints the covered text and what would be written, and writes nothing. With `--yes`, writes the file in place. On a settled state, writing or renewing a seal says the owner confirmed that text, so an agent passes `--yes` only on their answer; on any other state it records the text as last written and confirms nothing. `--from` sets `from` in the same write.",
		arguments: [
			{ name: 'file', description: 'The instruction file.', type: t.string() },
			{ name: 'id', description: 'The address of the section or the statement.', type: t.string() },
		],
		options: {
			yes: { description: 'Write the seal. Without it, the file is unchanged.', type: t.boolean().optional() },
			from: {
				description:
					'Who confirmed the text and when, or for an unsettled statement where it came from, to set as `from` in the same write.',
				type: t.string().optional(),
			},
			cover: {
				description:
					"The tool keys a statement's seal covers beside its state, qualifiers, and words, such as `sdd.grade`, separated by commas: the whole list. Without it, the seal keeps the names it has; an empty value drops them.",
				type: t.string().optional(),
			},
		},
		examples: [
			{
				command: 'cyber-agentkit instruction seal AGENTS.md testing',
				description: 'Show the text the state of Testing covers, and the seal it would take',
			},
			{
				command: "cyber-agentkit instruction seal --yes --from 'Ada 2026-12-24' AGENTS.md testing",
				description: 'Seal it, and record who confirmed the text',
			},
			{
				command: 'cyber-agentkit instruction seal --yes AGENTS.md R1',
				description: 'Seal the statement R1, to see a later change to its state or words',
			},
			{
				command: 'cyber-agentkit instruction seal --yes --cover sdd.grade AGENTS.md R1',
				description: 'Seal R1 with its `sdd.grade`, to see a later change to the grade too',
			},
		],
		run(
			this: { format: Format },
			args: { file: string; id: string; yes?: boolean | undefined; from?: string; cover?: string },
		) {
			const { text, path } = readInstructionFile(args.file)
			const cover = args.cover === undefined ? undefined : splitItems(args.cover).map(sealedKey)
			const bySection = sealInstructionSection(text, path, args.id, args.from)
			// A section's seal names no key, so with `--cover` a section is refused and never sealed without it.
			const byStatement =
				bySection.status === 'not-settled' || cover !== undefined
					? sealInstructionStatement(text, path, args.id, args.from, cover)
					: undefined
			if (cover !== undefined && byStatement?.status === 'not-a-statement' && bySection.status !== 'not-settled')
				return fail('not-a-statement', `${args.id} is a section, and only a statement's seal covers tool keys`)
			const sealed = byStatement === undefined || byStatement.status === 'not-a-statement' ? bySection : byStatement
			// Only a settled state makes a seal the owner's confirmation; a section is sealed in no other.
			const confirms =
				!(sealed === byStatement && 'seal' in byStatement) ||
				(byStatement.state !== undefined && settledStates.includes(byStatement.state))
			refuseRepeated(sealed)
			if (sealed.status === 'not-opted-in')
				return fail('not-opted-in', `${args.file} does not opt in to the instruction language, so it has no states`)
			if (sealed.status === 'not-found')
				return fail('section-not-found', `no section or entry of ${args.file} matches the address ${args.id}`)
			if (sealed.status === 'ambiguous')
				return fail(
					'section-ambiguous',
					`the address ${args.id} matches more than one section or entry of ${args.file}: ${sealed.paths.join(', ')}; use a longer id path${namespaceHint(sealed.paths)}`,
				)
			if (sealed.status === 'not-settled')
				return fail(
					'not-settled',
					`${args.id} is no section with the state approved, decided, or accepted, and no statement with a bold ID`,
				)
			if (sealed.status === 'repeated-key')
				return fail('repeated-key', `${args.id} has seal or from more than once; keep one of them first`)
			if (sealed.status === 'invalid-value') return fail('invalid-value', '`--from` cannot be written as given')
			if (sealed.status === 'not-a-tool-key')
				return fail('not-a-tool-key', `\`${sealed.key}\` is not a tool's key: write it as \`<tool>.<key>\``)
			if (sealed.status === 'key-not-held')
				return fail(
					'key-not-held',
					`${args.id} has no \`${sealed.key}\` to cover: write it on the statement first, or give the keys to cover with \`--cover\``,
				)
			if (sealed.status !== 'rewritten' && sealed.status !== 'unchanged')
				return fail('unplaceable', `no place for the seal of ${args.id} leaves ${args.file} meaning what it did`)
			const write = args.yes === true && sealed.status === 'rewritten'
			if (write) (writeFile ?? writeFileSync)(path, sealed.text)
			const status = sealed.status === 'unchanged' ? 'unchanged' : write ? 'written' : 'proposed'
			const { seal, covered, from = null } = sealed
			const stale = sealed.oldFrom
				? `\`from\` ${write ? 'still says' : 'would still say'} ${from === null ? 'nothing' : `\`${from}\``}, the record of the old text: give \`--from\` to say ${confirms ? 'who confirmed this one' : 'where this one came from'}`
				: undefined
			const said = {
				unchanged: `already sealed with ${seal}`,
				written: `sealed with ${seal}`,
				proposed: `would seal with ${seal}; nothing written, run with --yes ${confirms ? 'once the owner confirms this text' : 'to write it'}`,
			}[status]
			const lines = [
				`${args.file}: ${args.id}: ${said}`,
				`from: ${from ?? 'not recorded'}`,
				...(stale ? [stale] : []),
				'covered text:',
				covered,
			]
			return result(
				{ file: args.file, id: args.id, status, seal, from, covered, note: stale ?? null },
				{ render: { text: () => `${lines.join('\n')}\n` } },
			)
		},
	})
}

function findCommand(): cli.Command {
	return command({
		name: 'find',
		description:
			"Print the section or the entry of an opted-in agent instruction file that an address names: first its full id path (`id path:`, the namespace on the first id, as `plugin:parent/child`), then a blank line, then the file's own text of the section and the subsections under it, or of the entry (the paragraph's lines, or the whole list item). `--format json` gives `kind` (`section` or `entry`), `idPath`, `sectionId` (the bare id), `namespace` (null for the owner's own section and for an entry), and `range` beside `text`. The address is a section or entry id, or an id path (`parent/child`, `section/entry`) or its trailing part, matched as an edge matches it. In an always-loaded file an id may carry a plugin namespace (`plugin:id`), which the address may leave out when only one section matches. An address that equals a section's full id path names that section, even when other sections match it with the namespace left out (`delegation` names the owner's own section, not `plugin:delegation`). Fails when the file does not opt in, no section or entry matches the address, or it matches more than one section or entry and the address does not equal one section's full id path with every other match differing from it by namespace alone (for example the same id under different parents, or a top-level `b` beside `a/b` and the address `b`), in which case it lists each full id path.",
		arguments: [
			{ name: 'file', description: 'The instruction file.', type: t.string() },
			{
				name: 'id',
				description:
					'The address of a section or an entry: an id, an id path such as `commit-discipline/references`, or a trailing part of one.',
				type: t.string(),
			},
		],
		examples: [
			{
				command: 'cyber-agentkit instruction find AGENTS.md commits',
				description: 'Print the section with id commits',
			},
			{
				command: 'cyber-agentkit instruction find AGENTS.md skills/references',
				description: 'Print the references section under the section with id skills',
			},
		],
		async run(this: { format: Format }, args: { file: string; id: string }) {
			const { text, path } = readInstructionFile(args.file)
			const found = findInstructionSection(text, path, args.id)
			refuseRepeated(found)
			if (found.status === 'not-opted-in')
				return fail(
					'not-opted-in',
					`${args.file} does not opt in to the instruction language, so it has no sections with ids`,
				)
			if (found.status === 'not-found')
				return fail('section-not-found', `no section or entry of ${args.file} matches the address ${args.id}`)
			if (found.status === 'ambiguous')
				return fail(
					'section-ambiguous',
					`the address ${args.id} matches more than one section or entry of ${args.file}: ${found.paths.join(', ')}; use a longer id path${namespaceHint(found.paths)}`,
				)
			// The text starts with the section's full id path, which carries the plugin namespace, then a blank line.
			const header = `id path: ${found.idPath}\n\n`
			return result(
				{
					file: args.file,
					id: args.id,
					kind: found.kind,
					idPath: found.idPath,
					sectionId: found.id,
					namespace: found.namespace ?? null,
					heading: found.heading,
					range: found.range,
					text: found.text,
				},
				{ render: { text: () => `${header}${found.text}` } },
			)
		},
	})
}

function explainCommand({
	plugin,
	installedPlugins: installed = async () => (await installedPlugins('claude-code')).plugins,
}: InstructionCommandOptions): cli.Command {
	return command({
		name: 'explain',
		description:
			"Explain what the sections of an opted-in agent instruction file depend on: for each section with an id, and for the file's root, what its edges read directly (an edge that does not resolve is shown with the reason), what it reaches through other sections and files, the sections that depend on it, and what a change to it would make stale, for an edit that adds, removes, or changes no id, edge, link, router row, or heading: the sections whose reach includes it and, in a skill, the eval scopes whose hashed inputs cover its text, by part, and their cases, the cases whose own definition holds the file, the cases of each skill that holds the file's skill whose scope reads its text or whose own definition holds the file, and the cases whose rubrics follow a criteria list it holds. Where a list can hold more than an edit stales, it says so. For a file that is one layer of a named reference composed from more than one, whether it opts in is read from the composed reference, and the layers are named. For a file in a plugin's shared `references/` folder, list the scopes and cases of each skill of that plugin that read it. For a file in no skill, it says which skills that load it by a reference name or hold it in a case's own files are not searched. With `--case`, print instead everything the case's scope reads, each input named as `skill test` names it and marked [whole] or [root only], each edge it walked that did not resolve, and the case's own definition. With `--format json`, give the file's model, as the published schema defines it, beside the same facts. For a file of a skill, each section also lists the skill's criteria it holds, and `--case` lists the criteria the case names and where they sit. For a file in no skill, such as an AGENTS.md, each section also names the stored results of `instruction compare` a change to it would make stale. Compares nothing with the recorded results of `skill test`, and changes no file.",
		arguments: [
			{
				name: 'file',
				description: 'The instruction file, such as an AGENTS.md or a file of a skill.',
				type: t.string(),
			},
		],
		options: {
			section: {
				description:
					'Explain one section: an address as `instruction find` takes it, an id, an id path, or its trailing part. With `--case`, say whether the case reads it.',
				type: t.string().optional(),
			},
			case: {
				description:
					"An eval case of the skill the file belongs to, or of a skill that holds that skill: print everything the case's scope reads, as `skill test` hashes it, each input marked [whole] when read whole and [root only] when read at its root only (the text before its first ## heading and the text no ## or deeper section with an id owns; `--section` tells whether a section is read), then the case's own definition: its entry, rubrics, files folder, setup script, and stubs. When the file's own skill has no such case, or its evals cannot be read, a case of a skill that holds it answers.",
				type: t.string().optional(),
			},
		},
		examples: [
			{
				command: 'cyber-agentkit instruction explain skills/release-notes/SKILL.md',
				description: 'Show what each section depends on, and what a change to it would make stale',
			},
			{
				command: 'cyber-agentkit instruction explain AGENTS.md --section commits',
				description: 'Explain one section',
			},
			{
				command: 'cyber-agentkit instruction explain skills/release-notes/SKILL.md --case write-two',
				description: 'Show everything the scope of the case write-two reads',
			},
		],
		async run(
			this: { format: Format },
			args: { file: string; section?: string | undefined; case?: string | undefined },
		) {
			const { text, path } = readInstructionFile(args.file)
			// The file's skill and each skill above it that holds it, with the options a default run of `skill test` hashes
			// with, so the closure is the one that run hashes (R22).
			const layersFrom = (cwd: string) =>
				referenceLayers({ cwd, home: homedir(), platform: process.platform, env: process.env, plugin })
			const [own, ...enclosing] = await skillContexts(path, () => layersFrom(process.cwd()), installed)
			const shared = own ? undefined : await sharedContexts(path, () => layersFrom(process.cwd()), installed)
			const composed = await composedReference(path, own?.skill.folder, layersFrom)
			const explained = explainInstruction({
				file: args.file,
				path,
				text,
				section: args.section,
				case: args.case,
				skill: own?.skill,
				inputs: own?.inputs,
				sourcesOf: own?.sourcesOf,
				enclosing,
				shared,
				saved: own ? undefined : savedFor(path, homedir()),
				composed,
				assets: await instructionAssets(plugin),
			})
			if ('problem' in explained)
				return fail(
					explained.code,
					explained.paths
						? `${explained.problem}: ${explained.paths.join(', ')}; use a longer id path${namespaceHint(explained.paths)}`
						: explained.problem,
				)
			return result(explained, { render: { text: () => explainText(explained) } })
		},
	})
}

/** `instruction`: the commands `/instruction` runs without an agent. */
export function createInstructionCommand(options: InstructionCommandOptions = {}): cli.Command {
	const { plugin } = options
	return command({
		name: 'instruction',
		description:
			"Work with an always-loaded instruction, such as an AGENTS.md section: check a file for structural problems, put opted-in files in canonical form, opt a file in, print a section by id, say where a state came from, seal a section whose state is settled, read an opted-in file as a syntax tree, trace a declared id and the depends edges and mentions that name it, set or remove one annotation key of a declared id, rename a declared id and the depends edges that name it, delete a declared id or a whole entry or section, move a declared section, split a declared section, merge two declared sections, explain what each section depends on and what a change to it would make stale, compare two wordings of it on the same cases by running them, keep and check the history of a plugin section's wordings, judge each plugin section against it, enhance them to the plugin's newer wording, install an always-on instruction as a section of an instruction file or as a SessionStart hook, or list and uninstall what was installed.",
		commands: [
			compareCommand(options),
			checkCommand(plugin),
			formatCommand(options),
			initCommand(options),
			findCommand(),
			treeCommand(),
			traceCommand(),
			annotateCommand(options),
			stateCommand(),
			sealCommand(options),
			renameCommand(options),
			deleteCommand(options),
			moveCommand(options),
			splitCommand(options),
			mergeCommand(options),
			explainCommand(options),
			createHistoryCommand(),
			judgeCommand(),
			enhanceCommand(),
			...(options.version === undefined
				? []
				: [
						installCommand({ version: options.version }),
						uninstallCommand({ version: options.version }),
						listCommand({ version: options.version }),
					]),
			injectCommand(),
		],
	})
}

/** Where a cited use was found, to say after its target. */
function inKey({ key }: { key?: string | undefined }): string {
	return key === undefined ? '' : ` (in ${key})`
}

const citesOption = {
	description:
		'A key beside `from` whose items name ids, such as `sdd.from`: they are read in the file and in each file named with `--also`, and follow the command as mentions do. They are never dependencies. Repeat it for more keys.',
	type: t.array(t.string()).optional(),
}

/** Why a change stopped at an edge or a mention, and what the author does about it. */
function stoppedAt({ status, path, target, key }: InstructionUnlocatedEdge | InstructionBrokenEdge): string {
	const named = `${target}${inKey({ key })}`
	return status === 'unlocated-edge'
		? `${path} names ${named} in a way that could not be found as written, so no file was changed; write that target by itself, not in a range or with YAML escapes, and run the command again`
		: `${path} names ${named}, which would name nothing, or another section or entry, after the change, so no file was changed; write that target as a full id path and run the command again`
}

/** Fails for an override that would not stand over the same statements after a change of the file below it. */
function refuseBrokenOverride<Answer extends { status: string }>(
	answer: Answer,
	file: string,
): asserts answer is Exclude<Answer, { status: 'broken-override' }> {
	if (answer.status === 'broken-override' && 'path' in answer)
		fail(
			'broken-override',
			`${answer.path} is laid over ${file}, and after this change it would no longer replace, add, remove, or cite the same statements, so no file was changed; edit that override first, such as a \`remove\` range, an item of \`extends\` with a section, or a section with a \`merge\` marker, and run the command again`,
		)
}

const unclearLine = (path: string, file: string) =>
	`${path}: could not tell whether it is an override of ${file}, so it counts as none: neither lists the other, or its list leads to a file that was not named`

/** Warns of each named file that may be an override of the changed one, and was not changed as one. */
function warnUnclear({ unclear = [] }: { unclear?: string[] }, file: string): void {
	for (const path of unclear) process.stderr.write(`warning: override-unclear: ${unclearLine(path, file)}\n`)
}

/** Writes the files a change rewrote, or fails and puts back the ones it wrote. */
function writeChange(
	writeFile: InstructionCommandOptions['writeFile'],
	home: { path: string; text: string },
	named: readonly { path: string; text: string }[],
	changed: { text: string; others: readonly { path: string; text: string }[] },
): void {
	const unwritable = writeRewritten(writeFile ?? ((at, content) => writeFileSync(at, content)), [
		{ path: home.path, next: changed.text, previous: home.text },
		...changed.others.map((other) => ({
			path: other.path,
			next: other.text,
			previous: named.find((one) => one.path === other.path)?.text ?? other.text,
		})),
	])
	if (unwritable !== undefined) fail('file-unwritable', unwritable)
}

/** The seals a change wrote again, as a field of its result, left out when there are none. */
function resealedField({ resealed }: { resealed?: InstructionResealed[] }) {
	return resealed === undefined ? {} : { resealed }
}

/** A line for each seal a change wrote again. */
function resealedLines({ resealed = [] }: { resealed?: InstructionResealed[] }): string {
	return resealed.map(({ path, address, line }) => `\n${path}: renewed the seal of ${address} (line ${line})`).join('')
}

/** A line for each other file a change rewrote. */
function rewrittenLines(others: readonly { path: string }[]): string {
	return others.map(({ path }) => `\n${path}: rewritten`).join('')
}
