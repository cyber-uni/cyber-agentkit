import { describe, expect, it } from 'vitest'
import { type Agreement, agreementLines, withMovement } from './judge-agreement.js'

const base: Agreement = {
	labeled: 4,
	agreed: 3,
	rate: 0.75,
	verdicts: { a: 'pass', b: 'fail', c: 'pass', d: 'pass' },
	disagreements: [{ label: 'd', person: 'fail', judge: 'pass' }],
	rubric: 'r1',
	judge: 'sonnet',
}

describe('agreementLines', () => {
	it('says when the agreement is too low to trust and points at the rubric', () => {
		const lines = agreementLines({ C1: { ...base, low: true } })
		expect(lines[0]).toBe('agreement C1: the judge matched a person on 3 of 4 labeled replies (75%)')
		expect(lines[1]).toContain('warning: low-agreement: C1')
		expect(lines[1]).toContain('d (person fail, judge pass)')
		expect(lines[1]).toContain('the rubric is the likelier fault')
	})

	it('warns when too few replies are labeled', () => {
		const lines = agreementLines({
			C1: { ...base, labeled: 2, agreed: 2, rate: 1, disagreements: [], few: true },
		})
		expect(lines.join('\n')).toContain('warning: few-labels: C1: 2 labeled replies are too few')
	})

	it('names what moved and why', () => {
		const now = { C1: { ...base, verdicts: { ...base.verdicts, d: 'fail' as const }, rubric: 'r2' } }
		const moved = withMovement(now, { C1: base })
		expect(agreementLines(moved).join('\n')).toContain(
			'moved C1: the rubric changed; verdicts moved on d (pass to fail)',
		)
	})
})

describe('withMovement', () => {
	it('leaves a criterion alone when nothing changed, or when there is no earlier result', () => {
		const set = { C1: base }
		expect(withMovement(set, set)).toEqual(set)
		expect(withMovement(set, undefined)).toBe(set)
	})
})
