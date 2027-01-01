import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { delimiter, dirname, join } from 'node:path'
import { describe, expect, it, onTestFinished, vi } from 'vitest'
import { parse } from 'yaml'
import {
	checkGrader,
	type PluginEvalRun,
	pluginEvalDir,
	pluginEvalPlan,
	pluginEvalRows,
	runPluginEval,
	runPluginEvalTest,
	scriptSandboxSettings,
	setupFailedMarker,
	slashFiredGrader,
	writePluginEvalSuite,
} from './plugin-eval-backend.js'
import { goodSkill, goodSkillMd, shippedSandbox } from './skill-design.fixtures.js'
import { runTest } from './skill-test.js'
import { planTest, type TestPlan } from './test-plan.js'

function plan(extra: Record<string, string> = {}): TestPlan {
	const planned = planTest(goodSkill(extra), { threads: 8 })
	if ('problem' in planned) throw new Error(planned.problem)
	return planned.plan
}

describe('checkGrader (E-CC-H8)', () => {
	it('turns each text and file check into a regex grader, escaping literal text', () => {
		expect(checkGrader({ contains: '## Notes (v2)' })).toEqual({ type: 'regex', pattern: '## Notes \\(v2\\)' })
		expect(checkGrader({ 'not-contains': 'x' })).toEqual({ type: 'regex', pattern: 'x', match: 'not_contains' })
		expect(checkGrader({ regex: 'a+b' })).toEqual({ type: 'regex', pattern: 'a+b' })
		expect(checkGrader({ 'not-regex': 'a+b' })).toEqual({ type: 'regex', pattern: 'a+b', match: 'not_contains' })
		expect(checkGrader({ 'file-contains': { path: 'NOTES.md', text: '#12.' } })).toEqual({
			type: 'regex',
			pattern: '#12\\.',
			target: { source: 'file', path: 'NOTES.md' },
		})
	})

	it('checks that a file exists after the run by reading it, so a case file counts too', () => {
		expect(checkGrader({ 'file-exists': 'NOTES.md' })).toEqual({
			type: 'regex',
			pattern: '^',
			target: { source: 'file', path: 'NOTES.md' },
		})
	})

	it('has no grader for a script check', () => {
		expect(checkGrader({ script: 'true' })).toBeUndefined()
	})
})

describe('pluginEvalPlan', () => {
	it('reports a criterion with a script check as not tested, and leaves the others', () => {
		const adjusted = pluginEvalPlan(
			plan({
				'evals/evals.yaml': `outcome:
  - { id: two-prs, prompt: write the notes }
rubrics:
  C1:
    - script: "true"
  C2:
    - contains: x
`,
			}),
		)
		expect(adjusted.cases[0]?.rubrics).toEqual({ C2: [{ contains: 'x' }] })
		expect(adjusted.notTested).toContainEqual({
			id: 'C1',
			reason:
				'its rubric runs a `script` or tool-call check, and `claude plugin eval` has no custom-code or tool-call graders',
		})
	})
})

