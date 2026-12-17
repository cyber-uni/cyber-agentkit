import { type Dirent, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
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
 * The `.md` files under a folder in name order, hidden folders and `node_modules` left out (R21). A folder that cannot
 * be read is one entry of its own, so its siblings are still found (R24).
 */
function markdownFiles(folder: string, shown: string): Found[] {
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
			return entry.name.startsWith('.') || entry.name === 'node_modules' ? [] : markdownFiles(path, file)
		return entry.isFile() && entry.name.endsWith('.md') ? [{ path, file }] : []
	})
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
		return markdownFiles(path, given).map(
			(found): FormatFileResult =>
				'reason' in found
					? { file: found.file, status: 'unreadable', reason: found.reason }
					: formatFile(found.path, found.file, options),
		)
	})
}
