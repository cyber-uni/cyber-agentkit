import { existsSync } from 'node:fs'
import { dirname, join, relative, sep } from 'node:path'
import { projectChain } from './asset-layers.js'
import { type LinkLocation, linkLocation, within } from './link-location.js'

/** Folders a tool owns: writing into one through a link could change what the tool runs. */
const toolFolders = ['.git', 'node_modules']

/**
 * True when links lead the location into a `.git` or `node_modules` folder, in any case of letters: once a
 * link in the repository was followed, one at any depth below the repository, or the repository's own,
 * wherever that folder itself leads. A link that only leads to the repository does not count.
 */
export function intoToolFolder({ real, followed }: LinkLocation, repository: string): boolean {
	if (!followed.some((link) => within(repository, link))) return false
	const parts = relative(repository, real).toLowerCase().split(sep)
	return toolFolders.some((name) => {
		const own = linkLocation(join(repository, name))?.real
		return parts.includes(name) || (own !== undefined && within(own.toLowerCase(), real.toLowerCase()))
	})
}

/**
 * The repository of the link checks: the nearest folder at or above `root`, its own links followed, that holds
 * `.git`, so a workspace root nested below it does not count as one. With none, the root the project tier stops at.
 */
export function repositoryLocation(root: string): LinkLocation | undefined {
	const start = linkLocation(root)
	if (!start) return undefined
	return linkLocation(gitFolder(start.real) ?? (projectChain(start.real).at(-1) as string))
}

/** The nearest folder at or above `folder`, a real path, that holds `.git`. */
export function gitFolder(folder: string): string | undefined {
	for (let at = folder; ; at = dirname(at)) {
		if (existsSync(join(at, '.git'))) return at
		if (at === dirname(at)) return undefined
	}
}

/** True when the working folder is the home folder, where the project `assets/` folder is the user's own. */
export function isHome(root: string, home: string): boolean {
	const folder = linkLocation(root)
	return folder !== undefined && folder.real === linkLocation(home)?.real
}

/**
 * Where a write to a project file lands, or why it may not: its links loop, or lead it out of the
 * repository, or into a `.git` or `node_modules` folder. The home folder is no exception here.
 */
export function projectLocation(path: string, root: string): LinkLocation | 'loops' | 'outside' | 'tool-folder' {
	const location = linkLocation(path)
	if (!location) return 'loops'
	const repository = repositoryLocation(root)
	if (!repository || !within(repository.real, location.real)) return 'outside'
	return intoToolFolder(location, repository.real) ? 'tool-folder' : location
}