describe('writePluginEvalSuite', () => {
	it('writes one tagged case.yaml per case, with a fired grader on triggers and one grader per check', () => {
		const target = mkdtempSync(join(tmpdir(), 'plugin-eval-suite-'))
		writePluginEvalSuite(plan(), target, 'release-notes', 'sonnet')
		const trigger = parse(readFileSync(join(target, pluginEvalDir, 'trigger-1', 'case.yaml'), 'utf8'))
		expect(trigger).toMatchObject({
			schema_version: '1.1',
			name: 'trigger-1',
			tags: ['trigger'],
			runs: 3,
			context: { scaffold_script: 'setup.sh' },
			execution: { prompt: 'write release notes', max_turns: 3, model: 'sonnet' },
			graders: [{ name: 'fired', type: 'tool_used', tool: 'Skill' }],
		})
		expect(new RegExp(trigger.graders[0].input_match).test('{"skill": "my-plugin:release-notes"}')).toBe(true)
		const outcome = parse(readFileSync(join(target, pluginEvalDir, 'two-prs', 'case.yaml'), 'utf8'))
		expect(outcome.tags).toEqual(['outcome'])
		expect(outcome.graders.map((g: { name: string }) => g.name)).toEqual(['C1--1', 'C2--1'])
	})

	it("grades a trigger case typed as the skill's slash command by the trace's command list as well as a Skill call (#437, E-CC-H14)", () => {
		const target = mkdtempSync(join(tmpdir(), 'plugin-eval-suite-'))
		const typed = plan()
		typed.cases = typed.cases.map((item) => (item.id === 'trigger-1' ? { ...item, prompt: '/release-notes' } : item))
		writePluginEvalSuite(typed, target, 'release-notes')
		const trigger = parse(readFileSync(join(target, pluginEvalDir, 'trigger-1', 'case.yaml'), 'utf8'))
		expect(trigger.graders.map((g: { name: string }) => g.name)).toEqual(['fired', slashFiredGrader])
		const slash = trigger.graders[1]
		expect(slash).toMatchObject({ type: 'regex', target: 'trace' })
		const pattern = new RegExp(slash.pattern)
		expect(
			pattern.test('{"type":"system","subtype":"init","slash_commands":["debug","my-plugin:release-notes","loop"]}'),
		).toBe(true)
		expect(
			pattern.test('{"type":"system","subtype":"init","slash_commands":["debug","loop"],"skills":["release-notes"]}'),
		).toBe(false)
	})

	it('grades a plain-language trigger case by the Skill call alone (#437)', () => {
		const target = mkdtempSync(join(tmpdir(), 'plugin-eval-suite-'))
		writePluginEvalSuite(plan(), target, 'release-notes')
		const trigger = parse(readFileSync(join(target, pluginEvalDir, 'trigger-1', 'case.yaml'), 'utf8'))
		expect(trigger.graders.map((g: { name: string }) => g.name)).toEqual(['fired'])
	})

	it('writes a project-skill stub with replies as a folder with its script, read from standard input (#588)', () => {
		const target = mkdtempSync(join(tmpdir(), 'plugin-eval-suite-'))
		const stubbed = plan()
		const replies = { matches: '^Ask', reply: 'ASKED' }
		stubbed.cases = stubbed.cases.map((item) =>
			item.id === 'two-prs' ? { ...item, stubs: { ghost: { replies: [replies], reply: 'REST' } } } : item,
		)
		writePluginEvalSuite(stubbed, target, 'release-notes', undefined, undefined, {
			'two-prs': [{ skill: 'ghost', reply: { replies: [replies], reply: 'REST' } }],
		})
		const folder = join(target, pluginEvalDir, 'two-prs')
		const stub = readFileSync(join(folder, 'skill-test-stub-1', 'SKILL.md'), 'utf8')
		expect(stub).toContain(`node ".claude/skills/ghost/scripts/stub-reply.mjs" <<'STUB_CALL'`)
		expect(stub).toContain('--- BEGIN STUB REPLY ---\nREST\n--- END STUB REPLY ---')
		const script = readFileSync(join(folder, 'skill-test-stub-1', 'scripts', 'stub-reply.mjs'), 'utf8')
		expect(script).toContain('const log = null')
		const setup = readFileSync(join(folder, 'setup.sh'), 'utf8')
		expect(setup).toContain("echo '/.skill-test/' >> .git/info/exclude")
		expect(setup).toContain("cp -R '")
	})

	it("writes a case's own model over the run's (R161)", () => {
		const target = mkdtempSync(join(tmpdir(), 'plugin-eval-suite-'))
		const own = plan()
		own.cases = own.cases.map((item) => (item.id === 'two-prs' ? { ...item, model: 'opus' } : item))
		writePluginEvalSuite(own, target, 'release-notes', 'sonnet')
		const read = (id: string) => parse(readFileSync(join(target, pluginEvalDir, id, 'case.yaml'), 'utf8'))
		expect(read('two-prs').execution.model).toBe('opus')
		expect(read('trigger-1').execution.model).toBe('sonnet')
	})

	it('adds the subagent tool to the tools of a case marked subagents, and only to it (#439, E-CC-H15)', () => {
		const target = mkdtempSync(join(tmpdir(), 'plugin-eval-suite-'))
		const marked = plan()
		marked.cases = marked.cases.map((item) => (item.id === 'two-prs' ? { ...item, subagents: true } : item))
		writePluginEvalSuite(marked, target, 'release-notes')
		const outcome = parse(readFileSync(join(target, pluginEvalDir, 'two-prs', 'case.yaml'), 'utf8'))
		expect(outcome.execution.allowed_tools).toEqual(['Read', 'Glob', 'Grep', 'Skill', 'Write', 'Edit', 'Bash', 'Agent'])
		const trigger = parse(readFileSync(join(target, pluginEvalDir, 'trigger-1', 'case.yaml'), 'utf8'))
		expect(trigger.execution.allowed_tools).not.toContain('Agent')
	})

	it('starts each run in a git repository holding the case files, committed', () => {
		const target = mkdtempSync(join(tmpdir(), 'plugin-eval-suite-'))
		writePluginEvalSuite(plan(), target, 'release-notes')
		const workspace = mkdtempSync(join(tmpdir(), 'plugin-eval-workspace-'))
		execFileSync('bash', [join(target, pluginEvalDir, 'two-prs', 'setup.sh')], { cwd: workspace })
		expect(existsSync(join(workspace, 'prs.json'))).toBe(true)
		expect(execFileSync('git', ['log', '--format=%s'], { cwd: workspace, encoding: 'utf8' }).trim()).toBe('case files')
		expect(execFileSync('git', ['status', '--porcelain'], { cwd: workspace, encoding: 'utf8' })).toBe('')
	})

	it.each([undefined, 'trunk'])(
		'starts that repository on main, with init.defaultBranch %s in the config git reads',
		(defaultBranch) => {
			const target = mkdtempSync(join(tmpdir(), 'plugin-eval-suite-'))
			writePluginEvalSuite(plan(), target, 'release-notes')
			const workspace = mkdtempSync(join(tmpdir(), 'plugin-eval-workspace-'))
			const config = join(mkdtempSync(join(tmpdir(), 'plugin-eval-config-')), 'gitconfig')
			writeFileSync(config, defaultBranch ? `[init]\n\tdefaultBranch = ${defaultBranch}\n` : '')
			const env = { ...process.env, GIT_CONFIG_GLOBAL: config, GIT_CONFIG_SYSTEM: config }
			execFileSync('bash', [join(target, pluginEvalDir, 'two-prs', 'setup.sh')], { cwd: workspace, env })
			expect(readFileSync(join(workspace, '.git', 'HEAD'), 'utf8').trim()).toBe('ref: refs/heads/main')
		},
	)
})

