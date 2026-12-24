import { type Dirent, existsSync, lstatSync, readdirSync, renameSync, rmdirSync, writeFileSync } from 'node:fs'
import { basename, dirname, join, resolve } from 'node:path'
import { linkLocation, within } from '../assets/link-location.js'
import { isRecord } from '../plugins/json-file.js'
import { editFrontmatter } from './create-reference.js'
import { type AliasIndex, aliasIndex, movedOwner, movedPin } from './reference-aliases.js'
import type { ReferenceWarning } from './reference-codes.js'
import { tryRead } from './reference-contribution.js'
import { parseDocument } from './reference-document.js'
import { ReferenceFailure } from './reference-error.js'
import { dataExtensions } from './reference-format.js'
import {
	isCustomizerTier,
	localReferencesDir,
	type ReferenceLayers,
	repoReferencesDir,
	userReferencesDir,
} from './reference-layers.js'
import {
	defaultLayoutFinding,
	type LegacyFinding,
	type LegacyForm,
	legacyRewrite,
	type QualifiedOverride,
	qualifiedOverrideFinding,
	qualifiedOverrides,
} from './reference-legacy.js'
import { defaultSuffix, metadataSuffix, parseReferenceName } from './reference-name.js'
import { hasNotice, noticeKey, referenceNotice } from './reference-notice.js'
import { projectFolders } from './reference-projects.js'
import { renameTable, renameTableFile } from './reference-renames.js'
import { readAddress } from './reference-stack.js'
import { linkRefusal, type WriteBound, writeBound } from './reference-write-location.js'
import { bareName, sourceFolder } from './reference-write-target.js'

/** Where a migrated file sits: a tier `migrate` reads by default, or a source folder it was given. */
export type MigrationTier = 'repo' | 'local' | 'user' | 'project' | 'plugin' | 'default'

/** One change of the plan (R121). */
export type MigrationRow = {
	/** The file as it is now. */
	path: string
	tier: MigrationTier
	/** A project section's folder, relative to the root, `/`-separated. */
	folder?: string
	/** The name the file answers now. */
	name: string
	form: LegacyForm | 'renamed' | 'notice-missing'
	/** The form as written, or the file's name for a rename. */
	from: string
	/** What it becomes; unset on a manual row. */
	to?: string
	/** Why `migrate` leaves the change to a person. */
	manual?: string
	/** For a rename: who declared it. */
	by?: string
}

export type MigrateOptions = {
	/** The repository root. Defaults to the root the layers were read from. */
	root?: string | undefined
	home: string
	/** Limit the run to the files of these names, a file under an older name of one included (R125). */
	names?: readonly string[] | undefined
	/** A plugin's source folder in the repository: only its `references/` is read (R123). */
	plugin?: string | undefined
	/** A skill's source folder in the repository: only its `references/` is read (R123). */
	default?: string | undefined
	/** Apply each change that is not manual; without it, nothing is written. */
	write?: boolean | undefined
}

export type MigrateResult = {
	rows: MigrationRow[]
	/** Set when `write` applied at least one change. */
	written: boolean
	/** Faults in what declares the renames, such as a malformed rename table (`rename-invalid`). */
	warnings: ReferenceWarning[]
}

type Place = { tier: MigrationTier; dir: string; folder?: string | undefined }

type Move = { moveFrom: string; moveTo: string }

/** One file a place holds, by the name it answers. `suffix` follows the name in the file's path. */
type Held = { name: string; path: string; suffix: string; kind: 'markdown' | 'data' | 'metadata'; folderForm: boolean }

/** What applying the plan does to one file. `prune` is a folder removed once the move leaves it empty. */
type Operation = {
	path: string
	content?: string
	moveFrom?: string
	moveTo?: string
	prune?: string
	/** The place it sits in, and the name it takes there: a rename moves the files of a name together. */
	place: Place
}

const dataSuffixes = dataExtensions.map(({ extension }) => extension)

function entries(dir: string): Dirent[] {
	try {
		return readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))
	} catch {
		return []
	}
}

