import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { type cli, exitCodes } from 'clibuilder'
import { encode, errorOutput, type Format, isCliError, printAnswer } from 'clibuilder/axi'
import { afterEach, beforeEach, vi } from 'vitest'
import { createRegistryCommands } from '../registry/registry.command.js'
import { createReferenceCommands } from './reference.command.js'
import { withNotice } from './reference-interface.fixtures.js'

/** The command reads the home directory itself; a fixture per test needs its own fake one. */
const fakeHomeHoisted = vi.hoisted(() => ({ value: '' }))
export const fakeHome = fakeHomeHoisted

vi.mock('node:os', async (importOriginal) => {
	const actual = await importOriginal<typeof import('node:os')>()
	return { ...actual, homedir: () => fakeHomeHoisted.value }
})

/**
 * What the resolver throws on the next call, so the commands' own failure path — including the
 * branch where the thrown value is not an `Error` — can be reached.
 */
const failureHoisted = vi.hoisted(() => ({ value: undefined as unknown }))
export const failure = failureHoisted

vi.mock('./resolve-reference.js', async (importOriginal) => {
	const actual = await importOriginal<typeof import('./resolve-reference.js')>()
	const failing =
		<T extends (...args: never[]) => unknown>(fn: T) =>
		(...args: Parameters<T>) => {
			if (failureHoisted.value !== undefined) throw failureHoisted.value
			return fn(...args)
		}
	return { ...actual, resolveReference: failing(actual.resolveReference) }
})

/**
 * The harness the command sees, and where it keeps managed policy. The real ones read the process
 * environment and fixed system folders, which a test can neither choose nor write.
 */
const harnessHoisted = vi.hoisted(() => ({
	candidates: [] as string[],
	managed: undefined as { kind: string; location: string; description: string; research: string }[] | undefined,
}))
export const harness = harnessHoisted

vi.mock('../detection/detect-harness.js', () => ({
	detectHarness: () => ({
		harness: harnessHoisted.candidates.length === 1 ? harnessHoisted.candidates[0] : 'unknown',
		evidence: [],
		candidates: harnessHoisted.candidates,
	}),
}))

vi.mock('../managed-policy/managed-policy-locations.js', async (importOriginal) => {
	const actual = await importOriginal<typeof import('../managed-policy/managed-policy-locations.js')>()
	return {
		...actual,
		managedPolicyLocations: (...args: Parameters<typeof actual.managedPolicyLocations>) =>
			harnessHoisted.managed ?? actual.managedPolicyLocations(...args),
	}
})

export function tempDir(prefix = 'reference-'): string {
	return mkdtempSync(join(tmpdir(), prefix))
}

/** The plugin running the command; its `references/` is emptied before each test. */
export const hostRoot = tempDir('reference-host-')

export const commands = createReferenceCommands({ plugin: { name: 'host', root: hostRoot } })

export const stdout = vi.spyOn(process.stdout, 'write').mockImplementation(() => true)
export const stderr = vi.spyOn(process.stderr, 'write').mockImplementation(() => true)

/**
 * Runs a command the way the cli does under `output: 'axi'`: with the resolved `format` on `this`,
 * printing what `run()` returns on stdout, and a thrown `CliError` as its one error value on stdout,
 * exiting with its exit code.
 */
export async function exec(command: cli.Command, args: Record<string, unknown> & { format?: string }): Promise<number> {
	const { format = 'toon', ...rest } = args
	try {
		const answer = await (command as unknown as { run(this: object, value: object): Promise<unknown> }).run.call(
			{ format },
			rest,
		)
		const text = printAnswer(answer, format as Format)
		if (text !== undefined) process.stdout.write(text)
		return exitCodes.success
	} catch (error) {
		if (!isCliError(error)) throw error
		const { message, code, details, help } = error
		process.stdout.write(`${encode(errorOutput({ message, code, details, help }), format as Format)}\n`)
		return error.exitCode
	}
}

export type Args = Record<string, unknown>

