import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import type { ReferenceLayer, ReferenceLayers, ReferenceTier } from '../references/reference-layers.js'
import { promptfooProviderSource } from '../skill-design/promptfoo-provider-source.js'
import type { TestPlan } from '../skill-design/test-plan.js'
import {
	type CompareBudget,
	compareBudget,
	defaultCompareBudget,
	estimateCompare,
	overBudgetText,
} from './compare-budget.js'

/** A repository with a folder per tier, each holding `skill-design.autonomy` when a text is given for it. */
function layers(texts: Partial<Record<ReferenceTier, string>>): ReferenceLayers {
	const root = mkdtempSync(join(tmpdir(), 'compare-budget-'))
	const held: ReferenceLayer[] = []
	for (const tier of ['managed', 'local', 'repo', 'user', 'plugin', 'default'] as const) {
		const dir = join(root, tier)
		mkdirSync(dir)
		const text = texts[tier]
		if (text !== undefined)
			writeFileSync(join(dir, `skill-design.autonomy${tier === 'default' ? '.default' : ''}.md`), text)
		held.push({
			tier,
			dir,
			...(tier === 'plugin' ? { plugin: 'other' } : {}),
			...(tier === 'default' ? { skill: 'skill' } : {}),
		})
	}
	return { layers: held, harnesses: [], root }
}

/** A project section holding `skill-design.autonomy` in `folder` below the root. */
function section(source: ReferenceLayers, folder: string, text: string): string {
	const dir = join(source.root as string, folder, '.agents', 'references')
	mkdirSync(dir, { recursive: true })
	writeFileSync(join(dir, 'skill-design.autonomy.md'), text)
	return join(source.root as string, folder)
}

const compare = (text: string) => `## compare budget\n\n${text}\n`
const testing = (text: string) => `## test budget\n\n${text}\n`
const budgetOf = (source: ReferenceLayers) => compareBudget(source, source.root as string).budget

/** A plan of `cases` cases, `runs` runs each, each case with `judged` judged criteria. */
const plan = (cases: number, runs: number, judged = 0): TestPlan =>
	({
		runs,
		judge: 'sonnet',
		cases: Array.from({ length: cases }, (_, i) => ({
			id: `c${i}`,
			kind: 'outcome',
			rubrics: {},
			judged: Object.fromEntries(Array.from({ length: judged }, (__, j) => [`C${j}`, 'x'])),
		})),
		noBaseline: false,
	}) as unknown as TestPlan

// A comparison's plan has both arms in every case.
const budget: CompareBudget = { ...defaultCompareBudget, from: 'default' }
const estimate = (
	of: TestPlan,
	last?: { cost?: number; totalRuns?: number },
	harness = 'claude-code',
	limits: CompareBudget = budget,
	given = {},
) => estimateCompare(of, harness, last, limits, given)

