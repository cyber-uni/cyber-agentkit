import { describe, expect, it } from 'vitest'
import { baselinePassLine } from './skill.command.js'
import { goodEvals, goodSkill } from './skill-design.fixtures.js'
import { planTest, type TestPlan } from './test-plan.js'
import {
	caseRates,
	compareWithHistory,
	compareWithPrevious,
	limitReached,
	modelChanges,
	notRunKind,
	notRunLine,
	readPromptfooOutput,
	readReplies,
	readRows,
	shortReason,
	type TestResult,
} from './test-result.js'

const plan = (() => {
	const planned = planTest(goodSkill())
	if (!('plan' in planned)) throw new Error(planned.problem)
	return planned.plan
})()

type RowSpec = {
	case: string
	label?: string
	run: number
	fired?: boolean
	checks?: Record<string, boolean>
	error?: string
	reply?: string
}

function row({ case: id, label = 'with-skill', run, fired = false, checks = {}, error, reply = 'out' }: RowSpec) {
	const skipped = id.startsWith('trigger') && label === 'baseline'
	return {
		provider: { label },
		testCase: { description: id, vars: { kind: id.startsWith('trigger') ? 'trigger' : 'outcome' } },
		repeatIndex: run,
		cost: 0.001,
		response: {
			output: reply,
			...(error ? { error } : {}),
			metadata: {
				...(skipped ? { skipped: true } : {}),
				fired,
				checks: Object.fromEntries(
					Object.entries(checks).map(([k, pass]) => [k, { pass, detail: pass ? '' : `${k} broke` }]),
				),
			},
		},
		gradingResult: {
			componentResults: Object.entries(checks).map(([metric, pass]) => ({ pass, assertion: { metric } })),
		},
	}
}

function output(rows: RowSpec[]) {
	return { results: { results: rows.map(row) } }
}

const meta = {
	skill: 'release-notes',
	at: '2026-11-10T00:00:00Z',
	verification: 'v',
	baseline: 'without the skill',
	baselineRan: true,
}
const triggerRows = (fires: boolean[]): RowSpec[] =>
	plan.cases
		.filter((item) => item.kind === 'trigger')
		.flatMap((item, index) => [0, 1, 2].map((run) => ({ case: item.id, run, fired: fires[index] as boolean })))

