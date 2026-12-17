import { readFileSync, statSync } from 'node:fs'
import { parseInstructionFile } from '../instruction-language/parse-instruction-file.js'
import type { InstructionFileLookup } from '../instruction-language/resolve-edges.js'

/** The other files an edge names, read as `instruction check` and `instruction format` read them. */
export const lookupInstructionFile: InstructionFileLookup = (target) => {
	try {
		if (!statSync(target).isFile()) return undefined
		return { model: parseInstructionFile(readFileSync(target, 'utf8'), target) }
	} catch {
		return undefined
	}
}
