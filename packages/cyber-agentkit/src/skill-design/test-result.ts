import type { AttestationView } from './attestation.js'
import type { BaselineFileRecord } from './baseline-files.js'
import type { BaselineParts } from './baseline-reuse.js'
import { bareName } from './beside-skills.js'
import type { ModelScore } from './eval-report.js'
import type { AgreementSet } from './judge-agreement.js'
import { caseRanOn, sameModel } from './model-entries.js'
import { addArmCost, armCost, type CaseCost, type RunUsage } from './run-cost.js'
import type { RunParts } from './run-reuse.js'
import { recognizeSandboxFault } from './sandbox-faults.js'
import type { Selection } from './stale-cases.js'
import { armRuns, baselineRunsLeft, caseArms, type PlannedCase, type TestPlan } from './test-plan.js'
import type { RoundsRun } from './test-rounds.js'
import { recognizeUsageLimit } from './usage-limits.js'
import { rateTest, type VersionComparison, verdictLevel, versionVerdicts } from './version-verdict.js'

/**
 * `known-failure` is a case or criterion marked known to fail (#329) whose runs are below the threshold: no pass, and no
 * failure either.
 */
export type Status = 'pass' | 'fail' | 'not-tested' | 'not-run' | 'known-failure'

/**
 * A mark of a known failure (#329) as the run judged it, at the same threshold as a pass: `known-failure` below it,
 * `fixed` at or above it, so the mark is out of date. A mark on a case or criterion that did not run is left out.
 * `criterion` is left out for a trigger case.
 */
export type KnownFailure = {
	case: string
	criterion?: string
	reason: string
	status: 'known-failure' | 'fixed'
	passed: number
	ran: number
}

export type TriggerResult = {
	case: string
	prompt: string
	expect: 'fire' | 'skip'
	fired: number
	ran: number
	status: Status
	/**
	 * For a case with `beside` skills (#803): the runs each one took, by the name its saved copy gives, 0 when it took
	 * none. A run whose first skill call named it is one it took.
	 */
	beside?: Record<string, number>
}
/** `from` is set on a failed run a test with more runs kept from a saved result (#923): that result's `at`. */
export type Failure = { case: string; run: number; output: string; from?: string }
export type CriterionResult = {
	id: string
	status: Status
	reason?: string
	passed?: number
	ran?: number
	baseline?: { passed: number; ran: number }
	/** Set when every case that tests it is a regression guard (R160): a pass without the skill too is expected. */
	guard?: true
	failures?: Failure[]
	/**
	 * In an expected result only (R182): when the entries of the cases that test it were recorded at different times, the
	 * oldest of them.
	 */
	recorded?: string
	/** In an expected result only (R183): set when an entry of a case that tests it was carried forward, not run. */
	carried?: true
}
/** One criterion's result in one outcome case's runs, which the case's expected entry keeps (R181). */
export type CaseCriterion = {
	status: Status
	/** Left out in an entry carried over from a version 1 expected result, which summed counts over its cases. */
	passed?: number
	ran?: number
	baseline?: { passed: number; ran: number }
}
/** Why an expected entry was carried forward to the current inputs without a run (R183), and when. */
export type Carried = { reason: string; at: string }
/**
 * A case's status, with how many of its runs went right; results saved before the counts were recorded lack them.
 * `sandboxFailed` counts its runs with the skill that were sandbox failures (R154), left out when none was.
 */
export type CaseStatus = {
	case: string
	status: Status
	passed?: number
	ran?: number
	sandboxFailed?: number
	/**
	 * Set on a regression guard (R160), an outcome case expected to pass without the skill too. With the baseline run,
	 * `baseline` counts its baseline runs in which every criterion it tests passed.
	 */
	guard?: true
	baseline?: { passed: number; ran: number }
	/** Set when the case named its own model (R161): the portable tier or pinned ID its runs used, instead of the result's `model`. */
	model?: string
	/**
	 * The model ID its runs ran on, as the harness reported it (#567), when that is not the result's `actualModel`, as
	 * for a case that names its own model.
	 */
	actualModel?: string
	/** In an expected result only: the harness the entry's runs drove (#575). */
	harness?: string
	/** For an outcome case that ran: each criterion it tests, as its runs decided it (R181). */
	criteria?: Record<string, CaseCriterion>
	/**
	 * What its runs cost, per arm, counting a run stopped at the cost cap at the cost it reached (#394). A reused
	 * baseline (#551) keeps the cost it was recorded at.
	 */
	cost?: CaseCost
	/**
	 * Set when the case reused the baseline runs of its expected entry instead of running them (#551): that result's `at`,
	 * how many runs it reused, and how many it `added` to reach the plan's run count (#568), left out when none.
	 */
	baselineReused?: { at: string; runs: number; added?: number }
	/** Set when the case kept saved runs with the skill and made only the rest (#923): the result, and both counts. */
	runsReused?: { at: string; runs: number; added: number }
	/** How many baseline runs its baseline counts are over (#568), left out when it has none. */
	baselineRuns?: number
	/** In an expected result only: when the case's entry was recorded (R181). */
	at?: string
	/** In an expected result only: set when the case's entry was carried forward without a run (R183). */
	carried?: Carried
}
/** One point of a case's pass rate: the result it comes from (its `at`), and how many runs went right of how many ran. */
export type RatePoint = { at: string; passed: number; ran: number }
/** A case whose pass rate moved; `inconclusive` when no two of its rates differ by more than chance can explain (#906). */
export type MovedCase = { case: string; rates: RatePoint[]; inconclusive?: true }
/** One thing a run tried that its containment refused, with the run that tried it. */
export type Blocked = {
	case: string
	arm: 'skill' | 'baseline'
	run: number
	what: 'read' | 'write' | 'network'
	target: string
}
/** A path outside the run's folders that a shell command of a folder-only run named and changed (#302). */
export type WroteOutside = {
	case: string
	arm: 'skill' | 'baseline'
	run: number
	target: string
}
/** A run the test sandbox broke (R154): `fault` names the known error (`sandbox-faults.ts`), `text` is its text. */
export type SandboxFailure = {
	case: string
	arm: 'skill' | 'baseline'
	run: number
	fault: string
	text: string
}

/**
 * A case or run left out of the pass rates (#327). `kind` is `skipped` for a case the test plan left out before running
 * (an outside effect, a `--case` filter, scripts not trusted to run) and `failed` for a run that started and errored,
 * such as the model being unavailable or a setup script failing. Results saved before it was recorded lack it; read it
 * with `notRunKind`.
 */
export type NotRun = { case: string; reason: string; kind?: 'skipped' | 'failed' }

/**
 * Whether a not-run entry was a planned skip or a harness failure (#327). An entry saved before `kind` was recorded is a
 * failure when its case names a run, as `two-prs (with-skill, run 2)`, the way only a run that errored was ever named.
 */
export function notRunKind(entry: NotRun): 'skipped' | 'failed' {
	return entry.kind ?? (/ \([^()]*, run \d+\)$/.test(entry.case) ? 'failed' : 'skipped')
}

/** A not-run entry's line in a text report (#327): `skipped:` for a planned skip, `failed to run:` for a harness failure. */
export function notRunLine(entry: NotRun): string {
	return `${notRunKind(entry) === 'skipped' ? 'skipped' : 'failed to run'}: ${entry.case} — ${entry.reason}`
}

/**
 * A criterion that passed with the skill and, at the threshold, without it in each of `cases` (R196, #464): outcome cases
 * not marked as guards, judged case by case, so an easy case does not hide behind a harder one that tests it too.
 */
export type BaselinePass = { criterion: string; cases: string[] }

/**
 * The criteria each non-guard outcome case passed both with the skill and, at the threshold, without it (R196, #464), from
 * the cases' own per-criterion counts, grouped by criterion in the order of `criteria`. The threshold is set for `runs`
 * runs, so counts over more runs than that, a reused baseline recorded at a higher run count (#568), are judged by
 * their pass rate against the threshold's share of the runs.
 */
