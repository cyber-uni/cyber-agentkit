import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { GhResult } from '../interface-registry/github-cli.js'
import { registryHost, respond } from '../interface-registry/interface-registry.fixtures.js'
import type { RegistryFetch } from '../interface-registry/interface-registry.js'
import {
	json,
	registryAdd,
	registryList,
	registryRemove,
	registrySearch,
	registryShow,
	registryUpdate,
	stdout,
	tempDir,
	write,
} from '../references/reference-command.fixtures.js'
import { registryIndex, registryIndexUrl } from './registry-read.js'

const ghHoisted = vi.hoisted(() => ({
	calls: [] as string[][],
	answer: (_args: readonly string[]): GhResult => ({ ok: false, stdout: '', stderr: 'not stubbed' }),
}))

vi.mock('../interface-registry/github-cli.js', () => ({
	gh: async (args: readonly string[]) => {
		ghHoisted.calls.push([...args])
		return ghHoisted.answer(args)
	},
}))

const ok = (stdout = ''): GhResult => ({ ok: true, stdout, stderr: '' })
const fail = (stderr = 'nope'): GhResult => ({ ok: false, stdout: '', stderr })

const interfaceFiles = {
	'project-tracker.md':
		'---\nid: project-tracker\ndescription: Where a project files and tracks its issues.\ntags:\n  - tracker\nstatus: draft\n---\n',
	'jira.md': '---\nid: jira\ndescription: An interface that shares a name with a system.\n---\n',
}
const capabilityFiles = {
	'github.md':
		'---\nsystem: github\ndescription: GitHub, a code host with issues.\nplugins:\n  - name: repobuddy\ntags:\n  - host\n---\n',
	'jira.md': '---\nsystem: jira\ndescription: Jira, an issue tracker.\nstatus: stable\n---\n',
}

const content = {
	interfaces: [
		{
			id: 'project-tracker',
			description: 'Where a project files and tracks its issues.',
			tags: ['tracker'],
			status: 'draft',
		},
		{ id: 'jira', description: 'An interface that shares a name with a system.' },
	],
	capabilities: [
		{
			system: 'github',
			description: 'GitHub, a code host with issues.',
			plugins: [{ name: 'repobuddy' }],
			tags: ['host'],
		},
		{ system: 'jira', description: 'Jira, an issue tracker.', status: 'stable' },
	],
}

let network: 'up' | 'index-down' | 'down' = 'up'
let raw = capabilityFiles['github.md']

const fetchMock = vi.fn<RegistryFetch>(async (url, init) => {
	if (network === 'down') throw new Error('offline')
	if (url === registryIndexUrl) return network === 'up' ? respond(200, registryIndex(content)) : respond(404, '')
	return registryHost(interfaceFiles, capabilityFiles)(url, init)
})

beforeEach(() => {
	network = 'up'
	raw = capabilityFiles['github.md']
	ghHoisted.calls = []
	ghHoisted.answer = () => fail('not signed in')
	fetchMock.mockClear()
	vi.stubGlobal('fetch', fetchMock)
})

afterEach(() => {
	vi.unstubAllGlobals()
})

/** A signed-in `gh` that can fork, and serves `raw` as the registry's current file for the entry. */
function signedIn() {
	ghHoisted.answer = (args) => {
		const [first, second] = args
		const joined = args.join(' ')
		if (first === 'api' && second === 'user') return ok('dana')
		if (first === 'api' && second === 'repos/cyber-uni/cyber-agentkit') return ok('true')
		if (first === 'api' && String(second).includes('/contents/registry/') && String(second).includes('?ref=main')) {
			return joined.includes('.sha') ? ok('blob123') : ok(Buffer.from(raw).toString('base64'))
		}
		if (first === 'api' && String(second).endsWith('/git/ref/heads/main')) return ok('abc123')
		if (first === 'api') return ok('{}')
		if (first === 'auth' || first === 'repo') return ok()
		if (first === 'pr') return ok('https://github.com/cyber-uni/cyber-agentkit/pull/9')
		if (first === 'issue') return ok('https://github.com/cyber-uni/cyber-agentkit/issues/8')
		return fail()
	}
}

