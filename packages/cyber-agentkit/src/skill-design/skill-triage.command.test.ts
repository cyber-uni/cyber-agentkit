import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { cli } from 'clibuilder'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createSkillCommand } from './skill.command.js'
import { goodSkill } from './skill-design.fixtures.js'
import type { PromptfooRun } from './skill-test.js'
import type { Reply } from './test-result.js'

const stdout = vi.spyOn(process.stdout, 'write').mockImplementation(() => true)
const stderr = vi.spyOn(process.stderr, 'write').mockImplementation(() => true)
beforeEach(() => {
	const home = mkdtempSync(join(tmpdir(), 'skill-triage-home-'))
	vi.stubEnv('HOME', home)
	vi.stubEnv('USERPROFILE', home)
})
afterEach(() => {
	stdout.mockClear()
	stderr.mockClear()
	vi.unstubAllEnvs()
})
const ownPlugin = { name: 'cyber-agentkit', root: fileURLToPath(new URL('../..', import.meta.url)) }
const printed = () => stdout.mock.calls.map(([chunk]) => String(chunk)).join('')
const errors = () => stderr.mock.calls.map(([chunk]) => String(chunk)).join('')

const reply = (run: number, outcome: Reply['outcome'], text: string): Reply => ({
	case: 'two-prs',
	arm: 'with-skill',
	run,
	outcome,
	reply: text,
	criteria: { C1: { pass: outcome === 'pass' }, C2: { pass: outcome === 'pass' } },
})

/** A repository with a saved result for release-notes holding the given replies, or none saved. */
function repo(replies: Reply[] | undefined, extra: Record<string, unknown> = {}) {
	const skill = goodSkill()
	const root = mkdtempSync(join(tmpdir(), 'skill-triage-repo-'))
	mkdirSync(join(root, '.git'))
	if (replies) {
		const results = join(root, '.agents', 'skill-design', 'results', 'release-notes')
		mkdirSync(results, { recursive: true })
		writeFileSync(join(results, 'at.replies.json'), JSON.stringify(replies))
		const latest = {
			version: 1,
			skill: 'release-notes',
			at: '2026-12-04T10:00:00.000Z',
			runs: 3,
			threshold: 2,
			trigger: [],
			criteria: [],
			cases: [{ case: 'two-prs', status: 'fail', passed: 0, ran: replies.length }],
			notRun: [],
			replies: 'at.replies.json',
			...extra,
		}
		writeFileSync(join(results, 'latest.json'), JSON.stringify(latest))
	}
	return { root, folder: skill.folder }
}

async function runSkill(root: string, args: string[], run: PromptfooRun = async () => ({ output: {} })) {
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
		.parse<number | undefined>(['node', 'cyber-agentkit', 'skill', ...args, '--root', root, '--format', 'json'])
		.then((code) => (typeof code === 'number' ? code : 0))
}

async function triage(folder: string, root: string, id = 'two-prs', ...extra: string[]) {
	return runSkill(root, ['triage', folder, id, ...extra])
}

