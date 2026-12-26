import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { cli } from 'clibuilder'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { parse } from 'yaml'
import type { PromptfooRun } from '../skill-design/skill-test.js'
import { compareText, createInstructionCommand } from './instruction.command.js'

const stdout = vi.spyOn(process.stdout, 'write').mockImplementation(() => true)
const stderr = vi.spyOn(process.stderr, 'write').mockImplementation(() => true)
let fakeHome = ''
beforeEach(() => {
	fakeHome = mkdtempSync(join(tmpdir(), 'instruction-home-'))
	vi.stubEnv('HOME', fakeHome)
	vi.stubEnv('USERPROFILE', fakeHome)
	// Else the harness reads the real user's enabled plugins from where this points.
	vi.stubEnv('CLAUDE_CONFIG_DIR', join(fakeHome, '.claude'))
})
afterEach(() => {
	stdout.mockClear()
	stderr.mockClear()
	vi.unstubAllEnvs()
})
const printed = () => stdout.mock.calls.map(([chunk]) => String(chunk)).join('')
const errors = () => stderr.mock.calls.map(([chunk]) => String(chunk)).join('')

const casesYaml = `criteria:
  C1: The change is committed.
  C2: The commit message is a Conventional Commit.
outcome:
  - id: one-fix
    prompt: Fix the typo in notes.txt.
    files: files/repo
    checks:
      C1:
        - script: test -z "$(git status --porcelain)"
      C2:
        - script: git log -1 --format=%s | grep -E '^fix:'
`

/** A repository holding AGENTS.md with a Commit Discipline section, a draft wording, and the default cases file. */
function repo(cases: string | null = casesYaml): string {
	const root = mkdtempSync(join(tmpdir(), 'instruction-repo-'))
	mkdirSync(join(root, '.git'))
	writeFileSync(join(root, 'AGENTS.md'), '# AGENTS.md\n\n## Commit Discipline\n\nCommit each unit.\n\n## Other\n\nx\n')
	writeFileSync(join(root, 'draft.md'), '## Commit Discipline\n\nCommit when a unit is done, as `fix:` or `feat:`.\n')
	if (cases !== null) {
		const dir = join(root, '.agents', 'instruction-design', 'cases')
		mkdirSync(join(dir, 'files', 'repo'), { recursive: true })
		writeFileSync(join(dir, 'files', 'repo', 'notes.txt'), 'teh\n')
		writeFileSync(join(dir, 'commit-discipline.yaml'), cases)
	}
	return root
}

type Fake = {
	/** Whether a run of `arm` meets a criterion; every run does by default. */
	meets?: (id: string, arm: string, index: number) => boolean
	/** What the run at `index` lost, so it does not count. */
	lost?: (arm: string, index: number) => 'sandbox' | 'setup' | 'limit' | undefined
	cost?: number
}

/** A fake promptfoo that makes every run the config asks for, and counts how often it was started. */
function fakeRun({ meets = () => true, lost = () => undefined, cost = 0.01 }: Fake = {}) {
	const started = { times: 0 }
	const made: Record<string, number> = {}
	const run: PromptfooRun = async (folder, config) => {
		started.times++
		const parsed: Record<string, any> = parse(readFileSync(join(folder, config), 'utf8'))
		const tests = parsed['tests'] as { description: string; vars: { rubrics: string; __armRuns?: string } }[]
		const repeat = parsed['evaluateOptions']['repeat'] as number
		const results = tests.flatMap((test) =>
			['A', 'B'].flatMap((label) =>
				Array.from({ length: repeat }, (_, repeatIndex) => {
					// As the provider does, a case that keeps saved runs makes only each arm's missing ones (#923).
					if (test.vars.__armRuns && repeatIndex >= JSON.parse(test.vars.__armRuns)[label])
						return {
							provider: { label },
							testCase: { description: test.description },
							repeatIndex,
							response: { output: '', metadata: { arm: label, skipped: true } },
						}
					made[label] = (made[label] ?? 0) + 1
					const ids = Object.keys(JSON.parse(test.vars.rubrics))
					const fault = lost(label, repeatIndex)
					return {
						provider: { label },
						testCase: { description: test.description, vars: { kind: 'outcome' } },
						repeatIndex,
						cost,
						response: {
							...(fault === 'limit' ? { error: "You've hit your 5-hour limit · resets 4:40am (UTC)" } : {}),
							...(fault === 'setup' ? { error: 'setup script failed: exit 1' } : {}),
							output: `reply ${label}`,
							metadata: {
								checks: Object.fromEntries(ids.map((id) => [id, { pass: meets(id, label, repeatIndex) }])),
								...(fault === 'sandbox' ? { sandboxFault: { fault: 'read-only', text: 'read-only file system' } } : {}),
								...(fault === 'setup' ? { setupFailed: { text: 'exit 1' } } : {}),
							},
						},
						gradingResult: {
							componentResults: ids.map((metric) => ({
								pass: meets(metric, label, repeatIndex),
								assertion: { metric },
							})),
						},
					}
				}),
			),
		)
		return { output: { results: { results } } }
	}
	return { run, started, made }
}

