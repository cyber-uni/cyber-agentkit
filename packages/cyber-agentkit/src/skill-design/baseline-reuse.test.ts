import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { baselineKeys, pluginWithoutSkillHash, reusableBaseline, withReusedBaselines } from './baseline-reuse.js'
import type { ExpectedEntry, ExpectedFile } from './expected-result.js'
import { shippedSandbox } from './skill-design.fixtures.js'
import type { PlannedCase, TestPlan } from './test-plan.js'
import { plannedRuns } from './test-progress.js'

function plugin(files: Record<string, string>): string {
	const root = mkdtempSync(join(tmpdir(), 'baseline-plugin-'))
	const all = {
		'.claude-plugin/plugin.json': JSON.stringify({ name: 'notes', skills: './skills/' }),
		'skills/release-notes/SKILL.md': '---\nname: release-notes\ndescription: x\n---\nWrite notes.\n',
		'skills/other/SKILL.md': '---\nname: other\ndescription: y\n---\nDo other things.\n',
		...files,
	}
	for (const [path, text] of Object.entries(all)) {
		mkdirSync(dirname(join(root, path)), { recursive: true })
		writeFileSync(join(root, path), text)
	}
	return root
}

describe('pluginWithoutSkillHash (#551)', () => {
	it('is none for a skill in no plugin', () => {
		expect(pluginWithoutSkillHash(mkdtempSync(join(tmpdir(), 'lone-skill-')))).toBe('none')
	})

	it('ignores the skill under test and the eval results of every skill, and sees the rest of the plugin', () => {
		const root = plugin({})
		const skill = join(root, 'skills', 'release-notes')
		const before = pluginWithoutSkillHash(skill)
		writeFileSync(join(skill, 'SKILL.md'), '---\nname: release-notes\ndescription: x\n---\nWrite better notes.\n')
		mkdirSync(join(root, 'skills', 'other', 'evals', 'accepted'), { recursive: true })
		writeFileSync(join(root, 'skills', 'other', 'evals', 'expected.json'), '{}')
		writeFileSync(join(root, 'skills', 'other', 'evals', 'accepted', 'one.json'), '{}')
		expect(pluginWithoutSkillHash(skill)).toBe(before)
		writeFileSync(join(root, 'skills', 'other', 'SKILL.md'), '---\nname: other\ndescription: y\n---\nChanged.\n')
		expect(pluginWithoutSkillHash(skill)).not.toBe(before)
	})
})

const outcome: PlannedCase = {
	id: 'two-prs',
	kind: 'outcome',
	prompt: 'write the notes',
	rubrics: { C1: [{ contains: 'x' }] },
	judged: { C2: 'names each PR' },
}
const plan: TestPlan = {
	model: 'claude-sonnet-5-5',
	judge: 'claude-sonnet-5-5',
	runs: 3,
	threshold: 2,
	timeout: 300,
	concurrency: 2,
	cases: [{ id: 'trigger-1', kind: 'trigger', prompt: 'p', expect: 'fire', rubrics: {}, judged: {} }, outcome],
	criteria: ['C1', 'C2'],
	notTested: [],
	notRun: [],
}
const inputs = {
	scopes: { root: 'sha256:root' },
	cases: { 'trigger-1': 'sha256:t', 'two-prs': 'sha256:case' },
	scopeOf: { 'trigger-1': 'trigger', 'two-prs': 'root' },
	inputs: { root: { 'evals/evals.yaml settings': 'sha256:settings' } },
}
const context = {
	harness: 'claude-code',
	sandbox: shippedSandbox('claude-code'),
	skillFolder: mkdtempSync(join(tmpdir(), 'lone-')),
}
const entry = (key: string, extra: Partial<ExpectedEntry> = {}): ExpectedEntry => ({
	scope: 'root',
	status: 'pass',
	passed: 3,
	ran: 3,
	criteria: {
		C1: { status: 'pass', passed: 3, ran: 3, baseline: { passed: 1, ran: 3 } },
		C2: { status: 'pass', passed: 3, ran: 3, baseline: { passed: 0, ran: 3 } },
	},
	cost: { skill: { runs: 3, total: 0.6, max: 0.2 }, baseline: { runs: 3, total: 0.3, max: 0.1 } },
	at: '2026-12-01T00:00:00.000Z',
	hashes: { case: 'sha256:case', scope: 'sha256:root', baseline: key },
	...extra,
})
const fileWith = (item: ExpectedEntry): ExpectedFile =>
	({ version: 2, skill: 'release-notes', at: item.at, entries: { 'two-prs': item } }) as unknown as ExpectedFile

