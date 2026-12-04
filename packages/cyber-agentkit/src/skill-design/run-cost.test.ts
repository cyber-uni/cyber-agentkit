import { describe, expect, it } from 'vitest'
import {
	armCaps,
	armCost,
	costCapOf,
	expectedRunCost,
	liftCostLine,
	liftCostWarning,
	liftUsage,
	perPassingLine,
	runCostCap,
} from './run-cost.js'

describe('run cost cap (#394)', () => {
	it('records the runs, their total, and the dearest one, skipping a run with no cost', () => {
		expect(armCost([{ cost: 0.1 }, {}, { cost: 0.3 }])).toEqual({ runs: 2, total: 0.4, max: 0.3 })
		expect(armCost([{}, { cost: 0 }])).toBeUndefined()
	})

	it('holds a case with no recorded cost to the default', () => {
		expect(costCapOf(undefined, undefined)).toBe(runCostCap)
	})

	it('doubles the dearest recorded run, never below the default', () => {
		expect(costCapOf(undefined, { runs: 3, total: 0.3, max: 0.12 })).toBe(0.5)
		expect(costCapOf(undefined, { runs: 3, total: 1.5, max: 0.6 })).toBe(1.2)
	})

	it("lets a case's own cap win over both, even below the default", () => {
		expect(costCapOf(2, { runs: 3, total: 1.5, max: 0.6 })).toBe(2)
		expect(costCapOf(0.2, undefined)).toBe(0.2)
	})

	it('caps each arm from its own recorded cost', () => {
		expect(armCaps(undefined, { skill: { runs: 1, total: 0.9, max: 0.9 } })).toEqual({ skill: 1.8, baseline: 0.5 })
	})

	it('prices a run at the recorded average', () => {
		expect(expectedRunCost({ runs: 4, total: 1, max: 0.5 })).toBe(0.25)
		expect(expectedRunCost(undefined)).toBeUndefined()
	})
})

describe('usage per passing run (#496)', () => {
	const arm = (total: number, input: number, output: number, durationMs: number) => ({
		runs: 3,
		total,
		max: total,
		input,
		output,
		durationMs,
	})

	it('sums tokens and time over the runs that report them', () => {
		expect(
			armCost([
				{ cost: 0.1, input: 100, output: 10, durationMs: 1000 },
				{ cost: 0.2, input: 300 },
			]),
		).toEqual({ runs: 2, total: 0.3, max: 0.2, input: 400, output: 10, durationMs: 1000 })
	})

	it('gives each arm its cost, tokens, and passing runs over the cases both arms ran', () => {
		const usage = liftUsage([
			{
				passed: 3,
				ran: 3,
				baseline: { passed: 1, ran: 3 },
				cost: { skill: arm(0.6, 3000, 600, 9000), baseline: arm(0.15, 750, 150, 3000) },
			},
			{ passed: 1, ran: 1, cost: { skill: arm(1, 1, 1, 1) } },
		])
		expect(usage).toEqual({
			skill: { runs: 3, passed: 3, cost: 0.6, tokens: 3600, durationMs: 9000 },
			baseline: { runs: 3, passed: 1, cost: 0.15, tokens: 900, durationMs: 3000 },
		})
		expect(liftUsage([{ passed: 1, ran: 1 }])).toBeUndefined()
	})

	it('warns when a passing run costs twice as much with the skill, only when the skill raises the pass rate', () => {
		const costly = {
			skill: { runs: 3, passed: 3, cost: 1.2, tokens: 12000 },
			baseline: { runs: 3, passed: 1, cost: 0.15, tokens: 900 },
		}
		expect(liftCostWarning(costly)).toEqual([
			{ measure: 'cost', times: 2.7 },
			{ measure: 'tokens', times: 4.4 },
		])
		expect(liftCostLine(costly)).toMatch(/^warning: lift-cost: .*2\.7 times the dollars and 4.4 times the tokens/)
		expect(liftCostWarning({ ...costly, skill: { ...costly.skill, passed: 1 } })).toEqual([])
		expect(liftCostWarning({ ...costly, baseline: { ...costly.baseline, passed: 0 } })).toEqual([])
		expect(perPassingLine(costly)).toContain('with the skill $0.40, 4.0k tokens per passing run (3 of 3 passed)')
	})
})
