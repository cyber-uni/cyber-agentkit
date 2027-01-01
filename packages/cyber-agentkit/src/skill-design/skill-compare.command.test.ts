import { execFileSync } from 'node:child_process'
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { cli } from 'clibuilder'
import { afterEach, beforeEach, describe, expect, it, onTestFinished, vi } from 'vitest'
import { parse } from 'yaml'
import { promptfooProviderSource } from './promptfoo-provider-source.js'
import { createSkillCommand } from './skill.command.js'
import { goodSkillMd, makeSkill, tempFolder } from './skill-design.fixtures.js'
import type { PromptfooRun } from './skill-test.js'
import type { TestResult } from './test-result.js'

const stdout = vi.spyOn(process.stdout, 'write').mockImplementation(() => true)
const stderr = vi.spyOn(process.stderr, 'write').mockImplementation(() => true)
beforeEach(() => {
	const home = tempFolder('skill-compare-home-')
	vi.stubEnv('HOME', home)
	vi.stubEnv('USERPROFILE', home)
})
afterEach(() => {
	stdout.mockClear()
	stderr.mockClear()
	vi.unstubAllEnvs()
})
const printed = () => stdout.mock.calls.map(([chunk]) => String(chunk)).join('')
const warned = () => stderr.mock.calls.map(([chunk]) => String(chunk)).join('')
const plugin = { name: 'cyber-agentkit', root: fileURLToPath(new URL('../..', import.meta.url)) }

/** Six outcome cases and two trigger cases: enough for a verdict. */
const evals = `trigger:
  - { id: asks, prompt: write release notes, expect: fire }
  - { id: skips, prompt: summarize this pull request, expect: skip }
outcome:
${[1, 2, 3, 4, 5, 6].map((n) => `  - { id: notes-${n}, prompt: write the notes ${n} }`).join('\n')}
rubrics:
  C1:
    - contains: "## Release notes"
  C2:
    - not-regex: "Merge (pull request|branch)"
`
const marked = (version: string) => `${goodSkillMd}\nVersion: ${version}.\n`
const git = (cwd: string, ...args: string[]) =>
	execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@example.com', ...args], { cwd, stdio: 'pipe' })

/** A repository whose `main` holds the skill's old version, with the new one in the working copy. */
function repository(): { root: string; folder: string } {
	const root = tempFolder('skill-compare-repo-')
	const folder = join(root, 'skills', 'release-notes')
	mkdirSync(join(folder, 'evals'), { recursive: true })
	mkdirSync(join(folder, 'references'))
	writeFileSync(join(folder, 'SKILL.md'), marked('old'))
	writeFileSync(join(folder, 'references', 'old.md'), 'old\n')
	writeFileSync(join(folder, 'evals', 'evals.yaml'), evals)
	git(root, 'init', '-q', '-b', 'main')
	git(root, 'add', '.')
	git(root, 'commit', '-q', '-m', 'old')
	writeFileSync(join(folder, 'SKILL.md'), marked('new'))
	return { root, folder }
}

type Seen = {
	/** How many times promptfoo was started, and the version each arm loaded. */
	started: number
	versions: Record<string, string>
	runs: { with: number; other: number }
	others: string[]
}
const nothing = (): Seen => ({ started: 0, versions: {}, runs: { with: 0, other: 0 }, others: [] })

/** A fake promptfoo that skips what the provider skips, and decides each run by the version its arm loads. */
const fake =
	(
		seen: Seen,
		passes: (version: string, id: string, run: number) => boolean,
		limited?: (arm: string, id: string, run: number) => boolean,
		versionOf = (text: string) => /Version: (\w+)/.exec(text)?.[1] as string,
	): PromptfooRun =>
	async (folder, config) => {
		const parsed = parse(readFileSync(join(folder, config), 'utf8'))
		seen.started++
		const results = parsed.tests.flatMap(
			(test: { description: string; vars: Record<string, string>; assert: { metric: string }[] }) =>
				Array.from({ length: parsed.evaluateOptions.repeat }, (_, repeatIndex) =>
					parsed.providers.map((provider: { label: string; config: { arm: string; skillDir?: string } }) => {
						const { arm, skillDir } = provider.config
						const run = test.vars['__run'] ? Number(test.vars['__run']) : repeatIndex + 1
						const arms = test.vars['__arms'] ? JSON.parse(test.vars['__arms']) : [arm]
						const row = {
							provider: { label: provider.label },
							testCase: { description: test.description },
							repeatIndex,
						}
						if ((test.vars['kind'] === 'trigger' && arm !== 'skill' && !test.vars['__bothArms']) || !arms.includes(arm))
							return { ...row, response: { output: '', metadata: { arm, skipped: true } } }
						const version = versionOf(skillDir ? readFileSync(join(skillDir, 'SKILL.md'), 'utf8') : 'Version: none')
						if (limited?.(arm, test.description, run))
							return {
								...row,
								response: { metadata: { arm, limitReached: { text: 'limit', started: false } } },
								error: 'limit',
							}
						seen.versions[arm] = version
						if (arm === 'baseline' && skillDir) seen.others.push(skillDir)
						seen.runs[arm === 'skill' ? 'with' : 'other']++
						const pass = passes(version, test.description, run)
						const ids = Object.keys(JSON.parse(test.vars['rubrics'] as string))
						return {
							...row,
							cost: 0.1,
							response: {
								output: 'x',
								metadata: {
									arm,
									fired: test.description === 'asks' ? pass : !pass,
									checks: Object.fromEntries(ids.map((id) => [id, { pass }])),
								},
							},
							gradingResult: { componentResults: ids.map((metric) => ({ pass, assertion: { metric } })) },
						}
					}),
				).flat(),
		)
		return { output: { results: { results } } }
	}