describe('writePluginEvalSuite setup scripts (R155, R157)', () => {
	const cli = join(dirname(createRequire(import.meta.url).resolve('@anthropic-ai/sandbox-runtime')), 'cli.js')
	let down = ''
	const sandboxStarts = (() => {
		const folder = mkdtempSync(join(tmpdir(), 'plugin-eval-srt-'))
		writeFileSync(join(folder, 's.json'), JSON.stringify(scriptSandboxSettings(folder)))
		try {
			execFileSync(process.execPath, [cli, '--settings', join(folder, 's.json'), '-c', 'true'], { stdio: 'pipe' })
			return true
		} catch (error) {
			down = String((error as { stderr?: unknown }).stderr || (error as Error).message).trim()
			return false
		}
	})()
	if (process.env['SKILL_TEST_REQUIRE_SANDBOX'] && !sandboxStarts)
		throw new Error(`the script sandbox does not start on this machine: ${down}`)

	function scaffold(
		setup: string,
		sandbox: { node: string; cli: string } | 'none' = { node: process.execPath, cli },
		file = 'two-prs.sh',
	): { workspace: string; outside: string; run: () => string; script: string } {
		const skill = goodSkill({
			'evals/evals.yaml': `outcome:
  - { id: two-prs, prompt: write the notes, files: files/two-prs, setup: setup/${file} }
rubrics:
  C1:
    - contains: x
  C2:
    - contains: x
`,
			[`evals/setup/${file}`]: setup,
		})
		const planned = planTest(skill, { threads: 8 })
		if ('problem' in planned) throw new Error(planned.problem)
		const target = mkdtempSync(join(tmpdir(), 'plugin-eval-suite-'))
		writePluginEvalSuite(planned.plan, target, 'release-notes', undefined, sandbox)
		const workspace = mkdtempSync(join(tmpdir(), 'plugin-eval-workspace-'))
		const outside = mkdtempSync(join(tmpdir(), 'plugin-eval-outside-'))
		const run = () =>
			execFileSync('bash', [join(target, pluginEvalDir, 'two-prs', 'setup.sh')], {
				cwd: workspace,
				encoding: 'utf8',
				stdio: 'pipe',
				env: { ...process.env, OUTSIDE: outside },
			})
		return { workspace, outside, run, script: readFileSync(join(target, pluginEvalDir, 'two-prs', 'setup.sh'), 'utf8') }
	}

	it('in a folder-only test, runs the setup script in the workspace with no script sandbox, and fails the scaffold with the marker (#302)', () => {
		const passing = scaffold('set -e\necho draft > draft.txt\n', 'none')
		expect(passing.script).not.toContain('srt.json')
		passing.run()
		expect(execFileSync('git', ['status', '--porcelain'], { cwd: passing.workspace, encoding: 'utf8' }).trim()).toBe(
			'?? draft.txt',
		)
		const failing = scaffold('echo broke >&2\nexit 3\n', 'none')
		let said = ''
		try {
			failing.run()
		} catch (error) {
			said = String((error as { stderr?: string }).stderr)
		}
		expect(said).toContain('broke')
		expect(said).toContain(setupFailedMarker)
	})

	it("keeps the setup script's extension, so an .mjs module with a hashbang runs through Node, and a .sh still runs (#433)", () => {
		const module = scaffold(
			"#!/usr/bin/env node\nimport { writeFileSync } from 'node:fs'\nwriteFileSync('draft.txt', 'draft')\n",
			'none',
			'two-prs.mjs',
		)
		expect(module.script).toContain('skill-test-setup.mjs')
		module.run()
		expect(readFileSync(join(module.workspace, 'draft.txt'), 'utf8')).toBe('draft')
		const shell = scaffold('#!/bin/bash\nset -e\necho draft > draft.txt\n', 'none')
		expect(shell.script).toContain('skill-test-setup.sh')
		shell.run()
		expect(readFileSync(join(shell.workspace, 'draft.txt'), 'utf8')).toBe('draft\n')
	})

	it.skipIf(!sandboxStarts)('runs an .mjs setup script with a hashbang inside the script sandbox (#433)', () => {
		const { workspace, run } = scaffold(
			"#!/usr/bin/env node\nimport { writeFileSync } from 'node:fs'\nwriteFileSync('draft.txt', 'draft')\n",
			undefined,
			'two-prs.mjs',
		)
		run()
		expect(readFileSync(join(workspace, 'draft.txt'), 'utf8')).toBe('draft')
	})

	it.skipIf(!sandboxStarts)('runs the setup script in the workspace after the case files are committed', () => {
		const { workspace, run } = scaffold(
			'set -e\necho more > more.txt\ngit add more.txt\ngit commit -q -m more\necho draft > draft.txt\n',
		)
		run()
		expect(execFileSync('git', ['log', '--format=%s'], { cwd: workspace, encoding: 'utf8' }).trim()).toBe(
			'more\ncase files',
		)
		expect(execFileSync('git', ['status', '--porcelain'], { cwd: workspace, encoding: 'utf8' }).trim()).toBe(
			'?? draft.txt',
		)
	})

	it.skipIf(!sandboxStarts)('shows the setup script no placeholder for what the sandbox protects', () => {
		const { workspace, run } = scaffold('set -e\ntest -z "$(git status --porcelain --untracked-files=all)"\n')
		run()
		expect(
			execFileSync('git', ['status', '--porcelain', '--untracked-files=all'], { cwd: workspace, encoding: 'utf8' }),
		).toBe('')
	})

	it.skipIf(!sandboxStarts)("refuses the setup script a write to the repository's .git/config", () => {
		const { run } = scaffold('echo "[core]" >> .git/config\n')
		expect(run).toThrow()
	})

	it.skipIf(!sandboxStarts)(
		'fails the scaffold, with the marker, when the setup script writes outside the workspace',
		() => {
			const { outside, run } = scaffold('echo escaped > "$OUTSIDE/escaped.txt"\n')
			let said = ''
			try {
				run()
			} catch (error) {
				said = String((error as { stderr?: string }).stderr)
			}
			expect(said).toContain(setupFailedMarker)
			expect(existsSync(join(outside, 'escaped.txt'))).toBe(false)
		},
	)
})