function valid(name: string): boolean {
	return !parseReferenceName(name).invalid
}

/** The files a place holds for each name, in the forms its tier answers. */
function heldFiles(place: Place): Held[] {
	const held: Held[] = []
	const isDefault = place.tier === 'default'
	const own = isDefault ? defaultSuffix : ''
	for (const entry of entries(place.dir)) {
		const file = entry.name
		const path = join(place.dir, file)
		if (entry.isDirectory()) {
			if (!isDefault && valid(file) && tryRead(join(path, 'README.md')) !== undefined) {
				held.push({
					name: file,
					path: join(path, 'README.md'),
					suffix: '/README.md',
					kind: 'markdown',
					folderForm: true,
				})
			}
			continue
		}
		if (file === renameTableFile) continue
		const metadata = `${own}${metadataSuffix}.md`
		if (file.endsWith(metadata)) {
			const name = file.slice(0, -metadata.length)
			if (valid(name)) held.push({ name, path, suffix: metadata, kind: 'metadata', folderForm: false })
			continue
		}
		const markdown = `${own}.md`
		if (file.endsWith(markdown)) {
			const name = file.slice(0, -markdown.length)
			// A tier folder's `<name>.default.md` is not a contribution there (R51).
			if (valid(name)) held.push({ name, path, suffix: markdown, kind: 'markdown', folderForm: false })
			continue
		}
		const data = dataSuffixes.find((extension) => file.endsWith(`${own}${extension}`))
		if (data) {
			const name = file.slice(0, -`${own}${data}`.length)
			if (valid(name)) held.push({ name, path, suffix: `${own}${data}`, kind: 'data', folderForm: false })
		}
	}
	return held
}

/** The places a run reads (R123): a source folder alone, or the `repo`, `user`, and `local` tiers and every project section. */
function placesOf(layers: ReferenceLayers, root: string, options: MigrateOptions): Place[] {
	if (options.plugin !== undefined && options.default !== undefined) {
		throw new ReferenceFailure('options-conflict', 'pass one of --plugin and --default.')
	}
	if (options.plugin !== undefined) {
		return [{ tier: 'plugin', dir: join(sourceFolder(options.plugin, root, 'plugin'), 'references') }]
	}
	if (options.default !== undefined) {
		return [{ tier: 'default', dir: join(sourceFolder(options.default, root, 'skill'), 'references') }]
	}
	const local = localReferencesDir(root)
	const places: Place[] = [
		{ tier: 'repo', dir: repoReferencesDir(root) },
		{ tier: 'user', dir: userReferencesDir(options.home) },
		...(local === undefined ? [] : [{ tier: 'local' as const, dir: local }]),
		...projectFolders(root, layers.projects).folders.map(({ folder, dir }) => ({
			tier: 'project' as const,
			dir,
			folder,
		})),
	]
	// Folders that lead to one place are read once. A repository folder that only links to the person's
	// own, or to the local tier's, is left out, so that tier reads it.
	const where = (dir: string) => linkLocation(dir)?.real ?? resolve(dir)
	const own = new Set([userReferencesDir(options.home), ...(local === undefined ? [] : [local])].map(where))
	const seen = new Set<string>()
	return places.filter(({ tier, dir }) => {
		const key = where(dir)
		const borrowed =
			tier !== 'user' &&
			tier !== 'local' &&
			own.has(key) &&
			linkRefusal(dir, writeBound(tier, root, options.home), root)
		if (seen.has(key) || borrowed) return false
		seen.add(key)
		return true
	})
}

