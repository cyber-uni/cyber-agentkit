// Runs the language server that this extension carries, so check errors show as the user types.
import { join } from 'node:path'
import { CompletionItemKind, type ExtensionContext } from 'vscode'
import { LanguageClient, TransportKind } from 'vscode-languageclient/node'
import { codeLensMiddleware, codeLensOptions, registerCodeLens } from './code-lens.js'
import { documentSelector } from './document-selector.js'
import { registerInstallCommand } from './install/command.js'

import { afterMarkdown, renameMiddleware } from './rename.js'

import { registerSeal, sealOptions } from './seal.js'

let client: LanguageClient | undefined

export async function activate(context: ExtensionContext): Promise<void> {
	// Before the server starts, so the command works even where the server does not.
	context.subscriptions.push(registerInstallCommand())
	client = new LanguageClient(
		'ail',
		'Agent Instruction Language',
		// A `module` server runs in the Node that VS Code brings, so the user needs none.
		{ module: join(context.extensionPath, 'dist', 'server.mjs'), transport: TransportKind.stdio },
		{
			documentSelector,
			initializationOptions: { ...codeLensOptions, ...sealOptions },
			// The grammars color every AIL file already, also where the server cannot run. The server's tokens would give the
			// same text other colors a moment later, and could take the place of the ones VS Code has for prompt files.
			middleware: {
				...codeLensMiddleware,
				...renameMiddleware,
				provideDocumentSemanticTokens: () => null,
				// Once a folder is chosen, ask again, so its entries show without a key press.
				provideCompletionItem: async (document, position, context, token, next) => {
					const answer = await next(document, position, context, token)
					for (const item of (Array.isArray(answer) ? answer : answer?.items) ?? [])
						if (item.kind === CompletionItemKind.Folder)
							item.command = { command: 'editor.action.triggerSuggest', title: 'Suggest' }
					return answer
				},
			},
		},
	)
	context.subscriptions.push(...registerCodeLens(client), ...registerSeal(client))
	await afterMarkdown()
	await client.start()
}

export const deactivate = (): Promise<void> | undefined => client?.stop()