describe('skill triage', () => {
	it('reports the evidence for a failing case from the saved result, running nothing', async () => {
		const { root, folder } = repo([reply(1, 'fail', 'Merge pull request #1 is in'), reply(2, 'fail', 'nothing')])
		expect(await triage(folder, root)).toBe(0)
		const out = JSON.parse(printed())
		expect(out).toMatchObject({ case: 'two-prs', verdict: 'open', runs: { finished: 2, failed: 2 } })
		expect(out.checks.some((c: { kind: string }) => c.kind === 'not-regex')).toBe(true)
	})
	it('says not a verdict when the runs hit the cap', async () => {
		const { root, folder } = repo([reply(1, 'limit reached', '')])
		await triage(folder, root)
		expect(JSON.parse(printed())).toMatchObject({ verdict: 'not a verdict' })
	})
	it('stops when no test is saved', async () => {
		const { root, folder } = repo(undefined)
		expect(await triage(folder, root)).not.toBe(0)
		expect(errors()).toMatch(/no-replies/)
	})
	it('stops on a case the skill does not have', async () => {
		const { root, folder } = repo([reply(1, 'fail', 'x')])
		expect(await triage(folder, root, 'nope')).not.toBe(0)
		expect(errors()).toMatch(/unknown-case/)
	})
	it('stops on a case the last test did not run', async () => {
		const { root, folder } = repo([reply(1, 'fail', 'x')], { cases: [] })
		expect(await triage(folder, root)).not.toBe(0)
		expect(errors()).toMatch(/case-not-in-result/)
	})

	it('reads a case from an earlier saved result, and rescore and accept use that result', async () => {
		const skill = goodSkill()
		const root = mkdtempSync(join(tmpdir(), 'skill-triage-repo-'))
		mkdirSync(join(root, '.git'))
		const results = join(root, '.agents', 'skill-design', 'results', 'release-notes')
		mkdirSync(results, { recursive: true })
		const earlierAt = '2026-12-01T10:00:00.000Z'
		const earlierFile = '2026-12-01T10-00-00.000Z.json'
		const repliesName = '2026-12-01T10-00-00.000Z.replies.json'
		writeFileSync(join(results, repliesName), JSON.stringify([reply(1, 'fail', 'from the earlier batch')]))
		writeFileSync(
			join(results, earlierFile),
			JSON.stringify({
				version: 1,
				skill: 'release-notes',
				at: earlierAt,
				runs: 1,
				threshold: 1,
				trigger: [],
				criteria: [],
				cases: [{ case: 'two-prs', status: 'fail', passed: 0, ran: 1 }],
				baseline: 'without the skill',
				verification: 'test',
				replies: repliesName,
			}),
		)
		writeFileSync(
			join(results, 'latest.json'),
			JSON.stringify({
				version: 1,
				skill: 'release-notes',
				at: '2026-12-04T10:00:00.000Z',
				runs: 1,
				threshold: 1,
				trigger: [],
				criteria: [],
				cases: [{ case: 'other', status: 'pass', passed: 1, ran: 1 }],
				baseline: 'without the skill',
				verification: 'test',
				replies: 'later.replies.json',
			}),
		)
		writeFileSync(join(results, 'later.replies.json'), JSON.stringify([reply(1, 'pass', 'from the last batch')]))

		expect(await triage(skill.folder, root)).toBe(0)
		expect(JSON.parse(printed())).toMatchObject({
			case: 'two-prs',
			of: earlierAt,
			result: earlierFile,
		})
		expect(errors()).not.toMatch(/case-not-in-result/)

		stdout.mockClear()
		expect(await runSkill(root, ['rescore', skill.folder, '--case', 'two-prs'])).toBe(0)
		expect(JSON.parse(printed())).toMatchObject({ of: earlierAt, result: earlierFile })

		stdout.mockClear()
		expect(await runSkill(root, ['accept', skill.folder, '--case', 'two-prs', '--allow-failing'])).toBe(0)
		expect(JSON.parse(printed())).toMatchObject({ accepted: earlierAt, result: earlierFile, cases: ['two-prs'] })
		const expected = JSON.parse(readFileSync(join(skill.folder, 'evals', 'expected.json'), 'utf8')) as {
			entries: Record<string, { at: string }>
		}
		expect(expected.entries['two-prs']?.at).toBe(earlierAt)
	})

	it('uses the newest result that ran the case, unless --result names one', async () => {
		const { root, folder } = repo([reply(1, 'fail', 'latest reply')])
		const results = join(root, '.agents', 'skill-design', 'results', 'release-notes')
		const earlierFile = '2026-12-01T10-00-00.000Z.json'
		writeFileSync(join(results, 'earlier.replies.json'), JSON.stringify([reply(1, 'fail', 'earlier reply')]))
		writeFileSync(
			join(results, earlierFile),
			JSON.stringify({
				at: '2026-12-01T10:00:00.000Z',
				runs: 1,
				threshold: 1,
				trigger: [],
				criteria: [],
				cases: [{ case: 'two-prs', status: 'fail', passed: 0, ran: 1 }],
				replies: 'earlier.replies.json',
			}),
		)
		expect(await triage(folder, root)).toBe(0)
		expect(JSON.parse(printed())).toMatchObject({ result: 'latest.json', of: '2026-12-04T10:00:00.000Z' })

		stdout.mockClear()
		stderr.mockClear()
		expect(await triage(folder, root, 'two-prs', '--result', earlierFile)).toBe(0)
		expect(JSON.parse(printed())).toMatchObject({ result: earlierFile, of: '2026-12-01T10:00:00.000Z' })

		stdout.mockClear()
		stderr.mockClear()
		expect(await triage(folder, root, 'two-prs', '--result', 'missing.json')).not.toBe(0)
		expect(errors()).toMatch(/result-missing/)
	})
})