describe('readPromptfooOutput', () => {
	it("records the plan's portable model, and the model of each case that names its own (R161)", () => {
		const modelled = {
			...plan,
			model: 'sonnet',
			recorded: 'mid',
			cases: plan.cases.map((item) => (item.id === 'two-prs' ? { ...item, model: 'opus', recorded: 'top' } : item)),
		} as TestPlan
		const result = readPromptfooOutput(output(triggerRows([true, true, true, false, false, false])), modelled, meta)
		expect(result.model).toBe('mid')
		expect(result.cases.find((item) => item.case === 'two-prs')?.model).toBe('top')
		expect(result.cases.filter((item) => item.model).map((item) => item.case)).toEqual(['two-prs'])
		expect(readPromptfooOutput(output([]), plan, meta)).not.toHaveProperty('model')
	})

	it('records the portable judge over the execution name, and names none when the plan had no judge (R161)', () => {
		const judged = { ...plan, judge: 'sonnet', recordedJudge: 'mid' } as TestPlan
		expect(readPromptfooOutput(output([]), judged, meta).judge).toBe('mid')
		expect(readPromptfooOutput(output([]), { ...plan, recordedJudge: 'mid' } as TestPlan, meta)).not.toHaveProperty(
			'judge',
		)
	})

	it("lists the skills each outcome case's baseline runs called, and none of the runs with the skill (#566)", () => {
		const called = (label: string, run: number, skillCalls: string[]) => {
			const built = row({ case: 'two-prs', label, run, checks: { C1: true, C2: true } })
			return { ...built, response: { ...built.response, metadata: { ...built.response.metadata, skillCalls } } }
		}
		const rows = [
			called('with-skill', 0, ['release-notes', 'review']),
			called('baseline', 0, ['notes:code', 'review']),
			called('baseline', 1, ['review']),
			called('baseline', 2, []),
		]
		const result = readPromptfooOutput({ results: { results: rows } }, plan, meta)
		expect(result.baselineCalls).toEqual({ 'two-prs': ['notes:code', 'review'] })
		expect(readPromptfooOutput(output([]), plan, meta)).not.toHaveProperty('baselineCalls')
	})

	it("reads a Skill call promptfoo's provider left as an object by its name, and skips one with no name (#579)", () => {
		const built = row({ case: 'two-prs', label: 'baseline', run: 0, checks: { C1: true, C2: true } })
		const skillCalls = [{ name: 'notes:code', input: { skill: 'notes:code' }, source: 'tool' }, 'review', {}, null]
		const rows = [{ ...built, response: { ...built.response, metadata: { ...built.response.metadata, skillCalls } } }]
		expect(readPromptfooOutput({ results: { results: rows } }, plan, meta).baselineCalls).toEqual({
			'two-prs': ['notes:code', 'review'],
		})
	})

	it('fails a case of 5 runs and no threshold on 2 passes, and passes it on 3, or on all that finished (#926)', () => {
		const planned = planTest(goodSkill({ 'evals/evals.yaml': `runs: 5\n${goodEvals}` }))
		if ('problem' in planned) throw new Error(planned.problem)
		const status = (rows: RowSpec[], more: object[] = []) =>
			readPromptfooOutput(
				{ results: { results: [...output(rows).results.results, ...more] } },
				planned.plan,
				meta,
			).cases.find((item) => item.case === 'two-prs')?.status
		const runs = (passes: boolean[]) =>
			passes.map((pass, run) => ({ case: 'two-prs', run, checks: { C1: pass, C2: pass } }))
		expect(status(runs([true, true, false, false, false]))).toBe('fail')
		expect(status(runs([true, true, true, false, false]))).toBe('pass')
		// 3 runs the sandbox broke leave 2 finished: both must pass
		const broken = output([2, 3, 4].map((run) => ({ case: 'two-prs', run }))).results.results.map((made) => ({
			...made,
			response: {
				...made.response,
				metadata: { ...made.response.metadata, sandboxFault: { fault: 'bwrap-read-only-mount', text: 'bwrap' } },
			},
		}))
		expect(status(runs([true, true]), broken)).toBe('pass')
		expect(status(runs([true, false]), broken)).toBe('fail')
	})

	it('reports each trigger case and each criterion against the threshold and the baseline', () => {
		const rows: RowSpec[] = [
			...triggerRows([true, true, true, false, false, false]),
			{ case: 'two-prs', run: 0, checks: { C1: true, C2: true } },
			{ case: 'two-prs', run: 1, checks: { C1: true, C2: false } },
			{ case: 'two-prs', run: 2, checks: { C1: true, C2: false } },
			...[0, 1, 2].map((run) => ({ case: 'two-prs', label: 'baseline', run, checks: { C1: false, C2: true } })),
		]
		const result = readPromptfooOutput(output(rows), plan, meta)
		expect(result.trigger.map((item) => item.status)).toEqual(['pass', 'pass', 'pass', 'pass', 'pass', 'pass'])
		expect(result.criteria).toEqual([
			{ id: 'C1', status: 'pass', passed: 3, ran: 3, baseline: { passed: 0, ran: 3 } },
			{
				id: 'C2',
				status: 'fail',
				passed: 1,
				ran: 3,
				baseline: { passed: 3, ran: 3 },
				failures: [
					{ case: 'two-prs', run: 2, output: 'C2 broke' },
					{ case: 'two-prs', run: 3, output: 'C2 broke' },
				],
			},
		])
		// a case counts the runs that went right: every criterion it tests passed, or the trigger went as expected
		// and keeps each criterion it tests as its own runs decided it, which its expected entry records (R181)
		expect(result.cases.at(-1)).toEqual({
			case: 'two-prs',
			cost: { skill: { runs: 3, total: 0.003, max: 0.001 }, baseline: { runs: 3, total: 0.003, max: 0.001 } },
			status: 'fail',
			passed: 1,
			ran: 3,
			criteria: {
				C1: { status: 'pass', passed: 3, ran: 3, baseline: { passed: 0, ran: 3 } },
				C2: { status: 'fail', passed: 1, ran: 3, baseline: { passed: 3, ran: 3 } },
			},
			baselineRuns: 3,
		})
		expect(result.cases[0]).toEqual({
			case: 'trigger-1',
			status: 'pass',
			passed: 3,
			ran: 3,
			cost: { skill: { runs: 3, total: 0.003, max: 0.001 } },
		})
		expect(result.cost).toBe(0.024)
	})

	it('counts the cost a run stopped at the cost cap reached (#394)', () => {
		const capped = row({ case: 'two-prs', run: 0, error: 'Exceeded the run cost cap: about $0.60 of $0.50' })
		;(capped as { cost?: number }).cost = 0.6
		const result = readPromptfooOutput({ results: { results: [capped] } }, plan, meta)
		expect(result.cases.find((item) => item.case === 'two-prs')?.cost).toEqual({
			skill: { runs: 1, total: 0.6, max: 0.6 },
		})
	})

	it('saves the reply as the failure output when the failed check gives no detail', () => {
		const silent = row({ case: 'two-prs', run: 0, checks: { C1: true, C2: false } })
		silent.response.metadata.checks.C2 = { pass: false, detail: '' }
		const result = readPromptfooOutput({ results: { results: [silent] } }, plan, meta)
		expect(result.criteria.find((item) => item.id === 'C2')?.failures).toEqual([
			{ case: 'two-prs', run: 1, output: 'out' },
		])
	})

	it('fails a trigger case that fires on a near miss or misses its request', () => {
		const result = readPromptfooOutput(output(triggerRows([false, true, true, true, false, false])), plan, meta)
		expect(result.trigger.map((item) => item.status)).toEqual(['fail', 'pass', 'pass', 'fail', 'pass', 'pass'])
	})

	it('counts a run that errored as not run, never as a pass (R32)', () => {
		const rows: RowSpec[] = [
			{ case: 'two-prs', run: 0, error: 'max turns reached', checks: { C1: true, C2: true } },
			{ case: 'two-prs', run: 1, error: 'max turns reached' },
			{ case: 'two-prs', run: 2, checks: { C1: true, C2: true } },
		]
		const result = readPromptfooOutput(output(rows), plan, meta)
		expect(result.criteria[0]).toMatchObject({ id: 'C1', status: 'fail', passed: 1, ran: 1 })
		expect(result.notRun).toContainEqual({
			case: 'two-prs (with-skill, run 1)',
			reason: 'max turns reached',
			kind: 'failed',
		})
		expect(result.trigger[0]).toMatchObject({ status: 'not-run', ran: 0 })
	})

	it('lists what each run tried that its containment refused, naming the run (R107)', () => {
		const rows = output([{ case: 'two-prs', run: 1, checks: { C1: true, C2: true } }])
		const first = rows.results.results[0] as { response: { metadata: Record<string, unknown> } }
		first.response.metadata['blocked'] = [
			{ what: 'read', target: '/home/me/.ssh/id_rsa' },
			{ what: 'network', target: 'example.com' },
		]
		const result = readPromptfooOutput(rows, plan, meta)
		expect(result.blocked).toEqual([
			{ case: 'two-prs', arm: 'skill', run: 2, what: 'read', target: '/home/me/.ssh/id_rsa' },
			{ case: 'two-prs', arm: 'skill', run: 2, what: 'network', target: 'example.com' },
		])
		expect(readPromptfooOutput(output([{ case: 'two-prs', run: 0 }]), plan, meta).blocked).toBeUndefined()
	})

	it('leaves the baseline out when it did not run (R35)', () => {
		const result = readPromptfooOutput(output([{ case: 'two-prs', run: 0, checks: { C1: true, C2: true } }]), plan, {
			...meta,
			baselineRan: false,
		})
		expect(result.criteria[0]).not.toHaveProperty('baseline')
	})
})

