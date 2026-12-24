import { createHash } from 'node:crypto'
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { describe, expect, it } from 'vitest'
import {
	baselineCalls,
	baselineKeys,
	baselineRegradeLines,
	baselineRerunLines,
	calledSkillHashes,
	gradingHashes,
	pluginWithoutSkillHash,
	recordedCalls,
	reusableBaseline,
	withReusedBaselines,
} from './baseline-reuse.js'
import type { ExpectedEntry, ExpectedFile } from './expected-result.js'
import { shippedSandbox } from './skill-design.fixtures.js'
import { estimateTest } from './test-estimate.js'
import { baselineRunsLeft, type PlannedCase, type TestPlan } from './test-plan.js'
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
	it("leaves out what no run loads: source, tests, lockfiles, configs, the root's README and CHANGELOG, other skills' evals, unread package.json fields, and the version (#562)", () => {
		const root = plugin({
			'package.json': JSON.stringify({ name: 'notes', version: '1.0.0', type: 'module', scripts: { a: 'x' } }),
		})
		const skill = join(root, 'skills', 'release-notes')
		const before = pluginWithoutSkillHash(skill)
		const unloaded: Record<string, string> = {
			'package.json': JSON.stringify({
				name: 'notes',
				version: '1.1.0',
				type: 'module',
				scripts: { a: 'y', b: 'z' },
				devDependencies: { vitest: '1' },
			}),
			'.claude-plugin/plugin.json': JSON.stringify({ name: 'notes', version: '1.1.0', skills: './skills/' }),
			'src/index.ts': 'export {}',
			'tests/a.test.ts': 'x',
			'skills/other/scripts/run.test.mjs': 'x',
			'pnpm-lock.yaml': 'x',
			'tsconfig.json': '{}',
			'CHANGELOG.md': '# 1.1.0',
			'README.md': 'docs',
			'skills/other/evals/evals.yaml': 'cases: []',
			'.turbo/cache': 'x',
		}
		for (const [path, text] of Object.entries(unloaded)) {
			mkdirSync(dirname(join(root, path)), { recursive: true })
			writeFileSync(join(root, path), text)
		}
		expect(pluginWithoutSkillHash(skill)).toBe(before)
	})

	it("sees what every run loads: a manifest's fields, the fields Node reads, components, and other skills' names and descriptions (#562, #566)", () => {
		const loaded: Record<string, string> = {
			'package.json': JSON.stringify({ name: 'notes', type: 'commonjs' }),
			'.claude-plugin/plugin.json': JSON.stringify({ name: 'notes', skills: './skills/', hooks: './hooks.json' }),
			'hooks/hooks.json': '{}',
			'skills/other/SKILL.md': '---\nname: other\ndescription: y, changed\n---\nDo other things.\n',
			'skills/added/SKILL.md': '---\nname: added\ndescription: z\n---\nNew.\n',
		}
		const root = plugin({
			'package.json': JSON.stringify({ name: 'notes', type: 'module' }),
			'skills/other/scripts/run.mjs': 'x',
			'skills/other/references/guide.md': 'x',
		})
		const skill = join(root, 'skills', 'release-notes')
		for (const [path, text] of Object.entries(loaded)) {
			const before = pluginWithoutSkillHash(skill)
			mkdirSync(dirname(join(root, path)), { recursive: true })
			writeFileSync(join(root, path), text)
			expect(pluginWithoutSkillHash(skill), path).not.toBe(before)
		}
	})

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
		writeFileSync(join(root, 'skills', 'other', 'SKILL.md'), '---\nname: other\ndescription: y, changed\n---\nx\n')
		expect(pluginWithoutSkillHash(skill)).not.toBe(before)
	})

	it("leaves out another skill's body, scripts, references, and assets, which a run sees only by calling it (#566)", () => {
		const root = plugin({ 'skills/other/scripts/run.mjs': 'x' })
		const skill = join(root, 'skills', 'release-notes')
		const before = pluginWithoutSkillHash(skill)
		const unseen: Record<string, string> = {
			'skills/other/SKILL.md': '---\nname: other\ndescription: y\n---\nDo other things better.\n',
			'skills/other/scripts/run.mjs': 'rebuilt',
			'skills/other/references/guide.md': 'new',
			'skills/other/assets/template.md': 'new',
		}
		for (const [path, text] of Object.entries(unseen)) {
			mkdirSync(dirname(join(root, path)), { recursive: true })
			writeFileSync(join(root, path), text)
			expect(pluginWithoutSkillHash(skill), path).toBe(before)
		}
	})
})

