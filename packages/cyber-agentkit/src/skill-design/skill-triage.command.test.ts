import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { cli } from 'clibuilder'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createSkillCommand } from './skill.command.js'
import { goodSkill } from './skill-design.fixtures.js'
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

async function triage(folder: string, root: string, id = 'two-prs') {
	const app = cli({ name: 'cyber-agentkit', version: '0.0.0', description: 'x', format: 'json' }).command(
		createSkillCommand({
			resolveModels: async () => ({ models: {} }),
			listPlugins: async () => ({ plugins: [] }),
			installedPlugins: async () => [],
			plugin: ownPlugin,
		}),
	)
	return app
		.parse<number | undefined>([
			'node',
			'cyber-agentkit',
			'skill',
			'triage',
			folder,
			id,
			'--root',
			root,
			'--format',
			'json',
		])
		.then((code) => (typeof code === 'number' ? code : 0))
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
})