const registryCommands = createRegistryCommands('cyber-agentkit reference')
export const registrySearch = (query: string, args: Args = {}) =>
	exec(registryCommands.search, { format: 'json', query, ...args })
export const registryList = (args: Args = {}) => exec(registryCommands.list, { format: 'json', ...args })
export const registryShow = (name: string, args: Args = {}) =>
	exec(registryCommands.show, { format: 'json', name, ...args })
export const registryAdd = (name: string, args: Args = {}) =>
	exec(registryCommands.add, { format: 'json', id: name, ...args })
export const registryUpdate = (name: string, args: Args = {}) =>
	exec(registryCommands.update, { format: 'json', name, ...args })
export const registryRemove = (name: string, args: Args = {}) =>
	exec(registryCommands.remove, { format: 'json', name, ...args })

export const load = (names: string[], args: Args = {}) => exec(commands.load, { format: 'text', names, ...args })
export const list = (args: Args = {}) => exec(commands.list, { format: 'json', ...args })
export const search = (query: string, args: Args = {}) => exec(commands.search, { format: 'json', query, ...args })
export const docs = (query: string, args: Args = {}) => exec(commands.docs, { format: 'text', query, ...args })
export const where = (name: string, args: Args = {}) => exec(commands.where, { format: 'json', name, ...args })
export const check = (names: string[] | undefined, args: Args = {}) =>
	exec(commands.check, { format: 'json', names, ...args })
export const excerpt = (name: string, party: string, args: Args = {}) =>
	exec(commands.excerpt, { format: 'text', name, party, ...args })
export const checkReport = (name: string, file: string, args: Args = {}) =>
	exec(commands.checkReport, { format: 'json', name, file, ...args })
export const implementations = (id: string, args: Args = {}) =>
	exec(commands.implementations, { format: 'json', id, ...args })
export const advise = (paths: string[], args: Args = {}) => exec(commands.advise, { format: 'json', paths, ...args })
export const uses = (paths: string[], args: Args = {}) => exec(commands.uses, { format: 'json', paths, ...args })
export const audit = (paths: string[], args: Args = {}) => exec(commands.audit, { format: 'json', paths, ...args })
export const defaults = (folder: string, args: Args = {}) =>
	exec(commands.defaults, { format: 'json', folder, ...args })
export const create = (name: string, args: Args = {}) => exec(commands.create, { format: 'text', name, ...args })
export const customize = (name: string, args: Args = {}) => exec(commands.customize, { format: 'text', name, ...args })
export const remove = (name: string, args: Args = {}) => exec(commands.delete, { format: 'text', name, ...args })
export const register = (id: string, args: Args = {}) => exec(commands.register, { format: 'json', id, ...args })
export const migrate = (names: string[] | undefined, args: Args = {}) =>
	exec(commands.migrate, { format: 'text', names, ...args })

/** Everything the last run put on stdout, concatenated. */
export function written(): string {
	return stdout.mock.calls.map(([value]: unknown[]) => String(value)).join('')
}

export function json<T>(): T {
	return JSON.parse(written()) as T
}

/** The last axi error value a text run printed on stdout: its `error` message and its `code`. */
export function lastError(): { error: string; code: string } {
	const values = [...written().matchAll(/^error: (.*)\ncode: (.*)$/gm)]
	const last = values.at(-1)
	return last ? { error: last[1] as string, code: last[2] as string } : { error: '', code: '' }
}

export function errors(): string {
	return stderr.mock.calls.map(([value]: unknown[]) => String(value)).join('')
}

/** Writes a file, creating its parent directories. */
export function write(root: string, relPath: string, content: string): string {
	const path = join(root, relPath)
	mkdirSync(dirname(path), { recursive: true })
	writeFileSync(path, content)
	return path
}

/** A repository root: it holds `.git`, its `.agents/references/` is the repo tier, and a source-folder write must stay inside it. */
export function repo(): string {
	const root = tempDir('reference-repo-')
	mkdirSync(join(root, '.git'))
	return root
}