describe('notRunKind (#327)', () => {
	it('reads the kind a result records', () => {
		expect(notRunKind({ case: 'post-it', reason: 'x', kind: 'skipped' })).toBe('skipped')
		expect(notRunKind({ case: 'post-it', reason: 'x', kind: 'failed' })).toBe('failed')
	})

	it('reads an entry saved before the kind as a failure when it names a run, else as a skip', () => {
		expect(notRunKind({ case: 'two-prs (with-skill, run 2)', reason: 'Not logged in' })).toBe('failed')
		expect(notRunKind({ case: 'trigger-1 (baseline, run 1)', reason: 'time limit' })).toBe('failed')
		expect(notRunKind({ case: 'post-to-github', reason: 'outside effect' })).toBe('skipped')
	})

	it('names the kind in the text line', () => {
		expect(notRunLine({ case: 'post-it', reason: 'outside effect', kind: 'skipped' })).toBe(
			'skipped: post-it — outside effect',
		)
		expect(notRunLine({ case: 'two-prs (with-skill, run 1)', reason: 'Not logged in', kind: 'failed' })).toBe(
			'failed to run: two-prs (with-skill, run 1) — Not logged in',
		)
	})
})

describe('shortReason (R137)', () => {
	it('drops the Agent SDK wrappers and keeps the first line', () => {
		expect(
			shortReason(
				'Error calling Claude Agent SDK: Error: Claude Code returned an error result: Reached maximum number of turns (2)\n    at stack',
			),
		).toBe('Reached maximum number of turns (2)')
	})

	it('keeps a reason with no wrapper, and cuts a long one', () => {
		expect(shortReason('time limit')).toBe('time limit')
		const long = shortReason(`Error: ${'x'.repeat(400)}`)
		expect(long).toHaveLength(160)
		expect(long.endsWith('…')).toBe(true)
		expect(shortReason('\n')).toBe('no reason given')
	})

	it('is the reason a saved result gives for an errored run', () => {
		const result = readPromptfooOutput(
			output([
				{
					case: 'two-prs',
					run: 0,
					error: 'Error calling Claude Agent SDK: Error: Claude Code returned an error result: Not logged in',
				},
			]),
			plan,
			meta,
		)
		expect(result.notRun).toContainEqual({
			case: 'two-prs (with-skill, run 1)',
			reason: 'Not logged in',
			kind: 'failed',
		})
	})
})

describe('readReplies tool calls (#497)', () => {
	it('keeps the ordered tool calls of a run beside its reply', () => {
		const calls = [
			{ name: 'Read', input: { file_path: 'a' } },
			{ name: 'Bash', input: { command: 'x' }, error: true as const },
		]
		const rows = output([{ case: 'c', run: 0, checks: { C1: true }, reply: 'ok' }]) as any
		rows.results.results[0].response.metadata.toolCalls = calls
		expect(readReplies(rows)[0]?.toolCalls).toEqual(calls)
	})
})

describe('readReplies (R138)', () => {
	it('keeps the whole reply of every run, passed, failed, or errored, in both arms', () => {
		const long = 'y'.repeat(5000)
		const replies = readReplies(
			output([
				{ case: 'two-prs', run: 0, checks: { C1: true, C2: true }, reply: 'all good' },
				{ case: 'two-prs', run: 1, checks: { C1: true, C2: false }, reply: long },
				{ case: 'two-prs', run: 2, error: 'Error: time limit' },
				{ case: 'two-prs', label: 'baseline', run: 0, checks: { C1: false }, reply: 'no skill' },
				{ case: 'trigger-1', run: 0, fired: true, reply: 'fired' },
				{ case: 'trigger-1', label: 'baseline', run: 0 },
			]),
		)
		expect(replies).toEqual([
			{
				case: 'two-prs',
				arm: 'with-skill',
				run: 1,
				outcome: 'pass',
				reply: 'all good',
				criteria: { C1: { pass: true }, C2: { pass: true } },
			},
			{
				case: 'two-prs',
				arm: 'with-skill',
				run: 2,
				outcome: 'fail',
				reply: long,
				criteria: { C1: { pass: true }, C2: { pass: false, detail: 'C2 broke' } },
			},
			{
				case: 'two-prs',
				arm: 'with-skill',
				run: 3,
				outcome: 'not run',
				reason: 'time limit',
				error: 'Error: time limit',
				reply: 'out',
			},
			{
				case: 'two-prs',
				arm: 'baseline',
				run: 1,
				outcome: 'fail',
				reply: 'no skill',
				criteria: { C1: { pass: false, detail: 'C1 broke' } },
			},
			{ case: 'trigger-1', arm: 'with-skill', run: 1, outcome: 'fired', reply: 'fired' },
		])
	})

	it('records an outcome run that checked no criterion as not checked, never pass (#555)', () => {
		const replies = readReplies(output([{ case: 'empty', run: 0, checks: {}, reply: 'done' }]))
		expect(replies.map((item) => item.outcome)).toEqual(['not checked'])
	})
})