async function skillTest(
	format: 'text' | 'json',
	runPromptfoo: PromptfooRun,
	{ root, folder }: { root: string; folder: string },
	...extra: string[]
) {
	stdout.mockClear()
	const app = cli({ name: 'cyber-agentkit', version: '0.0.0', description: 'x', format }).command(
		createSkillCommand({
			listPlugins: async (folders) => ({ plugins: folders.map((installPath) => ({ installPath, enabled: true })) }),
			resolveModels: async () => ({ models: {} }),
			installedPlugins: async () => [],
			plugin,
			runPromptfoo,
		}),
	)
	const code = await app.parse(['node', 'cyber-agentkit', 'skill', 'test', folder, '--root', root, ...extra])
	return { code: typeof code === 'number' ? code : 0, out: printed() }
}
const whole = ['--batch-cost', '1000', '--batch-runs', '1000', '--all']
const latestOf = (root: string): TestResult =>
	JSON.parse(readFileSync(join(root, '.agents', 'skill-design', 'results', 'release-notes', 'latest.json'), 'utf8'))
const expectedOf = (folder: string) => JSON.parse(readFileSync(join(folder, 'evals', 'expected.json'), 'utf8'))
const copies = () => readdirSync(tmpdir()).filter((name) => name.startsWith('skill-version-'))