describe('pluginEvalRows fired (#437)', () => {
	const fired = (graders: { name: string; passed: boolean }[]) =>
		(
			pluginEvalRows({ cases: [{ name: 'trigger-1', arms: { with: [{ graders }] } }] }, plan(), {
				with: 'with-skill',
			}) as { response: { metadata: { fired: boolean } }; gradingResult: { componentResults: unknown[] } }[]
		)[0]
	it('counts a run as fired when the slash grader passed without a Skill call, and reports no criterion for it', () => {
		const row = fired([
			{ name: 'fired', passed: false },
			{ name: slashFiredGrader, passed: true },
		])
		expect(row?.response.metadata.fired).toBe(true)
		expect(row?.gradingResult.componentResults).toEqual([])
	})

	it('counts a run as not fired when neither grader passed', () => {
		expect(
			fired([
				{ name: 'fired', passed: false },
				{ name: slashFiredGrader, passed: false },
			])?.response.metadata.fired,
		).toBe(false)
	})
})

describe('pluginEvalRows setup failures (R156, E-CC-H12)', () => {
	it('reads a scaffold that failed in the setup script as a setup failure, with its output', () => {
		const rows = pluginEvalRows(
			{
				cases: [
					{
						name: 'two-prs',
						arms: {
							with: [
								{
									error: `scaffold failed (exit 3): preparing no such branch: main ${setupFailedMarker} `,
									graders: [],
								},
							],
						},
					},
				],
			},
			plan(),
			{ with: 'with-skill' },
		) as { response: { error: string; metadata: Record<string, unknown> } }[]
		expect(rows[0]?.response.error).toBe('setup script failed: preparing no such branch: main')
		expect(rows[0]?.response.metadata['setupFailed']).toEqual({ text: 'preparing no such branch: main' })
	})
})

/** A fake `claude plugin eval` result (E-CC-H9): every case passes with the skill, and fails without it. */
function fakePluginEval(calls: string[][]): PluginEvalRun {
	return async (args, _output) => {
		calls.push(args)
		const target = args[0] as string
		const tag = args[args.indexOf('--tag') + 1]
		const twoArms = args[args.indexOf('--ablation') + 1] === 'with-without'
		const root = join(target, pluginEvalDir)
		const cases = execFileSync('ls', [root], { encoding: 'utf8' })
			.trim()
			.split('\n')
			.map((name) => parse(readFileSync(join(root, name, 'case.yaml'), 'utf8')))
			.filter((item) => item.tags.includes(tag))
		const run = (pass: boolean, item: { execution: { prompt: string }; graders: { name: string }[] }) => ({
			error: null,
			costUsd: 0.01,
			graders: item.graders
				.filter((g) => pass || g.name !== 'fired')
				.map((g) => ({
					name: g.name,
					passed: g.name === 'fired' ? !/review|commit|summarize/.test(item.execution.prompt) : pass,
				})),
		})
		const result = {
			schemaVersion: 1,
			cases: cases.map((item) => ({
				name: item.name,
				arms: {
					with: [0, 1, 2].map(() => run(!target.endsWith('plugin-baseline'), item)),
					...(twoArms ? { without: [0, 1, 2].map(() => run(false, item)) } : {}),
				},
			})),
		}
		return { output: result }
	}
}

