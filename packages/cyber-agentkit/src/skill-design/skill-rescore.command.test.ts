import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { cli } from 'clibuilder'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { parse } from 'yaml'
import { createSkillCommand } from './skill.command.js'
import { goodEvals, goodSkill } from './skill-design.fixtures.js'
import type { PromptfooRun } from './skill-test.js'
import type { Reply } from './test-result.js'

const stdout = vi.spyOn(process.stdout, 'write').mockImplementation(() => true)
const stderr = vi.spyOn(process.stderr, 'write').mockImplementation(() => true)
let fakeHome = ''
beforeEach(() => {
	fakeHome = mkdtempSync(join(tmpdir(), 'skill-rescore-home-'))
	vi.stubEnv('HOME', fakeHome)
	vi.stubEnv('USERPROFILE', fakeHome)
})
afterEach(() => {
	stdout.mockClear()
	stderr.mockClear()
	vi.unstubAllEnvs()
})
const ownPlugin = { name: 'cyber-agentkit', root: fileURLToPath(new URL('../..', import.meta.url)) }
const printed = () => stdout.mock.calls.map(([chunk]) => String(chunk)).join('')
const errors = () => stderr.mock.calls.map(([chunk]) => String(chunk)).join('')

/** The outcome case of `goodEvals`, with C1 decided by a judge alone, C2 by a script-free check kept as saved. */
const judgedEvals = goodEvals.replace('    - contains: "## Release notes"', '    - judge: Pass when it has notes.')

/** A repository with a saved result of release-notes: its replies, and the result naming them. */
function saved(replies: Reply[]): { root: string; folder: string; resultFolder: string } {
	const skill = goodSkill({ 'evals/evals.yaml': judgedEvals })
	const root = mkdtempSync(join(tmpdir(), 'skill-rescore-repo-'))
	mkdirSync(join(root, '.git'))
	const resultFolder = join(root, '.agents', 'skill-design', 'results', 'release-notes')
	mkdirSync(resultFolder, { recursive: true })
	writeFileSync(join(resultFolder, 'at.replies.json'), JSON.stringify(replies))
	writeFileSync(join(resultFolder, 'latest.json'), JSON.stringify({ at: 'then', replies: 'at.replies.json' }))
	return { root, folder: skill.folder, resultFolder }
}

const reply = (run: number, arm: string, c1: boolean): Reply => ({
	case: 'two-prs',
	arm,
	run,
	outcome: c1 ? 'pass' : 'fail',
	reply: `reply ${arm} ${run}`,
	criteria: { C1: { pass: c1 }, C2: { pass: true } },
})

/** A fake promptfoo that answers each echoed reply with `verdict(reply text)`. */
function fakeJudge(verdict: (reply: string) => boolean, seen: { config?: Record<string, unknown> } = {}): PromptfooRun {
	return async (folder, config) => {
		const parsed: Record<string, unknown> = parse(readFileSync(join(folder, config), 'utf8'))
		seen.config = parsed
		const tests = parsed['tests'] as { description: string; vars: { reply: string }; assert: { metric: string }[] }[]
		return {
			output: {
				results: {
					results: tests.map((item) => ({
						testCase: { description: item.description },
						response: { output: item.vars.reply },
						gradingResult: {
							componentResults: item.assert.map((a) => ({
								pass: verdict(item.vars.reply),
								reason: 'too thin',
								assertion: { metric: a.metric },
							})),
						},
					})),
				},
			},
		}
	}
}

async function rescore(folder: string, root: string, run: PromptfooRun, ...extra: string[]) {
	const app = cli({ name: 'cyber-agentkit', version: '0.0.0', description: 'x', format: 'json' }).command(
		createSkillCommand({
			resolveModels: async () => ({ models: {} }),
			listPlugins: async () => ({ plugins: [] }),
			installedPlugins: async () => [],
			plugin: ownPlugin,
			runPromptfoo: run,
		}),
	)
	return app
		.parse<number | undefined>([
			'node',
			'cyber-agentkit',
			'skill',
			'rescore',
			folder,
			'--root',
			root,
			'--format',
			'json',
			...extra,
		])
		.then((code) => (typeof code === 'number' ? code : 0))
}

describe('skill rescore', () => {
	it('grades the saved replies with the current judge and lists the verdicts that changed, running no skill', async () => {
		const { root, folder, resultFolder } = saved([reply(1, 'with-skill', true), reply(2, 'with-skill', false)])
		const seen: { config?: Record<string, unknown> } = {}
		// The tightened rubric now fails run 1 and passes run 2.
		expect(
			await rescore(
				folder,
				root,
				fakeJudge((text) => text.endsWith('2'), seen),
			),
		).toBe(0)
		const out = JSON.parse(printed())
		expect(out).toMatchObject({ graded: 2, unchanged: 0 })
		expect(out.changed).toEqual([
			{ case: 'two-prs', arm: 'with-skill', run: 1, criterion: 'C1', saved: 'pass', now: 'fail', detail: 'too thin' },
			{ case: 'two-prs', arm: 'with-skill', run: 2, criterion: 'C1', saved: 'fail', now: 'pass' },
		])
		// Only the judged criterion is graded, on the echo provider: no skill provider, no run folder.
		expect(seen.config?.['providers']).toEqual(['echo'])
		expect(JSON.stringify(seen.config)).toContain('Pass when it has notes.')
		expect(JSON.stringify(seen.config)).not.toContain('C2')
		// Nothing is saved: the result folder holds what it did.
		expect(readdirSync(resultFolder).sort()).toEqual(['at.replies.json', 'latest.json'])
		expect(existsSync(join(folder, 'evals', 'expected.json'))).toBe(false)
	})

	it('reports an unchanged verdict as saved, and the criteria it does not grade as left alone', async () => {
		const { root, folder } = saved([reply(1, 'baseline', true)])
		expect(
			await rescore(
				folder,
				root,
				fakeJudge(() => true),
			),
		).toBe(0)
		expect(JSON.parse(printed())).toMatchObject({ graded: 1, unchanged: 1, changed: [] })
	})

	it('names a verdict the judge could not give, instead of counting it', async () => {
		const { root, folder } = saved([reply(1, 'with-skill', true)])
		const broken: PromptfooRun = async () => ({
			output: {
				results: {
					results: [{ testCase: { description: 'two-prs|with-skill|1' }, response: { error: 'Not logged in' } }],
				},
			},
		})
		expect(await rescore(folder, root, broken)).toBe(0)
		expect(JSON.parse(printed())).toMatchObject({ graded: 0, skipped: [{ criterion: 'C1', reason: 'Not logged in' }] })
	})

	it('stops when the last test saved no replies', async () => {
		const skill = goodSkill({ 'evals/evals.yaml': judgedEvals })
		const root = mkdtempSync(join(tmpdir(), 'skill-rescore-repo-'))
		mkdirSync(join(root, '.git'))
		expect(
			await rescore(
				skill.folder,
				root,
				fakeJudge(() => true),
			),
		).toBe(1)
		expect(errors()).toContain('error: no-replies')
	})
})
