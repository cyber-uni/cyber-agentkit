/** What `instruction install` put in, found, listed, and taken out again. Nothing else is touched. */
import { existsSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import type { HarnessId } from '../harness/harness-id.js'
import { writeJsonFile } from '../repository-format/write-json-file.js'
import { cutSection, findSectionText, type SectionPlace } from './find-section-text.js'
import { HookFileError, type InstalledHook, installedHooks, withoutHooks } from './hook-file.js'
import { hookHarnesses, hookHarnessIds, type InstallScope } from './hook-harnesses.js'
import { checkName, guard, InstallError, type InstallForm, snapshotPath } from './install-instruction.js'
import { RecordError, readRecord, recordFolder, recordPath, type SectionRecord, writeRecord } from './section-record.js'

type Place = {
	/** The project folder. */
	root: string
	home: string
	env: Readonly<Record<string, string | undefined>>
	/** The running version, which tells an install that is out of date. */
	version: string
}

export type Installed = {
	name: string
	as: InstallForm
	/** The harness of a hook, or those whose global instruction file a section is in. */
	harness?: string | undefined
	scope: InstallScope
	/** The hook file, or the instruction file of a section. */
	file: string
	/** The version that installed it; unknown for an edited hook. */
	version?: string | undefined
	outdated: boolean
	/** `lost`: a section that can no longer be found in its file. */
	state: 'present' | 'edited' | 'lost'
}

export type ListReport = { installed: Installed[]; notes: string[] }

export type UninstallRequest = Place & {
	name: string
	/** Absent: show what would be removed and write nothing. */
	as?: InstallForm | undefined
	scope: InstallScope
	harness: HarnessId | 'all' | 'unknown'
	/** Remove what was edited since it was installed, too. */
	force?: boolean | undefined
}

export type UninstallReport = {
	name: string
	/** `planned` writes nothing; `kept` found only what was edited and left it. */
	status: 'planned' | 'removed' | 'kept' | 'not-installed'
	/** The files changed or deleted. */
	removed: string[]
	found: Installed[]
	notes: string[]
}

const baseOf = (place: Place, scope: InstallScope) => (scope === 'user' ? place.home : place.root)

function isOlder(version: string, than: string): boolean {
	const parts = (value: string) => value.split(/[.+-]/).slice(0, 3).map(Number)
	const [a, b] = [parts(version), parts(than)]
	const at = [0, 1, 2].find((n) => a[n] !== b[n])
	return at !== undefined && a[at]! < b[at]!
}

const dated = (place: Place, version: string | undefined) => ({
	...(version === undefined ? {} : { version }),
	outdated: version !== undefined && isOlder(version, place.version),
})

type Hook = InstalledHook & { harness: HarnessId; file: string; scope: InstallScope }

/** The hooks in one file. In the home folder the two scopes share a file, so the command says which it is. */
function hooksAt(harness: HarnessId, file: string, scope: InstallScope): Hook[] {
	return installedHooks(file, hookHarnesses[harness]!).map((hook) => ({
		...hook,
		harness,
		file,
		scope: hook.command?.scope ?? scope,
	}))
}

const describeHook = (place: Place, hook: Hook): Installed => ({
	name: hook.name,
	as: 'hook',
	harness: hook.harness,
	scope: hook.scope,
	file: hook.file,
	...dated(place, hook.command?.version),
	state: hook.edited ? 'edited' : 'present',
})

const readText = (path: string) => (existsSync(path) ? readFileSync(path, 'utf8') : '')

/** Every recorded text in the file, whatever name recorded it. */
function recordedIn(base: string, file: string): SectionRecord[] {
	let names: string[]
	try {
		names = readdirSync(recordFolder(base)).filter((entry) => entry.endsWith('.sections.json'))
	} catch {
		return []
	}
	return names.flatMap((entry) => {
		try {
			return readRecord(resolve(recordFolder(base), entry)).filter((one) => resolve(base, one.file) === file)
		} catch {
			return []
		}
	})
}

function sectionPlace(base: string, section: SectionRecord, content: string): SectionPlace {
	const file = resolve(base, section.file)
	const others = recordedIn(base, file)
		.map((one) => one.text)
		.filter((text) => text !== section.text)
	return findSectionText(content, section.text, others)
}

/** The harnesses whose global instruction file this is. */
const globalOwners = (place: Place, file: string) =>
	hookHarnessIds.filter((id) => hookHarnesses[id]!.globalFile(place) === file)

const describeSection = (place: Place, scope: InstallScope, name: string, section: SectionRecord): Installed => {
	const base = baseOf(place, scope)
	const file = resolve(base, section.file)
	const owners = globalOwners(place, file)
	return {
		name,
		as: 'section',
		...(owners.length ? { harness: owners.join(', ') } : {}),
		scope,
		file,
		...dated(place, section.version),
		state: sectionPlace(base, section, readText(file)).state,
	}
}

/** A section in no harness's global file belongs to every harness. */
const inHarness = (one: Installed, harness: HarnessId | 'all' | 'unknown') =>
	harness === 'all' || harness === 'unknown' || one.harness === undefined || one.harness.split(', ').includes(harness)

const unrecordedNote =
	'A section installed by cyber-agentkit 3.10.0 or earlier left no record, so it is not found here; remove it by hand.'

export function listInstalled(
	place: Place & { scope?: InstallScope | undefined; harness?: HarnessId | 'all' | undefined },
): ListReport {
	const installed: Installed[] = []
	const notes: string[] = []
	const seen = new Set<string>()
	const attempt = (read: () => void) => {
		try {
			read()
		} catch (error) {
			if (!(error instanceof HookFileError) && !(error instanceof RecordError)) throw error
			notes.push(error.message)
		}
	}
	for (const scope of ['project', 'user'] as const) {
		const base = baseOf(place, scope)
		for (const harness of hookHarnessIds)
			for (const file of hookHarnesses[harness]!.hookFiles(scope, place)) {
				if (seen.has(file)) continue
				seen.add(file)
				attempt(() => {
					for (const hook of hooksAt(harness, file, scope)) installed.push(describeHook(place, hook))
				})
			}
		if (seen.has(recordFolder(base))) continue
		seen.add(recordFolder(base))
		if (!existsSync(recordFolder(base))) continue
		for (const entry of readdirSync(recordFolder(base)).sort()) {
			const name = /^([a-z0-9-]+)\.sections\.json$/.exec(entry)?.[1]
			if (name === undefined) continue
			attempt(() => {
				for (const section of readRecord(recordPath(base, name)))
					installed.push(describeSection(place, scope, name, section))
			})
		}
	}
	return {
		installed: installed.filter(
			(one) => (!place.scope || one.scope === place.scope) && inHarness(one, place.harness ?? 'all'),
		),
		notes: [...notes, unrecordedNote],
	}
}

type Found = {
	hooks: Hook[]
	sections: { record: SectionRecord; installed: Installed }[]
	/** Every hook of the name in this base, the ones not selected too. */
	all: Hook[]
	/** Hook files that could not be read, so what they use is unknown. */
	unread: string[]
}

function find(request: UninstallRequest): Found {
	const { name, scope, harness } = request
	const base = baseOf(request, scope)
	const all: Hook[] = []
	const unread: string[] = []
	const seen = new Set<string>()
	// In the home folder both scopes keep their copies in one place.
	// The asked scope first, so a shared file's edited hook, whose command no longer tells its scope, counts as it.
	for (const other of [scope, scope === 'user' ? 'project' : 'user'] as const) {
		if (baseOf(request, other) !== base) continue
		for (const id of hookHarnessIds) {
			const file = hookHarnesses[id]!.hookFile(other, { ...request, name })
			if (seen.has(file)) continue
			seen.add(file)
			try {
				all.push(...hooksAt(id, file, other).filter((hook) => hook.name === name))
			} catch (error) {
				if (!(error instanceof HookFileError)) throw error
				if (harness === 'all' || harness === id) throw error
				unread.push(error.message)
			}
		}
	}
	return {
		all,
		unread,
		hooks: all.filter(
			(hook) => hook.scope === scope && (harness === 'all' || harness === 'unknown' || hook.harness === harness),
		),
		sections: readRecord(recordPath(base, name))
			.map((record) => ({ record, installed: describeSection(request, scope, name, record) }))
			.filter(({ installed }) => inHarness(installed, harness)),
	}
}

type Outcome = { removed: string[]; kept: number; notes: string[] }

function removeHooks(request: UninstallRequest, found: Found): Outcome {
	const picks = (hook: InstalledHook & { command?: { scope: InstallScope } | undefined }) =>
		hook.name === request.name &&
		(hook.command?.scope ?? request.scope) === request.scope &&
		(request.force === true || !hook.edited)
	const going = found.hooks.filter(picks)
	const notes = found.hooks
		.filter((hook) => !picks(hook))
		.map(
			(hook) =>
				`${hook.file}: the ${hook.harness} hook \`${hook.name}\` was edited since it was installed, so it is left; \`--force\` removes it.`,
		)
	const kept = notes.length
	const files = [...new Set(going.map((hook) => hook.file))]
	const copy = snapshotPath(baseOf(request, request.scope), request.name)
	const inUse = found.all.some((hook) => hook.readsCopy && !going.includes(hook))
	const dropCopy = going.some((hook) => hook.readsCopy) && !inUse && existsSync(copy)
	for (const path of [...files, ...(dropCopy ? [copy] : [])]) guard(path, request)
	// Work every file out before writing any, so a refusal leaves all of them.
	const writes = files.map((file) => ({
		file,
		value: withoutHooks(file, hookHarnesses[going.find((hook) => hook.file === file)!.harness]!, picks),
	}))
	for (const { file, value } of writes)
		if (value === undefined) rmSync(file)
		else writeJsonFile(file, value)
	const removed = [...files]
	if (dropCopy && found.unread.length) notes.push(`${copy} is kept: ${found.unread.join(' ')} It may use the copy.`)
	else if (dropCopy) {
		rmSync(copy)
		removed.push(copy)
	}
	return { removed, kept, notes }
}

function removeSections(request: UninstallRequest, found: Found): Outcome {
	const base = baseOf(request, request.scope)
	const path = recordPath(base, request.name)
	const notes: string[] = []
	let kept = 0
	let records = readRecord(path)
	const contents = new Map<string, string>()
	const deleted = new Set<string>()
	let forgotten = false
	if (found.sections.length) guard(path, request)
	for (const { record } of found.sections) {
		const file = resolve(base, record.file)
		const content = contents.get(file) ?? readText(file)
		const place = sectionPlace(base, record, content)
		if (place.state !== 'present' && !request.force) {
			kept++
			notes.push(
				place.state === 'edited'
					? `${file}: the section was edited since it was installed, so it is left; \`--force\` removes it, from its heading to the next one at its level.`
					: `${file}: the installed text is no longer found, edited or removed by hand, so nothing is taken from it; \`--force\` forgets the record.`,
			)
			continue
		}
		forgotten = true
		records = records.filter((one) => JSON.stringify(one) !== JSON.stringify(record))
		if (place.state === 'lost') {
			notes.push(`${file}: the installed text is no longer found, so the file is left as it is.`)
			continue
		}
		guard(file, request)
		const next = cutSection(content, place, record.gap)
		contents.set(file, next)
		if (next === '' && record.created) deleted.add(file)
	}
	for (const [file, content] of contents)
		if (deleted.has(file) && content === '') rmSync(file)
		else writeFileSync(file, content)
	if (forgotten) writeRecord(path, records)
	return { removed: [...contents.keys(), ...(forgotten ? [path] : [])], kept, notes }
}

/** Where else the name is installed, for a user who looked in the wrong place. */
function elsewhere(request: UninstallRequest, found: Installed[]): string[] {
	return listInstalled({ ...request, scope: undefined, harness: undefined })
		.installed.filter(
			(one) => one.name === request.name && !found.some((other) => other.as === one.as && other.file === one.file),
		)
		.map(
			(one) =>
				`\`${one.name}\` is also installed as a ${one.as}${one.harness ? ` for ${one.harness}` : ''} at ${one.scope} scope: ${one.file}`,
		)
}

export function uninstallInstruction(request: UninstallRequest): UninstallReport {
	const { name, as } = request
	checkName(name)
	try {
		const found = find(request)
		const all = [
			...found.sections.map(({ installed }) => installed),
			...found.hooks.map((hook) => describeHook(request, hook)),
		]
		const chosen = as === undefined ? all : all.filter((one) => one.as === as)
		const others = elsewhere(request, chosen)
		const report = { name, removed: [], found: chosen, notes: others }
		if (!chosen.length)
			return {
				...report,
				status: 'not-installed',
				notes: ['Nothing is changed.', ...others, ...found.unread, unrecordedNote],
			}
		if (as === undefined)
			return {
				...report,
				status: 'planned',
				notes: ['Nothing is written. Pass `--as section` or `--as hook` to remove that one.', ...others],
			}
		if (request.harness === 'unknown' && (as === 'hook' || request.scope === 'user'))
			throw new InstallError(
				'unsupported-harness',
				'No harness was detected; name one with `--harness`, or pass `--harness all`. Nothing is changed.',
			)
		const outcome = as === 'hook' ? removeHooks(request, found) : removeSections(request, found)
		return {
			...report,
			status: outcome.removed.length ? 'removed' : 'kept',
			removed: outcome.removed,
			notes: [...outcome.notes, ...others],
		}
	} catch (error) {
		if (error instanceof HookFileError) throw new InstallError('hook-file-invalid', error.message)
		if (error instanceof RecordError) throw new InstallError('record-invalid', error.message)
		throw error
	}
}