export function baselinePasses(
	cases: CaseStatus[],
	criteria: string[],
	threshold: number,
	runs?: number,
): BaselinePass[] {
	const found = new Map<string, string[]>()
	for (const item of cases) {
		if (item.guard || !item.criteria) continue
		for (const [id, decided] of Object.entries(item.criteria)) {
			const base = decided.baseline
			if (decided.status !== 'pass' || !base?.ran) continue
			const atThreshold =
				runs && base.ran > runs
					? base.passed * runs >= threshold * base.ran
					: base.passed >= Math.min(threshold, base.ran)
			if (!atThreshold) continue
			found.set(id, [...(found.get(id) ?? []), item.case])
		}
	}
	const order = (id: string) => (criteria.includes(id) ? criteria.indexOf(id) : criteria.length)
	return [...found].sort(([a], [b]) => order(a) - order(b)).map(([criterion, ids]) => ({ criterion, cases: ids }))
}

/** One run of a case in one arm: what a result has left when it is incomplete (R162). */
export type RunSlot = { case: string; arm: 'skill' | 'baseline'; run: number }

/**
 * Set when the account's usage limit ended the test before every run finished (R162): the limit's message, when it
 * resets when the message says, and each run left, both those the limit ended and those it never started.
 */
export type Incomplete = {
	reason: 'limit reached'
	text: string
	resets?: string
	left: RunSlot[]
	/** Set by `skill test` on a result it can resume (R163): what the skill and plan were, so a change refuses it. */
	fingerprint?: string
	/** The rounds the stopped test ran in, which a resume takes up (R163); absent in an older result. */
	rounds?: string[][]
	/** The options the run was made with, which a resume uses again. */
	options?: ResumeOptions
	/** The file beside this result holding the runs it finished, which a resume merges with its own. */
	runs?: string
	/**
	 * Which baseline runs each case reused, by case ID, as the test planned them (#620). The expected entries the test
	 * wrote for the cases it finished would otherwise make a resume plan them as reusing their own fresh baseline.
	 */
	reuse?: Record<string, ReuseSnapshot>
}

/** What a plan decided about a case's saved baseline runs: the fields of a planned case that say so (#620). */
export type ReuseSnapshot = Pick<
	PlannedCase,
	'baselineFrom' | 'baselineRerun' | 'baselineRegrade' | 'reused' | 'runsRerun'
>

/** The options of a test that a resume of it runs with again (R163). */
export type ResumeOptions = {
	/** The other version the test compares with (#907): its folder's path, or its commit. */
	compare?: string
	harness: string
	backend: string
	cases?: string[]
	model?: string
	judge?: string
	/** Set when the test ran with `--no-judge` (#357); a resume runs without a judge again. */
	noJudge?: true
	baseline?: string
	trustScripts?: true
	/** Set when the test ran with `--sequential` (#484); a resume runs one at a time again. */
	sequential?: true
	/** The sandbox template given with `--sandbox` (#302); a resume runs with it again. */
	sandbox?: string
	/** The run count given with `--runs` (#536); a resume runs with it again. */
	runs?: number
	/** Set when the test ran with `--no-baseline` (#551); a resume runs without a baseline again. */
	noBaseline?: true
	/** Set when the test ran with `--keep-going` (#793); a resume keeps going too. */
	keepGoing?: true
}

/** The saved result of `skill test`, the shape every Verification implementation writes (`test.md`). */
/**
 * What a run's inputs hashed to (R178, R180): each scope's, by its name (`trigger`, `root`, or an instructions file's),
 * and each case's own definition, by case ID. Results saved before scopes were derived (#369) lack `scopeOf` and
 * `inputs`.
 */
export type InputHashes = {
	scopes: Record<string, string>
	cases: Record<string, string>
	/**
	 * Each case's definition without how it is graded (#565), by case ID: only what a run of the case sees, its prompt,
	 * files, setup, and stubs. A baseline key takes it, so an edit to a check or a rubric does not void the baseline.
	 */
	caseRuns?: Record<string, string>
	/**
	 * What each case's runs with the skill depend on, each part hashed, by case ID (#923): a later test with more runs
	 * keeps the saved ones only while every part is the same.
	 */
	runRecords?: Record<string, RunParts>
	/** The scope of each case, by case ID. */
	scopeOf?: Record<string, string>
	/** Each scope's inputs, each by name to its hash, so a report names the one that changed (R177). */
	inputs?: Record<string, Record<string, string>>
	/** The scopes whose inputs were taken by edges (R181, R224 to R227), by scope; a scope left out was taken by the headings its text names. */
	bases?: Record<string, 'edges'>
	/**
	 * For a scope taken by edges, a hash of the text of the skill's files that lies outside its inputs (R229), by scope,
	 * so a later run tells a case fresh because an edit lay outside its inputs from one with nothing changed. A scope
	 * taken by headings has one only when a file it reads declares a short key, of those declarations (R257).
	 */
	outside?: Record<string, string>
	/**
	 * The state marks in the text each scope covers, by scope, then by where each lies (D14). The input hashes leave the
	 * marks out; a scope with none is left out.
	 */
	states?: Record<string, Record<string, string>>
	/** The edges of an opted-in skill that did not resolve (R227), one line each, for the report. */
	unresolvedEdges?: string[]
	/** What a run depends on that selects no case, to be reported when it changes (R179). */
	reported?: Reported
	/**
	 * Each outcome case's baseline key (#551), by case ID: what its runs without the skill depend on, hashed. An expected
	 * entry records it beside its baseline counts, and a later run reuses them while the key is the same.
	 */
	baselines?: Record<string, string>
	/** The hash of each part of each outcome case's baseline key (#562), by case ID, so a later run names the part that changed. */
	baselineParts?: Record<string, BaselineParts>
	/** The hash of each other skill each outcome case's baseline called (#566) or opened (#830), by case ID, then by skill name. */
	baselineSkills?: Record<string, Record<string, string>>
	/**
	 * What each outcome case's baseline key covers of the plugin's own files (#869), by case ID: the paths its runs
	 * opened (`*` for every file), and the hash of each file that counts, by path. Left out for a key that covers the
	 * plugin as a whole, as one recorded before opened files were does.
	 */
	baselineFiles?: Record<string, BaselineFileRecord>
	/**
	 * The hash of each criterion's checks in each outcome case, by case ID then criterion (#565): how its baseline runs
	 * are graded, which the baseline key leaves out, so a later run grades the saved runs again when only it changed.
	 */
	baselineGrading?: Record<string, Record<string, string>>
}

/**
 * What a run depends on that is no input of any scope (R179): the hash of the skill's built scripts, the harness, and
 * the Verification implementation. A change to one makes no case stale; the report lists it. The model is R161's.
 */
export type Reported = { scripts?: string; harness?: string; verification?: string }

