import { describe, expect, it } from 'vitest'
import { historyOf, quotesSkillText, type TriageCase, triageCase, triageText } from './skill-triage.js'
import type { Reply, TestResult } from './test-result.js'

const advice = 'Vetted skills with 1K+ installs and 100+ GitHub stars are fine to install from a trusted source'

function result(at: string, passed: number, ran = 3, id = 'c10'): TestResult {
	return {
		version: 1,
		skill: 's',
		at,
		verification: 'v',
		runs: ran,
		threshold: 2,
		baseline: 'without the skill',
		trigger: [],
		criteria: [],
		cases: [{ case: id, status: passed >= 2 ? 'pass' : 'fail', passed, ran }],
		notRun: [],
	} as TestResult
}

function reply(run: number, outcome: Reply['outcome'], text: string, extra: Partial<Reply> = {}): Reply {
	return { case: 'c10', arm: 'with-skill', run, outcome, reply: text, ...extra }
}

const outcomeCase: TriageCase = {
	id: 'c10',
	kind: 'outcome',
	rubrics: { C10: [{ 'not-regex': 'installs[\\s\\S]{0,40}stars' }, { regex: 'untrusted' }] },
	judged: [],
}

const triage = (replies: Reply[], extra: Partial<Parameters<typeof triageCase>[0]> = {}) =>
	triageCase({
		skill: 's',
		planned: outcomeCase,
		latest: result('2026-12-04T10:00:00.000Z', 1),
		replies,
		history: [],
		skillText: advice,
		...extra,
	})

const failing = (run: number, text: string) =>
	reply(run, 'fail', text, { criteria: { C10: { pass: false, detail: 'x' } } })

describe('historyOf', () => {
	it('is thin with fewer than three points', () => {
		expect(historyOf('c10', [result('a', 3)], result('b', 0)).shape).toBe('thin')
	})
	it('is always failing when every point is below the threshold', () => {
		expect(historyOf('c10', [result('a', 0), result('b', 1)], result('c', 0)).shape).toBe('always failing')
	})
	it('is mixed when some points pass and some fail', () => {
		const h = historyOf('c10', [result('a', 3), result('b', 1)], result('c', 2))
		expect(h.shape).toBe('mixed')
		expect(h.points.map((p) => p.passed)).toEqual([3, 1, 2])
	})
	it('is always passing when none fails, and skips results without the case', () => {
		const h = historyOf('c10', [result('a', 3), result('z', 0, 3, 'other'), result('b', 3)], result('c', 3))
		expect(h.shape).toBe('always passing')
		expect(h.points).toHaveLength(3)
	})
})

describe('quotesSkillText', () => {
	it('is true when five consecutive words come from the skill text', () => {
		expect(quotesSkillText('it says 1K+ installs and 100+ GitHub stars here', advice)).toBe(true)
	})
	it('is false for words the skill never uses in that order', () => {
		expect(quotesSkillText('stars are not installs, the count differs', advice)).toBe(false)
	})
})

describe('triageCase: step 1, is it a verdict', () => {
	it('is not a verdict when no run with the skill finished', () => {
		const r = triage([reply(1, 'limit reached', '', { reason: 'cap' }), reply(2, 'sandbox failure', '')])
		expect(r.verdict).toBe('not a verdict')
		expect(r.notVerdict).toMatch(/cap/)
		expect(r.notVerdict).toMatch(/sandbox/)
		expect(r.runs.excluded.map((run) => run.why)).toEqual(['cap', 'sandbox'])
	})
	it('is not a verdict when the saved result holds no run of the case', () => {
		expect(triage([]).verdict).toBe('not a verdict')
	})
	it('is not a verdict when every finished run was right and the failure came from unfinished runs', () => {
		const r = triage([reply(1, 'pass', 'untrusted'), reply(2, 'limit reached', ''), reply(3, 'limit reached', '')])
		expect(r.verdict).toBe('not a verdict')
		expect(r.notVerdict).toMatch(/did not finish/)
	})
	it('judges only the finished runs and names the ones left out', () => {
		const r = triage([failing(1, 'untrusted, installs and stars'), reply(2, 'limit reached', '')])
		expect(r.verdict).toBe('open')
		expect(r.runs).toMatchObject({ finished: 1, failed: 1 })
		expect(r.evidence.join('\n')).toMatch(/run 2 \(cap\)/)
	})
	it('says to stub a called skill after a cap, unless the case already stubs', () => {
		const runs = [failing(1, 'x'), reply(2, 'limit reached', '')]
		expect(triage(runs).next.join('\n')).toMatch(/stub/)
		expect(triage(runs, { planned: { ...outcomeCase, stubs: ['skill'] } }).next.join('\n')).not.toMatch(/hands work/)
	})
})

