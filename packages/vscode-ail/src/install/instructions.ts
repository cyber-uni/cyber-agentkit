// What a user sees where the extension cannot install: it runs in the browser too, so it loads only `vscode`.
import * as vscode from 'vscode'

export const installPage = 'https://cyber-uni.github.io/cyber-agentkit/packages/cyber-agentkit/install/'

export const command = 'ail.installPlugin'

/** Does not wait for the notice to be closed, so the next harness is not held up by it. */
export function showInstructions(message: string): void {
	const open = 'Open instructions'
	void vscode.window.showInformationMessage(message, open).then((chosen) => {
		if (chosen === open) return vscode.env.openExternal(vscode.Uri.parse(installPage))
		return undefined
	})
}
