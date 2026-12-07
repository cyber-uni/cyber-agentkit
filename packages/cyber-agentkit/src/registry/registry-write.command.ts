import { readFileSync } from 'node:fs'
import type { cli } from 'clibuilder'
import { command, exitCodes, t } from 'clibuilder'
import { CliError, isCliError } from 'clibuilder/axi'
import {
	type CapabilityEntry,
	capabilityEntryText,
	parseCapabilityEntry,
} from '../capability-registry/capability-entry.js'
import { capabilityArea } from '../capability-registry/capability-registry.js'
import { type InterfaceEntry, interfaceEntryText, parseInterfaceEntry } from '../interface-registry/interface-entry.js'
import { RecordFailure, type RecordRoute, type RegistryRequest } from '../interface-registry/interface-record.js'
import { interfaceArea, RegistryUnreachable } from '../interface-registry/interface-registry.js'
import { openRequest } from '../interface-registry/open-request.js'
import { applyEdits, listOf, RegistryEditError, type RegistryEdits } from './registry-change.js'
import { resolveRow } from './registry-query.js'
import {
	entryMissing,
	kindFrom,
	type RegistryReadHooks,
	readRegistryOrFail,
	sourceNote,
} from './registry-read.command.js'
import { registryRows } from './registry-read.js'
import type { RegistryKind } from './registry-row.js'

const routes: Record<string, RecordRoute> = { 'pull-request': 'pull-request', pr: 'pull-request', issue: 'issue' }

function usage(message: string, code: string, help?: string): never {
	throw new CliError(message, { code, exitCode: exitCodes.usage, ...(help ? { help: [help] } : {}) })
}

type Entry = InterfaceEntry | CapabilityEntry

/** What one kind needs to be edited: where it lives, how it reads and prints. */
type Handler = {
	area: typeof interfaceArea
	text(entry: Entry): string
	parse(text: string, name: string): { entry: Entry; problems: string[] }
}

const handlers: Record<RegistryKind, Handler> = {
	interface: {
		area: interfaceArea,
		text: (entry) => interfaceEntryText(entry as InterfaceEntry),
		parse: parseInterfaceEntry,
	},
	capability: {
		area: capabilityArea,
		text: (entry) => capabilityEntryText(entry as CapabilityEntry),
		parse: parseCapabilityEntry,
	},
}

type WriteArgs = {
	name: string
	kind?: string | undefined
	description?: string | undefined
	status?: string | undefined
	'add-plugin'?: string[] | undefined
	'remove-plugin'?: string[] | undefined
	'add-blueprint'?: string[] | undefined
	'remove-blueprint'?: string[] | undefined
	'add-tag'?: string[] | undefined
	'remove-tag'?: string[] | undefined
	file?: string | undefined
	reason?: string | undefined
	as?: string | undefined
	yes?: boolean | undefined
}

const writeOptions = {
	kind: {
		description: 'Which kind of entry the name is, when a name is both an interface and a system.',
		type: t.string().optional(),
	},
	as: {
		description:
			'Open this route without asking: `pull-request` (or `pr`) or `issue`. Forces the route over the default.',
		type: t.string().optional(),
	},
	yes: {
		description: 'Confirm opening the default route. Without it, or `--as`, the command only shows what it would open.',
		type: t.boolean().optional(),
	},
} as const

const editOptions = {
	'add-plugin': {
		description: 'A plugin to list, `name` or `name=url`. Repeatable, or comma-separated.',
		type: t.array(t.string()).optional(),
	},
	'remove-plugin': {
		description: 'A listed plugin to take out. Repeatable, or comma-separated.',
		type: t.array(t.string()).optional(),
	},
	'add-blueprint': {
		description: 'For a system: a blueprint to list, by its full name, or `name=url`. Repeatable, or comma-separated.',
		type: t.array(t.string()).optional(),
	},
	'remove-blueprint': {
		description: 'For a system: a listed blueprint to take out. Repeatable, or comma-separated.',
		type: t.array(t.string()).optional(),
	},
	'add-tag': { description: 'A tag to add. Repeatable, or comma-separated.', type: t.array(t.string()).optional() },
	'remove-tag': {
		description: 'A tag to take out. Repeatable, or comma-separated.',
		type: t.array(t.string()).optional(),
	},
} as const

function editsFrom(args: WriteArgs): RegistryEdits {
	return {
		description: args.description,
		status: args.status,
		addPlugin: listOf(args['add-plugin']),
		removePlugin: listOf(args['remove-plugin']),
		addBlueprint: listOf(args['add-blueprint']),
		removeBlueprint: listOf(args['remove-blueprint']),
		addTag: listOf(args['add-tag']),
		removeTag: listOf(args['remove-tag']),
	}
}

const hasEdits = (edits: RegistryEdits) => Object.values(edits).some((value) => value !== undefined)