const opened = () => ghHoisted.calls.filter(([first]) => first === 'pr' || first === 'issue' || first === 'repo')
const writes = () => ghHoisted.calls.filter((call) => call.includes('-X') && !call.includes('POST'))

describe('registry search', () => {
	it('finds entries of every kind, best first, and says where it read', async () => {
		expect(await registrySearch('jira')).toBe(0)
		const report = json<{ source: string; entries: { kind: string; reference: string }[] }>()
		expect(report.source).toBe('index')
		expect(report.entries.map((entry) => `${entry.kind}:${entry.reference}`)).toEqual([
			'capability:jira.capabilities',
			'interface:jira',
		])
	})

	it('narrows to one kind', async () => {
		await registrySearch('jira', { kind: 'capability' })
		expect(json<{ entries: unknown[] }>().entries).toHaveLength(1)
	})

	it('says nothing matched, without naming an entry', async () => {
		expect(await registrySearch('zzzzzz')).toBe(0)
		expect(stdout.mock.calls.join('')).not.toContain('jira')
	})

	it('rejects a kind that does not exist', async () => {
		expect(await registrySearch('x', { kind: 'blueprint' })).toBe(2)
		expect(json<{ code: string }>().code).toBe('kind-unknown')
	})
})

describe('registry list', () => {
	it('lists every entry, with the plugins and blueprints by name', async () => {
		await registryList()
		const { entries } = json<{ entries: { reference: string; plugins?: string[] }[] }>()
		expect(entries).toHaveLength(4)
		expect(entries.find((entry) => entry.reference === 'github.capabilities')?.plugins).toEqual(['repobuddy'])
	})

	it('filters by tag, status, and plugin', async () => {
		await registryList({ tag: 'tracker' })
		expect(json<{ entries: { name: string }[] }>().entries.map((entry) => entry.name)).toEqual(['project-tracker'])
		stdout.mockClear()
		await registryList({ status: 'stable' })
		expect(json<{ entries: { name: string }[] }>().entries.map((entry) => entry.name)).toEqual(['jira'])
		stdout.mockClear()
		await registryList({ plugin: 'repobuddy' })
		expect(json<{ entries: { name: string }[] }>().entries.map((entry) => entry.name)).toEqual(['github'])
	})
})

describe('registry show', () => {
	it('shows one system by its capability reference name', async () => {
		expect(await registryShow('github.capabilities')).toBe(0)
		expect(json<{ entry: { kind: string; url: string } }>().entry).toMatchObject({
			kind: 'capability',
			url: 'https://github.com/cyber-uni/cyber-agentkit/blob/main/registry/capabilities/github.md',
		})
	})

	it('exits 3 with code registry-entry-not-found, and the near entries, for an unregistered system', async () => {
		expect(await registryShow('gitlab.capabilities')).toBe(3)
		expect(json<{ code: string; details: { near: unknown[] } }>()).toMatchObject({ code: 'registry-entry-not-found' })
	})

	it('asks for a kind when a bare name is both an interface and a system', async () => {
		expect(await registryShow('jira')).toBe(2)
		expect(json<{ code: string }>().code).toBe('registry-entry-ambiguous')
		expect(await registryShow('jira', { kind: 'interface' })).toBe(0)
	})
})

