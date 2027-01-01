// The lines above an id that tell how many places cite it: the setting that turns them off, and the list they open.

import { commands, type Disposable, window, workspace } from 'vscode'
import {
	type CodeLensMiddleware,
	CodeLensRequest,
	type LanguageClient,
	type Location,
} from 'vscode-languageclient/node'

const setting = 'ail.codeLens.enabled'

export const codeLensMiddleware: CodeLensMiddleware = {
	provideCodeLenses: (document, token, next) =>
		workspace.getConfiguration(undefined, document).get(setting, true) ? next(document, token) : [],
}

/** What the server is told at its start: that this client has the command its lines name. */
export const codeLensOptions = { showReferences: true }

export function registerCodeLens(client: LanguageClient): Disposable[] {
	return [
		// VS Code's own command takes its own types, and the server sends the protocol's.
		commands.registerCommand(
			'ail.showReferences',
			(uri: string, position: { line: number; character: number }, places: Location[]) => {
				const { asUri, asPosition, asLocation } = client.protocol2CodeConverter
				return commands.executeCommand(
					'editor.action.showReferences',
					asUri(uri),
					asPosition(position),
					places.map((place) => asLocation(place)),
				)
			},
		),
		workspace.onDidChangeConfiguration((change) => {
			if (!change.affectsConfiguration(setting)) return
			for (const { document } of window.visibleTextEditors)
				client.getFeature(CodeLensRequest.method).getProvider(document)?.onDidChangeCodeLensEmitter.fire()
		}),
	]
}