describe('estimating a comparison', () => {
	it('E1: counts each judge call, one per judged criterion per run per wording, toward cost, not the run limit', () => {
		const of = estimate(plan(2, 5, 3), { cost: 1, totalRuns: 10 })
		expect(of).toMatchObject({ runs: 20, judgeCalls: 60, cost: 3.8, within: true })
		// 20 runs and 60 judge calls: only the runs are held to the run limit.
		expect(estimate(plan(2, 5, 3), undefined, 'codex', { ...budget, runs: 20 }).within).toBe(true)
		expect(estimate(plan(2, 5, 3), undefined, 'codex', { ...budget, runs: 19 }).within).toBe(false)
	})

	it("E2: prices a run from the last saved comparison, else the harness's default", () => {
		expect(estimate(plan(1, 5), { cost: 5, totalRuns: 10 }).cost).toBe(5)
		expect(estimate(plan(1, 5)).cost).toBe(1.8)
		expect(estimate(plan(1, 5), { totalRuns: 10 }).cost).toBe(1.8)
		expect(estimate(plan(1, 5), { cost: 5, totalRuns: 10 }, 'codex').cost).toBe(5)
	})

	it('E13: prices a judge call from its recorded usage, apart from the run price, else as a run', () => {
		expect(estimate(plan(1, 5, 1), { cost: 5, totalRuns: 10 }).cost).toBe(5.3)
		// Three cases with one judged criterion each, with nothing saved: within the default budget.
		expect(estimate(plan(3, 5, 1))).toMatchObject({ runs: 30, judgeCalls: 30, cost: 6.3, within: true })
		expect(estimate(plan(1, 5, 1), { cost: 5, totalRuns: 10 }, 'codex').cost).toBe(10)
	})

	it("E14: prices a judge call at its model's rate, the dearest when the name does not tell", () => {
		const cost = (judge: string) => estimate({ ...plan(3, 5, 1), judge }).cost
		expect(cost('claude-sonnet-5-6')).toBe(6.3)
		expect(cost('haiku')).toBe(5.7)
		expect(cost('opus')).toBe(6.9)
		expect(cost('default')).toBe(6.9)
	})

	it("E14: keeps the judge model ratios to the rates a run's cost cap is held to", () => {
		const rows = [...promptfooProviderSource.matchAll(/\{ family: \/([^/]+)\/i?, input: (\d+), output: (\d+) \}/g)].map(
			([, family, input, output]) => ({ family, input: Number(input), output: Number(output) }),
		)
		// A family added to the table needs its ratio here.
		expect(rows.map((row) => row.family)).toEqual(['haiku', 'sonnet', '.'])
		const price = (judge: string) => estimate({ ...plan(1, 100, 1), judge }, { cost: 1, totalRuns: 100 }).cost ?? 0
		// 200 runs at $0.01, then 200 judge calls.
		const each = (judge: string) => (price(judge) - 2) / 200
		const sonnet = rows.find((row) => row.family === 'sonnet') as (typeof rows)[number]
		for (const row of rows) {
			const ratio = each(row.family === '.' ? 'opus' : (row.family as string)) / each('sonnet')
			expect(ratio).toBeCloseTo(row.input / sonnet.input)
			expect(ratio).toBeCloseTo(row.output / sonnet.output)
		}
	})

	it('E3: says no cost is known when no price is, and lets the run limit alone decide', () => {
		const of = estimate(plan(10, 5), undefined, 'codex', { ...budget, cost: 0 })
		expect(of).toMatchObject({ runs: 100, cost: null, within: true })
		expect(estimate(plan(11, 5), undefined, 'codex').within).toBe(false)
	})

	it('E4: is within at or under both limits, and over above either', () => {
		const last = { cost: 1, totalRuns: 10 }
		expect(estimate(plan(10, 5), last, 'claude-code', { ...budget, cost: 10, runs: 100 }).within).toBe(true)
		expect(estimate(plan(10, 5), last, 'claude-code', { ...budget, cost: 9.99 }).within).toBe(false)
		expect(estimate(plan(10, 5), last, 'claude-code', { ...budget, runs: 99 }).within).toBe(false)
	})

	it('E11: replaces only the limit of the kind the author gives, higher or lower', () => {
		expect(estimate(plan(1, 5), undefined, 'claude-code', budget, { cost: 50 }).budget).toMatchObject({
			cost: 50,
			runs: 100,
		})
		const low = estimate(plan(1, 5), undefined, 'claude-code', budget, { runs: 1 })
		expect(low).toMatchObject({ budget: { cost: 10, runs: 1 }, within: false })
	})

	it('E12: states the estimate, the budget, where each limit came from, and how to go on', () => {
		const text = overBudgetText(estimate(plan(20, 5, 1), undefined, 'claude-code', budget, { cost: 1 }))
		expect(text).toContain('200 runs and 200 judge calls, about $42.00')
		expect(text).toContain('budget $1 or 100 runs, from --budget-cost, the other limit from the built-in default')
		for (const way of ['--budget-cost', '--budget-runs', '--runs <n>', '## compare budget']) expect(text).toContain(way)
		expect(overBudgetText(estimate(plan(20, 5), undefined, 'codex'))).toContain('no cost known')
	})
})

