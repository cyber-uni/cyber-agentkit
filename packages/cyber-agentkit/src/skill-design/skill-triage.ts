import { caseRates, type Reply, type TestResult } from './test-result.js'

/**
 * `skill triage`: the mechanical part of deciding whose fault a failing case is. It reads the saved test result and
 * its replies: whether the runs are a verdict at all, the case's pass rate across the kept results, each failed
 * check's pattern tested against the reply it judged, and the run without the skill. Whether the reply obeys the
 * skill's instruction is a judgment the command's instructions leave to the agent, so this reports a lean, never a
 * final verdict, except for `not a verdict`.
 */

/** The checks of a case that can be tested against the reply text alone. */
const replyKinds = ['regex', 'not-regex', 'contains', 'not-contains'] as const
type ReplyKind = (typeof replyKinds)[number]

export type TriageCase = {
	id: string
	kind: 'trigger' | 'outcome'
	expect?: 'fire' | 'skip' | undefined
	/** The stub names the case replaces a called skill with. */
	stubs?: string[] | undefined
	/** For an outcome case: each criterion it tests, with the checks a run decides. */
	rubrics: Record<string, Record<string, unknown>[]>
	/** The criteria whose rubric needs a judge. */
	judged: string[]
}

export type TriageInput = {
	skill: string
	planned: TriageCase
	latest: TestResult
	/** The replies the latest result names. */
	replies: Reply[]
	/** The kept past results, oldest first, without the latest. */
	history: TestResult[]
	/** The skill's own text (SKILL.md and its references), to see whether a reply quotes its advice. */
	skillText: string
}

export type ExcludedRun = {
	arm: string
	run: number
	why: 'cap' | 'sandbox' | 'setup'
	reason: string
}

export type CheckFinding = {
	run: number
	criterion: string
	/** The check's kind, such as `regex`; `script` and `judge` cannot be tested against the reply. */
	kind: string
	pattern?: string
	/** Whether the check failed when tested against the saved reply; absent for a check not testable on the reply. */
	failed?: boolean
	/** For a ban that matched: the reply's words around the match. */
	excerpt?: string
	/** For a ban that matched: the matched words come from the skill's own text. */
	quotesSkill?: boolean
	/** For a check that could not be tested, the saved detail of the criterion's failure. */
	detail?: string
}

export type TriageReport = {
	skill: string
	case: string
	kind: 'trigger' | 'outcome'
	of: string
	/** The saved result file the case was read from, when the command names one. */
	result?: string
	/** `not a verdict` when the runs cannot judge anyone; otherwise `open`, and the agent judges step 4. */
	verdict: 'not a verdict' | 'open'
	/** Why it is not a verdict. */
	notVerdict?: string
	/** What the evidence leans to, never final. */
	lean: 'skill is wrong' | 'case is wrong' | 'both' | 'none'
	runs: { finished: number; failed: number; excluded: ExcludedRun[] }
	stubs?: string[]
	history: {
		points: { at: string; passed: number; ran: number }[]
		shape: 'always failing' | 'mixed' | 'always passing' | 'thin'
	}
	checks: CheckFinding[]
	baseline: { finished: number; passed: number; excluded: ExcludedRun[]; passesAlone: boolean }
	evidence: string[]
	/** What step 4 and a rerun still need. */
	next: string[]
}

function words(text: string): string[] {
	return text
		.toLowerCase()
		.replace(/[^a-z0-9$%.+-]+/g, ' ')
		.split(' ')
		.filter(Boolean)
}

/** Whether `matched`, with its surroundings, repeats at least `size` consecutive words of the skill's text. */
export function quotesSkillText(context: string, skillText: string, size = 5): boolean {
	const reply = words(context)
	const skill = ` ${words(skillText).join(' ')} `
	for (let i = 0; i + size <= reply.length; i++)
		if (skill.includes(` ${reply.slice(i, i + size).join(' ')} `)) return true
	return false
}

function around(text: string, index: number, length: number, span = 80): string {
	return text
		.slice(Math.max(0, index - span), index + length + span)
		.replace(/\s+/g, ' ')
		.trim()
}

type Decided = { failed: boolean; matchAt?: { index: number; length: number } }

/** Tests one check against the reply as the test's provider does, or says it cannot. */
function decide(kind: ReplyKind, value: string, reply: string): Decided | undefined {
	switch (kind) {
		case 'contains':
			return { failed: !reply.includes(value) }
		case 'not-contains': {
			const index = reply.indexOf(value)
			return index < 0 ? { failed: false } : { failed: true, matchAt: { index, length: value.length } }
		}
		case 'regex':
			try {
				return { failed: !new RegExp(value).test(reply) }
			} catch {
				return undefined
			}
		case 'not-regex':
			try {
				const found = new RegExp(value).exec(reply)
				return found ? { failed: true, matchAt: { index: found.index, length: found[0].length } } : { failed: false }
			} catch {
				return undefined
			}
	}
}

