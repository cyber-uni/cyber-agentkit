import { realpathSync } from 'node:fs'
import { isAbsolute, relative, resolve, sep } from 'node:path'

/**
 * Whose skill a check reads: `own`, a skill of the repository being worked on, which its author can change to meet
 * every convention `/skill` writes; or `theirs`, someone else's skill being vetted, which the reader cannot change. A
 * check grades a missing piece the toolkit only needs for its own workflow lower on a skill that is `theirs` (#559).
 */
export type SkillOwner = 'own' | 'theirs'

export const skillOwners: readonly SkillOwner[] = ['own', 'theirs']

function real(path: string): string {
	try {
		return realpathSync(path)
	} catch {
		return resolve(path)
	}
}

/**
 * A skill is the repository's `own` when its folder is inside the repository root, following links, and not inside a
 * `node_modules` folder there; otherwise, such as a skill installed from a plugin or checked out elsewhere, it is
 * `theirs`.
 */
export function skillOwner(root: string, folder: string): SkillOwner {
	const path = relative(real(root), real(folder))
	if (path.startsWith('..') || isAbsolute(path)) return 'theirs'
	return path.split(sep).includes('node_modules') ? 'theirs' : 'own'
}