describe('baselineKeys (#551)', () => {
	const key = (changes: Partial<TestPlan> = {}, more: Partial<typeof context> = {}, hashes = inputs) =>
		baselineKeys({ ...plan, ...changes }, hashes, { ...context, ...more })['two-prs']

	it('keys outcome cases only', () => {
		expect(Object.keys(baselineKeys(plan, inputs, context))).toEqual(['two-prs'])
	})

	it('changes with the case, the shared settings, the runs, the model, the judge, and the harness', () => {
		const base = key()
		expect(key({}, {}, { ...inputs, cases: { ...inputs.cases, 'two-prs': 'sha256:other' } })).not.toBe(base)
		expect(key({}, {}, { ...inputs, inputs: { root: { 'evals/evals.yaml settings': 'sha256:2' } } })).not.toBe(base)
		expect(key({ runs: 5 })).not.toBe(base)
		expect(key({ model: 'claude-haiku-5-5' })).not.toBe(base)
		expect(key({ judge: 'claude-opus-5-5' })).not.toBe(base)
		expect(key({}, { harness: 'codex' })).not.toBe(base)
		// how many go at once and the threshold change no run
		expect(key({ concurrency: 7, threshold: 3 })).toBe(base)
	})

	it('ignores the judge for a case no judge grades', () => {
		const ungraded = { ...outcome, judged: {} }
		const of = (judge: string) =>
			baselineKeys({ ...plan, judge, cases: [ungraded] }, inputs, context)['two-prs'] as string
		expect(of('claude-opus-5-5')).toBe(of('claude-sonnet-5-5'))
	})
})

describe('withReusedBaselines (#551)', () => {
	const keys = baselineKeys(plan, inputs, context)
	const key = keys['two-prs'] as string

	it("marks a case whose entry holds a baseline recorded against the same key, with that entry's counts and cost", () => {
		const reused = withReusedBaselines(plan, keys, fileWith(entry(key)))
		expect(reused.cases[1]?.baselineFrom).toEqual({
			at: '2026-12-01T00:00:00.000Z',
			criteria: { C1: { passed: 1, ran: 3 }, C2: { passed: 0, ran: 3 } },
			cost: { runs: 3, total: 0.3, max: 0.1 },
		})
		expect(plannedRuns(reused)).toBe(6)
		expect(plannedRuns(plan)).toBe(9)
	})

	it('names the result the counts first came from when the entry reused them itself', () => {
		const reused = withReusedBaselines(plan, keys, fileWith(entry(key, { baselineAt: '2026-11-01T00:00:00.000Z' })))
		expect(reused.cases[1]?.baselineFrom?.at).toBe('2026-11-01T00:00:00.000Z')
	})

	it('reuses nothing for another key, an entry with no key, a criterion with no baseline, or --no-baseline', () => {
		expect(withReusedBaselines(plan, keys, fileWith(entry('sha256:other')))).toBe(plan)
		expect(withReusedBaselines(plan, keys, fileWith(entry(key, { hashes: { case: 'a', scope: 'b' } })))).toBe(plan)
		const partial = entry(key)
		partial.criteria = { C1: partial.criteria?.['C1'] as NonNullable<ExpectedEntry['criteria']>[string] }
		expect(withReusedBaselines(plan, keys, fileWith(partial))).toBe(plan)
		const none = { ...plan, noBaseline: true as const }
		expect(withReusedBaselines(none, keys, fileWith(entry(key)))).toBe(none)
		expect(withReusedBaselines(plan, keys, undefined)).toBe(plan)
	})

	it("reuses a guard's baseline only when its entry has its own count", () => {
		const guard = { ...plan, cases: [{ ...outcome, guard: true as const }] }
		expect(reusableBaseline(guard.cases[0] as PlannedCase, key, fileWith(entry(key)))).toBeUndefined()
		const counted = entry(key, { guard: true, baseline: { passed: 0, ran: 3 } })
		expect(reusableBaseline(guard.cases[0] as PlannedCase, key, fileWith(counted))?.baseline).toEqual({
			passed: 0,
			ran: 3,
		})
	})
})