export type TestResult = {
	version: 1
	skill: string
	/** The skill's absolute folder when the result was saved; older results lack it. */
	folder?: string
	at: string
	verification: string
	/**
	 * Which sandbox did not run (#302): `none` when shell commands, setup scripts, and `script` checks all ran without one,
	 * as the `folder-only` template has it; `shell-only` when only shell commands ran in one, `scripts-only` when only
	 * scripts did. Left out when both sandboxes ran.
	 */
	sandbox?: 'none' | 'shell-only' | 'scripts-only'
	/** What reached every run from the user's own setup, in words (#278); left out when nothing did. */
	leaks?: string
	/** In a result whose shell commands ran without a sandbox, each path outside a run's folders that one changed (#302). */
	wroteOutside?: WroteOutside[]
	/**
	 * The model the cases ran on unless one names its own (R161): the portable tier (`mid` when none was named), a
	 * versioned model ID when one was pinned, or `default` when the harness picked it. Never a harness family alias.
	 * Results saved before it was recorded lack it, and their model is unknown.
	 */
	model?: string
	/**
	 * The model ID the runs ran on, as the harness reported it (#567): what `model` stood for when they ran, such as
	 * `claude-sonnet-5-5` for `sonnet`. A case whose runs ran on another records its own. Left out when no run reported
	 * one; `modelRecordedBy` then says the model is recorded by the name passed.
	 */
	actualModel?: string
	/** Set when runs ran and the harness reported no model they ran on (#567): the model is recorded by the name passed. */
	modelRecordedBy?: 'name'
	/**
	 * The model that graded the `judge` checks (#357): the portable tier (`mid` when none was named), a versioned ID
	 * when one was pinned, or `default` when the harness picked it. Never a harness family alias. Left out when none
	 * ran: the test ran with `--no-judge`, no case that ran has one, or the result was saved before it was recorded.
	 */
	judge?: string
	/**
	 * How often the judge agreed with the replies a person labeled in `evals/labels.yaml`, per criterion (#495); left out
	 * when there were no labels, no judge ran, or none could be graded.
	 */
	agreement?: AgreementSet
	runs: number
	threshold: number
	/** Set when `--runs` replaced the skill's run count (#536): the runs and threshold its evals configure. */
	configured?: { runs: number; threshold: number }
	baseline: string
	/** Set when the test ran with `--no-baseline` (#551): only the arm with the skill ran, so nothing has a baseline. */
	noBaseline?: true
	/**
	 * The cases that reused their expected entry's baseline runs instead of running them (#551), each with the `at` of the
	 * result those runs come from. Left out when none did.
	 */
	baselineReused?: { case: string; from: string; runs: number; added?: number }[]
	/**
	 * The cases that kept saved runs with the skill and made only the rest (#923), each with the `at` of the result they
	 * come from. Left out when none did.
	 */
	runsReused?: { case: string; from: string; runs: number; added: number }[]
	/** The cases asked for more runs than they have saved that ran them all again (#923), each with why. */
	runsRerun?: { case: string; reason: string }[]
	/**
	 * The cases whose expected entry held baseline runs that this test ran again instead of reusing (#562), each with
	 * why, such as the parts of its baseline key that changed. Left out when none did.
	 */
	baselineRerun?: { case: string; reason: string }[]
	/**
	 * The cases whose reused baseline runs were graded again because only how they are graded changed (#565), each with
	 * the criteria graded again, how many saved runs, and the `at` of the result the runs come from. Left out when none were.
	 */
	baselineRegraded?: { case: string; criteria: string[]; runs: number; from: string }[]
	/**
	 * The skills the Skill calls of each outcome case's baseline runs named (#566), by case ID, sorted, so its baseline
	 * key can cover those skills' folders. Left out when no baseline run called one.
	 */
	baselineCalls?: Record<string, string[]>
	/**
	 * The plugin's skills whose files each outcome case's baseline runs opened by path (#830), by case ID, each by its
	 * folder from the plugin root, sorted; empty when they opened none. A case is left out when it cannot be told, as when
	 * a run recorded no tool calls or searched the whole plugin, and its baseline key then covers every skill.
	 */
	baselineOpened?: Record<string, string[]>
	/**
	 * The other paths of the plugin each outcome case's baseline runs opened (#869), by case ID, each from the plugin
	 * root, in lower case and sorted. A case is left out when it cannot be told, and its baseline key then covers every
	 * file of the plugin.
	 */
	baselineOpenedFiles?: Record<string, string[]>
	trigger: TriggerResult[]
	criteria: CriterionResult[]
	cases: CaseStatus[]
	/** Each mark of a known failure the run judged (#329); left out when there is none. */
	knownFailures?: KnownFailure[]
	/**
	 * Each criterion the run without the skill also passed at the threshold, in a case that is not a guard (R196, #464), with
	 * those cases. A warning, never a failure: the cases do not show what the skill adds. Left out when there is none.
	 */
	baselinePasses?: BaselinePass[]
	/**
	 * Set when only the named cases ran (R176): the result covers them alone and is compared for them alone; accepting it
	 * writes their expected entries only.
	 */
	partial?: { cases: string[] }
	/** Report only: cases the lighter-category sample left out, over the run or cost limit (#640, #877). */
	overLimit?: { case: string; reason: string }[]
	/**
	 * Report only: the score and cases of each model that ran a case of this skill, when two ran the same one (#575).
	 * Each stands on its own; there is no result across them.
	 */
	models?: ModelScore[]
	/** Report only: why the command exits 1 (#877). */
	exitReasons?: string[]
	/**
	 * What the run's inputs hashed to (R178, R180): each scope's, and each case's own definition, by case ID. An expected
	 * entry records its case's and its scope's. Results saved before it was recorded lack it.
	 */
	inputs?: InputHashes
	notRun: NotRun[]
	/** What the runs' containment refused (R107): a read or write outside the run's folder, or a host the case does not list. */
	blocked?: Blocked[]
	/** The runs, in either arm, that the test sandbox broke (R154); they count toward no pass rate. Left out when none was. */
	sandboxFailures?: SandboxFailure[]
	/**
	 * Set when the test ran the stale cases only (R177), as it does with no case named: each scope with a stale case,
	 * which cases, and the input that changed, and how many cases were current.
	 */
	selected?: Selection
	/** Set when the usage limit stopped the test before every run finished (R162); a case with a run at the limit gets no expected entry. */
	incomplete?: Incomplete
	/** Set on a result a resume made (R163): the `at` of the incomplete result whose runs it holds. */
	resumedFrom?: string
	changed?: { case: string; from: Status; to: Status }[]
	/**
	 * The cases whose model differs from the one they ran on in the result `changed` compares with (R161), so a change
	 * is not read as the skill's alone. `unknown` names the model of a result saved before it was recorded.
	 */
	modelChanged?: { case: string; from: string; to: string }[]
	/** Which result `changed` compares with: the skill's expected result, else the previous saved one. */
	comparedWith?: 'expected' | 'previous'
	/**
	 * The expected entries of this run's cases that `changed` compared with and that were carried forward, not run
	 * (R183), each with why.
	 */
	comparedCarried?: { case: string; reason: string }[]
	/** The cases whose pass rate moved across the kept accepted results and this run, each with its rate in each, oldest first. */
	moved?: MovedCase[]
	/**
	 * What this run says of the skill against the version `comparedWith` holds (#906): each case both ran on the same
	 * model, and the verdict for each model. Left out when no case can be compared; older results lack it.
	 */
	comparison?: VersionComparison
	/** Set when there is neither an expected nor a previous result to compare with. */
	noPrevious?: true
	/**
	 * In a `test` report only (R80): the cases whose expected entries this run wrote, grouped by why: `accept` when the
	 * author asked, `pass` for cases that had no entry and passed, `no-worse` for stale cases whose entry the run replaced
	 * because it passed and was no worse on every criterion (#458).
	 */
	expectedWritten?: { by: 'accept' | 'pass' | 'no-worse'; cases: string[] }[]
	/**
	 * In a `test` report only (#322, R80): the cases that ran with no expected entry and got none, each with why: it
	 * failed, was not run or not tested, or is known to fail.
	 */
	notSavedAsExpected?: { case: string; reason: string; hasEntry?: true; otherModel?: true }[]
	/** In a `test` report only (R154): the cases whose entries were held back because their runs had sandbox failures. */
	expectedHeld?: string[]
	cost?: number
	/** How long the run took, in milliseconds; results saved before it was recorded lack it. */
	durationMs?: number
	/** How many runs it planned; results saved before it was recorded lack it, and their count is unknown. */
	totalRuns?: number
	/** The file beside this result, in the same folder, holding the reply of every run (R138); older results lack it. */
	replies?: string
	/** promptfoo's own ID for the run, for `promptfoo view` and `promptfoo show eval <id>`. */
	evalId?: string
	/** In place of `evalId` when the test made several promptfoo runs, one per round. */
	evalIds?: string[]
	/** How the test's rounds went (R246), when it had more than one or left some out. */
	rounds?: RoundsRun
	/**
	 * In `evals/expected.json`: the passes the author attested from the skill's real use, not from a run (#323). They decide
	 * no `changed` or `moved`. In a `test` report, each is marked `stale` when the skill changed since it was recorded.
	 */
	attested?: AttestationView[]
}

