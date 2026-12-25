import { execFile } from 'node:child_process'
import { existsSync, mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

/**
 * What `skill test` installs to contain a case's setup script and `script` checks (research E22): the sandbox runtime,
 * at the version the repository's tests use. It asks for zod 3, which GHSA-mrhx-c7xc-m3w5 covers, and imports only
 * `zod/v3`, so the override gives it a zod 4 without the advisory. `npx` takes no override, so it is an `npm install`.
 */
export const scriptSandboxManifest = {
	private: true,
	dependencies: { '@anthropic-ai/sandbox-runtime': '0.0.84' },
	overrides: { zod: '^4.6.6' },
} as const

/** Runs a command in a folder, answering what it said when it failed. */
export type Exec = (command: string, args: string[], cwd: string) => Promise<{ ok: true } | { ok: false; said: string }>

export const exec: Exec = (command, args, cwd) =>
	new Promise((done) => {
		execFile(command, args, { cwd, timeout: 300_000, maxBuffer: 16 * 1024 * 1024 }, (error, stdout, stderr) =>
			done(error ? { ok: false, said: `${stderr}\n${stdout}`.trim() || error.message } : { ok: true }),
		)
	})

/** Installs the script sandbox into a folder, once, and answers where its CLI is or why it could not. */
export async function installSandboxRuntime(
	folder: string,
	run: Exec = exec,
): Promise<{ cli: string } | { problem: string }> {
	const cli = join(folder, 'node_modules', '@anthropic-ai', 'sandbox-runtime', 'dist', 'cli.js')
	if (existsSync(cli)) return { cli }
	mkdirSync(folder, { recursive: true })
	writeFileSync(join(folder, 'package.json'), `${JSON.stringify(scriptSandboxManifest)}\n`)
	const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm'
	const installed = await run(npm, ['install', '--prefix', folder, '--no-audit', '--no-fund'], folder)
	if (!installed.ok)
		return { problem: `the script sandbox could not be installed: ${installed.said.split('\n').slice(-1)[0]}` }
	return { cli }
}
