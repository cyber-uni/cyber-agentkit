/** Agent Kit's entry in a harness's hook file, found by the command it runs. */
import { readFileSync } from 'node:fs'
import type { HookHarness } from './hook-harnesses.js'

type Json = Record<string, unknown>

const isObject = (value: unknown): value is Json => typeof value === 'object' && value !== null && !Array.isArray(value)

const runs = (command: unknown, name: string) =>
	typeof command === 'string' &&
	command.includes('cyber-agentkit') &&
	command.includes(` instruction inject --name ${name} `)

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
