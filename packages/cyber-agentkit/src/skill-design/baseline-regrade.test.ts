import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { parse } from 'yaml'
import { regradePlanBaselines, withRegradedReplies } from './baseline-regrade.js'
import type { PromptfooRun } from './skill-test.js'
import { type SkillTestHarness, skillTestHarness } from './skill-test-harness.js'
import type { PlannedCase, TestPlan } from './test-plan.js'
import type { Reply } from './test-result.js'

const harness = skillTestHarness('claude-code') as SkillTestHarness
const at = '2026-12-01T00:00:00.000Z'

const outcome: PlannedCase = {
	id: 'two-prs',
	kind: 'outcome',
	prompt: 'write the notes',
	rubrics: { C1: [{ contains: 'x' }] },
	judged: { C2: 'names each PR by number' },
	baselineRegrade: {
		at,
		runs: 3,
		results: [at],
		criteria: ['C2'],
		kept: { C1: { passed: 1, ran: 3 } },
		cost: { runs: 3, total: 0.3, max: 0.1 },
		reason: 'the checks of C2 changed',
	},
}
const plan = (item: PlannedCase = outcome): TestPlan => ({
	judge: 'claude-sonnet-5-5',
	runs: 3,
	threshold: 2,
	timeout: 300,
	concurrency: 2,
	cases: [item],
	criteria: ['C1', 'C2'],
	notTested: [],
	notRun: [],
})
const reply = (run: number, arm = 'baseline'): Reply => ({
	case: 'two-prs',
	arm,
	run,
	outcome: 'fail',
	reply: `reply ${run}`,
	criteria: { C1: { pass: run === 1 }, C2: { pass: false } },
})
/** A results folder holding the replies of the result saved at `at`, and of any other result named. */
const saved = (replies: Reply[], others: Record<string, Reply[]> = {}) => {
	const folder = mkdtempSync(join(tmpdir(), 'regrade-'))
	for (const [when, list] of Object.entries({ [at]: replies, ...others }))
		writeFileSync(join(folder, `${when.replace(/:/g, '-')}.replies.json`), JSON.stringify(list))
	return folder
}
/** A fake judge that passes each echoed reply `pass` says, and counts the replies it graded. */
const judge =
	(pass: (text: string) => boolean | undefined, seen: { graded: number } = { graded: 0 }): PromptfooRun =>
	async (folder, config) => {
		const parsed = parse(readFileSync(join(folder, config), 'utf8')) as {
			tests: { description: string; vars: { reply: string }; assert: { metric: string }[] }[]
		}
		seen.graded += parsed.tests.length
		const results = parsed.tests.map((test) => {
			const verdict = pass(test.vars.reply)
			return {
				testCase: { description: test.description },
				response: { output: test.vars.reply },
				gradingResult: {
					componentResults:
						verdict === undefined ? [] : test.assert.map((a) => ({ pass: verdict, assertion: { metric: a.metric } })),
				},
			}
		})
		return { output: { results: { results } } }
	}

