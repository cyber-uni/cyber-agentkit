import { describe, expect, it } from 'vitest'
import { inputHashes } from './input-hashes.js'
import { scopedSkill } from './skill-design.fixtures.js'
import { coChange, measureStructure, predictStale } from './structure-measure.js'

const measured = () => {
	const hashes = inputHashes(scopedSkill(), ['C1', 'C2', 'C3'])
	if (!hashes) throw new Error('the fixture has readable evals')
	return measureStructure(hashes)
}

describe('measureStructure (#537)', () => {
	it('gives the same numbers on two runs over the same files', () => {
		const skill = scopedSkill()
		const run = () => measureStructure(inputHashes(skill, ['C1', 'C2', 'C3']) ?? {})
		expect(run()).toEqual(run())
	})

	it('counts the cases of each scope', () => {
		const { scopes, cases } = measured()
		expect(cases).toBe(6)
		expect(Object.fromEntries(scopes.map((scope) => [scope.scope, scope.cases]))).toEqual({
			audit: 1,
			root: 1,
			trigger: 3,
			write: 1,
		})
	})

	it('names the scopes a part is coupled to and the cases an edit to it makes stale', () => {
		const { parts } = measured()
		const style = parts.find((part) => part.part === 'references/style.md')
		expect(style).toMatchObject({ scopes: ['write'], cases: 1, global: false, cohesion: 1 })
		const settings = parts.find((part) => part.part === 'evals/evals.yaml settings')
		expect(settings).toMatchObject({ global: true, cases: 6 })
		expect(parts[0]?.cases).toBeGreaterThanOrEqual(parts.at(-1)?.cases ?? 0)
	})

	it('scores a scope by the share of its parts no other scope depends on', () => {
		const { scopes } = measured()
		const write = scopes.find((scope) => scope.scope === 'write')
		expect(write?.private).toBeGreaterThan(0)
		expect(write?.isolation).toBeLessThan(1)
		expect(write?.sharedWith['audit']).toBeGreaterThan(0)
		// The trigger scope reads the description alone, which no instructions scope does.
		expect(scopes.find((scope) => scope.scope === 'trigger')?.isolation).toBe(1)
	})

	it('is empty when the scope inputs were not recorded', () => {
		expect(measureStructure({})).toEqual({ cases: 0, scopes: [], parts: [] })
	})
})

describe('predictStale (#537)', () => {
	it('adds up the scopes and cases of the parts changed, and ignores a part it does not know', () => {
		const measure = measured()
		expect(predictStale(measure, ['references/style.md', 'not a part'])).toEqual({ scopes: ['write'], cases: 1 })
		expect(predictStale(measure, [])).toEqual({ scopes: [], cases: 0 })
		expect(predictStale(measure, ['evals/evals.yaml settings']).cases).toBe(6)
	})
})

describe('coChange (#537)', () => {
	const scopes: Record<string, string[]> = { 'a.md': ['one'], 'b.md': ['one'], 'c.md': ['two'] }
	const scopesOf = (file: string) => scopes[file] ?? []

	it('counts the pairs that change together and says whether a scope holds them together', () => {
		const result = coChange(
			[
				{ id: '1', files: ['a.md', 'b.md', 'x.ts'] },
				{ id: '2', files: ['a.md', 'b.md'] },
				{ id: '3', files: ['a.md', 'c.md'] },
			],
			scopesOf,
		)
		expect(result.pairs).toEqual([{ a: 'a.md', b: 'b.md', commits: 2, sameScope: true }])
		expect(result.commits.map((commit) => commit.scopes)).toEqual([['one'], ['one'], ['one', 'two']])
		expect(result.acrossScopes).toBeCloseTo(0.333, 3)
	})

	it('reports a pair across scopes as not held together, and lists a lower count on request', () => {
		const result = coChange([{ id: '1', files: ['a.md', 'c.md'] }], scopesOf, 1)
		expect(result.pairs).toEqual([{ a: 'a.md', b: 'c.md', commits: 1, sameScope: false }])
	})

	it('has no share for commits no scope reads', () => {
		expect(coChange([{ id: '1', files: ['x.ts'] }], scopesOf).acrossScopes).toBe(0)
	})
})