describe('compareWithPrevious', () => {
	const result = (cases: TestResult['cases']): TestResult => ({
		...readPromptfooOutput(output([]), plan as TestPlan, meta),
		cases,
	})

	it('lists the cases that changed between pass and fail (R26)', () => {
		const now = compareWithPrevious(
			result([
				{ case: 'a', status: 'pass' },
				{ case: 'b', status: 'fail' },
				{ case: 'c', status: 'not-run' },
			]),
			result([
				{ case: 'a', status: 'fail' },
				{ case: 'b', status: 'fail' },
				{ case: 'c', status: 'pass' },
			]),
		)
		expect(now.changed).toEqual([{ case: 'a', from: 'fail', to: 'pass' }])
	})

	it('says which result it compared with', () => {
		const a = result([{ case: 'a', status: 'pass' }])
		expect(compareWithPrevious(a, a)).toMatchObject({ comparedWith: 'previous', changed: [] })
		expect(compareWithPrevious(a, a, 'expected')).toMatchObject({ comparedWith: 'expected' })
	})

	it('says when there is no previous result', () => {
		expect(compareWithPrevious(result([]), undefined)).toMatchObject({ noPrevious: true })
	})

	it('lists the cases that ran whose model differs from the compared result, an unrecorded one as unknown (R161)', () => {
		const now = {
			...result([
				{ case: 'a', status: 'pass' },
				{ case: 'b', status: 'pass', model: 'opus' },
				{ case: 'c', status: 'pass', model: 'haiku' },
				{ case: 'd', status: 'not-run' },
			]),
			model: 'sonnet',
		}
		const before = {
			...result([
				{ case: 'a', status: 'pass' },
				{ case: 'b', status: 'pass' },
				{ case: 'c', status: 'pass', model: 'haiku' },
				{ case: 'd', status: 'pass' },
			]),
			model: 'sonnet',
		}
		expect(compareWithPrevious(now, before).modelChanged).toEqual([{ case: 'b', from: 'sonnet', to: 'opus' }])
		const { model: _model, ...unrecorded } = before
		expect(compareWithPrevious(now, unrecorded as TestResult).modelChanged).toEqual([
			{ case: 'a', from: 'unknown', to: 'sonnet' },
			{ case: 'b', from: 'unknown', to: 'opus' },
		])
		expect(compareWithPrevious(now, now)).not.toHaveProperty('modelChanged')
	})
})

describe('compareWithHistory', () => {
	const base = readPromptfooOutput(output([]), plan as TestPlan, meta)
	const at = (n: number) => `2026-11-0${n}T00:00:00.000Z`
	const result = (n: number, cases: TestResult['cases'], trigger: TestResult['trigger'] = []): TestResult => ({
		...base,
		at: at(n),
		cases,
		trigger,
	})

	it('names each case whose pass rate moved across the kept accepted results and this run, oldest first', () => {
		const history = [
			result(1, [{ case: 'a', status: 'pass', passed: 3, ran: 3 }]),
			result(2, [{ case: 'a', status: 'pass', passed: 3, ran: 3 }]),
		]
		const now = compareWithHistory(
			result(3, [
				{ case: 'a', status: 'pass', passed: 2, ran: 3 },
				{ case: 'b', status: 'pass', passed: 3, ran: 3 },
			]),
			history,
		)
		expect(now.moved).toEqual([
			{
				case: 'a',
				rates: [
					{ at: at(1), passed: 3, ran: 3 },
					{ at: at(2), passed: 3, ran: 3 },
					{ at: at(3), passed: 2, ran: 3 },
				],
				inconclusive: true,
			},
		])
	})

	it('calls a moved case inconclusive only while no two of its rates differ by more than chance (#906)', () => {
		const moved = (...passed: number[]) => {
			const [last, ...history] = passed
				.map((count, index) => result(index + 1, [{ case: 'a', status: 'pass', passed: count, ran: 5 }]))
				.reverse()
			return compareWithHistory(last as TestResult, history.reverse()).moved?.[0]
		}
		expect(moved(5, 3)).toMatchObject({ inconclusive: true })
		expect(moved(5, 0)).not.toHaveProperty('inconclusive')
		expect(moved(5, 0, 1)).not.toHaveProperty('inconclusive')
	})

	it('names a case that moved and came back, and treats equal rates over different run counts as unmoved', () => {
		const now = compareWithHistory(result(3, [{ case: 'a', status: 'pass', passed: 2, ran: 2 }]), [
			result(1, [{ case: 'a', status: 'pass', passed: 3, ran: 3 }]),
		])
		expect(now).not.toHaveProperty('moved')
		const back = compareWithHistory(result(3, [{ case: 'a', status: 'pass', passed: 3, ran: 3 }]), [
			result(1, [{ case: 'a', status: 'pass', passed: 3, ran: 3 }]),
			result(2, [{ case: 'a', status: 'fail', passed: 1, ran: 3 }]),
		])
		expect(back.moved?.map((item) => item.case)).toEqual(['a'])
	})

	it('reads a trigger case from an older result whose cases carry no counts', () => {
		const old = result(
			1,
			[{ case: 'trigger-1', status: 'pass' }],
			[{ case: 'trigger-1', prompt: 'p', expect: 'skip', fired: 0, ran: 3, status: 'pass' }],
		)
		expect(caseRates(old).get('trigger-1')).toEqual({ passed: 3, ran: 3 })
		const now = compareWithHistory(result(2, [{ case: 'trigger-1', status: 'fail', passed: 1, ran: 3 }]), [old])
		expect(now.moved?.[0]?.rates.map((rate) => rate.passed)).toEqual([3, 1])
	})

	it('skips results that hold no count for a case, and leaves moved out with no history', () => {
		const now = result(2, [{ case: 'a', status: 'pass', passed: 3, ran: 3 }])
		expect(compareWithHistory(now, [])).not.toHaveProperty('moved')
		expect(compareWithHistory(now, [result(1, [{ case: 'a', status: 'fail' }])])).not.toHaveProperty('moved')
	})

	it('compares a partial run for its own cases alone', () => {
		const history = [
			result(1, [
				{ case: 'a', status: 'pass', passed: 3, ran: 3 },
				{ case: 'b', status: 'pass', passed: 3, ran: 3 },
			]),
		]
		const now = compareWithHistory(
			{
				...result(2, [
					{ case: 'a', status: 'pass', passed: 1, ran: 3 },
					{ case: 'b', status: 'pass', passed: 1, ran: 3 },
				]),
				partial: { cases: ['b'] },
			},
			history,
		)
		expect(now.moved?.map((item) => item.case)).toEqual(['b'])
	})
})

