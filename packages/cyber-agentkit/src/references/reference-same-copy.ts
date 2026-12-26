import { createHash } from 'node:crypto'
import { lstatSync, readdirSync, readFileSync, readlinkSync, realpathSync, statSync } from 'node:fs'
import { dirname, join, relative, resolve, sep } from 'node:path'
import type { Contribution } from './reference-contribution.js'

/** Past this many files a folder is not compared, and counts as different. */
const fileLimit = 5000

const inside = (root: string, path: string) => path === root || path.startsWith(`${root}${sep}`)

/**
 * A digest of every file under a plugin's folder, or `undefined` where the folder cannot be compared: a link
 * that leaves it, a file that cannot be read, or too many files. `.git` is left out.
 */
function fingerprint(root: string): string | undefined {
	const hash = createHash('sha256')
	let files = 0
	const walk = (folder: string): boolean => {
		for (const name of readdirSync(folder).sort()) {
			if (name === '.git') continue
			const path = join(folder, name)
			const stats = lstatSync(path)
			if (++files > fileLimit) return false
			const entry = relative(root, path)
			if (stats.isSymbolicLink()) {
				// A link inside the folder is compared by where it points; its target is walked on its own.
				const target = realpathSync(path)
				if (!inside(root, target)) return false
				hash.update(JSON.stringify(['link', entry, relative(root, target), readlinkSync(path).startsWith(sep)]))
			} else if (stats.isDirectory()) {
				hash.update(JSON.stringify(['folder', entry]))
				if (!walk(path)) return false
			} else if (statSync(path).isFile()) {
				const content = createHash('sha256').update(readFileSync(path)).digest('hex')
				hash.update(JSON.stringify(['file', entry, content]))
			} else return false
		}
		return true
	}
	try {
		return walk(root) ? hash.digest('hex') : undefined
	} catch {
		return undefined
	}
}

/**
 * Whether the script a contribution names would run the same code from either of two plugins' `references/`
 * folders. What a script imports is not followed, so the whole plugin folders must be the same, and the
 * script must be inside its own.
 */
export function runsTheSame({ metadata, path }: Contribution, one: string, other: string): boolean {
	const script = metadata['check-script']
	if (typeof script !== 'string' || !script.trim()) return true
	try {
		const root = realpathSync(dirname(one))
		const otherRoot = realpathSync(dirname(other))
		if (root === otherRoot) return true
		if (!inside(root, realpathSync(resolve(dirname(path), script.trim())))) return false
		const digest = fingerprint(root)
		return digest !== undefined && digest === fingerprint(otherRoot)
	} catch {
		return false
	}
}