/** Resolves the name against the live registry, applies the change, and opens the request on a yes. */
async function change(args: WriteArgs, action: 'update' | 'remove', edits: RegistryEdits, hooks: RegistryReadHooks) {
	const forced = args.as === undefined ? undefined : routes[args.as.trim().toLowerCase()]
	if (args.as !== undefined && !forced)
		usage(`\`--as ${args.as}\` is not a route.`, 'route-unknown', 'Use `--as pull-request` or `--as issue`.')
	const kind = kindFrom(args.kind)
	try {
		// A change starts from the current registry, never from the published index or a kept copy.
		const snapshot = await readRegistryOrFail({ ...hooks, live: true })
		const resolved = resolveRow(registryRows(snapshot), args.name, kind)
		if (!resolved.found) throw entryMissing(args.name, resolved, sourceNote(snapshot))
		const { row } = { row: resolved.found }
		const handler = handlers[row.kind]
		const current: Entry | undefined =
			row.kind === 'interface'
				? snapshot.interfaces.find((entry) => entry.id === row.name)
				: snapshot.capabilities.find((entry) => entry.system === row.name)
		if (!current)
			throw new CliError(`The entry \`${row.name}\` could not be read.`, { code: 'registry-entry-not-found' })

		let text = ''
		let changes: string[]
		if (action === 'remove' && !hasEdits(edits)) {
			changes = [`deletes the \`${row.reference}\` entry`]
		} else {
			let next: Entry
			if (args.file !== undefined) {
				let fileText: string
				try {
					fileText = readFileSync(args.file, 'utf8')
				} catch {
					usage(`Cannot read the entry file \`${args.file}\`.`, 'entry-unreadable')
				}
				const parsed = handler.parse(fileText, row.name)
				if (parsed.problems.length)
					usage(`The entry file \`${args.file}\` has problems: ${parsed.problems.join('; ')}.`, 'entry-invalid')
				next = parsed.entry
				changes = ['replaces the entry with the prepared file']
			} else {
				try {
					;({ entry: next, changes } = applyEdits(current, edits))
				} catch (error) {
					if (error instanceof RegistryEditError) usage(error.message, 'edit-invalid')
					throw error
				}
			}
			text = handler.text(next)
			const problems = handler.parse(text, row.name).problems
			if (problems.length) usage(`The changed entry would have problems: ${problems.join('; ')}.`, 'entry-invalid')
			if (text === handler.text(current)) {
				usage(
					`Nothing to ${action}: the entry already reads that way.`,
					'nothing-to-change',
					'Say what to change, such as `--add-plugin`, `--description`, or `--file`.',
				)
			}
		}

		const request: RegistryRequest = {
			area: handler.area,
			name: row.name,
			text,
			action: text ? 'update' : 'remove',
			before: handler.text(current),
			changes,
			...(args.reason?.trim() ? { reason: args.reason.trim() } : {}),
		}
		return await openRequest({
			request,
			lookup: { near: [], compared: registryRows(snapshot).length },
			base: {
				id: row.reference,
				...(row.kind === 'capability' ? { system: row.name } : {}),
				compared: registryRows(snapshot).length,
			},
			forced,
			yes: args.yes,
			canonical: (raw) => handler.text(handler.parse(raw, row.name).entry),
		})
	} catch (error) {
		if (isCliError(error)) throw error
		if (error instanceof RegistryUnreachable) {
			throw new CliError(`Cannot read the registry (${error.message}); nothing was changed.`, {
				code: 'registry-unreachable',
				help: ['A change reads the live registry, so it needs a network. Run again when GitHub can be reached.'],
			})
		}
		if (error instanceof RecordFailure)
			throw new CliError(`${error.message}. Nothing more was opened.`, { code: 'record-failed' })
		throw new CliError(error instanceof Error ? error.message : 'The change failed.', { cause: error })
	}
}

export function registryUpdateCommand(path: string, hooks: RegistryReadHooks = {}): cli.Command {
	return command({
		name: 'update',
		description:
			'Change an entry in the public registry: its description, status, plugins, blueprints, or tags, or replace it with a prepared file. Shows each change and opens a pull request or an issue only when confirmed.',
		arguments: [
			{ name: 'name', description: 'An interface id, a system, or `<system>.capabilities`.', type: t.string() },
		],
		options: {
			...writeOptions,
			description: { description: 'The new one-line description.', type: t.string().optional() },
			status: { description: 'The new status, such as `draft` or `stable`.', type: t.string().optional() },
			...editOptions,
			file: {
				description: 'A prepared entry that replaces the whole entry. The options above are not applied to it.',
				type: t.string().optional(),
			},
		},
		examples: [
			{
				command: `${path} registry update asana.capabilities --add-plugin cyber-asana=https://github.com/me/cyber-asana`,
				description: 'List another plugin that ships a system’s capability reference',
			},
			{
				command: `${path} registry update release-notes-source --status stable --yes`,
				description: 'Change a status, and open the default route',
			},
		],
		run: (args: WriteArgs) => change(args, 'update', editsFrom(args), hooks),
	})
}

export function registryRemoveCommand(path: string, hooks: RegistryReadHooks = {}): cli.Command {
	return command({
		name: 'remove',
		description:
			'Delete an entry from the public registry, or with `--plugin` or `--blueprint`, take one plugin or blueprint out of it. Shows what goes and opens a pull request or an issue only when confirmed.',
		arguments: [
			{ name: 'name', description: 'An interface id, a system, or `<system>.capabilities`.', type: t.string() },
		],
		options: {
			...writeOptions,
			plugin: {
				description: 'Take only this plugin out of the entry. Repeatable, or comma-separated.',
				type: t.array(t.string()).optional(),
			},
			blueprint: {
				description: 'Take only this blueprint out of the entry. Repeatable, or comma-separated.',
				type: t.array(t.string()).optional(),
			},
			reason: { description: 'Why it goes, for the reviewer.', type: t.string().optional() },
		},
		examples: [
			{
				command: `${path} registry remove old-interface --reason "Replaced by new-interface"`,
				description: 'Show the removal of a whole entry',
			},
			{
				command: `${path} registry remove asana.capabilities --plugin cyber-asana --yes`,
				description: 'Take one plugin out',
			},
		],
		run(args: WriteArgs & { plugin?: string[] | undefined; blueprint?: string[] | undefined }) {
			const edits: RegistryEdits = { removePlugin: listOf(args.plugin), removeBlueprint: listOf(args.blueprint) }
			return change(args, 'remove', edits, hooks)
		},
	})
}