describe('a partial result (R176)', () => {
	const partialPlan: TestPlan = {
		...plan,
		only: ['two-prs'],
		cases: plan.cases.filter((item) => item.id === 'two-prs'),
	}
	const rows: RowSpec[] = [0, 1, 2].map((run) => ({ case: 'two-prs', run, checks: { C1: true, C2: true } }))

	it('names the cases it covers and holds only them', () => {
		const result = readPromptfooOutput(output(rows), partialPlan, meta)
		expect(result.partial).toEqual({ cases: ['two-prs'] })
		expect(result.cases.map((item) => item.case)).toEqual(['two-prs'])
		expect(result.trigger).toEqual([])
		expect(readPromptfooOutput(output(rows), plan, meta).partial).toBeUndefined()
	})

	it('shows no case it did not run as changed', () => {
		const result = readPromptfooOutput(output(rows), partialPlan, meta)
		const before: TestResult = {
			...result,
			partial: undefined as never,
			cases: [
				{ case: 'trigger-1', status: 'pass' },
				{ case: 'two-prs', status: 'fail' },
			],
		}
		expect(compareWithPrevious(result, before, 'expected').changed).toEqual([
			{ case: 'two-prs', from: 'fail', to: 'pass' },
		])
	})
})

describe('sandbox failures (R154)', () => {
	const bwrap =
		"bwrap: Can't create file at /tmp/skill-test-plugin-Xa1b2C/references/.claude/launch.json: Read-only file system"
	const broke = (spec: RowSpec) => {
		const made = row(spec) as ReturnType<typeof row> & { response: { metadata: Record<string, unknown> } }
		made.response.metadata['sandboxFault'] = { fault: 'bwrap-read-only-mount', text: bwrap }
		return made
	}
	const rows = () => [
		row({ case: 'two-prs', run: 0, checks: { C1: true, C2: true } }),
		broke({ case: 'two-prs', run: 1, checks: { C1: false, C2: false } }),
		broke({ case: 'two-prs', run: 2, checks: { C1: false, C2: false } }),
		broke({ case: 'two-prs', label: 'baseline', run: 0, checks: { C1: false, C2: false } }),
		row({ case: 'two-prs', label: 'baseline', run: 1, checks: { C1: false, C2: true } }),
	]

	it('leaves a run the sandbox broke out of every pass rate, and lists it with its arm and fault', () => {
		const result = readPromptfooOutput({ results: { results: rows() } }, plan, meta)
		// the one run the sandbox left whole passed: the threshold holds over that run alone
		expect(result.criteria[0]).toMatchObject({
			id: 'C1',
			status: 'pass',
			passed: 1,
			ran: 1,
			baseline: { passed: 0, ran: 1 },
		})
		expect(result.criteria[0]?.failures).toBeUndefined()
		expect(result.cases.find((item) => item.case === 'two-prs')).toMatchObject({
			case: 'two-prs',
			status: 'pass',
			passed: 1,
			ran: 1,
			sandboxFailed: 2,
		})
		expect(result.sandboxFailures).toEqual([
			{ case: 'two-prs', arm: 'skill', run: 2, fault: 'bwrap-read-only-mount', text: bwrap },
			{ case: 'two-prs', arm: 'skill', run: 3, fault: 'bwrap-read-only-mount', text: bwrap },
			{ case: 'two-prs', arm: 'baseline', run: 1, fault: 'bwrap-read-only-mount', text: bwrap },
		])
		expect(result.notRun).toEqual([])
	})

	it('reports a case whose every run the sandbox broke as not run, never as a fail', () => {
		const all = [0, 1, 2].map((run) => broke({ case: 'two-prs', run, checks: { C1: false, C2: false } }))
		const result = readPromptfooOutput({ results: { results: all } }, plan, meta)
		expect(result.cases.find((item) => item.case === 'two-prs')).toMatchObject({
			case: 'two-prs',
			status: 'not-run',
			sandboxFailed: 3,
		})
		expect(result.criteria[0]).toMatchObject({ status: 'not-run', passed: 0, ran: 0 })
	})

	it('recognizes the fault in a run error too, as a sandbox failure rather than a run not run', () => {
		const result = readPromptfooOutput(
			output([{ case: 'two-prs', run: 0, error: `Error calling Claude Agent SDK: Error: ${bwrap}` }]),
			plan,
			meta,
		)
		expect(result.sandboxFailures).toMatchObject([{ case: 'two-prs', arm: 'skill', run: 1, text: bwrap }])
		expect(result.notRun).toEqual([])
	})

	it('still fails a case on its other runs when the sandbox broke one of them', () => {
		const result = readPromptfooOutput(
			{
				results: {
					results: [
						row({ case: 'two-prs', run: 0, checks: { C1: true, C2: false } }),
						row({ case: 'two-prs', run: 1, checks: { C1: true, C2: false } }),
						broke({ case: 'two-prs', run: 2, checks: { C1: true, C2: true } }),
					],
				},
			},
			plan,
			meta,
		)
		expect(result.criteria.map((item) => [item.id, item.status, item.passed, item.ran])).toEqual([
			['C1', 'pass', 2, 2],
			['C2', 'fail', 0, 2],
		])
	})

	it('still counts a run that errored for a reason it cannot name as not run (R32)', () => {
		const result = readPromptfooOutput(output([{ case: 'two-prs', run: 0, error: 'socket hang up' }]), plan, meta)
		expect(result.sandboxFailures).toBeUndefined()
		expect(result.notRun).toContainEqual({
			case: 'two-prs (with-skill, run 1)',
			reason: 'socket hang up',
			kind: 'failed',
		})
	})

	it('leaves the fields out when no run was a sandbox failure', () => {
		const result = readPromptfooOutput(
			output([{ case: 'two-prs', run: 0, checks: { C1: true, C2: true } }]),
			plan,
			meta,
		)
		expect(result).not.toHaveProperty('sandboxFailures')
		expect(result.cases.find((item) => item.case === 'two-prs')).not.toHaveProperty('sandboxFailed')
	})

	it('gives the reply of a sandbox failure that outcome, with the fault text as its reason', () => {
		const replies = readReplies({ results: { results: rows() } })
		expect(replies[1]).toMatchObject({
			case: 'two-prs',
			arm: 'with-skill',
			run: 2,
			outcome: 'sandbox failure',
			reason: bwrap,
		})
		expect(replies[1]).not.toHaveProperty('criteria')
		expect(replies[0]?.outcome).toBe('pass')
	})

	it('compares a result saved before sandbox failures were recorded with one that has them', () => {
		const old: TestResult = {
			...readPromptfooOutput(output([{ case: 'two-prs', run: 0, checks: { C1: true, C2: true } }]), plan, meta),
			at: '2026-11-01T00:00:00Z',
		}
		const now = readPromptfooOutput({ results: { results: rows() } }, plan, { ...meta, at: '2026-11-12T00:00:00Z' })
		expect(caseRates(old).get('two-prs')).toEqual({ passed: 1, ran: 1 })
		expect(compareWithHistory(now, [old]).moved).toBeUndefined()
		expect(compareWithPrevious(now, old, 'expected').changed).toEqual([{ case: 'two-prs', from: 'fail', to: 'pass' }])
	})
})

