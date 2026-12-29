// Files and folders for a path being typed. This reads no folder itself: the caller lists one, as it finds the other
// files of a check.
import { parse } from 'yaml'
import { pathFrom } from './resolve-edges.js'

/** One file or folder of a listed folder. */
export type InstructionFolderEntry = { name: string; folder: boolean }

/** What is in a folder, or `undefined` when there is no such folder. */
export type InstructionFolderList = (folder: string) => readonly InstructionFolderEntry[] | undefined

/** A path being typed: where its item starts, the cursor, and the text written from there. */
export type InstructionTypedPath = {
	/** Where the path starts, after any quote around it. */
	start: number
	offset: number
	/** The quote the path stands in, when it does. */
	quote?: '"' | "'"
	/** In front matter and unquoted: where the YAML value or list item starts, so that it can be quoted. */
	yaml?: number
	/** In a mention: it holds no space, and names only a Markdown file, the one kind that declares ids. */
	mention?: boolean
}

export type InstructionPathSuggestion = {
	kind: 'file' | 'folder'
	label: string
	start: number
	end: number
	text: string
	filterText: string
	snippet?: string
}

const skipped = new Set(['node_modules', '.git'])
/** What an item cannot hold: the marks that part items and keys, and the end of the comment. */
const unwritable = /[,;#{}\r\n]|--!?>|^\s|\s$|^(?:ref|asset):/

/** What follows the cursor of the name it is in. */
const restOfName = /^(?:(?!-->)[^/\\,;#{}[\]"'\r\n])*/

/** In a mention a name also ends at a space and at the Markdown around it, such as a closing backtick. */
const restOfMention = /^[^\s/\\,;#{}[\]"'`|()<>*]*/

/** Where the name the cursor is in ends. */
export function pathNameEnd(source: string, offset: number, mention = false): number {
	const rest = (mention ? restOfMention : restOfName).exec(source.slice(offset))?.[0] ?? ''
	return offset + rest.trimEnd().length
}

/** Whether a text being typed is a path, rather than a reference, an asset, a URL, or an address. */
export const isTypedPath = (typed: string) => !/#|^[A-Za-z][A-Za-z0-9+.-]*:/.test(typed)

export function paths(
	source: string,
	file: string,
	list: InstructionFolderList,
	{ start, offset, quote, yaml, mention }: InstructionTypedPath,
): InstructionPathSuggestion[] {
	const typed = source.slice(start, offset)
	const slash = Math.max(typed.lastIndexOf('/'), typed.lastIndexOf('\\'))
	const folder = typed.slice(0, slash + 1)
	// The same resolution the check gives an edge, so a suggested path is one it finds.
	const entries = list(pathFrom(file, folder === '' ? './' : folder))
	if (!entries) return []
	const nameStart = start + folder.length
	const end = pathNameEnd(source, offset, mention)
	const followed = /^[/\\]/.test(source.slice(end))
	const own = file.replace(/\\/g, '/')
	return entries
		.filter(
			(one) =>
				!skipped.has(one.name) &&
				!unwritable.test(one.name) &&
				!(mention && (/[\s[\]]/.test(one.name) || !(one.folder || one.name.endsWith('.md')))) &&
				(one.folder || pathFrom(file, `${folder}${one.name}`) !== own),
		)
		.sort((a, b) => Number(b.folder) - Number(a.folder) || a.name.localeCompare(b.name))
		.map(({ name, folder: isFolder }): InstructionPathSuggestion => {
			const label = isFolder ? `${name}/` : name
			const written = isFolder && !followed ? `${name}/` : name
			const item = {
				kind: isFolder ? ('folder' as const) : ('file' as const),
				label,
				start: nameStart,
				end,
				text: inQuotes(written, quote),
				filterText: written,
			}
			if (yaml === undefined) return item
			const before = source.slice(yaml, nameStart)
			const value = `${before}${written}`
			if (readsAsWritten(value)) return item
			// YAML would read the value otherwise, so it is quoted, with the cursor left inside a folder.
			const quoted = inQuotes(value, '"')
			return {
				...item,
				start: yaml,
				text: `"${quoted}"`,
				filterText: value,
				...(isFolder ? { snippet: `"${quoted.replace(/[\\$}]/g, '\\$&')}$0"` } : {}),
			}
		})
}

function inQuotes(text: string, quote: '"' | "'" | undefined) {
	if (quote === "'") return text.replace(/'/g, "''")
	return quote === '"' ? text.replace(/["\\]/g, '\\$&') : text
}

function readsAsWritten(value: string): boolean {
	try {
		return (parse(`key: ${value}`) as { key: unknown }).key === value
	} catch {
		return false
	}
}