/** One run's record in the replies file beside a saved result (R138). */
export type Reply = {
	case: string
	/** `with-skill` or `baseline` for `skill test`; the wording's label (`A` or `B`) for `instruction compare`. */
	arm: string
	/** 1-based. */
	run: number
	/** `not checked` for an outcome run that had no criterion to check (#555): it is neither a pass nor a fail. */
	outcome: 'pass' | 'fail' | 'fired' | 'not fired' | 'not run' | 'sandbox failure' | 'limit reached' | 'not checked'
	/**
	 * For a run that did not run: its short reason, and the full error promptfoo gave. For a sandbox failure: the
	 * fault's text. For a run that reached the usage limit: the limit's message.
	 */
	reason?: string
	error?: string
	/** The model's whole reply. */
	reply: string
	/** The run's tool calls in order (#497); absent when the harness does not report them. */
	toolCalls?: { name: string; input: unknown; error?: true }[]
	/** Each criterion the run decided, with why it failed when it did. */
	criteria?: Record<string, { pass: boolean; detail?: string }>
}

/** The fields of one promptfoo `results.results[]` entry that `skill test` reads. */
export type Row = {
	provider?: { label?: string }
	testCase?: { description?: string; vars?: { kind?: string; __run?: string } }
	repeatIndex?: number
	success?: boolean
	error?: string | null
	cost?: number
	/** How long the run took, in milliseconds (#496). */
	latencyMs?: number
	response?: {
		output?: unknown
		/** The tokens the run used, as promptfoo reports them (#496). */
		tokenUsage?: { prompt?: number; completion?: number }
		error?: string
		metadata?: {
			skipped?: boolean
			fired?: boolean
			checks?: Record<string, { pass: boolean; detail?: string }>
			blocked?: { what: Blocked['what']; target: string }[]
			wroteOutside?: string[]
			/**
			 * The skill each Skill call of the run named, in order (#566). The provider lists names; a call promptfoo's own
			 * provider left as an object (`{ name, input }`, #579) is read by its name.
			 */
			skillCalls?: unknown[]
			/** The skill folders a baseline run opened by path (#830), from the plugin root; left out when it cannot be told. */
			openedSkills?: string[]
			/** The other paths of the plugin copy a baseline run opened (#869). */
			openedFiles?: string[]
			/** The model ID the run ran on, as the harness reports it (#567); left out when it reports none. */
			actualModel?: string
			sandboxFault?: { fault: string; text: string }
			/** The usage limit ended the run, or it found the limit reached and never started (R162). */
			limitReached?: { text: string; resets?: string; started?: boolean }
			/** The case's setup script failed before the model started (R156): its output. */
			setupFailed?: { text: string }
			toolCalls?: { name: string; input: unknown; error?: true }[]
		}
	}
	gradingResult?: {
		componentResults?: { pass: boolean; reason?: string; assertion?: { metric?: string; type?: string } }[]
	}
}

/** Wrappers the Agent SDK provider puts around the reason a run failed. */
const errorWrappers = [
	/^Error calling Claude Agent SDK:\s*/i,
	/^Error:\s*/,
	/^Claude Code returned an error result:\s*/i,
]

/**
 * The reason a run errored, in one short line (R137): the first line, without the wrappers promptfoo's Agent SDK
 * provider adds, cut at 160 characters. `Error calling Claude Agent SDK: Error: Claude Code returned an error
 * result: Not logged in` becomes `Not logged in`.
 */
export function shortReason(error: string): string {
	let line = (error.split('\n').find((text) => text.trim() !== '') ?? '').trim()
	for (let again = true; again; ) {
		again = false
		for (const wrapper of errorWrappers)
			if (wrapper.test(line)) {
				line = line.replace(wrapper, '')
				again = true
			}
	}
	if (!line) return 'no reason given'
	return line.length > 160 ? `${line.slice(0, 159)}…` : line
}

/** A run that errored or hit a limit: never a pass (R32). Assertion failures are not errors. */
function runError(row: Row): string | undefined {
	if (row.response?.error) return row.response.error
	if (row.response === undefined) return row.error ?? 'no response'
	return undefined
}

/** The known sandbox fault a run hit (R154): recorded from its tool output by the provider, or found in its error. */
function sandboxFaultOf(row: Row): { fault: string; text: string } | undefined {
	const recorded = row.response?.metadata?.sandboxFault
	if (recorded) return recorded
	const error = runError(row)
	return error ? recognizeSandboxFault(error) : undefined
}

/** What a run cost, in dollars, tokens, and time (#496). */
function usageOf(row: Row): RunUsage {
	const tokens = row.response?.tokenUsage
	return {
		...(row.cost !== undefined ? { cost: row.cost } : {}),
		...(tokens?.prompt ? { input: tokens.prompt } : {}),
		...(tokens?.completion ? { output: tokens.completion } : {}),
		...(row.latencyMs ? { durationMs: row.latencyMs } : {}),
	}
}

/** The usage limit a run reached (R162): recorded by the provider, or found in its error. */
function limitOf(row: Row): { text: string; resets?: string } | undefined {
	const recorded = row.response?.metadata?.limitReached
	if (recorded) return { text: recorded.text, ...(recorded.resets ? { resets: recorded.resets } : {}) }
	const error = runError(row)
	return error ? recognizeUsageLimit(error) : undefined
}

/**
 * The skill a recorded Skill call names: the name itself, or the `name` of a call left as an object (#579), so one
 * unexpected shape loses no run. A call with neither names nothing.
 */
function skillCallName(call: unknown): string[] {
	const name = typeof call === 'string' ? call : (call as { name?: unknown } | null)?.name
	return typeof name === 'string' && name.trim() ? [name] : []
}

/**
 * The rows of promptfoo's output JSON, cut to the fields `skill test` reads, so a resume can merge the runs an
 * incomplete result finished with its own (R163).
 */
export function readRows(output: unknown): Row[] {
	const rows = ((output as { results?: { results?: Row[] } })?.results?.results ?? []) as Row[]
	return rows.map((row) => {
		const kept: Row = {}
		if (row.provider?.label !== undefined) kept.provider = { label: row.provider.label }
		if (row.testCase) kept.testCase = { description: row.testCase.description, vars: row.testCase.vars }
		if (row.repeatIndex !== undefined) kept.repeatIndex = row.repeatIndex
		if (row.success !== undefined) kept.success = row.success
		if (row.error !== undefined) kept.error = row.error
		if (row.cost !== undefined) kept.cost = row.cost
		if (row.latencyMs !== undefined) kept.latencyMs = row.latencyMs
		if (row.response) kept.response = row.response
		if (row.gradingResult?.componentResults)
			kept.gradingResult = {
				componentResults: row.gradingResult.componentResults.map((part) => ({
					pass: part.pass,
					...(part.reason !== undefined ? { reason: part.reason } : {}),
					...(part.assertion ? { assertion: { metric: part.assertion.metric, type: part.assertion.type } } : {}),
				})),
			}
		return kept
	})
}

/**
 * The rows of the runs the usage limit kept from starting (R162, R245): each run of `cases`, or only the ones of
 * `slots` when a resume makes just those, carrying the limit that `reached` recorded.
 */
export function neverStarted(
	plan: TestPlan,
	cases: string[],
	reached: Row,
	slots: RunSlot[] = plan.cases.flatMap((item) =>
		caseArms(plan, item).flatMap((arm) =>
			Array.from({ length: armRuns(plan, item, arm) }, (_, index) => ({ case: item.id, arm, run: index + 1 })),
		),
	),
): Row[] {
	const limit = limitOf(reached)
	if (!limit) return []
	return slots
		.filter((slot) => cases.includes(slot.case))
		.map((slot) => ({
			provider: { label: slot.arm === 'skill' ? 'with-skill' : 'baseline' },
			testCase: { description: slot.case, vars: { kind: plan.cases.find((item) => item.id === slot.case)?.kind } },
			repeatIndex: slot.run - 1,
			response: { error: `limit reached: ${limit.text}`, metadata: { limitReached: { ...limit, started: false } } },
		})) as Row[]
}

/** Whether a row is a run the usage limit ended or never started (R162). */
export function limitReached(row: Row): boolean {
	return !row.response?.metadata?.skipped && limitOf(row) !== undefined
}