describe('offline and unreachable', () => {
	it('answers from the cache, marked stale, when the registry cannot be reached', async () => {
		await registryList()
		stdout.mockClear()
		network = 'down'
		expect(await registryShow('github.capabilities')).toBe(0)
		expect(json<{ source: string; stale: boolean; savedAt: string }>()).toMatchObject({ source: 'cache', stale: true })
	})

	it('a miss on a stale answer is unknown, not absent', async () => {
		await registryList()
		stdout.mockClear()
		network = 'down'
		expect(await registryShow('gitlab.capabilities')).toBe(3)
		const { help } = json<{ help: string[] }>()
		expect(help.join(' ')).toMatch(/unknown/)
	})

	it('--offline does not touch the network', async () => {
		await registryList()
		fetchMock.mockClear()
		stdout.mockClear()
		expect(await registryList({ offline: true })).toBe(0)
		expect(fetchMock).not.toHaveBeenCalled()
	})

	it('fails with registry-unreachable, and no answer, when nothing is cached', async () => {
		network = 'down'
		expect(await registrySearch('github')).toBe(1)
		expect(json<{ code: string }>().code).toBe('registry-unreachable')
	})
})

describe('registry add', () => {
	it('is register under the registry group: looks up, then shows what it would open', async () => {
		signedIn()
		expect(await registryAdd('gitlab.capabilities', { description: 'GitLab, a code host.', seen: ['github'] })).toBe(0)
		expect(json<{ recorded: boolean; route: string }>()).toMatchObject({ recorded: false, route: 'pull-request' })
		expect(opened()).toEqual([])
	})
})

describe('registry update', () => {
	it('shows the change and opens nothing without a yes', async () => {
		signedIn()
		expect(await registryUpdate('github.capabilities', { 'add-plugin': ['cyber-github=https://example.com/x'] })).toBe(
			0,
		)
		const report = json<{ recorded: boolean; action: string; changes: string[]; entry: string }>()
		expect(report).toMatchObject({ recorded: false, action: 'update', changes: ['adds `cyber-github` to plugins'] })
		expect(report.entry).toContain('cyber-github')
		expect(opened()).toEqual([])
	})

	it('opens a pull request that edits the file, with the blob id it read, on a yes', async () => {
		signedIn()
		expect(await registryUpdate('github.capabilities', { status: 'stable', yes: true })).toBe(0)
		expect(json<{ recorded: boolean; url: string }>()).toMatchObject({
			recorded: true,
			url: 'https://github.com/cyber-uni/cyber-agentkit/pull/9',
		})
		const put = writes().find((call) => call.includes('PUT'))
		expect(put).toContain('repos/dana/cyber-agentkit/contents/registry/capabilities/github.md')
		expect(put).toContain('sha=blob123')
		expect(put).toContain('branch=update-capabilities/github')
		const content = put?.find((arg) => arg.startsWith('content='))?.slice('content='.length) ?? ''
		expect(Buffer.from(content, 'base64').toString('utf8')).toContain('status: stable')
		const pr = ghHoisted.calls.find(([first]) => first === 'pr')
		expect(pr).toContain('docs(registry): update the github capability reference')
	})

	it('files an issue carrying the new text with --as issue', async () => {
		signedIn()
		await registryUpdate('github.capabilities', { 'add-tag': ['vcs'], as: 'issue' })
		const issue = ghHoisted.calls.find(([first]) => first === 'issue') ?? []
		expect(issue.join('\n')).toContain('Update the github capability reference')
		expect(issue.join('\n')).toContain('- vcs')
	})

	it('stops with a conflict, and writes nothing, when the registry file changed since it was read', async () => {
		signedIn()
		raw = `${capabilityFiles['github.md']}\nSomeone else edited this.\n`.replace(
			'tags:\n  - host',
			'tags:\n  - host\n  - other',
		)
		expect(await registryUpdate('github.capabilities', { status: 'stable', yes: true })).toBe(1)
		expect(json<{ code: string; error: string }>()).toMatchObject({ code: 'record-failed' })
		expect(json<{ error: string }>().error).toMatch(/changed in the registry/)
		expect(writes()).toEqual([])
	})

	it('stops when there is nothing to change', async () => {
		signedIn()
		expect(await registryUpdate('github.capabilities', { status: '' })).toBe(2)
		expect(json<{ code: string }>().code).toBe('nothing-to-change')
		expect(await registryUpdate('github.capabilities', { description: 'GitHub, a code host with issues.' })).toBe(2)
	})

	it('refuses to remove a plugin that is not listed, and a blueprint edit on an interface', async () => {
		signedIn()
		expect(await registryUpdate('github.capabilities', { 'remove-plugin': ['nobody'] })).toBe(2)
		expect(json<{ code: string }>().code).toBe('edit-invalid')
		expect(await registryUpdate('project-tracker', { 'add-blueprint': ['x'] })).toBe(2)
	})

	it('rejects a blueprint that is not built on the system', async () => {
		signedIn()
		expect(
			await registryUpdate('github.capabilities', { 'add-blueprint': ['project-tracker.blueprints.jira.issues'] }),
		).toBe(2)
		expect(json<{ code: string }>().code).toBe('entry-invalid')
	})

	it('replaces the entry with a prepared file', async () => {
		signedIn()
		const file = write(tempDir(), 'entry.md', '---\nsystem: github\ndescription: New words.\n---\n')
		await registryUpdate('github.capabilities', { file })
		expect(json<{ entry: string; changes: string[] }>()).toMatchObject({
			changes: ['replaces the entry with the prepared file'],
		})
	})

	it('reads the live registry for a change, never the index or a kept copy', async () => {
		signedIn()
		await registryUpdate('github.capabilities', { status: 'stable' })
		expect(fetchMock.mock.calls.map(([url]) => url)).not.toContain(registryIndexUrl)
	})

	it('cannot change anything with the registry unreachable', async () => {
		await registryList()
		stdout.mockClear()
		network = 'down'
		expect(await registryUpdate('github.capabilities', { status: 'stable', yes: true })).toBe(1)
		expect(json<{ code: string }>().code).toBe('registry-unreachable')
		expect(opened()).toEqual([])
	})

	it('says an unregistered name is not found', async () => {
		expect(await registryUpdate('gitlab.capabilities', { status: 'stable' })).toBe(3)
	})
})

