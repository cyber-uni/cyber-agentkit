// What the names after `ref:` stand for here, as `reference load` answers them. This reads the folders of plugins, so
// the answers are kept, and what follows from typing waits for none of them.
import { existsSync } from 'node:fs'
import { homedir } from 'node:os'
import { dirname, join, sep } from 'node:path'
import { setImmediate } from 'node:timers/promises'
import {
	defaultLayer,
	detectHarness,
	listReferences,
	pluginManifestName,
	presentHarnesses,
	type ReferenceLayers,
	type ReferencePlugin,
	type ResolvedReference,
	referenceLayers,
	referenceNames,
	resolveReference,
} from 'cyber-agentkit'

/** What a name stands for. */
export type Guide = {
	name: string
	found: boolean
	/** Why it is not found, when there is more to say than that nothing holds it. */
	message?: string
	description?: string
	/** The files it is made from, in the order `reference load --trace` lists them, the one that wins first. */
	files: string[]
}

export type References = {
	/** What a name stands for in the file at `path`. */
	guide(path: string, name: string): Promise<Guide>
	/** The guides a file at `path` can name. */
	guides(path: string): Promise<Guide[]>
	/** The last answer, without waiting. One that is missing or old is looked up once typing pauses, and then `updated` is called. */
	known(path: string, name: string): Guide | undefined
	/** Files that were added, changed, or deleted; what they may have changed is read again. */
	changed(paths: readonly string[]): void
	stop(): void
}

/** How long an answer stands. Most guides are outside the workspace, where no editor tells of a change. */
const maxAge = 30_000
/** How long typing has to pause before names are looked up. */
const typingPause = 300

/** From where a file's names are resolved. Files of one folder and one plugin or skill share the answers. */
type Scope = { root: string; plugin?: ReferencePlugin; skill?: string }

type Reading = {
	at: number
	/** The layers of each harness in turn, read once the one before has no answer. */
	layers: (() => Promise<ReferenceLayers>)[]
	guides: Map<string, Promise<Guide>>
	all?: Promise<Guide[]>
}

type Held = {
	scope: Scope
	reading: Reading
	/** The last answer to each name, also from an older reading. */
	last: Map<string, { guide: Guide; reading: Reading }>
	wanted: Set<string>
}

/** `rootOf` answers the workspace folder that holds a file, or the file's own folder. */
export function createReferences(
	rootOf: (path: string) => string,
	updated: () => void,
	failed: (error: unknown) => void,
): References {
	const scopes = new Map<string, Held>()
	/** The one of `scopes` for the files of a folder. */
	const byFolder = new Map<string, Held>()
	let timer: NodeJS.Timeout | undefined

	const heldFor = (path: string): Held => {
		const near = byFolder.get(dirname(path))
		if (near) return near
		const scope = scopeOf(path, rootOf(path))
		const key = [scope.root, scope.plugin?.root, scope.skill].join('\0')
		let held = scopes.get(key)
		if (!held) {
			held = { scope, reading: read(scope), last: new Map(), wanted: new Set() }
			scopes.set(key, held)
		}
		byFolder.set(dirname(path), held)
		return held
	}
	const fresh = (held: Held): Reading => {
		if (isOld(held.reading)) held.reading = read(held.scope)
		return held.reading
	}
	const lookUp = async (held: Held, name: string): Promise<Guide> => {
		const reading = fresh(held)
		const guide = await answer(reading, name)
		held.last.set(name, { guide, reading })
		return guide
	}

	const catchUp = async () => {
		let changed = false
		for (const held of scopes.values())
			for (const name of [...held.wanted]) {
				held.wanted.delete(name)
				const before = held.last.get(name)?.guide
				const after = await lookUp(held, name)
				if (before?.found !== after.found || before.message !== after.message) changed = true
			}
		if (changed) updated()
	}

	return {
		guide: (path, name) => lookUp(heldFor(path), name),
		guides(path) {
			const reading = fresh(heldFor(path))
			reading.all ??= all(reading)
			return reading.all
		},
		known(path, name) {
			const held = heldFor(path)
			const last = held.last.get(name)
			if (!last || last.reading !== held.reading || isOld(last.reading)) {
				held.wanted.add(name)
				clearTimeout(timer)
				timer = setTimeout(() => void catchUp().catch(failed), typingPause)
				timer.unref()
			}
			return last?.guide
		},
		changed(paths) {
			if (!paths.some(bearsOnReferences)) return
			byFolder.clear()
			for (const { reading } of scopes.values()) reading.at = Number.NEGATIVE_INFINITY
			updated()
		},
		stop: () => clearTimeout(timer),
	}
}

