import { execFileSync } from 'node:child_process'
import { type Dirent, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { join, posix, resolve } from 'node:path'
import {
	formatInstructionFile,
	type InstructionFormatProblem,
} from '../instruction-language/format-instruction-file.js'
import { lookupInstructionFile } from './lookup-instruction-file.js'

/** What became of one file (instruction-format R18). */
export type FormatFileStatus =
	| 'formatted'
	| 'canonical'
	| 'not-canonical'
	| 'skipped'
	| 'refused'
	| 'not-found'
	| 'unreadable'
	| 'unwritable'

/** One file's answer: the path as given, or under a folder as given; the problems of a refused file; why a path failed. */
export type FormatFileResult = {
	file: string
	status: FormatFileStatus
	problems?: InstructionFormatProblem[]
	reason?: string
}

/** The statuses that fail the run; `not-canonical` fails it too, and only `--check` gives it. */
export const failingStatuses: readonly FormatFileStatus[] = [
	'not-canonical',
	'refused',
	'not-found',
	'unreadable',
	'unwritable',
]

export type FormatPathsOptions = {
	/** Write nothing, and report a file that is not canonical as `not-canonical` (R15). */
	check?: boolean | undefined
	/** How a file is written; tests pass one that fails. */
	writeFile?: ((path: string, text: string) => void) | undefined
}

/** A `.md` file found under a folder, or a folder that could not be read, shown as the paths were given. */
type Found = { path: string; file: string } | { file: string; reason: string }

/**
 * The `.md` files under a folder in name order, hidden folders and `node_modules` left out (R21), and inside a git repository the files git ignores (R34). A folder that cannot
 * be read is one entry of its own, so its siblings are still found (R24).
 */
function markdownFiles(folder: string, shown: string, kept?: ReadonlySet<string>, rel = ''): Found[] {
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
			return entry.name.startsWith('.') || entry.name === 'node_modules'
				? []
				: markdownFiles(path, file, kept, posix.join(rel, entry.name))
		return entry.isFile() && entry.name.endsWith('.md') && (!kept || kept.has(posix.join(rel, entry.name)))
			? [{ path, file }]
			: []
	})
}

/**
 * The files below `folder` git tracks, or would track because no ignore file git reads ignores them, as paths relative
 * to the folder (R34): `git ls-files --cached --others --exclude-standard`. A tracked file that matches an ignore
 * pattern is listed, as git treats it. `undefined` outside a git repository or where git cannot answer, so the walk
 * keeps every file.
 */
function gitKeptFiles(folder: string): Set<string> | undefined {
	try {
		const output = execFileSync('git', ['ls-files', '-z', '--cached', '--others', '--exclude-standard'], {
			cwd: folder,
			encoding: 'utf8',
			stdio: ['ignore', 'pipe', 'ignore'],
			maxBuffer: 256 * 1024 * 1024,
		})
		return new Set(output.split('\0').filter(Boolean))
	} catch {
		return undefined
	}
}

/** Formats, or with `check` checks, one file. */
function formatFile(path: string, file: string, options: FormatPathsOptions): FormatFileResult {
	let text: string
	try {
		text = readFileSync(path, 'utf8')
	} catch (error) {
		return { file, status: 'unreadable', reason: (error as Error).message }
	}
	const formatted = formatInstructionFile(text, path, lookupInstructionFile)
	if (formatted.status === 'not-opted-in') return { file, status: 'skipped' }
	if (formatted.status === 'refused') return { file, status: 'refused', problems: formatted.problems }
	if (formatted.status === 'canonical') return { file, status: 'canonical' }
	if (options.check) return { file, status: 'not-canonical' }
	try {
		const write = options.writeFile ?? ((at: string, content: string) => writeFileSync(at, content))
		write(path, formatted.text)
	} catch (error) {
		return { file, status: 'unwritable', reason: (error as Error).message }
	}
	return { file, status: 'formatted' }
}

/**
 * Formats each opted-in file the paths name, in place, walking each folder for `.md` files (instruction-format R14,
 * R21), or with `check` writes nothing (R15). Every path is handled whatever another one gives (R24); the answers come
 * in the order the paths were given, a folder's files in name order.
 */
export function formatInstructionPaths(paths: readonly string[], options: FormatPathsOptions = {}): FormatFileResult[] {
	return paths.flatMap((given) => {
		const path = resolve(given)
		let folder: boolean
		try {
			folder = statSync(path).isDirectory()
		} catch (error) {
			const code = (error as NodeJS.ErrnoException).code
			return [
				code === 'ENOENT'
					? { file: given, status: 'not-found' as const, reason: `${given} does not exist` }
					: { file: given, status: 'unreadable' as const, reason: (error as Error).message },
			]
		}
		if (!folder) return [formatFile(path, given, options)]
		return markdownFiles(path, given, gitKeptFiles(path)).map(
			(found): FormatFileResult =>
				'reason' in found
					? { file: found.file, status: 'unreadable', reason: found.reason }
					: formatFile(found.path, found.file, options),
		)
	})
}
