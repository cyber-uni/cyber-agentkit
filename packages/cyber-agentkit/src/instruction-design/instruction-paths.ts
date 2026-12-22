import { type Dirent, readdirSync, statSync } from 'node:fs'
import { join, posix, resolve } from 'node:path'
import { lsFiles } from '../git-listing/ls-files.js'

/** A file the given paths name: where it is, and how it is shown, which is the path as given or under a folder as given. */
export type FoundInstructionPath = { path: string; file: string }

/** A path that names no file to read: nothing is there, or it cannot be read. */
export type MissingInstructionPath = { file: string; status: 'not-found' | 'unreadable'; reason: string }

/** A `.md` file found under a folder, or a folder that could not be read, shown as the paths were given. */
type Walked = { path: string; file: string } | { file: string; reason: string }

/**
 * The `.md` files under a folder in name order, hidden folders and `node_modules` left out (R21), and inside a git repository the files git ignores (R34). A folder that cannot
 * be read is one entry of its own, so its siblings are still found (R24).
 */
function markdownFiles(folder: string, shown: string, kept?: GitKept, rel = ''): Walked[] {
	let entries: Dirent[]
	try {
		entries = readdirSync(folder, { withFileTypes: true }).sort((a, b) =>
			a.name < b.name ? -1 : a.name > b.name ? 1 : 0,
		)
	} catch (error) {
		return [{ file: shown, reason: (error as Error).message }]
	}
	return entries.flatMap((entry) => {
		const path = join(folder, entry.name)
		const file = join(shown, entry.name)
		if (entry.isDirectory())
			return entry.name.startsWith('.') ||
				entry.name === 'node_modules' ||
				kept?.ignoredFolders.has(`${posix.join(rel, entry.name)}/`)
				? []
				: markdownFiles(path, file, kept, posix.join(rel, entry.name))
		return entry.isFile() && entry.name.endsWith('.md') && (!kept || kept.files.has(posix.join(rel, entry.name)))
			? [{ path, file }]
			: []
	})
}

/** What git says of the files below a folder: the ones it keeps, and the untracked folders it ignores whole, as `dir/` relative paths. */
type GitKept = { files: ReadonlySet<string>; ignoredFolders: ReadonlySet<string> }

/**
 * The files below `folder` git tracks, or would track because no ignore file git reads ignores them, as paths relative
 * to the folder (R34): `git ls-files --cached --others --exclude-standard`. A tracked file that matches an ignore
 * pattern is listed, as git treats it. Also the folders git ignores whole (`-coi --directory`), which the walk does not enter, so
 * one it cannot read does not fail the run (R34). `undefined` outside a git repository or where git cannot answer, so the walk
 * keeps every file.
 */
function gitKeptFiles(folder: string): GitKept | undefined {
	try {
		return {
			files: new Set(lsFiles(folder, '--cached', '--others')),
			ignoredFolders: new Set(lsFiles(folder, '-coi', '--directory').filter((path) => path.endsWith('/'))),
		}
	} catch {
		return undefined
	}
}

/**
 * The files the paths name, for a command that takes files and folders: a file as given, whatever its name, and a
 * folder's `.md` files (instruction-format R21, R34). A path that fails is an answer of its own, so the others are still
 * found (R24). The answers come in the order the paths were given, a folder's files in name order.
 */
export function findInstructionPaths(paths: readonly string[]): (FoundInstructionPath | MissingInstructionPath)[] {
	return paths.flatMap((given): (FoundInstructionPath | MissingInstructionPath)[] => {
		const path = resolve(given)
		let folder: boolean
		try {
			folder = statSync(path).isDirectory()
		} catch (error) {
			const code = (error as NodeJS.ErrnoException).code
			return [
				code === 'ENOENT'
					? { file: given, status: 'not-found', reason: `${given} does not exist` }
					: { file: given, status: 'unreadable', reason: (error as Error).message },
			]
		}
		if (!folder) return [{ path, file: given }]
		return markdownFiles(path, given, gitKeptFiles(path)).map((found) =>
			'reason' in found ? { file: found.file, status: 'unreadable', reason: found.reason } : found,
		)
	})
}