function criterionPassed(row: Row, id: string): { pass: boolean; output: string } {
	const parts = row.gradingResult?.componentResults?.filter((part) => part.assertion?.metric === id) ?? []
	const check = row.response?.metadata?.checks?.[id]
	const pass = parts.length > 0 && parts.every((part) => part.pass) && (check === undefined || check.pass)
	// A check with no detail, such as a script that only exits 1, falls back to the model's reply.
	const reply = String(row.response?.output ?? '').slice(0, 2000)
	const output = check && !check.pass ? check.detail || reply : (parts.find((part) => !part.pass)?.reason ?? reply)
	return { pass, output }
}

/** Turns promptfoo's output JSON into the saved result, against the plan that produced it. */
export function readPromptfooOutput(
	output: unknown,
	plan: TestPlan,
	meta: {
		skill: string
		at: string
		verification: string
		baseline: string
		baselineRan: boolean
		/**
		 * The provider labels of the arm the result is about and of the arm it is set against; `with-skill` and
		 * `baseline` when absent. `instruction compare` reads each wording's arm this way.
		 */
		arms?: { main: string; other: string } | undefined
	},
): TestResult {
	const rows: Row[] = ((output as { results?: { results?: Row[] } })?.results?.results ?? []) as Row[]
	const main = meta.arms?.main ?? 'with-skill'
	const other = meta.arms?.other ?? 'baseline'
	// A run the provider skipped, such as a reused baseline's arm (#551), is no run of the case.
	const byCase = (id: string, label: string) =>
		rows.filter(
			(row) => row.testCase?.description === id && row.provider?.label === label && !row.response?.metadata?.skipped,
		)
	// --no-baseline runs no baseline (#551); a case that reuses one counts the runs it reuses instead of its own.
	const baselineRan = meta.baselineRan && !plan.noBaseline
	// The baseline runs a case made: none when a reused baseline covers the run count, else those it topped it up with (#568).
	const madeBaseline = (item: TestPlan['cases'][number]) =>
		item.baselineFrom && !baselineRunsLeft(plan, item) ? [] : byCase(item.id, other)
	const notRun: NotRun[] = [...plan.notRun]
	const sandboxFailures: SandboxFailure[] = []
	const left: RunSlot[] = []
	let limit: { text: string; resets?: string } | undefined
	for (const row of rows) {
		if (row.response?.metadata?.skipped) continue
		const reached = limitOf(row)
		const fault = sandboxFaultOf(row)
		const error = runError(row)
		if (reached) {
			// The message of a run the limit ended says more than that of one it never started.
			if (!limit || (!limit.resets && reached.resets)) limit = reached
			left.push({
				case: row.testCase?.description ?? '?',
				arm: row.provider?.label === main ? 'skill' : 'baseline',
				run: (row.repeatIndex ?? 0) + 1,
			})
		} else if (fault)
			sandboxFailures.push({
				case: row.testCase?.description ?? '?',
				arm: row.provider?.label === main ? 'skill' : 'baseline',
				run: (row.repeatIndex ?? 0) + 1,
				...fault,
			})
		else if (error)
			notRun.push({
				case: `${row.testCase?.description ?? '?'} (${row.provider?.label ?? '?'}, run ${(row.repeatIndex ?? 0) + 1})`,
				reason: shortReason(error),
				kind: 'failed',
			})
	}
	// A run that errored, that the sandbox broke, or that the usage limit ended, never counts toward a pass rate (R32,
	// R154, R162).
	const ok = (row: Row) => runError(row) === undefined && sandboxFaultOf(row) === undefined
	const limited = (id: string) => left.filter((item) => item.case === id && item.arm === 'skill').length
	const broken = (id: string) =>
		sandboxFailures.filter((item) => item.case === id && item.arm === 'skill').length + limited(id)
	const sandboxFailed = (id: string) => {
		const count = broken(id) - limited(id)
		return count ? { sandboxFailed: count } : {}
	}
	const setupFailed = (id: string) =>
		byCase(id, main).filter((row) => row.response?.metadata?.setupFailed && !sandboxFaultOf(row) && !limitOf(row))
			.length
	// The threshold holds over the runs the sandbox did not break and whose setup script did not fail, so neither fails
	// a case (R154, R156); a run that errored otherwise still counts against it (R32).
	const statusOf = (count: number, ran: number, id: string): Status =>
		ran === 0
			? 'not-run'
			: count >= Math.min(plan.threshold, plan.runs - broken(id) - setupFailed(id))
				? 'pass'
				: 'fail'

	// A mark is judged at the threshold a pass is (#329): below it, a known failure; at or above it, fixed.
	const knownFailures: KnownFailure[] = []
	const judgeMark = (
		status: Status,
		mark: { case: string; criterion?: string; reason: string },
		passed: number,
		ran: number,
	): Status => {
		if (status === 'pass') knownFailures.push({ ...mark, status: 'fixed', passed, ran })
		if (status !== 'fail') return status
		knownFailures.push({ ...mark, status: 'known-failure', passed, ran })
		return 'known-failure'
	}
	const markOf = (item: TestPlan['cases'][number], id: string) =>
		typeof item.fails === 'object' ? item.fails[id] : undefined

	const trigger: TriggerResult[] = plan.cases
		.filter((item) => item.kind === 'trigger')
		.map((item) => {
			const runs = byCase(item.id, main).filter(ok)
			const fired = (item.reused?.fired ?? 0) + runs.filter((row) => row.response?.metadata?.fired).length
			const ran = (item.reused?.runs ?? 0) + runs.length
			const right = item.expect === 'fire' ? fired : ran - fired
			const status = statusOf(right, ran, item.id)
			return {
				case: item.id,
				prompt: item.prompt,
				expect: item.expect as 'fire' | 'skip',
				fired,
				ran,
				...(item.beside ? { beside: tookBy(item.beside, runs, item.reused?.beside) } : {}),
				status:
					typeof item.fails === 'string'
						? judgeMark(status, { case: item.id, reason: item.fails }, right, ran)
						: status,
			}
		})

	const outcomes = plan.cases.filter((item) => item.kind === 'outcome')
	const criteria: CriterionResult[] = plan.criteria.map((id) => {
		const skipped = plan.notTested.find((entry) => entry.id === id || entry.id === '*')
		if (skipped) return { id, status: 'not-tested', reason: skipped.reason }
		const covering = outcomes.filter((item) => id in item.rubrics || id in item.judged)
		if (!covering.length)
			return {
				id,
				status: 'not-tested',
				reason: plan.only ? 'none of the cases named tests it' : 'no outcome case that runs tests it',
			}
		let passed = 0
		let ran = 0
		const failures: Failure[] = []
		const statuses: Status[] = []
		for (const item of covering) {
			const runs = byCase(item.id, main).filter(ok)
			const kept = item.reused?.criteria[id]
			const caseRan = (kept?.ran ?? 0) + runs.length
			let casePassed = kept?.passed ?? 0
			const caseFailures: Failure[] = [...(item.reused?.failures?.[id] ?? [])]
			for (const row of runs) {
				const decided = criterionPassed(row, id)
				if (decided.pass) casePassed++
				else caseFailures.push({ case: item.id, run: (row.repeatIndex ?? 0) + 1, output: decided.output })
			}
			passed += casePassed
			ran += caseRan
			const mark = markOf(item, id)
			const caseStatus = statusOf(casePassed, caseRan, item.id)
			const judged =
				mark === undefined
					? caseStatus
					: judgeMark(caseStatus, { case: item.id, criterion: id, reason: mark }, casePassed, caseRan)
			// A known failure's runs are named by its mark, not listed as failures (#329).
			if (judged !== 'known-failure') failures.push(...caseFailures)
			statuses.push(judged)
		}
		const status: Status = statuses.includes('fail')
			? 'fail'
			: statuses.includes('known-failure')
				? 'known-failure'
				: statuses.every((s) => s === 'not-run')
					? 'not-run'
					: 'pass'
		const result: CriterionResult = { id, status, passed, ran }
		if (covering.every((item) => item.guard)) result.guard = true
		if (baselineRan)
			result.baseline = covering.reduce(
				(sum, item) => {
					// A reused baseline's counts, with those of the runs that topped it up (#551, #568).
					const reused = item.baselineFrom?.criteria[id] ?? { passed: 0, ran: 0 }
					const base = madeBaseline(item).filter(ok)
					return {
						passed: sum.passed + reused.passed + base.filter((row) => criterionPassed(row, id).pass).length,
						ran: sum.ran + reused.ran + base.length,
					}
				},
				{ passed: 0, ran: 0 },
			)
		if (failures.length) result.failures = failures
		return result
	})
	/**
	 * An outcome case passes when every criterion it tests meets the threshold in its runs. Its count is the runs in
	 * which every criterion it tests passed.
	 */
	const outcomeStatus = (item: (typeof outcomes)[number]): CaseStatus => {
		const ids = [...new Set([...Object.keys(item.rubrics), ...Object.keys(item.judged)])]
		const guard = item.guard ? { guard: true as const } : {}
		if (!ids.length) return { case: item.id, status: 'not-tested', ...guard }
		const runs = byCase(item.id, main).filter(ok)
		const keptRuns = item.reused
		const total = (keptRuns?.runs ?? 0) + runs.length
		if (!total) return { case: item.id, status: 'not-run', ...sandboxFailed(item.id), ...guard }
		const reused = baselineRan ? item.baselineFrom : undefined
		// A reused baseline short of the plan's run count adds the runs that topped it up (#568).
		const baseRuns = baselineRan ? madeBaseline(item).filter(ok) : undefined
		const plus = (a: { passed: number; ran: number } | undefined, b: { passed: number; ran: number }) =>
			a ? { passed: a.passed + b.passed, ran: a.ran + b.ran } : b
		const baselineOf = (id: string) =>
			baseRuns &&
			plus(reused?.criteria[id], {
				passed: baseRuns.filter((row) => criterionPassed(row, id).pass).length,
				ran: baseRuns.length,
			})
		const perCriterion: Record<string, CaseCriterion> = {}
		const each = ids.map((id) => {
			const passed = (keptRuns?.criteria[id]?.passed ?? 0) + runs.filter((row) => criterionPassed(row, id).pass).length
			const decided = statusOf(passed, total, item.id)
			const status = decided === 'fail' && markOf(item, id) !== undefined ? 'known-failure' : decided
			const baseline = baselineOf(id)
			perCriterion[id] = { status, passed, ran: total, ...(baseline ? { baseline: { ...baseline } } : {}) }
			return status
		})
		const allPassed = (row: Row) => ids.every((id) => criterionPassed(row, id).pass)
		const guardBaseline =
			item.guard && baseRuns
				? plus(reused?.baseline, { passed: baseRuns.filter(allPassed).length, ran: baseRuns.length })
				: undefined
		const added = reused ? baseRuns?.length : undefined
		return {
			case: item.id,
			status: each.includes('fail') ? 'fail' : each.includes('known-failure') ? 'known-failure' : 'pass',
			passed: (keptRuns?.passed ?? 0) + runs.filter(allPassed).length,
			ran: total,
			...sandboxFailed(item.id),
			...guard,
			...(guardBaseline ? { baseline: guardBaseline } : {}),
			criteria: perCriterion,
			...(baseRuns ? { baselineRuns: (reused?.runs ?? 0) + baseRuns.length } : {}),
			...(reused ? { baselineReused: { at: reused.at, runs: reused.runs, ...(added ? { added } : {}) } } : {}),
			...(keptRuns ? { runsReused: { at: keptRuns.at, runs: keptRuns.runs, added: runs.length } } : {}),
		}
	}
	const ownModel = new Map(
		plan.cases.flatMap((item) => {
			const named = item.recorded ?? item.model
			return named ? [[item.id, named] as const] : []
		}),
	)
	const withModel = (item: CaseStatus): CaseStatus =>
		ownModel.has(item.case) ? { ...item, model: ownModel.get(item.case) as string } : item
	const cases: CaseStatus[] = [
		...trigger.map((item) =>
			item.ran
				? {
						...keptTrigger(plan, item, byCase(item.case, main).filter(ok).length),
						case: item.case,
						status: item.status,
						passed: triggerRight(item),
						ran: item.ran,
						...sandboxFailed(item.case),
					}
				: { case: item.case, status: item.status, ...sandboxFailed(item.case) },
		),
		...outcomes.map(outcomeStatus),
		...plan.notRun.map((item) => ({ case: item.case, status: 'not-run' as Status })),
	]
		.map(withModel)
		.map((item) => {
			const mine = (label: string) =>
				rows.filter((row) => row.testCase?.description === item.case && row.provider?.label === label)
			const planned = plan.cases.find((c) => c.id === item.case)
			const skill = addArmCost(planned?.reused?.cost, armCost(mine(main).map(usageOf)))
			// A reused baseline keeps the cost it was recorded at, so a later estimate and cost cap grow from it (#551).
			// The runs that topped it up add their cost to it (#568).
			const reusedCost = baselineRan ? planned?.baselineFrom?.cost : undefined
			const made = planned?.baselineFrom && !baselineRunsLeft(plan, planned) ? [] : mine(other)
			const baseline = addArmCost(reusedCost, armCost(made.map(usageOf)))
			return skill || baseline
				? { ...item, cost: { ...(skill ? { skill } : {}), ...(baseline ? { baseline } : {}) } }
				: item
		})
	// Only a run without the skill says what the skill adds; a previous version as the baseline does not (R196, #464).
	const easy =
		baselineRan && meta.baseline === 'without the skill'
			? baselinePasses(cases, plan.criteria, plan.threshold, plan.runs)
			: []
	const runsReused = cases.flatMap((item) =>
		item.runsReused
			? [{ case: item.case, from: item.runsReused.at, runs: item.runsReused.runs, added: item.runsReused.added }]
			: [],
	)
	const runsRerun = plan.cases.flatMap((item) =>
		item.runsRerun && cases.some((c) => c.case === item.id) ? [{ case: item.id, reason: item.runsRerun }] : [],
	)
	const reusedBaselines = baselineRan
		? cases.flatMap((item) =>
				item.baselineReused
					? [
							{
								case: item.case,
								from: item.baselineReused.at,
								runs: item.baselineReused.runs,
								...(item.baselineReused.added ? { added: item.baselineReused.added } : {}),
							},
						]
					: [],
			)
		: []
	const regradedBaselines = baselineRan
		? plan.cases.flatMap((item) =>
				item.baselineFrom?.regraded && cases.some((c) => c.case === item.id && c.baselineReused)
					? [
							{
								case: item.id,
								criteria: item.baselineFrom.regraded.criteria,
								runs: item.baselineFrom.runs,
								from: item.baselineFrom.at,
							},
						]
					: [],
			)
		: []
	const rerunBaselines = baselineRan
		? plan.cases.flatMap((item) =>
				item.baselineRerun && cases.some((c) => c.case === item.id)
					? [{ case: item.id, reason: item.baselineRerun }]
					: [],
			)
		: []
	const baselineCalls: Record<string, string[]> = {}
	const baselineOpened: Record<string, string[]> = {}
	const baselineOpenedFiles: Record<string, string[]> = {}
	if (baselineRan)
		for (const item of plan.cases) {
			if (item.kind !== 'outcome') continue
			const made = madeBaseline(item)
			const called = made.flatMap((row) => (row.response?.metadata?.skillCalls ?? []).flatMap(skillCallName))
			if (called.length) baselineCalls[item.id] = [...new Set(called)].sort()
			const opened = made.map((row) => row.response?.metadata?.openedSkills)
			if (opened.length && opened.every((folders) => Array.isArray(folders)))
				baselineOpened[item.id] = [...new Set(opened.flat())].sort()
			const files = made.map((row) => row.response?.metadata?.openedFiles)
			if (files.length && files.every((paths) => Array.isArray(paths)))
				baselineOpenedFiles[item.id] = [...new Set(files.flat() as string[])].sort()
		}
	const ranOn = actualModels(rows, plan)
	const cost = rows.reduce((sum, row) => sum + (row.cost ?? 0), 0)
	const blocked: Blocked[] = rows.flatMap((row) =>
		(row.response?.metadata?.blocked ?? []).map((item) => ({
			case: row.testCase?.description ?? '?',
			arm: row.provider?.label === main ? ('skill' as const) : ('baseline' as const),
			run: (row.repeatIndex ?? 0) + 1,
			what: item.what,
			target: item.target,
		})),
	)
	const wroteOutside: WroteOutside[] = rows.flatMap((row) =>
		(row.response?.metadata?.wroteOutside ?? []).map((target) => ({
			case: row.testCase?.description ?? '?',
			arm: row.provider?.label === main ? ('skill' as const) : ('baseline' as const),
			run: (row.repeatIndex ?? 0) + 1,
			target,
		})),
	)
	const made: TestResult = {
		version: 1,
		skill: meta.skill,
		at: meta.at,
		verification: meta.verification,
		...((plan.recorded ?? plan.model) ? { model: plan.recorded ?? plan.model } : {}),
		...(ranOn.model ? { actualModel: ranOn.model } : ranOn.ran ? { modelRecordedBy: 'name' as const } : {}),
		...(plan.judge ? { judge: plan.recordedJudge ?? plan.judge } : {}),
		runs: plan.runs,
		threshold: plan.threshold,
		...(plan.configured ? { configured: plan.configured } : {}),
		baseline: meta.baseline,
		...(plan.noBaseline ? { noBaseline: true as const } : {}),
		...(runsReused.length ? { runsReused } : {}),
		...(runsRerun.length ? { runsRerun } : {}),
		...(reusedBaselines.length ? { baselineReused: reusedBaselines } : {}),
		...(rerunBaselines.length ? { baselineRerun: rerunBaselines } : {}),
		...(regradedBaselines.length ? { baselineRegraded: regradedBaselines } : {}),
		...(Object.keys(baselineCalls).length ? { baselineCalls } : {}),
		...(Object.keys(baselineOpened).length ? { baselineOpened } : {}),
		...(Object.keys(baselineOpenedFiles).length ? { baselineOpenedFiles } : {}),
		trigger,
		criteria,
		cases: cases.map((item) => {
			const own = ranOn.cases[item.case]
			return own && own !== ranOn.model ? { ...item, actualModel: own } : item
		}),
		...(knownFailures.length ? { knownFailures } : {}),
		...(easy.length ? { baselinePasses: easy } : {}),
		...(plan.only ? { partial: { cases: plan.only } } : {}),
		notRun,
		...(blocked.length ? { blocked } : {}),
		...(wroteOutside.length ? { wroteOutside } : {}),
		...(sandboxFailures.length ? { sandboxFailures } : {}),
		...(limit && left.length
			? {
					incomplete: {
						reason: 'limit reached' as const,
						text: limit.text,
						...(limit.resets ? { resets: limit.resets } : {}),
						left,
					},
				}
			: {}),
		...(cost ? { cost: Math.round(cost * 10000) / 10000 } : {}),
	}
	if (!plan.compare) return made
	return {
		...made,
		comparison: sessionComparison(made, plan, plan.compare, (id) => byCase(id, other).filter(ok)),
	}
}

