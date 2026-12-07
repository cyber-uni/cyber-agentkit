import type { cli } from 'clibuilder'
import { command, exitCodes, t } from 'clibuilder'
import { CliError, empty, fullOption, isCliError, result, truncateList } from 'clibuilder/axi'
import { RegistryUnreachable } from '../interface-registry/interface-registry.js'
import { compact } from '../references/reference-command-support.js'
import { filterRows, type RegistryFilter, resolveRow, searchRows } from './registry-query.js'
import { type ReadRegistryOptions, readRegistry, registryRows } from './registry-read.js'
import { isRegistryKind, type RegistryKind, type RegistryRow, registryKinds } from './registry-row.js'

/** The matches a search shows without `--full`. They come best first, so the cut keeps the best ones. */
export const registrySearchLimit = 10

/** Where a read's entries came from, so a skill can tell a current answer from a kept one. */
export type RegistrySourceNote = {
	source: 'index' | 'live' | 'cache'
	/** Present and true when the cache file answered: the entries may be out of date. */
	stale?: boolean
	savedAt?: string
}

export type RegistryEntrySummary = {
	kind: RegistryKind
	name: string
	reference: string
	description?: string
	status?: string
	tags?: string[]
	plugins?: string[]
	blueprints?: string[]
	url: string
	/** Where a search matched, for a search. */
	match?: string
}

export type RegistryListReport = RegistrySourceNote & {
	/** `10 of 21 total`, when more matched than are shown. */
	count?: string
	entries: RegistryEntrySummary[]
}

export type RegistryShowReport = RegistrySourceNote & { entry: RegistryRow }

type ReadArgs = {
	kind: string | undefined
	offline: boolean | undefined
	live: boolean | undefined
}

/** The reads below take these two: how to reach the registry, and which kind. */
const readOptions = {
	kind: {
		description: `Only this kind of entry: ${registryKinds.map((kind) => `\`${kind}\``).join(' or ')}.`,
		type: t.string().optional(),
	},
	offline: {
		description: 'Do not use the network: answer from the cached copy of the last good read, marked `stale`.',
		type: t.boolean().optional(),
	},
	live: {
		description: 'Read the repository itself, not the published index, so the answer is as current as `main`.',
		type: t.boolean().optional(),
	},
} as const

export function kindFrom(value: string | undefined): RegistryKind | undefined {
	if (value === undefined) return undefined
	const kind = value.trim().toLowerCase()
	if (isRegistryKind(kind)) return kind
	throw new CliError(`\`--kind ${value}\` is not a kind of registry entry.`, {
		code: 'kind-unknown',
		exitCode: exitCodes.usage,
		help: [`Use ${registryKinds.map((each) => `\`--kind ${each}\``).join(' or ')}.`],
	})
}

const names = (links: RegistryRow['plugins']) => links?.map(({ name }) => name)

function summary(row: RegistryRow, match?: string): RegistryEntrySummary {
	return compact({
		kind: row.kind,
		name: row.name,
		reference: row.reference,
		description: row.description,
		status: row.status,
		tags: row.tags,
		plugins: names(row.plugins),
		blueprints: names(row.blueprints),
		url: row.url,
		match,
	})
}

/** What a read tells about its source; a fresh read says only where it read. */
export function sourceNote(snapshot: {
	source: RegistrySourceNote['source']
	stale: boolean
	savedAt?: string
}): RegistrySourceNote {
	return compact({
		source: snapshot.source,
		stale: snapshot.stale ? true : undefined,
		savedAt: snapshot.stale ? snapshot.savedAt : undefined,
	})
}

export const staleHelp = (note: RegistrySourceNote) =>
	note.stale
		? [
				`This answer is from a cached copy${note.savedAt ? ` saved ${note.savedAt}` : ''} because the registry could not be reached. Treat "not found" as unknown, not as "nobody registered it".`,
			]
		: []

/** The error for a name that resolved to no entry, or to more than one. */
export function entryMissing(
	name: string,
	resolved: { ambiguous: RegistryRow[] } | { near: RegistryRow[] },
	note: RegistrySourceNote,
): CliError {
	if ('ambiguous' in resolved) {
		return new CliError(`\`${name}\` names more than one entry.`, {
			code: 'registry-entry-ambiguous',
			exitCode: exitCodes.usage,
			details: { candidates: resolved.ambiguous.map((row) => ({ kind: row.kind, reference: row.reference })) },
			help: ['Run again with `--kind interface` or `--kind capability`.'],
		})
	}
	return new CliError(`No registry entry is named \`${name.trim()}\`.`, {
		code: 'registry-entry-not-found',
		exitCode: 3,
		details: { ...note, near: resolved.near.slice(0, 5).map((row) => ({ kind: row.kind, reference: row.reference })) },
		help: [
			...staleHelp(note),
			...(note.stale
				? []
				: ['Nothing is registered under this name. Registering is optional; `registry add` records it.']),
		],
	})
}