describe('calledSkillHashes (#566)', () => {
	it("hashes the whole folder of each called skill, by its name, without the plugin's prefix", () => {
		const root = plugin({ 'skills/other/scripts/run.mjs': 'x' })
		const skill = join(root, 'skills', 'release-notes')
		const before = calledSkillHashes(skill, ['notes:other', 'other'])
		expect(Object.keys(before)).toEqual(['other'])
		writeFileSync(join(root, 'skills', 'other', 'scripts', 'run.mjs'), 'rebuilt')
		expect(calledSkillHashes(skill, ['other'])['other']).not.toBe(before['other'])
		const rebuilt = calledSkillHashes(skill, ['other'])
		mkdirSync(join(root, 'skills', 'other', 'evals'), { recursive: true })
		writeFileSync(join(root, 'skills', 'other', 'evals', 'evals.yaml'), 'cases: []')
		expect(calledSkillHashes(skill, ['other'])).toEqual(rebuilt)
	})

	it('hashes a name the plugin holds no other skill of as none, and the skill under test among them', () => {
		const root = plugin({})
		const skill = join(root, 'skills', 'release-notes')
		expect(calledSkillHashes(skill, ['elsewhere:review', 'release-notes'])).toEqual({
			'release-notes': 'none',
			review: 'none',
		})
		expect(calledSkillHashes(skill, [])).toEqual({})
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
	hashes: { case: 'sha256:case', scope: 'sha256:root', baseline: key, baselineGrading: gradingHashes(outcome) },
	...extra,
})
const fileWith = (item: ExpectedEntry): ExpectedFile =>
	({ version: 2, skill: 'release-notes', at: item.at, entries: { 'two-prs': item } }) as unknown as ExpectedFile

describe('baselineKeys (#551)', () => {
	const key = (changes: Partial<TestPlan> = {}, more: Partial<typeof context> = {}, hashes = inputs) =>
		baselineKeys({ ...plan, ...changes }, hashes, { ...context, ...more }).keys['two-prs']

	it('keys outcome cases only', () => {
		expect(Object.keys(baselineKeys(plan, inputs, context).keys)).toEqual(['two-prs'])
	})

	it('changes with the case, the shared settings, the model, the judge, and the harness', () => {
		const base = key()
		expect(key({}, {}, { ...inputs, cases: { ...inputs.cases, 'two-prs': 'sha256:other' } })).not.toBe(base)
		expect(key({}, {}, { ...inputs, inputs: { root: { 'evals/evals.yaml settings': 'sha256:2' } } })).not.toBe(base)
		expect(key({ model: 'claude-haiku-5-5' })).not.toBe(base)
		expect(key({ judge: 'claude-opus-5-5' })).not.toBe(base)
		expect(key({}, { harness: 'codex' })).not.toBe(base)
		// how many go at once and the threshold change no run, and each run holds at any run count (#568)
		expect(key({ concurrency: 7, threshold: 3 })).toBe(base)
		expect(key({ runs: 5, threshold: 4 })).toBe(base)
		expect(baselineKeys(plan, inputs, context).parts['two-prs']).not.toHaveProperty('runs')
	})

	it('ignores the judge for a case no judge grades', () => {
		const ungraded = { ...outcome, judged: {} }
		const of = (judge: string) =>
			baselineKeys({ ...plan, judge, cases: [ungraded] }, inputs, context).keys['two-prs'] as string
		expect(of('claude-opus-5-5')).toBe(of('claude-sonnet-5-5'))
	})
})

describe("baselineKeys' provider part (#727)", () => {
	const provider = (stubs?: PlannedCase['stubs']) =>
		baselineKeys({ ...plan, cases: [{ ...outcome, ...(stubs ? { stubs } : {}) }] }, inputs, context).parts['two-prs']
			?.provider
	// The part every baseline recorded at provider version 6 holds.
	const recorded = createHash('sha256').update('6').digest('hex').slice(0, 16)

	it('keeps its recorded value for a case with no stub that runs a reply script', () => {
		expect(provider()).toBe(recorded)
		expect(provider({ spec: '/evals/stubs/spec.md' })).toBe(recorded)
		expect(provider({ spec: { reply: 'done' }, code: { 'reply-file': '/evals/stubs/code.md' } })).toBe(recorded)
		expect(provider({ spec: { replies: [], reply: 'done' } })).toBe(recorded)
	})

	it('has another value for a case with a stub that runs a reply script: replies, patch, or files', () => {
		for (const scripted of [
			{ replies: [{ with: 'fix', reply: 'Fixed' }] },
			{ reply: 'Fixed', patch: '/evals/stubs/fix.diff' },
			{ reply: 'Done', files: '/evals/stubs/after' },
		])
			expect(provider({ plain: '/evals/stubs/spec.md', spec: scripted }), JSON.stringify(scripted)).not.toBe(recorded)
	})
})

describe('withReusedBaselines (#551)', () => {
	const keys = baselineKeys(plan, inputs, context)
	const key = keys.keys['two-prs'] as string

	it("marks a case whose entry holds a baseline recorded against the same key, with that entry's counts and cost", () => {
		const reused = withReusedBaselines(plan, keys, fileWith(entry(key)))
		expect(reused.cases[1]?.baselineFrom).toEqual({
			at: '2026-12-01T00:00:00.000Z',
			runs: 3,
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
		const reuses = (file: ExpectedFile) => withReusedBaselines(plan, keys, file).cases[1]?.baselineFrom
		expect(reuses(fileWith(entry('sha256:other')))).toBeUndefined()
		expect(reuses(fileWith(entry(key, { hashes: { case: 'a', scope: 'b' } })))).toBeUndefined()
		const partial = entry(key)
		partial.criteria = { C1: partial.criteria?.['C1'] as NonNullable<ExpectedEntry['criteria']>[string] }
		expect(reuses(fileWith(partial))).toBeUndefined()
		const none = { ...plan, noBaseline: true as const }
		expect(withReusedBaselines(none, keys, fileWith(entry(key)))).toBe(none)
		expect(withReusedBaselines(plan, keys, undefined)).toBe(plan)
	})

	it('names the parts of the key that changed when a recorded baseline runs again (#562)', () => {
		const recorded = { ...plan, model: 'claude-haiku-5-5', timeout: 600 }
		const old = baselineKeys(recorded, inputs, context)
		const file = fileWith(
			entry(old.keys['two-prs'] as string, {
				hashes: {
					case: 'sha256:case',
					scope: 'sha256:root',
					baseline: old.keys['two-prs'] as string,
					baselineParts: old.parts['two-prs'] as NonNullable<ExpectedEntry['hashes']>['baselineParts'],
				},
			}),
		)
		const marked = withReusedBaselines(plan, keys, file)
		expect(marked.cases[1]?.baselineFrom).toBeUndefined()
		expect(marked.cases[1]?.baselineRerun).toBe('timeout, model changed')
		expect(withReusedBaselines(plan, keys, fileWith(entry('sha256:old'))).cases[1]?.baselineRerun).toBe(
			'its entry records a key from before the key named its parts',
		)
		expect(
			withReusedBaselines(plan, keys, fileWith(entry(key, { hashes: { case: 'a', scope: 'b' } }))).cases[1]
				?.baselineRerun,
		).toBe('its entry records no baseline key')
		// a case with no entry, or an entry with no baseline counts, has nothing to rerun
		expect(withReusedBaselines(plan, keys, undefined).cases[1]?.baselineRerun).toBeUndefined()
	})

	it('going from 3 runs to 5 makes only the 2 baseline runs the entry lacks, and the estimate prices only those (#568)', () => {
		const five = { ...plan, runs: 5, threshold: 4 }
		const topped = withReusedBaselines(
			five,
			baselineKeys(five, inputs, context),
			fileWith(entry(key, { baselineRuns: 3 })),
		)
		const item = topped.cases[1] as PlannedCase
		expect(item.baselineFrom?.runs).toBe(3)
		expect(item.baselineRerun).toBeUndefined()
		expect(baselineRunsLeft(topped, item)).toBe(2)
		// 5 trigger runs, 5 with the skill, and 2 without it
		expect(plannedRuns(topped)).toBe(12)
		const costs = {
			'two-prs': { skill: { runs: 3, total: 0.6, max: 0.2 }, baseline: { runs: 3, total: 0.3, max: 0.1 } },
		}
		const estimate = estimateTest('release-notes', topped, undefined, 'claude-code', undefined, undefined, costs)
		expect(estimate.runs).toBe(12)
		// the outcome case's 5 runs with the skill at $0.20 and its 2 without at $0.10; the trigger runs at the average
		const average = 0.9 / 6
		expect(estimate.estimate).toBe(Math.round((5 * 0.2 + 2 * 0.1 + 5 * average) * 100) / 100)
	})

	it('going from 5 runs to 3 makes no baseline run and reuses all 5 (#568)', () => {
		const five = entry(key, {
			baselineRuns: 5,
			criteria: {
				C1: { status: 'pass', passed: 3, ran: 3, baseline: { passed: 2, ran: 5 } },
				C2: { status: 'pass', passed: 3, ran: 3, baseline: { passed: 0, ran: 5 } },
			},
		})
		const reused = withReusedBaselines(plan, keys, fileWith(five))
		const item = reused.cases[1] as PlannedCase
		expect(item.baselineFrom).toMatchObject({ runs: 5, criteria: { C1: { passed: 2, ran: 5 } } })
		expect(baselineRunsLeft(reused, item)).toBe(0)
		expect(plannedRuns(reused)).toBe(6)
	})

	it('reads the runs of an entry recorded before it counted them from its counts (#568)', () => {
		expect(reusableBaseline(outcome, key, fileWith(entry(key)))?.runs).toBe(3)
	})

	it('groups the cases that rerun for one reason on one line (#562)', () => {
		expect(
			baselineRerunLines([
				{ case: 'a', reason: 'plugin changed' },
				{ case: 'b', reason: 'model changed' },
				{ case: 'c', reason: 'plugin changed' },
			]),
		).toEqual(['baseline rerun: a, c — plugin changed', 'baseline rerun: b — model changed'])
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

describe('a baseline keyed on the other skills its runs called (#566)', () => {
	const root = plugin({
		'skills/code/SKILL.md': '---\nname: code\ndescription: write code\n---\nCode.\n',
		'skills/code/scripts/rules.mjs': 'v1',
		'skills/other/scripts/rules.mjs': 'v1',
	})
	const skill = join(root, 'skills', 'release-notes')
	const here = { ...context, skillFolder: skill }
	const write = (path: string, text: string) => writeFileSync(join(root, path), text)
	/** The entry a run whose baseline called `calls` records, as the command writes it. */
	const recordedEntry = (calls: string[]) => {
		const keys = baselineKeys(plan, inputs, here, { 'two-prs': calls })
		return fileWith(
			entry(keys.keys['two-prs'] as string, {
				hashes: {
					case: 'sha256:case',
					scope: 'sha256:root',
					baseline: keys.keys['two-prs'] as string,
					baselineParts: keys.parts['two-prs'] as NonNullable<ExpectedEntry['hashes']>['baselineParts'],
					...(keys.skills['two-prs'] ? { baselineSkills: keys.skills['two-prs'] } : {}),
					baselineGrading: keys.grading?.['two-prs'] as Record<string, string>,
				},
			}),
		)
	}
	const next = (file: ExpectedFile) =>
		withReusedBaselines(plan, baselineKeys(plan, inputs, here, recordedCalls(file)), file).cases[1]

	it('runs no baseline after a change to the scripts or body of a skill no recorded baseline run called', () => {
		const calledNone = recordedEntry([])
		const calledCode = recordedEntry(['notes:code'])
		write('skills/other/scripts/rules.mjs', 'v2')
		write('skills/other/SKILL.md', '---\nname: other\ndescription: y\n---\nDo other things, rebuilt.\n')
		expect(next(calledNone)?.baselineFrom).toBeDefined()
		expect(next(calledCode)?.baselineFrom).toBeDefined()
	})

	it('reruns every baseline after a change to the description of any skill in the plugin', () => {
		const calledNone = recordedEntry([])
		const calledCode = recordedEntry(['code'])
		write('skills/other/SKILL.md', '---\nname: other\ndescription: y, sharper\n---\nDo other things.\n')
		for (const file of [calledNone, calledCode]) {
			expect(next(file)?.baselineFrom).toBeUndefined()
			expect(next(file)?.baselineRerun).toBe('plugin changed')
		}
	})

	it('reruns the baseline of a case whose runs called the changed skill, and names it', () => {
		const calledCode = recordedEntry(['code'])
		const calledNone = recordedEntry([])
		write('skills/code/scripts/rules.mjs', 'v3')
		expect(next(calledCode)?.baselineFrom).toBeUndefined()
		expect(next(calledCode)?.baselineRerun).toBe('skill code changed')
		expect(baselineRerunLines([{ case: 'two-prs', reason: next(calledCode)?.baselineRerun as string }])).toEqual([
			'baseline rerun: two-prs — skill code changed',
		])
		expect(next(calledNone)?.baselineFrom).toBeDefined()
	})

	it("records the calls of a fresh baseline's runs, and those of the entry a reused one comes from", () => {
		const file = recordedEntry(['code'])
		const reusing = withReusedBaselines(plan, baselineKeys(plan, inputs, here, recordedCalls(file)), file)
		const ran = { baselineCalls: { 'two-prs': ['other'] }, baselineOpened: { 'two-prs': [] } }
		expect(baselineCalls(reusing, ran, file)).toEqual({ 'two-prs': ['code'] })
		expect(baselineCalls(plan, ran, file)).toEqual({ 'two-prs': ['other'] })
		// the runs that top a reused baseline up count beside it (#568, #830)
		expect(baselineCalls({ ...reusing, runs: 5 }, ran, file)).toEqual({ 'two-prs': ['code', 'other'] })
	})
})

describe('a baseline keyed on the other skills whose files its runs opened (#830)', () => {
	const make = () => {
		const root = plugin({
			'skills/code/SKILL.md': '---\nname: write-code\ndescription: write code\n---\nCode.\n',
			'skills/code/scripts/rules.mjs': 'v1',
		})
		const here = { ...context, skillFolder: join(root, 'skills', 'release-notes') }
		/** The entry a test writes after its baseline runs said they called and opened these. */
		const record = (ran: Parameters<typeof baselineCalls>[1]) => {
			const keys = baselineKeys(plan, inputs, here, baselineCalls(plan, ran, undefined))
			const key = keys.keys['two-prs'] as string
			const hashes = {
				case: 'sha256:case',
				scope: 'sha256:root',
				baseline: key,
				baselineParts: keys.parts['two-prs'] as NonNullable<ExpectedEntry['hashes']>['baselineParts'],
				...(keys.skills['two-prs'] ? { baselineSkills: keys.skills['two-prs'] } : {}),
				baselineGrading: keys.grading?.['two-prs'] as Record<string, string>,
			}
			return fileWith(entry(key, { hashes }))
		}
		const next = (file: ExpectedFile) =>
			withReusedBaselines(plan, baselineKeys(plan, inputs, here, recordedCalls(file)), file).cases[1]
		return { root, here, record, next, change: (path: string) => writeFileSync(join(root, path), 'v2') }
	}

	it('runs a baseline again after a change to a skill its runs opened without calling it, and names the skill', () => {
		const { record, next, change } = make()
		const opened = record({ baselineOpened: { 'two-prs': ['skills/code'] } })
		const none = record({ baselineOpened: { 'two-prs': [] } })
		expect(Object.keys(opened.entries['two-prs']?.hashes?.baselineSkills ?? {})).toEqual(['write-code'])
		expect(next(opened)?.baselineFrom).toBeDefined()
		change('skills/code/scripts/rules.mjs')
		expect(next(opened)?.baselineFrom).toBeUndefined()
		expect(next(opened)?.baselineRerun).toBe('skill write-code changed')
		// one whose runs touched no other skill is still reused
		expect(next(none)?.baselineFrom).toBeDefined()
	})

	it('counts every other skill when a run does not say what it opened', () => {
		const { record, next, change } = make()
		const file = record({ baselineCalls: { 'two-prs': ['notes:write-code'] } })
		expect(Object.keys(file.entries['two-prs']?.hashes?.baselineSkills ?? {})).toEqual(['other', 'write-code'])
		expect(next(file)?.baselineFrom).toBeDefined()
		change('skills/other/notes.md')
		expect(next(file)?.baselineRerun).toBe('skill other changed')
	})

	it('leaves out the skill under test and a folder that is no skill, which the plugin part covers', () => {
		const { here } = make()
		expect(calledSkillHashes(here.skillFolder, ['./skills/release-notes', './skills/shared'])).toEqual({})
	})

	it('never reuses an entry recorded before the files a run opened were, whatever it says was called', () => {
		const { here, record, next } = make()
		const partOf = (value: unknown) => createHash('sha256').update(JSON.stringify(value)).digest('hex').slice(0, 16)
		for (const called of [[], ['write-code'], ['other', 'write-code']]) {
			const file = record({ baselineCalls: { 'two-prs': called }, baselineOpened: { 'two-prs': [] } })
			const hashes = file.entries['two-prs']?.hashes as NonNullable<ExpectedEntry['hashes']>
			// as it was written then: the part holds the called skills' hashes alone
			hashes.baselineParts = { ...hashes.baselineParts, skills: partOf(calledSkillHashes(here.skillFolder, called)) }
			hashes.baseline = `sha256:${createHash('sha256').update(JSON.stringify(hashes.baselineParts)).digest('hex')}`
			expect(recordedCalls(file)).toEqual({})
			expect(next(file)?.baselineFrom).toBeUndefined()
			expect(next(file)?.baselineRerun).toBe("its entry does not record which other skills' files its runs opened")
			// a resumed test that had planned to reuse it records no key for it
			const resumed = { ...plan, cases: [{ ...outcome, baselineFrom: { at: 'x', runs: 3, criteria: {} } }] }
			const calls = baselineCalls(resumed, {}, file)
			expect(calls).toEqual({})
			expect(baselineKeys(resumed, inputs, here, calls).keys).toEqual({})
		}
	})

	it('keeps the key of a skill whose plugin holds no other skill, and of one in no plugin', () => {
		const root = mkdtempSync(join(tmpdir(), 'baseline-lone-'))
		mkdirSync(join(root, '.claude-plugin'))
		writeFileSync(join(root, '.claude-plugin', 'plugin.json'), JSON.stringify({ name: 'notes' }))
		mkdirSync(join(root, 'skills', 'release-notes'), { recursive: true })
		writeFileSync(join(root, 'skills', 'release-notes', 'SKILL.md'), '---\nname: release-notes\n---\n')
		const empty = createHash('sha256').update('{}').digest('hex').slice(0, 16)
		for (const skillFolder of [join(root, 'skills', 'release-notes'), context.skillFolder])
			expect(baselineKeys(plan, inputs, { ...context, skillFolder }).parts['two-prs']?.skills).toBe(empty)
	})
})

describe('baseline grading apart from the key (#565)', () => {
	const keys = baselineKeys(plan, inputs, context)
	const key = keys.keys['two-prs'] as string
	const withCase = (changes: Partial<PlannedCase>): TestPlan => ({
		...plan,
		cases: [plan.cases[0] as PlannedCase, { ...outcome, ...changes }],
	})

	it('keys a case on what its runs see, not on how they are graded', () => {
		const graded = { ...inputs, caseRuns: { 'two-prs': 'sha256:run' } }
		const of = (hashes: typeof graded) => baselineKeys(plan, hashes, context).keys['two-prs']
		expect(of({ ...graded, cases: { ...graded.cases, 'two-prs': 'sha256:rubric-edited' } })).toBe(of(graded))
		expect(of({ ...graded, caseRuns: { 'two-prs': 'sha256:prompt-edited' } })).not.toBe(of(graded))
		// a criterion's checks are hashed apart from the key
		const edited = withCase({ judged: { C2: 'names each PR by number' } })
		expect(baselineKeys(edited, graded, context).keys['two-prs']).toBe(of(graded))
		expect(baselineKeys(edited, graded, context).grading?.['two-prs']?.['C2']).not.toBe(
			baselineKeys(plan, graded, context).grading?.['two-prs']?.['C2'],
		)
	})

	it('grades the saved baseline again, running none, when only a judge rubric changed', () => {
		const edited = withCase({ judged: { C2: 'names each PR by number' } })
		const marked = withReusedBaselines(edited, baselineKeys(edited, inputs, context), fileWith(entry(key)))
		const item = marked.cases[1] as PlannedCase
		expect(item.baselineFrom).toBeUndefined()
		expect(item.baselineRerun).toBeUndefined()
		expect(item.baselineRegrade).toEqual({
			at: '2026-12-01T00:00:00.000Z',
			runs: 3,
			results: ['2026-12-01T00:00:00.000Z'],
			criteria: ['C2'],
			kept: { C1: { passed: 1, ran: 3 } },
			cost: { runs: 3, total: 0.3, max: 0.1 },
			reason: 'the checks of C2 changed',
		})
		expect(plannedRuns(marked)).toBe(6)
	})

	it('runs the baseline again, naming why, when a changed criterion has a check other than judge', () => {
		const edited = withCase({ rubrics: { C1: [{ 'file-exists': 'NOTES.md' }] } })
		const marked = withReusedBaselines(edited, baselineKeys(edited, inputs, context), fileWith(entry(key)))
		expect(marked.cases[1]?.baselineRegrade).toBeUndefined()
		expect(marked.cases[1]?.baselineRerun).toBe(
			'the checks of C1 changed, and C1 has a check other than `judge`, which needs the run itself, not its saved reply',
		)
		expect(plannedRuns(marked)).toBe(9)
	})

	it('grades a new judge-only criterion from the saved replies, and looks for them in both results', () => {
		const added = withCase({ judged: { C2: 'names each PR', C3: 'is short' } })
		const marked = withReusedBaselines(
			added,
			baselineKeys(added, inputs, context),
			fileWith(entry(key, { baselineAt: '2026-11-01T00:00:00.000Z' })),
		)
		expect(marked.cases[1]?.baselineRegrade).toMatchObject({
			at: '2026-11-01T00:00:00.000Z',
			results: ['2026-12-01T00:00:00.000Z', '2026-11-01T00:00:00.000Z'],
			criteria: ['C3'],
			reason: 'C3 has no baseline count',
		})
	})

	it('grades the recorded runs again and tops up the rest when the run count grows (#568)', () => {
		const edited = { ...withCase({ judged: { C2: 'names each PR by number' } }), runs: 5 }
		const marked = withReusedBaselines(
			edited,
			baselineKeys(edited, inputs, context),
			fileWith(entry(key, { baselineRuns: 3 })),
		)
		const item = marked.cases[1] as PlannedCase
		expect(item.baselineRegrade?.runs).toBe(3)
		expect(baselineRunsLeft(marked, item)).toBe(2)
	})

	it('groups the cases graded again for one reason on one line', () => {
		expect(baselineRegradeLines([{ case: 'a', reason: 'the checks of C2 changed' }])).toEqual([
			'baseline regrade: a — the checks of C2 changed; the saved runs without the skill are graded again, with judge calls only',
		])
	})
})
