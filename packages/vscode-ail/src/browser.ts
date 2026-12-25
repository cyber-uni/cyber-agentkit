// VS Code for the web loads an extension that has code only when it has a `browser` entry, which also keeps the
// grammars. The language server and the harnesses cannot run there, so the install command shows instructions.
import * as vscode from 'vscode'
import { command, showInstructions } from './install/instructions.js'

export function activate(context: vscode.ExtensionContext): void {
	context.subscriptions.push(
		vscode.commands.registerCommand(command, async () => {
			if (!vscode.workspace.isTrusted) return
			showInstructions('VS Code for the web cannot install agent plugins. Follow the instructions on your machine.')
		}),
	)
}