describe('runPluginEval', () => {
	it.skipIf(process.platform === 'win32')(
		"starts claude plugin eval without the caller's git variables (#991)",
		async () => {
			const folder = mkdtempSync(join(tmpdir(), 'plugin-eval-env-'))
			const output = join(folder, 'out.json')
			writeFileSync(
				join(folder, 'claude'),
				`#!${process.execPath}
require('node:fs').writeFileSync(${JSON.stringify(output)}, JSON.stringify(Object.keys(process.env).filter((name) => name.startsWith('GIT_'))))
`,
				{ mode: 0o755 },
			)
			vi.stubEnv('PATH', `${folder}${delimiter}${process.env['PATH']}`)
			vi.stubEnv('GIT_CONFIG_GLOBAL', join(folder, 'gitconfig'))
			vi.stubEnv('GIT_DIR', join(folder, '.git'))
			vi.stubEnv('GIT_CONFIG_NOSYSTEM', '1')
			onTestFinished(() => void vi.unstubAllEnvs())

			const ran = await runPluginEval([], output)

			expect(ran).toEqual({ output: expect.not.arrayContaining(['GIT_CONFIG_GLOBAL', 'GIT_DIR']) })
			expect(ran).toEqual({ output: expect.arrayContaining(['GIT_CONFIG_NOSYSTEM']) })
		},
	)
})