/** The new names an older name takes: from each plugin's rename table, and from each owner's `aliases` (R124). */
function renameSources(layers: ReferenceLayers) {
	const table = renameTable(layers)
	const aliases = aliasIndex(layers)
	return (name: string): { to: string; by: string }[] => {
		// A name a plugin or a default still holds as its own is not renamed (R98).
		if (aliases.owned.has(name)) return []
		const found = new Map<string, Set<string>>()
		const add = (to: string, by: string) => found.set(to, (found.get(to) ?? new Set()).add(by))
		for (const entry of table.byOld.get(name) ?? []) add(entry.to, `plugin ${entry.plugin}'s ${renameTableFile}`)
		for (const owner of aliases.byAlias.get(name) ?? []) {
			add(
				owner.name,
				`the aliases of ${owner.tier === 'plugin' ? `plugin ${owner.plugin}` : `the default of ${owner.skill}`}`,
			)
		}
		return [...found].map(([to, by]) => ({ to, by: [...by].join(' and ') }))
	}
}

/** Whether a folder holds any file answering `name` in its tier (R60's forms). */
function holdsName(place: Place, name: string): boolean {
	const own = place.tier === 'default' ? defaultSuffix : ''
	return [
		`${name}${own}.md`,
		...(place.tier === 'default' ? [] : [join(name, 'README.md')]),
		...dataSuffixes.map((extension) => `${name}${own}${extension}`),
		`${name}${own}${metadataSuffix}.md`,
	].some((file) => existsSync(join(place.dir, file)))
}

/**
 * Finds every file in a legacy form (K37), or under a name a plugin renamed, and returns the plan
 * (R121). With `write`, it applies each change that is not manual. It reads the `repo`,
 * `user`, and `local` tiers, and every project section below the root, or only a plugin's or a skill's source
 * folder in the repository (R123), and never changes a managed folder or an installed copy.
 */
