import { readFileSync, statSync } from 'node:fs'
import { instructionLookup } from '../instruction-language/repeated-declaration.js'
import type { InstructionFileLookup } from '../instruction-language/resolve-edges.js'

/** The other files an edge names, read as `instruction check` and `instruction format` read them. */
export const lookupInstructionFile: InstructionFileLookup = (target) => {
	try {
		if (!statSync(target).isFile()) return undefined
		return instructionLookup(readFileSync(target, 'utf8'), target)
	} catch {
		return undefined
	}
}
