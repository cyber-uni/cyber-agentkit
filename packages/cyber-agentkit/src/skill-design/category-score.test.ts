import { describe, expect, it } from 'vitest'
import { categories, defaultWeights, scoreText } from './category-score.js'
import { reportMarkdown, resultScore } from './eval-report.js'
import { makeSkill } from './skill-design.fixtures.js'
import type { TestResult } from './test-result.js'
import { evalsProblems } from './verification-checks.js'

const skillMd = `---
name: release-notes
description: Write release notes for a release. Not for summarizing one pull request.
---

# Release notes
`

const evals = `trigger:
  - id: fires
    prompt: write the notes
    expect: fire
  - id: skips
    prompt: review this
    expect: skip
    category: edge
outcome:
  - id: spec-case
    prompt: write the notes
  - id: real-use
    prompt: the notes from last week
    category: corpus
  - id: narrow
    prompt: the heading only
    category: unit
  - id: guard-case
    prompt: keep the heading
    guard: true
  - id: deferred
    prompt: the odd path
    category: edge
`

const statuses = {
	model: 'sonnet',
	cases: [
		{ case: 'fires', status: 'pass' },
		{ case: 'skips', status: 'fail' },
		{ case: 'spec-case', status: 'pass' },
		{ case: 'real-use', status: 'pass' },
		{ case: 'narrow', status: 'fail' },
		{ case: 'guard-case', status: 'pass' },
		{ case: 'deferred', status: 'not-run' },
	],
}

const scored = (yaml: string) => {
	const skill = makeSkill({ 'SKILL.md': skillMd, 'evals/evals.yaml': yaml })
	return resultScore({ ...statuses, skill: 'release-notes' } as TestResult, skill.folder)
}

describe('category score (#637)', () => {
	it('weighs a mixed result by the shipped weights, and a guard as its category', () => {
		const score = scored(evals)
		expect(defaultWeights).toEqual({ corpus: 5, acceptance: 5, trigger: 3, unit: 2, edge: 1 })
		expect(score.value).toBeCloseTo(13 / 16)
		expect(score.covered).toBeCloseTo(15.5)
		expect(score.weight).toBe(16)
		expect(score.categories).toEqual([
			{ category: 'corpus', weight: 5, passed: 1, verdicts: 1, cases: 1 },
			{ category: 'acceptance', weight: 5, passed: 2, verdicts: 2, cases: 2 },
			{ category: 'trigger', weight: 3, passed: 1, verdicts: 1, cases: 1 },
			{ category: 'unit', weight: 2, passed: 0, verdicts: 1, cases: 1 },
			{ category: 'edge', weight: 1, passed: 0, verdicts: 1, cases: 2 },
		])
		expect(scoreText(score)).toEqual([
			'score 0.8125, coverage 15.5 of 16 weight',
			'category corpus (weight 5): 1 of 1 passed, coverage 1 of 1',
			'category acceptance (weight 5): 2 of 2 passed, coverage 2 of 2',
			'category trigger (weight 3): 1 of 1 passed, coverage 1 of 1',
			'category unit (weight 2): 0 of 1 passed, coverage 1 of 1',
			'category edge (weight 1): 0 of 1 passed, coverage 1 of 2',
		])
	})

	it('uses the weights a skill sets in evals.yaml over the shipped ones', () => {
		const score = scored(`weights:\n  acceptance: 10\n  edge: 4\n${evals}`)
		expect(score.value).toBeCloseTo(18 / 24)
		expect(score.covered).toBeCloseTo(22)
		expect(score.weight).toBe(24)
		expect(score.categories.map((line) => [line.category, line.weight])).toEqual([
			['corpus', 5],
			['acceptance', 10],
			['trigger', 3],
			['unit', 2],
			['edge', 4],
		])
	})

	it('leaves a known failure and a case on another model out of the pass rate', () => {
		const skill = makeSkill({
			'SKILL.md': skillMd,
			'evals/evals.yaml': `${evals}  - id: known-case\n    prompt: the marked one\n`,
		})
		const score = resultScore(
			{
				...statuses,
				cases: [
					...statuses.cases.map((item) => (item.case === 'real-use' ? { ...item, model: 'other' } : item)),
					{ case: 'known-case', status: 'known-failure' },
				],
			} as TestResult,
			skill.folder,
		)
		expect(score.categories.find((line) => line.category === 'corpus')).toEqual({
			category: 'corpus',
			weight: 5,
			passed: 0,
			verdicts: 0,
			cases: 1,
		})
		expect(score.categories.find((line) => line.category === 'acceptance')).toEqual({
			category: 'acceptance',
			weight: 5,
			passed: 2,
			verdicts: 2,
			cases: 3,
		})
		expect(score.value).toBeCloseTo((5 + 3) / (5 + 3 + 2 + 1))
	})

	it('shows the score and a line per category in the report', () => {
		const score = scored(evals)
		const text = reportMarkdown({
			skill: 'release-notes',
			hasResult: true,
			at: '2026-11-14T09:00:00Z',
			runs: 3,
			threshold: 2,
			baseline: 'without the skill',
			baselineRan: true,
			score,
		})
		expect(text).toContain('**Score** 0.8125. Coverage 15.5 of 16 weight.')
		expect(text).toContain('| acceptance | 5 | 2 of 2 | 2 of 2 |')
		expect(text).toContain('| edge | 1 | 0 of 1 | 1 of 2 |')
	})

	it('rejects a category or a weight that is not one of the five', () => {
		for (const category of categories)
			expect(evalsProblems({ outcome: [{ id: 'a', prompt: 'p', category }] })).toEqual([])
		expect(evalsProblems({ outcome: [{ id: 'a', prompt: 'p', category: 'extension' }] })).toEqual([
			`outcome case 1: \`category\` is not one of ${categories.join(', ')}`,
		])
		expect(evalsProblems({ weights: { edge: 4 } })).toEqual([])
		expect(evalsProblems({ weights: { extension: 4 } })).toEqual([
			`\`weights\` has \`extension\`, which is not one of ${categories.join(', ')}`,
		])
		expect(evalsProblems({ weights: { edge: 0 } })).toEqual(['`weights.edge` is not a positive number'])
	})
})
