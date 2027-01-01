// Renaming an id beside VS Code's own Markdown support, which renames headings too but changes only links. VS Code asks
// the providers in turn and takes the first edit, so this one has to be asked first, and a refusal has to end it.
import { type CancellationToken, extensions, type Position, type TextDocument, WorkspaceEdit, window } from 'vscode'
import type { ProvideRenameEditsSignature, RenameMiddleware } from 'vscode-languageclient/node'

/** Waits until VS Code's Markdown support has registered what it provides. Of two providers, the later one goes first. */
export async function afterMarkdown(): Promise<void> {
	try {
		await extensions.getExtension('vscode.markdown-language-features')?.activate()
	} catch {
		// It reports its own failure, and then it renames nothing either.
	}
}

export const renameMiddleware: RenameMiddleware = {
	provideRenameEdits: async (
		document: TextDocument,
		position: Position,
		newName: string,
		token: CancellationToken,
		next: ProvideRenameEditsSignature,
	) => {
		try {
			return await next(document, position, newName, token)
		} catch (error) {
			// Thrown on, it would make VS Code ask the next provider, which could rename half of it.
			if (!token.isCancellationRequested) window.showWarningMessage((error as Error).message)
			return new WorkspaceEdit()
		}
	},
}