export function migrateReferences(layers: ReferenceLayers, options: MigrateOptions): MigrateResult {
	const root = resolve(options.root ?? layers.root ?? process.cwd())
	const names = options.names?.length ? new Set(options.names.map((name) => bareName(name).name)) : undefined
	const places = placesOf(layers, root, options)
	const targetsOf = renameSources(layers)
	const aliases = aliasIndex(layers)
	const installed = new Set(
		layers.layers.flatMap(({ tier, plugin, skipped }) => (tier === 'plugin' && plugin && !skipped ? [plugin] : [])),
	)
	/** Each place with the files the run takes from it: all, or those of the names given. */
	const scoped = places.map((place) => {
		const renames = isCustomizerTier(place.tier) || place.tier === 'project'
		const held = heldFiles(place)
		if (place.tier === 'default') held.push(...oldDefaults(place, names, held))
		const taken = held.flatMap((file) => {
			const targets = renames ? targetsOf(file.name) : []
			if (names && !names.has(file.name) && !targets.some(({ to }) => names.has(to))) return []
			return [{ file, targets, move: moveOf(place, file, targets) }]
		})
		return { place, renames, bound: writeBound(place.tier, root, options.home), taken }
	})
	const nameKey = (place: Place, name: string) => join(place.dir, name)

	/** The names whose files stay where they are, by place, with why: a link, or a folder in the way. */
	const blocked = new Map<string, string>()
	for (const { place, bound, taken } of scoped) {
		for (const { file, move } of taken) {
			if (!move) continue
			let refusal = firstRefusal([file.path, move.moveFrom, move.moveTo], bound, root)
			// A new name that answers already gets the row that says to merge the two.
			if (file.folderForm && !holdsName(place, basename(move.moveTo))) refusal ??= folderInTheWay(move.moveTo)
			if (refusal !== undefined) blocked.set(nameKey(place, file.name), refusal)
		}
	}

	/** The rows and changes of a run that leaves the blocked names where they are. */
	const plan = () => {
		const rows: MigrationRow[] = []
		const operations: Operation[] = []
		for (const { place, renames, bound, taken } of scoped) {
			const where = place.folder === undefined ? {} : { folder: place.folder }
			/** The new names this run gives files in the folder, each with the name the file had. */
			const claimed = new Map<string, string>()
			for (const { file, targets, move } of taken) {
				const base = { path: file.path, tier: place.tier, ...where, name: file.name }
				const operation: Operation = { path: file.path, place }
				const refusal = blocked.get(nameKey(place, file.name))
				if (file.kind === 'markdown' || file.kind === 'metadata') {
					const raw = tryRead(file.path) ?? ''
					const { metadata, body } = parseDocument(raw, () => {})
					const keys: Record<string, unknown> = {}
					if (file.kind === 'markdown') {
						const legacy = legacyRewrite(
							metadata,
							body,
							place.tier === 'project' ? 'project' : 'contribution',
							file.name,
						)
						for (const finding of legacy.findings) rows.push(rowOf(base, finding))
						Object.assign(keys, legacy.keys)
					}
					if (isCustomizerTier(place.tier)) {
						const written = 'extends' in keys ? keys['extends'] : metadata['extends']
						const moved = movedRow(written, file.name, aliases, base)
						if (moved) {
							rows.push(moved.row)
							if (moved.extends !== undefined) keys['extends'] = moved.extends
						}
					}
					// A file of a tier carries the notice (#589); a project section states only what differs, so it holds none.
					if (place.tier !== 'project' && !hasNotice(metadata)) {
						keys[noticeKey] = referenceNotice(file.name)
						rows.push({
							...base,
							form: 'notice-missing',
							from: 'no `notice` in the frontmatter',
							to: 'adds the `notice` that says the file is one tier of the reference',
						})
					}
					if (Object.keys(keys).length) operation.content = editFrontmatter(raw, keys)
				}
				if (file.suffix === '.md' && place.tier === 'default') {
					// A default in the old layout: `references/<name>.md` becomes `<name>.default.md` (R122).
					const finding = defaultLayoutFinding(file.name)
					const { to: _, ...kept } = finding
					if (refusal !== undefined) rows.push(rowOf(base, { ...kept, manual: leftAlone(refusal) }))
					else if (!move) {
						rows.push(
							rowOf(base, {
								...kept,
								manual: `${file.name}${defaultSuffix}.md is there too and answers the name; the old file is not read, so delete it by hand once nothing in it is needed`,
							}),
						)
					} else {
						rows.push(rowOf(base, finding))
						Object.assign(operation, move)
					}
				}
				if (targets.length) renameRow(place, file, targets, refusal, claimed, base, rows, operation)
				if (operation.content !== undefined || operation.moveTo !== undefined) operations.push(operation)
			}
			if (renames) {
				for (const found of qualifiedOverrides(place.dir)) {
					if (names && !names.has(found.name)) continue
					const base = { path: found.path, tier: place.tier, ...where, name: found.name }
					const to = join(place.dir, `${found.name}.md`)
					const refusal = firstRefusal([found.path, to], bound, root)
					const operation = qualifiedRow(place, found, refusal, installed, claimed, base, rows)
					if (operation) operations.push(operation)
				}
			}
		}
		return { rows, operations }
	}

	// A file that leads to one the plan moves would be left leading nowhere, and writing through it would
	// bring the old file back. Its name stays, which changes what the plan moves, so plan again until no
	// more names do.
	let { rows, operations } = plan()
	let moved = movedEntries(operations)
	for (;;) {
		const before = blocked.size
		for (const { place, taken } of scoped) {
			for (const { file, move } of taken) {
				const key = nameKey(place, file.name)
				if (!move || blocked.has(key) || !leadsToMoved(file.path, move.moveFrom, moved)) continue
				blocked.set(key, renamedTarget(file.path))
			}
		}
		if (blocked.size === before) break
		;({ rows, operations } = plan())
		moved = movedEntries(operations)
	}

	// Every change of the plan is judged before any is written.
	const refused = new Map<string, string>()
	for (const { path, content, moveFrom, place } of operations) {
		if (content === undefined) continue
		const refusal =
			linkRefusal(path, writeBound(place.tier, root, options.home), root) ??
			(leadsToMoved(path, moveFrom, moved) ? renamedTarget(path) : undefined)
		if (refusal !== undefined) refused.set(path, refusal)
	}
	for (const [index, row] of rows.entries()) {
		const refusal = refused.get(row.path)
		if (refusal === undefined || row.manual !== undefined) continue
		const { to: _, ...kept } = row
		rows[index] = { ...kept, manual: leftAlone(refusal) }
	}
	let written = false
	if (options.write) {
		for (const operation of operations.filter(({ path }) => !refused.has(path))) {
			if (operation.content !== undefined) writeFileSync(operation.path, operation.content)
			if (operation.moveFrom !== undefined && operation.moveTo !== undefined) {
				// Windows renames no folder onto another, even an empty one.
				if (isEmptyFolder(operation.moveTo)) rmdirSync(operation.moveTo)
				renameSync(operation.moveFrom, operation.moveTo)
			}
			if (operation.prune !== undefined) pruneEmpty(operation.prune)
			written = true
		}
	}
	return { rows, written, warnings: [...renameTable(layers).warnings] }
}

