import {
	completeInstructionText,
	type InstructionCompletion,
	type InstructionCompletionEdit,
	type InstructionFolderList,
} from 'cyber-agentkit/instruction-language'
import { type CompletionItem, CompletionItemKind, InsertTextFormat, InsertTextMode } from 'vscode-languageserver'
import { type Position, sourceText } from './source-text.js'

const kinds: Record<InstructionCompletion['kind'], CompletionItemKind> = {
	id: CompletionItemKind.Reference,
	key: CompletionItemKind.Property,
	state: CompletionItemKind.EnumMember,
	file: CompletionItemKind.File,
	folder: CompletionItemKind.Folder,
}

/**
 * The suggestions at a position, as the editor reads them. `snippets` says whether it reads tab stops. `path` is absent
 * for a document that is no file, which then gets no files or folders.
 */
export function completions(
	text: string,
	path: string | undefined,
	at: Position,
	snippets: boolean,
	list: InstructionFolderList,
): CompletionItem[] {
	const { offsetAt, positionAt } = sourceText(text)
	const lineBreak = /\r\n|\r|\n/.exec(text)?.[0] ?? '\n'
	const edit = ({ start, end, text }: InstructionCompletionEdit) => ({
		range: { start: positionAt(start), end: positionAt(end) },
		newText: text.replace(/\n/g, lineBreak),
	})
	return completeInstructionText(text, path ?? 'untitled.md', offsetAt(at), path === undefined ? undefined : list).map(
		(found, index) => {
			const snippet = snippets ? found.snippet : undefined
			return {
				label: found.label,
				kind: kinds[found.kind],
				...(found.detail ? { detail: found.detail } : {}),
				filterText: found.filterText,
				// The order of the file, or of the language, rather than the alphabet.
				sortText: String(index).padStart(5, '0'),
				textEdit: edit({ ...found, text: snippet ?? found.text }),
				insertTextFormat: snippet === undefined ? InsertTextFormat.PlainText : InsertTextFormat.Snippet,
				// The indentation is written out, so the editor adds none of its own.
				insertTextMode: InsertTextMode.asIs,
				...(found.also ? { additionalTextEdits: [edit(found.also)] } : {}),
			}
		},
	)
}