/** The reply of every run, passed or failed, with the skill and without it, for the file beside a saved result (R138). */
export function readReplies(
	output: unknown,
	armOf: (label: string | undefined) => string = (label) => (label === 'baseline' ? 'baseline' : 'with-skill'),
): Reply[] {
	const rows: Row[] = ((output as { results?: { results?: Row[] } })?.results?.results ?? []) as Row[]
	const replies: Reply[] = []
	for (const row of rows) {
		const meta = row.response?.metadata
		if (meta?.skipped) continue
		const arm = armOf(row.provider?.label)
		const entry: Reply = {
			case: row.testCase?.description ?? '?',
			arm,
			run: (row.repeatIndex ?? 0) + 1,
			outcome: 'pass',
			reply: String(row.response?.output ?? ''),
		}
		if (Array.isArray(meta?.toolCalls)) entry.toolCalls = meta.toolCalls
		const error = runError(row)
		const fault = sandboxFaultOf(row)
		const reached = limitOf(row)
		const ids = [
			...new Set(
				(row.gradingResult?.componentResults ?? [])
					.map((part) => part.assertion?.metric)
					.filter((id): id is string => !!id && id !== 'fired'),
			),
		]
		if (reached) {
			entry.outcome = 'limit reached'
			entry.reason = reached.text
			if (error) entry.error = error
		} else if (fault) {
			entry.outcome = 'sandbox failure'
			entry.reason = fault.text
			if (error) entry.error = error
		} else if (error) {
			entry.outcome = 'not run'
			entry.reason = shortReason(error)
			// A failed setup script's whole output, not only its last line (R156).
			entry.error = meta?.setupFailed?.text ?? error
		} else if (row.testCase?.vars?.kind === 'trigger') {
			entry.outcome = meta?.fired ? 'fired' : 'not fired'
		} else if (ids.length) {
			entry.criteria = Object.fromEntries(
				ids.map((id) => {
					const decided = criterionPassed(row, id)
					return [id, decided.pass ? { pass: true } : { pass: false, detail: decided.output }]
				}),
			)
			entry.outcome = Object.values(entry.criteria).every((item) => item.pass) ? 'pass' : 'fail'
		} else if (row.success === false) entry.outcome = 'fail'
		else entry.outcome = 'not checked'
		replies.push(entry)
	}
	return replies
}

