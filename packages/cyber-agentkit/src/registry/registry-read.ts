import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { dirname, join } from 'node:path'
import type { CapabilityEntry } from '../capability-registry/capability-entry.js'
import { readCapabilityRegistry } from '../capability-registry/capability-registry.js'
import type { InterfaceEntry } from '../interface-registry/interface-entry.js'
import {
	type RegistryFetch,
	RegistryUnreachable,
	readInterfaceRegistry,
} from '../interface-registry/interface-registry.js'
import { isRecord } from '../plugins/json-file.js'
import { capabilityRow, interfaceRow, type RegistryRow } from './registry-row.js'

/** The registry's published index, written by the documentation build from the entries on `main`. */
export const registryIndexUrl = 'https://cyber-uni.github.io/cyber-agentkit/registry.json'

/** Every entry of every kind: the shape of the published index and of the cache file. */
export type RegistryContent = { interfaces: InterfaceEntry[]; capabilities: CapabilityEntry[] }

export type RegistryIndex = RegistryContent & { version: 1 }

/** The entries as a published index: the form the build writes and `parseRegistryIndex` reads. */
export function registryIndex(content: RegistryContent): RegistryIndex {
	return { version: 1, interfaces: content.interfaces, capabilities: content.capabilities }
}

/** Reads an index or a cache file, or `undefined` when it is not one. Each entry is re-parsed, so a bad one is dropped. */
export function parseRegistryIndex(value: unknown): RegistryContent | undefined {
	if (!isRecord(value) || value['version'] !== 1) return undefined
	const interfaces = value['interfaces']
	const capabilities = value['capabilities']
	if (!Array.isArray(interfaces) || !Array.isArray(capabilities)) return undefined
	const readEntries = <Entry>(items: unknown[], parse: (item: Record<string, unknown>) => Entry | undefined) =>
		items.filter(isRecord).flatMap((item) => parse(item) ?? [])
	return {
		interfaces: readEntries(interfaces, (item) =>
			typeof item['id'] === 'string' ? (item as unknown as InterfaceEntry) : undefined,
		),
		capabilities: readEntries(capabilities, (item) =>
			typeof item['system'] === 'string' ? (item as unknown as CapabilityEntry) : undefined,
		),
	}
}

/** Where the last good read is kept, so a read with no network can still answer, marked stale. */
export function registryCacheFile(env: NodeJS.ProcessEnv = process.env): string {
	const base = env['XDG_CACHE_HOME'] || join(homedir(), '.cache')
	return join(base, 'cyber-agentkit', 'registry.json')
}

export type RegistrySnapshot = RegistryContent & {
	/** Where the entries came from: the published index, the live repository, or the cache file. */
	source: 'index' | 'live' | 'cache'
	/** True when the cache file answered, so the entries may be out of date. */
	stale: boolean
	/** When the cache file was written, for a stale answer. */
	savedAt?: string
	/** Entry files the live read found with problems, by file name. */
	invalid: { id: string; problems: string[] }[]
}

export type ReadRegistryOptions = {
	fetcher?: RegistryFetch
	/** The cache file, or `false` for none. Defaults to `registryCacheFile()`. */
	cacheFile?: string | false
	indexUrl?: string
	/** Read the repository itself, not the published index. Writes use it: a lookup before a write must be current. */
	live?: boolean
	/** Do not use the network: answer from the cache file. */
	offline?: boolean
	now?: () => Date
}

type CacheFile = RegistryIndex & { savedAt: string }

function readCache(file: string): { content: RegistryContent; savedAt: string } | undefined {
	try {
		const value: unknown = JSON.parse(readFileSync(file, 'utf8'))
		const content = parseRegistryIndex(value)
		const savedAt = isRecord(value) && typeof value['savedAt'] === 'string' ? value['savedAt'] : ''
		return content ? { content, savedAt } : undefined
	} catch {
		return undefined
	}
}

function writeCache(file: string, content: RegistryContent, savedAt: string): void {
	try {
		mkdirSync(dirname(file), { recursive: true })
		const data: CacheFile = { ...registryIndex(content), savedAt }
		writeFileSync(file, `${JSON.stringify(data)}\n`)
	} catch {
		// A cache that cannot be written only costs the offline answer; the read itself succeeded.
	}
}

async function readIndex(url: string, fetcher: RegistryFetch): Promise<RegistryContent> {
	try {
		const response = await fetcher(url, { headers: { accept: 'application/json', 'user-agent': 'cyber-agentkit' } })
		if (!response.ok) throw new RegistryUnreachable(`the registry index answered ${response.status}`)
		const content = parseRegistryIndex(await response.json())
		if (!content) throw new RegistryUnreachable('the registry index is not in a form this version reads')
		return content
	} catch (error) {
		if (error instanceof RegistryUnreachable) throw error
		throw new RegistryUnreachable(
			`cannot reach the registry index: ${error instanceof Error ? error.message : String(error)}`,
		)
	}
}

/**
 * Reads every entry of every kind. It tries the published index (one request), then the live
 * repository (one listing and one request per entry); a read that worked is kept in the cache file.
 * When neither can be reached it answers from the cache file, marked `stale`, and with no cache
 * throws `RegistryUnreachable`: nothing is ever answered from a guess.
 */
export async function readRegistry(options: ReadRegistryOptions = {}): Promise<RegistrySnapshot> {
	const fetcher = options.fetcher ?? (globalThis.fetch as RegistryFetch)
	const cacheFile = options.cacheFile === undefined ? registryCacheFile() : options.cacheFile
	const now = options.now ?? (() => new Date())
	const cached = () => (cacheFile === false ? undefined : readCache(cacheFile))
	const fromCache = (): RegistrySnapshot | undefined => {
		const kept = cached()
		return kept ? { ...kept.content, source: 'cache', stale: true, savedAt: kept.savedAt, invalid: [] } : undefined
	}

	if (options.offline) {
		const kept = fromCache()
		if (kept) return kept
		throw new RegistryUnreachable('offline, and no cached copy of the registry exists')
	}

	let failure: RegistryUnreachable | undefined
	if (!options.live) {
		try {
			const content = await readIndex(options.indexUrl ?? registryIndexUrl, fetcher)
			if (cacheFile !== false) writeCache(cacheFile, content, now().toISOString())
			return { ...content, source: 'index', stale: false, invalid: [] }
		} catch (error) {
			if (!(error instanceof RegistryUnreachable)) throw error
			failure = error
		}
	}
	try {
		const [interfaces, capabilities] = await Promise.all([
			readInterfaceRegistry(fetcher),
			readCapabilityRegistry(fetcher),
		])
		const content = { interfaces: interfaces.entries, capabilities: capabilities.entries }
		if (cacheFile !== false) writeCache(cacheFile, content, now().toISOString())
		return { ...content, source: 'live', stale: false, invalid: [...interfaces.invalid, ...capabilities.invalid] }
	} catch (error) {
		if (!(error instanceof RegistryUnreachable)) throw error
		// A write needs the current registry; only a read may fall back to what was kept.
		const kept = options.live ? undefined : fromCache()
		if (kept) return kept
		throw failure && !options.live ? new RegistryUnreachable(`${failure.message}; ${error.message}`) : error
	}
}

/** Every entry of every kind as rows, interfaces first. */
export function registryRows(content: RegistryContent): RegistryRow[] {
	return [...content.interfaces.map(interfaceRow), ...content.capabilities.map(capabilityRow)]
}
