// The "Install cyber-agentkit Plugin" command, on the desktop and on a remote machine.
import { readFile } from 'node:fs/promises'
import { homedir } from 'node:os'
import { join } from 'node:path'
import * as vscode from 'vscode'
import { readCatalog } from './catalog.js'
import { type CliId, cliTarget, harnesses } from './cli-target.js'
import { installInto, type Ui } from './flow.js'
import { command, showInstructions } from './instructions.js'
import { exec, findExecutable } from './process.js'
import { plugin, type Target } from './target.js'
import { installTerminal } from './terminal.js'
import { type VsCodeHost, vsCodeTarget } from './vscode-target.js'

type HarnessId = CliId | 'vscode' | 'cursor'

const ui: Ui = {
	progress: async (title, task) =>
		await vscode.window.withProgress({ location: vscode.ProgressLocation.Notification, title }, task),
	pick: async (title, choices) => await vscode.window.showQuickPick(choices, { title, ignoreFocusOut: true }),
	input: async (title, validate) =>
		await vscode.window.showInputBox({
			title,
			prompt: 'Marketplace source',
			placeHolder: 'org/repo, https://host/path.git, or git@host:path.git',
			ignoreFocusOut: true,
			validateInput: (value) => validate(value),
		}),
	info: (message) => void vscode.window.showInformationMessage(message),
}

function vsCodeHost(): VsCodeHost {
	const git = findExecutable('git')
	return {
		configured() {
			const settings = vscode.workspace.getConfiguration('chat.plugins')
			const user = <T>(key: string) => {
				const found = settings.inspect<T>(key)
				return found?.globalValue ?? found?.defaultValue
			}
			const listed = (user<unknown[]>('marketplaces') ?? []).flatMap((source) =>
				typeof source === 'string' ? [{ source }] : [],
			)
			const extra = Object.entries(user<Record<string, unknown>>('extraMarketplaces') ?? {}).flatMap(
				([name, source]) => (typeof source === 'string' ? [{ name, source }] : []),
			)
			return [...listed, ...extra]
		},
		async installedFrom() {
			const folder = vscode.env.uriScheme === 'vscode-insiders' ? '.vscode-insiders' : '.vscode'
			const home = process.env['VSCODE_AGENT_PLUGINS'] ?? join(homedir(), folder, 'agent-plugins')
			try {
				const { installed } = JSON.parse(await readFile(join(home, 'installed.json'), 'utf8')) as {
					installed: { name?: string; marketplace?: string }[]
				}
				return installed.flatMap((one) => (one.name === plugin && one.marketplace ? [one.marketplace] : []))
			} catch {
				return []
			}
		},
		catalog: (source) =>
			readCatalog(source, (args) =>
				git ? exec(git, args, { timeout: 60_000 }) : Promise.reject(new Error('git is not on PATH')),
			),
		async open(query) {
			await vscode.env.openExternal(
				vscode.Uri.from({
					scheme: vscode.env.uriScheme,
					authority: 'chat-plugin',
					path: '/install',
					query: new URLSearchParams(query).toString(),
				}),
			)
		},
	}
}

async function run(terminal: ReturnType<typeof installTerminal>): Promise<void> {
	// The manifest already turns the command off in Restricted Mode. This holds for any other caller.
	if (!vscode.workspace.isTrusted) return
	const picks = await vscode.window.showQuickPick(
		[
			...(Object.keys(harnesses) as CliId[]).map((id) => ({ id: id as HarnessId, label: harnesses[id].label })),
			{ id: 'vscode' as const, label: 'Copilot in VS Code' },
			{ id: 'cursor' as const, label: 'Cursor', description: 'opens the instructions' },
		],
		{ title: `Install ${plugin}`, placeHolder: 'Harnesses to install it for', canPickMany: true },
	)
	for (const { id, label } of picks ?? []) {
		try {
			await install(id, label, terminal)
		} catch (error) {
			await vscode.window.showErrorMessage(`${label}: ${(error as Error).message}`)
		}
	}
}

async function install(id: HarnessId, label: string, terminal: ReturnType<typeof installTerminal>): Promise<void> {
	let target: Target
	if (id === 'cursor') {
		showInstructions(`Cursor: install ${plugin} with Cursor's own plugin command.`)
		return
	}
	if (id === 'vscode') {
		// VS Code takes a plugin link only in a local desktop window.
		if (vscode.env.remoteName) {
			showInstructions(
				`${label}: VS Code installs plugins only from a local window. Open one and run this command there.`,
			)
			return
		}
		// The first VS Code whose plugin link installs a named plugin. An older one would do nothing with it.
		if (vscode.version.localeCompare('1.114', undefined, { numeric: true }) < 0) {
			showInstructions(`${label}: installing from here needs VS Code 1.114 or later.`)
			return
		}
		target = vsCodeTarget(vsCodeHost())
	} else {
		const file = findExecutable(id)
		if (!file) {
			showInstructions(`${label}: the "${id}" command is not on PATH where this extension runs.`)
			return
		}
		target = cliTarget(id, {
			read: async (args) => (await exec(file, args)).stdout,
			show: (args) => terminal.run(id, file, args),
		})
	}
	await installInto(target, ui)
}

export function registerInstallCommand(): vscode.Disposable {
	const terminal = installTerminal()
	return vscode.Disposable.from(
		terminal,
		vscode.commands.registerCommand(command, () => run(terminal)),
	)
}