const finishedOutcomes = new Set<Reply['outcome']>(['pass', 'fail', 'not checked', 'fired', 'not fired'])

function excludedOf(reply: Reply): ExcludedRun | undefined {
	if (finishedOutcomes.has(reply.outcome)) return undefined
	const why = reply.outcome === 'limit reached' ? 'cap' : reply.outcome === 'sandbox failure' ? 'sandbox' : 'setup'
	return { arm: reply.arm, run: reply.run, why, reason: reply.reason ?? reply.error ?? reply.outcome }
}

function runWrong(reply: Reply, expect: 'fire' | 'skip' | undefined): boolean {
	if (reply.outcome === 'fail') return true
	if (reply.outcome === 'fired') return expect === 'skip'
	if (reply.outcome === 'not fired') return expect === 'fire'
	return false
}

/**
 * The pass rate in each kept result that ran the case, oldest first, and the shape those rates make. `latest` is the
 * result being triaged, which may be older than another kept result (#626); the points are ordered by `at`.
 */
export function historyOf(caseId: string, history: TestResult[], latest: TestResult): TriageReport['history'] {
	const points = [...history, latest]
		.flatMap((item) => {
			const rate = caseRates(item).get(caseId)
			return rate ? [{ at: item.at, ...rate, threshold: item.threshold }] : []
		})
		.sort((a, b) => (a.at < b.at ? -1 : a.at > b.at ? 1 : 0))
	const failing = points.map((point) => point.passed < point.threshold)
	const shape: TriageReport['history']['shape'] =
		points.length < 3
			? 'thin'
			: failing.every(Boolean)
				? 'always failing'
				: failing.some(Boolean)
					? 'mixed'
					: 'always passing'
	return { points: points.map(({ at, passed, ran }) => ({ at, passed, ran })), shape }
}

