// A terminal the extension writes to, so the user sees each command and its output while no shell reads the command.
import * as vscode from 'vscode'
import { exec } from './process.js'

export interface InstallTerminal extends vscode.Disposable {
	run(command: string, file: string, args: string[]): Promise<void>
	line(text: string): void
}

export function installTerminal(): InstallTerminal {
	const writer = new vscode.EventEmitter<string>()
	let terminal: vscode.Terminal | undefined
	let opened: Promise<void> = Promise.resolve()
	let abort = new AbortController()

	const open = () => {
		if (terminal && terminal.exitStatus === undefined) return
		abort = new AbortController()
		let ready: () => void
		opened = new Promise((resolve) => {
			ready = resolve
		})
		terminal = vscode.window.createTerminal({
			name: 'Install cyber-agentkit',
			pty: {
				onDidWrite: writer.event,
				open: () => ready(),
				close: () => abort.abort(),
				// Ctrl+C
				handleInput: (data: string) => {
					if (data === '\x03') {
						abort.abort()
						abort = new AbortController()
					}
				},
			},
		})
	}
	const write = (text: string) => writer.fire(text.replace(/\r?\n/g, '\r\n'))

	return {
		async run(command, file, args) {
			open()
			terminal?.show()
			await opened
			write(`$ ${[command, ...args].join(' ')}\n`)
			try {
				await exec(file, args, { onData: write, signal: abort.signal })
			} catch (error) {
				write('Failed. If it needs a password or asks about a host key, run the command above in your own terminal.\n')
				throw error
			}
		},
		line(text) {
			write(`${text}\n`)
		},
		dispose: () => writer.dispose(),
	}
}