describe('setup script failures (R156)', () => {
	const failed = (spec: RowSpec) => {
		const made = row({ ...spec, error: 'setup script failed: no such branch: main' }) as ReturnType<typeof row> & {
			response: { metadata: Record<string, unknown> }
		}
		made.response.metadata['setupFailed'] = { text: 'preparing\nno such branch: main' }
		return made
	}

	it('lists a run whose setup script failed as not run, with its reason, and leaves it out of every pass rate', () => {
		const rows = [
			row({ case: 'two-prs', run: 0, checks: { C1: true, C2: true } }),
			failed({ case: 'two-prs', run: 1 }),
			failed({ case: 'two-prs', run: 2 }),
		]
		const result = readPromptfooOutput({ results: { results: rows } }, plan, meta)
		expect(result.criteria[0]).toMatchObject({ id: 'C1', status: 'pass', passed: 1, ran: 1 })
		expect(result.cases.find((item) => item.case === 'two-prs')).toMatchObject({ status: 'pass', passed: 1, ran: 1 })
		expect(result.notRun).toEqual([
			{ case: 'two-prs (with-skill, run 2)', reason: 'setup script failed: no such branch: main', kind: 'failed' },
			{ case: 'two-prs (with-skill, run 3)', reason: 'setup script failed: no such branch: main', kind: 'failed' },
		])
	})

	it("keeps the script's whole output in the run's reply", () => {
		const replies = readReplies({ results: { results: [failed({ case: 'two-prs', run: 0 })] } })
		expect(replies[0]).toMatchObject({
			outcome: 'not run',
			reason: 'setup script failed: no such branch: main',
			error: 'preparing\nno such branch: main',
		})
	})
})

describe('guard cases (R160)', () => {
	const guarded: TestPlan = {
		...plan,
		cases: plan.cases.map((item) => (item.id === 'two-prs' ? { ...item, guard: true as const } : item)),
	}
	const both = (skill: boolean, baseline: boolean): RowSpec[] => [
		...[0, 1, 2].map((run) => ({ case: 'two-prs', run, checks: { C1: skill, C2: skill } })),
		...[0, 1, 2].map((run) => ({ case: 'two-prs', label: 'baseline', run, checks: { C1: baseline, C2: baseline } })),
	]

	it('marks a guard case and the criteria only guards test, and counts its baseline runs', () => {
		const result = readPromptfooOutput(output(both(true, true)), guarded, meta)
		expect(result.cases.find((item) => item.case === 'two-prs')).toMatchObject({
			case: 'two-prs',
			status: 'pass',
			passed: 3,
			ran: 3,
			guard: true,
			baseline: { passed: 3, ran: 3 },
		})
		expect(result.criteria.filter((item) => item.guard).map((item) => item.id)).toEqual(['C1', 'C2'])
	})

	it('still fails a guard case whose runs with the skill fail', () => {
		const result = readPromptfooOutput(output(both(false, true)), guarded, meta)
		expect(result.cases.find((item) => item.case === 'two-prs')).toMatchObject({ status: 'fail', guard: true })
		expect(result.criteria[0]).toMatchObject({ id: 'C1', status: 'fail', guard: true })
	})

	it('marks nothing when no case is a guard, and leaves the baseline count out when the baseline did not run', () => {
		const plain = readPromptfooOutput(output(both(true, true)), plan, meta)
		expect(plain.cases.find((item) => item.case === 'two-prs')).not.toHaveProperty('guard')
		expect(plain.criteria.some((item) => item.guard)).toBe(false)
		const alone = readPromptfooOutput(output(both(true, true)), guarded, { ...meta, baselineRan: false })
		expect(alone.cases.find((item) => item.case === 'two-prs')).not.toHaveProperty('baseline')
	})
})

