import {
	completeInstructionText,
	type InstructionCompletion,
	type InstructionCompletionEdit,
} from 'cyber-agentkit/instruction-language'
import { type CompletionItem, CompletionItemKind, InsertTextFormat, InsertTextMode } from 'vscode-languageserver'
import { type Position, sourceText } from './source-text.js'

const kinds: Record<InstructionCompletion['kind'], CompletionItemKind> = {
	id: CompletionItemKind.Reference,
	key: CompletionItemKind.Property,
	state: CompletionItemKind.EnumMember,
}

/** The suggestions at a position, as the editor reads them. `snippets` says whether it reads tab stops. */
export function completions(text: string, path: string, at: Position, snippets: boolean): CompletionItem[] {
	const { offsetAt, positionAt } = sourceText(text)
	const lineBreak = /\r\n|\r|\n/.exec(text)?.[0] ?? '\n'
	const edit = ({ start, end, text }: InstructionCompletionEdit) => ({
		range: { start: positionAt(start), end: positionAt(end) },
		newText: text.replace(/\n/g, lineBreak),
	})
	return completeInstructionText(text, path, offsetAt(at)).map((found, index) => {
		const snippet = snippets ? found.snippet : undefined
		return {
			label: found.label,
			kind: kinds[found.kind],
			detail: found.detail,
			filterText: found.filterText,
			// The order of the file, or of the language, rather than the alphabet.
			sortText: String(index).padStart(5, '0'),
			textEdit: edit({ ...found, text: snippet ?? found.text }),
			insertTextFormat: snippet === undefined ? InsertTextFormat.PlainText : InsertTextFormat.Snippet,
			// The indentation is written out, so the editor adds none of its own.
			insertTextMode: InsertTextMode.asIs,
			...(found.also ? { additionalTextEdits: [edit(found.also)] } : {}),
		}
	})
}
