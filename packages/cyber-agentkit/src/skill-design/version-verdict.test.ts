import { describe, expect, it } from 'vitest'
import type { TestResult } from './test-result.js'
import { compareVersions, compareWithPrevious } from './test-result.js'
import { type ComparedCase, rateTest, signTest, verdictLines, versionVerdicts } from './version-verdict.js'

/** `better` cases that went from 0 to 3 of 3, `worse` that went the other way, and `same` that stayed. */
const cases = (better: number, worse: number, same = 0, model = 'sonnet'): ComparedCase[] => [
	...Array.from({ length: better }, (_, i) => ({ case: `b${i}`, model, from: rate(0), to: rate(3) })),
	...Array.from({ length: worse }, (_, i) => ({ case: `w${i}`, model, from: rate(3), to: rate(0) })),
	...Array.from({ length: same }, (_, i) => ({ case: `s${i}`, model, from: rate(3), to: rate(3) })),
]
const rate = (passed: number, ran = 3) => ({ passed, ran })

describe('versionVerdicts (#906)', () => {
	it.each([
		[6, 0, 'improved'],
		[0, 6, 'worsened'],
		[8, 1, 'improved'],
		[1, 8, 'worsened'],
		[7, 1, 'inconclusive'],
		[3, 3, 'inconclusive'],
	])('%i better and %i worse is %s', (better, worse, verdict) => {
		expect(versionVerdicts(cases(better, worse, 4))).toMatchObject([{ verdict, compared: better + worse + 4 }])
	})

	it('gives no verdict under 6 cases that differ, and says how many it needs', () => {
		const [only] = versionVerdicts(cases(5, 0, 9))
		expect(only).toMatchObject({ verdict: 'inconclusive', needs: 6 })
		expect(only).not.toHaveProperty('p')
	})

	it('decides over the cases it is given, so a part of a suite has a verdict of its own', () => {
		const all = [...cases(6, 0), ...cases(0, 0, 3)]
		expect(versionVerdicts(all)[0]?.verdict).toBe('improved')
		expect(versionVerdicts(all.filter((item) => item.case.startsWith('s')))[0]?.verdict).toBe('inconclusive')
	})

	it('never counts the cases of two models together', () => {
		const verdicts = versionVerdicts([...cases(4, 0, 0, 'sonnet'), ...cases(4, 0, 0, 'opus')])
		expect(verdicts.map((item) => [item.model, item.compared, item.verdict])).toEqual([
			['sonnet', 4, 'inconclusive'],
			['opus', 4, 'inconclusive'],
		])
	})

	it('counts a case by its rate, so equal rates over different run counts agree', () => {
		expect(versionVerdicts([{ case: 'a', model: 'm', from: rate(2, 2), to: rate(3) }])[0]).toMatchObject({
			better: [],
			worse: [],
		})
	})
})

describe('the exact tests', () => {
	it('signTest gives the two-sided p', () => {
		expect(signTest(5, 0)).toBeCloseTo(0.0625)
		expect(signTest(6, 0)).toBeCloseTo(0.03125)
		expect(signTest(1, 8)).toBeCloseTo(0.0390625)
		expect(signTest(3, 3)).toBe(1)
	})

	it('rateTest shows that 3 runs of one case can never show a change, and 5 can', () => {
		expect(rateTest(rate(3), rate(0))).toBeCloseTo(0.1)
		expect(rateTest(rate(5, 5), rate(0, 5))).toBeCloseTo(0.0079, 3)
		expect(rateTest(rate(3), rate(3))).toBe(1)
	})
})

