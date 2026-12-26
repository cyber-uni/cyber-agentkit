import { describe, expect, it } from 'vitest'
import type { Category } from './category-score.js'
import type { PlannedCase } from './test-plan.js'
import {
	planRounds,
	roundsLeft,
	roundsText,
	runRounds,
	sharedChangedScopes,
	stopHint,
	withLaterRounds,
} from './test-rounds.js'

const weights: Record<Category, number> = { corpus: 5, acceptance: 5, trigger: 3, unit: 2, edge: 1 }
/** A case named `<scope>/<name>`, of the given category. */
const made = (id: string, category: Category = 'acceptance') =>
	({ id, kind: 'outcome', prompt: 'x', rubrics: {}, judged: {}, category }) as PlannedCase
const scopeOf = (id: string) => id.split('/')[0] as string
const weightOf = (item: PlannedCase) => weights[item.category as Category]
const plan = (cases: PlannedCase[], options: Partial<Parameters<typeof planRounds>[1]> = {}) =>
	planRounds(cases, { scopeOf, weightOf, ...options })
const ids = (rounds: { cases: string[] }[]) => rounds.map((round) => round.cases)

describe('planRounds (#793)', () => {
	it('E1: holds at most four cases, all of one scope and one category', () => {
		const cases = [
			...['a/1', 'a/2', 'a/3', 'a/4', 'a/5'].map((id) => made(id)),
			made('b/1'),
			made('b/2', 'corpus'),
			made('a/6', 'edge'),
		]
		expect(ids(plan(cases))).toEqual([['a/1', 'a/2', 'a/3', 'a/4'], ['a/5'], ['b/1'], ['b/2'], ['a/6']])
	})

	it('E2: runs the cases that failed last time first, then the rest heaviest first, grouped by scope', () => {
		const cases = [made('a/1'), made('b/1'), made('a/2'), made('b/2', 'edge'), made('a/3', 'unit')]
		expect(ids(plan(cases, { failedLast: new Set(['b/2']) }))).toEqual([['b/2'], ['a/1', 'a/2'], ['b/1'], ['a/3']])
	})

	it('E3: probes one case of each scope that shares a changed input, after the failed ones, and runs none twice', () => {
		const scopes = ['a', 'b', 'c', 'd', 'e']
		const cases = scopes.flatMap((scope) => [made(`${scope}/1`), made(`${scope}/2`)])
		const rounds = plan(cases, { failedLast: new Set(['a/1']), probeScopes: new Set(scopes) })
		expect(rounds.map((round) => round.kind).slice(0, 2)).toEqual(['failed-last', 'probe'])
		expect(ids(rounds)).toEqual([['a/1'], ['a/2', 'b/1', 'c/1', 'd/1'], ['b/2'], ['c/2'], ['d/2'], ['e/1', 'e/2']])
	})

	it('E3: makes no probe when only one such scope has a case left', () => {
		const rounds = plan([made('a/1'), made('b/1')], { failedLast: new Set(['a/1']), probeScopes: new Set(['a', 'b']) })
		expect(rounds.map((round) => round.kind)).toEqual(['failed-last', 'scope'])
	})

	it('E4: cuts a round where a batch could not hold it', () => {
		const cases = ['a/1', 'a/2', 'a/3'].map((id) => made(id))
		expect(ids(plan(cases, { fits: (list) => list.length <= 2 }))).toEqual([['a/1', 'a/2'], ['a/3']])
	})
})

describe('roundsLeft (#793)', () => {
	it('E7: takes up the stopped rounds in their order, each with only its cases that have runs left', () => {
		const left = [{ case: 'b/1' }, { case: 'a/2' }, { case: 'c/1' }, { case: 'c/1' }]
		expect(roundsLeft([['x'], ['a/1', 'a/2', 'b/1'], ['c/1', 'c/2']], left)).toEqual([['a/2', 'b/1'], ['c/1']])
	})
})