describe('a reused baseline topped up to the run count (#568)', () => {
	it('adds the new baseline runs to the reused ones: counts and cost over 5 runs, and says how many of each', () => {
		const five: TestPlan = {
			...plan,
			runs: 5,
			threshold: 4,
			cases: plan.cases.map((item) =>
				item.id === 'two-prs'
					? {
							...item,
							baselineFrom: {
								at: '2026-11-01T00:00:00Z',
								runs: 3,
								criteria: { C1: { passed: 1, ran: 3 }, C2: { passed: 3, ran: 3 } },
								cost: { runs: 3, total: 0.3, max: 0.1 },
							},
						}
					: item,
			),
		}
		const result = readPromptfooOutput(
			output([
				...[0, 1, 2, 3, 4].map((run) => ({ case: 'two-prs', run, checks: { C1: true, C2: true } })),
				...[0, 1].map((run) => ({ case: 'two-prs', label: 'baseline', run, checks: { C1: true, C2: false } })),
			]),
			five,
			meta,
		)
		const item = result.cases.find((c) => c.case === 'two-prs')
		expect(item?.criteria).toEqual({
			C1: { status: 'pass', passed: 5, ran: 5, baseline: { passed: 3, ran: 5 } },
			C2: { status: 'pass', passed: 5, ran: 5, baseline: { passed: 3, ran: 5 } },
		})
		expect(item?.baselineRuns).toBe(5)
		expect(item?.baselineReused).toEqual({ at: '2026-11-01T00:00:00Z', runs: 3, added: 2 })
		expect(item?.cost?.baseline).toEqual({ runs: 5, total: 0.302, max: 0.1 })
		expect(result.baselineReused).toEqual([{ case: 'two-prs', from: '2026-11-01T00:00:00Z', runs: 3, added: 2 }])
		expect(result.criteria.find((c) => c.id === 'C1')?.baseline).toEqual({ passed: 3, ran: 5 })
	})
})

describe('criteria the baseline passes too (#464)', () => {
	const easy = plan.cases.find((item) => item.id === 'two-prs') as TestPlan['cases'][number]
	const twoCases: TestPlan = { ...plan, cases: [...plan.cases, { ...easy, id: 'hard' }] }
	const runs = (id: string, label: string, checks: Record<string, boolean>): RowSpec[] =>
		[0, 1, 2].map((run) => ({ case: id, label, run, checks }))

	it('names each criterion the baseline passes at the threshold, with the cases, judged case by case', () => {
		const result = readPromptfooOutput(
			output([
				...runs('two-prs', 'with-skill', { C1: true, C2: true }),
				...runs('two-prs', 'baseline', { C1: true, C2: false }),
				...runs('hard', 'with-skill', { C1: true, C2: true }),
				...runs('hard', 'baseline', { C1: false, C2: false }),
			]),
			twoCases,
			meta,
		)
		expect(result.baselinePasses).toEqual([{ criterion: 'C1', cases: ['two-prs'] }])
	})

	it('counts a baseline that meets the threshold though it passes less often than the skill', () => {
		const baseline = [0, 1, 2].map((run) => ({
			case: 'two-prs',
			label: 'baseline',
			run,
			checks: { C1: run < 2, C2: false },
		}))
		const result = readPromptfooOutput(
			output([...runs('two-prs', 'with-skill', { C1: true, C2: true }), ...baseline]),
			plan,
			meta,
		)
		expect(result.baselinePasses).toEqual([{ criterion: 'C1', cases: ['two-prs'] }])
	})

	it('flags no guard case, no criterion the skill fails, and nothing when the baseline is not a run without the skill', () => {
		const rows = output([
			...runs('two-prs', 'with-skill', { C1: true, C2: false }),
			...runs('two-prs', 'baseline', { C1: true, C2: true }),
		])
		const guarded: TestPlan = {
			...plan,
			cases: plan.cases.map((item) => (item.id === 'two-prs' ? { ...item, guard: true as const } : item)),
		}
		expect(readPromptfooOutput(rows, guarded, meta)).not.toHaveProperty('baselinePasses')
		expect(readPromptfooOutput(rows, plan, meta).baselinePasses).toEqual([{ criterion: 'C1', cases: ['two-prs'] }])
		expect(readPromptfooOutput(rows, plan, { ...meta, baseline: 'the skill at /old' })).not.toHaveProperty(
			'baselinePasses',
		)
		expect(readPromptfooOutput(rows, plan, { ...meta, baselineRan: false })).not.toHaveProperty('baselinePasses')
	})

	it('judges a reused baseline over more runs than the plan by its pass rate, since the threshold is set for the plan (#568)', () => {
		// 3 runs at a threshold of 2: a baseline recorded over 5 runs passes at the threshold at 4 of 5, not at 3 of 5
		const reusing = (passed: number): TestPlan => ({
			...plan,
			cases: plan.cases.map((item) =>
				item.id === 'two-prs'
					? {
							...item,
							baselineFrom: {
								at: '2026-11-01T00:00:00Z',
								runs: 5,
								criteria: { C1: { passed, ran: 5 }, C2: { passed: 0, ran: 5 } },
							},
						}
					: item,
			),
		})
		const rows = output(runs('two-prs', 'with-skill', { C1: true, C2: true }))
		const three = readPromptfooOutput(rows, reusing(3), meta)
		expect(three.cases.find((item) => item.case === 'two-prs')?.criteria?.['C1']?.baseline).toEqual({
			passed: 3,
			ran: 5,
		})
		expect(three).not.toHaveProperty('baselinePasses')
		expect(readPromptfooOutput(rows, reusing(4), meta).baselinePasses).toEqual([
			{ criterion: 'C1', cases: ['two-prs'] },
		])
		expect(three.baselineReused).toEqual([{ case: 'two-prs', from: '2026-11-01T00:00:00Z', runs: 5 }])
	})

	it('warns in the text report, naming the criterion, its cases, and the two ways out', () => {
		const line = baselinePassLine({ criterion: 'C2', cases: ['a', 'b'] })
		expect(line).toMatch(/^warning: baseline-passes: C2 passes without the skill too in a, b; draft a harder case/)
		expect(line).toContain('mark the cases `guard: true`')
	})
})

