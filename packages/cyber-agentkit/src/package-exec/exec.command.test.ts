import { type ChildProcess, spawn, spawnSync } from 'node:child_process'
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { build } from 'rolldown'
import { beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { splitExecArgv } from './exec.command.js'

/** The source, bundled once: loading it as TypeScript for every command would take over a second each time. */
let bundle: string
const bundled = (name: string) => JSON.stringify(pathToFileURL(join(bundle, `${name}.js`)).href)

beforeAll(async () => {
	bundle = mkdtempSync(join(tmpdir(), 'package-exec-bundle-'))
	await build({
		input: { cli: join(import.meta.dirname, '..', 'cli.ts'), exec: join(import.meta.dirname, 'index.ts') },
		platform: 'node',
		logLevel: 'silent',
		output: { dir: bundle, format: 'esm' },
	})
	writeFileSync(join(bundle, 'package.json'), '{ "type": "module" }')
}, 60_000)

/** A command that prints which copy it is and the arguments it got. */
const echo = (copy: string) =>
	`#!/usr/bin/env node\nconsole.log(JSON.stringify({ copy: ${JSON.stringify(copy)}, args: process.argv.slice(2) }))\n`

/**
 * A machine of its own: a home, a project, and a `PATH` of one folder that holds only Node and a fake `npm` and
 * `npx`. Each fake logs its arguments, so a test can show that nothing else of npm ran.
 */
let home: string
let project: string
let bin: string
let globalRoot: string
let npmLog: string

function writeExecutable(file: string, text: string, mode = 0o755) {
	mkdirSync(dirname(file), { recursive: true })
	writeFileSync(file, text)
	chmodSync(file, mode)
}

type Manifest = { name?: string; version?: string; bin?: unknown }

/** A package folder whose command is `cli.mjs`. */
function writePackage(folder: string, manifest: Manifest, script = echo(folder), mode = 0o755) {
	mkdirSync(folder, { recursive: true })
	writeFileSync(join(folder, 'package.json'), JSON.stringify({ bin: './cli.mjs', ...manifest }))
	writeExecutable(join(folder, 'cli.mjs'), script, mode)
	return folder
}

/** Records plugin folders as Claude Code does, under ids this test does not depend on. */
function installClaudePlugins(...folders: string[]) {
	mkdirSync(join(home, '.claude', 'plugins'), { recursive: true })
	const plugins = Object.fromEntries(
		folders.map((installPath, i) => [`plugin-${i}@market`, [{ scope: 'user', installPath, version: '0.0.1' }]]),
	)
	writeFileSync(join(home, '.claude', 'plugins', 'installed_plugins.json'), JSON.stringify({ version: 2, plugins }))
}

const claudePlugin = (version: string) => join(home, '.claude', 'plugins', 'cache', 'market', 'tool', version)

const environment = (extra: Record<string, string> = {}) => ({ HOME: home, PATH: bin, TMPDIR: tmpdir(), ...extra })

function mainFile(text: string) {
	const file = join(home, 'main.mjs')
	writeFileSync(file, text)
	return file
}

const cliMain = () =>
	mainFile(
		`import { run } from ${bundled('cli')}
process.exitCode = await run(process.argv, { name: 'cyber-agentkit', version: '0.0.0', root: ${JSON.stringify(home)} })
`,
	)

function exec(args: string[], { input = '', env = {} }: { input?: string; env?: Record<string, string> } = {}) {
	const ran = spawnSync(process.execPath, [cliMain(), 'exec', ...args], {
		cwd: project,
		env: environment(env),
		input,
		encoding: 'utf8',
	})
	const npm = existsSync(npmLog)
		? readFileSync(npmLog, 'utf8')
				.trim()
				.split('\n')
				.map((line) => JSON.parse(line) as string[])
		: []
	return { code: ran.status, stdout: ran.stdout, stderr: ran.stderr, npm }
}

const copyOf = (stdout: string) => (JSON.parse(stdout) as { copy: string }).copy
const lookup = ['npm', 'root', '-g']

beforeEach(() => {
	const machine = mkdtempSync(join(tmpdir(), 'package-exec-'))
	home = join(machine, 'home')
	project = join(machine, 'project', 'nested')
	bin = join(machine, 'bin')
	globalRoot = join(machine, 'global')
	npmLog = join(machine, 'npm.log')
	for (const dir of [home, project, bin, globalRoot]) mkdirSync(dir, { recursive: true })
	symlinkSync(process.execPath, join(bin, 'node'))
	const log = (name: string) =>
		`#!/usr/bin/env node\nimport { appendFileSync } from 'node:fs'\nappendFileSync(${JSON.stringify(npmLog)}, JSON.stringify([${JSON.stringify(name)}, ...process.argv.slice(2)]) + '\\n')\n`
	// Node reads a file with no extension as a module when it has `import` in it.
	writeExecutable(join(bin, 'npm'), `${log('npm')}console.log(${JSON.stringify(globalRoot)})\n`)
	writeExecutable(join(bin, 'npx'), `${log('npx')}console.log('from npx')\nprocess.exitCode = 9\n`)
})

// Windows has no `#!` line, execute bit, or signal; there upx runs the command, and has its own tests for it.
// Each test starts several processes, which a loaded machine can take seconds over.
describe.skipIf(process.platform === 'win32')('exec', { timeout: 60_000 }, () => {
	describe('which copy runs', () => {
		it('runs a copy only another harness installed as a plugin, with no package on PATH', () => {
			const plugin = writePackage(claudePlugin('2.3.0'), { name: 'tool', version: '2.3.0' })
			installClaudePlugins(plugin)

			// A Grok Build session: its own installs are `unsupported`, and it is skipped.
			const { code, stdout, npm } = exec(['tool@^2', 'hello'], { env: { GROK_AGENT: '1' } })
			expect({ code, stdout: JSON.parse(stdout), npm }).toEqual({
				code: 0,
				stdout: { copy: plugin, args: ['hello'] },
				npm: [lookup],
			})
		})

		it('finds a copy in the plugin cache of Codex and the record of Copilot CLI', () => {
			const codex = writePackage(join(home, '.codex', 'plugins', 'cache', 'market', 'one', '1.0.0'), {
				name: 'one',
				version: '1.0.0',
			})
			const copilot = writePackage(join(home, '.copilot', 'installed-plugins', 'two'), {
				name: 'two',
				version: '1.0.0',
			})
			writeFileSync(
				join(home, '.copilot', 'config.json'),
				JSON.stringify({ installedPlugins: [{ name: 'two', cache_path: copilot }] }),
			)

			expect(copyOf(exec(['one@1']).stdout)).toBe(codex)
			expect(copyOf(exec(['two@1']).stdout)).toBe(copilot)
		})

		it('searches node_modules at or above the folder, then the global folder, then plugins', () => {
			const manifest = { name: 'tool', version: '1.0.0' }
			const plugin = writePackage(claudePlugin('1.0.0'), manifest)
			installClaudePlugins(plugin)
			expect(copyOf(exec(['tool@1']).stdout)).toBe(plugin)

			const global = writePackage(join(globalRoot, 'tool'), manifest)
			expect(copyOf(exec(['tool@1']).stdout)).toBe(global)

			const local = writePackage(join(dirname(project), 'node_modules', 'tool'), manifest)
			expect(copyOf(exec(['tool@1']).stdout)).toBe(local)
		})

		it("takes the running harness's plugin before another harness's", () => {
			installClaudePlugins(writePackage(claudePlugin('1.0.0'), { name: 'tool', version: '1.0.0' }))
			const codex = writePackage(join(home, '.codex', 'plugins', 'cache', 'market', 'tool', '1.0.0'), {
				name: 'tool',
				version: '1.0.0',
			})
			expect(copyOf(exec(['tool@1'], { env: { CODEX_THREAD_ID: 'x' } }).stdout)).toBe(codex)
		})

		it('checks the range against the version in the folder, not the version the harness recorded', () => {
			const old = writePackage(claudePlugin('old'), { name: 'tool', version: '1.9.0' })
			const next = writePackage(claudePlugin('next'), { name: 'tool', version: '2.3.0' })
			installClaudePlugins(old, next)
			expect(copyOf(exec(['tool@^2']).stdout)).toBe(next)
			expect(exec(['--local-only', 'tool@^2.4']).code).toBe(127)
		})

		it('skips a prerelease, an unreadable package.json, another package, and a missing folder', () => {
			const broken = writePackage(claudePlugin('broken'), {})
			writeFileSync(join(broken, 'package.json'), '{ not json')
			const good = writePackage(claudePlugin('good'), { name: 'tool', version: '2.0.0' })
			installClaudePlugins(
				writePackage(claudePlugin('pre'), { name: 'tool', version: '2.1.0-beta.1' }),
				broken,
				writePackage(claudePlugin('other'), { name: 'other', version: '2.0.0' }),
				writePackage(claudePlugin('unversioned'), { name: 'tool' }),
				claudePlugin('gone'),
				good,
			)
			expect(copyOf(exec(['tool@^2']).stdout)).toBe(good)
		})

		it('skips a copy whose command file is missing, and says so on stderr', () => {
			const unbuilt = claudePlugin('unbuilt')
			mkdirSync(unbuilt, { recursive: true })
			writeFileSync(join(unbuilt, 'package.json'), JSON.stringify({ name: 'tool', version: '1.0.0', bin: 'no.mjs' }))
			const good = writePackage(claudePlugin('good'), { name: 'tool', version: '1.0.0' })
			installClaudePlugins(unbuilt, good)

			const { stdout, stderr } = exec(['tool@1'])
			expect(copyOf(stdout)).toBe(good)
			expect(stderr).toBe(`cyber-agentkit: skipped tool@1.0.0 in ${unbuilt}, its bin file is missing\n`)
		})

		it('goes on when an install record cannot be read', () => {
			mkdirSync(join(home, '.claude', 'plugins'), { recursive: true })
			writeFileSync(join(home, '.claude', 'plugins', 'installed_plugins.json'), '{ not json')
			expect(exec(['--local-only', 'tool@1']).code).toBe(127)
		})

		it('takes a scoped package', () => {
			const plugin = writePackage(claudePlugin('1.0.0'), { name: '@acme/tool', version: '1.0.0' })
			installClaudePlugins(plugin)
			expect(copyOf(exec(['@acme/tool@^1']).stdout)).toBe(plugin)
			expect(copyOf(exec(['@acme/tool']).stdout)).toBe(plugin)
		})
	})

	describe('which command of the package runs', () => {
		it('runs the one named after the package when it has several', () => {
			const plugin = writePackage(claudePlugin('1.0.0'), {
				name: '@acme/tool',
				version: '1.0.0',
				bin: { other: './none.mjs', tool: './cli.mjs' },
			})
			installClaudePlugins(plugin)
			expect(copyOf(exec(['@acme/tool@1']).stdout)).toBe(plugin)
		})

		it.each([
			['several with none named after the package', { a: './cli.mjs', b: './cli.mjs' }, 'multiple bins'],
			['none', undefined, 'declares no bin field'],
		])('refuses a package with %s, and runs nothing', (_, declared, message) => {
			installClaudePlugins(writePackage(claudePlugin('1.0.0'), { name: 'tool', version: '1.0.0', bin: declared }))
			const { code, stdout, stderr, npm } = exec(['tool@1'])
			expect({ code, stdout }).toEqual({ code: 1, stdout: '' })
			expect(stderr).toContain(message)
			expect(npm).toEqual([lookup])
		})
	})

	describe('a miss', () => {
		it('falls back to npx with the package as given, and passes on its exit code', () => {
			const { code, stdout, stderr, npm } = exec(['@acme/tool@^2.4', '--flag', 'a b'])
			expect({ code, stdout, npm }).toEqual({
				code: 9,
				stdout: 'from npx\n',
				npm: [lookup, ['npx', '--yes', '@acme/tool@^2.4', '--flag', 'a b']],
			})
			expect(stderr).toBe('cyber-agentkit: no installed @acme/tool satisfies "^2.4", using npx\n')
		})

		it('exits 127 under --local-only, and npm only names its global folder', () => {
			const { code, stdout, stderr, npm } = exec(['--local-only', 'tool@^2.4'])
			expect({ code, stdout, npm }).toEqual({ code: 127, stdout: '', npm: [lookup] })
			expect(stderr).toBe('cyber-agentkit: no installed tool satisfies "^2.4", skipped npx (--local-only)\n')
		})

		it('is what a tag gives, whatever is installed', () => {
			installClaudePlugins(writePackage(claudePlugin('1.0.0'), { name: 'tool', version: '1.0.0' }))
			expect(exec(['--local-only', 'tool@latest']).code).toBe(127)
		})

		it('refuses a malformed package, and runs nothing', () => {
			const { code, npm } = exec(['../tool@1'])
			expect({ code, npm }).toEqual({ code: 1, npm: [] })
		})

		it('reports a missing npx', () => {
			writeFileSync(join(bin, 'npx'), '')
			chmodSync(join(bin, 'npx'), 0o644)
			expect(exec(['tool@1']).code).toBe(1)
		})
	})

	describe('what passes through', () => {
		it('gives the command its arguments unchanged, with no shell in between', () => {
			installClaudePlugins(writePackage(claudePlugin('1.0.0'), { name: 'tool', version: '1.0.0' }))
			const args = [
				'--local-only',
				'--help',
				'--format',
				'json',
				'--',
				'$(touch pwned)',
				'; touch pwned',
				'`x`',
				'*',
				'',
				'a "b" \'c\'',
			]
			expect(JSON.parse(exec(['tool@1', ...args]).stdout).args).toEqual(args)
			expect(existsSync(join(project, 'pwned'))).toBe(false)
		})

		it('gives npx its arguments unchanged, with no shell in between', () => {
			exec(['tool@1', '$(touch pwned)', '; touch pwned'])
			expect(existsSync(join(project, 'pwned'))).toBe(false)
		})

		it('passes stdin, stderr, the folder, and the exit code through', () => {
			const script =
				"#!/usr/bin/env node\nlet text = ''\nfor await (const chunk of process.stdin) text += chunk\nconsole.log(text + process.cwd())\nconsole.error('problem')\nprocess.exitCode = 42\n"
			installClaudePlugins(writePackage(claudePlugin('1.0.0'), { name: 'tool', version: '1.0.0' }, script))
			const { code, stdout, stderr } = exec(['tool@1'], { input: 'input in ' })
			expect({ code, stdout, stderr }).toEqual({ code: 42, stdout: `input in ${project}\n`, stderr: 'problem\n' })
		})

		it('runs a command that lacks its execute bit', () => {
			const plugin = claudePlugin('1.0.0')
			installClaudePlugins(writePackage(plugin, { name: 'tool', version: '1.0.0' }, echo(plugin), 0o644))
			expect(copyOf(exec(['tool@1']).stdout)).toBe(plugin)
		})

		/** Starts `exec` on a command that runs until told to stop, and gives the process once the command is up. */
		async function start(script: string): Promise<ChildProcess> {
			installClaudePlugins(writePackage(claudePlugin('1.0.0'), { name: 'tool', version: '1.0.0' }, script))
			const running = spawn(process.execPath, [cliMain(), 'exec', 'tool@1'], {
				cwd: project,
				env: environment(),
				stdio: ['ignore', 'pipe', 'inherit'],
			})
			await new Promise((resolve) => running.stdout?.once('data', resolve))
			return running
		}
		const ended = (running: ChildProcess) =>
			new Promise((resolve) => running.once('close', (code, signal) => resolve({ code, signal })))

		it.each(['SIGINT', 'SIGTERM', 'SIGHUP'] as const)(
			'passes %s on and waits for the command to end',
			async (signal) => {
				const running = await start(
					`#!/usr/bin/env node\nprocess.on('${signal}', () => setTimeout(() => process.exit(7), 50))\nsetInterval(() => {}, 1000)\nconsole.log('up')\n`,
				)
				const end = ended(running)
				running.kill(signal)
				expect(await end).toEqual({ code: 7, signal: null })
			},
		)

		it('gives 128 plus the signal number when a signal ended the command', async () => {
			const running = await start("#!/usr/bin/env node\nsetInterval(() => {}, 1000)\nconsole.log('up')\n")
			const end = ended(running)
			running.kill('SIGTERM')
			expect(await end).toEqual({ code: 143, signal: null })
		})
	})

	it('runs from the library too, which prints nothing itself', () => {
		const main = mainFile(
			`import { execPackage } from ${bundled('exec')}\nconst notices = []\nconst ran = await execPackage('tool@^3', { localOnly: true, onNotice: (notice) => notices.push(notice) })\nconsole.log(JSON.stringify({ ran, notices }))\n`,
		)
		const ran = spawnSync(process.execPath, [main], { cwd: project, env: environment(), encoding: 'utf8' })
		expect(ran.stderr).toBe('')
		expect(JSON.parse(ran.stdout)).toEqual({
			ran: { kind: 'exit', code: 127 },
			notices: ['no installed tool satisfies "^3", skipped npx (--local-only)'],
		})
	})

	it('prints its own help when --help comes before the package, and refuses an unknown flag there', () => {
		expect(exec(['--help']).stdout).toContain('--local-only')
		expect(exec(['--locl-only', 'tool@1']).code).toBe(2)
		expect(exec([]).code).toBe(2)
	})
})

describe('splitExecArgv', () => {
	const split = (...args: string[]) => splitExecArgv(['node', 'cli', ...args])

	it('takes what follows the package off the command line', () => {
		expect(split('--format', 'json', 'exec', '--local-only', 'a@1', '--local-only', 'b')).toEqual({
			argv: ['node', 'cli', 'exec', 'a@1', '--format', 'json', '--local-only'],
			childArgs: ['--local-only', 'b'],
		})
	})

	it('leaves every other command line alone', () => {
		expect(split('reference', 'load', 'exec', 'x')).toBeUndefined()
		expect(split('exec', '--help')).toBeUndefined()
		expect(split()).toBeUndefined()
	})
})