const isOld = ({ at }: Reading) => performance.now() - at > maxAge

/** A reference, or a file that says which plugins there are. */
const bearsOnReferences = (path: string) =>
	path.split(sep).includes('references') || /[\\/](?:package|plugin|settings(?:\.local)?)\.json$/.test(path)

/**
 * A skill's file is read as the skill loads a name, with the defaults it ships. A plugin's file is read as that plugin
 * loads one, with its own guides from the folder it is in rather than from an installed copy.
 */
function scopeOf(path: string, root: string): Scope {
	const scope: Scope = { root }
	for (let folder = dirname(path); ; folder = dirname(folder)) {
		if (scope.skill === undefined && existsSync(join(folder, 'SKILL.md'))) scope.skill = folder
		const name = pluginManifestName(folder)
		if (name !== undefined) return { ...scope, plugin: { name, root: folder } }
		if (folder === root || dirname(folder) === folder) return scope
	}
}

/**
 * An editor is mostly started outside any harness, so nothing says whose plugins count. Each harness found on the machine
 * is then asked in turn, and the first that has the name answers, as `reference load` would when that harness runs it.
 */
function read({ root, plugin, skill }: Scope): Reading {
	const layersFor = (harnesses?: Parameters<typeof referenceLayers>[0]['harnesses']) => {
		let layers: Promise<ReferenceLayers> | undefined
		return () => {
			layers ??= referenceLayers({
				cwd: root,
				home: homedir(),
				platform: process.platform as Parameters<typeof referenceLayers>[0]['platform'],
				...(plugin ? { plugin } : {}),
				...(harnesses ? { harnesses } : {}),
			}).then(({ skills: _, ...read }) =>
				skill === undefined ? read : { ...read, layers: [...read.layers, defaultLayer(skill)] },
			)
			return layers
		}
	}
	const present = detectHarness().candidates.length > 0 ? [] : presentHarnesses({ all: true, root }).harnesses
	return {
		at: performance.now(),
		layers: present.length > 0 ? present.map(({ harness }) => layersFor([harness])) : [layersFor()],
		guides: new Map(),
	}
}

function answer(reading: Reading, name: string): Promise<Guide> {
	let guide = reading.guides.get(name)
	if (!guide) {
		guide = firstFound(reading, name)
		reading.guides.set(name, guide)
	}
	return guide
}

async function firstFound({ layers }: Reading, name: string): Promise<Guide> {
	let first: Guide | undefined
	for (const layersOf of layers) {
		const guide = guideOf(resolveReference(name, await layersOf()))
		if (guide.found) return guide
		// One that is there and cannot be used says more than one that is not there.
		if (!first || (first.files.length === 0 && guide.files.length > 0)) first = guide
		await setImmediate()
	}
	return first as Guide
}

async function all(reading: Reading): Promise<Guide[]> {
	const names = new Set<string>()
	for (const layersOf of reading.layers) {
		const layers = await layersOf()
		for (const name of referenceNames(layers)) names.add(name)
		// A folder below the root can hold a guide of its own, which is in no layer.
		for (const { name } of listReferences({ ...layers, layers: [] }).references) names.add(name)
		await setImmediate()
	}
	const found = new Map<string, Guide>()
	for (const name of names) {
		// A name that was changed answers under its new one.
		const guide = await answer(reading, name)
		if (guide.found) found.set(guide.name, guide)
		await setImmediate()
	}
	return [...found.values()].sort((a, b) => a.name.localeCompare(b.name))
}

function guideOf({ name, status, code, message, metadata, trace }: ResolvedReference): Guide {
	const description = metadata?.['description']
	return {
		name: trace.alias?.resolvedAs ?? name,
		found: status === 'found',
		...(message === undefined || code === 'reference-missing' ? {} : { message }),
		...(typeof description === 'string' ? { description: description.trim() } : {}),
		// What took part, or would but for a file above it; not what the guide leaves out.
		files: [...trace.layers, ...trace.projectSections].flatMap(({ file, path, outcome }) =>
			file !== undefined && /^(?:used|stale|shadowed|ambiguous)\b/.test(outcome) ? [path] : [],
		),
	}
}
