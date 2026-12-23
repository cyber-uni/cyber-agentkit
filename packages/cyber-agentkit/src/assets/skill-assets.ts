import { existsSync, lstatSync, mkdirSync, readdirSync, readFileSync, rmdirSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join, relative, resolve, sep } from 'node:path'
import { insideRepository } from '../references/reference-write.js'
import { skillName } from '../skills/skill-folder.js'
import { isBinaryAsset } from './asset-name.js'
import { holds, type LinkLocation, linkLocation, within } from './link-location.js'
import { intoToolFolder, isHome, projectLocation, repositoryLocation } from './project-location.js'

/** A refusal. `usage` marks a wrong invocation (exit 2) rather than a refusal (exit 1). */
export class AssetError extends Error {
	readonly code: string
	readonly usage: boolean
	constructor(code: string, message: string, usage = false) {
		super(message)
		this.code = code
		this.usage = usage
	}
}

export type AssetEntry = { path: string; bytes: number }

/** The skill's `assets/` folder, for a skill folder that holds a `SKILL.md`. */
function assetsDir(skill: string, root: string, write: boolean): string {
	const folder = resolve(skill)
	if (skillName(folder) === undefined) {
		throw new AssetError('folder-invalid', `${folder} holds no SKILL.md, so it is not a skill folder.`)
	}
	if (write && !insideRepository(folder, root)) {
		throw new AssetError(
			'folder-invalid',
			`${folder} is outside the repository, such as an installed copy; write to the skill's source instead.`,
		)
	}
	return join(folder, 'assets')
}

/** An asset path: relative, `/`-separated, with no `..` or empty part. */
function assetFile(dir: string, path: string): string {
	const parts = path.split('/')
	if (
		!path ||
		path.includes('\\') ||
		path.startsWith('/') ||
		parts.some((part) => part === '' || part === '.' || part === '..')
	) {
		throw new AssetError(
			'path-invalid',
			`"${path}" is not an asset path. Use a relative path inside assets/, with "/" separators and no "..".`,
			true,
		)
	}
	return join(dir, ...parts)
}

function leaves(message: string): AssetError {
	return new AssetError('path-invalid', message, true)
}

/**
 * Refuses a by-path write that links lead into a `.git` or `node_modules` folder. Links are counted at
 * `assets/` and below, from where the skill folder really is, so a bridge to the skill folder is not one of
 * them; a link that leads the skill folder itself into such a folder still refuses it.
 */
function guardTools(dir: string, file: string, root: string, path: string): void {
	const skill = linkLocation(dirname(dir))
	const target = skill && linkLocation(join(skill.real, relative(dirname(dir), file)))
	const repository = repositoryLocation(root)
	if (
		!skill ||
		!target ||
		!repository ||
		intoToolFolder(skill, repository.real) ||
		intoToolFolder(target, repository.real)
	) {
		throw leaves(`"${path}" leads into a .git or node_modules folder through a link; nothing is written there.`)
	}
}

/** Refuses a path whose real location, a dangling link's target included, is outside `assets/`. */
function guard(dir: string, file: string, path: string): void {
	const base = linkLocation(dir)
	const target = linkLocation(file)
	if (!base || !target || !within(base.real, target.real)) {
		throw leaves(`"${path}" leaves the assets/ folder through a link.`)
	}
}

/** Refuses a write when links lead `assets/` itself out of the repository, or into an installed copy. */
function guardFolder(dir: string, root: string): void {
	const base = linkLocation(dir)
	const repository = repositoryLocation(root)
	if (!base || !repository || !insideRepository(base.real, repository.real)) {
		throw leaves(`${dir} leads out of the repository through a link; nothing is written there.`)
	}
}

/**
 * Where a write to a file of a tier's `assets/` folder lands. A project one must land inside the repository
 * root, and not be led into a `.git` or `node_modules` folder; a user one, the project one of the home folder
 * included, is followed wherever the person linked it.
 */
export function tierFileLocation(path: string, scope: 'project' | 'user', root: string, home: string): LinkLocation {
	const own = scope === 'user' || isHome(root, home)
	const location = own ? (linkLocation(path) ?? 'loops') : projectLocation(path, root)
	if (location === 'loops') throw leaves(`${path} is on links that loop.`)
	if (location === 'outside') throw leaves(`${path} leads out of the repository through a link.`)
	if (location === 'tool-folder') throw leaves(`${path} leads into a .git or node_modules folder through a link.`)
	return location
}

export function listAssets(skill: string, root: string): AssetEntry[] {
	const dir = assetsDir(skill, root, false)
	const entries: AssetEntry[] = []
	const walk = (folder: string, prefix: string) => {
		let items: import('node:fs').Dirent[]
		try {
			items = readdirSync(folder, { withFileTypes: true })
		} catch {
			return
		}
		for (const item of items) {
			const full = join(folder, item.name)
			const stat = lstatSync(full)
			if (stat.isSymbolicLink()) continue
			if (stat.isDirectory()) walk(full, `${prefix}${item.name}/`)
			else if (stat.isFile()) entries.push({ path: `${prefix}${item.name}`, bytes: stat.size })
		}
	}
	walk(dir, '')
	return entries.sort((a, b) => a.path.localeCompare(b.path))
}

export function showAsset(skill: string, root: string, path: string): string {
	const dir = assetsDir(skill, root, false)
	const file = assetFile(dir, path)
	guard(dir, file, path)
	if (!existsSync(file) || !lstatSync(file).isFile()) {
		throw new AssetError('no-file', `${path} does not exist in assets/.`)
	}
	const bytes = readFileSync(file)
	if (isBinaryAsset(bytes)) {
		throw new AssetError(
			'binary',
			`${path} is binary (${bytes.length} bytes); point to it by path instead of showing it.`,
		)
	}
	return bytes.toString('utf8')
}

export function writeAsset(
	mode: 'create' | 'update',
	skill: string,
	root: string,
	path: string,
	content: string | Uint8Array,
): string {
	const dir = assetsDir(skill, root, true)
	const file = assetFile(dir, path)
	guardFolder(dir, root)
	guard(dir, file, path)
	guardTools(dir, file, root, path)
	// A link counts for create, so it never writes through one.
	const exists = mode === 'create' ? holds(file) : existsSync(file)
	if (mode === 'create' && exists) {
		throw new AssetError('exists', `${path} already exists in assets/; use update to replace it.`)
	}
	if (mode === 'update' && !exists) {
		throw new AssetError('no-file', `${path} does not exist in assets/; use create to add it.`)
	}
	const dangling = mode === 'create' ? linkLocation(file)?.dangling : undefined
	if (dangling) {
		throw leaves(`${dangling} is a link to a folder that does not exist; create the folder, or delete the link.`)
	}
	mkdirSync(dirname(file), { recursive: true })
	// Exclusive for a new file, so a link put there since the check is not followed.
	writeFileSync(file, content, mode === 'create' ? { flag: 'wx' } : {})
	return file
}

export function deleteAsset(skill: string, root: string, path: string): string {
	const dir = assetsDir(skill, root, true)
	const file = assetFile(dir, path)
	guardFolder(dir, root)
	guard(dir, file, path)
	guardTools(dir, file, root, path)
	if (!existsSync(file) || !lstatSync(file).isFile()) {
		throw new AssetError('no-file', `${path} does not exist in assets/.`)
	}
	rmSync(file)
	for (let folder = dirname(file); folder !== dir && folder.startsWith(dir + sep); folder = dirname(folder)) {
		try {
			rmdirSync(folder)
		} catch {
			break
		}
	}
	return file
}