async function compare(root: string, run: PromptfooRun, ...rest: (string | { plugin: string })[]) {
	const extra = rest.filter((item) => typeof item === 'string')
	const other = rest.find((item) => typeof item !== 'string')
	const app = cli({ name: 'cyber-agentkit', version: '0.0.0', description: 'x', format: 'json' }).command(
		createInstructionCommand({
			runPromptfoo: run,
			threads: 8,
			// The harness lists no model, so none is asked of a real one.
			resolveModels: async () => ({ models: {} }),
			// This package as the plugin tier, as the CLI passes it, so its sandbox templates resolve (#302).
			plugin: { name: 'cyber-agentkit', root: other?.plugin ?? fileURLToPath(new URL('../..', import.meta.url)) },
		}),
	)
	const cwd = process.cwd()
	process.chdir(root)
	try {
		return await app
			.parse<number | undefined>([
				'node',
				'cyber-agentkit',
				'instruction',
				'compare',
				...extra,
				'--root',
				root,
				'--format',
				'json',
			])
			.then((code) => (typeof code === 'number' ? code : 0))
	} catch (error) {
		return (error as { code?: number }).code ?? 1
	} finally {
		process.chdir(cwd)
	}
}

const wording = ['AGENTS.md#Commit Discipline', 'draft.md'] as const
const latest = (root: string) =>
	join(root, '.agents', 'instruction-design', 'results', 'commit-discipline', 'latest.json')
const saved = (root: string) => JSON.parse(readFileSync(latest(root), 'utf8'))
const c1 = (root: string) => saved(root).criteria.find((item: { id: string }) => item.id === 'C1')
const autonomy = (base: string, text: string) => {
	mkdirSync(join(base, '.agents', 'references'), { recursive: true })
	writeFileSync(join(base, '.agents', 'references', 'skill-design.autonomy.md'), text)
}
const planOf = async (root: string, ...extra: string[]) => {
	stdout.mockClear()
	expect(await compare(root, fakeRun().run, ...wording, '--plan', ...extra)).toBe(0)
	return JSON.parse(printed())
}

describe('instruction compare, its run count', () => {
	it('E1: plans and makes 5 runs of each case with each wording, passing a criterion on 3 of them', async () => {
		const root = repo()
		expect(await planOf(root)).toMatchObject({ runs: 5, totalRuns: 10 })
		expect(await compare(root, fakeRun({ meets: (_, arm, i) => i < (arm === 'A' ? 2 : 3) }).run, ...wording)).toBe(0)
		expect(saved(root)).toMatchObject({ runs: 5, threshold: 3, totalRuns: 10 })
		expect(c1(root)).toMatchObject({ A: { passed: 2, status: 'fail' }, B: { passed: 3, status: 'pass' } })
	})

	it("E2: plans the cases file's count", async () => {
		expect(await planOf(repo(`runs: 2\n${casesYaml}`))).toMatchObject({ runs: 2, totalRuns: 4 })
	})

	it("E3: plans --runs over the cases file's count", async () => {
		expect(await planOf(repo(`runs: 2\n${casesYaml}`), '--runs', '4')).toMatchObject({ runs: 4, totalRuns: 8 })
	})

	it('R26: refuses a run count that is not a positive whole number, and starts no run', async () => {
		for (const count of ['0', '1.5']) {
			const fake = fakeRun()
			expect(await compare(repo(), fake.run, ...wording, '--runs', count)).not.toBe(0)
			expect(fake.started.times).toBe(0)
		}
		expect(errors()).toContain('error: bad-runs')
	})

	it('R27: passes a criterion whose threshold is above the planned runs when every counted run meets it', async () => {
		const root = repo(`threshold: 4\n${casesYaml}`)
		const fake = fakeRun({ meets: (_, arm, i) => arm === 'A' || i > 0 })
		expect(await compare(root, fake.run, ...wording, '--runs', '2')).toBe(0)
		expect(c1(root)).toMatchObject({ A: { passed: 2, status: 'pass' }, B: { passed: 1, status: 'fail' } })
	})

	for (const fault of ['sandbox', 'setup', 'limit'] as const)
		it(`R28: does not count a run lost to a ${fault} fault`, async () => {
			const root = repo()
			// A keeps two counted runs, fewer than the threshold of 3; B keeps none.
			const fake = fakeRun({ lost: (arm, i) => (arm === 'B' || i > 1 ? fault : undefined) })
			await compare(root, fake.run, ...wording)
			expect(c1(root)).toMatchObject({
				A: { passed: 2, ran: 2, status: 'pass' },
				B: { ran: 0, status: 'not-run' },
			})
		})
})