describe('the budget of a comparison', () => {
	it('E5: takes the compare budget, else the test budget, the repository or user set, in any of their tiers', () => {
		for (const tier of ['managed', 'local', 'repo', 'user'] as const) {
			expect(budgetOf(layers({ [tier]: compare('$2 or 20 runs') }))).toEqual({
				cost: 2,
				runs: 20,
				from: 'compare budget',
			})
			expect(budgetOf(layers({ [tier]: testing('$3 or 30 runs') }))).toEqual({
				cost: 3,
				runs: 30,
				from: 'test budget',
			})
		}
		// A compare budget from a lower tier wins over a test budget from a higher one.
		const both = layers({ user: compare('$2 or 20 runs'), repo: testing('$3 or 30 runs') })
		expect(budgetOf(both)).toEqual({ cost: 2, runs: 20, from: 'compare budget' })
	})

	it('E5: takes a project section for work in its folder alone', () => {
		const source = layers({ repo: compare('$2 or 20 runs') })
		const folder = section(source, 'pkg', compare('$4 or 40 runs'))
		expect(compareBudget(source, folder).budget).toMatchObject({ cost: 4, runs: 40 })
		expect(compareBudget(source, source.root as string).budget).toMatchObject({ cost: 2, runs: 20 })
	})

	it('E6: reads no plugin copy and no skill default', () => {
		const shipped = layers({ plugin: compare('$90 or 900 runs'), default: testing('$5 or 60 runs') })
		expect(budgetOf(shipped)).toEqual(budget)
		const team = layers({ plugin: compare('$90 or 900 runs'), repo: testing('$1 or 8 runs') })
		expect(budgetOf(team)).toEqual({ cost: 1, runs: 8, from: 'test budget' })
		const overlay = layers({
			plugin: testing('$90 or 900 runs'),
			repo: `---\nextends: [other]\n---\n\n${testing('$1 or 8 runs')}`,
		})
		expect(budgetOf(overlay)).toEqual({ cost: 1, runs: 8, from: 'test budget' })
		const other = layers({ default: testing('$5 or 60 runs'), repo: '## create\n\nask\n' })
		expect(budgetOf(other)).toEqual(budget)
	})

	it('E7: is $10 or 100 runs with neither budget set', () => {
		expect(budgetOf(layers({}))).toEqual({ cost: 10, runs: 100, from: 'default' })
	})

	it('E8: fills the limit a heading leaves out', () => {
		expect(budgetOf(layers({ repo: compare('$2') }))).toMatchObject({ cost: 2, runs: 100 })
		expect(budgetOf(layers({ repo: compare('20 runs') }))).toMatchObject({ cost: 10, runs: 20 })
		expect(budgetOf(layers({ repo: testing('$2') }))).toMatchObject({ cost: 2, runs: 60 })
		expect(budgetOf(layers({ repo: testing('20 runs') }))).toMatchObject({ cost: 5, runs: 20 })
	})

	it('E9: passes over a heading that names no limit, and returns it as unread', () => {
		const source = layers({ repo: `${compare('cheap')}\n${testing('$2 or 20 runs')}` })
		expect(compareBudget(source, source.root as string)).toEqual({
			budget: { cost: 2, runs: 20, from: 'test budget' },
			unread: ['compare budget'],
		})
		const neither = layers({ repo: testing('cheap') })
		expect(compareBudget(neither, neither.root as string)).toEqual({ budget, unread: ['test budget'] })
		const folder = section(neither, 'pkg', testing('cheap'))
		expect(compareBudget(neither, folder).unread).toEqual(['test budget'])
	})

	it('E10: applies a limit of zero as written', () => {
		expect(budgetOf(layers({ repo: compare('$0 or 0 runs') }))).toMatchObject({ cost: 0, runs: 0 })
		expect(estimate(plan(1, 1), undefined, 'codex', budgetOf(layers({ repo: compare('0 runs') }))).within).toBe(false)
	})
})