/** The runs each `beside` skill took (#803): those whose first skill call named it, with or without a plugin prefix. */
function tookBy(beside: { name: string }[], runs: Row[], kept: Record<string, number> = {}): Record<string, number> {
	const first = runs.map((row) => {
		const call = (row.response?.metadata?.skillCalls ?? []).flatMap(skillCallName)[0]
		return call === undefined ? undefined : bareName(call.trim())
	})
	return Object.fromEntries(
		beside.map(({ name }) => [name, (kept[name] ?? 0) + first.filter((call) => call === bareName(name)).length]),
	)
}

/** What a trigger case's status says about the saved runs it kept (#923), when it kept any. */
function keptTrigger(plan: TestPlan, item: { case: string }, added: number) {
	const kept = plan.cases.find((planned) => planned.id === item.case)?.reused
	return kept ? { runsReused: { at: kept.at, runs: kept.runs, added } } : {}
}

/** How many of a trigger case's runs went the way it expects. */
function triggerRight(item: TriggerResult): number {
	return item.expect === 'fire' ? item.fired : item.ran - item.fired
}

/**
 * Each case's pass rate in one result: the case's own count, else, for a result saved before cases carried one, its
 * trigger entry's. A case that did not run, or whose count the result does not hold, has none.
 */
export function caseRates(result: TestResult): Map<string, { passed: number; ran: number }> {
	const rates = new Map<string, { passed: number; ran: number }>()
	for (const item of result.trigger ?? [])
		if (item.ran) rates.set(item.case, { passed: triggerRight(item), ran: item.ran })
	for (const item of result.cases ?? [])
		if (item.ran && item.passed !== undefined) rates.set(item.case, { passed: item.passed, ran: item.ran })
	return rates
}

/**
 * Adds the cases whose pass rate moved across `history` (the kept accepted results, oldest first, the expected one
 * last) and this run. A case is named when its rate differs between any two results that hold one for it; each point
 * is a result's `at` and count, of the model the case ran on now. A partial run is compared for its cases alone. With no such case, `moved` is left out.
 */
export function compareWithHistory(result: TestResult, history: TestResult[]): TestResult {
	const { moved: _moved, ...rest } = result
	const points = [...history, result].map((item) => ({ at: item.at, rates: caseRates(item), of: item }))
	const moved = result.cases.flatMap((item) => {
		if (result.partial && !result.partial.cases.includes(item.case)) return []
		const rates = points.flatMap((point) => {
			const rate = point.rates.get(item.case)
			// The rate of another model says nothing of this one's (#575); one that names no model is kept as it was.
			if (!sameModel(caseRanOn(point.of, item.case), caseRanOn(result, item.case))) return []
			return rate ? [{ at: point.at, ...rate }] : []
		})
		const differs = rates.some((rate) => rate.passed * rates[0]!.ran !== rates[0]!.passed * rate.ran)
		if (rates.length < 2 || !differs) return []
		const shown = rates.some((a, i) => rates.slice(i + 1).some((b) => rateTest(a, b) < verdictLevel))
		return [{ case: item.case, rates, ...(shown ? {} : { inconclusive: true as const }) }]
	})
	return moved.length ? { ...rest, moved } : rest
}

