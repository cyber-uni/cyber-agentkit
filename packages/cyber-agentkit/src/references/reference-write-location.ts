import { linkLocation } from '../assets/link-location.js'
import { isHome, projectLocation } from '../assets/project-location.js'
import { ReferenceFailure } from './reference-error.js'
import type { WriteScope } from './reference-write-target.js'

/** Whose files a write changes: the repository's, which its links may not leave, or the person's own. */
export type WriteBound = 'project' | 'user'

/**
 * The user tier is the person's own, and so is the repo tier when the home folder is the project folder,
 * since the two are then one folder.
 */
export function writeBound(scope: WriteScope, root: string, home: string): WriteBound {
	return scope === 'user' || (scope === 'repo' && isHome(root, home)) ? 'user' : 'project'
}

/**
 * Why links keep a write, rename, or delete off `path`, as the asset commands judge it, or because a
 * link on the way names nothing; `undefined` when they do not.
 */
export function linkRefusal(path: string, bound: WriteBound, root: string): string | undefined {
	const location = bound === 'user' ? (linkLocation(path) ?? 'loops') : projectLocation(path, root)
	if (location === 'loops') return `${path} is on links that loop.`
	if (location === 'outside') return `${path} leads out of the repository through a link.`
	if (location === 'tool-folder') return `${path} leads into a .git or node_modules folder through a link.`
	const { dangling } = location
	return dangling === undefined ? undefined : `${dangling} is a link to something that does not exist.`
}

/** Refuses with `link-refused` when links keep a change off any of the paths (`linkRefusal`). */
export function guardLinks(paths: readonly string[], bound: WriteBound, root: string): void {
	for (const path of paths) {
		const refusal = linkRefusal(path, bound, root)
		if (refusal !== undefined) {
			throw new ReferenceFailure('link-refused', `${refusal} Nothing is changed.`, { details: { path } })
		}
	}
}