describe('the usage limit (R162)', () => {
	const limitText = "You've hit your 5-hour limit · resets 4:40am (America/Los_Angeles)"
	const reached = (spec: RowSpec, started = true) => {
		const made = row({ ...spec, error: started ? `Claude Code returned an error result: ${limitText}` : undefined })
		const meta = made.response.metadata as Record<string, unknown>
		meta['limitReached'] = { text: limitText, resets: '4:40am (America/Los_Angeles)', started }
		if (!started) (made.response as Record<string, unknown>)['error'] = `limit reached: ${limitText}`
		return made
	}
	const rows = () => [
		row({ case: 'two-prs', run: 0, checks: { C1: true, C2: true } }),
		reached({ case: 'two-prs', run: 1 }),
		reached({ case: 'two-prs', run: 2 }, false),
		row({ case: 'two-prs', label: 'baseline', run: 0, checks: { C1: false, C2: false } }),
		reached({ case: 'two-prs', label: 'baseline', run: 1 }, false),
	]

	it('marks the result incomplete, with the message, when it resets, and every run left', () => {
		const result = readPromptfooOutput({ results: { results: rows() } }, plan, meta)
		expect(result.incomplete).toEqual({
			reason: 'limit reached',
			text: limitText,
			resets: '4:40am (America/Los_Angeles)',
			left: [
				{ case: 'two-prs', arm: 'skill', run: 2 },
				{ case: 'two-prs', arm: 'skill', run: 3 },
				{ case: 'two-prs', arm: 'baseline', run: 2 },
			],
		})
		expect(result.notRun).toEqual([])
		expect(result.sandboxFailures).toBeUndefined()
	})

	it('leaves the runs the limit ended or never started out of every pass rate', () => {
		const result = readPromptfooOutput({ results: { results: rows() } }, plan, meta)
		expect(result.criteria[0]).toMatchObject({ id: 'C1', passed: 1, ran: 1, baseline: { passed: 0, ran: 1 } })
		expect(result.cases.find((item) => item.case === 'two-prs')).toMatchObject({
			case: 'two-prs',
			status: 'pass',
			passed: 1,
			ran: 1,
		})
	})

	it('reports a case none of whose runs finished as not run, never as a fail', () => {
		const result = readPromptfooOutput(
			{ results: { results: [0, 1, 2].map((run) => reached({ case: 'two-prs', run }, run > 0)) } },
			plan,
			meta,
		)
		expect(result.cases.find((item) => item.case === 'two-prs')).toMatchObject({ case: 'two-prs', status: 'not-run' })
		expect(result.criteria[0]).toMatchObject({ status: 'not-run', ran: 0 })
	})

	it('recognizes the message in a run error the provider did not mark, as from another engine', () => {
		const result = readPromptfooOutput(output([{ case: 'two-prs', run: 0, error: `Error: ${limitText}` }]), plan, meta)
		expect(result.incomplete).toMatchObject({ text: limitText, left: [{ case: 'two-prs', arm: 'skill', run: 1 }] })
		expect(result.notRun).toEqual([])
	})

	it('leaves incomplete out when no run reached the limit', () => {
		const result = readPromptfooOutput(output([{ case: 'two-prs', run: 0, error: 'time limit' }]), plan, meta)
		expect(result).not.toHaveProperty('incomplete')
	})

	it('gives the reply of such a run that outcome, with the message as its reason', () => {
		const replies = readReplies({ results: { results: rows() } })
		expect(replies[1]).toMatchObject({ outcome: 'limit reached', reason: limitText })
		expect(replies[2]).toMatchObject({ outcome: 'limit reached', reason: limitText })
	})

	it('keeps the fields a result is read from in the rows it saves for a resume (R163)', () => {
		const kept = readRows({ results: { results: rows().map((item) => ({ ...item, extra: 'dropped' })) } })
		expect(kept[0]).not.toHaveProperty('extra')
		expect(readPromptfooOutput({ results: { results: kept } }, plan, meta)).toEqual(
			readPromptfooOutput({ results: { results: rows() } }, plan, meta),
		)
		expect(kept.map(limitReached)).toEqual([false, true, true, false, true])
	})
})

describe('modelChanges and the model a run actually used (#567)', () => {
	const result = (model: string, actualModel?: string): TestResult =>
		({
			version: 1,
			skill: 's',
			at: 'a',
			verification: 'v',
			model,
			...(actualModel ? { actualModel } : {}),
			runs: 3,
			threshold: 2,
			baseline: 'without the skill',
			trigger: [],
			criteria: [],
			cases: [{ case: 'c', status: 'pass' }],
			notRun: [],
		}) as TestResult

	it('reads a new model behind the same alias as a change of model', () => {
		expect(modelChanges(result('sonnet', 'claude-sonnet-6'), result('sonnet', 'claude-sonnet-5-5'))).toEqual([
			{ case: 'c', from: 'claude-sonnet-5-5', to: 'claude-sonnet-6' },
		])
	})

	it('compares the names passed when either result records no model ID, so a result from before reads no change', () => {
		expect(modelChanges(result('sonnet', 'claude-sonnet-5-5'), result('sonnet'))).toEqual([])
		expect(modelChanges(result('opus', 'claude-opus-5-5'), result('sonnet'))).toEqual([
			{ case: 'c', from: 'sonnet', to: 'opus' },
		])
	})
})
