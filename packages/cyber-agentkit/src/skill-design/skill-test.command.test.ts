import { appendFileSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { cli } from 'clibuilder'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { parse } from 'yaml'
import { evalReport, reportMarkdown } from './eval-report.js'
import { type ModelResolve, resolveModels } from './model-probe.js'
import type { PluginEvalRun } from './plugin-eval-backend.js'
import type { PluginList } from './plugin-load.js'
import { createSkillCommand } from './skill.command.js'
import {
	goodEvals,
	goodSkill,
	makeSkill,
	optedInSkill,
	outsideCaseFiles,
	scopedSkill,
	scopedSkillFiles,
	shippedSandbox,
} from './skill-design.fixtures.js'
import { acceptResult, keptAcceptedResults, type PromptfooRun, readExpected } from './skill-test.js'
import type { TestResult } from './test-result.js'

/** Set by a test to make building the baseline keys throw after the runs (#579). */
const keysFail = vi.hoisted(() => ({ on: false }))
vi.mock('./baseline-reuse.js', async (original) => {
	const actual = await original<typeof import('./baseline-reuse.js')>()
	return {
		...actual,
		baselineCalls: (...args: Parameters<typeof actual.baselineCalls>) => {
			if (keysFail.on) throw new Error('keys broke')
			return actual.baselineCalls(...args)
		},
	}
})

const stdout = vi.spyOn(process.stdout, 'write').mockImplementation(() => true)
const stderr = vi.spyOn(process.stderr, 'write').mockImplementation(() => true)
// A test outside a repository saves under the home folder, so each test gets its own.
let fakeHome = ''
beforeEach(() => {
	fakeHome = mkdtempSync(join(tmpdir(), 'skill-test-home-'))
	vi.stubEnv('HOME', fakeHome)
	vi.stubEnv('USERPROFILE', fakeHome)
})
afterEach(() => {
	stdout.mockClear()
	stderr.mockClear()
	vi.unstubAllEnvs()
})
/** Every plugin a run loads loads, and Claude Code has none installed: no test reaches the real `claude`. */
const loaded: PluginList = async (folders) => ({
	plugins: folders.map((installPath) => ({ installPath, enabled: true })),
})
/** This package as the plugin tier, as the CLI passes it, so its sandbox templates resolve (#302). */
const ownPlugin = { name: 'cyber-agentkit', root: fileURLToPath(new URL('../..', import.meta.url)) }
/** The harness is asked which model each name stands for (#567) and lists none, so every key names the name passed. */
const unlisted: ModelResolve = async () => ({ models: {} })
const offline = { listPlugins: loaded, resolveModels: unlisted, installedPlugins: async () => [], plugin: ownPlugin }
const printed = () => stdout.mock.calls.map(([chunk]) => String(chunk)).join('')

/** Raises the batch ceiling so a test over the budget still runs whole, for the tests that are about something else (#620). */
const whole = ['--batch-cost', '1000', '--batch-runs', '1000']

/** The config of the last round, with the cases of every round so far (#793). */
const everyRound = (before: Record<string, unknown> | undefined, now: Record<string, unknown>) => ({
	...now,
	tests: [...((before?.['tests'] as unknown[]) ?? []), ...(now['tests'] as unknown[])],
})

/** A fake promptfoo: every run fires and passes every check, and the config it was given is kept. */
function fakeRun(
	seen: { config?: Record<string, unknown>; provider?: string },
	pass = true,
	repeats = 3,
): PromptfooRun {
	return async (folder, config) => {
		const parsed: Record<string, unknown> = parse(readFileSync(join(folder, config), 'utf8'))
		seen.config = everyRound(seen.config, parsed)
		seen.provider = readFileSync(join(folder, 'provider.mjs'), 'utf8')
		const tests = parsed['tests'] as { description: string; vars: { kind: string; rubrics: string } }[]
		const results = tests.flatMap((test) =>
			['with-skill', 'baseline'].flatMap((label) =>
				Array.from({ length: repeats }, (_, repeatIndex) => {
					const ids = Object.keys(JSON.parse(test.vars.rubrics))
					const fired = !/review|commit|summarize/.test(JSON.stringify(test))
					return {
						provider: { label },
						testCase: { description: test.description },
						repeatIndex,
						response: {
							output: 'x',
							metadata: { fired, checks: Object.fromEntries(ids.map((id) => [id, { pass }])) },
						},
						gradingResult: { componentResults: ids.map((metric) => ({ pass, assertion: { metric } })) },
					}
				}),
			),
		)
		return { output: { results: { results } } }
	}
}

async function sub(name: string, folder: string, root: string, run: PromptfooRun = fakeRun({}), ...extra: string[]) {
	const app = cli({ name: 'cyber-agentkit', version: '0.0.0', description: 'x', format: 'json' }).command(
		createSkillCommand({ ...offline, runPromptfoo: run }),
	)
	return app
		.parse<number | undefined>([
			'node',
			'cyber-agentkit',
			'skill',
			name,
			folder,
			'--root',
			root,
			'--format',
			'json',
			...extra,
		])
		.then((code) => (typeof code === 'number' ? code : 0))
}

async function test(folder: string, run: PromptfooRun, root: string, ...extra: string[]) {
	return testWithOptions({ runPromptfoo: run }, folder, root, ...extra)
}

async function testWithOptions(
	options: Parameters<typeof createSkillCommand>[0],
	folder: string,
	root: string,
	...extra: string[]
) {
	const app = cli({ name: 'cyber-agentkit', version: '0.0.0', description: 'x', format: 'json' }).command(
		createSkillCommand({ ...offline, ...options }),
	)
	return app
		.parse<number | undefined>([
			'node',
			'cyber-agentkit',
			'skill',
			'test',
			folder,
			'--root',
			root,
			'--format',
			'json',
			...extra,
		])
		.then((code) => (typeof code === 'number' ? code : 0))
}

function repo(): string {
	const root = mkdtempSync(join(tmpdir(), 'skill-test-repo-'))
	readdirSync(root)
	return root
}

describe('skill test', () => {
	it('keeps the runs and names the step when the summary cannot be built (#401)', async () => {
		const skill = goodSkill()
		const broken: PromptfooRun = async () => ({
			output: {
				results: {
					results: [
						{
							provider: { label: 'with-skill' },
							testCase: { description: 'x' },
							gradingResult: { componentResults: 'not a list' },
						},
					],
				},
			},
		})
		const root = repo()
		expect(await test(skill.folder, broken, root)).not.toBe(0)
		const said = stderr.mock.calls.map(([chunk]) => String(chunk)).join('')
		expect(said).toContain('summary-failed: the runs finished but reading the runs failed')
		const kept = /kept in (\S+\.raw-runs\.json)/.exec(said)?.[1]
		expect(kept && existsSync(kept)).toBe(true)
	})

	it('runs both arms in isolation, saves the result, and compares with the previous one', async () => {
		const skill = goodSkill()
		const root = repo()
		const seen: { config?: Record<string, unknown>; provider?: string } = {}
		await test(skill.folder, fakeRun(seen), root)
		const providers = seen.config?.['providers'] as {
			label: string
			config: { skillDir?: string; inner: Record<string, unknown> }
		}[]
		expect(providers.map((p) => p.label)).toEqual(['with-skill', 'baseline'])
		expect(providers[0]?.config.skillDir).toBe(skill.folder)
		expect(providers[1]?.config.skillDir).toBeUndefined()
		expect(providers[0]?.config.inner).toMatchObject({ setting_sources: ['project'], apiKeyRequired: false })
		expect(seen.config?.['evaluateOptions']).toMatchObject({ repeat: 3 })
		expect(seen.provider).toContain("loadApiProvider('anthropic:claude-agent-sdk'")
		expect(seen.provider).toContain('.skill-test/\\n') // the call log is excluded from git status
		expect(seen.provider).toContain("'skill-calls.jsonl'")

		const saved = join(root, '.agents', 'skill-design', 'results', 'release-notes', 'latest.json')
		expect(existsSync(saved)).toBe(false) // no .git: saved under the home folder instead
		expect(existsSync(join(fakeHome, '.agents', 'skill-design', 'results', 'release-notes', 'latest.json'))).toBe(true)
	})

	it('says in plain words why no run could log in, and saves no result (R108)', async () => {
		const skill = goodSkill()
		const root = repo()
		const reason =
			'login: Claude Code is logged in, but a test run is not: this Claude Code version no longer takes the login through CLAUDE_SECURESTORAGE_CONFIG_DIR'
		const run: PromptfooRun = async () => ({
			output: {
				results: {
					results: [0, 1].map((repeatIndex) => ({
						provider: { label: 'with-skill' },
						testCase: { description: 'two-prs' },
						repeatIndex,
						response: { error: reason, metadata: {} },
					})),
				},
			},
		})
		expect(await test(skill.folder, run, root)).toBe(1)
		const said = stderr.mock.calls.map(([chunk]) => String(chunk)).join('')
		expect(said).toContain(`error: login: ${reason.slice('login: '.length)}`)
		expect(existsSync(join(fakeHome, '.agents', 'skill-design', 'results', 'release-notes', 'latest.json'))).toBe(false)
	})

	it('saves under the repository root, moves the previous result aside, and exits 1 on a failure', async () => {
		const skill = goodSkill()
		const root = repo()
		const { mkdirSync } = await import('node:fs')
		mkdirSync(join(root, '.git'))
		expect(await test(skill.folder, fakeRun({}), root)).toBe(0)
		const folder = join(root, '.agents', 'skill-design', 'results', 'release-notes')
		const first = JSON.parse(readFileSync(join(folder, 'latest.json'), 'utf8'))
		expect(first).toMatchObject({ version: 1, skill: 'release-notes', noPrevious: true, runs: 3, threshold: 2 })
		expect(first.criteria.map((c: { status: string }) => c.status)).toEqual(['pass', 'pass'])

		expect(await test(skill.folder, fakeRun({}, false), root, '--all')).toBe(1)
		const second = JSON.parse(readFileSync(join(folder, 'latest.json'), 'utf8'))
		expect(second.changed).toContainEqual({ case: 'two-prs', from: 'pass', to: 'fail' })
		expect(readdirSync(folder).filter((name) => !name.endsWith('.replies.json'))).toHaveLength(2)
	})

	it('says whether the skill got worse since its expected result, in the saved result and the text (#906)', async () => {
		const skill = goodSkill()
		const root = repo()
		mkdirSync(join(root, '.git'))
		const passing = fakeRun({})
		// Every case goes right in all 3 runs, then, `worse`, in 1 of 3.
		const graded =
			(worse: boolean): PromptfooRun =>
			async (...args) => {
				const answer = (await passing(...args)) as { output: { results: { results: any[] } } }
				if (worse)
					for (const row of answer.output.results.results.filter((item) => item.repeatIndex > 0)) {
						const meta = row.response.metadata
						meta.fired = !meta.fired
						for (const check of Object.values(meta.checks) as { pass: boolean }[]) check.pass = false
						for (const part of row.gradingResult.componentResults) part.pass = false
					}
				return answer
			}
		await test(skill.folder, graded(false), root, '--accept')
		stdout.mockClear()
		const app = cli({ name: 'cyber-agentkit', version: '0.0.0', description: 'x', format: 'text' }).command(
			createSkillCommand({ ...offline, runPromptfoo: graded(true) }),
		)
		await app.parse(['node', 'x', 'skill', 'test', skill.folder, '--root', root, '--all', '--keep-going'])
		expect(printed()).toContain(
			'verdict against the expected result, on mid: worsened (0 better, 7 worse, of 7 cases compared; two-sided sign test, p = 0.0156)',
		)
		expect(printed()).toContain('3 of 3 → now 1 of 3; inconclusive: runs this few can differ that much by chance')
		const latest = JSON.parse(
			readFileSync(join(root, '.agents', 'skill-design', 'results', 'release-notes', 'latest.json'), 'utf8'),
		)
		expect(latest.comparison.verdicts).toMatchObject([{ verdict: 'worsened', compared: 7 }])
	})

	it('saves the reply of every run, passed or failed, beside the result, and names it (R138)', async () => {
		const root = repo()
		mkdirSync(join(root, '.git'))
		const pass = fakeRun({})
		const run: PromptfooRun = async (...args) => {
			const answer = (await pass(...args)) as { output: { results: { results: Record<string, unknown>[] } } }
			return { output: { evalId: 'eval-abc', ...answer.output } }
		}
		const app = cli({ name: 'cyber-agentkit', version: '0.0.0', description: 'x', format: 'text' }).command(
			createSkillCommand({ ...offline, runPromptfoo: run }),
		)
		const skill = goodSkill()
		await app.parse(['node', 'cyber-agentkit', 'skill', 'test', skill.folder, '--root', root])
		const folder = join(root, '.agents', 'skill-design', 'results', 'release-notes')
		const saved = JSON.parse(readFileSync(join(folder, 'latest.json'), 'utf8'))
		// one promptfoo run per round
		expect(saved.evalIds).toEqual(['eval-abc', 'eval-abc', 'eval-abc'])
		expect(saved.replies).toBe(`${saved.at.replace(/:/g, '-')}.replies.json`)
		const replies = JSON.parse(readFileSync(join(folder, saved.replies), 'utf8'))
		expect(replies.length).toBeGreaterThan(0)
		expect(replies).toContainEqual(
			expect.objectContaining({ case: 'two-prs', arm: 'with-skill', run: 1, outcome: 'pass', reply: 'x' }),
		)
		expect(replies).toContainEqual(expect.objectContaining({ case: 'two-prs', arm: 'baseline', run: 3 }))
		expect(printed()).toContain(`replies of every run: ${join(folder, saved.replies)}`)
		// the expected result stays as it was: no path or database ID of this machine goes into it
		await sub('accept', skill.folder, root)
		const accepted = JSON.parse(readFileSync(join(skill.folder, 'evals', 'expected.json'), 'utf8'))
		expect(accepted).not.toHaveProperty('replies')
		expect(accepted).not.toHaveProperty('evalId')
		expect(accepted).not.toHaveProperty('evalIds')
	})

	it('reports a guard case that passes without the skill too as expected, and one that fails as a fail (R160)', async () => {
		const evals = goodEvals.replace(
			'  - { id: two-prs, prompt: write the notes, files: files/two-prs }',
			'  - { id: two-prs, prompt: write the notes, files: files/two-prs, guard: true }',
		)
		const text = async (pass: boolean) => {
			stdout.mockClear()
			const app = cli({ name: 'cyber-agentkit', version: '0.0.0', description: 'x', format: 'text' }).command(
				createSkillCommand({ ...offline, runPromptfoo: fakeRun({}, pass) }),
			)
			const skill = goodSkill({ 'evals/evals.yaml': evals })
			await app.parse(['node', 'cyber-agentkit', 'skill', 'test', skill.folder, '--root', repo()])
			return printed()
		}
		const passing = await text(true)
		expect(passing).toContain(
			'guard two-prs: pass 3 of 3, baseline 3 of 3 — passes without the skill too, as a guard is expected to',
		)
		expect(passing).toMatch(/^C1 \(guard\): pass 3 of 3, baseline 3 of 3$/m)
		expect(await text(false)).toContain(
			'guard two-prs: fail 0 of 3, baseline 0 of 3 — a guard that fails with the skill is a failure',
		)
	})

	it('loads the plugin a skill is developed in, and the baseline without the skill (R91)', async () => {
		const skill = goodSkill()
		const pluginRoot = join(skill.folder, '..')
		mkdirSync(join(pluginRoot, '.claude-plugin'), { recursive: true })
		writeFileSync(join(pluginRoot, '.claude-plugin', 'plugin.json'), JSON.stringify({ name: 'kit' }))
		const { renameSync } = await import('node:fs')
		mkdirSync(join(pluginRoot, 'skills'), { recursive: true })
		renameSync(skill.folder, join(pluginRoot, 'skills', 'release-notes'))
		const folder = join(pluginRoot, 'skills', 'release-notes')
		const seen: { config?: Record<string, unknown> } = {}
		let copies: boolean[] = []
		const run: PromptfooRun = async (dir, config, output) => {
			const answer = await fakeRun(seen)(dir, config, output)
			const providers = seen.config?.['providers'] as { config: { pluginDir?: string } }[]
			const at = (i: number, path: string) => existsSync(join(providers[i]?.config.pluginDir ?? '/none', path))
			copies = [
				at(0, 'skills/release-notes/SKILL.md'),
				at(1, '.claude-plugin/plugin.json'),
				at(1, 'skills/release-notes'),
			]
			return answer
		}
		expect(await test(folder, run, repo())).toBe(0)
		const providers = seen.config?.['providers'] as { config: Record<string, unknown> }[]
		expect(providers.map((p) => p.config['pluginName'])).toEqual(['kit', 'kit'])
		expect(providers.map((p) => p.config['skillDir'])).toEqual([undefined, undefined])
		expect(copies).toEqual([true, true, false])
		expect(readFileSync(join(folder, 'SKILL.md'), 'utf8')).toContain('name: release-notes')
	})

	describe('a trigger case with `beside` (#803)', () => {
		const copy = (name: string) => `---\nname: ${name}\ndescription: Edits the manifest.\n---\n`
		const skill = (name: string) =>
			goodSkill({
				'evals/evals.yaml': goodEvals.replace(
					'{ prompt: review my diff, expect: skip }',
					'{ prompt: review my diff, expect: skip, beside: [files/other.md] }',
				),
				'evals/files/other.md': copy(name),
			})
		const text = () => stdout.mock.calls.map(([chunk]) => String(chunk)).join('')

		/** `skill test` of the one case, in the text form a person reads. */
		const printedText = async (folder: string, run: PromptfooRun) => {
			const app = cli({ name: 'cyber-agentkit', version: '0.0.0', description: 'x' }).command(
				createSkillCommand({ ...offline, runPromptfoo: run }),
			)
			const argv = ['node', 'cyber-agentkit', 'skill', 'test', folder, '--root', repo(), '--case', 'trigger-5']
			await app.parse<number | undefined>([...argv, '--format', 'text'])
			return text()
		}

		it('records which skill took the request, and prints it', async () => {
			const run: PromptfooRun = async (dir, config, output) => {
				const answer = await fakeRun({})(dir, config, output)
				if ('problem' in answer) return answer
				const rows = (answer.output as { results: { results: any[] } }).results.results
				for (const row of rows) row.response.metadata.skillCalls = ['reviewer']
				return answer
			}
			expect(await printedText(skill('kit:reviewer').folder, run)).toContain(
				'fired 0 of 3; kit:reviewer took 3 of 3 — review my diff',
			)
		})

		it('prints that none took it', async () => {
			expect(await printedText(skill('reviewer').folder, fakeRun({}))).toContain(
				'fired 0 of 3; no `beside` skill took it — review my diff',
			)
		})

		it('stops before any run when a saved copy is missing', async () => {
			const broken = goodSkill({
				'evals/evals.yaml': goodEvals.replace('expect: skip }', 'expect: skip, beside: [files/gone.md] }'),
			})
			const run = vi.fn()
			expect(await test(broken.folder, run, repo())).toBe(1)
			expect(run).not.toHaveBeenCalled()
			expect(stderr.mock.calls.map(([chunk]) => String(chunk)).join('')).toContain('files/gone.md does not exist')
		})
	})

	describe('a plugin that declares dependencies (#231)', () => {
		/** The skill moved into a plugin `kit` that depends on `cyber-agentkit`; answers the skill's folder. */
		async function inKit(): Promise<string> {
			const skill = goodSkill()
			const pluginRoot = join(skill.folder, '..')
			mkdirSync(join(pluginRoot, '.claude-plugin'), { recursive: true })
			writeFileSync(
				join(pluginRoot, '.claude-plugin', 'plugin.json'),
				JSON.stringify({ name: 'kit', dependencies: ['cyber-agentkit'] }),
			)
			const { renameSync } = await import('node:fs')
			mkdirSync(join(pluginRoot, 'skills'), { recursive: true })
			renameSync(skill.folder, join(pluginRoot, 'skills', 'release-notes'))
			return join(pluginRoot, 'skills', 'release-notes')
		}
		function agentkit(): string {
			const root = mkdtempSync(join(tmpdir(), 'skill-test-agentkit-'))
			mkdirSync(join(root, '.claude-plugin'))
			writeFileSync(join(root, '.claude-plugin', 'plugin.json'), JSON.stringify({ name: 'cyber-agentkit' }))
			return root
		}
		const errors = () => stderr.mock.calls.map(([chunk]) => String(chunk)).join('')
		/** A fake promptfoo that keeps each arm's dependency folders and whether each held the dependency's manifest. */
		function watching(seen: { config?: Record<string, unknown>; loaded?: boolean[] }): PromptfooRun {
			return async (dir, config, output) => {
				const answer = await fakeRun(seen)(dir, config, output)
				const providers = seen.config?.['providers'] as { config: { dependencyDirs?: string[] } }[]
				seen.loaded = providers.flatMap((p) =>
					(p.config.dependencyDirs ?? []).map((path) => existsSync(join(path, '.claude-plugin', 'plugin.json'))),
				)
				return answer
			}
		}

		it('loads the installed dependency in both arms', async () => {
			const folder = await inKit()
			const seen: { config?: Record<string, unknown>; loaded?: boolean[] } = {}
			const installed = async () => [
				{ id: 'cyber-agentkit@cyber-uni', path: agentkit(), scope: 'user' as const, research: ['E-CC-P2'] },
			]
			expect(await testWithOptions({ runPromptfoo: watching(seen), installedPlugins: installed }, folder, repo())).toBe(
				0,
			)
			const providers = seen.config?.['providers'] as { config: { dependencyDirs?: string[] } }[]
			expect(providers.map((p) => p.config.dependencyDirs?.length)).toEqual([1, 1])
			expect(providers[0]?.config.dependencyDirs).toEqual(providers[1]?.config.dependencyDirs)
			expect(seen.loaded).toEqual([true, true])
		})

		it("stops before any run when a `beside` skill takes the name of a dependency's skill (#803)", async () => {
			const folder = await inKit()
			const evals = join(folder, 'evals', 'evals.yaml')
			writeFileSync(
				evals,
				readFileSync(evals, 'utf8').replace('expect: skip }', 'expect: skip, beside: [files/other.md] }'),
			)
			writeFileSync(join(folder, 'evals', 'files', 'other.md'), '---\nname: helper\ndescription: d\n---\n')
			const dependency = agentkit()
			mkdirSync(join(dependency, 'skills', 'helper'), { recursive: true })
			writeFileSync(join(dependency, 'skills', 'helper', 'SKILL.md'), '---\nname: helper\ndescription: d\n---\n')
			const run = vi.fn()
			expect(await testWithOptions({ runPromptfoo: run }, folder, repo(), '--plugin', dependency)).toBe(1)
			expect(run).not.toHaveBeenCalled()
			expect(errors()).toContain('names helper, a skill the run already loads')
		})

		it('loads a dependency from a folder passed with --plugin', async () => {
			const folder = await inKit()
			const seen: { config?: Record<string, unknown>; loaded?: boolean[] } = {}
			expect(await testWithOptions({ runPromptfoo: watching(seen) }, folder, repo(), '--plugin', agentkit())).toBe(0)
			expect(seen.loaded).toEqual([true, true])
		})

		it('stops with dependency-missing before any run when a dependency is not found', async () => {
			const run = vi.fn()
			expect(await testWithOptions({ runPromptfoo: run }, await inKit(), repo())).toBe(1)
			expect(run).not.toHaveBeenCalled()
			expect(errors()).toContain(
				'error: dependency-missing: kit depends on cyber-agentkit, which is not installed; install it (claude plugin install cyber-agentkit) or pass its folder with --plugin <folder>',
			)
			expect(printed()).toBe('')
		})

		it('stops with plugin-load before any run when a plugin does not load, so no case scores an empty run', async () => {
			const run = vi.fn()
			const listPlugins: PluginList = async (folders) => ({
				plugins: folders.map((installPath, index) => ({
					installPath,
					enabled: index !== 0,
					...(index === 0 ? { errors: ['Dependency "cyber-agentkit" is not installed'] } : {}),
				})),
			})
			const code = await testWithOptions(
				{ runPromptfoo: run, listPlugins },
				await inKit(),
				repo(),
				'--plugin',
				agentkit(),
			)
			expect(code).toBe(1)
			expect(run).not.toHaveBeenCalled()
			expect(errors()).toContain('error: plugin-load: kit does not load: Dependency "cyber-agentkit" is not installed')
		})
	})

	it('stops with no-cases before any run when the skill has no evals (R31)', async () => {
		const skill = goodSkill()
		const { rmSync } = await import('node:fs')
		rmSync(join(skill.folder, 'evals'), { recursive: true })
		const run = vi.fn()
		expect(await test(skill.folder, run, repo())).toBe(1)
		expect(run).not.toHaveBeenCalled()
		expect(stderr.mock.calls.join('')).toContain('no-cases')
		expect(printed()).toBe('')
	})

	it('falls back to a run without the skill when the baseline folder holds none (R35)', async () => {
		const seen: { config?: Record<string, unknown> } = {}
		await test(goodSkill().folder, fakeRun(seen), repo(), '--baseline', '/nonexistent')
		expect(stderr.mock.calls.join('')).toContain('holds no SKILL.md')
		const providers = seen.config?.['providers'] as { config: { skillDir?: string } }[]
		expect(providers[1]?.config.skillDir).toBeUndefined()
	})

	describe('expected result', () => {
		const results = (root: string) => join(root, '.agents', 'skill-design', 'results')
		const gitRepo = () => {
			const root = repo()
			mkdirSync(join(root, '.git'))
			return root
		}

		it('makes the results folder ignore itself', async () => {
			const root = gitRepo()
			await test(goodSkill().folder, fakeRun({}), root)
			expect(readFileSync(join(results(root), '.gitignore'), 'utf8')).toBe('*\n')
		})

		const triggers = ['trigger-1', 'trigger-2', 'trigger-3', 'trigger-4', 'trigger-5', 'trigger-6']
		const expectedOf = (skill: { folder: string }) =>
			JSON.parse(readFileSync(join(skill.folder, 'evals', 'expected.json'), 'utf8'))

		it('writes an entry per case it finished with --accept: its result per criterion, model, date, and hashes (R181)', async () => {
			const skill = goodSkill()
			const root = gitRepo()
			// each case has an entry first: --accept records no failing case without one (#479)
			await test(skill.folder, fakeRun({}), root)
			const first = expectedOf(skill).entries['two-prs']
			await test(skill.folder, fakeRun({}, false), root, '--accept', '--keep-going', '--all')
			const latest = JSON.parse(readFileSync(join(results(root), 'release-notes', 'latest.json'), 'utf8'))
			const expected = expectedOf(skill)
			expect(expected.version).toBe(2)
			expect(Object.keys(expected.entries)).toEqual([...triggers, 'two-prs'])
			const hashes = { case: expect.stringMatching(/^sha256:/), scope: expect.stringMatching(/^sha256:/) }
			// nothing its baseline depends on changed, so the second run reuses the first's baseline runs (#551)
			expect(expected.entries['two-prs']).toEqual({
				scope: 'root',
				status: 'fail',
				passed: 0,
				ran: 3,
				criteria: {
					C1: { status: 'fail', passed: 0, ran: 3, baseline: { passed: 3, ran: 3 } },
					C2: { status: 'fail', passed: 0, ran: 3, baseline: { passed: 3, ran: 3 } },
				},
				model: latest.model,
				harness: 'claude-code',
				at: latest.at,
				baselineAt: first.at,
				baselineRuns: 3,
				hashes: {
					...hashes,
					baseline: first.hashes.baseline,
					run: first.hashes.run,
					baselineParts: first.hashes.baselineParts,
					baselineGrading: first.hashes.baselineGrading,
				},
			})
			expect(first.hashes.baseline).toMatch(/^sha256:/)
			expect(Object.keys(first.hashes.baselineParts)).toContain('plugin')
			expect(expected.entries['trigger-1']).toMatchObject({
				scope: 'trigger',
				status: 'pass',
				prompt: 'write release notes',
				expect: 'fire',
				fired: 3,
				at: latest.at,
				hashes,
			})
			// what stays on this machine never reaches the committed file
			expect(JSON.stringify(expected)).not.toContain(skill.folder)
			expect(expected).not.toHaveProperty('replies')
			expect(printed()).toContain(
				`"expectedWritten":[{"by":"accept","cases":${JSON.stringify([...triggers, 'two-prs'])}}]`,
			)
		})

		it('saves the entry of a case with none whose runs pass, without an accept, and says which (R80)', async () => {
			const skill = goodSkill()
			const root = gitRepo()
			expect(await test(skill.folder, fakeRun({}, false), root, '--keep-going')).toBe(1)
			// the trigger cases passed and had no entry; the failing outcome case gets none
			const first = JSON.parse(printed())
			expect(first.expectedWritten).toEqual([{ by: 'pass', cases: triggers }])
			expect(first.notSavedAsExpected).toEqual([{ case: 'two-prs', reason: 'it failed' }])
			expect(Object.keys(expectedOf(skill).entries)).toEqual(triggers)
			const triggerAt = expectedOf(skill).entries['trigger-1'].at

			stdout.mockClear()
			expect(await test(skill.folder, fakeRun({}), root)).toBe(0)
			expect(JSON.parse(printed()).expectedWritten).toEqual([{ by: 'pass', cases: ['two-prs'] }])
			expect(expectedOf(skill).entries['two-prs']).toMatchObject({ status: 'pass' })
			// an existing entry changes only on the author's accept
			expect(expectedOf(skill).entries['trigger-1'].at).toBe(triggerAt)
			const {
				folder: _folder,
				replies: _replies,
				...latest
			} = JSON.parse(readFileSync(join(results(root), 'release-notes', 'latest.json'), 'utf8'))
			expect(latest).not.toHaveProperty('expectedWritten')

			const kept = readFileSync(join(skill.folder, 'evals', 'expected.json'), 'utf8')
			stdout.mockClear()
			await test(skill.folder, fakeRun({}, false), root, '--keep-going') // a later fail replaces no entry
			expect(readFileSync(join(skill.folder, 'evals', 'expected.json'), 'utf8')).toBe(kept)
			expect(JSON.parse(printed())).not.toHaveProperty('expectedWritten')
		})

		describe('a stale case with an entry (#458)', () => {
			/** The fake promptfoo, with the first with-skill run of two-prs failing C1, so C1 drops from 3/3 to 2/3. */
			const dropping: PromptfooRun = async (folder, config, out) => {
				const ran = await fakeRun({})(folder, config, out)
				if (!('output' in ran)) return ran
				const rows = (ran.output as { results: { results: Record<string, any>[] } }).results.results
				const row = rows.find(
					(item) =>
						item['testCase'].description === 'two-prs' &&
						item['provider'].label === 'with-skill' &&
						item['repeatIndex'] === 0,
				) as Record<string, any>
				row['response'].metadata.checks.C1 = { pass: false }
				for (const part of row['gradingResult'].componentResults) if (part.assertion.metric === 'C1') part.pass = false
				return ran
			}
			const edit = (skill: { folder: string }) => {
				const path = join(skill.folder, 'SKILL.md')
				writeFileSync(path, `${readFileSync(path, 'utf8')}\nOne more line.\n`)
			}

			it('saves its entry without an accept when the rerun passes and is no worse on every criterion', async () => {
				const skill = goodSkill()
				const root = gitRepo()
				expect(await test(skill.folder, fakeRun({}), root)).toBe(0)
				const before = expectedOf(skill).entries['two-prs']
				edit(skill)
				stdout.mockClear()
				expect(await test(skill.folder, fakeRun({}), root)).toBe(0)
				// an edit to the body stales the root scope only, not the trigger cases
				expect(JSON.parse(printed()).expectedWritten).toEqual([{ by: 'no-worse', cases: ['two-prs'] }])
				const after = expectedOf(skill).entries['two-prs']
				expect(after.at).not.toBe(before.at)
				expect(after.hashes.scope).not.toBe(before.hashes.scope)
			})

			it('keeps the old entry when a criterion drops, even if the case still passes', async () => {
				const skill = goodSkill()
				const root = gitRepo()
				expect(await test(skill.folder, fakeRun({}), root)).toBe(0)
				const before = expectedOf(skill).entries['two-prs']
				edit(skill)
				stdout.mockClear()
				await test(skill.folder, dropping, root)
				const report = JSON.parse(printed())
				expect(report.cases.find((item: { case: string }) => item.case === 'two-prs')).toMatchObject({ status: 'pass' })
				expect(report).not.toHaveProperty('expectedWritten')
				expect(expectedOf(skill).entries['two-prs']).toEqual(before)
			})

			it('keeps the old entry when the case changed from pass to fail', async () => {
				const skill = goodSkill()
				const root = gitRepo()
				expect(await test(skill.folder, fakeRun({}), root)).toBe(0)
				const before = expectedOf(skill).entries['two-prs']
				edit(skill)
				stdout.mockClear()
				expect(await test(skill.folder, fakeRun({}, false), root)).toBe(1)
				expect(expectedOf(skill).entries['two-prs']).toEqual(before)
			})

			it('says in the text report which stale entries it saved as no worse', async () => {
				const skill = goodSkill()
				const root = gitRepo()
				await test(skill.folder, fakeRun({}), root)
				edit(skill)
				stdout.mockClear()
				const app = cli({ name: 'cyber-agentkit', version: '0.0.0', description: 'x', format: 'text' }).command(
					createSkillCommand({ ...offline, runPromptfoo: fakeRun({}) }),
				)
				await app.parse(['node', 'cyber-agentkit', 'skill', 'test', skill.folder, '--root', root])
				expect(printed().split('\n')).toContain(
					'stale, and no worse on every criterion: saved in evals/expected.json: two-prs',
				)
			})
		})

		it('says in the text report which entries it saved and which cases got none', async () => {
			const app = cli({ name: 'cyber-agentkit', version: '0.0.0', description: 'x', format: 'text' }).command(
				createSkillCommand({ ...offline, runPromptfoo: fakeRun({}, false) }),
			)
			await app.parse([
				'node',
				'cyber-agentkit',
				'skill',
				'test',
				goodSkill().folder,
				'--root',
				gitRepo(),
				'--keep-going',
			])
			const lines = printed().split('\n')
			expect(lines).toContain(`no expected entry yet, and passed: saved in evals/expected.json: ${triggers.join(', ')}`)
			expect(lines).toContain(
				'no expected entry for two-prs: it failed; run `skill accept --allow-failing` on the skill to accept it anyway',
			)
		})

		it('drops the entry of a case the evals no longer hold when it writes (R181)', async () => {
			const skill = goodSkill()
			const root = gitRepo()
			await test(skill.folder, fakeRun({}), root)
			expect(Object.keys(expectedOf(skill).entries)).toContain('trigger-6')
			writeFileSync(
				join(skill.folder, 'evals', 'evals.yaml'),
				goodEvals.replace('  - { prompt: write a commit message, expect: skip }\n', ''),
			)
			await test(skill.folder, fakeRun({}), root, '--accept', '--all')
			expect(Object.keys(expectedOf(skill).entries)).toEqual([...triggers.slice(0, 5), 'two-prs'])
		})

		describe('a first result that is not every pass (#322)', () => {
			const unavailable = 'The model claude-sonnet-4-5@20250929 is not available on your vertex deployment'
			/** The fake promptfoo, with every run ending in an error before the model answers. */
			const erroring: PromptfooRun = async (folder, config, out) => {
				const ran = await fakeRun({})(folder, config, out)
				if (!('output' in ran)) return ran
				for (const item of (ran.output as { results: { results: Record<string, any>[] } }).results.results)
					if (String(item['testCase'].description).startsWith('trigger') && item['provider'].label === 'baseline')
						item['response'].metadata.skipped = true
					else item['response'].error = unavailable
				return ran
			}

			it('does not save a result where no run finished, says why, and fails', async () => {
				const skill = goodSkill()
				const root = gitRepo()
				expect(await test(skill.folder, erroring, root)).toBe(1)
				expect(existsSync(join(skill.folder, 'evals', 'expected.json'))).toBe(false)
				const report = JSON.parse(printed())
				expect(report).not.toHaveProperty('expectedWritten')
				expect(report.notSavedAsExpected).toContainEqual({ case: 'two-prs', reason: 'it was not run' })
				expect(report.notRun.length).toBeGreaterThan(0)
			})

			it('skips a case whose criteria are not tested, saves no entry for it, and says why (#555)', async () => {
				const skill = goodSkill({ 'evals/evals.yaml': goodEvals.replace(/rubrics:[\s\S]*$/, '') })
				const root = gitRepo()
				expect(await test(skill.folder, fakeRun({}), root)).toBe(0)
				const report = JSON.parse(printed())
				expect(report.trigger.every((item: { status: string }) => item.status === 'pass')).toBe(true)
				const reason =
					'it checks nothing, as no criterion it cites is tested: C1, C2 — it has no rubric; run `/skill fix`'
				expect(report.notRun).toEqual([{ case: 'two-prs', reason, kind: 'skipped' }])
				expect(report.notSavedAsExpected).toEqual([{ case: 'two-prs', reason: `it was not run: ${reason}` }])
				expect(Object.keys(expectedOf(skill).entries)).toEqual(triggers)
			})

			describe('a planned skip is no failure, a harness failure is (#327)', () => {
				const outside = '  - { id: post-it, prompt: post the notes, effects: outside }\n'
				const onlyOutside = `outcome:\n${outside}rubrics:\n  C1:\n    - contains: "## Release notes"\n  C2:\n    - not-regex: "x"\n`

				it('exits 0 when every case is a planned skip, saves nothing as expected, and says so', async () => {
					const skill = goodSkill({ 'evals/evals.yaml': onlyOutside })
					const root = gitRepo()
					expect(await test(skill.folder, fakeRun({}), root)).toBe(0)
					expect(existsSync(join(skill.folder, 'evals', 'expected.json'))).toBe(false)
					const report = JSON.parse(printed())
					expect(report).not.toHaveProperty('expectedWritten')
					expect(report.notSavedAsExpected).toEqual([
						{ case: 'post-it', reason: 'it was not run: it has an outside effect the run cannot contain' },
					])
					expect(report.notRun).toEqual([
						{ case: 'post-it', reason: 'it has an outside effect the run cannot contain', kind: 'skipped' },
					])
				})

				it('exits 0 when a planned skip sits beside passes, and does not save it as expected', async () => {
					const skill = goodSkill({ 'evals/evals.yaml': goodEvals.replace('rubrics:', `${outside}rubrics:`) })
					const root = gitRepo()
					expect(await test(skill.folder, fakeRun({}), root)).toBe(0)
					const report = JSON.parse(printed())
					expect(report.criteria.every((item: { status: string }) => item.status === 'pass')).toBe(true)
					expect(report.notRun).toEqual([expect.objectContaining({ case: 'post-it', kind: 'skipped' })])
				})

				it('exits 1 on one run that errored among passes, and names it a failure', async () => {
					const skill = goodSkill()
					const root = gitRepo()
					const oneErrors: PromptfooRun = async (folder, config, out) => {
						const ran = await fakeRun({})(folder, config, out)
						if (!('output' in ran)) return ran
						const rows = (ran.output as { results: { results: Record<string, any>[] } }).results.results
						const row = rows.find(
							(item) => item['testCase'].description === 'two-prs' && item['provider'].label === 'with-skill',
						) as Record<string, any> | undefined
						if (row) row['response'].error = unavailable
						return ran
					}
					expect(await test(skill.folder, oneErrors, root)).toBe(1)
					const report = JSON.parse(printed())
					expect(report.criteria.some((item: { status: string }) => item.status === 'fail')).toBe(false)
					expect(report.notRun).toEqual([{ case: 'two-prs (with-skill, run 1)', reason: unavailable, kind: 'failed' }])
				})

				it('reports which entries were skipped and which failed to run', async () => {
					const app = cli({ name: 'cyber-agentkit', version: '0.0.0', description: 'x', format: 'text' }).command(
						createSkillCommand({ ...offline, runPromptfoo: erroring }),
					)
					const skill = goodSkill({ 'evals/evals.yaml': goodEvals.replace('rubrics:', `${outside}rubrics:`) })
					await app.parse(['node', 'cyber-agentkit', 'skill', 'test', skill.folder, '--root', gitRepo()])
					const lines = printed().split('\n')
					expect(lines).toContain('skipped: post-it — it has an outside effect the run cannot contain')
					expect(lines).toContain(`failed to run: two-prs (with-skill, run 1) — ${unavailable}`)
				})
			})

			it('still saves every case of a result where every trigger case and criterion passes', async () => {
				const skill = goodSkill()
				const root = gitRepo()
				expect(await test(skill.folder, fakeRun({}), root)).toBe(0)
				const report = JSON.parse(printed())
				expect(report.expectedWritten).toEqual([{ by: 'pass', cases: [...triggers, 'two-prs'] }])
				expect(report).not.toHaveProperty('notSavedAsExpected')
			})
		})

		describe('with sandbox failures (R154)', () => {
			const bwrap =
				"bwrap: Can't create file at /tmp/skill-test-plugin-Xa1b2C/references/.claude/launch.json: Read-only file system"
			/** The fake promptfoo, with the first run of each case in each arm broken by the sandbox. */
			const breaking = (): PromptfooRun => async (folder, config, out) => {
				const ran = await fakeRun({})(folder, config, out)
				if (!('output' in ran)) return ran
				const rows = (ran.output as { results: { results: Record<string, any>[] } }).results.results
				for (const item of rows)
					if (item['repeatIndex'] === 0)
						item['response'].metadata.sandboxFault = { fault: 'bwrap-read-only-mount', text: bwrap }
				return ran
			}

			it('saves no entry for a passing case with sandbox failures, says it held it, and fails (#327)', async () => {
				const skill = goodSkill()
				const root = gitRepo()
				expect(await test(skill.folder, breaking(), root)).toBe(1)
				expect(existsSync(join(skill.folder, 'evals', 'expected.json'))).toBe(false)
				const report = JSON.parse(printed())
				expect(report.expectedHeld).toEqual([...triggers, 'two-prs'])
				expect(report).not.toHaveProperty('expectedWritten')
				expect(report.sandboxFailures.length).toBeGreaterThan(0)
				expect(report.cases.find((item: { case: string }) => item.case === 'two-prs')).toMatchObject({
					status: 'pass',
					sandboxFailed: 1,
				})
			})

			it('holds them back from --accept too, and accepts them by skill accept, with a warning', async () => {
				const skill = goodSkill()
				const root = gitRepo()
				await test(skill.folder, breaking(), root, '--accept')
				expect(existsSync(join(skill.folder, 'evals', 'expected.json'))).toBe(false)
				expect(await sub('accept', skill.folder, root)).toBe(0)
				expect(stderr.mock.calls.join('')).toContain('warning: sandbox-failures:')
				expect(expectedOf(skill).entries['two-prs'].sandboxFailures.length).toBeGreaterThan(0)
			})

			it('warns at the top of the text report and lists the sandbox failures of each case', async () => {
				const root = gitRepo()
				const app = cli({ name: 'cyber-agentkit', version: '0.0.0', description: 'x', format: 'text' }).command(
					createSkillCommand({ ...offline, runPromptfoo: breaking() }),
				)
				await app.parse(['node', 'cyber-agentkit', 'skill', 'test', goodSkill().folder, '--root', root])
				const lines = printed().split('\n')
				expect(lines[1]).toMatch(/^warning: \d+ runs were sandbox failures/)
				expect(lines).toContain(`sandbox failure: two-prs — 1 with the skill, 1 without — ${bwrap}`)
				expect(printed()).toContain(
					`not saved in evals/expected.json: ${[...triggers, 'two-prs'].join(', ')} had sandbox failures; review them`,
				)
			})
		})

		it('accepts the last saved result without running, and errors when there is none', async () => {
			const skill = goodSkill()
			const root = gitRepo()
			const run = vi.fn(fakeRun({}))
			expect(await sub('accept', skill.folder, root, run)).toBe(1)
			expect(stderr.mock.calls.join('')).toContain('no-result')
			expect(existsSync(join(skill.folder, 'evals', 'expected.json'))).toBe(false)
			await test(skill.folder, fakeRun({}), root)
			await test(skill.folder, fakeRun({}, false), root, '--all', '--keep-going')
			stdout.mockClear()
			expect(await sub('accept', skill.folder, root, run)).toBe(0)
			expect(run).not.toHaveBeenCalled()
			// a case with an entry takes the failing result: the author accepts the change it shows
			expect(expectedOf(skill).entries['two-prs']).toMatchObject({ status: 'fail' })
			expect(JSON.parse(printed()).cases).toEqual([...triggers, 'two-prs'])
		})

		describe('a case with no entry that failed (#479)', () => {
			it('is not accepted by skill accept: the others are, with a warning that names it', async () => {
				const skill = goodSkill()
				const root = gitRepo()
				await test(skill.folder, fakeRun({}, false), root, '--keep-going')
				expect(expectedOf(skill).entries).not.toHaveProperty('two-prs')
				stdout.mockClear()
				expect(await sub('accept', skill.folder, root)).toBe(0)
				expect(expectedOf(skill).entries).not.toHaveProperty('two-prs')
				expect(Object.keys(expectedOf(skill).entries)).toEqual(triggers)
				expect(JSON.parse(printed())).toMatchObject({ cases: triggers, refused: ['two-prs'] })
				expect(stderr.mock.calls.join('')).toContain(
					'warning: failing-without-entry: two-prs failed and have no expected entry yet, so they get none',
				)
			})

			it('fails skill accept and writes nothing when every case it finished is one', async () => {
				const skill = goodSkill()
				const root = gitRepo()
				await test(skill.folder, fakeRun({}, false), root, '--case', 'two-prs')
				expect(existsSync(join(skill.folder, 'evals', 'expected.json'))).toBe(false)
				expect(await sub('accept', skill.folder, root)).toBe(1)
				expect(stderr.mock.calls.join('')).toContain('error: failing-without-entry:')
				expect(existsSync(join(skill.folder, 'evals', 'expected.json'))).toBe(false)
			})

			it('is accepted by skill accept --allow-failing, with a warning', async () => {
				const skill = goodSkill()
				const root = gitRepo()
				await test(skill.folder, fakeRun({}, false), root)
				stdout.mockClear()
				expect(await sub('accept', skill.folder, root, fakeRun({}), '--allow-failing')).toBe(0)
				expect(expectedOf(skill).entries['two-prs']).toMatchObject({ status: 'fail' })
				expect(JSON.parse(printed())).not.toHaveProperty('refused')
				expect(stderr.mock.calls.join('')).toContain('warning: failing-accepted: two-prs')
			})

			it('is not accepted by test --accept, and the report names skill accept --allow-failing', async () => {
				const skill = goodSkill()
				const root = gitRepo()
				const app = cli({ name: 'cyber-agentkit', version: '0.0.0', description: 'x', format: 'text' }).command(
					createSkillCommand({ ...offline, runPromptfoo: fakeRun({}, false) }),
				)
				await app.parse([
					'node',
					'cyber-agentkit',
					'skill',
					'test',
					skill.folder,
					'--root',
					root,
					'--accept',
					'--keep-going',
				])
				expect(Object.keys(expectedOf(skill).entries)).toEqual(triggers)
				const lines = printed().split('\n')
				expect(lines).toContain(`accepted into evals/expected.json: ${triggers.join(', ')}`)
				expect(lines).toContain(
					'no expected entry for two-prs: it failed; run `skill accept --allow-failing` on the skill to accept it anyway',
				)
			})
		})

		describe('--accept-passing (#620)', () => {
			it('writes an entry for each case that passed and none for one that failed', async () => {
				const skill = goodSkill()
				const root = gitRepo()
				expect(await test(skill.folder, fakeRun({}, false), root, '--accept-passing', '--keep-going')).not.toBe(0)
				expect(Object.keys(expectedOf(skill).entries)).toEqual(triggers)
				expect(expectedOf(skill).entries).not.toHaveProperty('two-prs')
			})

			it('leaves the entry of a case that now fails as it was, where --accept replaces it with the failure', async () => {
				const skill = goodSkill()
				const root = gitRepo()
				await test(skill.folder, fakeRun({}), root, '--accept')
				const before = expectedOf(skill).entries['two-prs']
				expect(before.status).toBe('pass')
				await test(skill.folder, fakeRun({}, false), root, '--all', '--accept-passing')
				expect(expectedOf(skill).entries['two-prs']).toEqual(before)
				await test(skill.folder, fakeRun({}, false), root, '--all', '--accept')
				expect(expectedOf(skill).entries['two-prs'].status).toBe('fail')
			})

			it('keeps the passing cases of a failing run, so a plain rerun runs only the failure', async () => {
				const skill = goodSkill()
				const root = gitRepo()
				await test(skill.folder, fakeRun({}, false), root, '--accept-passing', '--keep-going')
				const seen: { config?: Record<string, unknown> } = {}
				await test(skill.folder, fakeRun(seen), root)
				const tests = seen.config?.['tests'] as { description: string }[]
				expect(tests.map((item) => item.description)).toEqual(['two-prs'])
			})

			it('cannot be used with --accept', async () => {
				const skill = goodSkill()
				const run = vi.fn(fakeRun({}))
				expect(await test(skill.folder, run, gitRepo(), '--accept', '--accept-passing')).toBe(2)
				expect(stderr.mock.calls.join('')).toContain('error: accept-conflict:')
				expect(run).not.toHaveBeenCalled()
			})
		})

		it('compares with the expected result over the previous one, and says which', async () => {
			const skill = goodSkill()
			const root = gitRepo()
			const latest = () => JSON.parse(readFileSync(join(results(root), 'release-notes', 'latest.json'), 'utf8'))
			await test(skill.folder, fakeRun({}), root)
			expect(latest()).toMatchObject({ noPrevious: true })
			expect(latest()).not.toHaveProperty('comparedWith')
			await test(skill.folder, fakeRun({}), root, '--accept', '--all') // expected: all pass
			await test(skill.folder, fakeRun({}, false), root, '--all') // previous: all pass
			await test(skill.folder, fakeRun({}, false), root, '--all') // previous: all fail, expected: all pass
			expect(latest().comparedWith).toBe('expected')
			expect(latest().changed).toContainEqual({ case: 'two-prs', from: 'pass', to: 'fail' })
		})

		it('keeps the expected result an accept changes in evals/accepted, up to the limit, dropping the oldest', () => {
			const skill = goodSkill()
			const accepted = join(skill.folder, 'evals', 'accepted')
			const at = (n: number) => `2026-11-0${n}T00:00:00.000Z`
			const accept = (n: number) =>
				acceptResult(
					{
						version: 1,
						skill: 'release-notes',
						at: at(n),
						verification: 'v',
						runs: 3,
						threshold: 2,
						baseline: 'without the skill',
						trigger: [{ case: 'trigger-1', prompt: 'p', expect: 'fire', fired: 3, ran: 3, status: 'pass' }],
						criteria: [],
						cases: [{ case: 'trigger-1', status: 'pass', passed: 3, ran: 3 }],
						notRun: [],
					},
					skill.folder,
				)
			accept(1)
			expect(existsSync(accepted)).toBe(false) // the first accepted result is the expected one alone
			accept(1) // accepting the same run again keeps no copy of it
			expect(existsSync(accepted)).toBe(false)
			for (const n of [2, 3, 4, 5]) accept(n)
			expect(keptAcceptedResults).toBe(3)
			expect(readdirSync(accepted).sort()).toEqual([
				'2026-11-02T00-00-00.000Z.json',
				'2026-11-03T00-00-00.000Z.json',
				'2026-11-04T00-00-00.000Z.json',
			])
			expect(JSON.parse(readFileSync(join(skill.folder, 'evals', 'expected.json'), 'utf8')).at).toBe(at(5))
		})

		it('reads a version 1 expected result as entries, keeps it in the history, and names the cases that moved', async () => {
			const skill = goodSkill()
			const root = gitRepo()
			const expected = join(skill.folder, 'evals', 'expected.json')
			await test(skill.folder, fakeRun({}), root)
			// an expected result in the version 1 form, one saved run, written before cases carried counts, in which
			// trigger-1 fired once in 3 runs
			const {
				folder: _folder,
				replies: _replies,
				...old
			} = JSON.parse(readFileSync(join(results(root), 'release-notes', 'latest.json'), 'utf8')) as TestResult
			old.at = '2026-01-01T00:00:00.000Z'
			old.cases = old.cases.map(({ case: id, status }) => ({ case: id, status }))
			old.trigger = old.trigger.map((item) => (item.case === 'trigger-1' ? { ...item, fired: 1 } : item))
			writeFileSync(expected, `${JSON.stringify(old, null, '\t')}\n`)

			await test(skill.folder, fakeRun({}), root, '--accept')
			const latest = JSON.parse(readFileSync(join(results(root), 'release-notes', 'latest.json'), 'utf8'))
			expect(latest.moved).toEqual([
				{
					case: 'trigger-1',
					rates: [
						{ at: old.at, passed: 1, ran: 3 },
						{ at: latest.at, passed: 3, ran: 3 },
					],
					inconclusive: true,
				},
			])
			expect(
				JSON.parse(readFileSync(join(skill.folder, 'evals', 'accepted', '2026-01-01T00-00-00.000Z.json'), 'utf8')),
			).toEqual(old)
			expect(JSON.parse(readFileSync(expected, 'utf8'))).toMatchObject({ version: 2, at: latest.at })

			// the text report names it too, its rate in each result, this run last
			const app = cli({ name: 'cyber-agentkit', version: '0.0.0', description: 'x', format: 'text' }).command(
				createSkillCommand({ ...offline, runPromptfoo: fakeRun({}) }),
			)
			await app.parse(['node', 'cyber-agentkit', 'skill', 'test', skill.folder, '--root', root, '--all'])
			expect(printed()).toContain('moved across accepted results: trigger-1 1 of 3 → 3 of 3 → now 3 of 3')
		})

		it('compares with the previous result when there is no expected one', async () => {
			// with no trigger case, a failing run saves no entry
			const skill = goodSkill({ 'evals/evals.yaml': goodEvals.replace(/trigger:[\s\S]*?outcome:/, 'outcome:') })
			const root = gitRepo()
			await test(skill.folder, fakeRun({}, false), root)
			await test(skill.folder, fakeRun({}, false), root)
			expect(existsSync(join(skill.folder, 'evals', 'expected.json'))).toBe(false)
			const second = JSON.parse(readFileSync(join(results(root), 'release-notes', 'latest.json'), 'utf8'))
			expect(second.comparedWith).toBe('previous')
		})
	})

	describe('cleanup', () => {
		const results = (root: string) => join(root, '.agents', 'skill-design', 'results')
		const gitRepo = () => {
			const root = repo()
			mkdirSync(join(root, '.git'))
			return root
		}
		const seed = (root: string, name: string, latest: string | undefined) => {
			const folder = join(results(root), name)
			mkdirSync(folder, { recursive: true })
			if (latest !== undefined) writeFileSync(join(folder, 'latest.json'), latest)
			return folder
		}

		it('keeps latest.json and the 5 most recent past results', async () => {
			const skill = goodSkill()
			const root = gitRepo()
			const folder = seed(root, 'release-notes', undefined)
			for (let day = 1; day <= 8; day++) writeFileSync(join(folder, `2026-01-0${day}T00-00-00.000Z.json`), '{}')
			await test(skill.folder, fakeRun({}), root)
			expect(readdirSync(folder).sort()).toEqual([
				'2026-01-04T00-00-00.000Z.json',
				'2026-01-05T00-00-00.000Z.json',
				'2026-01-06T00-00-00.000Z.json',
				'2026-01-07T00-00-00.000Z.json',
				'2026-01-08T00-00-00.000Z.json',
				expect.stringMatching(/\.replies\.json$/),
				'latest.json',
			])
		})

		it('records the skill folder in the saved result', async () => {
			const skill = goodSkill()
			const root = gitRepo()
			await test(skill.folder, fakeRun({}), root)
			const saved = JSON.parse(readFileSync(join(results(root), 'release-notes', 'latest.json'), 'utf8'))
			expect(saved.folder).toBe(skill.folder)
		})

		it('removes the results of a skill whose folder is gone, and keeps the others', async () => {
			const root = gitRepo()
			const live = mkdtempSync(join(tmpdir(), 'skill-live-'))
			const gone = seed(root, 'spike', JSON.stringify({ skill: 'spike', folder: join(tmpdir(), 'skill-vanished-xyz') }))
			const kept = seed(root, 'live', JSON.stringify({ skill: 'live', folder: live }))
			const old = seed(root, 'old', JSON.stringify({ skill: 'old', at: 'x' }))
			const broken = seed(root, 'broken', '{ nope')
			const empty = seed(root, 'empty', undefined)
			await test(goodSkill().folder, fakeRun({}), root)
			expect(existsSync(gone)).toBe(false)
			for (const folder of [kept, old, broken, empty]) expect(existsSync(folder)).toBe(true)
		})

		it('never removes the current skill own results', async () => {
			const skill = goodSkill()
			const root = gitRepo()
			await test(skill.folder, fakeRun({}), root)
			const latest = join(results(root), 'release-notes', 'latest.json')
			const saved = JSON.parse(readFileSync(latest, 'utf8'))
			writeFileSync(latest, JSON.stringify({ ...saved, folder: join(tmpdir(), 'skill-vanished-xyz') }))
			await test(skill.folder, fakeRun({}), root, '--all')
			expect(JSON.parse(readFileSync(latest, 'utf8')).folder).toBe(skill.folder)
		})
	})
})

describe('skill test progress (UC6)', () => {
	const gitRepo = () => {
		const root = repo()
		mkdirSync(join(root, '.git'))
		return root
	}
	const errors = () => stderr.mock.calls.map(([chunk]) => String(chunk))
	// The progress watch polls on an interval and times its heartbeat by the clock, so these tests own both (#247):
	// time moves only when a fake run pauses, and a slow runner cannot stretch a gap past the heartbeat.
	beforeEach(() => {
		vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval', 'Date'] })
	})
	afterEach(() => {
		vi.useRealTimers()
	})
	const pause = (ms: number) => vi.advanceTimersByTimeAsync(ms)

	/** Runs `run` for the first round, and a plain passing run for the later ones. */
	const firstRound = (run: PromptfooRun): PromptfooRun => {
		let rounds = 0
		return (...given) => (rounds++ ? fakeRun({}) : run)(...given)
	}
	/** What was written after the plan line, apart from the line that starts each round. */
	const runLines = () =>
		errors()
			.slice(1)
			.filter((line) => !line.startsWith('round '))
	async function testWith(folder: string, run: PromptfooRun, root: string, ...extra: string[]) {
		const app = cli({ name: 'cyber-agentkit', version: '0.0.0', description: 'x', format: 'json' }).command(
			createSkillCommand({ ...offline, runPromptfoo: run, progress: { heartbeatMs: 60, pollMs: 10 }, threads: 16 }),
		)
		return app.parse<number | undefined>([
			'node',
			'cyber-agentkit',
			'skill',
			'test',
			folder,
			'--root',
			root,
			'--format',
			'json',
			...extra,
		])
	}

	/** A fake promptfoo that reports its runs the way the provider and the hook do: start lines, then end lines. */
	function reporting(lines: object[][], between = 0): PromptfooRun {
		const inner = fakeRun({})
		return async (folder, config, output) => {
			for (const batch of lines) {
				appendFileSync(join(folder, 'progress.jsonl'), batch.map((line) => `${JSON.stringify(line)}\n`).join(''))
				if (between) await pause(between)
			}
			return inner(folder, config, output)
		}
	}
	const start = (name: string, run: number, t = Date.now(), arm = 'skill') => ({
		event: 'start',
		case: name,
		arm,
		run,
		kind: 'outcome',
		t,
	})
	const end = (name: string, run: number, outcome: string, durationMs: number, arm = 'skill', reason?: string) => ({
		event: 'end',
		case: name,
		arm,
		run,
		kind: 'outcome',
		outcome,
		durationMs,
		t: Date.now(),
		...(reason ? { reason } : {}),
	})

	describe('before the first run (R97)', () => {
		it('says how many runs it will make, counting a trigger case once and an outcome case in both arms', async () => {
			const first = errors()
			await testWith(goodSkill().folder, fakeRun({}), gitRepo())
			expect(first).toEqual([])
			expect(errors()[0]).toBe(
				'skill test: 24 runs (7 cases × 3, outcome cases with and without the skill, trigger cases with it); 7 at once\n',
			)
		})

		it('adds how long and how much the last saved result took, and leaves out what it lacks', async () => {
			const skill = goodSkill()
			const root = gitRepo()
			await testWith(skill.folder, fakeRun({}), root) // no saved result yet
			expect(errors()[0]).not.toContain('last time')
			const latest = join(root, '.agents', 'skill-design', 'results', 'release-notes', 'latest.json')
			const saved = JSON.parse(readFileSync(latest, 'utf8'))
			// the rerun reuses the outcome case's baseline (#551), so it plans 21 runs; the last result made as many
			writeFileSync(latest, JSON.stringify({ ...saved, durationMs: 14 * 60_000, cost: 8.5, totalRuns: 21 }))
			stderr.mockClear()
			await testWith(skill.folder, fakeRun({}), root, '--all', ...whole)
			expect(errors()[0]).toContain('; last time about 14 min, $8.50\n')
			// an older result has a cost and no duration
			writeFileSync(latest, JSON.stringify({ ...saved, durationMs: undefined, cost: 8.5, totalRuns: 21 }))
			stderr.mockClear()
			await testWith(skill.folder, fakeRun({}), root, '--all', ...whole)
			expect(errors()[0]).toContain('; last time about $8.50\n')
			// the last result made a different number of runs, such as a full run before a partial one
			writeFileSync(latest, JSON.stringify({ ...saved, durationMs: 14 * 60_000, cost: 8.5, totalRuns: 75 }))
			stderr.mockClear()
			await testWith(skill.folder, fakeRun({}), root, '--all', ...whole)
			expect(errors()[0]).toContain('; last time 75 runs took about 14 min, $8.50\n')
		})

		it('falls back to the expected result when nothing is saved, and saves how long the run took', async () => {
			const skill = goodSkill()
			const root = gitRepo()
			writeFileSync(
				join(skill.folder, 'evals', 'expected.json'),
				JSON.stringify({ at: '2026-01-01T00:00:00.000Z', cases: [], cost: 2, durationMs: 90_000 }),
			)
			await testWith(skill.folder, fakeRun({}), root)
			// an expected result saved before the run count was recorded: the count is unknown, never guessed
			expect(errors()[0]).toContain('; last time an unknown number of runs took about 2 min, $2.00\n')
			const saved = JSON.parse(
				readFileSync(join(root, '.agents', 'skill-design', 'results', 'release-notes', 'latest.json'), 'utf8'),
			)
			expect(saved.durationMs).toBeGreaterThanOrEqual(0)
			expect(saved.totalRuns).toBeGreaterThan(0)
		})
	})

	describe('--runs (#536)', () => {
		it('runs every case that many times, keeps the threshold share, and records the count', async () => {
			const skill = goodSkill()
			const root = gitRepo()
			const seen: { config?: Record<string, unknown> } = {}
			await test(skill.folder, fakeRun(seen, true, 5), root, '--runs', '5')
			expect((seen.config?.['evaluateOptions'] as { repeat: number } | undefined)?.repeat).toBe(5)
			const result = JSON.parse(printed())
			expect(result).toMatchObject({ runs: 5, threshold: 3, configured: { runs: 3, threshold: 2 } })
			const expected = JSON.parse(readFileSync(join(skill.folder, 'evals', 'expected.json'), 'utf8')) as {
				runs: number
				entries: Record<string, { runCount?: { runs: number } }>
			}
			expect(expected.runs).toBe(3)
			expect(Object.values(expected.entries).every((entry) => entry.runCount?.runs === 5)).toBe(true)
		})

		it('estimates the runs it chose', async () => {
			const skill = goodSkill()
			const root = gitRepo()
			await test(skill.folder, fakeRun({}), root, '--estimate', '--runs', '5', ...whole)
			expect(JSON.parse(printed())).toMatchObject({ runs: 40 })
		})

		it('refuses a count that is not a whole number of at least 1', async () => {
			const skill = goodSkill()
			const root = gitRepo()
			expect(await test(skill.folder, fakeRun({}), root, '--runs', '0')).not.toBe(0)
			expect(stderr.mock.calls.map(([chunk]) => String(chunk)).join('')).toContain('runs-invalid')
		})

		it('is refused with --resume', async () => {
			const skill = goodSkill()
			const root = gitRepo()
			expect(await test(skill.folder, fakeRun({}), root, '--resume', '--runs', '5')).not.toBe(0)
			expect(stderr.mock.calls.map(([chunk]) => String(chunk)).join('')).toContain('resume-options')
		})
	})

	describe('no threshold in the evals (#926)', () => {
		it('shows the majority of the runs as the pass mark, in the result and in the report', async () => {
			const skill = goodSkill({ 'evals/evals.yaml': `runs: 5\n${goodEvals}` })
			const root = gitRepo()
			await test(skill.folder, fakeRun({}, true, 5), root, '--accept')
			expect(JSON.parse(printed())).toMatchObject({ runs: 5, threshold: 3 })
			const expected = JSON.parse(readFileSync(join(skill.folder, 'evals', 'expected.json'), 'utf8'))
			expect(expected).toMatchObject({ runs: 5, threshold: 3 })
			expect(reportMarkdown(evalReport('release-notes', expected, { labels: {}, history: [] }))).toContain(
				'5 runs per case, passes at 3 of 5',
			)
		})
	})

	describe('--estimate (#214)', () => {
		it('makes no run and prints the runs, the estimate, and whether it is within the budget', async () => {
			const skill = goodSkill()
			const root = gitRepo()
			let ran = false
			const run: PromptfooRun = async (...args) => {
				ran = true
				return fakeRun({})(...args)
			}
			expect(await test(skill.folder, run, root, '--estimate')).toBe(0)
			expect(ran).toBe(false)
			expect(JSON.parse(printed())).toMatchObject({
				skill: 'release-notes',
				runs: 24,
				estimate: 4.32,
				basis: 'per-run-default',
				budget: { cost: 5, runs: 60, from: 'default' },
				within: true,
				line: 'Test budget: within (24 runs, $4.32; budget $5 or 60 runs; no budget configured, default used)',
			})
			expect(existsSync(join(root, '.agents', 'skill-design', 'results'))).toBe(false)
		})

		it('lists a case left with no criterion to check, and counts none of its runs (#555)', async () => {
			const skill = goodSkill({ 'evals/evals.yaml': goodEvals.replace(/rubrics:[\s\S]*$/, '') })
			const root = gitRepo()
			expect(await test(skill.folder, fakeRun({}), root, '--estimate')).toBe(0)
			const estimate = JSON.parse(printed())
			// only the six trigger cases run: 6 × 3
			expect(estimate.runs).toBe(18)
			expect(estimate.skipped).toEqual([
				{
					case: 'two-prs',
					reason: expect.stringMatching(/^it checks nothing, as no criterion it cites is tested: C1, C2/),
				},
			])
		})

		it('takes the budget from its options, and scales the last saved result', async () => {
			const skill = goodSkill()
			const root = gitRepo()
			await test(skill.folder, fakeRun({}), root)
			const latest = join(root, '.agents', 'skill-design', 'results', 'release-notes', 'latest.json')
			const saved = JSON.parse(readFileSync(latest, 'utf8'))
			writeFileSync(latest, JSON.stringify({ ...saved, cost: 3, totalRuns: 12, durationMs: 120_000 }))
			stdout.mockClear()
			await test(
				skill.folder,
				fakeRun({}),
				root,
				'--estimate',
				'--all',
				'--budget-cost',
				'5',
				'--budget-runs',
				'20',
				...whole,
			)
			// the outcome case reuses the baseline the first run recorded (#551): 21 runs, not 24
			expect(JSON.parse(printed())).toMatchObject({
				runs: 21,
				estimate: 5.25,
				basis: 'last-result',
				last: { runs: 12, cost: 3, durationMs: 120_000 },
				budget: { cost: 5, runs: 20, from: 'flags' },
				within: false,
			})
		})

		it('takes the budget skill-design.autonomy sets when no option gives one, and prints the Test budget line (#238)', async () => {
			const skill = goodSkill()
			const root = gitRepo()
			mkdirSync(join(root, '.agents', 'references'), { recursive: true })
			writeFileSync(
				join(root, '.agents', 'references', 'skill-design.autonomy.md'),
				"---\ndescription: This repository's test budget.\n---\n\n## test budget\n\n$0.01 or 1 runs\n",
			)
			await test(skill.folder, fakeRun({}), root, '--estimate', ...whole)
			expect(JSON.parse(printed())).toMatchObject({
				budget: { cost: 0.01, runs: 1, from: 'reference' },
				within: false,
				line: 'Test budget: over (24 runs, $4.32; budget $0.01 or 1 runs)',
			})
		})
	})

	describe('as each run ends (R98)', () => {
		it('prints one line per ended run with its count, case, run, arm, outcome and time, and never the reply', async () => {
			const run = reporting([
				[start('two-prs', 1), start('two-prs', 2, undefined, 'baseline')],
				[end('two-prs', 1, 'pass', 48_000), end('two-prs', 2, 'fail', 125_000, 'baseline')],
				[end('trigger-1', 3, 'not run', 300_000, 'skill', 'time limit')],
			])
			await testWith(goodSkill().folder, firstRound(run), gitRepo())
			expect(runLines()).toEqual([
				'[1/24] two-prs run 1 (with skill): pass, 48s\n',
				'[2/24] two-prs run 2 (without skill): fail, 2m05s\n',
				'[3/24] trigger-1 run 3 (with skill): not run: time limit, 5m00s\n',
			])
			expect(errors().join('')).not.toContain('"x"')
		})

		it('reports fired and not fired for a trigger run, and holds a half-written line until it is whole', async () => {
			const fired = { ...end('trigger-1', 1, 'fired', 4_000), kind: 'trigger' }
			const quiet = { ...end('trigger-4', 1, 'not fired', 3_000), kind: 'trigger' }
			const inner = fakeRun({})
			const run: PromptfooRun = async (folder, config, output) => {
				const file = join(folder, 'progress.jsonl')
				appendFileSync(file, `${JSON.stringify(fired)}\n${JSON.stringify(quiet).slice(0, 20)}`)
				await pause(60)
				appendFileSync(file, `${JSON.stringify(quiet).slice(20)}\n`)
				return inner(folder, config, output)
			}
			await testWith(goodSkill().folder, firstRound(run), gitRepo())
			expect(runLines()).toEqual([
				'[1/24] trigger-1 run 1 (with skill): fired, 4s\n',
				'[2/24] trigger-4 run 1 (with skill): not fired, 3s\n',
			])
		})

		it('asks promptfoo for the progress through the provider and an afterEach hook', async () => {
			const seen: { config?: Record<string, unknown> } = {}
			await testWith(goodSkill().folder, fakeRun(seen), gitRepo())
			const providers = seen.config?.['providers'] as { config: { progressFile?: string } }[]
			expect(providers[0]?.config.progressFile).toMatch(/skill-test-.*progress\.jsonl$/)
			expect(providers[1]?.config.progressFile).toBe(providers[0]?.config.progressFile)
			expect(seen.config?.['extensions']).toEqual(['file://./progress-hook.mjs:afterEach'])
		})
	})

	describe('when no run ends (R99)', () => {
		it('says how many runs are in progress and how long the longest has taken, every interval, until one ends', async () => {
			const old = Date.now() - 65_000
			const run = reporting([[start('two-prs', 1, old), start('two-prs', 2, Date.now() - 5_000)]])
			const inner = reporting([])
			await testWith(
				goodSkill().folder,
				firstRound(async (folder, config, output) => {
					await run(folder, config, output)
					await pause(200)
					appendFileSync(join(folder, 'progress.jsonl'), `${JSON.stringify(end('two-prs', 1, 'pass', 66_000))}\n`)
					return inner(folder, config, output)
				}),
				gitRepo(),
			)
			const lines = runLines()
			// 200 ms with no run ended, and a heartbeat every 60 ms: one at 60, 120, and 180
			expect(lines).toEqual([
				'still running: 2 runs in progress, longest 1m5s\n',
				'still running: 2 runs in progress, longest 1m5s\n',
				'still running: 2 runs in progress, longest 1m5s\n',
				'[1/24] two-prs run 1 (with skill): pass, 1m06s\n',
			])
		})

		it('stays quiet while runs keep ending', async () => {
			const lines = [
				[start('two-prs', 1)],
				[end('two-prs', 1, 'pass', 1000)],
				[start('two-prs', 2)],
				[end('two-prs', 2, 'pass', 1000)],
			]
			await testWith(goodSkill().folder, reporting(lines, 20), gitRepo())
			expect(errors().filter((line) => line.startsWith('still running'))).toEqual([])
		})
	})

	describe('where it goes (R100)', () => {
		it('leaves the result on stdout as it was, with no progress in it', async () => {
			const run = reporting([[start('two-prs', 1)], [end('two-prs', 1, 'pass', 1000)]])
			await testWith(goodSkill().folder, run, gitRepo())
			const withProgress = printed()
			stdout.mockClear()
			await testWith(goodSkill().folder, fakeRun({}), gitRepo(), '--silent')
			const without = printed()
			for (const text of [withProgress, without]) {
				expect(text).not.toContain('[1/24]')
				expect(text).not.toContain('skill test:')
				expect(JSON.parse(text)).toMatchObject({ skill: 'release-notes', runs: 3 })
			}
			expect(Object.keys(JSON.parse(withProgress)).sort()).toEqual(Object.keys(JSON.parse(without)).sort())
		})

		it('prints no progress with --silent', async () => {
			const run = reporting([[start('two-prs', 1)], [end('two-prs', 1, 'pass', 1000)]], 30)
			await testWith(goodSkill().folder, run, gitRepo(), '--silent')
			expect(errors().filter((line) => /skill test:|\[\d+\/|still running/.test(line))).toEqual([])
		})
	})
})

describe('skill test --case (R176)', () => {
	const errors = () => stderr.mock.calls.map(([chunk]) => String(chunk)).join('')
	const expectedOf = (skill: { folder: string }) =>
		JSON.parse(readFileSync(join(skill.folder, 'evals', 'expected.json'), 'utf8'))
	const gitRepo = () => {
		const root = repo()
		mkdirSync(join(root, '.git'))
		return root
	}
	const latestOf = (root: string) =>
		JSON.parse(readFileSync(join(root, '.agents', 'skill-design', 'results', 'release-notes', 'latest.json'), 'utf8'))

	it('runs only the named cases, outcome IDs or trigger-<n>, and says so in the plan and the result', async () => {
		const skill = goodSkill()
		const root = gitRepo()
		const seen: { config?: Record<string, unknown> } = {}
		expect(await test(skill.folder, fakeRun(seen), root, '--case', 'two-prs', '--case', 'trigger-2')).toBe(0)
		const tests = seen.config?.['tests'] as { description: string }[]
		expect(tests.map((item) => item.description)).toEqual(['two-prs', 'trigger-2'])
		expect(errors()).toContain('skill test: 9 runs (2 cases × 3,')
		const latest = latestOf(root)
		expect(latest.partial).toEqual({ cases: ['two-prs', 'trigger-2'] })
		expect(latest.cases.map((item: { case: string }) => item.case)).toEqual(['trigger-2', 'two-prs'])
		expect(printed()).toContain('"partial":{"cases":["two-prs","trigger-2"]}')
	})

	it('saves the entries of the named cases only, when they have none and pass (R80, R176)', async () => {
		const skill = goodSkill()
		const root = gitRepo()
		await test(skill.folder, fakeRun({}), root, '--case', 'two-prs')
		expect(Object.keys(expectedOf(skill).entries)).toEqual(['two-prs'])
		expect(JSON.parse(printed()).expectedWritten).toEqual([{ by: 'pass', cases: ['two-prs'] }])
		expect(latestOf(root).partial).toBeDefined() // still saved as latest.json
	})

	it('compares with the expected result for the named cases only', async () => {
		const skill = goodSkill()
		const root = gitRepo()
		await test(skill.folder, fakeRun({}), root) // the full pass becomes expected
		stdout.mockClear()
		await test(skill.folder, fakeRun({}, false), root, '--case', 'two-prs')
		const latest = latestOf(root)
		expect(latest.comparedWith).toBe('expected')
		expect(latest.changed).toEqual([{ case: 'two-prs', from: 'pass', to: 'fail' }])
	})

	it('is a usage error for an unknown case ID, and nothing runs', async () => {
		const skill = goodSkill()
		const run = vi.fn(fakeRun({}))
		expect(await test(skill.folder, run, gitRepo(), '--case', 'two-prs', '--case', 'nope', '--case', 'trigger-9')).toBe(
			2,
		)
		expect(run).not.toHaveBeenCalled()
		expect(errors()).toMatch(/unknown-case: no case nope, trigger-9/)
	})

	it('writes the entries of the named cases only with --accept, and leaves every other entry as it was (R181)', async () => {
		const skill = goodSkill()
		const root = gitRepo()
		await test(skill.folder, fakeRun({}), root) // every case passes and gets its entry
		const before = expectedOf(skill)
		await test(skill.folder, fakeRun({}, false), root, '--case', 'two-prs', '--accept')
		const after = expectedOf(skill)
		expect(after.entries['two-prs']).toMatchObject({ status: 'fail', at: latestOf(root).at })
		for (const id of Object.keys(before.entries).filter((id) => id !== 'two-prs'))
			expect(after.entries[id]).toEqual(before.entries[id])
		// the expected result it changed is kept in the history
		expect(readdirSync(join(skill.folder, 'evals', 'accepted'))).toHaveLength(1)
	})

	it('has skill accept write the entries of a partial result, those of its cases only', async () => {
		const skill = goodSkill()
		const root = gitRepo()
		await test(skill.folder, fakeRun({}, false), root, '--case', 'two-prs')
		expect(existsSync(join(skill.folder, 'evals', 'expected.json'))).toBe(false)
		stdout.mockClear()
		expect(await sub('accept', skill.folder, root, fakeRun({}), '--allow-failing')).toBe(0)
		expect(Object.keys(expectedOf(skill).entries)).toEqual(['two-prs'])
		expect(JSON.parse(printed()).cases).toEqual(['two-prs'])
	})

	it('computes a criterion from the entries of the cases that test it, giving the oldest date when they differ (R182)', async () => {
		const evals = goodEvals.replace(
			'rubrics:',
			'  - { id: one-pr, prompt: write the notes for one, files: files/two-prs }\nrubrics:',
		)
		const skill = goodSkill({ 'evals/evals.yaml': evals })
		const root = gitRepo()
		await test(skill.folder, fakeRun({}), root, '--case', 'one-pr')
		const first = latestOf(root).at
		await test(skill.folder, fakeRun({}), root, '--case', 'two-prs')
		const expected = readExpected(skill.folder) as TestResult
		const c1 = expected.criteria.find((item) => item.id === 'C1')
		expect(c1).toMatchObject({ status: 'pass', passed: 6, ran: 6, recorded: first })
		expect(expected.cases.find((item) => item.case === 'one-pr')?.at).toBe(first)
	})
})

describe('skill test concurrency (R103)', () => {
	const errors = () => stderr.mock.calls.map(([chunk]) => String(chunk)).join('')
	async function withThreads(threads: number, evals: string | undefined, ...extra: string[]) {
		const skill = goodSkill()
		if (evals !== undefined) writeFileSync(join(skill.folder, 'evals', 'evals.yaml'), evals)
		const seen: { config?: Record<string, unknown> } = {}
		const root = repo()
		mkdirSync(join(root, '.git'))
		const app = cli({ name: 'cyber-agentkit', version: '0.0.0', description: 'x', format: 'json' }).command(
			createSkillCommand({ ...offline, runPromptfoo: fakeRun(seen), threads }),
		)
		await app.parse([
			'node',
			'cyber-agentkit',
			'skill',
			'test',
			skill.folder,
			'--root',
			root,
			'--format',
			'json',
			...extra,
		])
		return seen.config?.['evaluateOptions'] as { maxConcurrency: number }
	}
	const base = readFileSync(join(goodSkill().folder, 'evals', 'evals.yaml'), 'utf8')

	it('runs fewer than half the hardware threads at once, and at least one, and says so in the plan line', async () => {
		expect(await withThreads(16, undefined)).toMatchObject({ maxConcurrency: 7 })
		expect(errors()).toContain('; 7 at once\n')
		for (const [threads, bound] of [
			[2, 1],
			[3, 1],
			[4, 1],
			[5, 2],
			[1, 1],
		] as const)
			expect(await withThreads(threads, undefined)).toMatchObject({ maxConcurrency: bound })
	})

	it('runs one run at a time with --sequential on promptfoo, which copies the plugin per run (#484, R198)', async () => {
		expect(await withThreads(16, undefined, '--sequential')).toMatchObject({ maxConcurrency: 1 })
		expect(errors()).toContain('; 1 at once\n')
	})

	it('lowers to the evals concurrency, and caps a larger one with a warning', async () => {
		expect(await withThreads(16, `concurrency: 2\n${base}`)).toMatchObject({ maxConcurrency: 2 })
		expect(errors()).toContain('; 2 at once\n')
		expect(errors()).not.toContain('warning')
		expect(await withThreads(16, `concurrency: 12\n${base}`)).toMatchObject({ maxConcurrency: 7 })
		expect(errors()).toMatch(/warning: .*asks for 12 runs at once; running 7/)
	})

	it('is an eval-set error when concurrency is not a positive whole number', async () => {
		const skill = goodSkill()
		writeFileSync(join(skill.folder, 'evals', 'evals.yaml'), `concurrency: 0\n${base}`)
		const run = vi.fn(fakeRun({}))
		expect(await test(skill.folder, run, repo())).toBe(1)
		expect(run).not.toHaveBeenCalled()
		expect(errors()).toMatch(/evals-invalid: .*`concurrency` is not a positive whole number/)
	})
})

describe('skill test --harness and --backend (#163)', () => {
	async function run(
		folder: string,
		root: string,
		options: { runPromptfoo?: PromptfooRun; runPluginEval?: PluginEvalRun },
		...extra: string[]
	) {
		const app = cli({ name: 'cyber-agentkit', version: '0.0.0', description: 'x', format: 'json' }).command(
			createSkillCommand({ ...offline, ...options }),
		)
		return app
			.parse<number | undefined>([
				'node',
				'cyber-agentkit',
				'skill',
				'test',
				folder,
				'--root',
				root,
				'--format',
				'json',
				...extra,
			])
			.then((code) => (typeof code === 'number' ? code : 0))
	}
	const errors = () => stderr.mock.calls.map(([chunk]) => String(chunk)).join('')

	/** A Codex config folder of the test's own, with a global AGENTS.md when given its text, and no login in a variable. */
	const codexHome = (agents?: string) => {
		const folder = mkdtempSync(join(tmpdir(), 'codex-home-'))
		if (agents !== undefined) writeFileSync(join(folder, 'AGENTS.md'), agents)
		vi.stubEnv('CODEX_HOME', folder)
		vi.stubEnv('CODEX_API_KEY', '')
		vi.stubEnv('CODEX_ACCESS_TOKEN', '')
	}
	afterEach(() => void vi.unstubAllEnvs())

	it.each([
		['says', 'Answer in haiku.', true],
		['does not say', undefined, false],
	])(
		'%s in the report and the saved result that the global AGENTS.md loaded, when there is %s (#278)',
		async (_, agents, loaded) => {
			codexHome(agents)
			const skill = goodSkill()
			await run(skill.folder, repo(), { runPromptfoo: fakeRun({}) }, '--harness', 'codex')
			const file = join(fakeHome, '.agents', 'skill-design', 'results', 'release-notes', 'latest.json')
			const saved = JSON.parse(readFileSync(file, 'utf8'))
			if (loaded) expect(saved.leaks).toContain('global AGENTS.md')
			else expect(saved).not.toHaveProperty('leaks')
			expect(errors().includes('global AGENTS.md')).toBe(loaded)
		},
	)

	it('drives Codex through its CLI with the isolation its harness definition declares, and warns what still reaches a run', async () => {
		const seen: { config?: Record<string, unknown> } = {}
		codexHome('Answer in haiku.')
		expect(
			await run(goodSkill().folder, repo(), { runPromptfoo: fakeRun(seen) }, '--harness', 'codex', '--model', 'm'),
		).toBe(0)
		const providers = seen.config?.['providers'] as { config: Record<string, any> }[]
		expect(providers[0]?.config).toMatchObject({
			harness: 'codex',
			isolation: { projectSkills: '.agents/skills', login: { store: 'config-dir' } },
			command: { executable: 'codex', args: expect.arrayContaining(['exec', '--model', 'm', '--ignore-user-config']) },
		})
		expect(errors()).toContain('warning: each codex run still reads the global AGENTS.md')
		expect(errors()).toContain('warning: skill test does not contain codex runs')
	})

	it("warns that Codex keeps no record of a slash command it expands, naming each trigger case typed as the skill's (#437)", async () => {
		const seen: { config?: Record<string, unknown> } = {}
		const evals = goodEvals.replace('write release notes, expect: fire', "'/release-notes', expect: fire")
		await run(
			goodSkill({ 'evals/evals.yaml': evals }).folder,
			repo(),
			{ runPromptfoo: fakeRun(seen) },
			'--harness',
			'codex',
		)
		expect(errors()).toMatch(/warning: codex keeps no record of a slash command it expands, .*: trigger-1/)
	})

	it('gives no slash-command warning on Claude Code, which records the expansion (#437)', async () => {
		const seen: { config?: Record<string, unknown> } = {}
		const evals = goodEvals.replace('write release notes, expect: fire', "'/release-notes', expect: fire")
		await run(goodSkill({ 'evals/evals.yaml': evals }).folder, repo(), { runPromptfoo: fakeRun(seen) })
		expect(errors()).not.toContain('keeps no record of a slash command')
	})

	it('passes Claude Code its isolation by default, with no command', async () => {
		const seen: { config?: Record<string, unknown> } = {}
		await run(goodSkill().folder, repo(), { runPromptfoo: fakeRun(seen) })
		const providers = seen.config?.['providers'] as { config: Record<string, any> }[]
		expect(providers[0]?.config).toMatchObject({
			harness: 'claude-code',
			isolation: { projectSkills: '.claude/skills' },
		})
		expect(providers[0]?.config['command']).toBeUndefined()
		expect(errors()).not.toContain('does not contain')
	})

	it('is a usage error for a harness it cannot drive or does not know, and nothing runs', async () => {
		let ran = false
		const never: PromptfooRun = async () => {
			ran = true
			return { problem: 'x' }
		}
		expect(await run(goodSkill().folder, repo(), { runPromptfoo: never }, '--harness', 'gemini-cli')).toBe(2)
		expect(errors()).toContain('error: unsupported-harness: skill test cannot drive gemini-cli')
		expect(await run(goodSkill().folder, repo(), { runPromptfoo: never }, '--harness', 'nope')).toBe(2)
		expect(errors()).toContain('error: unknown-harness: no harness nope')
		expect(ran).toBe(false)
	})

	it('runs on claude plugin eval with --backend plugin-eval and saves the same result shape', async () => {
		const calls: string[][] = []
		const pluginEval: PluginEvalRun = async (args) => {
			calls.push(args)
			return { output: { schemaVersion: 1, cases: [] } }
		}
		const root = repo()
		// it ran no case, so the test fails (#322), but it still saves the result
		expect(await run(goodSkill().folder, root, { runPluginEval: pluginEval }, '--backend', 'plugin-eval')).toBe(1)
		// one call for the outcome round, and one for each of the two rounds of trigger cases
		expect(calls.length).toBe(3)
		const saved = JSON.parse(printed())
		expect(saved).toMatchObject({ version: 1, skill: 'release-notes', baseline: 'without the skill' })
		expect(saved.cases.map((c: { status: string }) => c.status)).toContain('not-run')
		expect(errors()).toContain('warning: claude plugin eval runs each case itself, so skill test does not contain it')
	})

	it('refuses the plugin-eval backend with another harness, and an unknown backend', async () => {
		expect(await run(goodSkill().folder, repo(), {}, '--backend', 'plugin-eval', '--harness', 'codex')).toBe(2)
		expect(errors()).toContain('error: unsupported-harness: the plugin-eval backend drives claude-code only, not codex')
		expect(await run(goodSkill().folder, repo(), {}, '--backend', 'inspect')).toBe(2)
		expect(errors()).toContain('error: unknown-backend: no backend inspect')
	})
})

describe('skill test scripts from outside the repository (R158)', () => {
	const scripted = () =>
		goodSkill({
			'evals/evals.yaml': `${goodEvals.replace(
				'  - { id: two-prs, prompt: write the notes, files: files/two-prs }',
				'  - { id: two-prs, prompt: write the notes, files: files/two-prs, setup: setup/two-prs.sh }\n  - { id: plain, prompt: write the notes again, files: files/two-prs }',
			)}`.replace(
				'    - not-regex: "Merge (pull request|branch)"',
				'    - not-regex: "Merge (pull request|branch)"\n    - script: test -f NOTES.md',
			),
			'evals/setup/two-prs.sh': 'git checkout -q -b release\n',
		})
	const said = () => stderr.mock.calls.map(([chunk]) => String(chunk)).join('')

	it('lists the scripts of a skill outside the repository and runs no case that needs one', async () => {
		const skill = scripted()
		const seen: { config?: Record<string, unknown> } = {}
		await test(skill.folder, fakeRun(seen), repo())
		expect(said()).toContain('warning: untrusted-scripts:')
		expect(said()).toContain(`case two-prs: setup script ${join(skill.folder, 'evals', 'setup', 'two-prs.sh')}`)
		expect(said()).toContain('case two-prs: script check `test -f NOTES.md`')
		expect(said()).toContain('case plain: script check `test -f NOTES.md`')
		const tests = seen.config?.['tests'] as { description: string }[]
		expect(tests.map((item) => item.description)).not.toContain('two-prs')
		expect(tests.map((item) => item.description)).not.toContain('plain')
		const report = JSON.parse(printed())
		expect(report.notRun).toContainEqual({
			case: 'two-prs',
			reason: 'it runs a script from outside this repository; read it, then pass --trust-scripts',
			kind: 'skipped',
		})
	})

	it('runs them with --trust-scripts, and still lists them', async () => {
		const skill = scripted()
		const seen: { config?: Record<string, unknown> } = {}
		await test(skill.folder, fakeRun(seen), repo(), '--trust-scripts', ...whole)
		expect(said()).toContain('running its scripts, as --trust-scripts asks')
		const tests = seen.config?.['tests'] as { description: string; vars: Record<string, string> }[]
		expect(tests.find((item) => item.description === 'two-prs')?.vars['setup']).toBe(
			join(skill.folder, 'evals', 'setup', 'two-prs.sh'),
		)
	})

	it('runs the scripts of a skill inside the repository without asking', async () => {
		const skill = scripted()
		const seen: { config?: Record<string, unknown> } = {}
		await test(skill.folder, fakeRun(seen), join(skill.folder, '..', '..'), ...whole)
		expect(said()).not.toContain('untrusted-scripts')
		const tests = seen.config?.['tests'] as { description: string }[]
		expect(tests.map((item) => item.description)).toContain('two-prs')
	})
})

describe('skill test model (R161)', () => {
	const errors = () => stderr.mock.calls.map(([chunk]) => String(chunk)).join('')
	const latest = () =>
		JSON.parse(
			readFileSync(join(fakeHome, '.agents', 'skill-design', 'results', 'release-notes', 'latest.json'), 'utf8'),
		) as TestResult
	type Seen = { config?: Record<string, unknown> }
	const providers = (seen: Seen) => seen.config?.['providers'] as { config: Record<string, any> }[]
	const tests = (seen: Seen) => seen.config?.['tests'] as { description: string; vars: Record<string, string> }[]
	const ownModels = goodEvals
		.replace(
			'{ prompt: write release notes, expect: fire }',
			'{ prompt: write release notes, expect: fire, model: low }',
		)
		.replace(
			'{ id: two-prs, prompt: write the notes, files: files/two-prs }',
			'{ id: two-prs, prompt: write the notes, files: files/two-prs, model: claude-opus-5-5 }',
		)

	it("runs each case on the harness's mid-tier model when no model is named, and records it", async () => {
		const seen: Seen = {}
		expect(await test(goodSkill().folder, fakeRun(seen), repo())).toBe(0)
		expect(providers(seen).map((p) => p.config.inner.model)).toEqual(['sonnet', 'sonnet'])
		expect(tests(seen).every((item) => item.vars['model'] === undefined)).toBe(true)
		expect(latest().model).toBe('mid')
		expect(latest().cases.every((item) => item.model === undefined)).toBe(true)
	})

	it('takes a tier or a model ID named with --model for the whole run', async () => {
		const tier: Seen = {}
		await test(goodSkill().folder, fakeRun(tier), repo(), '--model', 'top')
		expect(providers(tier)[0]?.config.inner.model).toBe('opus')
		expect(latest().model).toBe('top')
		const id: Seen = {}
		await test(goodSkill().folder, fakeRun(id), repo(), '--model', 'claude-haiku-5-5')
		expect(providers(id)[0]?.config.inner.model).toBe('claude-haiku-5-5')
		expect(latest().model).toBe('claude-haiku-5-5')
	})

	it('runs a case that names its own model or tier on it, over --model, and the result names it', async () => {
		const seen: Seen = {}
		await test(goodSkill({ 'evals/evals.yaml': ownModels }).folder, fakeRun(seen), repo(), '--model', 'mid')
		const vars = Object.fromEntries(tests(seen).map((item) => [item.description, item.vars['model']]))
		expect(vars).toMatchObject({ 'trigger-1': 'haiku', 'trigger-2': undefined, 'two-prs': 'claude-opus-5-5' })
		expect(providers(seen)[0]?.config.inner.model).toBe('sonnet')
		const cases = Object.fromEntries(latest().cases.map((item) => [item.case, item.model]))
		expect(cases).toMatchObject({ 'trigger-1': 'low', 'trigger-2': undefined, 'two-prs': 'claude-opus-5-5' })
	})

	it('still runs the old tier word small as low, for --model, --judge, and a case, and warns for each (civitas 0014)', async () => {
		const seen: Seen = {}
		const skill = goodSkill({ 'evals/evals.yaml': ownModels.replace('model: low', 'model: small') })
		expect(await test(skill.folder, fakeRun(seen), repo(), '--model', 'small', '--judge', 'small')).toBe(0)
		expect(providers(seen)[0]?.config.inner.model).toBe('haiku')
		expect(tests(seen).find((item) => item.description === 'trigger-1')?.vars['model']).toBe('haiku')
		for (const where of ['--model', '--judge', 'case trigger-1'])
			expect(errors()).toContain(
				`warning: deprecated-tier: ${where} names the tier small, which is now low; small stops working in a later release, so name low`,
			)
	})

	const judgeEvals = () =>
		goodEvals.replace('    - contains: "## Release notes"', '    - judge: Pass when it has notes.')
	const judgeOf = (seen: Seen) =>
		tests(seen)
			.flatMap((item) => (item as unknown as { assert: { type: string; provider?: any }[] }).assert)
			.find((check) => check.type === 'llm-rubric')

	it("judges with Claude Code's mid-tier model when no judge is named, and the result names it (#357)", async () => {
		const seen: Seen = {}
		await test(goodSkill({ 'evals/evals.yaml': judgeEvals() }).folder, fakeRun(seen), repo())
		expect(judgeOf(seen)?.provider.config.model).toBe('sonnet')
		expect(latest().judge).toBe('mid')
		expect(latest().model).toBe('mid')
		expect(errors()).toContain(
			'warning: same-family-judge: the judge (sonnet) is of the Claude family, as the runs (sonnet) are',
		)
	})

	it('records a family alias named with --model or --judge as the portable tier (#646)', async () => {
		const seen: Seen = {}
		await test(
			goodSkill({ 'evals/evals.yaml': judgeEvals() }).folder,
			fakeRun(seen),
			repo(),
			'--model',
			'sonnet',
			'--judge',
			'opus',
		)
		expect(providers(seen)[0]?.config.inner.model).toBe('sonnet')
		expect(judgeOf(seen)?.provider.config.model).toBe('opus')
		expect(latest().model).toBe('mid')
		expect(latest().judge).toBe('top')
	})

	describe('judge agreement with labeled replies (#495)', () => {
		const labels = `C1:
  - { id: lists-once, reply: "one change, once", label: pass }
  - { id: lists-twice, reply: "one change, twice", label: fail, note: the same change listed twice }
  - { id: lists-all, reply: "every change", label: pass }
  - { id: lists-none, reply: "nothing", label: fail }
`
		/** The run, with a judge that passes every labeled reply unless `failing` names it. */
		const withLabels =
			(seen: Seen, failing: string[] = []): PromptfooRun =>
			async (folder, config, output) => {
				if (config !== 'labels.yaml') return fakeRun(seen)(folder, config, output)
				const parsed: Record<string, unknown> = parse(readFileSync(join(folder, config), 'utf8'))
				seen.config = parsed
				const tests = parsed['tests'] as { description: string }[]
				return {
					output: {
						results: {
							results: tests.map((item) => ({
								testCase: { description: item.description },
								success: !failing.some((id) => item.description.endsWith(id)),
							})),
						},
					},
				}
			}
		const skillWith = (rubric = 'Pass when it has notes.') =>
			goodSkill({
				'evals/evals.yaml': goodEvals.replace('    - contains: "## Release notes"', `    - judge: ${rubric}`),
				'evals/labels.yaml': labels,
			})

		it('grades the labeled replies with the same judge and rubric and reports the agreement', async () => {
			const seen: Seen = {}
			await test(skillWith().folder, withLabels(seen, ['lists-none']), repo())
			const tests = (
				seen.config as { tests: { assert: { value: string; provider: { config: { model: string } } }[] }[] }
			).tests
			expect(tests).toHaveLength(4)
			expect(tests[0]?.assert[0]).toMatchObject({ value: 'Pass when it has notes.' })
			expect(tests[0]?.assert[0]?.provider.config.model).toBe('sonnet')
			const agreement = (JSON.parse(printed()) as TestResult).agreement?.['C1']
			expect(agreement).toMatchObject({ labeled: 4, agreed: 3, rate: 0.75, low: true, judge: 'sonnet' })
			expect(agreement?.disagreements).toEqual([{ label: 'lists-twice', person: 'fail', judge: 'pass' }])
		})

		it('shows how verdicts moved when the rubric changes', async () => {
			const root = repo()
			await test(skillWith().folder, withLabels({}, ['lists-twice', 'lists-none']), root)
			stdout.mockClear()
			await test(skillWith('Pass when each change is listed once.').folder, withLabels({}, ['lists-twice']), root)
			expect((JSON.parse(printed()) as TestResult).agreement?.['C1']?.moved).toEqual({
				labels: [{ label: 'lists-none', from: 'fail', to: 'pass' }],
				rubricChanged: true,
				judgeChanged: false,
			})
		})

		it('grades nothing without a judge or without labels', async () => {
			const seen: Seen = {}
			await test(skillWith().folder, withLabels(seen), repo(), '--no-judge')
			expect(seen.config?.['description']).not.toMatch(/labels/)
			expect(printed()).not.toContain('"agreement"')
		})
	})

	it('judges on the harness the runs drive, on its own default when its tiers are not known, and says so (#357)', async () => {
		const seen: Seen = {}
		await test(goodSkill({ 'evals/evals.yaml': judgeEvals() }).folder, fakeRun(seen), repo(), '--harness', 'codex')
		const judge = judgeOf(seen)?.provider
		expect(judge.id).toMatch(/^file:\/\/.*provider\.mjs$/)
		expect(judge.config).toMatchObject({ judge: true, harness: 'codex' })
		expect(judge.config.model).toBeUndefined()
		expect(errors()).toContain('warning: harness-default-judge: codex has no known mid-tier model')
		expect(latest().judge).toBe('default')
		const named: Seen = {}
		await test(
			goodSkill({ 'evals/evals.yaml': judgeEvals() }).folder,
			fakeRun(named),
			repo(),
			'--harness',
			'codex',
			'--judge',
			'gpt-x',
		)
		expect(judgeOf(named)?.provider.config.model).toBe('gpt-x')
	})

	it('takes a tier for --judge (#357)', async () => {
		const seen: Seen = {}
		await test(goodSkill({ 'evals/evals.yaml': judgeEvals() }).folder, fakeRun(seen), repo(), '--judge', 'top')
		expect(judgeOf(seen)?.provider.config.model).toBe('opus')
		expect(latest().judge).toBe('top')
	})

	it('reports the criteria a judge would grade as not tested with --no-judge (#357)', async () => {
		const seen: Seen = {}
		await test(goodSkill({ 'evals/evals.yaml': judgeEvals() }).folder, fakeRun(seen), repo(), '--no-judge')
		expect(judgeOf(seen)).toBeUndefined()
		expect(latest().judge).toBeUndefined()
		expect(latest().criteria.filter((item) => item.status === 'not-tested')).toContainEqual(
			expect.objectContaining({ reason: 'it needs a judge, and the test ran with --no-judge' }),
		)
	})

	it('refuses --judge with --no-judge (#357)', async () => {
		expect(await test(goodSkill().folder, fakeRun({}), repo(), '--judge', 'opus', '--no-judge')).toBe(2)
		expect(errors()).toContain('error: judge-conflict:')
	})

	it('names no judge when no case that runs has a judge check (#357)', async () => {
		await test(goodSkill().folder, fakeRun({}), repo())
		expect(latest().judge).toBeUndefined()
	})

	it('leaves the judge on --judge', async () => {
		const evals = goodEvals.replace('    - contains: "## Release notes"', '    - judge: Pass when it has notes.')
		const seen: Seen = {}
		await test(goodSkill({ 'evals/evals.yaml': evals }).folder, fakeRun(seen), repo(), '--judge', 'opus')
		const judged = tests(seen)
			.flatMap((item) => (item as unknown as { assert: { type: string; provider?: any }[] }).assert)
			.find((check) => check.type === 'llm-rubric')
		expect(judged?.provider.config.model).toBe('opus')
		expect(providers(seen)[0]?.config.inner.model).toBe('sonnet')
		expect(latest().judge).toBe('top')
	})

	it('runs Codex on its own default when no model is named, since its tiers are not known, and says so', async () => {
		const seen: Seen = {}
		expect(await test(goodSkill().folder, fakeRun(seen), repo(), '--harness', 'codex')).toBe(0)
		expect(providers(seen)[0]?.config.command.args).not.toContain('--model')
		expect(providers(seen)[0]?.config.command.modelFlag).toBe('--model')
		expect(errors()).toContain('warning: harness-default-model: codex has no known mid-tier model')
		expect(latest().model).toBe('default')
	})

	it('refuses a tier the harness does not map, for the run or a case, before any run', async () => {
		const seen: Seen = {}
		expect(await test(goodSkill().folder, fakeRun(seen), repo(), '--harness', 'codex', '--model', 'top')).not.toBe(0)
		expect(errors()).toContain('error: unknown-tier: codex has no known top-tier model')
		stderr.mockClear()
		const skill = goodSkill({ 'evals/evals.yaml': ownModels })
		expect(await test(skill.folder, fakeRun(seen), repo(), '--harness', 'codex', '--model', 'gpt-x')).not.toBe(0)
		expect(errors()).toContain('error: unknown-tier: case trigger-1: codex has no known low-tier model')
		expect(seen.config).toBeUndefined()
	})

	it('prints the model, each case on its own, and warns when the compared result ran on another model', async () => {
		const text = async (...extra: string[]) => {
			stdout.mockClear()
			const app = cli({ name: 'cyber-agentkit', version: '0.0.0', description: 'x', format: 'text' }).command(
				createSkillCommand({ ...offline, runPromptfoo: fakeRun({}) }),
			)
			await app.parse(['node', 'cyber-agentkit', 'skill', 'test', skill.folder, '--root', root, ...extra])
			return printed()
		}
		const skill = goodSkill({ 'evals/evals.yaml': ownModels })
		const root = repo()
		const first = await text()
		// The fake runs report no model they ran on, so the model is recorded by the name passed (#567).
		expect(first).toMatch(
			/^release-notes: 3 runs per case, threshold 2, baseline without the skill, model mid \(recorded by the name passed: the harness reported no model the runs ran on\)$/m,
		)
		expect(first).toContain('model trigger-1: low\nmodel two-prs: claude-opus-5-5\n')
		expect(first).toMatch(/^score /m)
		expect(first).toMatch(/^category acceptance /m)
		expect(first).toMatch(/^category trigger /m)
		expect(first).not.toContain('model changed')
		const second = await text('--model', 'top', '--all')
		expect(second).toContain(
			'warning: model changed since expected: mid → top for trigger-2, trigger-3, trigger-4, trigger-5, trigger-6',
		)
		const third = await text('--model', 'top', '--all')
		// the cases that passed on top got an entry of their own there, which the next run on top is compared with (#575)
		expect(third).not.toContain('model changed')
		expect(third).toMatch(/^score on top \(this run\): 1, 5 of 5 cases pass/m)
		expect(third).toMatch(/^score on mid: 1, 5 of 5 cases pass/m)
		acceptLatest(skill.folder)
		expect(await text('--model', 'top', '--all')).not.toContain('model changed')
	})
})

/** Accepts the last saved result of the release-notes skill as its expected result. */
function acceptLatest(skillFolder: string): void {
	const saved = JSON.parse(
		readFileSync(join(fakeHome, '.agents', 'skill-design', 'results', 'release-notes', 'latest.json'), 'utf8'),
	) as TestResult
	acceptResult(saved, skillFolder)
}

describe('skill test and the usage limit (R162, R163)', () => {
	const limitText = "You've hit your 5-hour limit · resets 4:40am (America/Los_Angeles)"
	const gitRepo = () => {
		const root = repo()
		mkdirSync(join(root, '.git'))
		return root
	}
	const latestOf = (root: string): TestResult =>
		JSON.parse(readFileSync(join(root, '.agents', 'skill-design', 'results', 'release-notes', 'latest.json'), 'utf8'))
	/** The fake promptfoo, with every third run in each arm ended by the usage limit, the first of them started. */
	const limited =
		(seen: { config?: Record<string, unknown> } = {}): PromptfooRun =>
		async (folder, config, out) => {
			const ran = await fakeRun(seen)(folder, config, out)
			if (!('output' in ran)) return ran
			let first = true
			// a trigger case runs with the skill only: the provider skips its baseline before anything else
			for (const item of (ran.output as { results: { results: Record<string, any>[] } }).results.results)
				if (String(item['testCase'].description).startsWith('trigger') && item['provider'].label === 'baseline')
					item['response'].metadata.skipped = true
				else if (item['repeatIndex'] === 2) {
					item['response'].error = first
						? `Claude Code returned an error result: ${limitText}`
						: `limit reached: ${limitText}`
					item['response'].metadata.limitReached = {
						text: limitText,
						resets: '4:40am (America/Los_Angeles)',
						started: first,
					}
					first = false
				}
			return ran
		}
	/** The fake promptfoo for a resume: one row per test and arm it names, each passing, with the run it stands for. */
	const resuming =
		(seen: { config?: Record<string, unknown> }): PromptfooRun =>
		async (folder, config) => {
			const parsed: Record<string, unknown> = parse(readFileSync(join(folder, config), 'utf8'))
			seen.config = everyRound(seen.config, parsed)
			const tests = parsed['tests'] as { description: string; vars: Record<string, string> }[]
			const results = tests.flatMap((test) =>
				(JSON.parse(test.vars['__arms'] ?? '[]') as string[]).map((arm) => {
					const ids = Object.keys(JSON.parse(test.vars['rubrics'] ?? '{}'))
					return {
						provider: { label: arm === 'skill' ? 'with-skill' : 'baseline' },
						testCase: { description: test.description, vars: test.vars },
						repeatIndex: 0,
						response: {
							output: 'x',
							metadata: {
								fired: !/commit|review|summarize/i.test(test.vars['prompt'] ?? ''),
								checks: Object.fromEntries(ids.map((id) => [id, { pass: true }])),
							},
						},
						gradingResult: { componentResults: ids.map((metric) => ({ pass: true, assertion: { metric } })) },
					}
				}),
			)
			return { output: { results: { results } } }
		}

	it('passes the provider the usage-limit messages and a file to stop the runs after one', async () => {
		const seen: { config?: Record<string, unknown> } = {}
		await test(goodSkill().folder, fakeRun(seen), gitRepo())
		const providers = (seen.config?.['providers'] ?? []) as { config: Record<string, unknown> }[]
		const config = providers[0]?.config
		expect(config?.['usageLimits']).toEqual([expect.objectContaining({ id: 'claude-code-usage-limit' })])
		expect(String(config?.['limitFile'])).toMatch(/usage-limit\.json$/)
	})

	it('saves an incomplete result with the runs left, gives no case with a run at the limit an entry, and exits 1', async () => {
		const skill = goodSkill()
		const root = gitRepo()
		expect(await test(skill.folder, limited(), root, '--accept')).toBe(1)
		expect(existsSync(join(skill.folder, 'evals', 'expected.json'))).toBe(false)
		const latest = latestOf(root)
		expect(latest.incomplete).toMatchObject({
			reason: 'limit reached',
			text: limitText,
			resets: '4:40am (America/Los_Angeles)',
			options: { harness: 'claude-code', backend: 'promptfoo' },
		})
		// the first round's outcome case: one run left in each arm; no later round started, so all 18 trigger runs are left
		expect(latest.incomplete?.left).toHaveLength(20)
		expect(latest.incomplete?.runs).toMatch(/\.runs\.json$/)
		expect(latest).not.toHaveProperty('expectedWritten')
		expect(await sub('accept', skill.folder, root)).toBe(1)
		expect(stderr.mock.calls.join('')).toContain('error: nothing-finished:')
		expect(existsSync(join(skill.folder, 'evals', 'expected.json'))).toBe(false)
	})

	it('accepts the cases an incomplete result finished, and none with a run at the limit (R162)', async () => {
		const skill = goodSkill()
		const root = gitRepo()
		// only a case of the last round reaches the limit
		const lastLimited: PromptfooRun = async (folder, config, out) => {
			const ran = await fakeRun({})(folder, config, out)
			if (!('output' in ran)) return ran
			for (const item of (ran.output as { results: { results: Record<string, any>[] } }).results.results)
				if (item['testCase'].description === 'trigger-5' && item['repeatIndex'] === 2) {
					item['response'].error = `limit reached: ${limitText}`
					item['response'].metadata.limitReached = { text: limitText, started: false }
				}
			return ran
		}
		await test(skill.folder, lastLimited, root, '--accept')
		const entries = Object.keys(JSON.parse(readFileSync(join(skill.folder, 'evals', 'expected.json'), 'utf8')).entries)
		expect(entries.sort()).toEqual(['trigger-1', 'trigger-2', 'trigger-3', 'trigger-4', 'trigger-6', 'two-prs'])
	})

	it('says at the top of the text report that the limit was reached, when it resets, and which runs are left', async () => {
		const root = gitRepo()
		const app = cli({ name: 'cyber-agentkit', version: '0.0.0', description: 'x', format: 'text' }).command(
			createSkillCommand({ ...offline, runPromptfoo: limited() }),
		)
		await app.parse(['node', 'cyber-agentkit', 'skill', 'test', goodSkill().folder, '--root', root])
		const lines = printed().split('\n')
		expect(lines[1]).toMatch(
			/^warning: incomplete: the usage limit was reached \(You've hit your 5-hour limit .*\); 20 runs are left and count toward no pass rate: .*two-prs \(with skill, run 3\), two-prs \(without skill, run 3\)/,
		)
		expect(printed()).toContain(
			'incomplete: a case with a run at the limit gets no expected entry; run `skill test --resume`',
		)
	})

	it('resumes only the runs left, with the options the run had, and merges them into one complete result', async () => {
		const skill = goodSkill()
		const root = gitRepo()
		await test(skill.folder, limited(), root)
		const stopped = latestOf(root)
		const seen: { config?: Record<string, unknown> } = {}
		expect(await test(skill.folder, resuming(seen), root, '--resume')).toBe(0)
		const tests = seen.config?.['tests'] as { description: string; vars: Record<string, string> }[]
		expect(tests.map((item) => [item.description, item.vars['__run'], item.vars['__arms']])).toContainEqual([
			'two-prs',
			'3',
			'["skill","baseline"]',
		])
		// one for the outcome case's third run, and three for each of the six trigger cases
		expect(tests).toHaveLength(19)
		expect(seen.config?.['evaluateOptions']).toMatchObject({ repeat: 1 })
		const merged = latestOf(root)
		expect(merged).not.toHaveProperty('incomplete')
		expect(merged.resumedFrom).toBe(stopped.at)
		expect(merged.cases.find((item) => item.case === 'two-prs')).toMatchObject({ status: 'pass', passed: 3, ran: 3 })
		expect(merged.criteria.every((item) => item.status !== 'fail')).toBe(true)
		// the first full pass is saved as expected, as an unbroken run would be
		expect(existsSync(join(skill.folder, 'evals', 'expected.json'))).toBe(true)
		const replies = JSON.parse(
			readFileSync(join(root, '.agents', 'skill-design', 'results', 'release-notes', merged.replies as string), 'utf8'),
		) as { case: string; arm: string; run: number; outcome: string }[]
		expect(
			replies
				.filter((item) => item.case === 'two-prs' && item.arm === 'with-skill')
				.map((item) => item.run)
				.sort(),
		).toEqual([1, 2, 3])
		expect(replies.some((item) => item.outcome === 'limit reached')).toBe(false)
		// the runs file is kept only while a resume can need it
		expect(
			readdirSync(join(root, '.agents', 'skill-design', 'results', 'release-notes')).some((name) =>
				name.endsWith('.runs.json'),
			),
		).toBe(false)
	})

	it('refuses a resume when the last result is complete, and runs nothing', async () => {
		const skill = goodSkill()
		const root = gitRepo()
		await test(skill.folder, fakeRun({}), root)
		const run = vi.fn(fakeRun({}))
		expect(await test(skill.folder, run, root, '--resume')).toBe(1)
		expect(stderr.mock.calls.join('')).toContain('error: nothing-to-resume:')
		expect(run).not.toHaveBeenCalled()
	})

	it('refuses a resume when the skill changed since, and runs nothing', async () => {
		const skill = goodSkill()
		const root = gitRepo()
		await test(skill.folder, limited(), root)
		appendFileSync(join(skill.folder, 'SKILL.md'), '\nA new line.\n')
		const run = vi.fn(fakeRun({}))
		expect(await test(skill.folder, run, root, '--resume')).toBe(1)
		expect(stderr.mock.calls.join('')).toContain('error: resume-changed:')
		expect(run).not.toHaveBeenCalled()
	})

	it('resumes after its own stop saved the expected entry of an outcome case it finished (#620)', async () => {
		const skill = goodSkill({
			'evals/evals.yaml': goodEvals.replace(
				'rubrics:',
				'  - { id: second, prompt: write more notes, files: files/two-prs }\nrubrics:',
			),
		})
		const root = gitRepo()
		// only the second outcome case reaches the limit; two-prs finishes and gets its entry, baseline included
		const secondLimited: PromptfooRun = async (folder, config, out) => {
			const ran = await fakeRun({})(folder, config, out)
			if (!('output' in ran)) return ran
			for (const item of (ran.output as { results: { results: Record<string, any>[] } }).results.results)
				if (item['testCase'].description === 'second' && item['repeatIndex'] === 2) {
					item['response'].error = `limit reached: ${limitText}`
					item['response'].metadata.limitReached = { text: limitText, started: false }
				}
			return ran
		}
		await test(skill.folder, secondLimited, root, ...whole)
		const stopped = latestOf(root)
		expect(stopped.incomplete).toBeDefined()
		expect(
			Object.keys(JSON.parse(readFileSync(join(skill.folder, 'evals', 'expected.json'), 'utf8')).entries),
		).toContain('two-prs')
		const seen: { config?: Record<string, unknown> } = {}
		expect(await test(skill.folder, resuming(seen), root, '--resume')).toBe(0)
		expect(stderr.mock.calls.join('')).not.toContain('resume-changed')
		const merged = latestOf(root)
		expect(merged.resumedFrom).toBe(stopped.at)
		expect(merged.cases.find((item) => item.case === 'two-prs')).toMatchObject({ passed: 3, ran: 3 })
		expect(merged.cases.find((item) => item.case === 'second')).toMatchObject({ passed: 3, ran: 3 })
		// the finished case's baseline runs are counted once, not again from its own fresh entry
		expect(merged.criteria.find((item) => item.id === 'C1')?.baseline?.ran).toBe(6)
	})

	it('refuses options a resume takes from the result it resumes', async () => {
		const skill = goodSkill()
		const root = gitRepo()
		await test(skill.folder, limited(), root)
		expect(await test(skill.folder, fakeRun({}), root, '--resume', '--model', 'x')).toBe(2)
		expect(stderr.mock.calls.join('')).toContain('error: resume-options:')
	})
})

describe('skill case try (#290)', () => {
	const setupSkill = () =>
		goodSkill({
			'evals/evals.yaml':
				'outcome:\n  - { id: two-prs, prompt: write the notes, files: files/two-prs, setup: setup/two-prs.sh }\n  - { id: plain, prompt: x, files: files/two-prs }\n',
			'evals/setup/two-prs.sh': '#!/bin/sh\necho hi\n',
		})
	/** A fake promptfoo that answers the setup-only run as the provider does, and keeps the config it was given. */
	const tryRun =
		(seen: { config?: Record<string, any> }, tried: Record<string, unknown>, error?: string): PromptfooRun =>
		async (folder, config) => {
			seen.config = parse(readFileSync(join(folder, config), 'utf8'))
			return { output: { results: { results: [{ response: { ...(error ? { error } : {}), metadata: { tried } } }] } } }
		}
	const tryIt = (run: PromptfooRun, folder: string, kase: string, ...extra: string[]) =>
		cli({ name: 'cyber-agentkit', version: '0.0.0', description: 'x', format: 'json' })
			.command(createSkillCommand({ ...offline, runPromptfoo: run }))
			.parse<number | undefined>(['node', 'cyber-agentkit', 'skill', 'case', 'try', folder, kase, ...extra])
			.then((code) => (typeof code === 'number' ? code : 0))

	it('runs only the setup, with one arm, no assertion, and a keep folder under the results path', async () => {
		const skill = setupSkill()
		const seen: { config?: Record<string, any> } = {}
		const code = await tryIt(
			tryRun(seen, { status: '?? a.txt\n', said: 'hi', failed: false }),
			skill.folder,
			'two-prs',
			'--root',
			join(skill.folder, '..'),
			'--format',
			'json',
		)
		expect(code).toBe(0)
		expect(seen.config?.['providers']).toHaveLength(1)
		const keep = seen.config?.['providers'][0].config.keep as string
		expect(keep).toBe(join(fakeHome, '.agents', 'skill-design', 'results', 'release-notes', 'try', 'two-prs'))
		expect(seen.config?.['tests']).toEqual([expect.objectContaining({ assert: [] })])
		expect(seen.config?.['tests'][0].vars.setup).toBe(join(skill.folder, 'evals', 'setup', 'two-prs.sh'))
		expect(existsSync(join(fakeHome, '.agents', 'skill-design', 'results', '.gitignore'))).toBe(true)
		expect(JSON.parse(printed())).toMatchObject({
			case: 'two-prs',
			status: '?? a.txt\n',
			folder: join(keep, 'folder'),
			home: join(keep, 'home'),
		})
	})

	it('prints the git status and what the setup printed as text, and exits 1 when the setup fails', async () => {
		const skill = setupSkill()
		const code = await tryIt(
			tryRun(
				{},
				{ status: '', said: 'cannot create .git/hooks/commit-msg: Read-only file system', failed: true },
				'setup script failed: x',
			),
			skill.folder,
			'two-prs',
			'--root',
			join(skill.folder, '..'),
			'--format',
			'text',
		)
		expect(code).toBe(1)
		expect(printed()).toContain('setup failed for case two-prs')
		expect(printed()).toContain('git status --porcelain:\n(clean)')
		expect(printed()).toContain('Read-only file system')
	})

	it('refuses a case with no setup script as a usage error, and runs nothing', async () => {
		const run = vi.fn()
		const skill = setupSkill()
		expect(await tryIt(run, skill.folder, 'plain', '--root', join(skill.folder, '..'))).toBe(2)
		expect(stderr.mock.calls.join('')).toContain('error: no-setup:')
		expect(run).not.toHaveBeenCalled()
	})

	it('refuses the setup of a skill outside the repository without --trust-scripts', async () => {
		const run = vi.fn()
		expect(await tryIt(run, setupSkill().folder, 'two-prs', '--root', repo())).toBe(1)
		expect(stderr.mock.calls.join('')).toContain('error: untrusted-scripts:')
		expect(run).not.toHaveBeenCalled()
	})
})

describe('skill test sandbox (#302)', () => {
	const errors = () => stderr.mock.calls.map(([chunk]) => String(chunk)).join('')
	const providers = (seen: { config?: Record<string, unknown> }) =>
		seen.config?.['providers'] as { config: Record<string, unknown> }[]
	const choose = (folder: string, text: string) => {
		mkdirSync(join(folder, '.agents', 'references'), { recursive: true })
		writeFileSync(join(folder, '.agents', 'references', 'skill-design.test.sandbox.yaml'), text)
	}
	const folderOnly = 'extends: skill-design.test.sandbox.folder-only\n'
	const box = (seen: { config?: Record<string, unknown> }) =>
		providers(seen).map((p) => p.config['sandbox'] as { shell: { sandbox: boolean }; scripts: { sandbox: boolean } })

	it('runs in the default sandbox and records none of it when nothing chooses one', async () => {
		const seen: { config?: Record<string, unknown> } = {}
		expect(await test(goodSkill().folder, fakeRun(seen), repo())).toBe(0)
		expect(box(seen)).toEqual([shippedSandbox('claude-code'), shippedSandbox('claude-code')])
		expect(JSON.parse(printed()).sandbox).toBeUndefined()
		expect(errors()).not.toContain('no-sandbox')
	})

	it('runs folder-only with --sandbox folder-only, says so, and records sandbox none', async () => {
		const seen: { config?: Record<string, unknown> } = {}
		expect(await test(goodSkill().folder, fakeRun(seen), repo(), '--sandbox', 'folder-only')).toBe(0)
		expect(box(seen)).toEqual([shippedSandbox('folder-only'), shippedSandbox('folder-only')])
		expect(JSON.parse(printed()).sandbox).toBe('none')
		expect(errors()).toContain(
			'warning: no-sandbox: the folder-only template (--sandbox) runs shell commands, setup scripts, and script checks without a sandbox, with the network open',
		)
	})

	it('takes the template the repo tier chooses, and --sandbox over it', async () => {
		const root = repo()
		choose(root, `${folderOnly}scripts:\n  sandbox: true\n  network: closed\n`)
		const seen: { config?: Record<string, unknown> } = {}
		expect(await test(goodSkill().folder, fakeRun(seen), root)).toBe(0)
		expect(box(seen)[0]).toMatchObject({ shell: { sandbox: false }, scripts: { sandbox: true } })
		expect(JSON.parse(printed()).sandbox).toBe('scripts-only')
		expect(errors()).toContain('skill-design.test.sandbox in the repo tier')
		const again: { config?: Record<string, unknown> } = {}
		expect(await test(goodSkill().folder, fakeRun(again), root, '--sandbox', 'default')).toBe(0)
		expect(box(again)[0]).toEqual(shippedSandbox('claude-code'))
	})

	it("never takes the template from the skill's own folder", async () => {
		const skill = goodSkill({ 'references/skill-design.test.sandbox.default.yaml': folderOnly })
		choose(skill.folder, folderOnly)
		const seen: { config?: Record<string, unknown> } = {}
		expect(await test(skill.folder, fakeRun(seen), repo())).toBe(0)
		expect(box(seen)[0]).toEqual(shippedSandbox('claude-code'))
	})

	it('refuses an unknown template, and a tier document it cannot read, before any run', async () => {
		let ran = false
		const never: PromptfooRun = async () => {
			ran = true
			return { problem: 'x' }
		}
		expect(await test(goodSkill().folder, never, repo(), '--sandbox', 'none')).toBe(2)
		expect(errors()).toContain(
			'error: unknown-sandbox: no sandbox template none: no tier holds skill-design.test.sandbox.none',
		)
		const root = repo()
		choose(root, `${folderOnly}shell:\n  sandbox: off\n`)
		expect(await test(goodSkill().folder, never, root)).toBe(1)
		expect(errors()).toContain('error: sandbox-invalid:')
		expect(ran).toBe(false)
	})

	it('lists each path a folder-only run changed outside its folders, in the result and the text', async () => {
		const run: PromptfooRun = async (folder, config, output) => {
			const base = await fakeRun({})(folder, config, output)
			if ('problem' in base) return base
			const rows = (base.output as { results: { results: { response: { metadata: Record<string, unknown> } }[] } })
				.results.results
			if (rows[0] && (rows[0] as { testCase?: { description?: string } }).testCase?.description === 'two-prs')
				rows[0].response.metadata['wroteOutside'] = ['/home/someone/.bashrc']
			return base
		}
		expect(await test(goodSkill().folder, run, repo(), '--sandbox', 'folder-only')).toBe(0)
		expect(JSON.parse(printed()).wroteOutside).toEqual([
			expect.objectContaining({ arm: 'skill', run: 1, target: '/home/someone/.bashrc' }),
		])
	})

	it('runs in the shipped claude-code template for a library caller that passes no plugin', async () => {
		const seen: { config?: Record<string, unknown> } = {}
		const app = cli({ name: 'cyber-agentkit', version: '0.0.0', description: 'x', format: 'json' }).command(
			createSkillCommand({ ...offline, runPromptfoo: fakeRun(seen) }),
		)
		const code = await app.parse([
			'node',
			'cyber-agentkit',
			'skill',
			'test',
			goodSkill().folder,
			'--root',
			repo(),
			'--format',
			'json',
		])
		expect(typeof code === 'number' ? code : 0).toBe(0)
		expect(box(seen)).toEqual([shippedSandbox('claude-code'), shippedSandbox('claude-code')])
		expect(errors()).not.toContain('sandbox-missing')
	})

	it('runs skill case try in the template chosen, as a test would', async () => {
		const skill = goodSkill({
			'evals/evals.yaml': 'outcome:\n  - { id: two-prs, prompt: write the notes, setup: setup/two-prs.sh }\n',
			'evals/setup/two-prs.sh': '#!/bin/sh\necho hi\n',
		})
		let seen: Record<string, any> = {}
		const run: PromptfooRun = async (folder, config) => {
			seen = parse(readFileSync(join(folder, config), 'utf8'))
			const tried = { status: '', said: 'hi', failed: false }
			return { output: { results: { results: [{ response: { metadata: { tried } } }] } } }
		}
		const code = await cli({ name: 'cyber-agentkit', version: '0.0.0', description: 'x', format: 'json' })
			.command(createSkillCommand({ ...offline, runPromptfoo: run }))
			.parse<number | undefined>([
				'node',
				'cyber-agentkit',
				'skill',
				'case',
				'try',
				skill.folder,
				'two-prs',
				'--root',
				join(skill.folder, '..'),
				'--sandbox',
				'folder-only',
				'--format',
				'json',
			])
		expect(typeof code === 'number' ? code : 0).toBe(0)
		expect(seen['providers'][0].config.sandbox).toEqual(shippedSandbox('folder-only'))
	})
})

describe('skill carry (R183)', () => {
	const errors = () => stderr.mock.calls.map(([chunk]) => String(chunk)).join('')
	const gitRepo = () => {
		const root = repo()
		mkdirSync(join(root, '.git'))
		return root
	}
	const expectedOf = (folder: string) => JSON.parse(readFileSync(join(folder, 'evals', 'expected.json'), 'utf8'))
	async function carry(folder: string, ...extra: string[]) {
		const app = cli({ name: 'cyber-agentkit', version: '0.0.0', description: 'x', format: 'json' }).command(
			createSkillCommand({ ...offline, runPromptfoo: fakeRun({}) }),
		)
		return app
			.parse<number | undefined>(['node', 'cyber-agentkit', 'skill', 'carry', folder, '--format', 'json', ...extra])
			.then((code) => (typeof code === 'number' ? code : 0))
	}

	it('carries the entries of a scope to the current inputs with the reason, without a run', async () => {
		const skill = goodSkill()
		const root = gitRepo()
		await test(skill.folder, fakeRun({}), root)
		stdout.mockClear()
		const before = expectedOf(skill.folder)
		const path = join(skill.folder, 'SKILL.md')
		writeFileSync(path, `${readFileSync(path, 'utf8')}\nA typo fixed.\n`)
		expect(await carry(skill.folder, '--scope', 'root', '--reason', 'fixed a typo')).toBe(0)
		const after = expectedOf(skill.folder)
		expect(after.entries['two-prs']).toMatchObject({
			status: 'pass',
			at: before.entries['two-prs'].at,
			carried: { reason: 'fixed a typo', at: expect.any(String) },
		})
		expect(after.entries['two-prs'].hashes.scope).not.toBe(before.entries['two-prs'].hashes.scope)
		expect(after.entries['trigger-1']).toEqual(before.entries['trigger-1'])
		expect(JSON.parse(printed())).toMatchObject({ carried: ['two-prs'], reason: 'fixed a typo' })
	})

	it('carries named cases, and the next test says it compared with a carried entry', async () => {
		const skill = goodSkill()
		const root = gitRepo()
		await test(skill.folder, fakeRun({}), root)
		expect(await carry(skill.folder, '--case', 'trigger-2', '--reason', 'reworded nothing')).toBe(0)
		expect(expectedOf(skill.folder).entries['trigger-2'].carried.reason).toBe('reworded nothing')
		const app = cli({ name: 'cyber-agentkit', version: '0.0.0', description: 'x', format: 'text' }).command(
			createSkillCommand({ ...offline, runPromptfoo: fakeRun({}) }),
		)
		await app.parse(['node', 'cyber-agentkit', 'skill', 'test', skill.folder, '--root', root, '--all'])
		expect(printed()).toContain(
			'compared with a carried entry: trigger-2 was carried forward, not run (reworded nothing)',
		)
	})

	it('refuses a case with no entry, a missing reason, and naming both or neither, writing nothing', async () => {
		const skill = goodSkill()
		const root = gitRepo()
		await test(skill.folder, fakeRun({}, false), root, '--keep-going') // two-prs fails, so it has no entry
		const before = readFileSync(join(skill.folder, 'evals', 'expected.json'), 'utf8')
		expect(await carry(skill.folder, '--case', 'two-prs', '--reason', 'x')).toBe(1)
		expect(errors()).toContain('error: no-entry: two-prs has no expected entry to carry')
		expect(await carry(skill.folder, '--case', 'two-prs', '--reason', ' ')).toBe(2)
		expect(await carry(skill.folder, '--reason', 'x')).toBe(2)
		expect(await carry(skill.folder, '--scope', 'root', '--case', 'trigger-1', '--reason', 'x')).toBe(2)
		expect(await carry(skill.folder, '--scope', 'nope', '--reason', 'x')).toBe(2)
		expect(errors()).toContain('error: unknown-scope:')
		expect(readFileSync(join(skill.folder, 'evals', 'expected.json'), 'utf8')).toBe(before)
	})
})

describe('skill migrate (R184)', () => {
	const gitRepo = () => {
		const root = repo()
		mkdirSync(join(root, '.git'))
		return root
	}
	const ran = (seen: { config?: Record<string, unknown> }) =>
		((seen.config?.['tests'] ?? []) as { description: string }[]).map((item) => item.description)
	/** The scoped fixture with every case in one list, as a skill was before it migrated. */
	const singleList = () =>
		makeSkill({
			...Object.fromEntries(Object.entries(scopedSkillFiles).filter(([path]) => !path.startsWith('evals/'))),
			'evals/files/write-two/prs.json': '[]',
			'evals/evals.yaml': `trigger:
  - { prompt: write release notes, expect: fire }
  - { prompt: audit the release notes, expect: fire }
  - { prompt: write a commit message, expect: skip }
outcome:
  - { id: overview, prompt: what can you do, criteria: [C1] }
  - { id: write-two, prompt: write the notes, criteria: [C1, C2], files: files/write-two }
  - { id: audit-one, prompt: audit the notes, criteria: [C3] }
rubrics:
  C1:
    - contains: "## Release notes"
  C2:
    - not-regex: "Merge (pull request|branch)"
  C3:
    - contains: "line"
`,
		})
	async function migrate(folder: string, ...extra: string[]) {
		const app = cli({ name: 'cyber-agentkit', version: '0.0.0', description: 'x', format: 'json' }).command(
			createSkillCommand({ ...offline, runPromptfoo: fakeRun({}) }),
		)
		return app
			.parse<number | undefined>(['node', 'cyber-agentkit', 'skill', 'migrate', folder, '--format', 'json', ...extra])
			.then((code) => (typeof code === 'number' ? code : 0))
	}

	it('shows a plan and writes nothing, then writes it, and the next test runs no case', async () => {
		const skill = singleList()
		const root = gitRepo()
		expect(await test(skill.folder, fakeRun({}), root)).toBe(0)
		const evals = readFileSync(join(skill.folder, 'evals', 'evals.yaml'), 'utf8')
		stdout.mockClear()
		expect(await migrate(skill.folder)).toBe(0)
		const shown = JSON.parse(printed())
		expect(shown.triggerIds.map((item: { id: string }) => item.id)).toEqual([
			'write-release-notes',
			'audit-the-release-notes',
			'write-a-commit-message',
		])
		expect(shown.moves.map((move: { case: string }) => move.case)).toEqual(['write-two', 'audit-one'])
		expect(shown.written).toBeNull()
		expect(readFileSync(join(skill.folder, 'evals', 'evals.yaml'), 'utf8')).toBe(evals)

		stdout.mockClear()
		expect(await migrate(skill.folder, '--id', 'trigger-3=skip-commit', '--write')).toBe(0)
		expect(JSON.parse(printed()).written.expected).toEqual([
			'evals/expected.json',
			'evals/audit/expected.json',
			'evals/write/expected.json',
		])
		const rootEntries = JSON.parse(readFileSync(join(skill.folder, 'evals', 'expected.json'), 'utf8')).entries
		expect(Object.keys(rootEntries)).toEqual([
			'write-release-notes',
			'audit-the-release-notes',
			'skip-commit',
			'overview',
		])
		expect(rootEntries['skip-commit'].carried.reason).toBe('carried by migration')

		stdout.mockClear()
		const next: { config?: Record<string, unknown> } = {}
		expect(await test(skill.folder, fakeRun(next), root)).toBe(0)
		expect(ran(next)).toEqual([])
		expect(JSON.parse(printed())).toMatchObject({ ran: 0 })
	})

	it('refuses an --id that is not <from>=<id>', async () => {
		const skill = singleList()
		expect(await migrate(skill.folder, '--id', 'trigger-3')).toBe(2)
	})
})

describe('skill test runs the stale cases only (R177)', () => {
	const gitRepo = () => {
		const root = repo()
		mkdirSync(join(root, '.git'))
		return root
	}
	/** The case IDs a run handed promptfoo, in plan order. */
	const ran = (seen: { config?: Record<string, unknown> }) =>
		((seen.config?.['tests'] ?? []) as { description: string }[]).map((item) => item.description)
	const report = () => JSON.parse(printed().slice(printed().lastIndexOf('\n{') + 1)) as TestResult
	const every = ['audit-one', 'write-two', 'overview', 'fire-write', 'fire-audit', 'skip-commit']

	it('runs every case the first time, then only the cases of the scope whose instructions changed, and says why', async () => {
		const skill = scopedSkill()
		const root = gitRepo()
		const first: { config?: Record<string, unknown> } = {}
		expect(await test(skill.folder, fakeRun(first), root)).toBe(0)
		expect(ran(first)).toEqual(every)
		expect(report()).not.toHaveProperty('partial')
		expect(report().selected?.current).toBe(0)

		const path = join(skill.folder, 'references', 'audit.md')
		writeFileSync(path, `${readFileSync(path, 'utf8')}2. Name the line of each problem.\n`)
		stdout.mockClear()
		const second: { config?: Record<string, unknown> } = {}
		expect(await test(skill.folder, fakeRun(second), root)).toBe(0)
		// The root scope leaves out the router rows and the files they link, so only the audit scope is stale (#410).
		expect(ran(second)).toEqual(['audit-one'])
		expect(report().partial).toEqual({ cases: ['audit-one'] })
		expect(report().selected).toEqual({
			stale: ['audit-one'],
			scopes: [{ scope: 'audit', cases: ['audit-one'], inputsChanged: ['references/audit.md'] }],
			current: 5,
			explain: `cyber-agentkit instruction explain ${join(skill.folder, 'SKILL.md')} --case audit-one`,
		})
	})

	it('runs only the cases added, and the text report names their scope', async () => {
		const skill = scopedSkill()
		const root = gitRepo()
		await test(skill.folder, fakeRun({}), root)
		const audit = join(skill.folder, 'evals', 'audit', 'evals.yaml')
		writeFileSync(
			audit,
			`${readFileSync(audit, 'utf8')}  - { id: audit-two, prompt: audit two, criteria: [C3] }\n  - { id: audit-three, prompt: audit three, criteria: [C3] }\n`,
		)
		const evals = join(skill.folder, 'evals', 'evals.yaml')
		writeFileSync(
			evals,
			readFileSync(evals, 'utf8').replace(
				'trigger:\n',
				'trigger:\n  - { id: fire-draft, prompt: draft the notes, expect: fire }\n',
			),
		)
		const seen: { config?: Record<string, unknown> } = {}
		const app = cli({ name: 'cyber-agentkit', version: '0.0.0', description: 'x', format: 'text' }).command(
			createSkillCommand({ ...offline, runPromptfoo: fakeRun(seen) }),
		)
		stdout.mockClear()
		await app.parse(['node', 'cyber-agentkit', 'skill', 'test', skill.folder, '--root', root])
		expect(ran(seen)).toEqual(['audit-two', 'audit-three', 'fire-draft'])
		expect(printed()).toContain('stale: scope trigger, 1 case (no entry: fire-draft)')
		expect(printed()).toContain('stale: scope audit, 2 cases (no entry: audit-two, audit-three)')
		expect(printed()).toContain('current: 6 cases not run')
	})

	it('runs nothing when every case is current, and every case with --all', async () => {
		const skill = scopedSkill()
		const root = gitRepo()
		await test(skill.folder, fakeRun({}), root)
		const run = vi.fn(fakeRun({}))
		stdout.mockClear()
		expect(await test(skill.folder, run, root)).toBe(0)
		expect(run).not.toHaveBeenCalled()
		expect(JSON.parse(printed())).toMatchObject({ skill: 'release-notes', ran: 0, selected: { stale: [], current: 6 } })
		const all: { config?: Record<string, unknown> } = {}
		stdout.mockClear()
		expect(await test(skill.folder, fakeRun(all), root, '--all')).toBe(0)
		expect(ran(all)).toEqual(every)
		expect(report()).not.toHaveProperty('selected')
	})

	it('R243: probes one case of each scope a shared change made stale before the rest', async () => {
		const skill = scopedSkill()
		const root = gitRepo()
		await test(skill.folder, fakeRun({}), root)
		const path = join(skill.folder, 'SKILL.md')
		writeFileSync(path, readFileSync(path, 'utf8').replace('\n## ', '\nName the author.\n\n## '))
		const seen: string[][] = []
		const run: PromptfooRun = async (folder, config, out) => {
			const parsed: Record<string, unknown> = parse(readFileSync(join(folder, config), 'utf8'))
			seen.push((parsed['tests'] as { description: string }[]).map((item) => item.description))
			return fakeRun({})(folder, config, out)
		}
		expect(await test(skill.folder, run, root)).toBe(0)
		expect(seen).toEqual([['audit-one', 'write-two', 'overview']])
	})

	it('reads a change only to whitespace as none, and counts only the selected runs in the estimate', async () => {
		const skill = scopedSkill()
		const root = gitRepo()
		await test(skill.folder, fakeRun({}), root)
		const style = join(skill.folder, 'references', 'style.md')
		writeFileSync(style, readFileSync(style, 'utf8').replace('Keep each line short.', 'Keep  each\nline short.'))
		stdout.mockClear()
		await test(skill.folder, fakeRun({}), root, '--estimate', '--budget-runs', '60')
		expect(JSON.parse(printed())).toMatchObject({ runs: 0, selected: { stale: [] } })
		writeFileSync(style, `${readFileSync(style, 'utf8')}Use the active voice.\n`)
		stdout.mockClear()
		await test(skill.folder, fakeRun({}), root, '--estimate')
		// write-two alone, 3 runs with the skill: its baseline does not read the skill, so it is reused (#551)
		expect(JSON.parse(printed())).toMatchObject({ runs: 3, selected: { stale: ['write-two'] } })
		stdout.mockClear()
		await test(skill.folder, fakeRun({}), root, '--estimate', '--all')
		expect(JSON.parse(printed())).toMatchObject({ runs: 18 })
	})

	it('neither counts nor reports as stale a case with an outside effect, and still names it skipped', async () => {
		const skill = scopedSkill(outsideCaseFiles)
		const root = gitRepo()
		await test(skill.folder, fakeRun({}), root)
		stdout.mockClear()
		await test(skill.folder, fakeRun({}), root, '--estimate')
		expect(JSON.parse(printed())).toMatchObject({
			runs: 0,
			selected: { stale: [], current: 6 },
			skipped: [{ case: 'post-it' }],
		})
		stdout.mockClear()
		expect(await test(skill.folder, fakeRun({}), root)).toBe(0)
		expect(JSON.parse(printed())).toMatchObject({ ran: 0, notRun: [{ case: 'post-it' }] })
		const style = join(skill.folder, 'references', 'style.md')
		writeFileSync(style, `${readFileSync(style, 'utf8')}Use the active voice.\n`)
		stdout.mockClear()
		await test(skill.folder, fakeRun({}), root, '--estimate')
		expect(JSON.parse(printed())).toMatchObject({
			runs: 3,
			selected: { stale: ['write-two'] },
			skipped: [{ case: 'post-it' }],
		})
	})

	it("carries an instructions file's scope past a change, so the next test runs nothing", async () => {
		const skill = scopedSkill()
		const root = gitRepo()
		await test(skill.folder, fakeRun({}), root)
		const style = join(skill.folder, 'references', 'style.md')
		writeFileSync(style, `${readFileSync(style, 'utf8')}Fix the typo.\n`)
		expect(await sub('carry', skill.folder, root)).toBe(2) // no --reason
		const app = cli({ name: 'cyber-agentkit', version: '0.0.0', description: 'x', format: 'json' }).command(
			createSkillCommand({ ...offline, runPromptfoo: fakeRun({}) }),
		)
		const carry = (...extra: string[]) =>
			app
				.parse<number | undefined>(['node', 'cyber-agentkit', 'skill', 'carry', skill.folder, ...extra])
				.then((code) => (typeof code === 'number' ? code : 0))
		expect(await carry('--scope', 'publish', '--reason', 'typo')).toBe(2)
		expect(stderr.mock.calls.join('')).toContain('the scopes are trigger, root, audit, write')
		expect(await carry('--scope', 'write', '--reason', 'typo')).toBe(0)
		const seen: { config?: Record<string, unknown> } = {}
		stdout.mockClear()
		await test(skill.folder, fakeRun(seen), root)
		expect(ran(seen)).toEqual([])
	})

	it('refuses --all with --case', async () => {
		const skill = scopedSkill()
		expect(await test(skill.folder, fakeRun({}), gitRepo(), '--all', '--case', 'overview')).toBe(2)
		expect(stderr.mock.calls.join('')).toContain('error: case-conflict:')
	})
})

describe('skill test baseline reuse and --no-baseline (#551)', () => {
	const gitRepo = () => {
		const root = mkdtempSync(join(tmpdir(), 'skill-baseline-repo-'))
		mkdirSync(join(root, '.git'))
		return root
	}
	const expectedOf = (skill: { folder: string }) =>
		JSON.parse(readFileSync(join(skill.folder, 'evals', 'expected.json'), 'utf8'))
	const latestOf = (root: string) =>
		JSON.parse(
			readFileSync(join(root, '.agents', 'skill-design', 'results', 'release-notes', 'latest.json'), 'utf8'),
		) as TestResult
	type Seen = {
		config?: Record<string, unknown>
		baselineRuns: number
		skillRuns?: number
		/** Whether the outcome case's run with the skill at `index` of this test passes; every one does by default. */
		skillPass?: (index: number) => boolean
	}
	/**
	 * A fake promptfoo that runs only the providers its config lists, as often as it repeats, and skips the arms a test's
	 * `__arms` leaves out and the baseline runs past its `__baselineRuns` (#568), as the provider does. The skill passes
	 * every check; the baseline passes when `baselinePasses` says so.
	 */
	const armRun =
		(
			seen: Seen,
			baselinePasses = false,
			baselineCalls: unknown[] = [],
			actualModel?: string,
			/** The skill folders each baseline run says it opened (#830); null for a run that cannot tell. */
			openedSkills: string[] | null = [],
			/** The other plugin paths each baseline run says it opened (#869); null for a run that cannot tell. */
			openedFiles: string[] | null = null,
		): PromptfooRun =>
		async (folder, config) => {
			const parsed: Record<string, unknown> = parse(readFileSync(join(folder, config), 'utf8'))
			seen.config = everyRound(seen.config, parsed)
			const labels = (parsed['providers'] as { label: string }[]).map((provider) => provider.label)
			const tests = parsed['tests'] as {
				description: string
				vars: { kind: string; rubrics: string; __arms?: string; __baselineRuns?: string; __armRuns?: string }
			}[]
			const repeat = (parsed['evaluateOptions'] as { repeat?: number } | undefined)?.repeat ?? 3
			const results = tests.flatMap((test) =>
				labels.flatMap((label) =>
					Array.from({ length: repeat }, (_, repeatIndex) => {
						const arm = label === 'with-skill' ? 'skill' : 'baseline'
						const arms = test.vars.__arms ? (JSON.parse(test.vars.__arms) as string[]) : undefined
						const past =
							(arm === 'baseline' && !!test.vars.__baselineRuns && repeatIndex >= Number(test.vars.__baselineRuns)) ||
							(!!test.vars.__armRuns &&
								repeatIndex >= (JSON.parse(test.vars.__armRuns)[arm] ?? Number.POSITIVE_INFINITY))
						const skipped = (test.vars.kind === 'trigger' && arm !== 'skill') || (arms && !arms.includes(arm)) || past
						if (!skipped && arm === 'baseline') seen.baselineRuns++
						if (!skipped && arm === 'skill') seen.skillRuns = (seen.skillRuns ?? 0) + 1
						const pass = arm === 'skill' ? (seen.skillPass?.(repeatIndex) ?? true) : baselinePasses
						const ids = Object.keys(JSON.parse(test.vars.rubrics))
						return {
							provider: { label },
							testCase: { description: test.description },
							repeatIndex,
							response: skipped
								? { output: '', metadata: { arm, skipped: true } }
								: {
										output: 'x',
										metadata: {
											fired: !/review|commit|summarize/.test(JSON.stringify(test)),
											checks: Object.fromEntries(ids.map((id) => [id, { pass }])),
											...(arm === 'baseline' && baselineCalls.length ? { skillCalls: baselineCalls } : {}),
											...(arm === 'baseline' && openedSkills ? { openedSkills } : {}),
											...(arm === 'baseline' && openedFiles ? { openedFiles } : {}),
											...(actualModel ? { actualModel } : {}),
										},
									},
							gradingResult: { componentResults: ids.map((metric) => ({ pass, assertion: { metric } })) },
						}
					}),
				),
			)
			return { output: { results: { results } } }
		}
	const twoPrsVars = (seen: Seen) =>
		((seen.config?.['tests'] ?? []) as { description: string; vars: Record<string, string> }[]).find(
			(test) => test.description === 'two-prs',
		)?.vars

	it("reuses a case's baseline when only the skill changed, runs no baseline run, and names the result it reused", async () => {
		const skill = goodSkill()
		const root = gitRepo()
		const first: Seen = { baselineRuns: 0 }
		await test(skill.folder, armRun(first), root)
		expect(first.baselineRuns).toBe(3)
		const recorded = expectedOf(skill).entries['two-prs']
		expect(recorded.hashes.baseline).toMatch(/^sha256:/)
		// the skill's own text changes: the case is stale, but a run without the skill does not read it
		const path = join(skill.folder, 'SKILL.md')
		writeFileSync(path, `${readFileSync(path, 'utf8')}\nKeep each line under 80 characters.\n`)
		const second: Seen = { baselineRuns: 0 }
		stderr.mockClear()
		await test(skill.folder, armRun(second, true), root)
		expect(second.baselineRuns).toBe(0)
		expect(twoPrsVars(second)?.['__arms']).toBe(JSON.stringify(['skill']))
		const latest = latestOf(root)
		expect(latest.baselineReused).toEqual([{ case: 'two-prs', from: recorded.at, runs: 3 }])
		// the counts are the reused runs', not the fake's passing baseline
		expect(latest.cases.find((item) => item.case === 'two-prs')?.criteria?.['C1']?.baseline).toEqual({
			passed: 0,
			ran: 3,
		})
		expect(latest.criteria.find((item) => item.id === 'C1')?.baseline).toEqual({ passed: 0, ran: 3 })
		expect(latest.totalRuns).toBe(3)
		expect(stderr.mock.calls.join('')).toContain('1 outcome case reusing its baseline')
		// a reuse chained from a reuse still names the result the runs come from
		expect(expectedOf(skill).entries['two-prs'].baselineAt).toBe(recorded.at)
	})

	it('names the reused baseline result in the text report', async () => {
		const skill = goodSkill()
		const root = gitRepo()
		await test(skill.folder, armRun({ baselineRuns: 0 }), root)
		const at = expectedOf(skill).entries['two-prs'].at
		stdout.mockClear()
		const app = cli({ name: 'cyber-agentkit', version: '0.0.0', description: 'x', format: 'text' }).command(
			createSkillCommand({ ...offline, runPromptfoo: armRun({ baselineRuns: 0 }) }),
		)
		await app.parse(['node', 'cyber-agentkit', 'skill', 'test', skill.folder, '--root', root, '--all'])
		expect(printed()).toContain(`baseline reused: two-prs — 3 runs without the skill from the result of ${at}`)
	})

	it('runs a fresh baseline for a case whose definition changed', async () => {
		const skill = goodSkill()
		const root = gitRepo()
		await test(skill.folder, armRun({ baselineRuns: 0 }), root)
		const evals = join(skill.folder, 'evals', 'evals.yaml')
		writeFileSync(
			evals,
			readFileSync(evals, 'utf8').replace('prompt: write the notes', 'prompt: write the notes for 2.0'),
		)
		const seen: Seen = { baselineRuns: 0 }
		await test(skill.folder, armRun(seen, true), root)
		expect(seen.baselineRuns).toBe(3)
		expect(twoPrsVars(seen)).not.toHaveProperty('__arms')
		const latest = latestOf(root)
		expect(latest).not.toHaveProperty('baselineReused')
		expect(latest.cases.find((item) => item.case === 'two-prs')?.criteria?.['C1']?.baseline).toEqual({
			passed: 3,
			ran: 3,
		})
	})

	it('runs a fresh baseline for a case whose files changed, or when the model differs', async () => {
		const skill = goodSkill()
		const root = gitRepo()
		await test(skill.folder, armRun({ baselineRuns: 0 }), root, '--accept')
		writeFileSync(join(skill.folder, 'evals', 'files', 'two-prs', 'prs.json'), '[{"title":"Add a flag"}]')
		const files: Seen = { baselineRuns: 0 }
		await test(skill.folder, armRun(files), root, '--accept')
		expect(files.baselineRuns).toBe(3)
		const model: Seen = { baselineRuns: 0 }
		await test(skill.folder, armRun(model), root, '--all', '--model', 'claude-haiku-5-5')
		expect(model.baselineRuns).toBe(3)
	})

	describe('the model a run actually used (#567)', () => {
		/** The harness says each name stands for the model `models` maps it to, as Claude Code's model list does. */
		const lists =
			(models: Record<string, string>, asked: string[][] = []): ModelResolve =>
			async (_harness, names) => {
				asked.push([...names])
				return { models: Object.fromEntries(names.flatMap((name) => (models[name] ? [[name, models[name]]] : []))) }
			}
		const textOf = async (
			options: Parameters<typeof createSkillCommand>[0],
			folder: string,
			root: string,
			...extra: string[]
		) => {
			stdout.mockClear()
			const app = cli({ name: 'cyber-agentkit', version: '0.0.0', description: 'x', format: 'text' }).command(
				createSkillCommand({ ...offline, ...options }),
			)
			await app.parse(['node', 'cyber-agentkit', 'skill', 'test', folder, '--root', root, ...extra])
			return printed()
		}

		it('records the model ID the harness reports beside the name passed, in the result and the expected entry', async () => {
			const skill = goodSkill()
			const root = gitRepo()
			const said = await textOf(
				{ runPromptfoo: armRun({ baselineRuns: 0 }, false, [], 'claude-sonnet-5-5') },
				skill.folder,
				root,
			)
			expect(said).toMatch(/^release-notes: .*, model mid \(ran on claude-sonnet-5-5\)/m)
			const latest = latestOf(root)
			expect(latest).toMatchObject({ model: 'mid', actualModel: 'claude-sonnet-5-5' })
			expect(latest).not.toHaveProperty('modelRecordedBy')
			expect(expectedOf(skill).entries['two-prs']).toMatchObject({ model: 'mid', actualModel: 'claude-sonnet-5-5' })
		})

		it('reruns the baseline, saying model changed, when a new model takes over the alias', async () => {
			const skill = goodSkill()
			const root = gitRepo()
			await test(skill.folder, armRun({ baselineRuns: 0 }, false, [], 'claude-sonnet-5-5'), root)
			const path = join(skill.folder, 'SKILL.md')
			writeFileSync(path, `${readFileSync(path, 'utf8')}\nKeep each line under 80 characters.\n`)
			// while sonnet still stands for the model the baseline ran on, it is reused
			const asked: string[][] = []
			const same: Seen = { baselineRuns: 0 }
			await testWithOptions(
				{
					runPromptfoo: armRun(same, false, [], 'claude-sonnet-5-5'),
					resolveModels: lists({ sonnet: 'claude-sonnet-5-5' }, asked),
				},
				skill.folder,
				root,
				'--all',
			)
			expect(asked).toEqual([['sonnet']])
			expect(same.baselineRuns).toBe(0)
			// a new Sonnet ships and sonnet moves to it: the estimate and the test both say why the baseline runs again
			const moved = lists({ sonnet: 'claude-sonnet-6' })
			const estimate = await textOf(
				{ runPromptfoo: armRun({ baselineRuns: 0 }), resolveModels: moved },
				skill.folder,
				root,
				'--all',
				'--estimate',
			)
			expect(estimate).toContain('baseline rerun: two-prs — model changed')
			const next: Seen = { baselineRuns: 0 }
			const said = await textOf(
				{ runPromptfoo: armRun(next, false, [], 'claude-sonnet-6'), resolveModels: moved },
				skill.folder,
				root,
				'--all',
			)
			expect(next.baselineRuns).toBe(3)
			expect(said).toContain('baseline rerun: two-prs — model changed')
			// the trend reads it as a change of model too
			expect(said).toContain('warning: model changed since')
			expect(said).toContain('claude-sonnet-5-5 → claude-sonnet-6')
			expect(latestOf(root)).toMatchObject({ model: 'mid', actualModel: 'claude-sonnet-6' })
		})

		describe("each model's score, side by side (#575)", () => {
			const sonnet = { resolveModels: lists({ sonnet: 'claude-sonnet-5-5' }) }
			const haiku = { resolveModels: lists({ haiku: 'claude-haiku-5-5' }) }
			/** A skill that passes every case on Sonnet and fails its outcome case on Haiku. */
			const onBoth = async (...extra: string[]) => {
				const skill = goodSkill()
				const root = gitRepo()
				await textOf(
					{ ...sonnet, runPromptfoo: armRun({ baselineRuns: 0 }, false, [], 'claude-sonnet-5-5') },
					skill.folder,
					root,
					'--all',
				)
				const said = await textOf(
					{
						...haiku,
						runPromptfoo: armRun({ baselineRuns: 0, skillPass: () => false }, false, [], 'claude-haiku-5-5'),
					},
					skill.folder,
					root,
					'--all',
					// a failed case stops the lighter ones after it otherwise
					'--keep-going',
					'--model',
					'haiku',
					...extra,
				)
				return { skill, root, said }
			}

			it('sets a case that passes on one model beside its failure on another, with no result across them', async () => {
				const { root, said } = await onBoth()
				const lines = said.split('\n').filter((line) => /^(score on|by model) /.test(line))
				expect(lines[0]).toMatch(/^score on claude-haiku-5-5 \(this run\): [\d.]+, 6 of 7 cases pass, coverage /)
				expect(lines[1]).toMatch(/^score on claude-sonnet-5-5: 1, 7 of 7 cases pass, coverage /)
				expect(lines).toContain('by model two-prs: claude-haiku-5-5 fail 0 of 3 | claude-sonnet-5-5 pass 3 of 3')
				expect(lines).toHaveLength(2 + 7)
				// the failure is the run's own, and no case is said to have moved from what another model did
				expect(latestOf(root)).not.toHaveProperty('moved')
				expect(said).toContain('no expected entry on this model')
			})

			it('holds one entry per model for the same case, and keeps the one of the model the skill is tested on', async () => {
				const { skill } = await onBoth()
				const held = expectedOf(skill)
				for (const entry of Object.values(held.entries))
					expect(entry).toMatchObject({ actualModel: 'claude-sonnet-5-5' })
				const triggers = Object.keys(held.entries).filter((id) => id !== 'two-prs')
				expect(Object.keys(held.otherModels).sort()).toEqual(triggers.sort())
				for (const id of triggers)
					expect(held.otherModels[id]).toMatchObject([{ actualModel: 'claude-haiku-5-5', status: 'pass' }])
			})

			it('reports the accepted entries of both models, a failing one once it is accepted', async () => {
				const { skill, root } = await onBoth()
				const run = async (format: 'text' | 'json', ...args: string[]) => {
					stdout.mockClear()
					const app = cli({ name: 'cyber-agentkit', version: '0.0.0', description: 'x', format }).command(
						createSkillCommand(offline),
					)
					await app.parse(['node', 'cyber-agentkit', 'skill', ...args])
					return printed()
				}
				await run('text', 'accept', skill.folder, '--root', root, '--allow-failing')
				expect(expectedOf(skill).entries['two-prs']).toMatchObject({ status: 'fail', actualModel: 'claude-haiku-5-5' })
				expect(expectedOf(skill).otherModels['two-prs']).toMatchObject([
					{ status: 'pass', actualModel: 'claude-sonnet-5-5' },
				])
				const text = await run('text', 'report', skill.folder)
				expect(text).toContain('### By model')
				expect(text).toContain('|  | claude-haiku-5-5 | claude-sonnet-5-5 |')
				expect(text).toContain('| `two-prs` | fail 0 of 3 | pass 3 of 3 |')
				const report = JSON.parse(await run('json', 'report', skill.folder))
				expect(report.models.map((item: { model: string }) => item.model)).toEqual([
					'claude-haiku-5-5',
					'claude-sonnet-5-5',
				])
			})

			it("does not reuse one model's baseline for another behind the same alias, and keeps each model's own", async () => {
				const { skill, root } = await onBoth('--accept')
				const path = join(skill.folder, 'SKILL.md')
				writeFileSync(path, `${readFileSync(path, 'utf8')}\nKeep each line under 80 characters.\n`)
				// mid now stands for a model nothing was recorded on
				const moved: Seen = { baselineRuns: 0 }
				const next = { resolveModels: lists({ sonnet: 'claude-sonnet-6' }) }
				await textOf(
					{ ...next, runPromptfoo: armRun(moved, false, [], 'claude-sonnet-6') },
					skill.folder,
					root,
					'--all',
				)
				expect(moved.baselineRuns).toBe(3)
				// and the baseline of the model it stood for before is still that model's to reuse
				const back: Seen = { baselineRuns: 0 }
				await textOf(
					{ ...sonnet, runPromptfoo: armRun(back, false, [], 'claude-sonnet-5-5') },
					skill.folder,
					root,
					'--all',
				)
				expect(back.baselineRuns).toBe(0)
			})

			it('says nothing of models when a skill ran on one', async () => {
				const skill = goodSkill()
				const root = gitRepo()
				const fake = { ...sonnet, runPromptfoo: armRun({ baselineRuns: 0 }, false, [], 'claude-sonnet-5-5') }
				await textOf(fake, skill.folder, root, '--all')
				expect(await textOf(fake, skill.folder, root, '--all')).not.toMatch(/^(score on|by model) /m)
				expect(expectedOf(skill)).not.toHaveProperty('otherModels')
			})
		})

		it("reruns the baseline when the harness's default moves to a new model", async () => {
			const skill = goodSkill()
			const root = gitRepo()
			await test(skill.folder, armRun({ baselineRuns: 0 }, false, [], 'claude-opus-5-5'), root, '--model', 'default')
			const path = join(skill.folder, 'SKILL.md')
			writeFileSync(path, `${readFileSync(path, 'utf8')}\nKeep each line under 80 characters.\n`)
			const kept: Seen = { baselineRuns: 0 }
			await testWithOptions(
				{
					runPromptfoo: armRun(kept, false, [], 'claude-opus-5-5'),
					resolveModels: lists({ default: 'claude-opus-5-5' }),
				},
				skill.folder,
				root,
				'--all',
				'--model',
				'default',
			)
			expect(kept.baselineRuns).toBe(0)
			const said = await textOf(
				{
					runPromptfoo: armRun({ baselineRuns: 0 }, false, [], 'claude-opus-6'),
					resolveModels: lists({ default: 'claude-opus-6' }),
				},
				skill.folder,
				root,
				'--all',
				'--model',
				'default',
			)
			expect(said).toContain('baseline rerun: two-prs — model changed')
		})

		it('reuses a baseline recorded before entries named the model ID as it is, then keys it on the ID (O11)', async () => {
			const skill = goodSkill()
			const root = gitRepo()
			// an entry from before: its runs reported no model ID
			await test(skill.folder, armRun({ baselineRuns: 0 }), root)
			expect(expectedOf(skill).entries['two-prs']).not.toHaveProperty('actualModel')
			const path = join(skill.folder, 'SKILL.md')
			writeFileSync(path, `${readFileSync(path, 'utf8')}\nKeep each line under 80 characters.\n`)
			const kept: Seen = { baselineRuns: 0 }
			await testWithOptions(
				{
					runPromptfoo: armRun(kept, false, [], 'claude-sonnet-5-5'),
					resolveModels: lists({ sonnet: 'claude-sonnet-5-5' }),
				},
				skill.folder,
				root,
				'--all',
			)
			expect(kept.baselineRuns).toBe(0)
			expect(expectedOf(skill).entries['two-prs']).toMatchObject({ actualModel: 'claude-sonnet-5-5' })
			// from then on the entry names the model ID, so a new model behind the alias reruns it
			const said = await textOf(
				{
					runPromptfoo: armRun({ baselineRuns: 0 }, false, [], 'claude-sonnet-6'),
					resolveModels: lists({ sonnet: 'claude-sonnet-6' }),
				},
				skill.folder,
				root,
				'--all',
			)
			expect(said).toContain('baseline rerun: two-prs — model changed')
		})

		it('keeps keying by the name passed for a harness that reports no model, and says so', async () => {
			const skill = goodSkill()
			const root = gitRepo()
			// the real model probe, which asks Codex nothing: its events name no model (#567)
			const codex = { resolveModels }
			const said = await textOf(
				{ ...codex, runPromptfoo: armRun({ baselineRuns: 0 }) },
				skill.folder,
				root,
				'--harness',
				'codex',
			)
			expect(said).toContain('(recorded by the name passed: the harness reported no model the runs ran on)')
			const latest = latestOf(root)
			expect(latest).toMatchObject({ model: 'default', modelRecordedBy: 'name' })
			expect(latest).not.toHaveProperty('actualModel')
			expect(expectedOf(skill).entries['two-prs']).not.toHaveProperty('actualModel')
			const path = join(skill.folder, 'SKILL.md')
			writeFileSync(path, `${readFileSync(path, 'utf8')}\nKeep each line under 80 characters.\n`)
			const again: Seen = { baselineRuns: 0 }
			await testWithOptions(
				{ ...codex, runPromptfoo: armRun(again) },
				skill.folder,
				root,
				'--harness',
				'codex',
				'--all',
			)
			expect(again.baselineRuns).toBe(0)
		})
	})

	it('going from 3 runs to 5 makes only the 2 baseline runs missing, and from 5 to 3 makes none (#568)', async () => {
		const skill = goodSkill()
		const root = gitRepo()
		const first: Seen = { baselineRuns: 0 }
		await test(skill.folder, armRun(first), root)
		expect(first.baselineRuns).toBe(3)
		const at = expectedOf(skill).entries['two-prs'].at
		// --estimate counts only the runs each case lacks (#923): 2 per case with the skill, and 2 baseline runs
		stdout.mockClear()
		await test(skill.folder, armRun({ baselineRuns: 0 }), root, '--all', '--runs', '5', '--estimate', ...whole)
		expect(JSON.parse(printed())).toMatchObject({ runs: 16 })
		// the 2 new baseline runs pass; the 3 reused did not
		const five: Seen = { baselineRuns: 0 }
		await test(skill.folder, armRun(five, true), root, '--all', '--runs', '5', '--accept', ...whole)
		expect(five.baselineRuns).toBe(2)
		expect(twoPrsVars(five)?.['__baselineRuns']).toBe('2')
		const latest = latestOf(root)
		expect(latest.baselineReused).toEqual([{ case: 'two-prs', from: at, runs: 3, added: 2 }])
		expect(latest.cases.find((item) => item.case === 'two-prs')?.criteria?.['C1']?.baseline).toEqual({
			passed: 2,
			ran: 5,
		})
		expect(expectedOf(skill).entries['two-prs'].baselineRuns).toBe(5)
		// back to 3 runs: nothing to add, and 2 of 5 is under the threshold's 2 of 3, so no baseline-passes
		const three: Seen = { baselineRuns: 0 }
		await test(skill.folder, armRun(three, true), root, '--all')
		expect(three.baselineRuns).toBe(0)
		const back = latestOf(root)
		expect(back.cases.find((item) => item.case === 'two-prs')?.criteria?.['C1']?.baseline).toEqual({
			passed: 2,
			ran: 5,
		})
		expect(back).not.toHaveProperty('baselinePasses')
	})

	describe('adding runs to saved ones (#923)', () => {
		const casesRun = 7
		const twoPrsOf = (root: string) => latestOf(root).cases.find((item) => item.case === 'two-prs')
		/** A repository whose first test saved 3 runs of every case; `two-prs` passed `passing` of them with the skill. */
		const saved = async (passing = 2, ...extra: string[]) => savedOf(goodSkill(), passing, ...extra)
		const savedOf = async (skill: ReturnType<typeof goodSkill>, passing: number, ...extra: string[]) => {
			const root = gitRepo()
			await test(skill.folder, armRun({ baselineRuns: 0, skillPass: (index) => index < passing }), root, ...extra)
			return { skill, root }
		}
		const toFive = async (
			{ skill, root }: { skill: { folder: string }; root: string },
			seen: Seen,
			...extra: string[]
		) => {
			stdout.mockClear()
			await test(skill.folder, armRun(seen), root, '--all', '--runs', '5', ...whole, ...extra)
		}

		it('makes 2 new runs per case going from 3 to 5, with and without the skill, and counts all 5', async () => {
			const at = await saved()
			const first = latestOf(at.root).at
			const seen: Seen = { baselineRuns: 0, skillPass: (index) => index === 0 }
			await toFive(at, seen)
			expect(seen.skillRuns).toBe(2 * casesRun)
			expect(seen.baselineRuns).toBe(2)
			expect(twoPrsVars(seen)?.['__armRuns']).toBe('{"skill":2}')
			const latest = latestOf(at.root)
			// 2 of the 3 saved runs and 1 of the 2 new pass: 3 of 5, more than half, as 5 from the start would decide
			expect(latest).toMatchObject({ runs: 5, threshold: 3, totalRuns: 2 * casesRun + 2 })
			expect(twoPrsOf(at.root)).toMatchObject({ status: 'pass', passed: 3, ran: 5 })
			expect(twoPrsOf(at.root)?.criteria?.['C1']).toMatchObject({ passed: 3, ran: 5 })
			expect(latest.trigger[0]).toMatchObject({ fired: 5, ran: 5, status: 'pass' })
			expect(latest.runsReused).toContainEqual({ case: 'two-prs', from: first, runs: 3, added: 2 })
			expect(latest.runsReused).toHaveLength(casesRun)
		})

		it('fails a case whose saved and new runs together pass too few', async () => {
			const at = await saved(2)
			await toFive(at, { baselineRuns: 0, skillPass: () => false })
			expect(twoPrsOf(at.root)).toMatchObject({ status: 'fail', passed: 2, ran: 5 })
		})

		it('keeps runs of a result no entry was written from, and adds to them again', async () => {
			const at = await saved(1, '--keep-going')
			expect(expectedOf(at.skill).entries).not.toHaveProperty('two-prs')
			const seen: Seen = { baselineRuns: 0 }
			await toFive(at, seen, '--case', 'trigger-1')
			const two: Seen = { baselineRuns: 0 }
			stdout.mockClear()
			await test(at.skill.folder, armRun(two), at.root, '--case', 'two-prs', '--runs', '5')
			expect(two).toMatchObject({ skillRuns: 2, baselineRuns: 2 })
			expect(twoPrsOf(at.root)).toMatchObject({ status: 'pass', passed: 3, ran: 5 })
			const seven: Seen = { baselineRuns: 0 }
			await test(at.skill.folder, armRun(seven), at.root, '--case', 'two-prs', '--runs', '7')
			expect(seven).toMatchObject({ skillRuns: 2, baselineRuns: 2 })
			expect(twoPrsOf(at.root)).toMatchObject({ passed: 5, ran: 7, runsReused: { runs: 5, added: 2 } })
		})

		it('says in the text report how many runs it reused, from which result, and how many are new', async () => {
			const at = await saved()
			const first = latestOf(at.root).at
			stdout.mockClear()
			const app = cli({ name: 'cyber-agentkit', version: '0.0.0', description: 'x', format: 'text' }).command(
				createSkillCommand({ ...offline, runPromptfoo: armRun({ baselineRuns: 0 }) }),
			)
			await app.parse([
				'node',
				'cyber-agentkit',
				'skill',
				'test',
				at.skill.folder,
				'--root',
				at.root,
				'--all',
				'--runs',
				'5',
				...whole,
			])
			expect(printed()).toContain(`runs reused: two-prs — 3 runs with the skill from the result of ${first}, 2 new`)
		})

		it('counts and prices only the new runs with --estimate, and says what it keeps', async () => {
			const at = await saved()
			stdout.mockClear()
			await test(at.skill.folder, armRun({ baselineRuns: 0 }), at.root, '--all', '--runs', '5', '--estimate', ...whole)
			const estimate = JSON.parse(printed())
			expect(estimate.runs).toBe(2 * casesRun + 2)
			expect(estimate.runsReused).toContainEqual(expect.objectContaining({ case: 'two-prs', runs: 3, added: 2 }))
			// no fake run cost anything, so each planned run takes the default price
			expect(estimate.estimate).toBeCloseTo((2 * casesRun + 2) * 0.18, 2)
		})

		const edit = (path: string, change: (text: string) => string) =>
			writeFileSync(path, change(readFileSync(path, 'utf8')))
		const evals = (folder: string) => join(folder, 'evals', 'evals.yaml')
		it.each([
			[
				'skill',
				(folder: string) => edit(join(folder, 'SKILL.md'), (text) => `${text}\nKeep each line short.\n`),
				[],
				'skill',
			],
			[
				'case',
				(folder: string) => writeFileSync(join(folder, 'evals', 'files', 'two-prs', 'prs.json'), '[1]'),
				[],
				'case',
			],
			[
				'checks',
				(folder: string) => edit(evals(folder), (text) => text.replace('"## Release notes"', '"## Notes"')),
				[],
				'checks',
			],
			['model', () => {}, ['--model', 'haiku'], 'model'],
			['judge', () => {}, ['--judge', 'opus'], 'judge'],
		])('runs all of them again when the %s changed', async (_what, change, extra, part) => {
			// only a case a judge grades depends on the judge
			const judged = goodEvals.replace('C2:\n', 'C2:\n    - judge: It lists no merge commit.\n')
			const at = await savedOf(goodSkill({ 'evals/evals.yaml': judged }), 2)
			change(at.skill.folder)
			const seen: Seen = { baselineRuns: 0 }
			await toFive(at, seen, ...extra)
			// a model change reaches all 7 cases; any other here reaches two-prs alone, so the 6 trigger cases, which read
			// only the description, still make 2 new runs each
			expect(seen.skillRuns).toBe(part === 'model' ? 5 * casesRun : 5 + 2 * 6)
			expect(twoPrsOf(at.root)).toMatchObject({ ran: 5 })
			expect(twoPrsOf(at.root)).not.toHaveProperty('runsReused')
			expect(latestOf(at.root).runsRerun?.find((item) => item.case === 'two-prs')?.reason).toContain(part)
		})

		it('keeps no runs of a saved result that records nothing to compare with', async () => {
			const at = await saved()
			const results = join(at.root, '.agents', 'skill-design', 'results', 'release-notes', 'latest.json')
			const latest = JSON.parse(readFileSync(results, 'utf8'))
			delete latest.inputs.runRecords
			writeFileSync(results, JSON.stringify(latest))
			const file = expectedOf(at.skill)
			for (const entry of Object.values(file.entries) as { hashes: { run?: unknown } }[]) delete entry.hashes.run
			writeFileSync(join(at.skill.folder, 'evals', 'expected.json'), JSON.stringify(file))
			const seen: Seen = { baselineRuns: 0 }
			await toFive(at, seen)
			expect(seen.skillRuns).toBe(5 * casesRun)
		})

		it('makes no run and stales no case for a saved result with fewer runs than the current count', async () => {
			const at = await saved(3, '--runs', '1')
			const seen: Seen = { baselineRuns: 0 }
			await test(at.skill.folder, armRun(seen), at.root)
			expect(seen.skillRuns).toBeUndefined()
		})

		it('keeps the saved runs through a resume after the usage limit', async () => {
			const at = await saved()
			const limit = "You've hit your 5-hour limit · resets 4:40am (America/Los_Angeles)"
			const inner = armRun({ baselineRuns: 0 })
			// the usage limit ends the second new run of each case and arm
			const limited: PromptfooRun = async (folder, config, out) => {
				const ran = await inner(folder, config, out)
				if (!('output' in ran)) return ran
				for (const row of (ran.output as { results: { results: Record<string, any>[] } }).results.results)
					if (row['repeatIndex'] === 1 && !row['response'].metadata.skipped) {
						row['response'].error = `limit reached: ${limit}`
						row['response'].metadata.limitReached = { text: limit, started: false }
					}
				return ran
			}
			await test(at.skill.folder, limited, at.root, '--all', '--runs', '5', ...whole)
			const resumed: { description: string; vars: Record<string, string> }[] = []
			const finish: PromptfooRun = async (folder, config) => {
				const tests = parse(readFileSync(join(folder, config), 'utf8'))['tests'] as typeof resumed
				resumed.push(...tests)
				const results = tests.flatMap((item) =>
					(JSON.parse(item.vars['__arms'] ?? '[]') as string[]).map((arm) => {
						const ids = Object.keys(JSON.parse(item.vars['rubrics'] ?? '{}'))
						return {
							provider: { label: arm === 'skill' ? 'with-skill' : 'baseline' },
							testCase: { description: item.description, vars: item.vars },
							repeatIndex: 0,
							response: {
								output: 'x',
								metadata: {
									fired: !/commit|review|summarize/i.test(item.vars['prompt'] ?? ''),
									checks: Object.fromEntries(ids.map((id) => [id, { pass: true }])),
								},
							},
							gradingResult: { componentResults: ids.map((metric) => ({ pass: true, assertion: { metric } })) },
						}
					}),
				)
				return { output: { results: { results } } }
			}
			await test(at.skill.folder, finish, at.root, '--resume')
			// two-prs lacks its second new run; the trigger cases of the round never started lack both new runs, no more
			expect(resumed.filter((item) => item.description === 'two-prs').map((item) => item.vars['__run'])).toEqual(['2'])
			expect(resumed).toHaveLength(1 + 2 * (casesRun - 1))
			expect(latestOf(at.root)).not.toHaveProperty('incomplete')
			expect(twoPrsOf(at.root)).toMatchObject({ passed: 4, ran: 5, runsReused: { runs: 3, added: 2 } })
		})

		it('runs afresh at a count no larger than the saved one', async () => {
			const at = await saved()
			const seen: Seen = { baselineRuns: 0 }
			await test(at.skill.folder, armRun(seen), at.root, '--all')
			expect(seen.skillRuns).toBe(3 * casesRun)
		})
	})

	it('names the part of the key that changed when a recorded baseline runs again, in --estimate and the report (#562)', async () => {
		const skill = goodSkill()
		const root = gitRepo()
		await test(skill.folder, armRun({ baselineRuns: 0 }), root)
		const textApp = () =>
			cli({ name: 'cyber-agentkit', version: '0.0.0', description: 'x', format: 'text' }).command(
				createSkillCommand({ ...offline, runPromptfoo: armRun({ baselineRuns: 0 }) }),
			)
		const argv = ['node', 'cyber-agentkit', 'skill', 'test', skill.folder, '--root', root, '--all']
		stdout.mockClear()
		await textApp().parse([...argv, '--model', 'claude-haiku-5-5', '--estimate'])
		expect(printed()).toContain('baseline rerun: two-prs — model changed')
		stdout.mockClear()
		await textApp().parse([...argv, '--model', 'claude-haiku-5-5'])
		expect(printed()).toContain('baseline rerun: two-prs — model changed')
		expect(latestOf(root).baselineRerun).toEqual([{ case: 'two-prs', reason: 'model changed' }])
	})

	it("keys a baseline on the name of a Skill call promptfoo's provider left as an object (#579)", async () => {
		const skill = goodSkill()
		const pluginRoot = join(skill.folder, '..', '..')
		mkdirSync(join(pluginRoot, '.claude-plugin'), { recursive: true })
		writeFileSync(join(pluginRoot, '.claude-plugin', 'plugin.json'), JSON.stringify({ name: 'kit' }))
		mkdirSync(join(pluginRoot, 'skills', 'code'), { recursive: true })
		writeFileSync(
			join(pluginRoot, 'skills', 'code', 'SKILL.md'),
			'---\nname: code\ndescription: Write code.\n---\nCode.\n',
		)
		const root = gitRepo()
		const calls = [{ name: 'kit:code', input: { skill: 'kit:code' }, is_error: false, source: 'tool' }]
		await test(skill.folder, armRun({ baselineRuns: 0 }, false, calls), root)
		expect(latestOf(root).baselineCalls).toEqual({ 'two-prs': ['kit:code'] })
		expect(Object.keys(expectedOf(skill).entries['two-prs'].hashes.baselineSkills)).toEqual(['code'])
	})

	it('still saves the result when its baseline keys cannot be built after the runs (#579)', async () => {
		const skill = goodSkill()
		const root = gitRepo()
		keysFail.on = true
		try {
			await test(skill.folder, armRun({ baselineRuns: 0 }), root)
		} finally {
			keysFail.on = false
		}
		expect(stderr.mock.calls.join('')).toContain('warning: baseline-keys-failed:')
		expect(stderr.mock.calls.join('')).toContain('keys broke')
		const latest = latestOf(root)
		expect(latest.cases.find((item) => item.case === 'two-prs')).toBeDefined()
		expect(latest.inputs).not.toHaveProperty('baselines')
	})

	it('keys a baseline on only the other skills its runs called, and names the one that changed (#566)', async () => {
		const skill = goodSkill()
		const pluginRoot = join(skill.folder, '..', '..')
		const write = (path: string, text: string) => {
			mkdirSync(dirname(join(pluginRoot, path)), { recursive: true })
			writeFileSync(join(pluginRoot, path), text)
		}
		write('.claude-plugin/plugin.json', JSON.stringify({ name: 'kit' }))
		write('skills/code/SKILL.md', '---\nname: code\ndescription: Write code.\n---\nCode.\n')
		write('skills/code/scripts/rules.mjs', 'v1')
		write('skills/other/SKILL.md', '---\nname: other\ndescription: Do other things.\n---\nOther.\n')
		write('skills/other/scripts/rules.mjs', 'v1')
		const root = gitRepo()
		await test(skill.folder, armRun({ baselineRuns: 0 }, false, ['kit:code']), root)
		expect(Object.keys(expectedOf(skill).entries['two-prs'].hashes.baselineSkills)).toEqual(['code'])
		// a skill no baseline run called: its scripts and body change, and the baseline is reused
		write('skills/other/scripts/rules.mjs', 'v2')
		write('skills/other/SKILL.md', '---\nname: other\ndescription: Do other things.\n---\nOther, rebuilt.\n')
		const uncalled: Seen = { baselineRuns: 0 }
		await test(skill.folder, armRun(uncalled, false, ['kit:code']), root, '--all')
		expect(uncalled.baselineRuns).toBe(0)
		expect(latestOf(root).baselineReused).toEqual([{ case: 'two-prs', from: expect.any(String), runs: 3 }])
		// the skill its runs called changes: the baseline runs again, and the report names the skill
		write('skills/code/scripts/rules.mjs', 'v2')
		const textApp = () =>
			cli({ name: 'cyber-agentkit', version: '0.0.0', description: 'x', format: 'text' }).command(
				createSkillCommand({ ...offline, runPromptfoo: armRun({ baselineRuns: 0 }) }),
			)
		stdout.mockClear()
		await textApp().parse([
			'node',
			'cyber-agentkit',
			'skill',
			'test',
			skill.folder,
			'--root',
			root,
			'--all',
			'--estimate',
		])
		expect(printed()).toContain('baseline rerun: two-prs — skill code changed')
		const called: Seen = { baselineRuns: 0 }
		await test(skill.folder, armRun(called), root, '--all', '--accept')
		expect(called.baselineRuns).toBe(3)
		expect(latestOf(root).baselineRerun).toEqual([{ case: 'two-prs', reason: 'skill code changed' }])
		// that run called no other skill, so its key covers none, and a change to code's scripts now reruns nothing
		expect(expectedOf(skill).entries['two-prs'].hashes).not.toHaveProperty('baselineSkills')
		write('skills/code/scripts/rules.mjs', 'v3')
		const after: Seen = { baselineRuns: 0 }
		await test(skill.folder, armRun(after), root, '--all')
		expect(after.baselineRuns).toBe(0)
		expect(latestOf(root).baselineReused).toEqual([{ case: 'two-prs', from: expect.any(String), runs: 3 }])
		// a description changes: every baseline runs again
		write('skills/other/SKILL.md', '---\nname: other\ndescription: Do other things well.\n---\nOther.\n')
		const described: Seen = { baselineRuns: 0 }
		await test(skill.folder, armRun(described), root, '--all')
		expect(described.baselineRuns).toBe(3)
		expect(latestOf(root).baselineRerun).toEqual([{ case: 'two-prs', reason: 'file skills/other/SKILL.md changed' }])
	})

	it('keys a baseline on the other skills whose files its runs opened, and on every one when they cannot tell (#830)', async () => {
		const skill = goodSkill()
		const pluginRoot = join(skill.folder, '..', '..')
		const write = (path: string, text: string) => {
			mkdirSync(dirname(join(pluginRoot, path)), { recursive: true })
			writeFileSync(join(pluginRoot, path), text)
		}
		write('.claude-plugin/plugin.json', JSON.stringify({ name: 'kit' }))
		for (const name of ['code', 'other'])
			write(`skills/${name}/SKILL.md`, `---\nname: ${name}\ndescription: x\n---\nv1\n`)
		const root = gitRepo()
		const run = async (opened: string[] | null) => {
			const seen: Seen = { baselineRuns: 0 }
			await test(skill.folder, armRun(seen, false, [], undefined, opened), root, '--all', '--accept', ...whole)
			return seen.baselineRuns
		}
		const keyed = () => Object.keys(expectedOf(skill).entries['two-prs'].hashes.baselineSkills ?? {})
		expect(await run(['skills/code'])).toBe(3)
		expect(latestOf(root).baselineOpened).toEqual({ 'two-prs': ['skills/code'] })
		expect(keyed()).toEqual(['code'])
		write('skills/other/SKILL.md', '---\nname: other\ndescription: x\n---\nv2\n')
		expect(await run(null)).toBe(0)
		// the skill its runs opened changes: they run again, and this time cannot tell what they opened
		write('skills/code/SKILL.md', '---\nname: code\ndescription: x\n---\nv2\n')
		expect(await run(null)).toBe(3)
		expect(latestOf(root).baselineRerun).toEqual([{ case: 'two-prs', reason: 'skill code changed' }])
		expect(latestOf(root)).not.toHaveProperty('baselineOpened')
		expect(keyed()).toEqual(['code', 'other'])
		expect(await run([])).toBe(0)
	})

	it('keys a baseline on the plugin files its runs opened, and names the one that changed (#869)', async () => {
		const skill = goodSkill()
		const pluginRoot = join(skill.folder, '..', '..')
		const write = (path: string, text: string) => {
			mkdirSync(dirname(join(pluginRoot, path)), { recursive: true })
			writeFileSync(join(pluginRoot, path), text)
		}
		write('.claude-plugin/plugin.json', JSON.stringify({ name: 'kit' }))
		write('references/shared.md', 'v1')
		write('GLOSSARY.md', 'v1')
		const root = gitRepo()
		const run = async () => {
			const seen: Seen = { baselineRuns: 0 }
			const runner = armRun(seen, false, [], undefined, [], ['references/shared.md'])
			await test(skill.folder, runner, root, '--all', '--accept', ...whole)
			return seen.baselineRuns
		}
		expect(await run()).toBe(3)
		expect(latestOf(root).baselineOpenedFiles).toEqual({ 'two-prs': ['references/shared.md'] })
		expect(expectedOf(skill).entries['two-prs'].hashes.baselineOpened).toEqual(['references/shared.md'])
		write('GLOSSARY.md', 'v2')
		expect(await run()).toBe(0)
		write('references/shared.md', 'v2')
		expect(await run()).toBe(3)
		expect(latestOf(root).baselineRerun).toEqual([{ case: 'two-prs', reason: 'file references/shared.md changed' }])
	})

	it('does not reuse a baseline against another version of the skill', async () => {
		const skill = goodSkill()
		const root = gitRepo()
		await test(skill.folder, armRun({ baselineRuns: 0 }), root)
		const other = goodSkill()
		const seen: Seen = { baselineRuns: 0 }
		await test(skill.folder, armRun(seen), root, '--all', '--baseline', other.folder)
		expect(seen.baselineRuns).toBe(3)
	})

	describe('grading a baseline again when only its checks changed (#565)', () => {
		/** `goodEvals` with C1 decided by a judge alone, and C2 by a check the run decides. */
		const judgedEvals = goodEvals.replace('    - contains: "## Release notes"', '    - judge: Pass when it has notes.')
		type Graded = Seen & { graded: number }
		/**
		 * A fake promptfoo for both a test and a regrade. A test's run decides each criterion its assertions name: the
		 * skill's pass, the baseline's fail. A regrade's judge passes every saved reply it is given.
		 */
		const run =
			(seen: Graded): PromptfooRun =>
			async (folder, config) => {
				const parsed: Record<string, unknown> = parse(readFileSync(join(folder, config), 'utf8'))
				const tests = parsed['tests'] as {
					description: string
					vars: { kind?: string; __arms?: string; reply?: string }
					assert: { metric: string }[]
				}[]
				if ((parsed['providers'] as unknown[]).includes('echo')) {
					seen.graded += tests.length
					const results = tests.map((test) => ({
						testCase: { description: test.description },
						response: { output: test.vars.reply },
						gradingResult: {
							componentResults: test.assert.map((a) => ({ pass: true, assertion: { metric: a.metric } })),
						},
					}))
					return { output: { results: { results } } }
				}
				seen.config = everyRound(seen.config, parsed)
				const labels = (parsed['providers'] as { label: string }[]).map((provider) => provider.label)
				const results = tests.flatMap((test) =>
					labels.flatMap((label) =>
						Array.from({ length: 3 }, (_, repeatIndex) => {
							const arm = label === 'with-skill' ? 'skill' : 'baseline'
							const arms = test.vars.__arms ? (JSON.parse(test.vars.__arms) as string[]) : undefined
							const skipped = (test.vars.kind === 'trigger' && arm !== 'skill') || (arms && !arms.includes(arm))
							if (!skipped && arm === 'baseline') seen.baselineRuns++
							const pass = arm === 'skill'
							const ids = test.assert.map((a) => a.metric).filter((id) => id !== 'fired')
							return {
								provider: { label },
								testCase: { description: test.description },
								repeatIndex,
								response: skipped
									? { output: '', metadata: { arm, skipped: true } }
									: {
											output: `${arm} reply ${repeatIndex + 1}`,
											metadata: {
												fired: !/review|commit|summarize/.test(JSON.stringify(test)),
												checks: Object.fromEntries(ids.map((id) => [id, { pass }])),
											},
										},
								gradingResult: { componentResults: ids.map((metric) => ({ pass, assertion: { metric } })) },
							}
						}),
					),
				)
				return { output: { results: { results } } }
			}
		const fresh = (): Graded => ({ baselineRuns: 0, graded: 0 })
		const editEvals = (skill: { folder: string }, change: (text: string) => string) => {
			const path = join(skill.folder, 'evals', 'evals.yaml')
			writeFileSync(path, change(readFileSync(path, 'utf8')))
		}
		const textTest = async (skill: { folder: string }, root: string, seen: Graded, ...extra: string[]) => {
			stdout.mockClear()
			const app = cli({ name: 'cyber-agentkit', version: '0.0.0', description: 'x', format: 'text' }).command(
				createSkillCommand({ ...offline, runPromptfoo: run(seen) }),
			)
			await app.parse(['node', 'cyber-agentkit', 'skill', 'test', skill.folder, '--root', root, '--all', ...extra])
			return printed()
		}
		const c1Baseline = (root: string) =>
			latestOf(root).cases.find((item) => item.case === 'two-prs')?.criteria?.['C1']?.baseline

		it('grades the saved baseline replies again, running no baseline, when only a judge rubric changed', async () => {
			const skill = goodSkill({ 'evals/evals.yaml': judgedEvals })
			const root = gitRepo()
			const first = fresh()
			await test(skill.folder, run(first), root)
			expect(first.baselineRuns).toBe(3)
			expect(c1Baseline(root)).toEqual({ passed: 0, ran: 3 })
			const recorded = expectedOf(skill).entries['two-prs']
			editEvals(skill, (text) => text.replace('Pass when it has notes.', 'Pass when it names each PR by number.'))
			// --estimate prices no baseline run for the case, and says its saved runs are graded again
			expect(await textTest(skill, root, fresh(), '--estimate')).toContain(
				'baseline regrade: two-prs — the checks of C1 changed; the saved runs without the skill are graded again, with judge calls only',
			)
			const second = fresh()
			const report = await textTest(skill, root, second)
			expect(second.baselineRuns).toBe(0)
			expect(second.graded).toBe(3)
			expect(report).toContain(
				'baseline regraded: two-prs — C1 graded again on its 3 saved runs without the skill, with the current checks',
			)
			const latest = latestOf(root)
			expect(latest.baselineRegraded).toEqual([{ case: 'two-prs', criteria: ['C1'], runs: 3, from: recorded.at }])
			expect(latest).not.toHaveProperty('baselineRerun')
			// C1's baseline count is the judge's now, C2's the one recorded
			expect(c1Baseline(root)).toEqual({ passed: 3, ran: 3 })
			expect(latest.cases.find((item) => item.case === 'two-prs')?.criteria?.['C2']?.baseline).toEqual({
				passed: 0,
				ran: 3,
			})
			// the graded replies are kept with the new result, so the next edit grades them again too
			editEvals(skill, (text) => text.replace('names each PR by number.', 'names each PR by number and title.'))
			const third = fresh()
			await test(skill.folder, run(third), root, '--all')
			expect(third.baselineRuns).toBe(0)
			expect(third.graded).toBe(3)
			// with nothing changed, the baseline is reused as it is, with no judge call
			const fourth = fresh()
			await test(skill.folder, run(fourth), root, '--all')
			expect(fourth).toMatchObject({ baselineRuns: 0, graded: 0 })
			expect(c1Baseline(root)).toEqual({ passed: 3, ran: 3 })
		})

		it("still runs a fresh baseline when the case's prompt changed", async () => {
			const skill = goodSkill({ 'evals/evals.yaml': judgedEvals })
			const root = gitRepo()
			await test(skill.folder, run(fresh()), root)
			editEvals(skill, (text) =>
				text
					.replace('prompt: write the notes', 'prompt: write the notes for 2.0')
					.replace('Pass when it has notes.', 'Pass when it names each PR.'),
			)
			const seen = fresh()
			expect(await textTest(skill, root, seen)).toContain('baseline rerun: two-prs — case changed')
			expect(seen).toMatchObject({ baselineRuns: 3, graded: 0 })
		})

		it('runs a fresh baseline when a check that needs the run changed, and names that as the reason', async () => {
			const skill = goodSkill({ 'evals/evals.yaml': judgedEvals })
			const root = gitRepo()
			await test(skill.folder, run(fresh()), root)
			editEvals(skill, (text) => text.replace('not-regex: "Merge (pull request|branch)"', 'file-exists: NOTES.md'))
			const reason =
				'the checks of C2 changed, and C2 has a check other than `judge`, which needs the run itself, not its saved reply'
			expect(await textTest(skill, root, fresh(), '--estimate')).toContain(`baseline rerun: two-prs — ${reason}`)
			const seen = fresh()
			expect(await textTest(skill, root, seen)).toContain(`baseline rerun: two-prs — ${reason}`)
			expect(seen).toMatchObject({ baselineRuns: 3, graded: 0 })
			expect(latestOf(root).baselineRerun).toEqual([{ case: 'two-prs', reason }])
		})
	})

	describe('--no-baseline', () => {
		it('runs only the arm with the skill and records that it ran without a baseline', async () => {
			const skill = goodSkill()
			const root = gitRepo()
			const seen: Seen = { baselineRuns: 0 }
			await test(skill.folder, armRun(seen, true), root, '--no-baseline')
			expect(((seen.config?.['providers'] ?? []) as { label: string }[]).map((item) => item.label)).toEqual([
				'with-skill',
			])
			expect(seen.baselineRuns).toBe(0)
			const latest = latestOf(root)
			expect(latest).toMatchObject({ noBaseline: true, baseline: 'not run: the test ran with --no-baseline' })
			expect(latest.totalRuns).toBe(21)
			// no baseline, so nothing is too easy without the skill
			expect(latest).not.toHaveProperty('baselinePasses')
			expect(latest.criteria.find((item) => item.id === 'C1')).not.toHaveProperty('baseline')
			// its entry records no baseline, so a later run does not reuse one
			const entry = expectedOf(skill).entries['two-prs']
			expect(entry.criteria.C1).not.toHaveProperty('baseline')
			expect(entry.hashes).not.toHaveProperty('baseline')
		})

		it('reports baseline-passes without it, and none with it', async () => {
			const skill = goodSkill()
			const root = gitRepo()
			await test(skill.folder, armRun({ baselineRuns: 0 }, true), root, '--all')
			expect(latestOf(root).baselinePasses?.length).toBeGreaterThan(0)
			await test(skill.folder, armRun({ baselineRuns: 0 }, true), root, '--all', '--no-baseline')
			expect(latestOf(root)).not.toHaveProperty('baselinePasses')
		})

		it('is priced in --estimate as the arm with the skill alone', async () => {
			const skill = goodSkill()
			const root = gitRepo()
			await test(skill.folder, armRun({ baselineRuns: 0 }), root, '--estimate')
			expect(JSON.parse(printed())).toMatchObject({ runs: 24 })
			stdout.mockClear()
			await test(skill.folder, armRun({ baselineRuns: 0 }), root, '--estimate', '--no-baseline')
			expect(JSON.parse(printed())).toMatchObject({ runs: 21, estimate: 3.78 })
		})

		it('is refused with --baseline, with --resume, and on the plugin-eval backend', async () => {
			const skill = goodSkill()
			const root = gitRepo()
			const said = () => stderr.mock.calls.map(([chunk]) => String(chunk)).join('')
			expect(await test(skill.folder, fakeRun({}), root, '--no-baseline', '--baseline', goodSkill().folder)).toBe(2)
			expect(said()).toContain('error: baseline-conflict:')
			expect(await test(skill.folder, fakeRun({}), root, '--resume', '--no-baseline')).not.toBe(0)
			expect(said()).toContain('resume-options')
			expect(await test(skill.folder, fakeRun({}), root, '--no-baseline', '--backend', 'plugin-eval')).toBe(2)
			expect(said()).toContain('error: unsupported-backend:')
		})
	})
})

describe('skill test batches (#620)', () => {
	const limitText = "You've hit your 5-hour limit · resets 4:40am (America/Los_Angeles)"
	const gitRepo = () => {
		const root = mkdtempSync(join(tmpdir(), 'skill-batches-repo-'))
		mkdirSync(join(root, '.git'))
		return root
	}
	const expectedOf = (skill: { folder: string }) =>
		Object.keys(JSON.parse(readFileSync(join(skill.folder, 'evals', 'expected.json'), 'utf8')).entries)
	/** The cases each run of the fake promptfoo was given, in order. */
	const recording = (inner: PromptfooRun = fakeRun({}), seen: string[][] = []) => {
		const run: PromptfooRun = async (folder, config, out) => {
			const parsed: Record<string, unknown> = parse(readFileSync(join(folder, config), 'utf8'))
			seen.push((parsed['tests'] as { description: string }[]).map((item) => item.description))
			return inner(folder, config, out)
		}
		return { run, seen }
	}
	const triggers = ['trigger-1', 'trigger-2', 'trigger-3', 'trigger-4', 'trigger-5', 'trigger-6']

	it('splits a test over the budget, runs the first batch, saves its passing cases, and prints the next line', async () => {
		const skill = goodSkill()
		const { run, seen } = recording()
		const app = cli({ name: 'cyber-agentkit', version: '0.0.0', description: 'x', format: 'text' }).command(
			createSkillCommand({ ...offline, runPromptfoo: run }),
		)
		const root = gitRepo()
		const code = await app
			.parse<number | undefined>([
				'node',
				'cyber-agentkit',
				'skill',
				'test',
				skill.folder,
				'--root',
				root,
				'--batch-runs',
				'9',
			])
			.then((value) => (typeof value === 'number' ? value : 0))
		expect(code).toBe(0)
		expect(seen).toEqual([['two-prs']])
		expect(expectedOf(skill)).toEqual(['two-prs'])
		const out = printed()
		expect(out).toContain('batch 1 of 2 done, and its passing cases are saved')
		expect(out).toContain(`cyber-agentkit skill test ${skill.folder}\` for the next batch`)
		expect(stderr.mock.calls.join('')).toContain('skill test: batch 1 of 2')
	})

	it('runs the next batch with a plain rerun, which runs the cases left only', async () => {
		const skill = goodSkill()
		const root = gitRepo()
		await test(skill.folder, recording().run, root, '--batch-runs', '9')
		const { run, seen } = recording()
		expect(await test(skill.folder, run, root, '--batch-runs', '9')).toBe(0)
		expect(seen).toEqual([['trigger-1', 'trigger-2', 'trigger-3']])
		expect(expectedOf(skill)).toEqual(['two-prs'])
		const last = recording()
		expect(await test(skill.folder, last.run, root, '--batch-runs', '9')).toBe(0)
		expect(last.seen).toEqual([['trigger-1', 'trigger-2', 'trigger-3']])
		expect(expectedOf(skill)).toEqual(['two-prs'])
	})

	it('runs every batch one after another with --batches all, and answers with each', async () => {
		const skill = goodSkill()
		const { run, seen } = recording()
		stdout.mockClear()
		expect(await test(skill.folder, run, gitRepo(), '--batch-runs', '9', '--batches', 'all')).toBe(0)
		expect(seen).toEqual([
			['two-prs'],
			['trigger-1', 'trigger-2', 'trigger-3'],
			['trigger-4', 'trigger-5', 'trigger-6'],
		])
		expect(expectedOf(skill).sort()).toEqual([...triggers, 'two-prs'])
		const answer = JSON.parse(printed())
		expect(answer.batches).toHaveLength(3)
		expect(answer.batch).toMatchObject({ number: 3, of: 3 })
	})

	it('does not save a failing first batch, so a rerun covers the failure', async () => {
		const skill = goodSkill()
		const root = gitRepo()
		expect(await test(skill.folder, recording(fakeRun({}, false)).run, root, '--batch-runs', '9')).toBe(1)
		expect(existsSync(join(skill.folder, 'evals', 'expected.json'))).toBe(false)
		const { run, seen } = recording()
		expect(await test(skill.folder, run, root, '--batch-runs', '9')).toBe(0)
		expect(seen).toEqual([['two-prs']])
	})

	it('stops after the batch the usage limit cuts off, and names the resume line', async () => {
		const skill = goodSkill()
		const root = gitRepo()
		const calls: number[] = []
		const limited: PromptfooRun = async (folder, config, out) => {
			const ran = await fakeRun({})(folder, config, out)
			calls.push(calls.length)
			if (calls.length !== 2 || !('output' in ran)) return ran
			for (const item of (ran.output as { results: { results: Record<string, any>[] } }).results.results)
				if (item['repeatIndex'] === 2) {
					item['response'].error = `limit reached: ${limitText}`
					item['response'].metadata.limitReached = { text: limitText, started: false }
				}
			return ran
		}
		expect(await test(skill.folder, limited, root, '--batch-runs', '9', '--batches', 'all')).toBe(1)
		expect(calls).toHaveLength(2)
		const answer = JSON.parse(printed())
		expect(answer.batches).toHaveLength(2)
		expect(answer.batch).toMatchObject({
			number: 2,
			of: 3,
			notRunYet: { cases: ['trigger-4', 'trigger-5', 'trigger-6'], reason: 'the usage limit stopped the test' },
		})
	})

	it('splits by the cost ceiling too, from --batch-cost', async () => {
		const skill = goodSkill()
		const { run, seen } = recording()
		// 0.18 a run by default: $1 holds 5 runs, so a trigger case (3 runs) goes alone
		expect(await test(skill.folder, run, gitRepo(), '--batch-cost', '1', '--batch-runs', '1000')).toBe(0)
		expect(seen).toEqual([['two-prs']])
	})

	it('makes no batch of a test within its budget', async () => {
		const skill = goodSkill()
		const { run, seen } = recording()
		expect(await test(skill.folder, run, gitRepo(), '--batch-runs', '1000', '--batch-cost', '1000')).toBe(0)
		expect(seen).toEqual([['two-prs'], triggers.slice(0, 4), triggers.slice(4)])
		expect(printed()).not.toContain('"batch"')
	})

	it('uses the budget as the ceiling by default', async () => {
		const skill = goodSkill()
		const { run, seen } = recording()
		expect(await test(skill.folder, run, gitRepo(), '--budget-runs', '12', '--batch-cost', '1000')).toBe(0)
		expect(seen).toEqual([['two-prs']])
	})

	it('shows the batches in --estimate and runs nothing', async () => {
		const skill = goodSkill()
		const { run, seen } = recording()
		stdout.mockClear()
		expect(await test(skill.folder, run, gitRepo(), '--estimate', '--batch-runs', '9')).toBe(0)
		expect(seen).toEqual([])
		const answer = JSON.parse(printed())
		expect(answer.runs).toBe(6)
		expect(answer.batches.batches.map((item: { cases: string[] }) => item.cases)).toEqual([
			['two-prs'],
			['trigger-1', 'trigger-2', 'trigger-3'],
		])
	})

	const latestOf = (root: string): TestResult =>
		JSON.parse(readFileSync(join(root, '.agents', 'skill-design', 'results', 'release-notes', 'latest.json'), 'utf8'))

	it('leaves the last test holding every case --batches all ran (#638)', async () => {
		const skill = goodSkill()
		const root = gitRepo()
		const { run, seen } = recording()
		stderr.mockClear()
		expect(await test(skill.folder, run, root, '--batch-runs', '9', '--batches', 'all')).toBe(0)
		const latest = latestOf(root)
		expect(latest.cases.map((item) => item.case)).toEqual(seen.flat())
		expect(seen.flat()).toEqual([
			'two-prs',
			'trigger-1',
			'trigger-2',
			'trigger-3',
			'trigger-4',
			'trigger-5',
			'trigger-6',
		])
		expect(latest.criteria.filter((item) => item.id === 'C1')).toEqual([
			expect.objectContaining({ status: 'pass', ran: 3 }),
		])
		expect(latest.partial?.cases).toEqual(expect.arrayContaining(['trigger-1', 'two-prs']))
		const replies = JSON.parse(
			readFileSync(join(root, '.agents', 'skill-design', 'results', 'release-notes', latest.replies as string), 'utf8'),
		) as { case: string }[]
		expect(replies.some((item) => item.case === 'trigger-1')).toBe(true)
		expect(replies.some((item) => item.case === 'two-prs')).toBe(true)
		expect(stderr.mock.calls.join('')).toContain('skill test: batch 1 of 3')
		expect(expectedOf(skill).sort()).toEqual([...triggers, 'two-prs'])
	})

	it('writes on accept of the combined result the entries each batch saved, so no case goes stale (#878)', async () => {
		const skill = optedInSkill()
		const root = gitRepo()
		const entries = () =>
			JSON.parse(readFileSync(join(skill.folder, 'evals', 'expected.json'), 'utf8')).entries as Record<
				string,
				{ hashes: { basis?: string; outside?: string } }
			>
		const hashes = () => Object.fromEntries(Object.entries(entries()).map(([id, entry]) => [id, entry.hashes]))
		const { run, seen } = recording()
		expect(await test(skill.folder, run, root, '--batch-runs', '9', '--batches', 'all')).toBe(0)
		expect(seen.length).toBeGreaterThan(1)
		const saved = hashes()
		expect(Object.values(saved)).toContainEqual(
			expect.objectContaining({ basis: 'edges', outside: expect.any(String) }),
		)
		expect(await sub('accept', skill.folder, root)).toBe(0)
		expect(hashes()).toMatchObject(saved)
		const again = recording()
		expect(await test(skill.folder, again.run, root, ...whole)).toBe(0)
		expect(again.seen.flat().filter((id) => id in saved)).toEqual([])
	})

	it('leaves the last test holding the prefix a usage limit finished (#638)', async () => {
		const skill = goodSkill()
		const root = gitRepo()
		const calls: number[] = []
		const { run, seen } = recording(async (folder, config, out) => {
			const ran = await fakeRun({})(folder, config, out)
			calls.push(calls.length)
			if (calls.length !== 2 || !('output' in ran)) return ran
			for (const item of (ran.output as { results: { results: Record<string, any>[] } }).results.results)
				if (item['repeatIndex'] === 2) {
					item['response'].error = `limit reached: ${limitText}`
					item['response'].metadata.limitReached = { text: limitText, started: false }
				}
			return ran
		})
		expect(await test(skill.folder, run, root, '--batch-runs', '9', '--batches', 'all')).toBe(1)
		expect(calls).toHaveLength(2)
		const latest = latestOf(root)
		expect(latest.cases.map((item) => item.case)).toEqual(seen.flat())
		expect(seen.flat()).toEqual(['two-prs', 'trigger-1', 'trigger-2', 'trigger-3'])
		expect(latest.cases.some((item) => item.case === 'trigger-4')).toBe(false)
		expect(latest.incomplete?.options?.cases).toEqual(seen[1])
		expect(latest.incomplete?.left.length).toBeGreaterThan(0)
	})

	it('runs only the cases still left on a later plain rerun (#638)', async () => {
		const skill = goodSkill()
		const root = gitRepo()
		await test(skill.folder, recording(fakeRun({}, false)).run, root, '--batch-runs', '9', '--batches', 'all')
		expect(latestOf(root).cases.map((item) => item.case)).toEqual(['two-prs'])
		expect(existsSync(join(skill.folder, 'evals', 'expected.json'))).toBe(false)
		const { run, seen } = recording()
		expect(await test(skill.folder, run, root, '--batch-runs', '9')).toBe(0)
		expect(seen).toEqual([['two-prs']])
	})

	it('takes no --resume with a batch option, and refuses a bad one', async () => {
		const skill = goodSkill()
		const root = gitRepo()
		expect(await test(skill.folder, fakeRun({}), root, '--resume', '--batches', 'all')).toBe(2)
		expect(stderr.mock.calls.join('')).toContain('resume-options')
		expect(await test(skill.folder, fakeRun({}), root, '--batches', 'some')).toBe(2)
		expect(await test(skill.folder, fakeRun({}), root, '--batch-runs', '0')).toBe(2)
		expect(await test(skill.folder, fakeRun({}), root, '--batch-cost', '-1')).toBe(2)
	})
})

describe('skill test phases (#639)', () => {
	const gitRepo = () => {
		const root = mkdtempSync(join(tmpdir(), 'skill-phases-repo-'))
		mkdirSync(join(root, '.git'))
		return root
	}
	const recording = (inner: PromptfooRun = fakeRun({}), seen: string[][] = []) => {
		const run: PromptfooRun = async (folder, config, out) => {
			const parsed: Record<string, unknown> = parse(readFileSync(join(folder, config), 'utf8'))
			seen.push((parsed['tests'] as { description: string }[]).map((item) => item.description))
			return inner(folder, config, out)
		}
		return { run, seen }
	}
	const latestOf = (root: string): TestResult =>
		JSON.parse(readFileSync(join(root, '.agents', 'skill-design', 'results', 'release-notes', 'latest.json'), 'utf8'))
	const failCases =
		(...ids: string[]): PromptfooRun =>
		async (folder, config, out) => {
			const ran = await fakeRun({})(folder, config, out)
			if (!('output' in ran)) return ran
			for (const item of (ran.output as { results: { results: Record<string, any>[] } }).results.results) {
				if (!ids.includes(item.testCase?.description) || item.provider?.label === 'baseline') continue
				const checks = item.response?.metadata?.checks as Record<string, { pass: boolean }> | undefined
				if (checks)
					item.response.metadata.checks = Object.fromEntries(Object.keys(checks).map((id) => [id, { pass: false }]))
				if (item.gradingResult?.componentResults)
					item.gradingResult.componentResults = item.gradingResult.componentResults.map((check: { pass: boolean }) => ({
						...check,
						pass: false,
					}))
			}
			return ran
		}

	it('runs corpus and acceptance before trigger, unit, and edge', async () => {
		const skill = goodSkill()
		const { run, seen } = recording()
		expect(await test(skill.folder, run, gitRepo(), '--batch-runs', '1000', '--batch-cost', '1000')).toBe(0)
		expect(seen).toEqual([
			['two-prs'],
			['trigger-1', 'trigger-2', 'trigger-3', 'trigger-4'],
			['trigger-5', 'trigger-6'],
		])
	})

	it('R244: starts no later round after an unmarked failure and exits non-zero', async () => {
		const skill = goodSkill()
		const { run, seen } = recording(fakeRun({}, false))
		expect(await test(skill.folder, run, gitRepo(), '--batch-runs', '9', '--batches', 'all')).toBe(1)
		expect(seen).toEqual([['two-prs']])
		expect(seen.flat()).not.toContain('trigger-1')
	})

	it('R244: fails the command on an unmarked failure in the lightest category too', async () => {
		const skill = goodSkill({
			'evals/evals.yaml': goodEvals.replace(
				'- { id: two-prs, prompt: write the notes, files: files/two-prs }',
				`- { id: two-prs, prompt: write the notes, files: files/two-prs }
  - { id: unit-one, prompt: write the notes, files: files/two-prs, category: unit }`,
			),
		})
		const root = gitRepo()
		const { run, seen } = recording(failCases('unit-one'))
		expect(await test(skill.folder, run, root, ...whole)).toBe(1)
		expect(seen.flat()).toEqual([
			'two-prs',
			'trigger-1',
			'trigger-2',
			'trigger-3',
			'trigger-4',
			'trigger-5',
			'trigger-6',
			'unit-one',
		])
		const latest = latestOf(root)
		expect(latest.cases.find((item) => item.case === 'two-prs')?.status).toBe('pass')
		expect(latest.cases.find((item) => item.case === 'unit-one')?.status).toBe('fail')
	})

	it('R246, R247: names what failed and what was not reached, saves what passed, and runs the failure first next time', async () => {
		const skill = goodSkill()
		const root = gitRepo()
		const failing = recording(async (folder, config, out) => {
			const ran = await fakeRun({})(folder, config, out)
			if (!('output' in ran)) return ran
			for (const item of (ran.output as { results: { results: Record<string, any>[] } }).results.results)
				if (item['testCase'].description === 'trigger-2') item['response'].metadata.fired = false
			return ran
		})
		expect(await test(skill.folder, failing.run, root, ...whole)).toBe(1)
		expect(failing.seen).toEqual([['two-prs'], ['trigger-1', 'trigger-2', 'trigger-3', 'trigger-4']])
		const latest = latestOf(root)
		expect(latest.rounds).toEqual({ ran: 2, of: 3, failed: ['trigger-2'], notReached: ['trigger-5', 'trigger-6'] })
		expect(latest.cases.map((item) => item.case)).not.toContain('trigger-5')
		expect(latest.notRun).toEqual([])
		expect(latest.totalRuns).toBe(18)
		const entries = Object.keys(
			JSON.parse(readFileSync(join(skill.folder, 'evals', 'expected.json'), 'utf8')).entries,
		).sort()
		expect(entries).toEqual(['trigger-1', 'trigger-3', 'trigger-4', 'two-prs'])
		const next = recording()
		expect(await test(skill.folder, next.run, root, ...whole)).toBe(0)
		expect(next.seen).toEqual([['trigger-2'], ['trigger-5', 'trigger-6']])
	})

	it('R248: runs every round with --keep-going, and still fails', async () => {
		const { run, seen } = recording(fakeRun({}, false))
		const root = gitRepo()
		expect(await test(goodSkill().folder, run, root, '--keep-going', ...whole)).toBe(1)
		expect(seen).toHaveLength(3)
		expect(latestOf(root).rounds).toEqual({ ran: 3, of: 3, failed: ['two-prs'] })
	})

	const hintOf = () => (JSON.parse(printed()) as { hint?: string }).hint

	it('R278, R279: says how to run the rest when a failed round stops the test, and not with --keep-going', async () => {
		stdout.mockClear()
		await test(goodSkill().folder, fakeRun({}, false), gitRepo(), ...whole)
		expect(hintOf()).toBe(
			'Stopped after round 1 of 3: `two-prs` failed. 6 cases did not run. Add `--keep-going` to run every round.',
		)
		stdout.mockClear()
		await test(goodSkill().folder, fakeRun({}, false), gitRepo(), '--keep-going', ...whole)
		expect(hintOf()).toBeUndefined()
		stdout.mockClear()
		await test(goodSkill().folder, fakeRun({}), gitRepo(), ...whole)
		expect(hintOf()).toBeUndefined()
	})

	it('R278: ends the text report with the advice', async () => {
		stdout.mockClear()
		await cli({ name: 'cyber-agentkit', version: '0.0.0', description: 'x', format: 'text' })
			.command(createSkillCommand({ ...offline, runPromptfoo: fakeRun({}, false) }))
			.parse(['node', 'cyber-agentkit', 'skill', 'test', goodSkill().folder, '--root', gitRepo(), ...whole])
		expect(printed()).toContain('not reached: trigger-1')
		expect(printed()).toMatch(/Add `--keep-going` to run every round\.\n$/)
	})

	it('R279: gives no advice when a round that could not run stops the test', async () => {
		let calls = 0
		const run: PromptfooRun = async (...given) =>
			calls++ ? { problem: 'the network went away' } : fakeRun({})(...given)
		stdout.mockClear()
		await test(goodSkill().folder, run, gitRepo(), ...whole)
		expect(printed()).not.toContain('--keep-going')
	})

	it('R280, R281: counts the whole split test, and asks for every batch when it was not asked for', async () => {
		for (const [all, left, add] of [
			[['--batches', 'all'], 6, 'Add `--keep-going`'],
			[[], 3, 'Add `--batches all --keep-going`'],
		] as const) {
			stdout.mockClear()
			await test(goodSkill().folder, fakeRun({}, false), gitRepo(), '--batch-runs', '9', ...all)
			expect(hintOf()).toContain(`${left} cases did not run. ${add} to run every round.`)
		}
	})

	it('R282: tells a resumed test to run again without --resume', async () => {
		const skill = goodSkill()
		const root = gitRepo()
		const limited: PromptfooRun = async (folder, config, out) => {
			const ran = await fakeRun({})(folder, config, out)
			if ('output' in ran)
				for (const item of (ran.output as { results: { results: Record<string, any>[] } }).results.results) {
					item['response'].error = "limit reached: You've hit your 5-hour limit"
					item['response'].metadata.limitReached = { text: "You've hit your 5-hour limit", started: false }
				}
			return ran
		}
		stdout.mockClear()
		await test(skill.folder, limited, root, ...whole)
		expect(hintOf()).toBeUndefined()
		stdout.mockClear()
		await test(skill.folder, fakeRun({}, false), root, '--resume')
		expect(hintOf()).toContain('Run the test again without `--resume` and with `--keep-going`')
	})

	it('R283: tells --all, --batches, and --keep-going apart in their help', () => {
		const options = createSkillCommand().commands?.find((item) => item.name === 'test')?.options
		expect(options?.['all']?.description).toMatch(/^Which cases run:.*already current/)
		expect(options?.['batches']?.description).toMatch(/^How much of a split test runs:.*failed case.*--keep-going/)
		expect(options?.['keep-going']?.description).toMatch(/^What happens after a failure: the run carries on/)
	})

	it('R249: says in --estimate how many rounds the runs it prices take', async () => {
		stdout.mockClear()
		expect(await test(goodSkill().folder, fakeRun({}), gitRepo(), '--estimate', ...whole)).toBe(0)
		expect(JSON.parse(printed())).toMatchObject({ rounds: 3 })
		stdout.mockClear()
		expect(await test(goodSkill().folder, fakeRun({}), gitRepo(), '--estimate', '--batch-runs', '9')).toBe(0)
		expect(JSON.parse(printed())).toMatchObject({ rounds: 1 })
	})

	it('keeps the rounds that ran when a later one cannot run, and fails', async () => {
		const root = gitRepo()
		let calls = 0
		const run: PromptfooRun = async (...given) =>
			calls++ ? { problem: 'the network went away' } : fakeRun({})(...given)
		expect(await test(goodSkill().folder, run, root, ...whole)).toBe(1)
		const latest = latestOf(root)
		expect(latest.cases.map((item) => item.case)).toEqual(['two-prs'])
		expect(latest.rounds).toMatchObject({ ran: 1, of: 3, problem: expect.stringContaining('the network went away') })
	})

	it('R245: lets a failure decide over the limit in the same round', async () => {
		const skill = goodSkill()
		const root = gitRepo()
		const text = "You've hit your 5-hour limit · resets 4:40am (America/Los_Angeles)"
		const run: PromptfooRun = async (folder, config, out) => {
			const ran = await fakeRun({})(folder, config, out)
			if (!('output' in ran)) return ran
			for (const item of (ran.output as { results: { results: Record<string, any>[] } }).results.results) {
				if (item['testCase'].description === 'trigger-1') item['response'].metadata.fired = false
				if (item['testCase'].description === 'trigger-2') item['response'].error = `limit reached: ${text}`
			}
			return ran
		}
		expect(await test(skill.folder, run, root, ...whole)).toBe(1)
		const latest = latestOf(root)
		expect(new Set(latest.incomplete?.left.map((item) => item.case))).toEqual(new Set(['trigger-2']))
		expect(latest.rounds).toEqual({ ran: 2, of: 3, failed: ['trigger-1'], notReached: ['trigger-5', 'trigger-6'] })
	})

	it('R163: a resume takes up the rounds where the limit stopped them, failed-last order included', async () => {
		const skill = goodSkill()
		const root = gitRepo()
		const change =
			(edit: (id: string, row: Record<string, any>) => void): PromptfooRun =>
			async (folder, config, out) => {
				const ran = await fakeRun({})(folder, config, out)
				if (!('output' in ran)) return ran
				for (const row of (ran.output as { results: { results: Record<string, any>[] } }).results.results)
					edit(row['testCase'].description, row)
				return ran
			}
		const failing = change((id, row) => {
			if (id === 'trigger-2' || id === 'trigger-3' || id === 'trigger-6')
				row['response'].metadata.fired = !row['response'].metadata.fired
		})
		await test(skill.folder, failing, root, '--keep-going', ...whole)
		// the failed-last round holds the three; the limit cuts trigger-2 after two runs, and the others before any
		const limited = change((id, row) => {
			if (id !== 'trigger-2' || row['repeatIndex'] === 2)
				row['response'].error = "limit reached: You've hit your 5-hour limit · resets 4:40am (America/Los_Angeles)"
		})
		await test(skill.folder, limited, root, '--all', ...whole)
		const resumed = recording()
		await test(skill.folder, resumed.run, root, '--resume')
		expect(resumed.seen.map((round) => [...new Set(round)])).toEqual([
			['trigger-2', 'trigger-3', 'trigger-6'],
			['two-prs'],
			['trigger-1', 'trigger-4', 'trigger-5'],
		])
	})

	it('R163: a resume of a result that records no rounds runs what is left as one round', async () => {
		const skill = goodSkill()
		const root = gitRepo()
		const limited: PromptfooRun = async (folder, config, out) => {
			const ran = await fakeRun({})(folder, config, out)
			if ('output' in ran)
				for (const row of (ran.output as { results: { results: Record<string, any>[] } }).results.results)
					if (row['repeatIndex'] === 2)
						row['response'].error = "limit reached: You've hit your 5-hour limit · resets 4:40am (America/Los_Angeles)"
			return ran
		}
		await test(skill.folder, limited, root, ...whole)
		const file = join(root, '.agents', 'skill-design', 'results', 'release-notes', 'latest.json')
		const saved = JSON.parse(readFileSync(file, 'utf8'))
		delete saved.incomplete.rounds
		writeFileSync(file, JSON.stringify(saved))
		const resumed = recording()
		await test(skill.folder, resumed.run, root, '--resume')
		expect(resumed.seen).toHaveLength(1)
		expect(new Set(resumed.seen[0])).toEqual(new Set(['two-prs', ...[1, 2, 3, 4, 5, 6].map((n) => `trigger-${n}`)]))
	})

	it('R246: counts the rounds of every batch a failure stops, in the report and the saved result', async () => {
		for (const all of [[], ['--batches', 'all']]) {
			const root = gitRepo()
			stdout.mockClear()
			expect(await test(goodSkill().folder, fakeRun({}, false), root, '--batch-runs', '9', ...all)).toBe(1)
			const rounds = latestOf(root).rounds
			expect(rounds).toMatchObject({ ran: 1, failed: ['two-prs'] })
			expect(rounds?.of).toBeGreaterThan(1)
			const reached = all.length ? 6 : 3
			expect([...(rounds?.notReached ?? [])].sort()).toEqual(
				Array.from({ length: reached }, (_, index) => `trigger-${index + 1}`),
			)
		}
	})

	it('R246: gives the rounds of all batches when a later one fails', async () => {
		const skill = goodSkill({
			'evals/evals.yaml': goodEvals.replace(
				'rubrics:',
				['o2', 'o3'].map((id) => `  - { id: ${id}, prompt: write ${id}, files: files/two-prs }\n`).join('') +
					'rubrics:',
			),
		})
		const run: PromptfooRun = async (folder, config, out) => {
			const seen = readFileSync(join(folder, config), 'utf8')
			return fakeRun({}, !seen.includes('description: o2'))(folder, config, out)
		}
		const root = gitRepo()
		const argv = ['--case', 'two-prs', '--case', 'o2', '--case', 'o3', '--batch-runs', '6', '--batches', 'all']
		stdout.mockClear()
		expect(await test(skill.folder, run, root, ...argv)).toBe(1)
		const report = JSON.parse(printed()) as { batch: object }
		expect(report.batch).toMatchObject({ rounds: { ran: 2, of: 3 }, notReached: ['o3'] })
		expect(latestOf(root).rounds).toEqual({ ran: 2, of: 3, failed: ['o2'], notReached: ['o3'] })
	})

	it('R246: gives the rounds of all batches when a failure leaves only a round of the last one', async () => {
		const added = [
			['o2', 'acceptance'],
			['o3', 'unit'],
			['o4', 'edge'],
		].map(([id, category]) => `  - { id: ${id}, prompt: write ${id}, files: files/two-prs, category: ${category} }\n`)
		const skill = goodSkill({ 'evals/evals.yaml': goodEvals.replace('rubrics:', `${added.join('')}rubrics:`) })
		const run: PromptfooRun = async (folder, config, out) =>
			fakeRun({}, !readFileSync(join(folder, config), 'utf8').includes('description: o3'))(folder, config, out)
		const root = gitRepo()
		const named = ['two-prs', 'o2', 'o3', 'o4'].flatMap((id) => ['--case', id])
		stdout.mockClear()
		await cli({ name: 'cyber-agentkit', version: '0.0.0', description: 'x', format: 'text' })
			.command(createSkillCommand({ ...offline, runPromptfoo: run }))
			.parse([
				...['node', 'cyber-agentkit', 'skill', 'test', skill.folder, '--root', root, ...named],
				...['--batch-runs', '12', '--batches', 'all'],
			])
		expect(latestOf(root).rounds).toEqual({ ran: 2, of: 3, failed: ['o3'], notReached: ['o4'] })
		expect(printed()).toContain('batch 2 of 2 stopped by a failure; in all batches, ran 2 of 3 rounds, not reached: o4')
	})

	it('R248: does not say in --estimate that a failure stops the rounds with --keep-going', async () => {
		const said = async (...more: string[]) => {
			stdout.mockClear()
			await cli({ name: 'cyber-agentkit', version: '0.0.0', description: 'x', format: 'text' })
				.command(createSkillCommand({ ...offline, runPromptfoo: fakeRun({}) }))
				.parse([
					'node',
					'cyber-agentkit',
					'skill',
					'test',
					goodSkill().folder,
					'--root',
					gitRepo(),
					'--estimate',
					...more,
				])
			return printed()
		}
		expect(await said()).toContain('a failed case stops the ones after it')
		expect(await said('--keep-going')).not.toContain('a failed case stops')
	})

	it('R245: hands over the rounds left after the usage limit, and a resume runs them in rounds', async () => {
		const skill = goodSkill()
		const root = gitRepo()
		let calls = 0
		const text = "You've hit your 5-hour limit · resets 4:40am (America/Los_Angeles)"
		const limited = recording(async (folder, config, out) => {
			const ran = await fakeRun({})(folder, config, out)
			if (!calls++ || !('output' in ran)) return ran
			for (const item of (ran.output as { results: { results: Record<string, any>[] } }).results.results) {
				item['response'].error = `limit reached: ${text}`
				item['response'].metadata.limitReached = { text, started: false }
			}
			return ran
		})
		expect(await test(skill.folder, limited.run, root, ...whole)).toBe(1)
		const left = new Set(latestOf(root).incomplete?.left.map((item) => item.case))
		expect([...left]).toEqual(['trigger-1', 'trigger-2', 'trigger-3', 'trigger-4', 'trigger-5', 'trigger-6'])
		expect(latestOf(root).rounds).not.toHaveProperty('notReached')
		const resumed = recording()
		await test(skill.folder, resumed.run, root, '--resume')
		expect(resumed.seen.map((round) => [...new Set(round)])).toEqual([
			['trigger-1', 'trigger-2', 'trigger-3', 'trigger-4'],
			['trigger-5', 'trigger-6'],
		])
	})

	it('prices the prefix --estimate would run, not later phases over the budget', async () => {
		const skill = goodSkill()
		stdout.mockClear()
		expect(await test(skill.folder, fakeRun({}), gitRepo(), '--estimate', '--batch-runs', '9')).toBe(0)
		expect(JSON.parse(printed())).toMatchObject({ runs: 6, within: true })
	})
})

describe('skill test spot-check (#640)', () => {
	const gitRepo = () => {
		const root = mkdtempSync(join(tmpdir(), 'skill-spot-repo-'))
		mkdirSync(join(root, '.git'))
		return root
	}
	const recording = (inner: PromptfooRun = fakeRun({}), seen: string[][] = []) => {
		const run: PromptfooRun = async (folder, config, out) => {
			const parsed: Record<string, unknown> = parse(readFileSync(join(folder, config), 'utf8'))
			seen.push((parsed['tests'] as { description: string }[]).map((item) => item.description))
			return inner(folder, config, out)
		}
		return { run, seen }
	}
	const expectedOf = (skill: { folder: string }) =>
		Object.keys(JSON.parse(readFileSync(join(skill.folder, 'evals', 'expected.json'), 'utf8')).entries)
	const latestOf = (root: string): TestResult =>
		JSON.parse(readFileSync(join(root, '.agents', 'skill-design', 'results', 'release-notes', 'latest.json'), 'utf8'))

	it('runs the weight-5 phase whole and a budget prefix of a lighter phase', async () => {
		const skill = goodSkill()
		const root = gitRepo()
		const { run, seen } = recording()
		expect(await test(skill.folder, run, root, '--batch-runs', '9')).toBe(0)
		stdout.mockClear()
		expect(await test(skill.folder, run, root, '--batch-runs', '9')).toBe(0)
		expect(seen).toEqual([['two-prs'], ['trigger-1', 'trigger-2', 'trigger-3']])
		expect(JSON.parse(printed()).overLimit.map((item: { case: string }) => item.case)).toEqual([
			'trigger-4',
			'trigger-5',
			'trigger-6',
		])
	})

	it('marks a sampled lighter phase partial, does not write those cases, and names them (#877)', async () => {
		const skill = goodSkill()
		const root = gitRepo()
		const { run } = recording()
		expect(await test(skill.folder, run, root, '--batch-runs', '9')).toBe(0)
		stdout.mockClear()
		expect(await test(skill.folder, run, root, '--batch-runs', '9')).toBe(0)
		expect(expectedOf(skill)).toEqual(['two-prs'])
		expect(latestOf(root).partial?.cases).toEqual(expect.arrayContaining(['trigger-1', 'trigger-2', 'trigger-3']))
		expect(latestOf(root)).not.toHaveProperty('overLimit')
		const answer = JSON.parse(printed()) as TestResult
		expect(answer.notSavedAsExpected).toEqual(
			['trigger-1', 'trigger-2', 'trigger-3'].map((id) => ({
				case: id,
				reason: 'it is a spot check of a lighter phase',
			})),
		)
		expect(answer.overLimit?.[0]?.reason).toContain('--batches all')
	})

	it('names a spot check that passed and leaves a stale expected entry as it was (#877)', async () => {
		const skill = goodSkill()
		const root = gitRepo()
		expect(await test(skill.folder, fakeRun({}), root, '--batch-runs', '18', '--batches', 'all')).toBe(0)
		const file = join(skill.folder, 'evals', 'evals.yaml')
		writeFileSync(file, readFileSync(file, 'utf8').replace(/(prompt: [^,]+), expect/g, '$1 now, expect'))
		stdout.mockClear()
		expect(await test(skill.folder, fakeRun({}), root, '--batch-runs', '9')).toBe(0)
		const answer = JSON.parse(printed()) as TestResult
		expect(answer.notSavedAsExpected).toEqual(
			['trigger-1', 'trigger-2', 'trigger-3'].map((id) => ({
				case: id,
				reason: 'it is a spot check of a lighter phase',
				hasEntry: true,
			})),
		)
	})

	it('names in --estimate the cases over the limit, and none with --batches all (#877)', async () => {
		const skill = goodSkill()
		const estimate = async (...more: string[]) => {
			stdout.mockClear()
			await test(skill.folder, fakeRun({}), gitRepo(), '--estimate', '--batch-runs', '9', ...more)
			return JSON.parse(printed()) as { skipped?: { case: string }[] }
		}
		expect((await estimate()).skipped?.map((item) => item.case)).toEqual(['trigger-4', 'trigger-5', 'trigger-6'])
		expect((await estimate('--batches', 'all')).skipped).toBeUndefined()
	})

	it('runs every load-bearing case in a lighter phase, then a budget prefix of the rest', async () => {
		const skill = goodSkill({
			'evals/evals.yaml': goodEvals.replace(
				'- { id: two-prs, prompt: write the notes, files: files/two-prs }',
				`- { id: two-prs, prompt: write the notes, files: files/two-prs, criteria: [C1] }
  - { id: unit-only, prompt: write the notes, files: files/two-prs, category: unit, criteria: [C2] }
  - { id: unit-repeat, prompt: write the notes, files: files/two-prs, category: unit, criteria: [C1] }
  - { id: unit-repeat-2, prompt: write the notes, files: files/two-prs, category: unit, criteria: [C1] }`,
			),
		})
		stdout.mockClear()
		expect(await test(skill.folder, fakeRun({}), gitRepo(), '--estimate', '--batch-runs', '9')).toBe(0)
		const skipped = (JSON.parse(printed()) as { skipped: { case: string }[] }).skipped.map((item) => item.case)
		expect(skipped).not.toContain('unit-only')
		expect(skipped).toEqual(expect.arrayContaining(['unit-repeat', 'unit-repeat-2']))
	})

	it('runs a lighter phase whole when the budget covers it, and writes its expected entries', async () => {
		const skill = goodSkill()
		const { run, seen } = recording()
		expect(await test(skill.folder, run, gitRepo(), '--batch-runs', '18', '--batches', 'all')).toBe(0)
		expect(seen).toEqual([
			['two-prs'],
			['trigger-1', 'trigger-2', 'trigger-3', 'trigger-4'],
			['trigger-5', 'trigger-6'],
		])
		expect(expectedOf(skill).sort()).toEqual(
			['trigger-1', 'trigger-2', 'trigger-3', 'trigger-4', 'trigger-5', 'trigger-6', 'two-prs'].sort(),
		)
	})
})

describe('skill test --batches all covers every selected case (#877)', () => {
	const gitRepo = () => {
		const root = mkdtempSync(join(tmpdir(), 'skill-all-repo-'))
		mkdirSync(join(root, '.git'))
		return root
	}
	const triggers = Array.from({ length: 26 }, (_, index) => `trigger-${index + 1}`)
	/** `goodSkill` with 26 trigger cases: at 3 runs each they are over the default limit of 60 runs. */
	const manyTriggers = () =>
		goodSkill({
			'evals/evals.yaml': goodEvals.replace(
				'outcome:',
				`${Array.from({ length: 20 }, (_, index) => `  - { prompt: draft the changelog ${index}, expect: fire }\n`).join('')}outcome:`,
			),
		})
	const text = async (folder: string, root: string, run: PromptfooRun, ...extra: string[]) => {
		stdout.mockClear()
		await cli({ name: 'cyber-agentkit', version: '0.0.0', description: 'x', format: 'text' })
			.command(createSkillCommand({ ...offline, runPromptfoo: run }))
			.parse(['node', 'cyber-agentkit', 'skill', 'test', folder, '--root', root, ...extra])
			.catch(() => {})
		return printed()
	}

	it('runs all 26 out-of-date trigger cases over the default run limit, in more batches, and saves them', async () => {
		const skill = manyTriggers()
		const seen: string[] = []
		const run: PromptfooRun = async (folder, config, out) => {
			const parsed: Record<string, unknown> = parse(readFileSync(join(folder, config), 'utf8'))
			seen.push(...(parsed['tests'] as { description: string }[]).map((item) => item.description))
			return fakeRun({})(folder, config, out)
		}
		stdout.mockClear()
		expect(await test(skill.folder, run, gitRepo(), '--batches', 'all')).toBe(0)
		expect([...seen].sort()).toEqual([...triggers, 'two-prs'].sort())
		const answer = JSON.parse(printed()) as { batches: TestResult[]; batch: Record<string, unknown> }
		expect(answer.batches.length).toBeGreaterThan(1)
		expect(answer.batch).not.toHaveProperty('overLimit')
		expect(answer.batch).not.toHaveProperty('notRunYet')
		expect(answer.batches.flatMap((item) => item.notSavedAsExpected ?? [])).toEqual([])
		const entries = JSON.parse(readFileSync(join(skill.folder, 'evals', 'expected.json'), 'utf8')).entries
		expect(Object.keys(entries).sort()).toEqual([...triggers, 'two-prs'].sort())
	})

	it('names the cases one batch leaves out and leaves for later, and why', async () => {
		const skill = manyTriggers()
		const said = await text(skill.folder, gitRepo(), fakeRun({}))
		expect(said).toMatch(
			/skipped: trigger-26 — its category \(trigger\) is over the limit of 60 runs or \$\S+; add --batches all/,
		)
		expect(said).toMatch(/not run yet: trigger-.* — without --batches all only one batch runs/)
	})

	it('names a passing spot check it leaves unsaved, and why', async () => {
		const skill = manyTriggers()
		const root = gitRepo()
		await text(skill.folder, root, fakeRun({}))
		const said = await text(skill.folder, root, fakeRun({}))
		expect(said).toContain('no expected entry for trigger-1: it is a spot check of a lighter phase')
		expect(said).toContain('skipped: trigger-26 —')
	})

	it('says what made it exit 1 when no case failed', async () => {
		const run: PromptfooRun = async (folder, config, out) => {
			const ran = await fakeRun({})(folder, config, out)
			if ('output' in ran) {
				const rows = (ran.output as { results: { results: Record<string, any>[] } }).results.results
				const row = rows.find((item) => item['testCase'].description === 'trigger-1')
				if (row) row['response'].error = 'API Error: 529 overloaded'
			}
			return ran
		}
		const skill = goodSkill()
		const root = gitRepo()
		expect(await test(skill.folder, run, root, '--all')).toBe(1)
		expect(latestOf(root).cases.filter((item) => item.status === 'fail')).toEqual([])
		expect(await text(skill.folder, root, run, '--all')).toContain(
			'exit 1: runs errored: trigger-1 (with-skill, run 1)',
		)
	})

	const latestOf = (root: string): TestResult =>
		JSON.parse(readFileSync(join(root, '.agents', 'skill-design', 'results', 'release-notes', 'latest.json'), 'utf8'))
})
