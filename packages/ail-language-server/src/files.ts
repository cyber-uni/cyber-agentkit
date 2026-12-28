import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join, resolve } from 'node:path'
import {
	checkInstructionFile,
	type InstructionFileLookup,
	type InstructionFolderList,
	parseInstructionFile,
} from 'cyber-agentkit/instruction-language'

/**
 * The other files an edge names: the text the editor holds for one that is open, saved or not, and the file on disk for
 * any other. `open` answers the editor's text for a path.
 */
export function fileLookup(open: (path: string) => string | undefined): InstructionFileLookup {
	const saved = (path: string) => {
		try {
			return statSync(path).isFile() ? readFileSync(path, 'utf8') : undefined
		} catch {
			return undefined
		}
	}
	return (target) => {
		const text = open(resolve(target)) ?? saved(target)
		if (text === undefined) return undefined
		const model = parseInstructionFile(text, target)
		if (model !== undefined) return { model }
		// The check reads a file with no model as opted in only when its front matter writes a declaration twice.
		return checkInstructionFile(text, target).optedIn ? { model, repeated: true } : { model }
	}
}

/** What is in a folder, for a path being typed. A link counts as what it leads to. */
export const folderList: InstructionFolderList = (folder) => {
	try {
		return readdirSync(folder || '/', { withFileTypes: true }).map((entry) => ({
			name: entry.name,
			folder: entry.isSymbolicLink() ? isFolder(join(folder, entry.name)) : entry.isDirectory(),
		}))
	} catch {
		return undefined
	}
}

const isFolder = (path: string) => {
	try {
		return statSync(path).isDirectory()
	} catch {
		return false
	}
}
