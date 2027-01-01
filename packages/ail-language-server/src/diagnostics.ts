import {
	checkInstructionFile,
	type InstructionAssetLookup,
	type InstructionCheckProblem,
	type InstructionFileLookup,
	instructionProblemUrl,
} from 'cyber-agentkit/instruction-language'
import { type Diagnostic, DiagnosticSeverity } from 'vscode-languageserver'
import { sourceText } from './source-text.js'

const severities: Record<InstructionCheckProblem['severity'], DiagnosticSeverity> = {
	error: DiagnosticSeverity.Error,
	warning: DiagnosticSeverity.Warning,
	info: DiagnosticSeverity.Information,
}

/**
 * What `instruction check` reports for the text of a file that opts in, each on the line it names; none for a file that
 * does not. `path` is absent for a document that is no file, whose edges to other files then stay unchecked.
 */
export function diagnostics(
	text: string,
	path: string | undefined,
	lookup: InstructionFileLookup,
	assets: InstructionAssetLookup | undefined,
): Diagnostic[] {
	const checked =
		path === undefined
			? checkInstructionFile(text, 'untitled.md')
			: checkInstructionFile(text, path, lookup, { assets })
	if (!checked.optedIn) return []
	const { lines, position } = sourceText(text)
	return [...checked.failing, ...checked.warnings]
		.sort((a, b) => a.line - b.line)
		.map(({ severity, code, message, line }) => {
			const at = Math.min(Math.max(line, 1), lines.length) - 1
			const written = lines[at] as string
			const href = instructionProblemUrl(code)
			return {
				range: {
					start: position(at, written.length - written.trimStart().length),
					end: position(at, written.length),
				},
				severity: severities[severity],
				code,
				...(href === undefined ? {} : { codeDescription: { href } }),
				source: 'ail',
				message,
			}
		})
}