/** Reads the registry, turning an unreachable one into the error a skill can branch on. */
export async function readRegistryOrFail(options: ReadRegistryOptions) {
	try {
		return await readRegistry(options)
	} catch (error) {
		if (isCliError(error)) throw error
		if (error instanceof RegistryUnreachable) {
			throw new CliError(`Cannot read the registry (${error.message}).`, {
				code: 'registry-unreachable',
				help: [
					'Nothing is known about what is registered. Do not treat this as "not registered": go on without the registry, or run again when GitHub can be reached.',
				],
			})
		}
		throw new CliError(error instanceof Error ? error.message : 'Reading the registry failed.', { cause: error })
	}
}

/** Reads wired to a test's own fetch and cache, which the commands pass through. */
export type RegistryReadHooks = Pick<ReadRegistryOptions, 'fetcher' | 'cacheFile' | 'indexUrl' | 'now'>

export function registrySearchCommand(path: string, hooks: RegistryReadHooks = {}): cli.Command {
	return command({
		name: 'search',
		description:
			'Find registry entries, of every kind, by name, description, tag, plugin, or blueprint, best match first. Read-only.',
		arguments: [{ name: 'query', description: 'What the entry is about, or part of its name.', type: t.string() }],
		options: {
			...readOptions,
			full: { ...fullOption, description: `Show every match, not only the best ${registrySearchLimit}.` },
		},
		examples: [
			{ command: `${path} registry search github`, description: 'Find every entry that mentions GitHub' },
			{ command: `${path} registry search tracker --kind capability`, description: 'Only systems' },
		],
		async run(args: ReadArgs & { query: string; full: boolean | undefined }) {
			const kind = kindFrom(args.kind)
			const snapshot = await readRegistryOrFail({ ...hooks, offline: args.offline === true, live: args.live === true })
			const note = sourceNote(snapshot)
			const matches = searchRows(filterRows(registryRows(snapshot), { kind }), args.query)
			if (!matches.length) {
				return empty(`0 entries match "${args.query.trim()}"`, {
					help: [...staleHelp(note), 'Try other words, or run `registry list` for every entry.'],
				})
			}
			const shown = truncateList(matches, { limit: registrySearchLimit, full: args.full })
			const report: RegistryListReport = {
				...note,
				...(shown.truncated ? { count: shown.count } : {}),
				entries: shown.items.map(({ row, match }) => summary(row, match)),
			}
			const help = [
				...staleHelp(note),
				...(shown.truncated
					? [`Run \`registry search ${JSON.stringify(args.query.trim())} --full\` for every match.`]
					: []),
			]
			return help.length ? result(report, { help }) : result(report)
		},
	})
}

export function registryListCommand(path: string, hooks: RegistryReadHooks = {}): cli.Command {
	return command({
		name: 'list',
		description:
			'List every registry entry, of every kind, optionally filtered by kind, tag, status, or plugin. Read-only.',
		options: {
			...readOptions,
			tag: { description: 'Only entries with this tag.', type: t.string().optional() },
			status: {
				description: 'Only entries with this status, such as `draft` or `stable`.',
				type: t.string().optional(),
			},
			plugin: { description: 'Only entries that list this plugin.', type: t.string().optional() },
		},
		examples: [
			{ command: `${path} registry list`, description: 'Every entry' },
			{
				command: `${path} registry list --kind capability --plugin cyber-asana`,
				description: 'The systems a plugin ships',
			},
		],
		async run(args: ReadArgs & Omit<RegistryFilter, 'kind'>) {
			const kind = kindFrom(args.kind)
			const snapshot = await readRegistryOrFail({ ...hooks, offline: args.offline === true, live: args.live === true })
			const note = sourceNote(snapshot)
			const rows = filterRows(registryRows(snapshot), { kind, tag: args.tag, status: args.status, plugin: args.plugin })
			if (!rows.length) return empty('0 entries match', { help: staleHelp(note) })
			const report: RegistryListReport = { ...note, entries: rows.map((row) => summary(row)) }
			const help = staleHelp(note)
			return help.length ? result(report, { help }) : result(report)
		},
	})
}

export function registryShowCommand(path: string, hooks: RegistryReadHooks = {}): cli.Command {
	return command({
		name: 'show',
		description:
			'Show one registry entry in full. A name ending `.capabilities` is a system; a bare name is an interface or a system. Exits with code `registry-entry-not-found` when none matches, with the near ones. Read-only.',
		arguments: [
			{ name: 'name', description: 'An interface id, a system, or `<system>.capabilities`.', type: t.string() },
		],
		options: readOptions,
		examples: [
			{
				command: `${path} registry show github.capabilities`,
				description: 'Who ships the GitHub capability reference',
			},
			{ command: `${path} registry show project-tracker --kind interface`, description: 'An interface by id' },
		],
		async run(args: ReadArgs & { name: string }) {
			const kind = kindFrom(args.kind)
			const snapshot = await readRegistryOrFail({ ...hooks, offline: args.offline === true, live: args.live === true })
			const note = sourceNote(snapshot)
			const resolved = resolveRow(registryRows(snapshot), args.name, kind)
			if (resolved.found) {
				const report: RegistryShowReport = { ...note, entry: resolved.found }
				const help = staleHelp(note)
				return help.length ? result(report, { help }) : result(report)
			}
			throw entryMissing(args.name, resolved, note)
		},
	})
}