/** Why links keep a change off the first of the paths they do, if any. */
function firstRefusal(paths: readonly string[], bound: WriteBound, root: string): string | undefined {
	for (const path of paths) {
		const refusal = linkRefusal(path, bound, root)
		if (refusal !== undefined) return refusal
	}
	return undefined
}

function isEmptyFolder(path: string): boolean {
	try {
		return lstatSync(path).isDirectory() && !readdirSync(path).length
	} catch {
		return false
	}
}

/** Why a folder cannot be renamed to `path`: something other than an empty folder is there. */
function folderInTheWay(path: string): string | undefined {
	const there = lstatSync(path, { throwIfNoEntry: false })
	if (!there || isEmptyFolder(path)) return undefined
	return there.isDirectory()
		? `${path} is a folder that already holds files.`
		: `${path} is already there and is not a folder.`
}

/** A file, folder, or link itself, the links on the way to it followed: what a rename moves. */
function entryOf(path: string): string {
	return join(linkLocation(dirname(path))?.real ?? dirname(path), basename(path))
}

function movedEntries(operations: readonly Operation[]): string[] {
	return operations.flatMap(({ moveFrom }) => (moveFrom === undefined ? [] : [entryOf(moveFrom)]))
}

/** Whether `path` leads, through a link, to an entry the plan moves other than its own. */
function leadsToMoved(path: string, moveFrom: string | undefined, moved: readonly string[]): boolean {
	const location = linkLocation(path)
	if (!location?.followed.length) return false
	const own = entryOf(moveFrom ?? path)
	const passes = [...location.followed, location.real]
	return moved.some((entry) => entry !== own && passes.some((at) => within(entry, at)))
}

function renamedTarget(path: string): string {
	return `${path} is a link to a file this run renames.`
}

function rowOf(base: Omit<MigrationRow, 'form' | 'from'>, finding: LegacyFinding): MigrationRow {
	const row: MigrationRow = { ...base, form: finding.form, from: finding.from }
	// A form version 1 never read says so on its row, and what applying it turns on.
	const note = finding.note === undefined ? '' : `; ${finding.reads}, and ${finding.note}`
	if (finding.to !== undefined) row.to = `${finding.to}${note}`
	if (finding.manual !== undefined) row.manual = `${finding.manual}${note}`
	return row
}

/**
 * A skill's defaults in the old layout, `references/<name>.md`, for the names given (UC22.7): the
 * folder's other files may be the skill's own documents, so no name given recognizes none.
 */
function oldDefaults(place: Place, names: ReadonlySet<string> | undefined, held: readonly Held[]): Held[] {
	if (!names) return []
	return [...names].flatMap((name) => {
		const path = join(place.dir, `${name}.md`)
		if (tryRead(path) === undefined || held.some((file) => file.path === path)) return []
		return [{ name, path, suffix: '.md', kind: 'markdown' as const, folderForm: false }]
	})
}

