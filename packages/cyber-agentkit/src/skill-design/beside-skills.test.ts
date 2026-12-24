import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { stringify } from 'yaml'
import { baselineKeys } from './baseline-reuse.js'
import { besideProblems } from './beside-skills.js'
import { inputHashes, scopeClosures } from './input-hashes.js'
import { promptfooConfig } from './promptfoo-config.js'
import { goodEvals, goodSkill, makeSkill, shippedSandbox, tempFolder } from './skill-design.fixtures.js'
import { readSkill, type SkillFiles } from './skill-files.js'
import { type SkillTestHarness, skillTestHarness } from './skill-test-harness.js'
import { planTest, type TestPlan } from './test-plan.js'
import type { InputHashes } from './test-result.js'
import { readPromptfooOutput } from './test-result.js'
import { checkVerification, evalsProblems } from './verification-checks.js'

const copy = (name: string, description = 'Edits the plugin manifest.') =>
	`---\nname: ${name}\ndescription: ${description}\n---\n`
const at = 'evals/files/other.md'
/** `goodEvals` with its first trigger case run beside the saved copy. */
const besideEvals = goodEvals.replace(
	'{ prompt: write release notes, expect: fire }',
	'{ prompt: write release notes, expect: skip, beside: [files/other.md] }',
)
const skillWith = (text = copy('kit:manifest'), extra: Record<string, string> = {}) =>
	goodSkill({ 'evals/evals.yaml': besideEvals, [at]: text, ...extra })

const planOf = (skill: SkillFiles): TestPlan => {
	const planned = planTest(skill, { threads: 8 })
	if ('problem' in planned) throw new Error(planned.problem)
	return planned.plan
}
const problemOf = (skill: SkillFiles) => {
	const planned = planTest(skill, { threads: 8 })
	return 'problem' in planned ? planned.problem : undefined
}
const hashes = (skill: SkillFiles): InputHashes =>
	inputHashes(readSkill(skill.folder) as SkillFiles, ['C1', 'C2']) as InputHashes

describe('a trigger case with `beside` (#803)', () => {
	it('plans the skill by the name its saved copy gives, with the absolute path of the copy', () => {
		const skill = skillWith()
		const [first, second] = planOf(skill).cases
		expect(first?.beside).toEqual([{ name: 'kit:manifest', file: join(skill.folder, at) }])
		expect(second).not.toHaveProperty('beside')
		expect(checkVerification(skill).find((item) => item.id === 'VER-1')?.status).toBe('pass')
	})

	it('is a trigger key, and points an outcome case to `stubs`', () => {
		expect(evalsProblems({ outcome: [{ id: 'a', prompt: 'p', beside: ['x.md'] }] })).toEqual([
			'outcome case 1: `beside` is a key of trigger cases only; an outcome case replaces a skill it calls with `stubs`',
		])
		for (const beside of ['x.md', [], [''], [1]])
			expect(evalsProblems({ trigger: [{ prompt: 'p', expect: 'skip', beside }] })).toEqual([
				'trigger case 1: `beside` is not a list of paths',
			])
	})

	it.each([
		['a missing file', undefined, 'does not exist'],
		['no front matter', 'name: a\n', 'does not start with a `---` front matter block'],
		['front matter that is not YAML', '---\nname: [\n---\n', 'has front matter that is not valid YAML'],
		['no name', '---\ndescription: d\n---\n', 'has no `name` in its front matter'],
		['no description', '---\nname: a\n---\n', 'has no `description` in its front matter'],
		['a name that is a path', copy('../a'), 'has the name "../a", which is not a skill name'],
		['the skill under test', copy('release-notes'), 'takes the name of the skill under test, release-notes'],
		['the skill under test by its plugin', copy('kit:release-notes'), 'takes the name of the skill under test'],
	])('reports %s before any run', (_what, text, problem) => {
		const skill = goodSkill({ 'evals/evals.yaml': besideEvals, ...(text === undefined ? {} : { [at]: text }) })
		expect(problemOf(skill)).toContain(`case trigger-1: \`beside\` file files/other.md ${problem}`)
		expect(checkVerification(skill)[0]).toMatchObject({ id: 'VER-1', status: 'fail' })
	})

	it('reports the name of another skill of the plugin, of a loaded one, or of two files of one case', () => {
		const skill = skillWith(copy('other:sibling'))
		const root = join(skill.folder, '..', '..')
		for (const [path, text] of [
			['.claude-plugin/plugin.json', JSON.stringify({ name: 'kit' })],
			['skills/sibling/SKILL.md', copy('sibling')],
		] as const) {
			mkdirSync(dirname(join(root, path)), { recursive: true })
			writeFileSync(join(root, path), text)
		}
		expect(problemOf(skill)).toContain('names sibling, a skill the run already loads')

		const dependency = makeSkill({ 'SKILL.md': copy('manifest') }, 'manifest')
		const cases = [{ id: 'a', beside: ['files/other.md', 'files/other.md'] }]
		const evals = join(skillWith().folder, 'evals')
		expect(besideProblems(dirname(evals), cases, evals, [dependency.folder])[0]).toContain(
			'names manifest, a skill the run already loads',
		)
		expect(besideProblems(dirname(evals), cases, evals)).toEqual([
			'case a: `beside` file files/other.md names manifest, which another `beside` file of the case names',
		])
	})
})

