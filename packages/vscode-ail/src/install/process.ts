// Starts a harness or git with an argument list, never a command line, so no value is read by a shell.
import { accessSync, constants, statSync } from 'node:fs'
import { homedir } from 'node:os'
import { delimiter, isAbsolute, join } from 'node:path'
import { spawn } from 'cross-spawn'

/**
 * The absolute path of `command` on PATH, or `undefined`. Relative PATH entries are skipped, so a workspace cannot
 * stand in for a harness.
 */
export function findExecutable(
	command: string,
	env: NodeJS.ProcessEnv = process.env,
	platform: NodeJS.Platform = process.platform,
): string | undefined {
	const extensions = platform === 'win32' ? ['.exe', '.cmd', '.bat'] : ['']
	for (const folder of (env['PATH'] ?? env['Path'] ?? '').split(delimiter)) {
		if (!isAbsolute(folder)) continue
		for (const extension of extensions) {
			const path = join(folder, command + extension)
			try {
				if (!statSync(path).isFile()) continue
				if (platform !== 'win32') accessSync(path, constants.X_OK)
				return path
			} catch {}
		}
	}
	return undefined
}

export interface Result {
	stdout: string
	stderr: string
}

export interface ExecOptions {
	onData?: (text: string) => void
	signal?: AbortSignal
	timeout?: number
}

/** Runs in the home folder, so the open workspace's settings and files have no say. */
export function exec(file: string, args: string[], options: ExecOptions = {}): Promise<Result> {
	return new Promise((resolve, reject) => {
		const child = spawn(file, args, {
			cwd: homedir(),
			// No terminal to prompt in, so git must fail rather than wait.
			env: { ...process.env, GIT_TERMINAL_PROMPT: '0' },
			stdio: ['ignore', 'pipe', 'pipe'],
			signal: options.signal,
			timeout: options.timeout ?? 180_000,
		})
		let stdout = ''
		let stderr = ''
		child.stdout?.setEncoding('utf8').on('data', (text: string) => {
			stdout += text
			options.onData?.(text)
		})
		child.stderr?.setEncoding('utf8').on('data', (text: string) => {
			stderr += text
			options.onData?.(text)
		})
		child.on('error', reject)
		child.on('close', (code) => {
			if (code === 0) resolve({ stdout, stderr })
			else reject(new Error(stderr.trim().split('\n').at(-1) || `It stopped with code ${code}.`))
		})
	})
}