export type PluginSpec = {
	manifest?: string | undefined
	documents?: Record<string, string>
	/** The installed version; `1.0.0` when not given. */
	version?: string | undefined
}

/**
 * Declares each package as a dependency of `root` and installs it under `node_modules`; a package
 * with a `manifest` name is a plugin, named by it.
 */
export function dependencies(root: string, packages: Record<string, PluginSpec>): void {
	packageDependencies(root, '', packages)
}

/**
 * Declares each package as a dependency of the package at `folder` below `root` (the root itself
 * when empty), and installs it under that folder's `node_modules`.
 */
export function packageDependencies(root: string, folder: string, packages: Record<string, PluginSpec>): void {
	const declared = Object.fromEntries(Object.keys(packages).map((pkg) => [pkg, '1.0.0']))
	write(root, join(folder, 'package.json'), JSON.stringify({ name: folder || 'fixture', dependencies: declared }))
	for (const [pkg, { manifest, documents = {}, version = '1.0.0' }] of Object.entries(packages)) {
		const dir = join(folder, 'node_modules', pkg)
		write(root, join(dir, 'package.json'), JSON.stringify({ name: pkg, version }))
		if (manifest) write(root, join(dir, 'plugin.json'), JSON.stringify({ name: manifest }))
		mkdirSync(join(root, dir, 'references'), { recursive: true })
		for (const [name, content] of Object.entries(documents)) write(root, join(dir, 'references', `${name}.md`), content)
	}
}

/** Plugins named as their packages. */
export function plugins(root: string, documents: Record<string, Record<string, string>>): void {
	dependencies(
		root,
		Object.fromEntries(Object.entries(documents).map(([name, docs]) => [name, { manifest: name, documents: docs }])),
	)
}

/** A file as written, with its frontmatter `notice` line taken out, for a test whose own purpose is not the notice (#589). */
export function readSansNotice(path: string): string {
	return readFileSync(path, 'utf8').replace(/^notice: .*\n/m, '')
}

/** `write` with the `notice` every reference file carries (#589), for a test whose own purpose is not the notice. */
export function writeNoticed(root: string, relPath: string, content: string): string {
	return write(root, relPath, relPath.endsWith('.md') && !relPath.endsWith('SKILL.md') ? withNotice(content) : content)
}

/** `plugins` with the `notice` in each document, for a test whose own purpose is not the notice. */
export function pluginsNoticed(root: string, documents: Record<string, Record<string, string>>): void {
	plugins(
		root,
		Object.fromEntries(
			Object.entries(documents).map(([name, docs]) => [
				name,
				Object.fromEntries(Object.entries(docs).map(([ref, content]) => [ref, withNotice(content)])),
			]),
		),
	)
}

/** A skill folder holding `SKILL.md` and its defaults. */
export function skill(root: string, folder: string, defaults: Record<string, string> = {}, name = folder): string {
	const dir = join(root, folder)
	write(dir, 'SKILL.md', `---\nname: ${name}\ndescription: a skill\n---\n\n# Skill\n`)
	for (const [ref, content] of Object.entries(defaults)) write(dir, `references/${ref}.default.md`, content)
	return dir
}

export function managed(documents: Record<string, string>): string {
	const dir = tempDir('reference-managed-')
	harness.candidates = ['claude-code']
	harness.managed = [{ kind: 'file', location: join(dir, 'managed-settings.json'), description: '', research: '' }]
	for (const [name, content] of Object.entries(documents)) write(dir, `references/${name}.md`, content)
	return dir
}

export const base = '## Create\n\nbase create\n\n## Close\n\nbase close\n'

beforeEach(() => {
	fakeHome.value = tempDir('reference-home-')
	rmSync(join(hostRoot, 'references'), { recursive: true, force: true })
	failure.value = undefined
	harness.candidates = []
	harness.managed = undefined
	stdout.mockClear()
	stderr.mockClear()
	process.exitCode = undefined
})

afterEach(() => {
	process.exitCode = undefined
})
