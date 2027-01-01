import { spawn } from 'node:child_process'
import { closeSync, openSync, readSync } from 'node:fs'
import { constants } from 'node:os'
import { basename } from 'node:path'
import { resolvePackage, runPackage } from '@cyberuni/upx'
import { detectHarness } from '../detection/detect-harness.js'
import { harnessIds } from '../harness/harness-id.js'
import { installedPlugins } from '../plugins/installed-plugins.js'

export interface ExecPackageOptions {
	/** Arguments for the package's command, passed on as they are, with no shell in between. */
	readonly args?: readonly string[] | undefined
	/** Never fall back to `npx`. With no installed match the result is exit code 127. */
	readonly localOnly?: boolean | undefined
	/**
	 * Takes each line about the search: a copy skipped because its command file is missing, and a miss.
	 * On Windows it is called after the command ends, elsewhere before the command starts.
	 */
	readonly onNotice?: ((notice: string) => void) | undefined
}

export type ExecPackageResult =
	/** The command ran, or a `localOnly` search found nothing (127). Ended by a signal, `code` is 128 plus its number. */
	| { readonly kind: 'exit'; readonly code: number; readonly signal?: string }
	/** Nothing ran: the spec is malformed, the package does not say which command to run, or it cannot be started. */
	| { readonly kind: 'error'; readonly message: string }

/**
 * Run the command of `<pkg>@<range>` as this machine has it installed: from `node_modules` at or above the
 * current folder, then npm's global folder, then every harness's installed plugins, the running harness's first,
 * then through `npx`. The child gets this process's stdio, folder, and environment, and the signals sent to it.
 */
export async function execPackage(spec: string, options: ExecPackageOptions = {}): Promise<ExecPackageResult> {
	const { args = [], localOnly = false, onNotice = () => {} } = options
	const notify = (notice: string | undefined) => {
		for (const line of notice?.split('\n') ?? []) onNotice(line.replace(/^upx: /, ''))
	}
	const roots = await pluginFolders()
	try {
		if (process.platform === 'win32') {
			// `npx` is a `.cmd` file there, which only `cmd.exe` can run; upx escapes its arguments. Windows has no
			// signals to pass on, so upx waiting for the child without an event loop loses nothing.
			const ran = runPackage(spec, { args: [...args], roots, localOnly })
			notify(ran.notice)
			return ran.kind === 'error' ? failure(ran.message) : { kind: 'exit', code: ran.code }
		}

		const found = resolvePackage(spec, { roots })
		notify(found.notice)
		if (found.kind === 'error') return failure(found.message)
		if (found.kind === 'installed') return await runInstalled(found.bin, args)

		const miss = `no installed ${found.pkg} satisfies "${found.range}"`
		if (localOnly) {
			notify(`${miss}, skipped npx (--local-only)`)
			return { kind: 'exit', code: 127 }
		}
		notify(`${miss}, using npx`)
		// `--yes`, because npx otherwise waits for an answer in a terminal, and an agent's terminal has nobody to answer.
		return await run('npx', ['--yes', spec, ...args])
	} catch (error) {
		return failure(error instanceof Error ? error.message : String(error))
	}
}

const failure = (message: string): ExecPackageResult => ({ kind: 'error', message: message.replace(/^error: /, '') })

/**
 * The folder of every plugin any harness has installed. It asks every harness rather than the ones
 * `presentHarnesses()` finds, since an install record is usable when the harness's own command is not on `PATH`.
 * A harness with no verified record, or one that cannot be read, gives none.
 */
async function pluginFolders(): Promise<string[]> {
	const running = detectHarness().harness
	const ordered = [...harnessIds].sort((a, b) => Number(b === running) - Number(a === running))
	const installs = await Promise.all(ordered.map((harness) => installedPlugins(harness)))
	return installs.flatMap(({ plugins }) => plugins.map(({ path }) => path))
}

/** npm sets the execute bit only when it links a command, so a plugin copy may lack it; then its interpreter runs it. */
async function runInstalled(bin: string, args: readonly string[]): Promise<ExecPackageResult> {
	try {
		return await run(bin, args)
	} catch (error) {
		const interpreter = (error as NodeJS.ErrnoException).code === 'EACCES' ? interpreterOf(bin) : undefined
		if (interpreter === undefined) throw error
		const [command, ...rest] = interpreter
		return run(command, [...rest, bin, ...args])
	}
}

/** The command a file's `#!` line names, where `node` is the Node running this process. */
function interpreterOf(file: string): [string, ...string[]] | undefined {
	const head = Buffer.alloc(256)
	const fd = openSync(file, 'r')
	try {
		readSync(fd, head, 0, head.length, 0)
	} finally {
		closeSync(fd)
	}
	const line = /^#!([^\r\n\0]*)/.exec(head.toString('utf8'))?.[1]
	const words = line?.trim().split(/\s+/) ?? []
	if (basename(words[0] ?? '') === 'env') {
		words.shift()
		while (words[0]?.startsWith('-')) words.shift()
	}
	const [command, ...rest] = words
	if (!command) return undefined
	return [basename(command) === 'node' ? process.execPath : command, ...rest]
}

const passedSignals = ['SIGINT', 'SIGQUIT', 'SIGTERM', 'SIGHUP'] as const

/** Runs a command with this process's stdio, and passes on the signals this process gets until it ends. */
function run(command: string, args: readonly string[]): Promise<ExecPackageResult> {
	return new Promise((resolve, reject) => {
		const terminal = Boolean(process.stdin.isTTY || process.stdout.isTTY || process.stderr.isTTY)
		const passOn = (signal: NodeJS.Signals) => {
			// A terminal sends Ctrl-C and Ctrl-\ to the child too. Many commands take a second one as "stop at once".
			if (terminal && (signal === 'SIGINT' || signal === 'SIGQUIT')) return
			child.kill(signal)
		}
		const settle = (end: () => void) => {
			for (const signal of passedSignals) process.off(signal, passOn)
			end()
		}
		// Before the spawn, so no signal that arrives once the child exists ends this process alone.
		for (const signal of passedSignals) process.on(signal, passOn)
		const child = spawn(command, args, { stdio: 'inherit' })
		child.once('error', (error) => settle(() => reject(error)))
		child.once('close', (code, signal) =>
			settle(() =>
				resolve(
					signal === null
						? { kind: 'exit', code: code ?? 1 }
						: { kind: 'exit', code: 128 + constants.signals[signal], signal },
				),
			),
		)
	})
}