describe('regradePlanBaselines (#565)', () => {
	it("grades the saved baseline replies again with the changed criteria's judge, keeping every other count", async () => {
		const seen = { graded: 0 }
		const folder = saved([reply(1), reply(2), reply(3), reply(1, 'with-skill')])
		const out = await regradePlanBaselines({
			plan: plan(),
			folder,
			judge: 'claude-sonnet-5-5',
			harness,
			run: judge((text) => text !== 'reply 3', seen),
		})
		// the baseline replies only, never the arm with the skill
		expect(seen.graded).toBe(3)
		const item = out.plan.cases[0] as PlannedCase
		expect(item.baselineRegrade).toBeUndefined()
		expect(item.baselineFrom).toEqual({
			at,
			runs: 3,
			criteria: { C1: { passed: 1, ran: 3 }, C2: { passed: 2, ran: 3 } },
			cost: { runs: 3, total: 0.3, max: 0.1 },
			regraded: { criteria: ['C2'] },
		})
		expect(out.replies.map((r) => [r.run, r.outcome, r.criteria?.['C2']?.pass])).toEqual([
			[1, 'pass', true],
			[2, 'fail', true],
			[3, 'fail', false],
		])
	})

	it('gathers a topped-up baseline from both results it is kept in, grading runs that share a number apart (#568)', async () => {
		const later = '2026-12-02T00:00:00.000Z'
		const seen = { graded: 0 }
		const topped: PlannedCase = {
			...outcome,
			baselineRegrade: {
				...(outcome.baselineRegrade as NonNullable<PlannedCase['baselineRegrade']>),
				runs: 5,
				results: [later, at],
			},
		}
		const out = await regradePlanBaselines({
			plan: plan(topped),
			folder: saved([reply(1), reply(2), reply(3)], {
				[later]: [
					{ ...reply(1), reply: 'added 1' },
					{ ...reply(2), reply: 'added 2' },
				],
			}),
			judge: 'claude-sonnet-5-5',
			harness,
			run: judge((text) => text.startsWith('added'), seen),
		})
		expect(seen.graded).toBe(5)
		expect(out.plan.cases[0]?.baselineFrom).toMatchObject({ runs: 5, criteria: { C2: { passed: 2, ran: 5 } } })
		// short of the recorded runs, it runs the baseline again
		const short = await regradePlanBaselines({
			plan: plan(topped),
			folder: saved([reply(1), reply(2), reply(3)]),
			judge: 'claude-sonnet-5-5',
			harness,
			run: judge(() => true),
		})
		expect(short.plan.cases[0]?.baselineRerun).toBe(
			'the checks of C2 changed, but only 3 of its 5 saved runs without the skill are here to grade again',
		)
	})

	it('numbers the kept replies after the baseline runs the test made for the case', () => {
		const made = [reply(1, 'with-skill'), reply(1), reply(2)]
		expect(withRegradedReplies(made, [reply(1), reply(2)]).map((r) => [r.arm, r.run])).toEqual([
			['with-skill', 1],
			['baseline', 1],
			['baseline', 2],
			['baseline', 3],
			['baseline', 4],
		])
		expect(withRegradedReplies(made, [])).toBe(made)
	})

	it("counts a guard's own baseline from each run's verdicts now", async () => {
		const out = await regradePlanBaselines({
			plan: plan({ ...outcome, guard: true }),
			folder: saved([reply(1), reply(2), reply(3)]),
			judge: 'claude-sonnet-5-5',
			harness,
			run: judge(() => true),
		})
		expect(out.plan.cases[0]?.baselineFrom?.baseline).toEqual({ passed: 1, ran: 3 })
	})

	it('runs the baseline again, saying why, when its saved replies are gone or the judge gives no verdict', async () => {
		const gone = await regradePlanBaselines({
			plan: plan(),
			folder: mkdtempSync(join(tmpdir(), 'regrade-empty-')),
			judge: 'claude-sonnet-5-5',
			harness,
			run: judge(() => true),
		})
		expect(gone.plan.cases[0]?.baselineFrom).toBeUndefined()
		expect(gone.plan.cases[0]?.baselineRerun).toBe(
			'the checks of C2 changed, but its saved runs without the skill are not here to grade again',
		)
		const silent = await regradePlanBaselines({
			plan: plan(),
			folder: saved([reply(1), reply(2), reply(3)]),
			judge: 'claude-sonnet-5-5',
			harness,
			run: judge((text) => (text === 'reply 2' ? undefined : true)),
		})
		expect(silent.plan.cases[0]?.baselineRerun).toBe(
			'the checks of C2 changed, but the judge could not grade run 2 again: the judge gave no verdict',
		)
		expect(silent.replies).toEqual([])
	})

	it('leaves a plan with nothing to grade again as it is, calling no judge', async () => {
		const seen = { graded: 0 }
		const { baselineRegrade: _, ...plain } = outcome
		const unmarked = plan(plain)
		const out = await regradePlanBaselines({
			plan: unmarked,
			folder: saved([]),
			judge: 'claude-sonnet-5-5',
			harness,
			run: judge(() => true, seen),
		})
		expect(out.plan).toBe(unmarked)
		expect(seen.graded).toBe(0)
	})
})