describe('a saved result against an earlier one (#906)', () => {
	const ids = Array.from({ length: 7 }, (_, i) => `c${i}`)
	const saved = (at: string, passed: (id: string, index: number) => number, over: Partial<TestResult> = {}) =>
		({
			version: 1,
			skill: 'release-notes',
			at,
			verification: 'v',
			model: 'mid',
			actualModel: 'claude-sonnet-5-6',
			runs: 3,
			threshold: 2,
			baseline: 'without the skill',
			trigger: [],
			criteria: [],
			cases: ids.map((id, index) => ({ case: id, status: 'pass', passed: passed(id, index), ran: 3 })),
			notRun: [],
			...over,
		}) as TestResult
	const before = saved('2026-12-01T00:00:00.000Z', () => 2)
	const compare = (passed: (id: string, index: number) => number, over: Partial<TestResult> = {}, from = before) =>
		compareWithPrevious(saved('2026-12-02T00:00:00.000Z', passed, over), from, 'expected')

	it('reports improved', () => {
		const { comparison } = compare(() => 3)
		expect(comparison?.verdicts).toMatchObject([{ model: 'claude-sonnet-5-6', verdict: 'improved', compared: 7 }])
		expect(verdictLines(comparison!, 'the expected result')).toEqual([
			'verdict against the expected result, on claude-sonnet-5-6: improved (7 better, 0 worse, of 7 cases compared; two-sided sign test, p = 0.0156)',
		])
	})

	it('reports worsened, and leaves which cases pass as it was', () => {
		const now = compare(() => 1)
		expect(now.comparison?.verdicts[0]?.verdict).toBe('worsened')
		expect(now.cases.every((item) => item.status === 'pass')).toBe(true)
	})

	it('reports inconclusive when the cases that differ split', () => {
		const { comparison } = compare((_, index) => (index % 2 ? 3 : 1))
		expect(comparison?.verdicts[0]).toMatchObject({ verdict: 'inconclusive', p: 1 })
	})

	it('says so when too few cases differ, and when the suite is too small for any verdict', () => {
		const few = compare((_, index) => (index < 2 ? 3 : 2)).comparison
		expect(verdictLines(few!, 'the expected result')[0]).toContain(
			'inconclusive (2 better, 0 worse, of 7 cases compared; too few differ: a verdict needs at least 6)',
		)
		const small = compare(() => 3, { partial: { cases: ['c0', 'c1'] } }).comparison
		expect(small?.verdicts[0]?.compared).toBe(2)
		expect(verdictLines(small!, 'the expected result')[0]).toContain('this few cases cannot show a change')
	})

	it('counts no case that ran on another model in the earlier result, and names them', () => {
		const { comparison } = compare(() => 3, { actualModel: 'claude-sonnet-6' })
		expect(comparison).toMatchObject({ cases: [], verdicts: [] })
		expect(verdictLines(comparison!, 'the expected result')).toEqual([
			`in no verdict against the expected result: ${ids.join(', ')} — it ran on another model then (claude-sonnet-5-6, now claude-sonnet-6)`,
		])
	})

	it('counts no case whose own definition changed', () => {
		const hashes = (c0: string) => ({ inputs: { scopes: {}, cases: { c0, c1: 'same' } } })
		const { comparison } = compare(
			() => 3,
			hashes('new'),
			saved('2026-12-01T00:00:00.000Z', () => 2, hashes('old')),
		)
		expect(comparison?.leftOut).toEqual([{ case: 'c0', reason: 'the case itself changed since' }])
		expect(comparison?.verdicts[0]).toMatchObject({ compared: 6, verdict: 'improved' })
	})

	it('compares no run with itself: a case that kept those runs, and a resume of that result', () => {
		const kept = saved('2026-12-02T00:00:00.000Z', () => 3)
		kept.cases[0] = { ...kept.cases[0]!, runsReused: { at: before.at, runs: 3, added: 2 } }
		expect(compareVersions(kept, before)?.leftOut?.map((item) => item.case)).toEqual(['c0'])
		expect(compareVersions({ ...kept, resumedFrom: before.at }, before)).toBeUndefined()
	})

	it('reads an older result, whose cases carry no counts, as having nothing to compare', () => {
		const old = { ...before, cases: ids.map((id) => ({ case: id, status: 'pass' as const })) }
		expect(compare(() => 3, {}, old)).not.toHaveProperty('comparison')
	})
})