describe('instruction compare, its budget', () => {
	const twenty = casesYaml

	it('R11: starts no run over the run limit, and R12: says the estimate, the budget, and how to go on', async () => {
		const root = repo(twenty)
		const fake = fakeRun()
		expect(await compare(root, fake.run, ...wording, '--budget-runs', '9')).toBe(1)
		expect(fake.started.times).toBe(0)
		expect(errors()).toContain('error: over-budget: no run was started')
		expect(errors()).toContain('estimate 10 runs and 0 judge calls, about $1.80')
		expect(errors()).toContain('budget $10 or 9 runs, from --budget-runs, the other limit from the built-in default')
		expect(errors()).toContain('--budget-cost <dollars> or --budget-runs <n>')
		expect(errors()).toContain('--runs <n>')
		expect(errors()).toContain('`## compare budget`')
		expect(existsSync(latest(root))).toBe(false)
	})

	it('R11: starts no run over the cost limit', async () => {
		const fake = fakeRun()
		expect(await compare(repo(), fake.run, ...wording, '--budget-cost', '1.79')).toBe(1)
		expect(fake.started.times).toBe(0)
		expect(errors()).toContain('error: over-budget')
	})

	it('R13: starts at both limits without asking', async () => {
		const fake = fakeRun()
		expect(await compare(repo(), fake.run, ...wording, '--budget-cost', '1.8', '--budget-runs', '10')).toBe(0)
		expect(fake.started.times).toBe(1)
		expect(errors()).toContain('estimate 10 runs and 0 judge calls, about $1.80; budget $1.8 or 10 runs')
	})

	it('R7: counts the judge calls when a judge is named', async () => {
		const judged = casesYaml.replace("- script: git log -1 --format=%s | grep -E '^fix:'", '- judge: The message fits.')
		expect(await planOf(repo(judged), '--judge', 'haiku')).toMatchObject({ totalRuns: 10, judgeCalls: 10 })
		expect(await planOf(repo(judged))).toMatchObject({ judgeCalls: 0 })
	})

	it('R14: with --plan reports the estimate, the budget, and over, and starts no run', async () => {
		const fake = fakeRun()
		stdout.mockClear()
		expect(await compare(repo(), fake.run, ...wording, '--plan', '--budget-runs', '1')).toBe(0)
		expect(fake.started.times).toBe(0)
		expect(JSON.parse(printed())).toMatchObject({
			totalRuns: 10,
			judgeCalls: 0,
			estimatedCost: 1.8,
			budget: { cost: 10, runs: 1, from: 'default' },
			within: false,
		})
		expect((await planOf(repo())).within).toBe(true)
	})

	it('R16: refuses a budget limit that is not positive, or a run limit that is not whole, and starts no run', async () => {
		for (const [option, value] of [
			['--budget-cost', '0'],
			['--budget-runs', '0'],
			['--budget-runs', '1.5'],
		] as const) {
			const fake = fakeRun()
			stderr.mockClear()
			expect(await compare(repo(), fake.run, ...wording, option, value)).not.toBe(0)
			expect(errors()).toContain('error: bad-budget')
			expect(fake.started.times).toBe(0)
		}
	})

	it('R29: runs a started comparison to its end though it spends more than the budget', async () => {
		const root = repo()
		expect(await compare(root, fakeRun({ cost: 100 }).run, ...wording)).toBe(0)
		expect(saved(root)).toMatchObject({ totalRuns: 10, cost: 1000 })
	})

	it('R9: prices the next comparison from what the last saved one cost per run', async () => {
		const root = repo()
		await compare(root, fakeRun({ cost: 0.5 }).run, ...wording)
		expect((await planOf(root)).estimatedCost).toBe(5)
	})

	it('R17: takes the compare budget, else the test budget, the repository or user set', async () => {
		const root = repo()
		autonomy(fakeHome, '## test budget\n\n$3 or 30 runs\n')
		expect((await planOf(root)).budget).toEqual({ cost: 3, runs: 30, from: 'test budget' })
		autonomy(root, '## test budget\n\n$4 or 40 runs\n')
		expect((await planOf(root)).budget).toEqual({ cost: 4, runs: 40, from: 'test budget' })
		autonomy(fakeHome, '## compare budget\n\n$2 or 4 runs\n')
		expect((await planOf(root)).budget).toEqual({ cost: 2, runs: 4, from: 'compare budget' })
		const fake = fakeRun()
		expect(await compare(root, fake.run, ...wording)).toBe(1)
		expect(fake.started.times).toBe(0)
		expect(errors()).toContain('from `## compare budget` of skill-design.autonomy')
	})

	it("R19: reads neither the shipped test budget nor a plugin's compare budget", async () => {
		const shipped = mkdtempSync(join(tmpdir(), 'instruction-plugin-'))
		mkdirSync(join(shipped, 'references'))
		writeFileSync(join(shipped, 'references', 'skill-design.autonomy.md'), '## compare budget\n\n$1 or 1 runs\n')
		// The plugin's own references are its plugin tier; this package's templates are not read with --plan.
		stdout.mockClear()
		expect(await compare(repo(), fakeRun().run, { plugin: shipped }, ...wording, '--plan')).toBe(0)
		expect(JSON.parse(printed()).budget).toEqual({ cost: 10, runs: 100, from: 'default' })
	})

	it('R23: tells the author a budget heading was not read', async () => {
		const root = repo()
		autonomy(root, '## compare budget\n\ncheap\n')
		expect((await planOf(root)).budget.from).toBe('default')
		expect(errors()).toContain('warning: budget-unread: the `## compare budget` heading')
	})
})