/**
 * Adds the cases that changed between pass and fail since `compared` (the expected result, else the previous one) and
 * the verdict against it (#906), or marks that there is none (R26).
 */
export function compareWithPrevious(
	result: TestResult,
	compared: TestResult | undefined,
	comparedWith: 'expected' | 'previous' = 'previous',
	definitions?: Record<string, string>,
): TestResult {
	if (!compared) return { ...result, noPrevious: true }
	const { modelChanged: _modelChanged, comparison: own, ...rest } = result
	const before = new Map(compared.cases.map((item) => [item.case, item.status]))
	const changed = result.cases.flatMap((item) => {
		if (result.partial && !result.partial.cases.includes(item.case)) return []
		const from = before.get(item.case)
		const flipped = (from === 'pass' && item.status === 'fail') || (from === 'fail' && item.status === 'pass')
		return flipped && from ? [{ case: item.case, from, to: item.status }] : []
	})
	const modelChanged = modelChanges(result, compared)
	// Two versions run in one session say more than a result of another day does (#907).
	const comparison = own?.against ? own : compareVersions(result, compared, definitions)
	return {
		...rest,
		comparedWith,
		changed,
		...(modelChanged.length ? { modelChanged } : {}),
		...(comparison ? { comparison } : {}),
	}
}

/**
 * This run against an earlier result, as two versions of the skill (#906). A case counts only when its rates differ by
 * the skill alone: both hold a rate, it ran on the same model, its own definition is the same, and the runs are not the
 * same runs. `definitions` is the hash of each case's definition in `compared`, its own when left out; a case with no
 * hash on either side is taken as the same. Undefined when the two share no case with a rate.
 */
export function compareVersions(
	result: TestResult,
	compared: TestResult,
	definitions: Record<string, string> = compared.inputs?.cases ?? {},
): VersionComparison | undefined {
	// A resume holds the runs of the result it resumed.
	if (result.resumedFrom !== undefined && result.resumedFrom === compared.at) return undefined
	const before = caseRates(compared)
	const now = caseRates(result)
	const otherModel = new Map(modelChanges(result, compared).map((item) => [item.case, item]))
	const cases: VersionComparison['cases'] = []
	const leftOut: NonNullable<VersionComparison['leftOut']> = []
	for (const { case: id, runsReused } of result.cases) {
		const from = before.get(id)
		const to = now.get(id)
		if (!from || !to || (result.partial && !result.partial.cases.includes(id))) continue
		const model = otherModel.get(id)
		const definition = result.inputs?.cases[id]
		const harness = [caseRanOn(compared, id).harness, caseRanOn(result, id).harness]
		const at = compared.cases.find((item) => item.case === id)?.at ?? compared.at
		if (model) leftOut.push({ case: id, reason: `it ran on another model then (${model.from}, now ${model.to})` })
		else if (harness[0] && harness[1] && harness[0] !== harness[1])
			leftOut.push({ case: id, reason: `it ran on another harness then (${harness[0]}, now ${harness[1]})` })
		else if (definition && definitions[id] && definitions[id] !== definition)
			leftOut.push({ case: id, reason: 'the case itself changed since' })
		else if (runsReused?.at === at) leftOut.push({ case: id, reason: 'it kept the runs it would be compared with' })
		else cases.push({ case: id, model: caseModel(result, id), from, to })
	}
	if (!cases.length && !leftOut.length) return undefined
	return { cases, ...(leftOut.length ? { leftOut } : {}), verdicts: versionVerdicts(cases) }
}

/**
 * The two versions a test ran in one session (#907): each case's rate with the other version, from that arm's runs, and
 * with the skill, from the result. A case with no finished run in one of the arms is left out.
 */
export function sessionComparison(
	result: TestResult,
	plan: TestPlan,
	against: string,
	otherRuns: (id: string) => Row[],
): VersionComparison {
	const now = caseRates(result)
	const cases: VersionComparison['cases'] = []
	const leftOut: NonNullable<VersionComparison['leftOut']> = []
	for (const item of plan.cases) {
		const ids = [...new Set([...Object.keys(item.rubrics), ...Object.keys(item.judged)])]
		// An outcome case with nothing to check has no rate in either version.
		if (item.kind === 'outcome' && !ids.length) continue
		const runs = otherRuns(item.id)
		const right = (row: Row) =>
			item.kind === 'trigger'
				? !!row.response?.metadata?.fired === (item.expect === 'fire')
				: ids.every((id) => criterionPassed(row, id).pass)
		const to = now.get(item.id)
		if (!to) leftOut.push({ case: item.id, reason: 'no run with this version finished' })
		else if (!runs.length) leftOut.push({ case: item.id, reason: 'no run with the other version finished' })
		else {
			const from = { passed: runs.filter(right).length, ran: runs.length }
			cases.push({ case: item.id, model: caseModel(result, item.id), from, to })
		}
	}
	return { against, cases, ...(leftOut.length ? { leftOut } : {}), verdicts: versionVerdicts(cases) }
}

/** The value seen most often, the first seen of those tied; undefined for none. */
function most(values: readonly string[]): string | undefined {
	const counts = new Map<string, number>()
	for (const value of values) counts.set(value, (counts.get(value) ?? 0) + 1)
	let found: string | undefined
	for (const [value, count] of counts) if (found === undefined || count > (counts.get(found) ?? 0)) found = value
	return found
}

/**
 * The model IDs the runs reported they ran on (#567): each case's, the one most of its runs reported, and the result's,
 * the one most runs of the cases that name no model of their own reported. `ran` says whether any run was made.
 */
export function actualModels(
	rows: readonly Row[],
	plan: Pick<TestPlan, 'cases'>,
): { model?: string; cases: Record<string, string>; ran: boolean } {
	const own = new Set(plan.cases.flatMap((item) => (item.model ? [item.id] : [])))
	const made = rows.filter((row) => !row.response?.metadata?.skipped)
	const reported = (list: readonly Row[]) => list.flatMap((row) => row.response?.metadata?.actualModel ?? [])
	const cases: Record<string, string> = {}
	for (const id of new Set(made.map((row) => row.testCase?.description ?? ''))) {
		const model = most(reported(made.filter((row) => row.testCase?.description === id)))
		if (id && model) cases[id] = model
	}
	const model = most(reported(made.filter((row) => !own.has(row.testCase?.description ?? ''))))
	return { ...(model ? { model } : {}), cases, ran: made.length > 0 }
}

/** The model ID one case's runs ran on in a result, as the harness reported it (#567); undefined when none did. */
export function caseActualModel(result: TestResult, id: string): string | undefined {
	return result.cases.find((item) => item.case === id)?.actualModel ?? result.actualModel
}

/**
 * The model one case ran on in a result (R161): the model ID its runs ran on when the harness reported it (#567),
 * else the name passed, its own or the result's, else `unknown` for a result that lacks it.
 */
export function caseModel(result: TestResult, id: string): string {
	return (
		caseActualModel(result, id) ?? result.cases.find((item) => item.case === id)?.model ?? result.model ?? 'unknown'
	)
}

/**
 * The cases that ran and are in both results whose model differs between them (R161). A result saved before models
 * were recorded has the model `unknown`, so every case differs from one that names its model.
 */
export function modelChanges(result: TestResult, compared: TestResult): { case: string; from: string; to: string }[] {
	const known = new Set(compared.cases.map((item) => item.case))
	return result.cases.flatMap((item) => {
		if (!known.has(item.case) || item.status === 'not-run') return []
		if (result.partial && !result.partial.cases.includes(item.case)) return []
		// Two results that both record the model their runs ran on compare those (#567); else the names passed.
		const both = caseActualModel(compared, item.case) && caseActualModel(result, item.case)
		const named = (of: TestResult) => of.cases.find((c) => c.case === item.case)?.model ?? of.model ?? 'unknown'
		const from = both ? caseModel(compared, item.case) : named(compared)
		const to = both ? caseModel(result, item.case) : named(result)
		return from === to ? [] : [{ case: item.case, from, to }]
	})
}