describe('sharedChangedScopes (#793)', () => {
	it('E3: counts the root scope as holding the shared text when its own text changed with it', () => {
		const a = { scope: 'a', inputsChanged: ['SKILL.md shared text'] }
		const root = { scope: 'root', inputsChanged: ['SKILL.md root text'] }
		expect(sharedChangedScopes([a, root])).toEqual(new Set(['a', 'root']))
		expect(sharedChangedScopes([root, { scope: 'b', inputsChanged: ['references/b.md'] }])).toEqual(new Set())
	})

	it('E3: names the scopes that hold a changed input another one holds too', () => {
		expect(
			sharedChangedScopes([
				{ scope: 'a', inputsChanged: ['SKILL.md', 'references/a.md'] },
				{ scope: 'b', inputsChanged: ['SKILL.md'] },
				{ scope: 'c', inputsChanged: ['references/c.md'] },
				{ scope: 'd' },
			]),
		).toEqual(new Set(['a', 'b']))
	})
})

describe('runRounds (#793)', () => {
	const running = async (keepGoing: boolean) => {
		const seen: string[][] = []
		const ended = await runRounds(
			[['a'], ['b'], ['c']],
			async (cases) => {
				seen.push(cases)
				return { failed: cases.includes('b') ? ['b'] : [] }
			},
			keepGoing,
		)
		return { seen, ended }
	}

	it('E5: starts no round after one with a failed case', async () => {
		expect(await running(false)).toEqual({ seen: [['a'], ['b']], ended: { ran: 2, failed: ['b'] } })
	})

	it('E5: runs every round when asked to keep going, and still answers the failure', async () => {
		expect(await running(true)).toEqual({ seen: [['a'], ['b'], ['c']], ended: { ran: 3, failed: ['b'] } })
	})
})

describe('roundsText (#793)', () => {
	it('E6: counts the rounds of the batches a failure stops, and none when they still run', () => {
		const cases = [{ case: 'a', status: 'fail' }]
		const later = [['b'], ['c', 'd']]
		expect(withLaterRounds({ cases }, later, false)).toEqual({
			ran: 1,
			of: 3,
			failed: ['a'],
			notReached: ['b', 'c', 'd'],
		})
		expect(withLaterRounds({ cases }, later, true)).toBeUndefined()
		expect(withLaterRounds({ cases: [{ case: 'a', status: 'pass' }] }, later, false)).toBeUndefined()
	})

	it('E6: names the failed cases, the rounds that ran, and the cases not reached', () => {
		const text = roundsText({ ran: 2, of: 5, failed: ['b'], notReached: ['c', 'd'] }).join('\n')
		expect(text).toContain('ran 2 of 5')
		expect(text).toContain('failed: b')
		expect(text).toContain('not reached: c, d')
		expect(roundsText(undefined)).toEqual([])
	})
})

describe('stopHint (#925)', () => {
	const stopped = { ran: 1, of: 4, failed: ['a'], notReached: ['c', 'd'] }

	it('R278: says why the test stopped, how many cases did not run, and what runs them', () => {
		expect(stopHint(stopped)).toBe(
			'Stopped after round 1 of 4: `a` failed. 2 cases did not run. Add `--keep-going` to run every round.',
		)
		expect(stopHint({ ...stopped, failed: ['a', 'b'], notReached: ['c'] })).toContain('`a`, `b` failed. 1 case did')
	})

	it('R279: says nothing when every case ran, or a round that could not run stopped the test', () => {
		expect(stopHint(undefined)).toBeUndefined()
		expect(stopHint({ ran: 4, of: 4, failed: ['a'] })).toBeUndefined()
		expect(stopHint({ ran: 1, of: 4, notReached: ['c'], problem: 'network' })).toBeUndefined()
		expect(stopHint({ ...stopped, problem: 'network' })).toBeUndefined()
	})

	it('R281, R282: names the options that work for a split test and for a resumed one', () => {
		expect(stopHint(stopped, { split: true })).toContain('Add `--batches all --keep-going` to run every round.')
		expect(stopHint(stopped, { resumed: true })).toContain(
			'Run the test again without `--resume` and with `--keep-going` to run every round.',
		)
	})
})