describe('instruction compare, adding runs to saved ones (#923)', () => {
	/** A repository holding a comparison of 3 runs: A passed C1 in 1 of them, B in all 3. */
	const compared = async (cases = casesYaml) => {
		const root = repo(cases)
		const fake = fakeRun({ meets: (id, arm, i) => id !== 'C1' || arm === 'B' || i === 0 })
		expect(await compare(root, fake.run, ...wording, '--runs', '3')).toBe(0)
		stderr.mockClear()
		return root
	}
	const toFive = async (root: string, order: readonly string[] = wording, ...extra: string[]) => {
		const fake = fakeRun()
		stdout.mockClear()
		expect(await compare(root, fake.run, ...order, '--runs', '5', ...extra)).toBe(0)
		return fake
	}

	it('makes 2 new runs per case with each wording going from 3 to 5, and counts all 5', async () => {
		const root = await compared()
		const first = saved(root).at
		const fake = await toFive(root)
		expect(fake.made).toEqual({ A: 2, B: 2 })
		expect(saved(root)).toMatchObject({ runs: 5, threshold: 3, totalRuns: 4 })
		expect(c1(root)).toMatchObject({ A: { passed: 3, ran: 5, status: 'pass' }, B: { passed: 5, ran: 5 } })
		expect(saved(root).runsReused).toEqual([
			{ case: 'one-fix', from: first, runs: { A: 3, B: 3 }, added: { A: 2, B: 2 } },
		])
		// and again, from the 5 it now holds
		const again = fakeRun()
		expect(await compare(root, again.run, ...wording, '--runs', '7')).toBe(0)
		expect(again.made).toEqual({ A: 2, B: 2 })
		expect(c1(root)).toMatchObject({ A: { passed: 5, ran: 7 } })
	})

	it('says in the text report how many runs it reused, from which result, and how many are new', async () => {
		const root = await compared()
		const first = saved(root).at
		await toFive(root)
		expect(compareText(saved(root))).toContain(
			`runs reused: one-fix — 3 per wording from the result of ${first}, 2 per wording new`,
		)
	})

	it("keeps each wording's own runs when the two are named the other way round", async () => {
		const root = await compared()
		expect((await toFive(root, [wording[1], wording[0]], '--name', 'commit-discipline')).made).toEqual({ A: 2, B: 2 })
		expect(c1(root)).toMatchObject({ A: { passed: 5, ran: 5 }, B: { passed: 3, ran: 5 } })
	})

	it('adds to the default count from a 3-run comparison', async () => {
		const root = await compared()
		const fake = fakeRun()
		expect(await compare(root, fake.run, ...wording)).toBe(0)
		expect(fake.made).toEqual({ A: 2, B: 2 })
	})

	const edit = (path: string, from: string, to: string) =>
		writeFileSync(path, readFileSync(path, 'utf8').replace(from, to))
	const casesOf = (root: string) => join(root, '.agents', 'instruction-design', 'cases', 'commit-discipline.yaml')
	it.each([
		['one wording', (root: string) => edit(join(root, 'draft.md'), 'done', 'finished'), [], 'wording'],
		['the case', (root: string) => edit(casesOf(root), 'Fix the typo', 'Correct the typo'), [], 'case'],
		['the checks', (root: string) => edit(casesOf(root), '^fix:', '^(fix|chore):'), [], 'checks'],
		['the model', () => {}, ['--model', 'haiku'], 'model'],
	] as const)(
		'runs both wordings all afresh when %s changed, never adding to one alone',
		async (_, change, extra, part) => {
			const root = await compared()
			change(root)
			expect((await toFive(root, wording, ...extra)).made).toEqual({ A: 5, B: 5 })
			expect(saved(root)).not.toHaveProperty('runsReused')
			expect(saved(root).runsRerun[0].reason).toContain(part)
		},
	)

	it('runs both afresh when the judge changed', async () => {
		const judged = casesYaml.replace('      C2:\n', '      C2:\n        - judge: It is a Conventional Commit.\n')
		const root = repo(judged)
		expect(await compare(root, fakeRun().run, ...wording, '--runs', '3', '--judge', 'sonnet')).toBe(0)
		expect((await toFive(root, wording, '--judge', 'opus')).made).toEqual({ A: 5, B: 5 })
		expect(saved(root).runsRerun[0].reason).toContain('judge')
	})

	it('counts, judges, and prices only the new runs in --plan, and says what it keeps', async () => {
		const root = await compared()
		const planned = await planOf(root, '--runs', '5')
		expect(planned).toMatchObject({ totalRuns: 4, runsReused: [{ case: 'one-fix', runs: { A: 3, B: 3 } }] })
		// the 6 saved runs cost $0.06, so each new run is priced at $0.01
		expect(planned.estimatedCost).toBeCloseTo(0.04, 2)
	})

	it('keeps nothing from a comparison saved before runs could be added', async () => {
		const root = await compared()
		const old = saved(root)
		delete old.caseRecords
		writeFileSync(latest(root), JSON.stringify(old))
		expect((await toFive(root)).made).toEqual({ A: 5, B: 5 })
	})

	it('runs afresh at a count no larger than the saved one', async () => {
		const root = await compared()
		const fake = fakeRun()
		expect(await compare(root, fake.run, ...wording, '--runs', '3')).toBe(0)
		expect(fake.made).toEqual({ A: 3, B: 3 })
	})
})

