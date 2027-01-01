import { execFileSync } from 'node:child_process'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import type { ReferenceCheckReport, ReferenceCheckReportReport } from './reference.command.js'
import {
	check,
	checkReport,
	excerpt,
	json,
	lastError,
	plugins,
	repo,
	stdout,
	tempDir,
	write,
	written,
} from './reference-command.fixtures.js'

const body = '## Delegator\n\nBrief it.\n\n## Delegatee\n\nDo the work.\n\n### The report\n\nReport back.\n'
const contract = (version = 1, text = body) =>
	`---\ndescription: d\nnotice: n\ncontract:\n  id: delegation\n  version: ${version}\n  parties: [Delegator, Delegatee]\n---\n\n${text}`

describe('check of a contract', () => {
	it('passes a contract, as kind contract', async () => {
		const root = repo()
		plugins(root, { kit: { 'delegation.contract': contract() } })

		expect(await check(['delegation.contract'], { root, trace: true })).toBe(0)
		expect(json<ReferenceCheckReport>().references).toEqual([
			{ name: 'delegation.contract', kind: 'contract', status: 'passed' },
		])
	})

	it('R161: fails a customization that keeps the shipped id and version', async () => {
		const root = repo()
		plugins(root, { kit: { 'delegation.contract': contract() } })
		write(root, '.agents/references/delegation.contract.md', '## Delegatee\n\nDo it our way.\n')

		expect(await check(['delegation.contract'], { root })).toBe(0)
		expect(json<ReferenceCheckReport>().failed?.[0]?.failures).toEqual([
			{ check: 'contract-customized', message: expect.stringContaining('keeps Version: delegation-contract 1') },
		])
	})

	it('R161: passes a customization that gives the contract its own version', async () => {
		const root = repo()
		plugins(root, { kit: { 'delegation.contract': contract() } })
		write(
			root,
			'.agents/references/delegation.contract.md',
			'---\nnotice: n\ncontract:\n  id: delegation\n  version: 101\n  parties: [Delegator, Delegatee]\n---\n\n## Delegatee\n\nDo it our way.\n',
		)

		expect(await check(['delegation.contract'], { root })).toBe(0)
		expect(json<ReferenceCheckReport>()).toEqual({ passed: 1 })
	})
})

describe('check --since', () => {
	function gitRepo(): string {
		const root = tempDir('reference-git-')
		const git = (...args: string[]) => execFileSync('git', args, { cwd: root, stdio: 'ignore' })
		git('init', '-q')
		write(root, '.agents/references/delegation.contract.md', contract())
		git('add', '.')
		git('commit', '-qm', 'base')
		return root
	}

	it('fails a contract whose text changed without a version bump', async () => {
		const root = gitRepo()
		write(root, '.agents/references/delegation.contract.md', contract(1, `${body}More.\n`))

		expect(await check(['delegation.contract'], { root, since: 'HEAD' })).toBe(0)
		expect(json<ReferenceCheckReport>().failed?.[0]?.failures).toEqual([
			{
				check: 'contract-version',
				message: `${join(root, '.agents/references/delegation.contract.md')}: the text changed since HEAD but the version is still 1; raise it`,
			},
		])
	})

	it('passes it with a version bump', async () => {
		const root = gitRepo()
		write(root, '.agents/references/delegation.contract.md', contract(2, `${body}More.\n`))

		expect(await check(['delegation.contract'], { root, since: 'HEAD' })).toBe(0)
		expect(json<ReferenceCheckReport>()).toEqual({ passed: 1 })
	})

	it('R319: refuses a ref git cannot resolve', async () => {
		const root = gitRepo()

		expect(await check(['delegation.contract'], { root, since: 'no-such-ref', format: 'text' })).toBe(1)
		expect(lastError().code).toBe('since-invalid')
	})
})

describe('excerpt', () => {
	it('prints the version line, then the party section word for word', async () => {
		const root = repo()
		plugins(root, { kit: { 'delegation.contract': contract() } })

		expect(await excerpt('delegation.contract', 'Delegatee', { root })).toBe(0)
		expect(written()).toBe(
			'Version: delegation-contract 1\n\n## Delegatee\n\nDo the work.\n\n### The report\n\nReport back.\n',
		)
	})

	it('R2: excerpts an opted-in party by the id of its reworded heading', async () => {
		const root = repo()
		const text = '## Delegator\n\nBrief it.\n\n## The worker\n\nDo the work.\n\n### The report\n\nReport back.\n'
		plugins(root, {
			kit: {
				'delegation.contract': `---\ndescription: d\nnotice: n\nmetadata:\n  ail: "0.1"\ncontract:\n  id: delegation\n  version: 1\n  parties: [Delegator, Delegatee]\n---\n\n${text}`,
			},
		})

		expect(await excerpt('delegation.contract', 'the-worker', { root })).toBe(0)
		expect(written()).toBe(
			'Version: delegation-contract 1\n\n## The worker\n\nDo the work.\n\n### The report\n\nReport back.\n',
		)
	})

	it('contracts R160: refuses a party the contract does not list, and a name that is not a contract', async () => {
		const root = repo()
		plugins(root, { kit: { 'delegation.contract': contract(), plain: '## A\n\na\n' } })

		expect(await excerpt('delegation.contract', 'Reviewer', { root })).toBe(1)
		expect(lastError().code).toBe('party-unknown')
		stdout.mockClear()
		expect(await excerpt('plain', 'A', { root })).toBe(1)
		expect(lastError().code).toBe('contract-not-found')
	})
})

describe('check-report', () => {
	it('passes a report that opens with the three lines, and names the first wrong line of one that does not', async () => {
		const root = repo()
		plugins(root, { kit: { 'delegation.contract': contract() } })
		const good = write(root, 'good.md', 'Version: delegation-contract 1\nModel: m\nStatus: done\n')
		const bad = write(root, 'bad.md', 'Model: m\nStatus: done\n')

		expect(await checkReport('delegation.contract', good, { root })).toBe(0)
		expect(json<ReferenceCheckReportReport>()).toEqual({ name: 'delegation.contract', passed: true, status: 'done' })
		stdout.mockClear()
		expect(await checkReport('delegation.contract', bad, { root })).toBe(0)
		expect(json<ReferenceCheckReportReport>()).toEqual({
			name: 'delegation.contract',
			passed: false,
			failure: { line: 1, expected: 'Version: delegation-contract 1', found: 'Model: m' },
		})
	})

	it('R320: is an error for a name that is not a contract, and for a report that cannot be read', async () => {
		const root = repo()
		plugins(root, { kit: { 'delegation.contract': contract(), plain: 'text\n' } })
		const report = write(root, 'report.md', 'Version: delegation-contract 1\nModel: m\nStatus: done\n')

		expect(await checkReport('plain', report, { root })).toBe(1)
		expect(written()).toContain('contract-not-found')
		expect(await checkReport('delegation.contract', join(root, 'none.md'), { root })).toBe(1)
		expect(written()).toContain('file-unreadable')
	})
})