/** The rename row of a file under an older name (R124), and the move that applies it. */
function renameRow(
	place: Place,
	file: Held,
	targets: readonly { to: string; by: string }[],
	refusal: string | undefined,
	claimed: Map<string, string>,
	base: Omit<MigrationRow, 'form' | 'from'>,
	rows: MigrationRow[],
	operation: Operation,
): void {
	const from = file.folderForm ? `${file.name}/` : `${file.name}${file.suffix}`
	const row: MigrationRow = { ...base, form: 'renamed', from, by: targets.map(({ by }) => by).join('; ') }
	if (targets.length > 1) {
		rows.push({
			...row,
			manual: `it is renamed differently: ${targets.map(({ to, by }) => `"${to}" by ${by}`).join(', ')}; rename it by hand to the one that applies`,
		})
		return
	}
	const { to } = targets[0] as { to: string }
	if (refusal !== undefined) {
		rows.push({ ...row, manual: leftAlone(refusal) })
		return
	}
	// A metadata file moves with its data file; only one older name claims the new name.
	const companion = file.kind === 'metadata' || file.kind === 'data'
	const claimer = claimed.get(to)
	if (claimer === undefined ? holdsName(place, to) : claimer !== file.name || !companion) {
		rows.push({
			...row,
			manual: `"${to}" already has a file in that folder; merge the two by hand, then delete this one`,
		})
		return
	}
	claimed.set(to, file.name)
	const into = file.folderForm ? `${to}/` : `${to}${file.suffix}`
	rows.push({ ...row, to: into })
	Object.assign(operation, movePaths(place, file, to))
}

/** What renaming a file to `to` moves, and where. */
function movePaths(place: Place, file: Held, to: string): Move {
	return {
		moveFrom: file.folderForm ? dirname(file.path) : file.path,
		moveTo: join(place.dir, file.folderForm ? to : `${to}${file.suffix}`),
	}
}

/** The move the plan has for a file: its one new name, or a default's old layout (R122). */
function moveOf(place: Place, file: Held, targets: readonly { to: string }[]): Move | undefined {
	if (place.tier === 'default') {
		const moveTo = join(place.dir, `${file.name}${defaultSuffix}.md`)
		return file.suffix === '.md' && !existsSync(moveTo) ? { moveFrom: file.path, moveTo } : undefined
	}
	const [target, ...others] = targets
	return target && !others.length ? movePaths(place, file, target.to) : undefined
}

function leftAlone(refusal: string): string {
	return `${refusal} migrate leaves it as it is; change it by hand.`
}

function pruneEmpty(dir: string): void {
	try {
		if (!readdirSync(dir).length) rmdirSync(dir)
	} catch {
		// A folder that cannot be read or removed is left as it is.
	}
}

/**
 * The row of a qualified-name override (K37), and the move that applies it: `<plugin>/<name>.md`
 * becomes `<name>.md` beside the subfolder, extending the plugin. It is manual in a project folder,
 * for a plugin the plugin tier does not hold, beside a file that already answers the name, and for a
 * file that writes its own `extends` or `overrides`.
 */
function qualifiedRow(
	place: Place,
	found: QualifiedOverride,
	refusal: string | undefined,
	installed: ReadonlySet<string>,
	claimed: Map<string, string>,
	base: Omit<MigrationRow, 'form' | 'from'>,
	rows: MigrationRow[],
): Operation | undefined {
	const { plugin, name } = found
	const finding = qualifiedOverrideFinding(found, place.tier === 'project' ? 'project' : 'contribution')
	const { to, ...kept } = finding
	const manual = (why: string) => {
		rows.push(rowOf(base, { ...kept, manual: why }))
		return undefined
	}
	if (to === undefined) return manual(finding.manual as string)
	if (!installed.has(plugin)) {
		return manual(
			`plugin ${plugin} is not installed; it would become ${to}, extending a plugin that is not there: install ${plugin} and run migrate again, or delete this file`,
		)
	}
	if (holdsName(place, name) || claimed.has(name)) {
		return manual(
			`"${name}" already has a file in that folder; move this file's sections into it and add ${plugin} to its extends, then delete this one`,
		)
	}
	if (refusal !== undefined) return manual(leftAlone(refusal))
	const raw = tryRead(found.path) ?? ''
	const { metadata, body } = parseDocument(raw, () => {})
	const own = ['extends', 'overrides'].find((key) => key in metadata)
	if (own !== undefined) {
		return manual(`it also writes \`${own}\`; move it to ${name}.md by hand, with an extends that names ${plugin}`)
	}
	claimed.set(name, name)
	rows.push(rowOf(base, finding))
	const { findings, keys } = legacyRewrite(metadata, body, 'contribution', name)
	for (const other of findings) rows.push(rowOf(base, other))
	return {
		path: found.path,
		place,
		content: editFrontmatter(raw, { ...keys, extends: [plugin] }),
		moveFrom: found.path,
		moveTo: join(place.dir, `${name}.md`),
		prune: dirname(found.path),
	}
}

