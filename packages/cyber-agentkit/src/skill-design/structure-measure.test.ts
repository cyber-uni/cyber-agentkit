import { describe, expect, it } from 'vitest'
import { inputHashes } from './input-hashes.js'
import { optedInSkill, scopedSkill } from './skill-design.fixtures.js'
import {
	coChange,
	fileOf,
	measureStructure,
	predictStale,
	structureSource,
	structureSummary,
} from './structure-measure.js'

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
		expect(style).toMatchObject({ scopes: ['write'], cases: 1, global: false, required: false, cohesion: 1 })
		const settings = parts.find((part) => part.part === 'evals/evals.yaml settings')
		expect(settings).toMatchObject({ global: true, required: true, cases: 6 })
		expect(parts[0]?.cases).toBeGreaterThanOrEqual(parts.at(-1)?.cases ?? 0)
	})

	it('scores a scope by the share of its files no other scope reads', () => {
		const { scopes } = measured()
		const write = scopes.find((scope) => scope.scope === 'write')
		expect(write).toMatchObject({ private: write?.files })
		expect(write?.sharedWith['audit']).toBeGreaterThan(0)
		// The trigger scope reads the description alone, which no instructions scope does.
		expect(scopes.find((scope) => scope.scope === 'trigger')?.isolation).toBe(1)
	})

	// Three commands, each with its own instructions file and router row, laid out as references/isolation.md says.
	const routed = (extra: Record<string, Record<string, string>> = {}) => {
		const inputs: Record<string, Record<string, string>> = {}
		for (const name of ['write', 'changelog', 'announce'])
			inputs[name] = {
				'SKILL.md front matter': 'h',
				'SKILL.md shared text': 'h',
				'SKILL.md ## Done when': 'h',
				[`SKILL.md router row for references/${name}.md`]: 'h',
				[`references/${name}.md`]: 'h',
				'evals/evals.yaml settings': 'h',
				...extra[name],
			}
		inputs['root'] = { 'SKILL.md front matter': 'h', 'SKILL.md body': 'h', 'evals/evals.yaml settings': 'h' }
		inputs['trigger'] = { description: 'h', 'evals/evals.yaml settings': 'h' }
		return measureStructure({ inputs })
	}
	const isolationOf = (measure: ReturnType<typeof measureStructure>) =>
		Object.fromEntries(measure.scopes.map((scope) => [scope.scope, scope.isolation]))

	it('leaves out the parts every routed skill must have, so a command in its own file scores 1 (#543)', () => {
		expect(isolationOf(routed())).toEqual({ announce: 1, changelog: 1, root: 1, trigger: 1, write: 1 })
		expect(routed().scopes.find((scope) => scope.scope === 'write')).toMatchObject({ files: 1, private: 1 })
	})

	it('counts a file another scope reads as shared, and a router row as the file it routes to (#543)', () => {
		const measure = routed({ write: { 'references/changelog.md': 'h' } })
		expect(isolationOf(measure)).toMatchObject({ write: 0.5, changelog: 0, announce: 1 })
	})

	it('does not raise isolation when a file is split into sections (#543)', () => {
		const whole = routed({ write: { 'reference style': 'h' }, announce: { 'reference style': 'h' } })
		const split = routed({
			write: { 'reference style': 'h', 'reference style ## Tone': 'h', 'reference style ## Length': 'h' },
			announce: { 'reference style': 'h', 'reference style ## Tone': 'h' },
		})
		expect(isolationOf(split)).toEqual(isolationOf(whole))
		expect(isolationOf(whole)).toMatchObject({ write: 0.5, announce: 0.5 })
		// A section of SKILL.md other than `## Done when` is shared text, and counts as SKILL.md.
		const sections = routed({ write: { 'SKILL.md ## Rules': 'h' }, announce: { 'SKILL.md ## Rules': 'h' } })
		expect(isolationOf(sections)).toMatchObject({ write: 0.5, announce: 0.5, changelog: 1 })
	})

	it('is empty when the scope inputs were not recorded', () => {
		expect(measureStructure({})).toEqual({ cases: 0, scopes: [], parts: [] })
	})

	it('sums up isolation, and the widest shared part a layout can change', () => {
		const [isolation, widest] = structureSummary(
			routed({ write: { 'reference style': 'h' }, announce: { 'reference style': 'h' } }),
		)
		expect(isolation).toBe('isolation: announce 0.5, changelog 1, root 1, trigger 1, write 0.5')
		expect(widest).toMatch(
			/^widest shared part: reference style, blast radius 0 cases in 2 scopes \(announce, write\), cohesion [\d.]+$/,
		)
	})

	it('says a part every routed skill has is no reason to restructure, when no other part is shared', () => {
		expect(structureSummary(routed())[1]).toMatch(
			/^widest shared part: .+, blast radius \d+ cases in \d scopes \(.+\), cohesion [\d.]+; every routed skill has this part, so it is no reason to restructure$/,
		)
	})

	it('says so when nothing is shared, or nothing was measured', () => {
		const none = 'widest shared part: none, so no blast radius or cohesion to report'
		expect(structureSummary(measureStructure({ inputs: { root: { 'SKILL.md body': 'h' } } }))).toEqual([
			'isolation: root 1',
			none,
		])
		expect(structureSummary(measureStructure({}))).toEqual(['isolation: no scope', none])
	})
})

