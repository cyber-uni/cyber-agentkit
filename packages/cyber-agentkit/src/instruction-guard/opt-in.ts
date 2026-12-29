import { parseInstructionFile } from '../instruction-language/parse-instruction-file.js'

/** Whether the file's text opts in to the instruction language, as the library's reader decides it. */
export function isOptedIn(text: string, path: string): boolean {
	return parseInstructionFile(text, path) !== undefined
}