describe('skill test --compare (#907)', () => {
	it('runs two versions of a skill in one session and reports how they compare', async () => {
		const skill = repository()
		const seen = nothing()
		const before = copies()
		const { code, out } = await skillTest(
			'text',
			fake(seen, (version) => version === 'new'),
			skill,
			'--compare',
			'main',
			...whole,
		)
		expect(code).toBe(0)
		// both versions, each from its own folder, in the same promptfoo runs: 8 cases, 3 runs, 2 versions
		expect(seen.versions).toEqual({ skill: 'new', baseline: 'old' })
		expect(seen.runs).toEqual({ with: 24, other: 24 })
		expect(out).toMatch(
			/^verdict against the skill at main \([0-9a-f]{9}\), on mid: improved \(8 better, 0 worse, of 8 cases compared; two-sided sign test, p = 0\.00781\)$/m,
		)
		expect(out).toContain('better: asks — 3 of 3, was 0 of 3\n')
		expect(out).toContain('better: notes-6 — 3 of 3, was 0 of 3\n')
		const { comparison } = latestOf(skill.root)
		expect(comparison?.against).toMatch(/^the skill at main/)
		expect(comparison?.cases).toHaveLength(8)
		// the copy of the other version held no eval case, and is gone
		expect(copies()).toEqual(before)
		expect(seen.others.every((folder) => !existsSync(folder))).toBe(true)
	})

	it('says worsened, and inconclusive when the two do the same', async () => {
		const skill = repository()
		const worse = await skillTest(
			'text',
			fake(nothing(), (version) => version === 'old'),
			skill,
			'--compare',
			'main',
			...whole,
		)
		expect(worse.out).toMatch(/^verdict against the skill at main .*: worsened \(0 better, 8 worse/m)
		// a failed case stops no round, since the verdict rests on them all
		expect(latestOf(skill.root).comparison?.cases).toHaveLength(8)
		expect(worse.code).toBe(1)
		const same = await skillTest(
			'text',
			fake(nothing(), () => true),
			skill,
			'--compare',
			'main',
			...whole,
		)
		expect(same.out).toMatch(/^verdict against the skill at main .*: inconclusive .*too few differ/m)
		expect(same.code).toBe(0)
	})

	it('counts the runs of both versions in the estimate, before any run', async () => {
		const skill = repository()
		const seen = nothing()
		const run = fake(seen, () => true)
		const plain = JSON.parse((await skillTest('json', run, skill, ...whole, '--estimate')).out)
		// 6 outcome cases with and without the skill, 2 trigger cases with it
		expect(plain.runs).toBe(6 * 3 * 2 + 2 * 3)
		const both = JSON.parse((await skillTest('json', run, skill, ...whole, '--estimate', '--compare', 'main')).out)
		expect(both.runs).toBe(8 * 3 * 2)
		expect(both.estimate).toBeCloseTo((plain.estimate / plain.runs) * both.runs)
		const { out } = await skillTest('text', run, skill, ...whole, '--estimate', '--compare', 'main')
		expect(out).toMatch(
			/^skill test: 48 runs \(24 with this version, 24 with the skill at main \([0-9a-f]{9}\)\), about/,
		)
		expect(seen.started).toBe(0)
	})

	it('runs the other version only when asked', async () => {
		const skill = repository()
		const seen = nothing()
		await skillTest(
			'text',
			fake(seen, () => true),
			skill,
			...whole,
		)
		expect(seen.versions).toEqual({ skill: 'new', baseline: 'none' })
		expect(seen.runs).toEqual({ with: 24, other: 18 })
		expect(latestOf(skill.root)).not.toHaveProperty('comparison')
	})

	it('takes a folder, and keeps the other version out of the expected entries', async () => {
		const skill = repository()
		const other = makeSkill({ 'SKILL.md': marked('other') })
		const seen = nothing()
		await skillTest(
			'text',
			fake(seen, () => true),
			skill,
			'--compare',
			other.folder,
			...whole,
		)
		expect(seen.versions).toEqual({ skill: 'new', baseline: 'other' })
		expect(existsSync(other.folder)).toBe(true)
		const held = expectedOf(skill.folder)
		expect(held.baseline).toBe('not run: the test compared two versions of the skill')
		expect(held.entries['notes-1'].criteria.C1).toEqual({ status: 'pass', passed: 3, ran: 3 })
		expect(held.entries['notes-1'].cost).not.toHaveProperty('baseline')
		// so the next test runs without the skill again, and does not take the other version's runs for it
		const next = nothing()
		await skillTest(
			'text',
			fake(next, () => true),
			skill,
			...whole,
		)
		expect(next.runs.other).toBe(18)
	})

	it('resumes with the same commit and name after the usage limit', async () => {
		const skill = repository()
		await skillTest(
			'text',
			fake(
				nothing(),
				(version) => version === 'new',
				(arm, id, run) => id === 'asks' && arm === 'baseline' && run > 1,
			),
			skill,
			'--compare',
			'main',
			...whole,
		)
		const label = latestOf(skill.root).comparison?.against
		expect(latestOf(skill.root).incomplete?.left).toHaveLength(2)
		// main moves on; the resume still compares with the commit the test started with
		git(skill.root, 'branch', 'keep')
		git(skill.root, 'commit', '-q', '-am', 'new')
		const seen = nothing()
		const { out } = await skillTest(
			'text',
			fake(seen, (version) => version === 'new'),
			skill,
			'--resume',
		)
		expect(seen.runs).toEqual({ with: 0, other: 2 })
		expect(seen.versions).toEqual({ baseline: 'old' })
		expect(out).toContain(`verdict against ${label}, on mid: improved (8 better`)
		expect(latestOf(skill.root).comparison?.cases.find((item) => item.case === 'asks')?.from).toEqual({
			passed: 0,
			ran: 3,
		})
	})

	it('has one verdict over every batch of a split test', async () => {
		const skill = repository()
		await skillTest(
			'text',
			fake(nothing(), (version) => version === 'new'),
			skill,
			'--compare',
			'main',
			'--all',
			'--batches',
			'all',
			'--batch-runs',
			'12',
			'--budget-runs',
			'12',
		)
		const { comparison } = latestOf(skill.root)
		expect(comparison?.against).toMatch(/^the skill at main/)
		expect(comparison?.verdicts).toMatchObject([{ verdict: 'improved', compared: 8 }])
	})

	it('reports the deliberately worse fixture as worsened, and the fixture against itself as inconclusive', async () => {
		const fixtures = fileURLToPath(new URL('./fixtures/compare/', import.meta.url))
		const copy = (version: string) => {
			const folder = join(tempFolder('skill-compare-fixture-'), 'status-note')
			cpSync(join(fixtures, version, 'status-note'), folder, { recursive: true })
			return folder
		}
		const [better, worse] = [copy('better'), copy('worse')]
		expect(readFileSync(join(worse, 'evals', 'evals.yaml'), 'utf8')).toBe(
			readFileSync(join(better, 'evals', 'evals.yaml'), 'utf8'),
		)
		// The fake passes a run when the version its arm loaded gives the marker lines.
		const run = fake(
			nothing(),
			(version) => version === 'marked',
			undefined,
			(text) => (text.includes('NOTE/STATUS:') ? 'marked' : 'plain'),
		)
		const of = (folder: string) => ({ root: tempFolder('skill-compare-root-'), folder })
		const down = await skillTest('text', run, of(worse), '--compare', better, '--runs', '1', '--all')
		expect(down.out).toMatch(/^verdict against .*: worsened \(0 better, 8 worse, of 8 cases compared/m)
		const same = await skillTest('text', run, of(better), '--compare', better, '--runs', '1', '--all')
		expect(same.out).toMatch(/^verdict against .*: inconclusive \(0 better, 0 worse, of 8 cases compared/m)
	})

	it.each([
		['a name that is neither', ['--compare', 'no-such'], 'compare-version: no-such is neither a folder'],
		['an option for a name', ['--compare=--help'], 'compare-version: --help is neither a folder'],
		['the baseline options', ['--compare', 'main', '--no-baseline'], 'compare-conflict'],
		['another backend', ['--compare', 'main', '--backend', 'plugin-eval'], 'unsupported-backend'],
	])('refuses %s before any run', async (_name, args, problem) => {
		const seen = nothing()
		const { code } = await skillTest(
			'text',
			fake(seen, () => true),
			repository(),
			'--all',
			...args,
		)
		expect(code).not.toBe(0)
		expect(warned()).toContain(problem)
		expect(seen.started).toBe(0)
	})

	it('refuses another skill, and a revision from before the skill', async () => {
		const skill = repository()
		const other = makeSkill({ 'SKILL.md': marked('other').replace('name: release-notes', 'name: changelog') })
		const run = fake(nothing(), () => true)
		expect((await skillTest('text', run, skill, '--all', '--compare', other.folder)).code).not.toBe(0)
		expect(warned()).toContain('holds the skill changelog, not release-notes')
		git(skill.root, 'checkout', '-q', '--orphan', 'empty')
		git(skill.root, 'commit', '-q', '--allow-empty', '-m', 'x', '--only')
		expect((await skillTest('text', run, skill, '--all', '--compare', 'empty')).code).not.toBe(0)
		expect(warned()).toContain('empty holds no SKILL.md of this skill')
	})
})

describe('the provider of a compared test', () => {
	it('runs a trigger case without the skill only when that arm holds another version', async () => {
		const folder = tempFolder('skill-compare-provider-')
		mkdirSync(join(folder, 'node_modules', 'promptfoo'), { recursive: true })
		writeFileSync(join(folder, 'node_modules', 'promptfoo', 'package.json'), '{"name":"promptfoo","main":"index.js"}')
		writeFileSync(join(folder, 'node_modules', 'promptfoo', 'index.js'), 'module.exports = {}')
		writeFileSync(join(folder, 'provider.mjs'), promptfooProviderSource)
		// The usage limit is already reached, so a run that is not skipped ends there and starts nothing.
		const limitFile = join(folder, 'limit.json')
		writeFileSync(limitFile, JSON.stringify({ text: 'limit' }))
		// The provider finds promptfoo from the program that started it.
		const argv = process.argv[1]
		onTestFinished(() => void (process.argv[1] = argv as string))
		process.argv[1] = join(folder, 'node_modules', 'promptfoo', 'index.js')
		const { default: Provider } = await import(pathToFileURL(join(folder, 'provider.mjs')).href)
		const sandbox = { shell: { sandbox: true }, scripts: { sandbox: true } }
		const provider = new Provider({ config: { arm: 'baseline', skillName: 'release-notes', limitFile, sandbox } })
		const call = (vars: Record<string, string>) => provider.callApi('x', { vars: { kind: 'trigger', ...vars } })
		expect((await call({})).metadata).toEqual({ arm: 'baseline', skipped: true })
		expect((await call({ __bothArms: 'true' })).metadata).toMatchObject({ limitReached: { text: 'limit' } })
	})
})