describe('instruction compare documentation', () => {
	it.each([
		'../../docs/skill-testing/runs.md',
		'../../../../apps/web/src/content/docs/skill-testing/runs.md',
		'../../skills/instruction/README.md',
	])('R25: %s states the default run count, the budget, and how to set it', (page) => {
		const text = readFileSync(fileURLToPath(new URL(page, import.meta.url)), 'utf8')
		expect(text).toMatch(/each case 5 times/)
		expect(text).toContain('$10 or 100')
		expect(text).toContain('## compare budget')
		expect(text).toContain('.agents/references/skill-design.autonomy.md')
	})

	it('R25: the skill README says how to customize the test budget', () => {
		const text = readFileSync(fileURLToPath(new URL('../../skills/skill/README.md', import.meta.url)), 'utf8')
		expect(text).toContain('## test budget')
		expect(text).toContain('.agents/references/skill-design.autonomy.md')
	})

	it.each([
		'../../docs/skill-testing/runs.md',
		'../../../../apps/web/src/content/docs/skill-testing/runs.md',
		'../../skills/instruction/README.md',
	])('R32: %s says how to choose the run count', (page) => {
		const text = readFileSync(fileURLToPath(new URL(page, import.meta.url)), 'utf8').replace(/\s+/g, ' ')
		expect(text).toMatch(/choose the run count before/i)
		// an unclear 3-run round gets the missing runs, not a fresh round (#923)
		expect(text).toMatch(/ask the same comparison (for )?`--runs 5`/i)
		expect(text).toMatch(/missing/)
		expect(text).not.toMatch(/fresh 5-run/)
		expect(text).toMatch(/fix (the|that) final count before/i)
		expect(text).toMatch(/report the run count/i)
		expect(text).toMatch(/name no winner from fewer than 5 runs/i)
		expect(text).toMatch(/and say why/)
		expect(text).toMatch(/names a winner at any run count/)
	})
})