/** One step of an `extends` that names a plugin a name moved from (R155), and what it becomes. */
type StepMove = { from: string; to?: string; manual?: string; by: string }

/**
 * Where a written step address now points, when its plugin holds no such name and another plugin or
 * a default lists it as a qualified alias (R154). A bare step takes `inner`, the name its file answers.
 */
function moveStep(address: string, inner: string, aliases: AliasIndex): StepMove | undefined {
	const read = readAddress(address)
	if (!read || read.target === 'default') return undefined
	const name = read.name ?? inner
	const owner = movedOwner(read.target, name, aliases)
	if (!owner) return undefined
	const by =
		owner.plugin === undefined
			? `the aliases of the default of ${owner.skill}`
			: `the aliases of plugin ${owner.plugin}`
	if (read.name === undefined && owner.name === name) return { from: address, to: owner.plugin ?? 'default', by }
	if (read.name !== undefined && owner.plugin !== undefined) return { from: address, to: movedPin(owner), by }
	return {
		from: address,
		by,
		manual: `"${read.target}/${name}" moved to "${movedPin(owner)}" under another name; file it under "${owner.name}" with an extends that names ${owner.plugin ?? 'default'}, by hand`,
	}
}

/** `extends` as written, with each step that names a moved name rewritten (R155); `moves` collects each. */
function rewriteExtends(value: unknown, inner: string, aliases: AliasIndex, moves: StepMove[]): unknown {
	if (typeof value === 'string') {
		const move = moveStep(value, inner, aliases)
		if (!move) return value
		moves.push(move)
		return move.to ?? value
	}
	if (Array.isArray(value)) return value.map((item) => rewriteExtends(item, inner, aliases, moves))
	if (!isRecord(value) || Object.keys(value).length !== 1) return value
	const [address, keys] = Object.entries(value)[0] as [string, unknown]
	const move = moveStep(address, inner, aliases)
	if (move) moves.push(move)
	const read = readAddress(address)
	let rewritten = keys
	if (isRecord(keys) && keys['extends'] !== undefined) {
		rewritten = { ...keys, extends: rewriteExtends(keys['extends'], read?.name ?? inner, aliases, moves) }
	}
	return { [move?.to ?? address]: rewritten }
}

/**
 * The row of a `repo`, `local`, or `user` file whose `extends` names a plugin for a name that moved to another
 * plugin (R155), and the `extends` it becomes; `undefined` when no step names one. When a step moved
 * under another name, the row is manual and `extends` is left as written.
 */
function movedRow(
	written: unknown,
	name: string,
	aliases: AliasIndex,
	base: Omit<MigrationRow, 'form' | 'from'>,
): { row: MigrationRow; extends?: unknown } | undefined {
	if (written === undefined || !aliases.moved.size) return undefined
	const moves: StepMove[] = []
	const rewritten = rewriteExtends(written, name, aliases, moves)
	if (!moves.length) return undefined
	const from = `extends: ${moves.map((move) => move.from).join(', ')}`
	const by = [...new Set(moves.map((move) => move.by))].join('; ')
	const manual = moves.find((move) => move.manual !== undefined)
	if (manual) return { row: { ...base, form: 'renamed', from, by, manual: manual.manual as string } }
	const to = `extends: ${moves.map((move) => move.to).join(', ')}`
	return { row: { ...base, form: 'renamed', from, to, by }, extends: rewritten }
}