export function triageCase(input: TriageInput): TriageReport {
	const { planned, latest, replies } = input
	const mine = replies.filter((reply) => reply.case === planned.id)
	const skillArm = mine.filter((reply) => reply.arm === 'with-skill')
	const baseArm = mine.filter((reply) => reply.arm === 'baseline')
	const excluded = skillArm.flatMap((reply) => excludedOf(reply) ?? [])
	const finished = skillArm.filter((reply) => finishedOutcomes.has(reply.outcome))
	const failed = finished.filter((reply) => runWrong(reply, planned.expect))
	const history = historyOf(planned.id, input.history, latest)
	const baseFinished = baseArm.filter((reply) => finishedOutcomes.has(reply.outcome))
	const baseRight = baseFinished.filter((reply) => !runWrong(reply, planned.expect))
	const baseline = {
		finished: baseFinished.length,
		passed: baseRight.length,
		excluded: baseArm.flatMap((reply) => excludedOf(reply) ?? []),
		passesAlone: baseFinished.length > 0 && baseRight.length >= Math.min(latest.threshold, baseFinished.length),
	}

	const report: TriageReport = {
		skill: input.skill,
		case: planned.id,
		kind: planned.kind,
		of: latest.at,
		verdict: 'open',
		lean: 'none',
		runs: { finished: finished.length, failed: failed.length, excluded },
		...(planned.stubs?.length ? { stubs: planned.stubs } : {}),
		history,
		checks: [],
		baseline,
		evidence: [],
		next: [],
	}

	const notVerdict = (why: string) => {
		report.verdict = 'not a verdict'
		report.notVerdict = why
		report.next.push('Repair nothing and judge no one: fix what stopped the runs, then run the case again.')
		return report
	}
	if (!skillArm.length)
		return notVerdict('the saved result holds no run of this case with the skill; run `skill test` for it first')
	if (!finished.length) {
		const kinds = [...new Set(excluded.map((run) => run.why))]
		return notVerdict(
			`no run with the skill finished: ${kinds.map((kind) => ({ cap: 'the turn or cost cap ended it', sandbox: 'the sandbox failed', setup: 'the run or its setup failed' })[kind]).join('; ')}`,
		)
	}
	if (!failed.length)
		return notVerdict(
			`every finished run with the skill was right (${finished.length} of ${finished.length}); the case missed its threshold only through ${excluded.length} run${excluded.length === 1 ? '' : 's'} that did not finish`,
		)

	if (excluded.length)
		report.evidence.push(
			`${excluded.length} run${excluded.length === 1 ? '' : 's'} with the skill did not finish and count for no one: ${excluded.map((run) => `run ${run.run} (${run.why})`).join(', ')}. Only the ${finished.length} finished runs are judged.`,
		)
	if (excluded.some((run) => run.why === 'cap') && !planned.stubs?.length)
		report.next.push(
			'A capped run hides where the turns went: read its saved reply. When the skill hands work to another skill with evals of its own, stub that skill with `stubs`.',
		)

	if (planned.kind === 'trigger') {
		report.evidence.push(
			`The case expects the skill to ${planned.expect === 'fire' ? 'fire' : 'stay out'}; it was wrong in ${failed.length} of ${finished.length} finished runs.`,
		)
		report.next.push(
			planned.expect === 'fire'
				? 'Step 4: does the description say, in words a user would type, what this prompt asks? If not, the description is wrong; if it does, the prompt may belong to a near miss, and the case is wrong.'
				: 'Step 4: does the prompt ask for what the description names? If it does, the case is wrong; if not, the description is too broad.',
		)
	}

	// Step 3: each failed check's pattern against the reply it judged.
	let misfit = 0
	for (const reply of failed) {
		let found = false
		for (const [id, result] of Object.entries(reply.criteria ?? {})) {
			if (result.pass) continue
			const checks = planned.rubrics[id] ?? []
			let tested = false
			for (const check of checks) {
				const [kind, value] = Object.entries(check)[0] ?? []
				if (!kind || !(replyKinds as readonly string[]).includes(kind) || typeof value !== 'string') continue
				const decided = decide(kind as ReplyKind, value, reply.reply)
				if (!decided) continue
				tested = true
				if (!decided.failed) continue
				const finding: CheckFinding = { run: reply.run, criterion: id, kind, pattern: value, failed: true }
				if (decided.matchAt) {
					const context = around(reply.reply, decided.matchAt.index, decided.matchAt.length)
					finding.excerpt = context
					finding.quotesSkill = quotesSkillText(context, input.skillText)
					if (finding.quotesSkill) found = true
				}
				report.checks.push(finding)
			}
			if (!tested)
				report.checks.push({
					run: reply.run,
					criterion: id,
					kind: planned.judged.includes(id) ? 'judge' : 'script',
					...(result.detail ? { detail: result.detail } : {}),
				})
		}
		if (found) misfit++
	}
	if (misfit)
		report.evidence.push(
			`A ban matched words the reply took from the skill's own text in ${misfit} of ${failed.length} failed runs: the pattern hits a reply that quotes its subject. Ban the claim, not the words.`,
		)

	// Step 2 and the run without the skill.
	const rates = history.points.map((point) => `${point.passed}/${point.ran}`).join(', ')
	if (history.points.length)
		report.evidence.push(`Pass rate across the kept results, oldest first: ${rates} (${history.shape}).`)
	if (baseline.finished)
		report.evidence.push(
			`Without the skill: ${baseline.passed} of ${baseline.finished} right${baseline.passesAlone ? ', so the case may measure little of what the skill adds' : ''}.`,
		)
	if (baseline.excluded.length)
		report.evidence.push(
			`${baseline.excluded.length} run${baseline.excluded.length === 1 ? '' : 's'} without the skill did not finish (${[...new Set(baseline.excluded.map((run) => run.why))].join(', ')}); they count against no one.`,
		)

	if (planned.kind === 'outcome') {
		if (misfit === failed.length) report.lean = 'case is wrong'
		else if (misfit > 0) report.lean = 'both'
		else if (history.shape === 'mixed') report.lean = 'skill is wrong'
		report.next.push(
			'Step 4: read each failed run and say whether the reply obeys the skill instruction the case tests. It obeys: the case is wrong. It skips or rewords it: the skill is wrong. Some do and some do not: both.',
		)
	} else if (history.shape === 'mixed') report.lean = 'skill is wrong'
	if (history.shape === 'thin')
		report.next.push(
			'The history is thin: rerun only this case, with `skill test <folder> --case <id>`, before judging.',
		)
	return report
}

/** The text of a triage report. */
export function triageText(report: TriageReport): string {
	const source = report.result ? `result ${report.result} (${report.of})` : `test of ${report.of}`
	const lines = [
		`${report.skill}: case ${report.case} (${report.kind}), ${source}: ${report.verdict === 'not a verdict' ? 'not a verdict' : `open, leaning ${report.lean}`}`,
	]
	if (report.notVerdict) lines.push(`why: ${report.notVerdict}`)
	lines.push(
		`runs with the skill: ${report.runs.finished} finished, ${report.runs.failed} wrong, ${report.runs.excluded.length} did not finish`,
	)
	if (report.stubs) lines.push(`stubs: ${report.stubs.join(', ')}`)
	for (const item of report.evidence) lines.push(`- ${item}`)
	for (const check of report.checks) {
		const body = check.pattern ? ` ${check.kind} ${JSON.stringify(check.pattern)}` : ` ${check.kind} check`
		const quote = check.quotesSkill ? ' [quotes the skill]' : ''
		lines.push(
			`check: run ${check.run}, ${check.criterion}:${body}${check.failed ? ' failed on the reply' : ''}${quote}`,
		)
		if (check.excerpt) lines.push(`  reply: …${check.excerpt}…`)
		if (check.detail) lines.push(`  saved detail: ${check.detail.slice(0, 200).replace(/\s+/g, ' ')}`)
	}
	for (const item of report.next) lines.push(`next: ${item}`)
	return `${lines.join('\n')}\n`
}