describe('measureStructure from declared edges (#663)', () => {
	const measured = () => {
		const hashes = inputHashes(optedInSkill(), ['C1', 'C2', 'C3'])
		if (!hashes) throw new Error('the fixture has readable evals')
		return { hashes, measure: measureStructure(hashes) }
	}

	it('R1: computes blast radius from the declared-edge inputs of each scope', () => {
		const { hashes, measure } = measured()
		expect(hashes.bases).toEqual({ root: 'edges', write: 'edges', audit: 'edges' })
		const voice = measure.parts.find((part) => part.part === 'SKILL.md#voice')
		expect(voice).toMatchObject({ scopes: ['write'], cases: 1 })
		expect(measure.parts.map((part) => part.part)).toEqual(expect.arrayContaining(['SKILL.md#style', 'SKILL.md#voice']))
	})

	it('R3: leaves a section no declared edge reaches out of every scope, so it has no blast radius', () => {
		const { measure } = measured()
		expect(measure.parts.map((part) => part.part)).not.toContain('SKILL.md#unused')
		expect(measure.parts.map((part) => part.part)).not.toContain('references/guide.md#two')
	})

	it('R2: a skill that does not opt in still measures the guessed heading inputs', () => {
		const hashes = inputHashes(scopedSkill(), ['C1', 'C2', 'C3'])
		if (!hashes) throw new Error('the fixture has readable evals')
		expect(hashes.bases).toBeUndefined()
		expect(Object.keys(hashes.inputs?.['write'] ?? {})).toContain('SKILL.md ## Done when')
	})
})

describe('structureSource (#663)', () => {
	it('R5: names declared edges when every scope other than trigger was taken by edges', () => {
		expect(
			structureSource({
				inputs: { trigger: { description: 'h' }, root: { 'SKILL.md': 'h' }, write: { 'references/write.md': 'h' } },
				bases: { root: 'edges', write: 'edges' },
			}),
		).toEqual({ source: 'declared edges' })
	})

	it('R6: names guessed headings and links when no scope was taken by edges', () => {
		expect(
			structureSource({
				inputs: { trigger: { description: 'h' }, root: { 'SKILL.md body': 'h' } },
			}),
		).toEqual({ source: 'guessed headings and links' })
	})

	it('names each scope when some were taken by edges and some were not', () => {
		expect(
			structureSource({
				inputs: { root: { 'SKILL.md': 'h' }, write: { 'SKILL.md ## Done when': 'h' } },
				bases: { root: 'edges' },
			}),
		).toEqual({
			source: 'mixed',
			sources: { root: 'declared edges', write: 'guessed headings and links' },
		})
	})
})

describe('fileOf (#543)', () => {
	it('names the file of a section, and of a router row the file it routes to', () => {
		expect(fileOf('reference skill-design.autonomy ## create')).toBe('reference skill-design.autonomy')
		expect(fileOf('SKILL.md ## Rules')).toBe('SKILL.md')
		expect(fileOf('SKILL.md router row for references/write.md')).toBe('references/write.md')
		expect(fileOf('references/write.md')).toBe('references/write.md')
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