describe('registry remove', () => {
	it('shows the deletion and opens nothing without a yes', async () => {
		signedIn()
		expect(await registryRemove('jira.capabilities', { reason: 'Superseded.' })).toBe(0)
		const report = json<{ recorded: boolean; action: string; changes: string[]; entry?: string }>()
		expect(report).toMatchObject({
			recorded: false,
			action: 'remove',
			changes: ['deletes the `jira.capabilities` entry'],
		})
		expect(report.entry).toBeUndefined()
		expect(opened()).toEqual([])
	})

	it('opens a pull request that deletes the file, with the reason, on a yes', async () => {
		signedIn()
		raw = capabilityFiles['jira.md']
		expect(await registryRemove('jira.capabilities', { reason: 'Superseded.', yes: true })).toBe(0)
		const del = writes().find((call) => call.includes('DELETE'))
		expect(del).toContain('repos/dana/cyber-agentkit/contents/registry/capabilities/jira.md')
		expect(del).toContain('sha=blob123')
		expect(del).toContain('branch=remove-capabilities/jira')
		const pr = ghHoisted.calls.find(([first]) => first === 'pr') ?? []
		expect(pr.join('\n')).toContain('Superseded.')
		expect(pr).toContain('docs(registry): remove the jira capability reference')
	})

	it('with --plugin takes only that plugin out, as an edit', async () => {
		signedIn()
		await registryRemove('github.capabilities', { plugin: ['repobuddy'] })
		expect(json<{ action: string; changes: string[] }>()).toMatchObject({
			action: 'update',
			changes: ['removes `repobuddy` from plugins'],
		})
	})

	it('files an issue asking a maintainer to delete the file when signed out', async () => {
		await registryRemove('jira.capabilities', { yes: true })
		expect(json<{ recorded: boolean; url: string; route: string }>()).toMatchObject({ recorded: false, route: 'issue' })
		expect(json<{ url: string }>().url).toContain('issues/new')
	})
})
