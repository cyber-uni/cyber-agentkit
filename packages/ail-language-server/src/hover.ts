import { explainInstructionWord } from 'cyber-agentkit/instruction-language'
import { type Hover, MarkupKind } from 'vscode-languageserver'
import { type Position, sourceText } from './source-text.js'

/** What the key, the state, or the version at a position means, with a link to its documentation; `null` elsewhere. */
export function hover(text: string, path: string | undefined, at: Position): Hover | null {
	const { offsetAt, positionAt } = sourceText(text)
	const word = explainInstructionWord(text, path ?? 'untitled.md', offsetAt(at))
	if (!word) return null
	return {
		contents: { kind: MarkupKind.Markdown, value: `${word.text}\n\n[Documentation](${word.url})` },
		range: { start: positionAt(word.start), end: positionAt(word.end) },
	}
}
