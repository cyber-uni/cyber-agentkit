import { readFileSync, statSync } from 'node:fs'
import { resolve } from 'node:path'
import {
	checkInstructionFile,
	type InstructionFileLookup,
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
