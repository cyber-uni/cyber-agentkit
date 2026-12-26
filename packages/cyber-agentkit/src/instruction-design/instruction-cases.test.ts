import { describe, expect, it } from 'vitest'
import { type InstructionCasesFile, planCases } from './instruction-cases.js'

/** The plan of one case, with the counts the cases file sets and the run count the author gives. */
function planned(set: { runs?: number; threshold?: number } = {}, runs?: number) {
	const cases: InstructionCasesFile = {
		...set,
		criteria: { C1: 'The change is committed.' },
		outcome: [{ id: 'one-fix', prompt: 'Fix it.', checks: { C1: [{ script: 'true' }] } }],
	}
	const result = planCases({ cases, path: '/repo/cases.yaml' }, { runs, display: 'cases.yaml' })
	if ('problem' in result) throw new Error(result.problem)
	return { runs: result.plan.runs, threshold: result.plan.threshold }
}

describe('planning the runs of a comparison', () => {
	it('E1: plans 5 runs when neither the cases file nor the author sets a count', () => {
		expect(planned().runs).toBe(5)
	})

	it("E2: plans the cases file's count in place of 5", () => {
		expect(planned({ runs: 7 }).runs).toBe(7)
		expect(planned({ runs: 2 }).runs).toBe(2)
	})

	it("E3: plans the author's count in place of both", () => {
		expect(planned({ runs: 7 }, 4).runs).toBe(4)
		expect(planned({}, 9).runs).toBe(9)
	})

	it('E4: passes a criterion on more than half of the planned runs when the cases file sets no threshold', () => {
		expect(planned().threshold).toBe(3)
		expect(planned({ runs: 3 }).threshold).toBe(2)
		expect(planned({}, 4).threshold).toBe(3)
		expect(planned({}, 1).threshold).toBe(1)
	})

	it("E5: keeps the cases file's threshold whatever run count is planned", () => {
		expect(planned({ threshold: 2 }).threshold).toBe(2)
		expect(planned({ runs: 3, threshold: 3 }, 8).threshold).toBe(3)
		expect(planned({ threshold: 4 }, 2)).toEqual({ runs: 2, threshold: 4 })
	})
})