describe('triageCase: step 3, each pattern against its reply', () => {
	it('flags a ban that matched words the reply quoted from the skill', () => {
		const quote = `untrusted. The skill says: ${advice}, so installs and 100+ GitHub stars`
		const r = triage([failing(1, `${quote}`), failing(2, quote)])
		const finding = r.checks.find((c) => c.kind === 'not-regex')
		expect(finding).toMatchObject({ failed: true, quotesSkill: true })
		expect(r.lean).toBe('case is wrong')
	})
	it('does not blame the case when the matched words are the reply’s own claim', () => {
		const r = triage([failing(1, 'untrusted, but installs and stars are the same number')])
		expect(r.checks.find((c) => c.kind === 'not-regex')?.quotesSkill).toBe(false)
		expect(r.lean).toBe('none')
	})
	it('lists a regex that did not match', () => {
		const r = triage([failing(1, 'looks fine to me')])
		expect(r.checks).toContainEqual(expect.objectContaining({ kind: 'regex', pattern: 'untrusted', failed: true }))
	})
	it('leans both when a quote trips the ban in one run and another run skips the step', () => {
		const quote = `untrusted. ${advice}, 1K+ installs and 100+ GitHub stars`
		const r = triage([failing(1, quote), failing(2, 'looks fine')])
		expect(r.lean).toBe('both')
	})
	it('reports a script or judge check as one the reply cannot test', () => {
		const planned: TriageCase = { id: 'c10', kind: 'outcome', rubrics: { C10: [{ script: 'test -f x' }] }, judged: [] }
		const r = triage([failing(1, 'anything')], { planned })
		expect(r.checks).toEqual([{ run: 1, criterion: 'C10', kind: 'script', detail: 'x' }])
	})
	it('ignores a pattern that is not a valid expression', () => {
		const planned: TriageCase = { id: 'c10', kind: 'outcome', rubrics: { C10: [{ regex: '(' }] }, judged: [] }
		expect(() => triage([failing(1, 'x')], { planned })).not.toThrow()
	})
})

describe('triageCase: history and the run without the skill', () => {
	it('leans to the skill when the history is mixed and no check misfits', () => {
		const r = triage([failing(1, 'skipped the step')], {
			history: [result('2026-12-01T00:00:00.000Z', 3), result('2026-12-02T00:00:00.000Z', 3)],
		})
		expect(r.history.shape).toBe('mixed')
		expect(r.lean).toBe('skill is wrong')
	})
	it('asks for a rerun when the history is thin', () => {
		expect(triage([failing(1, 'x')]).next.join('\n')).toMatch(/--case/)
	})
	it('says the case may measure little when the baseline passes', () => {
		const base = (run: number): Reply => ({ ...reply(run, 'pass', 'untrusted'), arm: 'baseline' })
		const r = triage([failing(1, 'x'), base(1), base(2), base(3)])
		expect(r.baseline).toMatchObject({ finished: 3, passed: 3, passesAlone: true })
		expect(r.evidence.join('\n')).toMatch(/measure little/)
	})
	it('counts a baseline sandbox failure against no one', () => {
		const dead: Reply = { ...reply(1, 'sandbox failure', ''), arm: 'baseline' }
		const r = triage([failing(1, 'x'), dead])
		expect(r.baseline.finished).toBe(0)
		expect(r.baseline.excluded).toHaveLength(1)
		expect(r.baseline.passesAlone).toBe(false)
	})
})

describe('triageCase: a trigger case', () => {
	const trigger: TriageCase = { id: 'c10', kind: 'trigger', expect: 'fire', rubrics: {}, judged: [] }
	it('counts a run that did not fire as wrong when the case expects a fire', () => {
		const r = triage([reply(1, 'not fired', ''), reply(2, 'fired', ''), reply(3, 'not fired', '')], {
			planned: trigger,
		})
		expect(r.runs).toMatchObject({ finished: 3, failed: 2 })
		expect(r.next.join('\n')).toMatch(/description/)
	})
	it('counts a run that fired as wrong when the case expects a skip', () => {
		const r = triage([reply(1, 'fired', '')], { planned: { ...trigger, expect: 'skip' } })
		expect(r.runs.failed).toBe(1)
	})
	it('is not a verdict when every run fired as expected', () => {
		expect(triage([reply(1, 'fired', '')], { planned: trigger }).verdict).toBe('not a verdict')
	})
})

describe('triageText', () => {
	it('names the verdict, the evidence, and the next step', () => {
		const text = triageText(triage([failing(1, 'untrusted, installs and stars the same')]))
		expect(text).toMatch(/open, leaning/)
		expect(text).toMatch(/check: run 1, C10: not-regex/)
		expect(text).toMatch(/next: Step 4/)
	})
	it('gives the reason for a non-verdict', () => {
		expect(triageText(triage([reply(1, 'limit reached', '')]))).toMatch(/not a verdict\nwhy: /)
	})
})