describe('the saved copy as an input (#803)', () => {
	it('makes its own case stale when it changes, and no other case or scope', () => {
		const skill = skillWith()
		const before = hashes(skill)
		writeFileSync(join(skill.folder, at), copy('kit:manifest', 'Something else.'))
		const after = hashes(skill)
		expect(after.cases['trigger-1']).not.toBe(before.cases['trigger-1'])
		expect({ ...after.cases, 'trigger-1': '' }).toEqual({ ...before.cases, 'trigger-1': '' })
		expect(after.scopes).toEqual(before.scopes)
		expect(scopeClosures(readSkill(skill.folder) as SkillFiles)).toMatchObject({
			owned: { 'trigger-1': [join(skill.folder, at)] },
		})
	})

	it('leaves every other case as a skill without the key has it: hashes, scopes, baseline keys, and config', () => {
		const skill = goodSkill()
		const other = skillWith()
		const [without, beside] = [hashes(skill), hashes(other)]
		expect({ ...beside.cases, 'trigger-1': '' }).toEqual({ ...without.cases, 'trigger-1': '' })
		expect(beside.scopes).toEqual(without.scopes)
		const context = { harness: 'claude-code', sandbox: shippedSandbox('claude-code'), skillFolder: skill.folder }
		expect(baselineKeys(planOf(other), beside, context)).toEqual(baselineKeys(planOf(skill), without, context))

		const harness = skillTestHarness('claude-code') as SkillTestHarness
		const config = (of: SkillFiles) =>
			stringify(
				promptfooConfig(planOf(of), {
					harness,
					skillName: 'release-notes',
					skillFolder: 'skill',
					provider: './provider.mjs',
					sandbox: shippedSandbox('claude-code'),
				}),
			)
		const tests = (text: string) => text.slice(text.indexOf('tests:'))
		expect(config(skill)).not.toContain('beside')
		expect(tests(config(other))).toContain('beside: \'[{"name":"kit:manifest"')
	})

	it('keeps a case without the key at its hash, as recorded before the key existed', () => {
		const folder = join(tempFolder('beside-'), 'skills', 'release-notes')
		mkdirSync(join(folder, 'evals'), { recursive: true })
		writeFileSync(join(folder, 'SKILL.md'), '---\nname: release-notes\ndescription: d\n---\n')
		writeFileSync(join(folder, 'evals', 'evals.yaml'), 'trigger:\n  - { id: a, prompt: p, expect: skip }\n')
		expect(readFileSync(join(folder, 'evals', 'evals.yaml'), 'utf8')).not.toContain('beside')
		expect(hashes(readSkill(folder) as SkillFiles).cases['a']).toBe(
			'sha256:4e255266c878b8242e476826ca494fc50f11a82e4fb751b1a893b298ed8e2f0b',
		)
	})
})

describe('which skill took the request (#803)', () => {
	const plan = planOf(
		goodSkill({
			'evals/evals.yaml': goodEvals.replace(
				'{ prompt: write release notes, expect: fire }',
				'{ prompt: write release notes, expect: skip, beside: [files/other.md, files/third.md] }',
			),
			[at]: copy('kit:manifest'),
			'evals/files/third.md': copy('third'),
		}),
	)
	const result = (calls: (string[] | undefined)[]) =>
		readPromptfooOutput(
			{
				results: {
					results: calls.map((skillCalls, repeatIndex) => ({
						provider: { label: 'with-skill' },
						testCase: { description: 'trigger-1', vars: { kind: 'trigger' } },
						repeatIndex,
						response: { output: '', metadata: { fired: false, ...(skillCalls ? { skillCalls } : {}) } },
					})),
				},
			},
			plan,
			{
				skill: 'release-notes',
				at: '2026-12-23T00:00:00.000Z',
				verification: 'v',
				baseline: 'without the skill',
				baselineRan: true,
			},
		).trigger.find((item) => item.case === 'trigger-1')

	it('counts the runs whose first skill call named each one, with or without its prefix', () => {
		expect(result([['manifest'], ['kit:manifest'], ['another', 'manifest']])).toMatchObject({
			status: 'pass',
			beside: { 'kit:manifest': 2, third: 0 },
		})
	})

	it('says none did when no run called one', () => {
		expect(result([undefined, ['another'], undefined])?.beside).toEqual({ 'kit:manifest': 0, third: 0 })
	})
})
