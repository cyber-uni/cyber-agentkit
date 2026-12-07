import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it, vi } from 'vitest'
import { registryHost, respond } from '../interface-registry/interface-registry.fixtures.js'
import type { RegistryFetch } from '../interface-registry/interface-registry.js'
import {
	parseRegistryIndex,
	readRegistry,
	registryCacheFile,
	registryIndex,
	registryIndexUrl,
	registryRows,
} from './registry-read.js'

const interfaces = { 'project-tracker.md': '---\nid: project-tracker\ndescription: Where issues are tracked.\n---\n' }
const capabilities = { 'github.md': '---\nsystem: github\ndescription: GitHub.\n---\n' }

const content = {
	interfaces: [{ id: 'project-tracker', description: 'Where issues are tracked.' }],
	capabilities: [{ system: 'github', description: 'GitHub.' }],
}

const cacheIn = () => join(mkdtempSync(join(tmpdir(), 'registry-cache-')), 'cache', 'registry.json')

/** A host that serves the published index, the live folders, or neither. */
function host({ index = true, live = true }: { index?: boolean; live?: boolean } = {}) {
	const liveHost = registryHost(interfaces, capabilities)
	return vi.fn<RegistryFetch>(async (url, init) => {
		if (url === registryIndexUrl) return index ? respond(200, registryIndex(content)) : respond(404, '')
		if (!live) throw new Error('offline')
		return liveHost(url, init)
	})
}

describe('readRegistry', () => {
	it('reads the published index in one request, and keeps it in the cache', async () => {
		const fetcher = host()
		const cacheFile = cacheIn()
		const snapshot = await readRegistry({ fetcher, cacheFile, now: () => new Date('2026-12-07T00:00:00Z') })
		expect(snapshot).toMatchObject({ source: 'index', stale: false, ...content })
		expect(fetcher).toHaveBeenCalledTimes(1)
		expect(JSON.parse(readFileSync(cacheFile, 'utf8'))).toMatchObject({
			version: 1,
			savedAt: '2026-12-07T00:00:00.000Z',
		})
	})

	it('reads the live repository when the index is not there', async () => {
		const snapshot = await readRegistry({ fetcher: host({ index: false }), cacheFile: false })
		expect(snapshot.source).toBe('live')
		expect(registryRows(snapshot).map((row) => row.reference)).toEqual(['project-tracker', 'github.capabilities'])
	})

	it('answers from the cache, marked stale with its age, when nothing can be reached', async () => {
		const cacheFile = cacheIn()
		await readRegistry({ fetcher: host(), cacheFile, now: () => new Date('2026-12-01T00:00:00Z') })
		const snapshot = await readRegistry({ fetcher: host({ index: false, live: false }), cacheFile })
		expect(snapshot).toMatchObject({ source: 'cache', stale: true, savedAt: '2026-12-01T00:00:00.000Z', ...content })
	})

	it('throws, and answers nothing, when nothing can be reached and nothing is cached', async () => {
		await expect(readRegistry({ fetcher: host({ index: false, live: false }), cacheFile: cacheIn() })).rejects.toThrow(
			/cannot reach/,
		)
	})

	it('ignores a cache file that is not a registry cache', async () => {
		const cacheFile = cacheIn()
		mkdirSync(join(cacheFile, '..'), { recursive: true })
		writeFileSync(cacheFile, '{"version":2}')
		await expect(readRegistry({ fetcher: host({ index: false, live: false }), cacheFile })).rejects.toThrow()
	})

	it('offline answers from the cache without touching the network, and fails without one', async () => {
		const cacheFile = cacheIn()
		await readRegistry({ fetcher: host(), cacheFile })
		const fetcher = host()
		fetcher.mockClear()
		expect(await readRegistry({ fetcher, cacheFile, offline: true })).toMatchObject({ source: 'cache', stale: true })
		expect(fetcher).not.toHaveBeenCalled()
		await expect(readRegistry({ fetcher, cacheFile: cacheIn(), offline: true })).rejects.toThrow(/no cached copy/)
	})

	it('live skips the index, and never falls back to the cache: a write needs the current registry', async () => {
		const cacheFile = cacheIn()
		await readRegistry({ fetcher: host(), cacheFile })
		const fetcher = host({ live: false })
		await expect(readRegistry({ fetcher, cacheFile, live: true })).rejects.toThrow(/cannot reach/)
		expect(fetcher.mock.calls.map(([url]) => url)).not.toContain(registryIndexUrl)
		expect((await readRegistry({ fetcher: host(), cacheFile, live: true })).source).toBe('live')
	})

	it('puts the cache under XDG_CACHE_HOME when it is set', () => {
		expect(registryCacheFile({ XDG_CACHE_HOME: '/x' })).toBe(join('/x', 'cyber-agentkit', 'registry.json'))
	})
})

describe('parseRegistryIndex', () => {
	it('reads what registryIndex writes', () => {
		expect(parseRegistryIndex(registryIndex(content))).toEqual(content)
	})
	it('rejects another version or shape', () => {
		expect(parseRegistryIndex({ version: 2, interfaces: [], capabilities: [] })).toBeUndefined()
		expect(parseRegistryIndex({ version: 1, interfaces: {} })).toBeUndefined()
		expect(parseRegistryIndex('x')).toBeUndefined()
	})
	it('drops an item with no key', () => {
		expect(
			parseRegistryIndex({ version: 1, interfaces: [{}, { id: 'a' }], capabilities: [{ system: 'b' }, 3] }),
		).toEqual({
			interfaces: [{ id: 'a' }],
			capabilities: [{ system: 'b' }],
		})
	})
})