describe('runPluginEvalTest', () => {
	it('stops with a sandbox problem, running no case, when a setup script cannot be contained (R157)', async () => {
		const skill = goodSkill({
			'evals/evals.yaml':
				'outcome:\n  - { id: two-prs, prompt: write the notes, setup: setup/two-prs.sh }\nrubrics:\n  C1:\n    - contains: x\n  C2:\n    - contains: x\n',
			'evals/setup/two-prs.sh': 'true\n',
		})
		const planned = planTest(skill, { threads: 8 })
		if ('problem' in planned) throw new Error(planned.problem)
		const calls: string[][] = []
		const ran = await runPluginEvalTest({
			plan: planned.plan,
			skill,
			skillName: 'release-notes',
			verification: 'v',
			at: '2026-11-15T00:00:00.000Z',
			run: fakePluginEval(calls),
			scriptSandbox: async () => ({ problem: 'the script sandbox cannot start: bwrap missing' }),
		})
		expect(ran).toEqual({ code: 'sandbox', problem: 'the script sandbox cannot start: bwrap missing' })
		expect(calls).toEqual([])
	})

	describe('stubs (#484, R198)', () => {
		const specSkill =
			'---\nname: spec\ndescription: Write the spec for a change. Not for notes.\n---\n\nReal spec body.\n'
		/** A skill developed in the plugin `acme`, which holds a second skill, `spec`, that the skill calls. */
		const stubbed = () => {
			const skill = goodSkill({
				'evals/evals.yaml':
					'outcome:\n  - { id: plain, prompt: write the notes }\n  - { id: stub-spec, prompt: write the notes, stubs: { spec: stubs/spec.md } }\n  - { id: stub-spec-too, prompt: write the notes, stubs: { "acme:spec": stubs/spec.md } }\n  - { id: stub-ghost, prompt: write the notes, stubs: { ghost: stubs/ghost.md } }\nrubrics:\n  C1:\n    - contains: x\n  C2:\n    - contains: x\n',
				'evals/stubs/spec.md': 'spec reply\n',
				'evals/stubs/ghost.md': 'ghost reply\n',
			})
			const root = dirname(dirname(skill.folder))
			mkdirSync(join(root, '.claude-plugin'), { recursive: true })
			writeFileSync(join(root, '.claude-plugin', 'plugin.json'), JSON.stringify({ name: 'acme', version: '1.0.0' }))
			mkdirSync(join(root, 'skills', 'spec', 'references'), { recursive: true })
			writeFileSync(join(root, 'skills', 'spec', 'SKILL.md'), specSkill)
			writeFileSync(join(root, 'skills', 'spec', 'references', 'extra.md'), 'extra')
			const planned = planTest(skill, { threads: 8 })
			if ('problem' in planned) throw new Error(planned.problem)
			return { skill, plan: planned.plan }
		}
		type Seen = {
			target: string
			tag: string
			cases: string[]
			spec: string
			extra: boolean
			setup: Record<string, string>
		}
		/** The fake run, which also records what each call's plugin copy and suite held while it ran. */
		const watching = (seen: Seen[]) => {
			const inner = fakePluginEval([])
			const run: PluginEvalRun = async (args, output, progress) => {
				const target = args[0] as string
				const root = join(target, pluginEvalDir)
				const tag = args[args.indexOf('--tag') + 1] as string
				const names = execFileSync('ls', [root], { encoding: 'utf8' }).trim().split('\n')
				const cases = names.filter((name) =>
					parse(readFileSync(join(root, name, 'case.yaml'), 'utf8')).tags.includes(tag),
				)
				seen.push({
					target,
					tag,
					cases,
					spec: readFileSync(join(target, 'skills', 'spec', 'SKILL.md'), 'utf8'),
					extra: existsSync(join(target, 'skills', 'spec', 'references', 'extra.md')),
					setup: Object.fromEntries(cases.map((name) => [name, readFileSync(join(root, name, 'setup.sh'), 'utf8')])),
				})
				return inner(args, output, progress)
			}
			return run
		}
		const base = { skillName: 'release-notes', verification: 'v', at: '2026-11-15T00:00:00.000Z' }

		it('does not run a case with `beside`, with --sequential too, and says why (#803)', async () => {
			const { skill, plan } = stubbed()
			const beside = [{ name: 'other', file: '/nowhere' }]
			const seen: Seen[] = []
			const ran = await runPluginEvalTest({
				...base,
				plan: {
					...plan,
					cases: plan.cases.map((item) => (item.id === 'plain' ? { ...item, beside } : item)),
				},
				skill,
				run: watching(seen),
				sequential: true,
				sandbox: shippedSandbox('folder-only'),
			})
			if (!('result' in ran)) throw new Error('expected a result')
			expect(seen.flatMap((call) => call.cases)).not.toContain('plain')
			expect(ran.result.notRun).toContainEqual({
				case: 'plain',
				kind: 'skipped',
				reason:
					'beside-unsupported: plugin-eval cannot offer a skill beside the one under test for one case; use a backend that can, such as promptfoo',
			})
			expect(ran.warnings).toContain('beside-unsupported: plain not run; run them on promptfoo')
		})

		it('does not run a case that stubs a command, with --sequential too, and says why (#749)', async () => {
			const { skill, plan } = stubbed()
			const seen: Seen[] = []
			const ran = await runPluginEvalTest({
				...base,
				plan: {
					...plan,
					cases: plan.cases.map((item) => (item.id === 'plain' ? { ...item, commandStubs: ['pretend-off'] } : item)),
				},
				skill,
				run: watching(seen),
				sequential: true,
				sandbox: shippedSandbox('folder-only'),
			})
			if (!('result' in ran)) throw new Error('expected a result')
			expect(seen.flatMap((call) => call.cases)).not.toContain('plain')
			expect(ran.result.notRun).toContainEqual({
				case: 'plain',
				kind: 'skipped',
				reason: expect.stringMatching(/^command-stubs-unsupported: /),
			})
			expect(ran.warnings).toContain('command-stubs-unsupported: plain not run; run them on promptfoo')
		})

		it('without --sequential, does not run the cases with stubs, reports them not run with the reason, and runs the rest', async () => {
			const { skill, plan } = stubbed()
			const seen: Seen[] = []
			const ran = await runPluginEvalTest({
				...base,
				plan,
				skill,
				run: watching(seen),
				sandbox: shippedSandbox('folder-only'),
			})
			if (!('result' in ran)) throw new Error('expected a result')
			expect(seen.flatMap((call) => call.cases).filter((name) => name.startsWith('stub'))).toEqual([])
			expect(seen.some((call) => call.cases.includes('plain'))).toBe(true)
			expect(ran.result.notRun).toEqual(
				['stub-spec', 'stub-spec-too', 'stub-ghost'].map((id) => ({
					case: id,
					kind: 'skipped',
					reason:
						'stubs-unsupported: plugin-eval runs every case on one plugin copy, so it cannot stub a skill for one case; rerun these cases with --sequential, or use a backend that copies the plugin per run, such as promptfoo',
				})),
			)
			expect(ran.result.cases.find((item) => item.case === 'stub-spec')?.status).toBe('not-run')
			// the real spec skill stays in every copy
			expect(seen.every((call) => !call.spec.includes('BEGIN STUB REPLY'))).toBe(true)
			const warning = ran.warnings.filter((line) => line.startsWith('stubs-unsupported:'))
			expect(warning).toHaveLength(1)
			expect(warning[0]).toContain(
				`skill test ${skill.folder} --backend plugin-eval --sequential --case stub-spec --case stub-spec-too --case stub-ghost`,
			)
			expect(ran.warnings.some((line) => /run with the real skills/.test(line))).toBe(false)
		})

		it('with --sequential, makes one call per stub set, each on a plugin copy with its stubs placed, baseline too', async () => {
			const { skill, plan } = stubbed()
			const baselineFolder = join(dirname(skill.folder), 'release-notes-old')
			mkdirSync(baselineFolder)
			writeFileSync(join(baselineFolder, 'SKILL.md'), goodSkillMd)
			const seen: Seen[] = []
			const ran = await runPluginEvalTest({
				...base,
				plan,
				skill,
				baselineFolder,
				sequential: true,
				run: watching(seen),
				sandbox: shippedSandbox('folder-only'),
			})
			if (!('result' in ran)) throw new Error('expected a result')
			expect(ran.result.notRun).toEqual([])
			expect(ran.warnings.filter((line) => line.startsWith('stubs-unsupported:'))).toEqual([])
			const outcome = seen.filter((call) => call.tag === 'outcome')
			// One call per stub set, with-skill copy then baseline copy: no stubs, {spec}, {acme:spec}, {ghost}.
			expect(outcome.map((call) => call.cases)).toEqual([
				['plain'],
				['plain'],
				['stub-spec'],
				['stub-spec'],
				['stub-spec-too'],
				['stub-spec-too'],
				['stub-ghost'],
				['stub-ghost'],
			])
			expect(new Set(outcome.map((call) => call.target)).size).toBe(8)
			const [plain, , placed, placedBaseline, placedToo, , ghost, ghostBaseline] = outcome as Seen[]
			// No stubs: the real skill. A copy holding the skill gets a folder of the stub alone, its description as written.
			expect(plain?.spec).toBe(specSkill)
			for (const call of [placed, placedBaseline, placedToo]) {
				expect(call?.spec).toContain('name: spec\ndescription: Write the spec for a change. Not for notes.\n---')
				expect(call?.spec).toContain('--- BEGIN STUB REPLY ---\nspec reply\n--- END STUB REPLY ---')
				expect(call?.extra).toBe(false)
			}
			expect(placed?.setup['stub-spec']).not.toContain('.claude/skills')
			// A skill the copy lacks is written by the scaffold as a project skill after the case files, kept out of git status.
			for (const call of [ghost, ghostBaseline]) {
				expect(call?.spec).toBe(specSkill)
				const script = call?.setup['stub-ghost'] as string
				expect(script).toContain("echo '/.claude/skills/' >> .git/info/exclude")
				expect(script).toMatch(/cp -R '[^']*skill-test-stub-1'\/\. '\.claude\/skills\/ghost'/)
				expect(script.indexOf('case files')).toBeLessThan(script.indexOf('.claude/skills/ghost'))
			}
			expect(plain?.setup['plain']).not.toContain('.claude/skills')
			expect(ran.result.totalRuns).toBe(24)
		})
	})

	it('in a folder-only test, needs no script sandbox for a setup script, and records sandbox none (#302)', async () => {
		const skill = goodSkill({
			'evals/evals.yaml':
				'outcome:\n  - { id: two-prs, prompt: write the notes, setup: setup/two-prs.sh }\nrubrics:\n  C1:\n    - contains: x\n  C2:\n    - contains: x\n',
			'evals/setup/two-prs.sh': 'true\n',
		})
		const planned = planTest(skill, { threads: 8 })
		if ('problem' in planned) throw new Error(planned.problem)
		const calls: string[][] = []
		let asked = false
		const ran = await runPluginEvalTest({
			plan: planned.plan,
			skill,
			skillName: 'release-notes',
			verification: 'v',
			at: '2026-11-15T00:00:00.000Z',
			run: fakePluginEval(calls),
			scriptSandbox: async () => {
				asked = true
				return { problem: 'the script sandbox cannot start: bwrap missing' }
			},
			sandbox: shippedSandbox('folder-only'),
		})
		expect(asked).toBe(false)
		expect(calls.length).toBeGreaterThan(0)
		expect('result' in ran && ran.result.sandbox).toBe('none')
	})

	it('runs triggers with one arm and outcomes beside the no-plugin arm, giving the result a promptfoo run gives', async () => {
		const skill = goodSkill()
		const calls: string[][] = []
		const options = {
			plan: plan(),
			skill,
			skillName: 'release-notes',
			verification: 'v',
			at: '2026-11-12T00:00:00.000Z',
		}
		const ran = await runPluginEvalTest({ ...options, run: fakePluginEval(calls) })
		if ('problem' in ran) throw new Error(ran.problem)
		expect(calls.map((args) => [args[args.indexOf('--tag') + 1], args[args.indexOf('--ablation') + 1]])).toEqual([
			['trigger', 'none'],
			['outcome', 'with-without'],
		])
		expect(calls[0]).toEqual(expect.arrayContaining(['--trust-plugin', '--scaffold', '--no-publish', '--json']))
		expect(ran.result.criteria).toEqual([
			{ id: 'C1', status: 'pass', passed: 3, ran: 3, baseline: { passed: 0, ran: 3 } },
			{ id: 'C2', status: 'pass', passed: 3, ran: 3, baseline: { passed: 0, ran: 3 } },
		])
		expect(ran.result.cases.every((item) => item.status === 'pass')).toBe(true)
		expect(ran.result).toMatchObject({ version: 1, baseline: 'without the skill', cost: 0.24, totalRuns: 24 })

		// The same keys as a promptfoo run's result.
		const promptfoo = await runTest({
			...options,
			sandbox: shippedSandbox('claude-code'),
			run: async () => ({ output: { results: { results: [] } } }),
		})
		if ('problem' in promptfoo) throw new Error(promptfoo.problem)
		// The promptfoo run here makes no run, so it says nothing of the model the runs ran on (#567).
		const keys = (value: object) =>
			Object.keys(value)
				.filter((key) => key !== 'cost' && key !== 'modelRecordedBy')
				.sort()
		expect(keys(ran.result)).toEqual(keys(promptfoo.result))
	})

	describe('in rounds (#793)', () => {
		const ids = (planned: TestPlan, kind: string) =>
			planned.cases.filter((item) => item.kind === kind).map((item) => item.id)
		const inRounds = async (change: (run: Record<string, any>, name: string) => void, keepGoing = false, more = {}) => {
			const skill = goodSkill()
			const planned = plan()
			const triggers = ids(planned, 'trigger')
			const calls: string[][] = []
			const run: PluginEvalRun = async (...given) => {
				const ran = await fakePluginEval(calls)(...given)
				if ('output' in ran)
					for (const item of (ran.output as { cases: { name: string; arms: Record<string, any[]> }[] }).cases)
						for (const one of item.arms['with'] ?? []) change(one, item.name)
				return ran
			}
			const ran = await runPluginEvalTest({
				plan: planned,
				skill,
				skillName: 'release-notes',
				verification: 'v',
				at: '2026-11-12T00:00:00.000Z',
				rounds: [triggers.slice(0, 4), triggers.slice(4), ids(planned, 'outcome')],
				keepGoing,
				run,
				...more,
			})
			if ('problem' in ran) throw new Error(ran.problem)
			return { calls, result: ran.result, later: [...triggers.slice(4), ...ids(planned, 'outcome')] }
		}
		const failing = (run: Record<string, any>, name: string) => {
			if (name.includes('trigger-1')) for (const grader of run['graders']) grader.passed = false
		}
		const limited = (run: Record<string, any>) => {
			run['error'] = "You've hit your 5-hour limit · resets 4:40am (America/Los_Angeles)"
		}

		it('R244: starts no round after one with a failed case, and names what was not reached', async () => {
			const { calls, result, later } = await inRounds(failing)
			expect(calls).toHaveLength(1)
			expect(result.rounds).toEqual({ ran: 1, of: 3, failed: ['trigger-1'], notReached: later })
		})

		it('R248: runs every round when told to keep going', async () => {
			const { calls, result } = await inRounds(failing, true)
			expect(calls).toHaveLength(3)
			expect(result.rounds).toEqual({ ran: 3, of: 3, failed: ['trigger-1'] })
		})

		it('R245: starts no round after the usage limit, and counts the runs of the later ones as left', async () => {
			const { calls, result, later } = await inRounds(limited)
			expect(calls).toHaveLength(1)
			expect(result.rounds).not.toHaveProperty('notReached')
			const left = new Set(result.incomplete?.left.map((item) => item.case))
			for (const id of later) expect(left).toContain(id)
			// four triggers and two more at 3 runs, and the outcome cases in both arms
			expect(result.incomplete?.left).toHaveLength(result.totalRuns as number)
		})

		it('R245: counts no baseline run as left when the baseline folder holds no skill', async () => {
			const { result } = await inRounds(limited, false, { baselineFolder: '/no-such-skill' })
			expect(result.incomplete?.left.length).toBeGreaterThan(0)
			expect(result.incomplete?.left.filter((item) => item.arm === 'baseline')).toEqual([])
		})
	})

	it('runs the baseline as a second suite on the plugin copy without the skill when the skill is in a plugin (R91)', async () => {
		const skill = goodSkill()
		const { mkdirSync, writeFileSync } = await import('node:fs')
		const pluginRoot = join(skill.folder, '..')
		mkdirSync(join(pluginRoot, '.claude-plugin'), { recursive: true })
		writeFileSync(join(pluginRoot, '.claude-plugin', 'plugin.json'), '{"name":"notes-kit","skills":"./"}')
		const calls: string[][] = []
		const ran = await runPluginEvalTest({
			plan: plan(),
			skill,
			skillName: 'release-notes',
			verification: 'v',
			at: 'now',
			run: fakePluginEval(calls),
		})
		if ('problem' in ran) throw new Error(ran.problem)
		expect(calls.map((args) => [args[0]?.split('/').pop(), args[args.indexOf('--ablation') + 1]])).toEqual([
			['plugin-with', 'none'],
			['plugin-with', 'none'],
			['plugin-baseline', 'none'],
		])
		expect(ran.result.criteria[0]?.baseline).toEqual({ passed: 0, ran: 3 })
	})

	it('stops before any run when the plugin declares dependencies, which claude plugin eval cannot load (E-CC-H11)', async () => {
		const skill = goodSkill()
		const { mkdirSync, writeFileSync } = await import('node:fs')
		const pluginRoot = join(skill.folder, '..')
		mkdirSync(join(pluginRoot, '.claude-plugin'), { recursive: true })
		writeFileSync(
			join(pluginRoot, '.claude-plugin', 'plugin.json'),
			'{"name":"notes-kit","skills":"./","dependencies":["cyber-agentkit"]}',
		)
		const calls: string[][] = []
		const ran = await runPluginEvalTest({
			plan: plan(),
			skill,
			skillName: 'release-notes',
			verification: 'v',
			at: 'now',
			run: fakePluginEval(calls),
		})
		expect(ran).toMatchObject({ code: 'dependency-unsupported' })
		expect('problem' in ran && ran.problem).toContain('notes-kit depends on cyber-agentkit')
		expect(calls).toEqual([])
	})

	it('stops before any run when the plugin does not load', async () => {
		const calls: string[][] = []
		const ran = await runPluginEvalTest({
			plan: plan(),
			skill: goodSkill(),
			skillName: 'release-notes',
			verification: 'v',
			at: 'now',
			run: fakePluginEval(calls),
			listPlugins: async (folders) => ({
				plugins: folders.map((installPath) => ({ installPath, enabled: false, errors: ['broken manifest'] })),
			}),
		})
		expect(ran).toEqual({ code: 'plugin-load', problem: 'skill-test does not load: broken manifest' })
		expect(calls).toEqual([])
	})

	it('answers the problem when claude plugin eval writes no result', async () => {
		const ran = await runPluginEvalTest({
			plan: plan(),
			skill: goodSkill(),
			skillName: 'release-notes',
			verification: 'v',
			at: 'now',
			run: async () => ({ problem: 'plugin eval is currently unavailable' }),
		})
		expect(ran).toEqual({ problem: 'claude plugin eval did not run: plugin eval is currently unavailable' })
	})
})
