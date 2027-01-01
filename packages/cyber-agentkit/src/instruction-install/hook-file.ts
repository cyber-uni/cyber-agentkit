/** Agent Kit's entry in a harness's hook file, found by the command it runs. */
import { readFileSync } from 'node:fs'
import { type HookCommand, injectedName, parseHookCommand } from './hook-command.js'
import type { HookHarness } from './hook-harnesses.js'

type Json = Record<string, unknown>

const isObject = (value: unknown): value is Json => typeof value === 'object' && value !== null && !Array.isArray(value)

const runs = (command: unknown, name: string) => injectedName(command) === name

/** Whether an entry of the event's list is, or holds, the named hook. */
function holds(entry: unknown, name: string): boolean {
	if (!isObject(entry)) return false
	if (runs(entry['command'], name) || runs(entry['bash'], name)) return true
	return Array.isArray(entry['hooks']) && entry['hooks'].some((one) => isObject(one) && runs(one['command'], name))
}

/** The entry without the named hook, or nothing when that was all it held. */
function without(entry: unknown, name: string): unknown[] {
	if (!holds(entry, name)) return [entry]
	const { hooks } = entry as Json
	if (!Array.isArray(hooks)) return []
	const rest = hooks.filter((one) => !(isObject(one) && runs(one['command'], name)))
	return rest.length ? [{ ...(entry as Json), hooks: rest }] : []
}

export class HookFileError extends Error {}

/** The file's JSON, `undefined` when there is no file. A file that is not a JSON object is left alone. */
export function readHookFile(path: string): Json | undefined {
	let text: string
	try {
		text = readFileSync(path, 'utf8')
	} catch (error) {
		if ((error as NodeJS.ErrnoException).code === 'ENOENT') return undefined
		throw new HookFileError(`${path} cannot be read: ${(error as Error).message}`)
	}
	try {
		const value: unknown = JSON.parse(text)
		if (isObject(value)) return value
	} catch {}
	throw new HookFileError(`${path} is not a JSON object, so it is left as it is.`)
}

function eventList(file: Json | undefined, harness: HookHarness, path: string): unknown[] {
	const hooks = file?.['hooks'] ?? {}
	const list = isObject(hooks) ? (hooks[harness.event] ?? []) : undefined
	if (!Array.isArray(list)) throw new HookFileError(`${path}: \`hooks.${harness.event}\` is not a list.`)
	return list
}

export function hasHook(path: string, harness: HookHarness, name: string): boolean {
	return eventList(readHookFile(path), harness, path).some((entry) => holds(entry, name))
}

/** The file with the named hook running `command`, and whether that changes it. */
export function withHook(
	path: string,
	harness: HookHarness,
	name: string,
	command: string,
): { value: Json; changed: boolean } {
	const file = readHookFile(path)
	const list = eventList(file, harness, path)
	const next = [...list.flatMap((entry) => without(entry, name)), harness.entry(command)]
	const current = list.filter((entry) => holds(entry, name))
	const changed = current.length !== 1 || JSON.stringify(current[0]) !== JSON.stringify(harness.entry(command))
	const base = file ?? harness.emptyFile
	return {
		value: { ...base, hooks: { ...(base['hooks'] as Json | undefined), [harness.event]: next } },
		changed,
	}
}

export type InstalledHook = {
	name: string
	/** The parts of its command, when it is still one install wrote. */
	command?: HookCommand | undefined
	/** A command of it is not one install wrote. */
	edited: boolean
	/** It reads the copy of the text beside the agent files. */
	readsCopy: boolean
}

/** The hook an entry, or a hook inside an entry, is, when it runs an installed instruction. */
function installedHook(one: unknown): InstalledHook | undefined {
	if (!isObject(one)) return undefined
	const name = injectedName(one['command']) ?? injectedName(one['bash'])
	if (name === undefined) return undefined
	const commands = ['command', 'bash', 'powershell'].map((key) => one[key]).filter((value) => value !== undefined)
	const parsed = commands.map((value) => (typeof value === 'string' ? parseHookCommand(value) : undefined))
	const edited = parsed.some((part) => part?.name !== name) || new Set(commands).size > 1
	return {
		name,
		command: edited ? undefined : parsed[0],
		edited,
		readsCopy: !commands.every((value) => String(value).includes(' --source ')),
	}
}

const innerHooks = (entry: unknown): unknown[] | undefined =>
	isObject(entry) && Array.isArray(entry['hooks']) ? entry['hooks'] : undefined

/** Every installed instruction's hook in the file. */
export function installedHooks(path: string, harness: HookHarness): InstalledHook[] {
	return eventList(readHookFile(path), harness, path)
		.flatMap((entry) => innerHooks(entry) ?? [entry])
		.flatMap((one) => installedHook(one) ?? [])
}

/**
 * The file without the hooks `remove` picks. Every other hook, entry, and setting stays; a list, and `hooks`, that
 * this leaves empty goes. `value` is `undefined` when a file that holds only the install is left with nothing.
 */
export function withoutHooks(
	path: string,
	harness: HookHarness,
	remove: (hook: InstalledHook) => boolean,
): Json | undefined {
	const file = readHookFile(path)!
	const picked = (one: unknown) => {
		const hook = installedHook(one)
		return hook !== undefined && remove(hook)
	}
	const list = eventList(file, harness, path).flatMap((entry) => {
		const inner = innerHooks(entry)
		if (!inner) return picked(entry) ? [] : [entry]
		const rest = inner.filter((one) => !picked(one))
		if (rest.length === inner.length) return [entry]
		return rest.length ? [{ ...(entry as Json), hooks: rest }] : []
	})
	const hooks: Json = { ...(file['hooks'] as Json), [harness.event]: list }
	if (!list.length) delete hooks[harness.event]
	const value: Json = { ...file, hooks }
	if (!Object.keys(hooks).length) delete value['hooks']
	return harness.ownFile && JSON.stringify(value) === JSON.stringify(harness.emptyFile) ? undefined : value
}
