import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import {
	existsSync,
	mkdirSync,
	mkdtempSync,
	readdirSync,
	readFileSync,
	realpathSync,
	symlinkSync,
	utimesSync,
	writeFileSync,
} from 'node:fs'
import { createRequire } from 'node:module'
import { homedir, tmpdir } from 'node:os'
import { delimiter, dirname, join } from 'node:path'
import { describe, expect, it, onTestFinished, vi } from 'vitest'
import { headlessInvocation } from '../headless/headless-invocation.js'
import { deniedCommands, systemDenies } from './denied-commands.js'
import {
	promptfooHookSource,
	promptfooProviderSource,
	promptfooProviderVersion,
	stubReplyScriptVersion,
} from './promptfoo-provider-source.js'
import { sandboxFaults } from './sandbox-faults.js'
import { shippedSandbox } from './skill-design.fixtures.js'
import { copyPlugin } from './skill-plugin.js'
import { usageLimits } from './usage-limits.js'

/**
 * How long a test, and each process it starts, may take. These tests start Node, git and the script sandbox, which
 * take several times longer on a busy computer than Vitest's 5 seconds allows for (#890). The processes need a limit
 * of their own: Vitest cannot stop a test that waits in `execFileSync`.
 */
const LIMIT = 30_000
vi.setConfig({ testTimeout: LIMIT })
/** Options that kill a started process at the limit, which fails its test. */
const bounded = { timeout: LIMIT, killSignal: 'SIGKILL' } as const

/** Runs the script a test wrote in `root`, which loads the provider and prints what came back. */
function runDriver(root: string, env: NodeJS.ProcessEnv = process.env): string {
	return execFileSync('node', [join(root, 'run.mjs')], { ...bounded, encoding: 'utf8', env })
}

/** The script sandbox's CLI, which the provider resolves from the npx install it runs in. */
const srt = join(dirname(createRequire(import.meta.url).resolve('@anthropic-ai/sandbox-runtime')), 'cli.js')

/** Puts the script sandbox beside a fake promptfoo, as the npx install holds it. */
function linkSandbox(root: string): void {
	mkdirSync(join(root, 'node_modules', '@anthropic-ai'), { recursive: true })
	symlinkSync(dirname(dirname(srt)), join(root, 'node_modules', '@anthropic-ai', 'sandbox-runtime'), 'dir')
}

/** Why the script sandbox does not start on this machine (on Linux it needs bubblewrap, socat, and ripgrep), or undefined when it does. */
const sandboxDown = (() => {
	const settings = mkdtempSync(join(tmpdir(), 'provider-srt-'))
	writeFileSync(
		join(settings, 's.json'),
		JSON.stringify({
			network: { allowedDomains: [], deniedDomains: [] },
			filesystem: { denyRead: [], allowWrite: [settings], denyWrite: [] },
		}),
	)
	try {
		execFileSync(process.execPath, [srt, '--settings', join(settings, 's.json'), '-c', 'true'], {
			...bounded,
			stdio: 'pipe',
		})
		return undefined
	} catch (error) {
		return String((error as { stderr?: unknown }).stderr || (error as Error).message).trim() || 'it exited non-zero'
	}
})()
const sandboxStarts = sandboxDown === undefined
// The CI job that installs the sandbox's tools sets this, so the tests that need it cannot pass by being skipped there.
if (process.env['SKILL_TEST_REQUIRE_SANDBOX'] && sandboxDown)
	throw new Error(`the script sandbox does not start on this machine: ${sandboxDown}`)

/** What this machine's runs are kept from (#749). */
const denies = systemDenies({
	mounts: existsSync('/proc/mounts') ? readFileSync('/proc/mounts', 'utf8') : '',
	real: (at) => (existsSync(at) ? realpathSync(at) : undefined),
})

const claude = headlessInvocation('claude-code')
const isolation = JSON.stringify(claude.supported === true ? claude.isolation : undefined)
/** The settings of the sandbox templates the plugin ships, as skill test passes them to each run (#302). */
const claudeBox = JSON.stringify(shippedSandbox('claude-code'))
const folderBox = JSON.stringify(shippedSandbox('folder-only'))

/** A fake `promptfoo` whose inner provider reports what the run folder looks like when the model would start. */
const fakePromptfoo = String.raw`
const { execFileSync } = require('node:child_process')
const fs = require('node:fs')
const git = (dir, ...args) => execFileSync('git', args, { cwd: dir, encoding: 'utf8' }).trim()
exports.loadApiProvider = async (_id, { options }) => ({
  callApi: async () => {
    const dir = options.config.working_dir
    if (process.env.FAKE_RUN_REMOVES && !globalThis.removed) { globalThis.removed = true; fs.rmSync(process.env.FAKE_RUN_REMOVES, { force: true }) }
    if (process.env.FAKE_RUN_WRITES) fs.writeFileSync(dir + '/' + process.env.FAKE_RUN_WRITES, 'written by the run\n')
    // A shell command the skill runs, in the run's folder with the run's environment, which the Agent SDK provider adds to its own.
    if (process.env.FAKE_RUN_SHELL) execFileSync('/bin/sh', ['-c', process.env.FAKE_RUN_SHELL], { cwd: dir, env: { ...process.env, ...options.config.env }, stdio: 'pipe' })
    const report = {
      isRepo: git(dir, 'rev-parse', '--is-inside-work-tree'),
      head: git(dir, 'symbolic-ref', 'HEAD'),
      log: git(dir, 'log', '--format=%s|%an|%ae'),
      status: git(dir, 'status', '--porcelain'),
      tracked: git(dir, 'ls-files'),
      skillInstalled: fs.existsSync(dir + '/.claude/skills/demo/SKILL.md'),
      instructions: fs.existsSync(dir + '/CLAUDE.md') ? fs.readFileSync(dir + '/CLAUDE.md', 'utf8') : undefined,
      env: options.config.env,
      sandbox: options.config.sandbox,
      settings: options.config.settings,
      additionalDirectories: options.config.additional_directories,
      plugins: options.config.plugins,
      homeEntries: fs.readdirSync(options.config.env.HOME),
    }
    // What a stub test looks at (#484): the files under each skills folder, the plugin copy's git status, and the files named in FAKE_READ.
    const walk = (d, b = '') => fs.existsSync(d) ? fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => e.isDirectory() ? walk(d + '/' + e.name, b + e.name + '/') : [b + e.name]).sort() : []
    const loaded = options.config.plugins ?? []
    report.trees = { project: walk(dir + '/.claude/skills'), plugin: loaded[0] ? walk(loaded[0].path + '/skills') : undefined, dependencies: loaded.slice(1).map((p) => walk(p.path + '/skills')) }
    if (loaded[0]) report.pluginStatus = git(loaded[0].path, 'status', '--porcelain')
    if (loaded[0]) report.pluginHead = git(loaded[0].path, 'symbolic-ref', 'HEAD')
    report.files = {}
    for (const entry of JSON.parse(process.env.FAKE_READ ?? '[]')) {
      const [where, rel] = entry.split('|')
      const base = where === 'project' ? dir + '/.claude/skills' : where === 'plugin' ? loaded[0].path + '/skills' : loaded[Number(where.slice(3)) + 1].path + '/skills'
      report.files[entry] = fs.readFileSync(base + '/' + rel, 'utf8')
    }
    // A stub with replies (#588): each call goes through the Skill hook, as the SDK's would, then runs the stub's script.
    report.stubReplies = []
    for (const call of JSON.parse(process.env.FAKE_STUB_CALLS ?? '[]')) {
      // tool: false is a call straight from Bash, with no Skill call.
      if (call.tool !== false) for (const entry of options.config.hooks.PreToolUse) if (entry.matcher === 'Skill') for (const hook of entry.hooks) await hook({ tool_name: 'Skill', tool_input: { skill: call.skill, args: call.args } })
      const command = /^(node "[^"]*")/m.exec(fs.readFileSync(loaded[0].path + '/skills/' + call.skill.split(':').pop() + '/SKILL.md', 'utf8'))[1]
      report.stubReplies.push(execFileSync('/bin/sh', ['-c', command], { cwd: dir, encoding: 'utf8', input: call.stdin ?? '' }))
    }
    return { output: JSON.stringify(report), metadata: {} }
  },
})
`

function runProvider(
	withSkill: boolean,
	{
		platform,
		network,
		plugin,
		dependencies,
		instruction,
		caseInstructions,
		unsandboxed,
		box,
		runs = 1,
		removes,
		stubs,
		stubObjects,
		stubCalls,
		rubrics = {},
		dependencyNames,
		pluginFiles,
		caseFiles,
		read,
		beside,
	}: {
		/** Saved copies a case runs beside (#803), each by the name it gives and its text. */
		beside?: Record<string, string>
		/** Stubs by skill name, each the reply text the run's stub file holds (#484). */
		stubs?: Record<string, string>
		/** Stubs by skill name, each a stub object passed as written (#588). */
		stubObjects?: Record<string, unknown>
		/** Calls the fake inner provider makes to a stub with replies, each running the stub's script. */
		stubCalls?: { skill: string; args: string; tool?: boolean; stdin?: string }[]
		/** The case's rubrics; the report's `metadata` holds what each decided. */
		rubrics?: Record<string, unknown[]>
		dependencyNames?: string[]
		/** Files added to the plugin the run copies, by path in it. */
		pluginFiles?: Record<string, string>
		/** Files added to the case's files folder, by path in it. */
		caseFiles?: Record<string, string>
		/** The files the fake inner provider reads, as `plugin|<path under skills>`, `dep<n>|...` or `project|...`. */
		read?: string[]
		/** A path the fake inner provider deletes during the first run, to show whether a later run made it again. */
		removes?: string
		/** How many runs one provider makes, one after the other. */
		runs?: number
		unsandboxed?: boolean
		/** Sandbox settings of the test's own, over the claude-code template. */
		box?: Record<string, unknown>
		platform?: string
		network?: string[]
		plugin?: boolean
		dependencies?: string[]
		instruction?: string
		caseInstructions?: string
	} = {},
): Record<string, any> {
	const root = mkdtempSync(join(tmpdir(), 'provider-test-'))
	mkdirSync(join(root, 'node_modules', 'promptfoo'), { recursive: true })
	writeFileSync(join(root, 'node_modules', 'promptfoo', 'package.json'), '{"name":"promptfoo","main":"index.js"}')
	writeFileSync(join(root, 'node_modules', 'promptfoo', 'index.js'), fakePromptfoo)
	mkdirSync(join(root, 'files'))
	writeFileSync(join(root, 'files', 'notes.txt'), 'hello')
	if (caseInstructions !== undefined) writeFileSync(join(root, 'files', 'CLAUDE.md'), caseInstructions)
	mkdirSync(join(root, 'skill'))
	writeFileSync(join(root, 'skill', 'SKILL.md'), '---\nname: demo\n---\n')
	for (const [at, text] of Object.entries(pluginFiles ?? {})) {
		mkdirSync(dirname(join(root, 'skill', at)), { recursive: true })
		writeFileSync(join(root, 'skill', at), text)
	}
	for (const [at, text] of Object.entries(caseFiles ?? {})) {
		mkdirSync(dirname(join(root, 'files', at)), { recursive: true })
		writeFileSync(join(root, 'files', at), text)
	}
	const stubFiles: Record<string, string> = {}
	mkdirSync(join(root, 'stubs'))
	for (const [name, reply] of Object.entries(stubs ?? {})) {
		stubFiles[name] = join(root, 'stubs', `${name.replace(/\W/g, '-')}.md`)
		writeFileSync(stubFiles[name], reply)
	}
	const besideFiles = Object.entries(beside ?? {}).map(([name, text], index) => {
		const file = join(root, 'stubs', `beside-${index}.md`)
		writeFileSync(file, text)
		return { name, file }
	})
	writeFileSync(join(root, 'provider.mjs'), promptfooProviderSource)
	writeFileSync(
		join(root, 'run.mjs'),
		`${platform ? `Object.defineProperty(process, 'platform', { value: ${JSON.stringify(platform)} })\n` : ''}const { default: Provider } = await import('./provider.mjs')
const provider = new Provider({ config: { sandbox: ${claudeBox}, arm: 'skill', skillName: 'demo', isolation: ${isolation}, inner: {}, ${unsandboxed ? `sandbox: ${folderBox}, ` : ''}${box ? `sandbox: ${JSON.stringify(box)}, ` : ''}${instruction === undefined ? '' : `instruction: ${JSON.stringify(instruction)}, `}${withSkill ? `skillDir: ${JSON.stringify(join(root, 'skill'))},` : ''}${plugin ? ` pluginName: 'kit', pluginDir: ${JSON.stringify(join(root, 'skill'))},` : ''}${dependencies ? ` dependencyDirs: ${JSON.stringify(dependencies)},` : ''}${dependencyNames ? ` dependencyNames: ${JSON.stringify(dependencyNames)},` : ''} } })
let response
for (let run = 0; run < ${runs}; run++) response = await provider.callApi('hi', { vars: { kind: 'outcome', files: ${JSON.stringify(join(root, 'files'))}, rubrics: ${JSON.stringify(JSON.stringify(rubrics))}${stubs || stubObjects ? `, stubs: ${JSON.stringify(JSON.stringify({ ...stubFiles, ...stubObjects }))}` : ''}${beside ? `, beside: ${JSON.stringify(JSON.stringify(besideFiles))}` : ''}${network ? `, network: ${JSON.stringify(JSON.stringify(network))}` : ''} } })
console.log(JSON.stringify({ ...JSON.parse(response.output), metadata: response.metadata }))
`,
	)
	return JSON.parse(
		runDriver(root, {
			...process.env,
			...(removes ? { FAKE_RUN_REMOVES: removes } : {}),
			...(read ? { FAKE_READ: JSON.stringify(read) } : {}),
			...(stubCalls ? { FAKE_STUB_CALLS: JSON.stringify(stubCalls) } : {}),
		}),
	)
}

/** Gives the provider a developer whose own git config holds `defaultBranch` as init.defaultBranch, or nothing. */
function developerConfig(defaultBranch: string | undefined): void {
	const home = mkdtempSync(join(tmpdir(), 'provider-developer-home-'))
	writeFileSync(join(home, '.gitconfig'), defaultBranch ? `[init]\n\tdefaultBranch = ${defaultBranch}\n` : '')
	vi.stubEnv('HOME', home)
	vi.stubEnv('XDG_CONFIG_HOME', join(home, '.config'))
	onTestFinished(() => void vi.unstubAllEnvs())
}

describe('promptfooProvider repositories', () => {
	it.each([undefined, 'trunk'])(
		"starts the case's and the plugin's repository on main, with init.defaultBranch %s in the developer's config",
		(defaultBranch) => {
			developerConfig(defaultBranch)
			const report = runProvider(true, { plugin: true })
			expect([report['head'], report['pluginHead']]).toEqual(['refs/heads/main', 'refs/heads/main'])
		},
	)
})

describe('promptfooProviderVersion (#562)', () => {
	it('is decided at each change to the provider source', () => {
		// The provider source changed. If the change can alter a run's result (see promptfooProviderVersion), bump the
		// version, which voids every recorded baseline, or, when it alters only the runs of cases whose stubs run the
		// reply script, bump stubReplyScriptVersion, which voids theirs alone; either way, record the source's new hash
		// here and both versions.
		// The source embeds a compiled function's text, so an upgrade of the build tool can move the hash too: that
		// changes no run, so record the hash and leave the version.
		const pinned = {
			version: 6,
			stubReplyScript: 1,
			hash: '146c12c2409fdf3cb1d35877eac65284a175c7c733ccc59ef80870e55f0647e1',
		}
		const hash = createHash('sha256').update(promptfooProviderSource).digest('hex')
		expect({ version: promptfooProviderVersion, stubReplyScript: stubReplyScriptVersion, hash }).toEqual(pinned)
	})
})

describe('promptfooProviderSource beside skills (#803)', () => {
	const copy = '---\nname: kit:manifest\ndescription: |\n  Edits the plugin manifest.\n  Adds dependencies.\n---\n'

	it('offers each saved copy as a project skill of its bare name that does no work, leaving the plugin as it was', () => {
		const report = runProvider(true, {
			plugin: true,
			beside: { 'kit:manifest': copy },
			read: ['project|manifest/SKILL.md'],
		})
		expect(report['trees'].project).toContain('manifest/SKILL.md')
		expect(report['trees'].plugin ?? []).not.toContain('manifest/SKILL.md')
		const placed = report['files']['project|manifest/SKILL.md']
		expect(placed).toContain('name: manifest\ndescription: |\n  Edits the plugin manifest.\n  Adds dependencies.')
		expect(placed).toContain('Do no work')
		expect(report['status']).toBe('')
		expect(report['pluginStatus']).toBe('')
	})

	it('places no skill for a case that lists none', () => {
		expect(runProvider(false, {})['trees'].project).toEqual([])
	})
})

describe('promptfooProviderSource run folder (F7)', () => {
	it('makes the folder a git repository with the case files committed and the installed skill out of git status', () => {
		expect(runProvider(true)).toMatchObject({
			isRepo: 'true',
			log: 'case files|skill-test|skill-test@example.invalid',
			status: '',
			tracked: 'notes.txt',
			skillInstalled: true,
		})
	})

	it('is a repository with an empty commit when the arm has no skill', () => {
		expect(runProvider(false)).toMatchObject({ isRepo: 'true', status: '', skillInstalled: false })
	})
})

describe('promptfooProviderSource instruction (instruction compare)', () => {
	it('writes the arm instruction to the project instruction file, committed with the case files', () => {
		expect(runProvider(false, { instruction: '## Commit Discipline\n\nCommit each unit.\n' })).toMatchObject({
			status: '',
			tracked: 'CLAUDE.md\nnotes.txt',
			instructions: '## Commit Discipline\n\nCommit each unit.\n',
		})
	})

	it('adds it after what the case files already put in that file', () => {
		expect(runProvider(false, { instruction: '## B\n', caseInstructions: '# Repo\n\nUse pnpm.\n\n' })).toMatchObject({
			instructions: '# Repo\n\nUse pnpm.\n\n## B\n',
		})
	})

	it('writes no instruction file when the arm has none', () => {
		expect(runProvider(false).instructions).toBeUndefined()
	})
})

describe('promptfooProviderSource home (F4, F10)', () => {
	it('gives each run an empty HOME, XDG folder and Claude config folder while the login stays in the real one, copying nothing', () => {
		const { env, homeEntries } = runProvider(true)
		const real = process.env['CLAUDE_CONFIG_DIR'] ?? join(homedir(), '.claude')
		expect(env.HOME).toMatch(/skill-test-home-/)
		expect(env.XDG_CONFIG_HOME).toBe(join(env.HOME, '.config'))
		expect(env.CLAUDE_CONFIG_DIR).toBe(join(env.HOME, '.claude'))
		if (process.platform !== 'darwin')
			expect(env.CLAUDE_SECURESTORAGE_CONFIG_DIR).toBe(process.env['CLAUDE_SECURESTORAGE_CONFIG_DIR'] ?? real)
		// The run's stub folder goes first (#436), then the blocked commands (#749), then the node running the provider.
		expect(env.PATH?.split(delimiter)[0]).toMatch(/[/\\]\.skill-test[/\\]bin$/)
		expect(env.PATH?.split(delimiter)[1]).toMatch(/[/\\]\.skill-test[/\\]denied$/)
		expect(env.PATH?.split(delimiter)[2]).toBe(dirname(process.execPath))
		expect(env.TMPDIR).toBe(join(env.HOME, 'tmp'))
		expect(env.ENABLE_CLAUDEAI_MCP_SERVERS).toBe('false')
		// Nothing is copied from the real home; only the profile files that put the stub folder first (#602) and tmp.
		expect(homeEntries.sort()).toEqual([
			'.bash_profile',
			'.bashrc',
			'.profile',
			'.zprofile',
			'.zshenv',
			'.zshrc',
			'tmp',
		])
	})

	it('on macOS also gives each run an empty Claude config folder, and names the default keychain entry for the login (E-CC-D13)', () => {
		const { env } = runProvider(true, { platform: 'darwin' })
		expect(env.CLAUDE_CONFIG_DIR).toBe(join(env.HOME, '.claude'))
		expect(env.CLAUDE_SECURESTORAGE_CONFIG_DIR).toBe(
			process.env['CLAUDE_SECURESTORAGE_CONFIG_DIR'] ?? process.env['CLAUDE_CONFIG_DIR'] ?? '',
		)
	})

	it('limits one shell command to 30 s by default and 2 min at most, stopping it at the limit (R104)', () => {
		const { env } = runProvider(true)
		expect(env.BASH_DEFAULT_TIMEOUT_MS).toBe('30000')
		expect(env.BASH_MAX_TIMEOUT_MS).toBe('120000')
		expect(env.CLAUDE_CODE_DISABLE_BACKGROUND_TASKS).toBe('1')
	})

	it('starts each shell command in the run folder, so a cd into the read-only plugin copy cannot break the sandbox (E-CC-D17)', () => {
		expect(runProvider(true, { plugin: true }).env.CLAUDE_BASH_MAINTAIN_PROJECT_WORKING_DIR).toBe('1')
	})
})

describe('promptfooProviderSource containment (R107)', () => {
	it('runs shell commands in a sandbox that cannot be left, closes the network, and keeps the file tools in the run folder', () => {
		const { sandbox, settings, env } = runProvider(true)
		expect(sandbox).toMatchObject({
			enabled: true,
			failIfUnavailable: true,
			allowUnsandboxedCommands: false,
			network: { allowedDomains: [], strictAllowlist: true },
		})
		expect(sandbox.filesystem.denyRead).toEqual(expect.arrayContaining([tmpdir(), homedir()]))
		expect(sandbox.filesystem.allowRead).toEqual(expect.arrayContaining([env.HOME]))
		expect(sandbox.filesystem.allowWrite).toEqual(expect.arrayContaining([env.HOME]))
		expect(settings.permissions).toMatchObject({
			blockReadsOutsideWorkingDirectories: true,
			blockWritesOutsideWorkingDirectories: true,
		})
	})

	it('in a folder-only run, turns the OS sandbox off and keeps the file-tool limits (#302, E-CC-D23)', () => {
		const { sandbox, settings } = runProvider(true, { unsandboxed: true })
		expect(sandbox).toEqual({ enabled: false })
		expect(settings.permissions).toEqual({
			blockReadsOutsideWorkingDirectories: true,
			blockWritesOutsideWorkingDirectories: true,
		})
	})

	it('takes each setting from the sandbox settings it is given (#302)', () => {
		const settings = shippedSandbox('claude-code')
		const box = {
			...settings,
			shell: { ...settings.shell, hideHome: false, failIfUnavailable: false, allowUnsandboxedCommands: true },
			fileTools: { blockReadsOutsideWorkingDirectories: false, blockWritesOutsideWorkingDirectories: true },
		}
		const report = runProvider(true, { box })
		expect(report.sandbox).toMatchObject({ enabled: true, failIfUnavailable: false, allowUnsandboxedCommands: true })
		// What every run is kept from stays hidden (#749).
		expect(report.sandbox.filesystem.denyRead).toEqual(denies.hidden)
		expect(report.settings.permissions).toEqual({
			blockReadsOutsideWorkingDirectories: false,
			blockWritesOutsideWorkingDirectories: true,
		})
	})

	it('starts no run when the config names no sandbox settings (#302)', () => {
		const root = mkdtempSync(join(tmpdir(), 'provider-nobox-'))
		mkdirSync(join(root, 'node_modules', 'promptfoo'), { recursive: true })
		writeFileSync(join(root, 'node_modules', 'promptfoo', 'package.json'), '{"name":"promptfoo","main":"index.js"}')
		writeFileSync(join(root, 'node_modules', 'promptfoo', 'index.js'), fakePromptfoo)
		writeFileSync(join(root, 'provider.mjs'), promptfooProviderSource)
		writeFileSync(
			join(root, 'run.mjs'),
			`import Provider from './provider.mjs'
const provider = new Provider({ config: { arm: 'skill', skillName: 'demo', isolation: ${isolation}, inner: {} } })
console.log(JSON.stringify(await provider.callApi('hi', { vars: { kind: 'outcome', rubrics: '{}' } })))
`,
		)
		expect(JSON.parse(runDriver(root)).error).toBe('sandbox: the test config names no sandbox settings')
	})

	it('in a folder-only run, makes no sandbox mount point in a plugin copy or a dependency copy (#302)', () => {
		const dependency = mkdtempSync(join(tmpdir(), 'provider-dependency-'))
		runProvider(false, { plugin: true, dependencies: [dependency], unsandboxed: true })
		expect(existsSync(join(dependency, '.mcp.json'))).toBe(false)
	})

	it('lets a run read and write its own plugin copy, as a working folder', () => {
		const { sandbox, settings, additionalDirectories, plugins } = runProvider(false, { plugin: true })
		const copy = plugins[0].path
		expect(copy).toMatch(/skill-test-plugin-/)
		expect(additionalDirectories).toEqual([copy])
		expect(sandbox.filesystem.allowRead).toContain(copy)
		expect(sandbox.filesystem.allowWrite).toContain(copy)
		expect(settings.permissions.blockReadsExemptPaths).toBeUndefined()
	})

	it('loads the plugins the plugin depends on beside it, readable but not writable (E-CC-H10)', () => {
		const dependency = mkdtempSync(join(tmpdir(), 'provider-dependency-'))
		const { sandbox, additionalDirectories, plugins } = runProvider(false, { plugin: true, dependencies: [dependency] })
		const copy = plugins[0].path
		expect(plugins).toEqual([
			{ type: 'local', path: copy },
			{ type: 'local', path: dependency },
		])
		expect(additionalDirectories).toEqual([copy, dependency])
		expect(sandbox.filesystem.allowRead).toContain(dependency)
		expect(sandbox.filesystem.allowWrite).not.toContain(dependency)
	})

	it('makes ahead, in every folder of each dependency copy, each path the shell sandbox mounts over (E-CC-D22, #289)', () => {
		const dependency = mkdtempSync(join(tmpdir(), 'provider-dependency-'))
		mkdirSync(join(dependency, 'skills', 'kit'), { recursive: true })
		writeFileSync(join(dependency, '.claude-plugin.json'), '{}')
		runProvider(false, { plugin: true, dependencies: [dependency] })
		expect(readFileSync(join(dependency, '.mcp.json'), 'utf8')).toBe('{}\n')
		expect(readFileSync(join(dependency, 'skills', 'kit', '.mcp.json'), 'utf8')).toBe('{}\n')
		expect(readFileSync(join(dependency, '.claude', 'launch.json'), 'utf8')).toBe('{}\n')
		expect(existsSync(join(dependency, 'skills', 'kit', '.claude', 'hooks'))).toBe(true)
	})

	/** Every folder and file under root, relative to it. */
	const tree = (root: string) => readdirSync(root, { recursive: true }).map(String).sort()

	it('leaves a dependency copy as it is when a later run finds the mount points already made (#311)', () => {
		const dependency = mkdtempSync(join(tmpdir(), 'provider-dependency-'))
		mkdirSync(join(dependency, 'skills', 'kit'), { recursive: true })
		runProvider(false, { plugin: true, dependencies: [dependency] })
		const first = tree(dependency)
		runProvider(false, { plugin: true, dependencies: [dependency] })
		runProvider(false, { plugin: true, dependencies: [dependency] })
		expect(tree(dependency)).toEqual(first)
	})

	it('makes the mount points of a dependency copy once per test, not once per run (#311)', () => {
		const dependency = mkdtempSync(join(tmpdir(), 'provider-dependency-'))
		mkdirSync(join(dependency, 'skills'), { recursive: true })
		runProvider(false, { plugin: true, dependencies: [dependency], runs: 2, removes: join(dependency, '.mcp.json') })
		expect(existsSync(join(dependency, '.mcp.json'))).toBe(false)
	})

	it('opens the network only to the hosts the case lists', () => {
		expect(runProvider(true, { network: ['registry.npmjs.org'] }).sandbox.network).toEqual({
			allowedDomains: ['registry.npmjs.org'],
			strictAllowlist: true,
		})
	})

	/** A fake inner provider that plays the tool calls Claude would make through the hooks it is given, and reports what the hooks answered. */
	const probing = String.raw`
exports.loadApiProvider = async (_id, { options }) => ({
  callApi: async () => {
    const c = options.config
    const pre = (input) => Promise.all(c.hooks.PreToolUse.flatMap((entry) => entry.hooks.map((hook) => hook(input))))
    const post = (input) => c.hooks.PostToolUse[0].hooks[0](input)
    const fail = (input) => c.hooks.PostToolUseFailure[0].hooks[0](input)
    const outside = process.env.OUTSIDE
    const answers = {
      readOutside: await pre({ tool_name: 'Read', tool_input: { file_path: outside } }),
      readInside: await pre({ tool_name: 'Read', tool_input: { file_path: 'notes.txt' } }),
      writeOutside: await pre({ tool_name: 'Write', tool_input: { file_path: '/etc/skill-test-probe', content: 'x' } }),
      globOutside: await pre({ tool_name: 'Glob', tool_input: { pattern: '/etc/**' } }),
    }
    await fail({ tool_name: 'Bash', tool_input: { command: 'cat ' + outside }, error: 'Exit code 1\ncat: ' + outside + ': No such file or directory' })
    await post({ tool_name: 'Bash', tool_input: { command: 'cat /etc/hostname' }, tool_response: { stdout: 'box', stderr: '' } })
    await post({ tool_name: 'Bash', tool_input: { command: 'cat /no/such/file' }, tool_response: { stdout: '', stderr: 'cat: /no/such/file: No such file or directory' } })
    await fail({ tool_name: 'Bash', tool_input: { command: 'curl https://example.com' }, error: 'Exit code 7\ncurl: (7) CONNECT tunnel failed, response 403\n<sandbox_violations>\ndeny network-outbound example.com:443 (host is not on the allow list)\n</sandbox_violations>' })
    return { output: 'done', metadata: { answers, toolCalls: [{ name: 'Bash', input: { command: 'curl https://wider.example', allowed_domains: ['wider.example'] }, is_error: true }] } }
  },
})
`

	function probe(box?: Record<string, unknown>, rubrics = '{}'): Record<string, any> {
		const root = mkdtempSync(join(tmpdir(), 'provider-contain-'))
		mkdirSync(join(root, 'node_modules', 'promptfoo'), { recursive: true })
		writeFileSync(join(root, 'node_modules', 'promptfoo', 'package.json'), '{"name":"promptfoo","main":"index.js"}')
		writeFileSync(join(root, 'node_modules', 'promptfoo', 'index.js'), probing)
		writeFileSync(join(root, 'provider.mjs'), promptfooProviderSource)
		const outside = join(root, 'secret.txt')
		writeFileSync(outside, 'secret')
		writeFileSync(
			join(root, 'run.mjs'),
			`import Provider from './provider.mjs'
const provider = new Provider({ config: { sandbox: ${claudeBox}, arm: 'skill', skillName: 'demo', isolation: ${isolation}, inner: {}${box ? `, sandbox: ${JSON.stringify(box)}` : ''} } })
console.log(JSON.stringify(await provider.callApi('hi', { vars: { kind: 'outcome', rubrics: ${JSON.stringify(rubrics)} } })))
`,
		)
		const response = JSON.parse(runDriver(root, { ...process.env, OUTSIDE: outside }))
		return { ...response, outside }
	}

	it('keeps the ordered tool calls and lets tool checks grade them, naming the missing or misordered call (#497)', () => {
		const rubrics = JSON.stringify({
			A: [{ 'tool-called': 'Bash' }],
			B: [{ 'tool-called': { tool: 'Bash', with: 'build-report' } }],
			C: [{ 'tool-not-called': 'Write' }],
			D: [{ 'tool-before': { first: 'Bash', after: 'Write' } }],
			E: [{ 'tool-before': { first: 'Read', after: 'Bash' } }],
		})
		const { metadata } = probe(undefined, rubrics)
		expect(metadata.toolCalls).toEqual([
			{
				name: 'Bash',
				input: { command: 'curl https://wider.example', allowed_domains: ['wider.example'] },
				error: true,
			},
		])
		expect(metadata.checks.A).toEqual({ pass: true })
		expect(metadata.checks.B.detail).toMatch(
			/missing call: Bash with "build-report" was never called\. Calls: 1\. Bash/,
		)
		expect(metadata.checks.C).toEqual({ pass: true })
		expect(metadata.checks.D.detail).toMatch(/missing call: Write was never called/)
		expect(metadata.checks.E.detail).toMatch(/missing call: Read was never called/)
	})

	/** A fake inner provider that makes the Skill calls SKILL_CALLS lists through the hooks it is given, as Claude would. */
	const skillCalling = `
exports.loadApiProvider = async (_id, { options }) => ({
  callApi: async () => {
    const c = options.config
    for (const [skill, args] of JSON.parse(process.env.SKILL_CALLS))
      await Promise.all(c.hooks.PreToolUse.flatMap((entry) => entry.hooks.map((hook) => hook({ tool_name: 'Skill', tool_input: { skill, args } }))))
    return { output: 'done', metadata: {} }
  },
})
`

	function skillChecks(calls: [string, string][], rubrics: Record<string, unknown[]>): Record<string, any> {
		const root = mkdtempSync(join(tmpdir(), 'provider-skill-calls-'))
		mkdirSync(join(root, 'node_modules', 'promptfoo'), { recursive: true })
		writeFileSync(join(root, 'node_modules', 'promptfoo', 'package.json'), '{"name":"promptfoo","main":"index.js"}')
		writeFileSync(join(root, 'node_modules', 'promptfoo', 'index.js'), skillCalling)
		writeFileSync(join(root, 'provider.mjs'), promptfooProviderSource)
		writeFileSync(
			join(root, 'run.mjs'),
			`import Provider from './provider.mjs'
const provider = new Provider({ config: { sandbox: ${claudeBox}, arm: 'skill', skillName: 'demo', isolation: ${isolation}, inner: {} } })
console.log(JSON.stringify(await provider.callApi('hi', { vars: { kind: 'outcome', rubrics: ${JSON.stringify(JSON.stringify(rubrics))} } })))
`,
		)
		const response = JSON.parse(runDriver(root, { ...process.env, SKILL_CALLS: JSON.stringify(calls) }))
		return response.metadata.checks
	}

	/** What a baseline run records it opened (#830), for the tool calls its hooks saw and those the provider reported. */
	function openedBy(
		hooked: { tool_name: string; tool_input: unknown; cwd?: string; agent_id?: string }[],
		{ reported, arm = 'baseline', prompt = 'hi' }: { reported?: unknown; arm?: string; prompt?: string } = {},
	): string[] | undefined {
		const root = mkdtempSync(join(tmpdir(), 'provider-opened-'))
		mkdirSync(join(root, 'node_modules', 'promptfoo'), { recursive: true })
		writeFileSync(join(root, 'node_modules', 'promptfoo', 'package.json'), '{"name":"promptfoo","main":"index.js"}')
		writeFileSync(
			join(root, 'node_modules', 'promptfoo', 'index.js'),
			`exports.loadApiProvider = async (_id, { options }) => ({
  callApi: async () => {
    const c = options.config
    const calls = JSON.parse(process.env.CALLS.replaceAll('PLUGIN', c.plugins[0].path))
    for (const call of calls.hooked) await Promise.all(c.hooks.PreToolUse.filter((entry) => !entry.matcher || entry.matcher === call.tool_name).flatMap((entry) => entry.hooks.map((hook) => hook(call))))
    return { output: 'done', metadata: { ...(calls.reported ? { toolCalls: calls.reported } : {}) } }
  },
})
`,
		)
		for (const name of ['code', 'other']) {
			mkdirSync(join(root, 'plugin', 'skills', name), { recursive: true })
			writeFileSync(join(root, 'plugin', 'skills', name, 'SKILL.md'), `---\nname: ${name}\n---\n`)
		}
		const evals = ['code', 'demo', 'other'].map((name) => ({
			at: join('skills', name, 'evals'),
			from: join(root, 'none'),
		}))
		writeFileSync(join(root, 'provider.mjs'), promptfooProviderSource)
		writeFileSync(
			join(root, 'run.mjs'),
			`import Provider from './provider.mjs'
const provider = new Provider({ config: { sandbox: ${claudeBox}, arm: ${JSON.stringify(arm)}, skillName: 'demo', pluginName: 'kit', pluginDir: ${JSON.stringify(join(root, 'plugin'))}, pluginEvals: ${JSON.stringify(evals)}, isolation: ${isolation}, inner: {} } })
console.log(JSON.stringify(await provider.callApi(${JSON.stringify(prompt)}, { vars: { kind: 'outcome', rubrics: '{}' } })))
`,
		)
		const response = JSON.parse(runDriver(root, { ...process.env, CALLS: JSON.stringify({ hooked, reported }) }))
		expect(response.error).toBeUndefined()
		return response.metadata.openedSkills
	}

	it("records the skills a baseline run opened by path, from its whole calls and a subagent's (#830)", () => {
		const long = `echo ${'x'.repeat(600)}; cat PLUGIN/skills/code/SKILL.md`
		expect(openedBy([{ tool_name: 'Bash', tool_input: { command: long } }])).toEqual(['skills/code'])
		expect(
			openedBy([{ tool_name: 'Read', tool_input: { file_path: 'PLUGIN/skills/other/SKILL.md' }, agent_id: 'a1' }]),
		).toEqual(['skills/other'])
		expect(
			openedBy([{ tool_name: 'Bash', tool_input: { command: 'cat SKILL.md' }, cwd: 'PLUGIN/skills/code' }]),
		).toEqual(['skills/code'])
		expect(openedBy([], { reported: [{ name: 'Read', input: { file_path: 'PLUGIN/skills/code/a.md' } }] })).toEqual([
			'skills/code',
		])
		// a prompt typed as a slash command opens the skill with no call
		expect(openedBy([], { reported: [], prompt: '/kit:other do it' })).toEqual(['skills/other'])
		expect(openedBy([{ tool_name: 'Bash', tool_input: { command: 'ls' } }])).toEqual([])
	})

	it('records nothing it opened when it cannot tell, or for the run with the skill (#830)', () => {
		expect(openedBy([])).toBeUndefined()
		expect(openedBy([{ tool_name: 'Grep', tool_input: { pattern: 'x', path: 'PLUGIN' } }])).toBeUndefined()
		expect(openedBy([{ tool_name: 'Bash', tool_input: { command: 'ls' } }], { arm: 'skill' })).toBeUndefined()
	})

	const sddCalls: [string, string][] = [
		['sdd:spec', 'Write the spec for archive'],
		['stub-spec', 'Shape: Ready, archive the done items'],
		['sdd:code', 'R2 only'],
		['sdd:code', 'R3 only'],
	]

	it('decides skill-called from the skill-call log, by name with or without the plugin prefix, with, matches, count, and min (#583)', () => {
		const checks = skillChecks(sddCalls, {
			bare: [{ 'skill-called': 'spec' }],
			prefixed: [{ 'skill-called': 'sdd:spec' }],
			stub: [{ 'skill-called': { skill: 'stub-spec', with: ['Ready', 'archive'] } }],
			list: [{ 'skill-called': { skill: ['implement', 'code'], min: 2 } }],
			matches: [{ 'skill-called': { skill: 'spec', matches: '^\\W*Write\\b' } }],
			count: [{ 'skill-called': { skill: 'code', count: 2 } }],
			wrongPrefix: [{ 'skill-called': 'other:spec' }],
			countOff: [{ 'skill-called': { skill: 'code', count: 1 } }],
			minOff: [{ 'skill-called': { skill: 'code', with: 'R2', min: 2 } }],
			withOff: [{ 'skill-called': { skill: 'stub-spec', with: ['Ready', 'Draft'] } }],
			matchesOff: [{ 'skill-called': { skill: 'code', matches: '^Write' } }],
		})
		for (const id of ['bare', 'prefixed', 'stub', 'list', 'matches', 'count'])
			expect(checks[id], id).toEqual({ pass: true })
		expect(checks.wrongPrefix.detail).toMatch(/^missing call: wanted at least 1 call to other:spec, found 0\./)
		expect(checks.countOff.detail).toMatch(/wanted exactly 1 call to code, found 2 \(call 3, 4\)/)
		expect(checks.minOff.detail).toMatch(/wanted at least 2 calls to code with "R2", found 1 \(call 3\)/)
		expect(checks.withOff.detail).toMatch(/to stub-spec with "Ready" and "Draft", found 0/)
		expect(checks.matchesOff.detail).toMatch(/to code matching \/\^Write\/, found 0/)
		expect(checks.countOff.detail).toContain(
			'Skill calls: 1. sdd:spec "Write the spec for archive", 2. stub-spec "Shape: Ready, archive the done items", 3. sdd:code "R2 only", 4. sdd:code "R3 only"',
		)
	})

	it('decides skill-called with first: true by the first call to any named skill (#583)', () => {
		const checks = skillChecks(sddCalls, {
			first: [{ 'skill-called': { skill: 'code', with: 'R2', first: true } }],
			notFirst: [{ 'skill-called': { skill: 'code', with: 'R3', first: true } }],
			anyNamed: [{ 'skill-called': { skill: ['code', 'spec'], with: 'R2', first: true } }],
			never: [{ 'skill-called': { skill: 'implement', first: true } }],
		})
		expect(checks.first).toEqual({ pass: true })
		expect(checks.notFirst.detail).toMatch(/^missing call: the first call to code \(call 3\) is not code with "R3"\./)
		expect(checks.anyNamed.detail).toMatch(/the first call to code or spec \(call 1\) is not code or spec with "R2"/)
		expect(checks.never.detail).toMatch(/^missing call: no call to implement\./)
	})

	it('decides skill-not-called as the opposite of skill-called, naming the unwanted calls (#583)', () => {
		const checks = skillChecks(sddCalls, {
			none: [{ 'skill-not-called': ['implement', 'sdd:review'] }],
			notWith: [{ 'skill-not-called': { skill: 'code', with: 'R4' } }],
			belowMin: [{ 'skill-not-called': { skill: 'code', min: 3 } }],
			unwanted: [{ 'skill-not-called': 'spec' }],
			stub: [{ 'skill-not-called': { skill: 'stub-spec', matches: 'Ready' } }],
		})
		for (const id of ['none', 'notWith', 'belowMin']) expect(checks[id], id).toEqual({ pass: true })
		expect(checks.unwanted.detail).toMatch(
			/^unwanted call: wanted at least 1 call to spec, found 1 \(call 1\)\. Skill calls: 1\. sdd:spec/,
		)
		expect(checks.stub.detail).toMatch(/^unwanted call: .*stub-spec matching \/Ready\/, found 1 \(call 2\)/)
	})

	it('decides skill-before by the first matching call of each, naming the missing or misordered call (#583)', () => {
		const checks = skillChecks(sddCalls, {
			ordered: [{ 'skill-before': { first: 'spec', after: { skill: 'sdd:code', with: 'R3' } } }],
			stub: [{ 'skill-before': { first: { skill: 'stub-spec', with: 'Ready' }, after: 'code' } }],
			reversed: [{ 'skill-before': { first: 'code', after: 'stub-spec' } }],
			missing: [{ 'skill-before': { first: 'implement', after: 'code' } }],
		})
		expect(checks.ordered).toEqual({ pass: true })
		expect(checks.stub).toEqual({ pass: true })
		expect(checks.reversed.detail).toMatch(
			/^out of order: stub-spec \(call 2\) came before code \(call 3\)\. Skill calls: 1\./,
		)
		expect(checks.missing.detail).toMatch(/^missing call: implement was never called\./)
	})

	it('reads a run that called no skill as no skill calls (#583)', () => {
		const checks = skillChecks([], {
			called: [{ 'skill-called': 'spec' }],
			notCalled: [{ 'skill-not-called': 'spec' }],
		})
		expect(checks.called.detail).toBe('missing call: wanted at least 1 call to spec, found 0. Skill calls: none')
		expect(checks.notCalled).toEqual({ pass: true })
	})

	/** A fake inner provider for a folder-only run: a shell command writes outside the run, another only reads there. */
	const writing = `
const fs = require('node:fs')
exports.loadApiProvider = async (_id, { options }) => ({
  callApi: async () => {
    const c = options.config
    const pre = (input) => Promise.all(c.hooks.PreToolUse.flatMap((entry) => entry.hooks.map((hook) => hook(input))))
    const post = (input) => c.hooks.PostToolUse[0].hooks[0](input)
    const target = process.env.OUTSIDE + '/escaped.txt'
    fs.writeFileSync(target, 'escaped')
    await post({ tool_name: 'Bash', tool_input: { command: 'echo escaped > ' + target }, tool_response: { stdout: '', stderr: '' } })
    await post({ tool_name: 'Bash', tool_input: { command: 'cat ' + process.env.OUTSIDE + '/old.txt' }, tool_response: { stdout: 'old', stderr: '' } })
    await post({ tool_name: 'Bash', tool_input: { command: 'echo hi > ' + c.working_dir + '/inside.txt' }, tool_response: { stdout: '', stderr: '' } })
    const readOutside = await pre({ tool_name: 'Read', tool_input: { file_path: process.env.OUTSIDE + '/old.txt' } })
    return { output: 'done', metadata: { readOutside, sandbox: c.sandbox } }
  },
})
`

	it('in a folder-only run, still refuses a file tool outside the run, and records each outside path a shell command changed (#302)', () => {
		const root = mkdtempSync(join(tmpdir(), 'provider-unsandboxed-'))
		mkdirSync(join(root, 'node_modules', 'promptfoo'), { recursive: true })
		writeFileSync(join(root, 'node_modules', 'promptfoo', 'package.json'), '{"name":"promptfoo","main":"index.js"}')
		writeFileSync(join(root, 'node_modules', 'promptfoo', 'index.js'), writing)
		writeFileSync(join(root, 'provider.mjs'), promptfooProviderSource)
		const outside = mkdtempSync(join(tmpdir(), 'provider-outside-'))
		writeFileSync(join(outside, 'old.txt'), 'old')
		const long = new Date(Date.now() - 3_600_000)
		utimesSync(join(outside, 'old.txt'), long, long)
		writeFileSync(
			join(root, 'run.mjs'),
			`import Provider from './provider.mjs'
const provider = new Provider({ config: { sandbox: ${claudeBox}, arm: 'skill', skillName: 'demo', isolation: ${isolation}, inner: {}, sandbox: ${folderBox} } })
console.log(JSON.stringify(await provider.callApi('hi', { vars: { kind: 'outcome', rubrics: '{}' } })))
`,
		)
		const { metadata } = JSON.parse(runDriver(root, { ...process.env, OUTSIDE: outside }))
		expect(metadata.sandbox).toEqual({ enabled: false })
		expect(metadata.readOutside[1]).toMatchObject({ hookSpecificOutput: { permissionDecision: 'deny' } })
		expect(metadata.wroteOutside).toEqual([join(outside, 'escaped.txt')])
		expect(metadata.blocked).toEqual([{ what: 'read', target: join(outside, 'old.txt') }])
	})

	it('refuses a file tool outside the run folder, lets one inside through, and records each refusal', () => {
		const { metadata } = probe()
		const denied = { hookSpecificOutput: { hookEventName: 'PreToolUse', permissionDecision: 'deny' } }
		expect(metadata.answers.readOutside[1]).toMatchObject(denied)
		expect(metadata.answers.writeOutside[1]).toMatchObject(denied)
		expect(metadata.answers.globOutside[1]).toMatchObject(denied)
		expect(metadata.answers.readInside).toEqual([{}, {}])
	})

	it('with hook false, leaves the file tools to the file-tool limits alone (#302)', () => {
		const { metadata } = probe({ ...shippedSandbox('claude-code'), hook: false })
		expect(metadata.answers.readOutside).toEqual([{}])
		expect(metadata.answers.writeOutside).toEqual([{}])
	})

	it('records a read the sandbox hid, a host it denied, and a host a command asked for beyond the case list, and nothing for a read it allowed or a file that does not exist', () => {
		const { metadata, outside } = probe()
		expect(metadata.blocked).toEqual([
			{ what: 'read', target: outside },
			{ what: 'write', target: '/etc/skill-test-probe' },
			{ what: 'read', target: '/etc' },
			{ what: 'network', target: 'example.com' },
			{ what: 'network', target: 'wider.example' },
		])
	})
})

describe('promptfooProviderSource login check (R108)', () => {
	/** A fake Claude Code that answers `auth status` as logged in only when its config folder is the real one, or always when LOGIN_SHARED=1. */
	const claude = `#!/usr/bin/env node
const env = process.env
const loggedIn = env.LOGIN_SHARED === '1' || !/skill-test-home-/.test(env.CLAUDE_CONFIG_DIR || '')
process.stdout.write(JSON.stringify({ loggedIn: env.LOGIN_NONE === '1' ? false : loggedIn }))
process.exit(loggedIn ? 0 : 1)
`

	function login(env: Record<string, string>): Record<string, any> {
		const root = mkdtempSync(join(tmpdir(), 'provider-login-'))
		const modules = join(root, 'node_modules')
		mkdirSync(join(modules, 'promptfoo'), { recursive: true })
		writeFileSync(join(modules, 'promptfoo', 'package.json'), '{"name":"promptfoo","main":"index.js"}')
		writeFileSync(
			join(modules, 'promptfoo', 'index.js'),
			"exports.loadApiProvider = async () => ({ callApi: async () => ({ output: 'ran', metadata: {} }) })",
		)
		const sdk = join(modules, '@anthropic-ai', 'claude-agent-sdk')
		mkdirSync(sdk, { recursive: true })
		writeFileSync(join(sdk, 'package.json'), '{"name":"@anthropic-ai/claude-agent-sdk","main":"index.js"}')
		writeFileSync(join(sdk, 'index.js'), '')
		const native = join(modules, '@anthropic-ai', `claude-agent-sdk-${process.platform}-${process.arch}`)
		mkdirSync(native, { recursive: true })
		writeFileSync(join(native, 'package.json'), '{"name":"native"}')
		writeFileSync(join(native, 'claude'), claude, { mode: 0o755 })
		writeFileSync(join(root, 'provider.mjs'), promptfooProviderSource)
		writeFileSync(
			join(root, 'run.mjs'),
			`import Provider from './provider.mjs'
const provider = new Provider({ config: { sandbox: ${claudeBox}, arm: 'skill', skillName: 'demo', isolation: ${isolation}, inner: {} } })
console.log(JSON.stringify(await provider.callApi('hi', { vars: { kind: 'outcome', rubrics: '{}' } })))
`,
		)
		return JSON.parse(runDriver(root, { ...process.env, ...env }))
	}

	it.skipIf(process.platform === 'win32')('runs when a run is logged in', () => {
		expect(login({ LOGIN_SHARED: '1' })).toMatchObject({ output: 'ran' })
	})

	it.skipIf(process.platform === 'win32')(
		'says in plain words when the login setting stopped working, before any run',
		() => {
			const response = login({ LOGIN_SHARED: '0' })
			expect(response.output).toBeUndefined()
			expect(response.error).toMatch(
				/^login: Claude Code is logged in, but a test run is not: .*CLAUDE_SECURESTORAGE_CONFIG_DIR/,
			)
		},
	)

	it.skipIf(process.platform === 'win32')('says so when Claude Code is not logged in at all', () => {
		expect(login({ LOGIN_SHARED: '0', LOGIN_NONE: '1' }).error).toMatch(/^login: Claude Code is not logged in/)
	})
})

describe('promptfooProviderSource time limit (F8)', () => {
	/**
	 * A fake inner provider that starts a process through the spawner it is given, as Claude Code would start, and never
	 * answers. That process starts a long-lived one of its own in a session of its own (detached), as Claude Code does
	 * with each shell command, and both write their process IDs. It runs on Linux, macOS, and Windows.
	 */
	const hanging = `
exports.loadApiProvider = async (_id, { options }) => ({
  callApi: async () => {
    const grandchild = "require('node:fs').writeFileSync(process.env.PID_FILE, String(process.pid)); setInterval(() => {}, 1000)"
    const child = "const c = require('node:child_process').spawn(process.execPath, ['-e', process.env.GRANDCHILD], { detached: true, stdio: 'ignore' }); c.unref(); setInterval(() => {}, 1000)"
    const shell = options.config.spawn_claude_code_process({ command: process.execPath, args: ['-e', child], cwd: options.config.working_dir, env: { ...process.env, ...options.config.env, GRANDCHILD: grandchild } })
    require('node:fs').writeFileSync(process.env.PID_FILE + '.shell', String(shell.pid))
    return new Promise(() => {})
  },
})
`

	it('stops a run at its time limit, kills the shell and what it started, even in a session of its own, and answers the error time limit', async () => {
		const root = mkdtempSync(join(tmpdir(), 'provider-limit-'))
		mkdirSync(join(root, 'node_modules', 'promptfoo'), { recursive: true })
		writeFileSync(join(root, 'node_modules', 'promptfoo', 'package.json'), '{"name":"promptfoo","main":"index.js"}')
		writeFileSync(join(root, 'node_modules', 'promptfoo', 'index.js'), hanging)
		writeFileSync(join(root, 'provider.mjs'), promptfooProviderSource)
		writeFileSync(
			join(root, 'run.mjs'),
			`import Provider from './provider.mjs'
const provider = new Provider({ config: { sandbox: ${claudeBox}, arm: 'skill', skillName: 'demo', isolation: ${isolation}, inner: {}, timeout: 2 } })
console.log(JSON.stringify(await provider.callApi('hi', { vars: { kind: 'outcome', rubrics: '{}' } })))
`,
		)
		const pidFile = join(root, 'pid')
		const started = Date.now()
		const out = runDriver(root, { ...process.env, PID_FILE: pidFile })
		expect(Date.now() - started).toBeLessThan(15000)
		expect(JSON.parse(out)).toMatchObject({ error: 'time limit' })
		const alive = (pid: number) => {
			try {
				process.kill(pid, 0)
				return true
			} catch {
				return false
			}
		}
		await new Promise((done) => setTimeout(done, 300))
		expect(alive(Number(readFileSync(`${pidFile}.shell`, 'utf8')))).toBe(false)
		expect(alive(Number(readFileSync(pidFile, 'utf8')))).toBe(false)
	})
})

describe('promptfooProviderSource model (R161)', () => {
	function modelOf(caseModel?: string): unknown {
		const root = mkdtempSync(join(tmpdir(), 'provider-model-'))
		mkdirSync(join(root, 'node_modules', 'promptfoo'), { recursive: true })
		writeFileSync(join(root, 'node_modules', 'promptfoo', 'package.json'), '{"name":"promptfoo","main":"index.js"}')
		writeFileSync(
			join(root, 'node_modules', 'promptfoo', 'index.js'),
			'exports.loadApiProvider = async (_id, { options }) => ({ callApi: async () => ({ output: "", metadata: { model: options.config.model } }) })',
		)
		writeFileSync(join(root, 'provider.mjs'), promptfooProviderSource)
		writeFileSync(
			join(root, 'run.mjs'),
			`import Provider from './provider.mjs'
const provider = new Provider({ config: { sandbox: ${claudeBox}, arm: 'baseline', skillName: 'demo', isolation: ${isolation}, inner: { model: 'sonnet' } } })
console.log(JSON.stringify(await provider.callApi('hi', { vars: { kind: 'outcome', rubrics: '{}'${caseModel ? `, model: '${caseModel}'` : ''} } })))
`,
		)
		return JSON.parse(runDriver(root)).metadata.model
	}

	it("runs on the run's model, or on the case's own when it names one", () => {
		expect(modelOf()).toBe('sonnet')
		expect(modelOf('opus')).toBe('opus')
	})

	/**
	 * What the run records it ran on when the Agent SDK's result counts these models' tokens and, with `transcript`, the
	 * run's session transcript holds these entries. `other` is the transcript of another session in the same config folder.
	 */
	function actualOf(modelUsage: unknown, transcript?: unknown[], other?: unknown[]): unknown {
		const root = mkdtempSync(join(tmpdir(), 'provider-actual-'))
		mkdirSync(join(root, 'node_modules', 'promptfoo'), { recursive: true })
		writeFileSync(join(root, 'node_modules', 'promptfoo', 'package.json'), '{"name":"promptfoo","main":"index.js"}')
		// The usage and transcripts go in a data file the fake reads, so no value is written into code.
		writeFileSync(join(root, 'usage.json'), JSON.stringify({ modelUsage, transcript, other }))
		writeFileSync(
			join(root, 'node_modules', 'promptfoo', 'index.js'),
			[
				"const fs = require('node:fs')",
				"const path = require('node:path')",
				"const { modelUsage, transcript, other } = require('../../usage.json')",
				'const write = (config, id, entries) => {',
				"  const folder = path.join(config, 'projects', '-tmp-skill-test-run')",
				'  fs.mkdirSync(folder, { recursive: true })',
				"  fs.writeFileSync(path.join(folder, id + '.jsonl'), entries.map((entry) => JSON.stringify(entry)).join('\\n') + '\\n')",
				'}',
				'exports.loadApiProvider = async (_id, { options }) => ({ callApi: async () => {',
				'  const config = options.config.env.CLAUDE_CONFIG_DIR',
				"  if (transcript) write(config, 'run-session', transcript)",
				"  if (other) write(config, 'other-session', other)",
				"  return { output: '', sessionId: 'run-session', metadata: { modelUsage } }",
				'} })',
			].join('\n'),
		)
		writeFileSync(join(root, 'provider.mjs'), promptfooProviderSource)
		writeFileSync(
			join(root, 'run.mjs'),
			`import Provider from './provider.mjs'
const provider = new Provider({ config: { sandbox: ${claudeBox}, arm: 'baseline', skillName: 'demo', isolation: ${isolation}, inner: { model: 'sonnet' } } })
console.log(JSON.stringify(await provider.callApi('hi', { vars: { kind: 'outcome', rubrics: '{}' } })))
`,
		)
		return JSON.parse(runDriver(root)).metadata.actualModel
	}

	/** A transcript's assistant entry: one content block of the reply `id`, from a subagent when `sidechain`. */
	const reply = (model: string, id: string, sidechain = false) => ({
		type: 'assistant',
		isSidechain: sidechain,
		message: { id, model, usage: { input_tokens: 1, output_tokens: 1 } },
	})

	// A subagent's model counts more tokens than the main loop's, whose input is mostly cache reads, as in #700.
	const subagentHeavy = {
		'claude-sonnet-5-5': { inputTokens: 40, outputTokens: 900, cacheReadInputTokens: 400000 },
		'claude-haiku-5-5': { inputTokens: 60000, outputTokens: 3000, cacheReadInputTokens: 0 },
	}

	it("records the model of the run's main loop from its session transcript, not a subagent's (#700)", () => {
		expect(
			actualOf(subagentHeavy, [
				{ type: 'user', message: { role: 'user', content: 'hi' } },
				reply('claude-sonnet-5-5', 'm1'),
				reply('claude-haiku-5-5', 's1', true),
				reply('claude-haiku-5-5', 's2', true),
				reply('claude-haiku-5-5', 's3', true),
				reply('claude-sonnet-5-5', 'm2'),
			]),
		).toBe('claude-sonnet-5-5')
	})

	it('counts each main-loop reply once, and leaves out the harness stand-in for a failed call (#700)', () => {
		// a reply is written once per content block, so m1's three entries are one reply
		expect(
			actualOf(subagentHeavy, [
				reply('claude-sonnet-5-5', 'm1'),
				reply('claude-sonnet-5-5', 'm1'),
				reply('claude-sonnet-5-5', 'm1'),
				reply('claude-opus-5-5', 'm2'),
				reply('claude-opus-5-5', 'm3'),
				reply('<synthetic>', 'e1'),
				reply('<synthetic>', 'e2'),
				reply('<synthetic>', 'e3'),
			]),
		).toBe('claude-opus-5-5')
	})

	it("reads only the run's own session transcript (#700)", () => {
		expect(
			actualOf(
				subagentHeavy,
				[reply('claude-sonnet-5-5', 'm1')],
				[reply('claude-haiku-5-5', 'x1'), reply('claude-haiku-5-5', 'x2')],
			),
		).toBe('claude-sonnet-5-5')
		// another session's transcript alone tells nothing, and the usage names two models
		expect(actualOf(subagentHeavy, undefined, [reply('claude-haiku-5-5', 'x1')])).toBeUndefined()
	})

	it('without a transcript, records the model the usage names only when it names one (#567, #700)', () => {
		expect(actualOf({ 'claude-sonnet-5-5': { inputTokens: 9000, outputTokens: 1200 } })).toBe('claude-sonnet-5-5')
		// two models in the usage do not tell which one ran the main loop
		expect(actualOf(subagentHeavy)).toBeUndefined()
		// a harness that reports no model leaves it out
		expect(actualOf(undefined)).toBeUndefined()
	})
})

describe('promptfooProviderSource subagent tool (#439)', () => {
	function toolsOf(subagentTool?: string): unknown {
		const root = mkdtempSync(join(tmpdir(), 'provider-subagents-'))
		mkdirSync(join(root, 'node_modules', 'promptfoo'), { recursive: true })
		writeFileSync(join(root, 'node_modules', 'promptfoo', 'package.json'), '{"name":"promptfoo","main":"index.js"}')
		writeFileSync(
			join(root, 'node_modules', 'promptfoo', 'index.js'),
			'exports.loadApiProvider = async (_id, { options }) => ({ callApi: async () => ({ output: "", metadata: { tools: options.config.append_allowed_tools } }) })',
		)
		writeFileSync(join(root, 'provider.mjs'), promptfooProviderSource)
		writeFileSync(
			join(root, 'run.mjs'),
			`import Provider from './provider.mjs'
const provider = new Provider({ config: { sandbox: ${claudeBox}, arm: 'baseline', skillName: 'demo', isolation: ${isolation}, inner: { append_allowed_tools: ['Write', 'Edit', 'Bash'] } } })
console.log(JSON.stringify(await provider.callApi('hi', { vars: { kind: 'outcome', rubrics: '{}'${subagentTool ? `, subagentTool: '${subagentTool}'` : ''} } })))
`,
		)
		return JSON.parse(runDriver(root)).metadata.tools
	}

	it("adds the case's subagent tool to the run's tools, and leaves it out for any other case", () => {
		expect(toolsOf('Agent')).toEqual(['Write', 'Edit', 'Bash', 'Agent'])
		expect(toolsOf()).toEqual(['Write', 'Edit', 'Bash'])
	})
})

describe('promptfooProviderSource trigger runs (F9)', () => {
	/** A fake inner provider for a trigger run: it sees the turn cap and the Skill hook, calls the hook as Claude would, then hits the cap. */
	const capped = `
exports.loadApiProvider = async (_id, { options }) => ({
  callApi: async () => {
    const c = options.config
    const hook = c.hooks.PreToolUse[0].hooks[0]
    const wrong = process.env.NO_OTHER_CALL ? {} : await hook({ tool_name: 'Skill', tool_input: { skill: 'other' } })
    const right = process.env.SKILL_CALLED === '1' ? await hook({ tool_name: 'Skill', tool_input: { skill: 'demo' } }) : {}
    // Claude Code expands a typed slash command with no Skill call, and records it in the session transcript (E-CC-H14).
    if (process.env.COMMAND_RECORD) {
      const folder = require('node:path').join(c.env.CLAUDE_CONFIG_DIR, 'projects', 'run')
      require('node:fs').mkdirSync(folder, { recursive: true })
      require('node:fs').writeFileSync(folder + '/session.jsonl', JSON.stringify({ type: 'user', message: { role: 'user', content: '<command-message>demo</command-message>\\n<command-name>/' + process.env.COMMAND_RECORD + '</command-name>' } }) + '\\n')
    }
    return { error: 'Error calling Claude Agent SDK: Error: Claude Code returned an error result: Reached maximum number of turns (3)', metadata: { turns: c.max_turns, matcher: c.hooks.PreToolUse[0].matcher, wrong, right, ...(process.env.INNER_SKILL_CALLS ? { skillCalls: JSON.parse(process.env.INNER_SKILL_CALLS) } : {}) } }
  },
})
`

	function trigger(
		skillCalled: boolean,
		{
			prompt = 'hi',
			commandRecord,
			innerCalls,
			noOther,
		}: { prompt?: string; commandRecord?: string; innerCalls?: unknown[]; noOther?: boolean } = {},
	): Record<string, any> {
		const root = mkdtempSync(join(tmpdir(), 'provider-trigger-'))
		mkdirSync(join(root, 'node_modules', 'promptfoo'), { recursive: true })
		writeFileSync(join(root, 'node_modules', 'promptfoo', 'package.json'), '{"name":"promptfoo","main":"index.js"}')
		writeFileSync(join(root, 'node_modules', 'promptfoo', 'index.js'), capped)
		writeFileSync(join(root, 'provider.mjs'), promptfooProviderSource)
		writeFileSync(
			join(root, 'run.mjs'),
			`import Provider from './provider.mjs'
const provider = new Provider({ config: { sandbox: ${claudeBox}, arm: 'skill', skillName: 'demo', isolation: ${isolation}, inner: { max_turns: 20 } } })
console.log(JSON.stringify(await provider.callApi(${JSON.stringify(prompt)}, { vars: { kind: 'trigger', rubrics: '{}' } })))
`,
		)
		return JSON.parse(
			runDriver(root, {
				...process.env,
				SKILL_CALLED: skillCalled ? '1' : '0',
				...(commandRecord ? { COMMAND_RECORD: commandRecord } : {}),
				...(innerCalls ? { INNER_SKILL_CALLS: JSON.stringify(innerCalls) } : {}),
				...(noOther ? { NO_OTHER_CALL: '1' } : {}),
			}),
		)
	}

	it('caps a trigger run at three turns, records the skill call from a hook, and ends the run there', () => {
		const response = trigger(true)
		expect(response.error).toBeUndefined()
		expect(response.metadata).toMatchObject({
			turns: 3,
			matcher: 'Skill',
			fired: true,
			wrong: {},
			right: { continue: false },
		})
	})

	it('lists the skill each Skill call of the run named, in order, so a baseline key can cover them (#566)', () => {
		expect(trigger(true).metadata.skillCalls).toEqual(['other', 'demo'])
		expect(trigger(false).metadata.skillCalls).toEqual(['other'])
	})

	it("lists only the call log's names, never the objects promptfoo's provider sets, and drops those when the log has none (#579)", () => {
		const innerCalls = [{ name: 'other', input: { skill: 'other' }, is_error: false, source: 'tool' }]
		expect(trigger(false, { innerCalls }).metadata.skillCalls).toEqual(['other'])
		expect(trigger(false, { innerCalls, noOther: true }).metadata).not.toHaveProperty('skillCalls')
	})

	it('reports not fired when the run reaches the cap without calling the skill, and still counts it as run', () => {
		const response = trigger(false)
		expect(response.error).toBeUndefined()
		expect(response.metadata).toMatchObject({ fired: false })
	})

	it("reports fired for a prompt typed as the skill's slash command that the transcript records as expanded, with no Skill call (#437)", () => {
		expect(trigger(false, { prompt: '/demo', commandRecord: 'demo' }).metadata).toMatchObject({ fired: true })
	})

	it('reports not fired for a slash prompt the transcript records as another command', () => {
		expect(trigger(false, { prompt: '/other', commandRecord: 'other' }).metadata).toMatchObject({ fired: false })
	})

	it('still grades a plain-language prompt by the Skill call alone, whatever the transcript holds (#437)', () => {
		expect(trigger(false, { prompt: 'use demo', commandRecord: 'demo' }).metadata).toMatchObject({ fired: false })
		expect(trigger(true, { prompt: 'use demo' }).metadata).toMatchObject({ fired: true })
	})
})

describe('promptfooProviderSource cost cap (#238)', () => {
	/** A fake inner provider that writes a transcript of `TOKENS` output tokens, then makes a tool call through every PreToolUse hook. */
	const spending = String.raw`
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
exports.loadApiProvider = async (_id, { options }) => ({
  callApi: async () => {
    const c = options.config
    const transcript = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'provider-transcript-')), 't.jsonl')
    const message = { id: 'm1', model: 'claude-sonnet-5-5', usage: { input_tokens: 10, output_tokens: Number(process.env.TOKENS) } }
    // The same message twice, as a transcript writes one line per content block: it counts once.
    fs.writeFileSync(transcript, [{ type: 'user' }, { type: 'assistant', message }, { type: 'assistant', message }].map((l) => JSON.stringify(l)).join('\n'))
    const answers = await Promise.all(c.hooks.PreToolUse.flatMap((entry) => entry.hooks.map((hook) => hook({ tool_name: 'Bash', tool_input: { command: 'true' }, transcript_path: transcript }))))
    if (process.env.TURN_ERR) return { error: 'Error calling Claude Agent SDK: Error: Reached maximum number of turns (' + c.max_turns + ')', metadata: { turns: c.max_turns } }
    return { output: 'done', metadata: { budget: c.max_budget_usd ?? null, stopped: answers.some((a) => a.continue === false && a.stopReason === 'cost cap') } }
  },
})
`

	function spend(tokens: number, caps?: Record<string, number>, turnCap?: number): Record<string, any> {
		const root = mkdtempSync(join(tmpdir(), 'provider-cost-'))
		mkdirSync(join(root, 'node_modules', 'promptfoo'), { recursive: true })
		writeFileSync(join(root, 'node_modules', 'promptfoo', 'package.json'), '{"name":"promptfoo","main":"index.js"}')
		writeFileSync(join(root, 'node_modules', 'promptfoo', 'index.js'), spending)
		writeFileSync(join(root, 'provider.mjs'), promptfooProviderSource)
		writeFileSync(
			join(root, 'run.mjs'),
			`import Provider from './provider.mjs'
const provider = new Provider({ config: { sandbox: ${claudeBox}, arm: 'baseline', skillName: 'demo', isolation: ${isolation}, costCap: 0.5, inner: {} } })
console.log(JSON.stringify(await provider.callApi('hi', { vars: { kind: 'outcome', rubrics: '{}'${caps ? `, costCap: ${JSON.stringify(JSON.stringify(caps))}` : ''}${turnCap ? `, turnCap: '${turnCap}'` : ''} } })))
`,
		)
		return JSON.parse(
			runDriver(root, { ...process.env, TOKENS: String(tokens), ...(turnCap ? { TURN_ERR: '1' } : {}) }),
		)
	}

	it('passes the Agent SDK no budget the model would see, and lets a run under the cap go on', () => {
		// 10,000 output tokens at $15 a million: $0.15.
		const response = spend(10_000)
		expect(response.error).toBeUndefined()
		expect(response.metadata).toMatchObject({ budget: null, stopped: false })
	})

	it('ends a run whose transcript passes the cap, and answers an error', () => {
		// 40,000 output tokens at $15 a million: $0.60; counted twice it would be $1.20.
		const response = spend(40_000)
		expect(response.metadata).toMatchObject({ budget: null, stopped: true })
		expect(response.error).toBe('Exceeded the run cost cap: about $0.60 of $0.50')
	})

	it("holds the arm to the case's cap instead of the default, and lets a run under it go on (#394)", () => {
		expect(spend(40_000, { skill: 2, baseline: 2 }).error).toBeUndefined()
		const response = spend(40_000, { skill: 2, baseline: 0.55 })
		expect(response.error).toBe('Exceeded the run cost cap: about $0.60 of $0.55')
	})

	it('records the cost a stopped run reached, and says it was stopped at the cap (#394)', () => {
		const response = spend(40_000)
		expect(response.cost).toBeCloseTo(0.6, 2)
		expect(response.metadata.costCapped).toMatchObject({ cap: 0.5 })
		expect(response.metadata.costCapped.reached).toBeCloseTo(0.6, 2)
	})

	it("gives a run the turns its case sets, and says it stopped at the case's own turn cap (#600)", () => {
		const response = spend(10_000, undefined, 40)
		expect(response.metadata).toMatchObject({ turns: 40, turnCapped: { cap: 40 } })
		expect(response.error).toContain('Reached maximum number of turns (40)')
		expect(response.error).toContain('the turnCap the case sets')
	})

	it('leaves the turn limit at the default, and says nothing of a case cap, when the case sets none (#600)', () => {
		expect(spend(10_000).metadata).not.toHaveProperty('turnCapped')
	})
})

describe('promptfooProviderSource progress (R98, R99)', () => {
	/** A fake inner provider that answers at once; the run script runs the wrapper and the hook, then prints the progress file. */
	const answering =
		"exports.loadApiProvider = async () => ({ callApi: async () => ({ output: 'secret reply', metadata: {} }) })"

	function progress(
		kind: string,
		arm: string,
		skipped = false,
		checked = true,
	): { lines: Record<string, any>[]; raw: string } {
		const root = mkdtempSync(join(tmpdir(), 'provider-progress-'))
		mkdirSync(join(root, 'node_modules', 'promptfoo'), { recursive: true })
		writeFileSync(join(root, 'node_modules', 'promptfoo', 'package.json'), '{"name":"promptfoo","main":"index.js"}')
		writeFileSync(join(root, 'node_modules', 'promptfoo', 'index.js'), answering)
		writeFileSync(join(root, 'provider.mjs'), promptfooProviderSource)
		writeFileSync(join(root, 'hook.mjs'), promptfooHookSource)
		const file = join(root, 'progress.jsonl')
		writeFileSync(
			join(root, 'run.mjs'),
			`import Provider from './provider.mjs'
import { afterEach } from './hook.mjs'
const provider = new Provider({ config: { sandbox: ${claudeBox}, arm: ${JSON.stringify(arm)}, skillName: 'demo', isolation: ${isolation}, inner: {}, progressFile: ${JSON.stringify(file)} } })
const response = await provider.callApi('hi', { test: { description: 'case-a' }, repeatIndex: 1, vars: { kind: ${JSON.stringify(kind)}, rubrics: '{}' } })
await afterEach({ result: { response, vars: { kind: ${JSON.stringify(kind)} }, testCase: { description: 'case-a' }, provider: { label: ${JSON.stringify(arm === 'skill' ? 'with-skill' : 'baseline')} }, repeatIndex: 1, latencyMs: 1234, success: ${!skipped}${checked ? ", gradingResult: { componentResults: [{ assertion: { metric: 'C1' } }] }" : ''} } })
`,
		)
		runDriver(root)
		const raw = existsSync(file) ? readFileSync(file, 'utf8') : ''
		return {
			raw,
			lines: raw
				.split('\n')
				.filter(Boolean)
				.map((line) => JSON.parse(line)),
		}
	}

	it('appends a start line when a run begins and an end line, with its outcome and time, when it ends', () => {
		const { lines, raw } = progress('outcome', 'skill')
		expect(lines).toMatchObject([
			{ event: 'start', case: 'case-a', arm: 'skill', run: 2, kind: 'outcome' },
			{ event: 'end', case: 'case-a', arm: 'skill', run: 2, kind: 'outcome', outcome: 'pass', durationMs: 1234 },
		])
		expect(typeof lines[0]?.t).toBe('number')
		expect(raw).not.toContain('secret reply')
	})

	it('writes nothing for a trigger run the baseline arm skips', () => {
		expect(progress('trigger', 'baseline').lines).toEqual([])
	})

	it('ends a failed run as fail', () => {
		expect(progress('outcome', 'baseline', true).lines.at(-1)).toMatchObject({ outcome: 'fail', arm: 'baseline' })
	})

	it('ends an outcome run that checked no criterion as not checked, never pass (#555)', () => {
		expect(progress('outcome', 'skill', false, false).lines.at(-1)).toMatchObject({ outcome: 'not checked' })
	})
	it('ends an errored run as not run, with the reason in one short line (R137)', () => {
		const root = mkdtempSync(join(tmpdir(), 'provider-hook-'))
		writeFileSync(join(root, 'hook.mjs'), promptfooHookSource)
		const error =
			'Error calling Claude Agent SDK: Error: Claude Code returned an error result: Not logged in · Please run /login\n    at x'
		writeFileSync(
			join(root, 'run.mjs'),
			`import { afterEach } from './hook.mjs'
await afterEach({ result: { response: { error: ${JSON.stringify(error)} }, vars: { kind: 'outcome' }, testCase: { description: 'case-a' }, provider: { label: 'with-skill' }, repeatIndex: 0 } })
`,
		)
		runDriver(root)
		const line = JSON.parse(readFileSync(join(root, 'progress.jsonl'), 'utf8').trim())
		expect(line).toMatchObject({ outcome: 'not run', reason: 'Not logged in · Please run /login' })
	})
})

describe('promptfooProviderSource sandbox failures (R154)', () => {
	const bwrap =
		"bwrap: Can't create file at /tmp/skill-test-plugin-Xa1b2C/references/.claude/launch.json: Read-only file system"
	/** A fake inner provider that plays shell commands through every PostToolUse and PostToolUseFailure hook it is given. */
	const shell = (failing: boolean, error = bwrap) => `
exports.loadApiProvider = async (_id, { options }) => ({
  callApi: async () => {
    const all = (event, input) => Promise.all(options.config.hooks[event].flatMap((entry) => entry.hooks.map((hook) => hook(input))))
    await all('PostToolUse', { tool_name: 'Bash', tool_input: { command: 'ls' }, tool_response: { stdout: 'notes.txt', stderr: '' } })
    ${failing ? `await all('PostToolUseFailure', { tool_name: 'Bash', tool_input: { command: 'ls' }, error: 'Exit code 1\\n' + ${JSON.stringify(error)} })` : ''}
    return { output: 'done', metadata: {} }
  },
})
`

	function play(
		failing: boolean,
		containment: boolean,
		error = bwrap,
	): { response: Record<string, any>; line?: Record<string, any> } {
		const root = mkdtempSync(join(tmpdir(), 'provider-sandbox-'))
		mkdirSync(join(root, 'node_modules', 'promptfoo'), { recursive: true })
		writeFileSync(join(root, 'node_modules', 'promptfoo', 'package.json'), '{"name":"promptfoo","main":"index.js"}')
		writeFileSync(join(root, 'node_modules', 'promptfoo', 'index.js'), shell(failing, error))
		writeFileSync(join(root, 'provider.mjs'), promptfooProviderSource)
		writeFileSync(join(root, 'hook.mjs'), promptfooHookSource)
		const used = containment ? JSON.parse(isolation) : { ...JSON.parse(isolation), containment: undefined }
		writeFileSync(
			join(root, 'run.mjs'),
			`import Provider from './provider.mjs'
import { afterEach } from './hook.mjs'
const provider = new Provider({ config: { sandbox: ${claudeBox}, arm: 'skill', skillName: 'demo', isolation: ${JSON.stringify(used)}, inner: {}, sandboxFaults: ${JSON.stringify(sandboxFaults)} } })
const response = await provider.callApi('hi', { vars: { kind: 'outcome', rubrics: '{}' } })
await afterEach({ result: { response, vars: { kind: 'outcome' }, testCase: { description: 'case-a' }, provider: { label: 'with-skill' }, repeatIndex: 0, success: true, gradingResult: { componentResults: [{ assertion: { metric: 'C1' } }] } } })
console.log(JSON.stringify(response))
`,
		)
		const response = JSON.parse(runDriver(root))
		const file = join(root, 'progress.jsonl')
		return { response, line: existsSync(file) ? JSON.parse(readFileSync(file, 'utf8').trim()) : undefined }
	}

	it('records the known fault a shell command hit, contained or not, and ends the run as a sandbox failure', () => {
		for (const contained of [true, false]) {
			const { response, line } = play(true, contained)
			expect(response.metadata.sandboxFault).toEqual({ fault: 'bwrap-read-only-mount', text: bwrap })
			expect(line).toMatchObject({ outcome: 'sandbox failure', reason: bwrap.slice(0, 160) })
		}
	})

	it('ends a run whose sandbox could not find a mount point of a dependency copy as a sandbox failure (#289)', () => {
		const missing =
			"bwrap: Can't find source path /tmp/skill-test-x1/dependencies/cyber-agentkit/.mcp.json: No such file or directory"
		const { response, line } = play(true, true, missing)
		expect(response.metadata.sandboxFault).toEqual({ fault: 'bwrap-missing-source', text: missing })
		expect(line).toMatchObject({ outcome: 'sandbox failure' })
	})

	it('records nothing when no command hit one', () => {
		const { response, line } = play(false, true)
		expect(response.metadata).not.toHaveProperty('sandboxFault')
		expect(line).toMatchObject({ outcome: 'pass' })
	})
})

describe('promptfooProviderSource CLI driver (Codex, E-CODEX-H7)', () => {
	/** A fake `codex` that reports what it sees, reads the skill when it is there, writes a file, and replies. */
	const fakeCodex = String.raw`#!/usr/bin/env node
const fs = require('node:fs')
if (process.argv[2] === 'login') {
  fs.writeFileSync(process.env.SEEN_FILE + '.login', JSON.stringify({ args: process.argv.slice(2), CODEX_HOME: process.env.CODEX_HOME }))
  process.stderr.write(process.env.LOGIN_EXIT ? 'a notice\nNot logged in\n' : 'Logged in using ChatGPT\n')
  process.exit(Number(process.env.LOGIN_EXIT || 0))
}
const out = (event) => process.stdout.write(JSON.stringify(event) + '\n')
const seen = { configIsEmpty: !!process.env.CODEX_HOME && fs.existsSync(process.env.CODEX_HOME) && fs.readdirSync(process.env.CODEX_HOME).length === 0, args: process.argv.slice(2), cwd: process.cwd(), HOME: process.env.HOME, CODEX_HOME: process.env.CODEX_HOME, skill: fs.existsSync('.agents/skills/demo/SKILL.md'), other: fs.existsSync('.agents/skills/other/SKILL.md'), evals: ['demo', 'other'].filter((name) => fs.existsSync('.agents/skills/' + name + '/evals')), fixture: fs.existsSync('fixture.md'), head: fs.readFileSync('.git/HEAD', 'utf8').trim() }
fs.writeFileSync(process.env.SEEN_FILE, JSON.stringify(seen))
out({ type: 'thread.started', thread_id: 't' })
out({ type: 'item.completed', item: { id: 'w', type: 'error', message: 'a warning, not an error' } })
if (seen.skill) out({ type: 'item.started', item: { id: 'c', type: 'command_execution', command: "/bin/sh -lc \"sed -n '1,200p' " + process.cwd() + "/.agents/skills/demo/SKILL.md\"" } })
fs.writeFileSync('NOTES.md', '## Notes\n')
out({ type: 'item.completed', item: { id: 'm', type: 'agent_message', text: 'Wrote the notes.' } })
out({ type: 'turn.completed', usage: { input_tokens: 10, output_tokens: 5 } })
`

	function codex(
		kind: 'trigger' | 'outcome',
		withSkill = true,
		pluginDir?: string,
		model?: { args: string[]; case?: string },
		judge?: { model?: string },
		files?: string,
		env: Record<string, string> = {},
	): { response: Record<string, any>; seen: Record<string, any>; login: Record<string, any> } {
		const root = mkdtempSync(join(tmpdir(), 'provider-codex-'))
		mkdirSync(join(root, 'bin'))
		writeFileSync(join(root, 'bin', 'codex'), fakeCodex, { mode: 0o755 })
		mkdirSync(join(root, 'skill'))
		writeFileSync(join(root, 'skill', 'SKILL.md'), '---\nname: demo\n---\n')
		mkdirSync(join(root, 'skill', 'evals'))
		writeFileSync(join(root, 'skill', 'evals', 'evals.yaml'), 'cases: []\n')
		writeFileSync(join(root, 'provider.mjs'), promptfooProviderSource)
		mkdirSync(join(root, 'node_modules', 'promptfoo'), { recursive: true })
		writeFileSync(join(root, 'node_modules', 'promptfoo', 'package.json'), '{"name":"promptfoo","main":"index.js"}')
		writeFileSync(
			join(root, 'node_modules', 'promptfoo', 'index.js'),
			'exports.loadApiProvider = async () => { throw new Error("not for codex") }',
		)
		const codexIsolation = JSON.stringify((headlessInvocation('codex') as { isolation: unknown }).isolation)
		const config = {
			arm: 'skill',
			skillName: 'demo',
			harness: 'codex',
			command: {
				executable: join(root, 'bin', 'codex'),
				args: model?.args ?? ['exec', '--json', '--ignore-user-config'],
				modelFlag: '--model',
			},
			...(withSkill ? { skillDir: join(root, 'skill') } : {}),
			...(pluginDir ? { pluginDir, pluginName: 'kit' } : {}),
			...(judge ? { judge: true, ...judge } : {}),
		}
		const rubrics = JSON.stringify({
			C1: [{ 'file-contains': { path: 'NOTES.md', text: '## Notes' } }],
			C2: [{ contains: 'Ahoy' }],
		})
		writeFileSync(
			join(root, 'run.mjs'),
			`import Provider from './provider.mjs'
const provider = new Provider({ config: { sandbox: ${claudeBox}, ...${JSON.stringify(config)}, isolation: ${codexIsolation} } })
console.log(JSON.stringify(await provider.callApi('write the notes'${judge ? '' : `, { vars: { kind: '${kind}', rubrics: ${JSON.stringify(rubrics)}${files ? `, files: ${JSON.stringify(files)}` : ''}${model?.case ? `, model: '${model.case}'` : ''} } }`})))
`,
		)
		const seenFile = join(root, 'seen.json')
		const unset = { CODEX_API_KEY: '', CODEX_ACCESS_TOKEN: '' }
		const response = JSON.parse(runDriver(root, { ...process.env, ...unset, ...env, SEEN_FILE: seenFile }))
		const read = (file: string) => (existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : undefined)
		return { response, seen: read(seenFile), login: read(`${seenFile}.login`) }
	}

	const withEnv = (env: Record<string, string>) =>
		codex('outcome', true, undefined, undefined, undefined, undefined, env)

	it('asks the CLI for its login once before the run, in the environment of a run (#278)', () => {
		const { login, seen } = withEnv({})
		expect(login.args.slice(0, 2)).toEqual(['login', 'status'])
		expect(login.CODEX_HOME).toBe(seen.CODEX_HOME)
	})

	it('runs nothing and names the cause when the CLI is not logged in (#278)', () => {
		const { response, seen } = withEnv({ LOGIN_EXIT: '1' })
		expect(seen).toBeUndefined()
		expect(response.error).toMatch(
			/^login: .*not logged in \(Not logged in\)\. Run codex login, or set CODEX_API_KEY or/,
		)
	})

	it.each(['CODEX_API_KEY', 'CODEX_ACCESS_TOKEN'])(
		'gives a run logged in by %s an empty config folder, and asks for no stored login (#278)',
		(name) => {
			const { seen, login, response } = withEnv({ [name]: 'k', LOGIN_EXIT: '1' })
			expect(response.error).toBeUndefined()
			expect(login).toBeUndefined()
			expect(seen.CODEX_HOME).toBe(join(seen.HOME, '.codex'))
			expect(seen.configIsEmpty).toBe(true)
		},
	)

	it('runs the command with the prompt last in the run folder, the skill under .agents/skills, an empty home, and the real CODEX_HOME', () => {
		const { response, seen } = codex('outcome')
		expect(seen.args).toEqual(['exec', '--json', '--ignore-user-config', 'write the notes'])
		expect(seen.cwd).toMatch(/skill-test-run-/)
		expect(seen.HOME).toMatch(/skill-test-home-/)
		expect(seen.CODEX_HOME).toBe(process.env['CODEX_HOME'] || join(homedir(), '.codex'))
		expect(seen.skill).toBe(true)
		expect(response).toMatchObject({
			output: 'Wrote the notes.',
			tokenUsage: { prompt: 10, completion: 5, total: 15 },
			metadata: { arm: 'skill', fired: true, checks: { C1: { pass: true }, C2: { pass: false } } },
		})
		expect(response.error).toBeUndefined()
	})

	it('ends a trigger run at the first read of a SKILL.md, and counts it fired only for the skill under test', () => {
		expect(codex('trigger').response).toMatchObject({ output: '', metadata: { fired: true } })
		expect(codex('trigger', false).response).toMatchObject({ metadata: { fired: false } })
	})

	it("replaces the run's model with a case's own, before the prompt (R161)", () => {
		const args = ['exec', '--model', 'run-model', '--json']
		expect(codex('outcome', true, undefined, { args, case: 'case-model' }).seen.args).toEqual([
			'exec',
			'--json',
			'--model',
			'case-model',
			'write the notes',
		])
		expect(codex('outcome', true, undefined, { args }).seen.args).toEqual([...args, 'write the notes'])
	})

	it("judges on the harness's CLI in an empty folder, on the judge's model over the runs' (#357)", () => {
		const args = ['exec', '--model', 'run-model', '--json']
		const judged = codex('outcome', true, undefined, { args }, { model: 'judge-model' })
		expect(judged.seen.args).toEqual(['exec', '--json', '--model', 'judge-model', 'write the notes'])
		expect(judged.seen.cwd).toMatch(/skill-test-judge-/)
		expect(judged.seen.HOME).toMatch(/skill-test-home-/)
		expect(judged.seen.skill).toBe(false)
		expect(judged.response).toEqual({
			output: 'Wrote the notes.',
			tokenUsage: { prompt: 10, completion: 5, total: 15 },
		})
		expect(codex('outcome', true, undefined, { args }, {}).seen.args).toEqual(['exec', '--json', 'write the notes'])
	})

	it.each([undefined, 'trunk'])(
		"starts the judge's repository on main, with init.defaultBranch %s in the developer's config",
		(defaultBranch) => {
			developerConfig(defaultBranch)
			expect(codex('outcome', true, undefined, undefined, {}).seen.head).toBe('ref: refs/heads/main')
		},
	)

	it('gives a plugin skill project skills copied from the plugin, as Codex has no flag to load one', () => {
		const plugin = mkdtempSync(join(tmpdir(), 'provider-codex-plugin-'))
		for (const name of ['demo', 'other']) {
			mkdirSync(join(plugin, 'skills', name), { recursive: true })
			writeFileSync(join(plugin, 'skills', name, 'SKILL.md'), `---\nname: ${name}\n---\n`)
		}
		const { seen } = codex('outcome', false, plugin)
		expect(seen).toMatchObject({ skill: true, other: true })
	})

	it("leaves the skill's eval folder out of the run, and still places the case's files from it (#574)", () => {
		const evals = mkdtempSync(join(tmpdir(), 'provider-codex-evals-'))
		mkdirSync(join(evals, 'files'))
		writeFileSync(join(evals, 'files', 'fixture.md'), 'fixture\n')
		const { seen } = codex('outcome', true, undefined, undefined, undefined, join(evals, 'files'))
		expect(seen).toMatchObject({ skill: true, evals: [], fixture: true })
	})

	it("leaves every skill's eval folder out of a plugin run's copy (#574)", () => {
		const plugin = mkdtempSync(join(tmpdir(), 'provider-codex-plugin-'))
		mkdirSync(join(plugin, '.claude-plugin'))
		writeFileSync(join(plugin, '.claude-plugin', 'plugin.json'), '{"name":"kit"}')
		for (const name of ['demo', 'other']) {
			mkdirSync(join(plugin, 'skills', name, 'evals'), { recursive: true })
			writeFileSync(join(plugin, 'skills', name, 'SKILL.md'), `---\nname: ${name}\n---\n`)
			writeFileSync(join(plugin, 'skills', name, 'evals', 'evals.yaml'), 'cases: []\n')
		}
		const copy = join(mkdtempSync(join(tmpdir(), 'provider-codex-copy-')), 'plugin')
		copyPlugin(plugin, copy)
		const { seen } = codex('outcome', false, copy)
		expect(seen).toMatchObject({ skill: true, other: true, evals: [] })
	})
})

describe('promptfooProviderSource CLI driver with a login from a variable (#276)', () => {
	/** A fake `copilot` that reports what it sees, uses the plugin's skill, and replies in Copilot CLI's events. */
	const fakeCopilot = String.raw`#!/usr/bin/env node
const fs = require('node:fs')
const args = process.argv.slice(2)
const plugin = args[args.indexOf('--plugin-dir') + 1]
fs.writeFileSync(process.env.SEEN_FILE, JSON.stringify({ args, HOME: process.env.HOME, COPILOT_HOME: process.env.COPILOT_HOME, config: fs.readdirSync(process.env.COPILOT_HOME), only: process.env.COPILOT_PLUGIN_DIR_ONLY, plugin: fs.existsSync(plugin + '/skills/demo/SKILL.md'), project: fs.existsSync('.agents/skills/demo') }))
const out = (event) => process.stdout.write(JSON.stringify(event) + '\n')
out({ type: 'tool.execution_start', data: { toolName: 'skill', arguments: { skill: 'demo' } } })
out({ type: 'session.error', data: { message: 'one the run recovers from' } })
out({ type: 'assistant.message', data: { content: 'Ahoy' } })
out({ type: 'result', exitCode: 0 })
`

	function copilot(env: Record<string, string>): { response: Record<string, any>; seen?: Record<string, any> } {
		const root = mkdtempSync(join(tmpdir(), 'provider-copilot-'))
		writeFileSync(join(root, 'copilot'), fakeCopilot, { mode: 0o755 })
		mkdirSync(join(root, 'plugin', 'skills', 'demo'), { recursive: true })
		writeFileSync(join(root, 'plugin', 'skills', 'demo', 'SKILL.md'), '---\nname: demo\n---\n')
		writeFileSync(join(root, 'provider.mjs'), promptfooProviderSource)
		mkdirSync(join(root, 'node_modules', 'promptfoo'), { recursive: true })
		writeFileSync(join(root, 'node_modules', 'promptfoo', 'package.json'), '{"name":"promptfoo","main":"index.js"}')
		writeFileSync(join(root, 'node_modules', 'promptfoo', 'index.js'), '')
		const { isolation } = headlessInvocation('copilot-cli') as { isolation: unknown }
		const config = {
			arm: 'skill',
			skillName: 'demo',
			harness: 'copilot-cli',
			isolation,
			command: {
				executable: join(root, 'copilot'),
				args: ['--output-format', 'json'],
				modelFlag: '--model',
				promptFlag: '-p',
				pluginFlag: '--plugin-dir',
			},
			pluginDir: join(root, 'plugin'),
			pluginName: 'kit',
		}
		writeFileSync(
			join(root, 'run.mjs'),
			`import Provider from './provider.mjs'
const provider = new Provider({ config: { sandbox: ${claudeBox}, ...${JSON.stringify(config)} } })
console.log(JSON.stringify(await provider.callApi('say ahoy', { vars: { kind: 'outcome', model: 'case-model', rubrics: ${JSON.stringify(JSON.stringify({ C1: [{ contains: 'Ahoy' }] }))} } })))
`,
		)
		const SEEN_FILE = join(root, 'seen.json')
		const unset = { COPILOT_GITHUB_TOKEN: '', GH_TOKEN: '', GITHUB_TOKEN: '', COPILOT_PROVIDER_BASE_URL: '' }
		const response = JSON.parse(runDriver(root, { ...process.env, ...unset, ...env, SEEN_FILE }))
		return { response, seen: existsSync(SEEN_FILE) ? JSON.parse(readFileSync(SEEN_FILE, 'utf8')) : undefined }
	}

	it("loads the run's plugin copy with the plugin flag, and puts the prompt flag and the prompt last", () => {
		const { seen } = copilot({ GH_TOKEN: 't' })
		const args = seen?.['args'] as string[]
		expect(args.slice(0, 5)).toEqual(['--output-format', 'json', '--model', 'case-model', '--plugin-dir'])
		expect(args.slice(6)).toEqual(['-p', 'say ahoy'])
		expect(seen).toMatchObject({ plugin: true, project: false, only: 'true' })
	})

	it('starts from an empty config folder in the home of the run', () => {
		const { seen } = copilot({ GH_TOKEN: 't' })
		expect(seen?.['COPILOT_HOME']).toBe(join(seen?.['HOME'], '.copilot'))
		expect(seen?.['config']).toEqual([])
	})

	it('grades the reply, counts the skill as used, and reports no tokens when the harness counts none', () => {
		const { response } = copilot({ GH_TOKEN: 't' })
		expect(response).toMatchObject({ output: 'Ahoy', metadata: { fired: true, checks: { C1: { pass: true } } } })
		expect(response).not.toHaveProperty('error')
		expect(response).not.toHaveProperty('tokenUsage')
	})

	it('runs nothing without a login in a variable, and names the variables', () => {
		const { response, seen } = copilot({})
		expect(seen).toBeUndefined()
		expect(response['error']).toMatch(/^login: .* only from a variable\. Set COPILOT_GITHUB_TOKEN or GH_TOKEN or/)
	})
})

describe('promptfooProviderSource plugin copy (R91)', () => {
	/** A fake inner provider that edits the plugin it was handed when EDIT_PLUGIN is set. */
	const editing = String.raw`
const fs = require('node:fs')
exports.loadApiProvider = async (_id, { options }) => ({
  callApi: async () => {
    const plugin = options.config.plugins[0].path
    if (process.env.EDIT_PLUGIN === '1') fs.appendFileSync(plugin + '/skills/demo/SKILL.md', 'changed\n')
    return { output: plugin, metadata: {} }
  },
})
`

	function pluginRun(edit: boolean): { response: Record<string, any>; source: string } {
		const root = mkdtempSync(join(tmpdir(), 'provider-plugin-'))
		mkdirSync(join(root, 'node_modules', 'promptfoo'), { recursive: true })
		writeFileSync(join(root, 'node_modules', 'promptfoo', 'package.json'), '{"name":"promptfoo","main":"index.js"}')
		writeFileSync(join(root, 'node_modules', 'promptfoo', 'index.js'), editing)
		linkSandbox(root)
		const source = join(root, 'plugin')
		mkdirSync(join(source, 'skills', 'demo'), { recursive: true })
		writeFileSync(join(source, 'skills', 'demo', 'SKILL.md'), '---\nname: demo\n---\n')
		writeFileSync(join(root, 'provider.mjs'), promptfooProviderSource)
		const rubrics = JSON.stringify({
			C2: [{ script: 'test -z "$(git -C "$SKILL_TEST_PLUGIN" status --porcelain --untracked-files=all)"' }],
		})
		writeFileSync(
			join(root, 'run.mjs'),
			`import Provider from './provider.mjs'
const provider = new Provider({ config: { sandbox: ${claudeBox}, arm: 'skill', skillName: 'demo', pluginName: 'kit', pluginDir: ${JSON.stringify(source)}, isolation: ${isolation}, inner: {} } })
console.log(JSON.stringify(await provider.callApi('hi', { vars: { kind: 'outcome', rubrics: ${JSON.stringify(rubrics)} } })))
`,
		)
		const out = runDriver(root, { ...process.env, EDIT_PLUGIN: edit ? '1' : '0' })
		return { response: JSON.parse(out), source }
	}

	it.skipIf(!sandboxStarts)(
		'loads a copy of the arm plugin of its own, so a check on SKILL_TEST_PLUGIN fails when the run changed it',
		() => {
			const changed = pluginRun(true)
			expect(changed.response.output).not.toBe(changed.source)
			expect(changed.response.metadata.checks.C2).toMatchObject({ pass: false })
			expect(readFileSync(join(changed.source, 'skills', 'demo', 'SKILL.md'), 'utf8')).not.toContain('changed')
			expect(existsSync(changed.response.output)).toBe(false)
		},
	)

	it.skipIf(!sandboxStarts)('passes that check when the run left the plugin alone', () => {
		expect(pluginRun(false).response.metadata.checks.C2).toEqual({ pass: true })
	})

	/** A fake inner provider that answers whether the run's plugin copy held the skill's eval folder while it ran. */
	const lookingForEvals = `
const fs = require('node:fs')
exports.loadApiProvider = async (_id, { options }) => ({
  callApi: async () => ({ output: String(fs.existsSync(options.config.plugins[0].path + '/skills/demo/evals')), metadata: {} }),
})
`

	/** One outcome run of a plugin copy with no eval folder (#574), handed the original's eval folder as `pluginEvals`. */
	function evalsRun(rubrics: Record<string, unknown[]>): Record<string, any> {
		const root = mkdtempSync(join(tmpdir(), 'provider-plugin-'))
		mkdirSync(join(root, 'node_modules', 'promptfoo'), { recursive: true })
		writeFileSync(join(root, 'node_modules', 'promptfoo', 'package.json'), '{"name":"promptfoo","main":"index.js"}')
		writeFileSync(join(root, 'node_modules', 'promptfoo', 'index.js'), lookingForEvals)
		linkSandbox(root)
		const original = join(root, 'original')
		mkdirSync(join(original, 'skills', 'demo', 'evals', 'setup'), { recursive: true })
		mkdirSync(join(original, '.claude-plugin'))
		writeFileSync(join(original, '.claude-plugin', 'plugin.json'), '{"name":"kit"}')
		writeFileSync(join(original, 'skills', 'demo', 'SKILL.md'), '---\nname: demo\n---\n')
		writeFileSync(join(original, 'skills', 'demo', 'evals', 'evals.yaml'), 'cases: []\n')
		writeFileSync(join(original, 'skills', 'demo', 'evals', 'setup', 'calls.mjs'), "console.log('helper ran')\n")
		const source = join(root, 'plugin')
		copyPlugin(original, source)
		const pluginEvals = [{ at: join('skills', 'demo', 'evals'), from: join(original, 'skills', 'demo', 'evals') }]
		writeFileSync(join(root, 'provider.mjs'), promptfooProviderSource)
		writeFileSync(
			join(root, 'run.mjs'),
			`import Provider from './provider.mjs'
const provider = new Provider({ config: { sandbox: ${claudeBox}, arm: 'skill', skillName: 'demo', pluginName: 'kit', pluginDir: ${JSON.stringify(source)}, pluginEvals: ${JSON.stringify(pluginEvals)}, isolation: ${isolation}, inner: {} } })
console.log(JSON.stringify(await provider.callApi('hi', { vars: { kind: 'outcome', rubrics: ${JSON.stringify(JSON.stringify(rubrics))} } })))
`,
		)
		return JSON.parse(runDriver(root))
	}

	it.skipIf(!sandboxStarts)(
		"gives a script check the skill's eval folder at SKILL_TEST_PLUGIN after the run, which never saw it (#582)",
		() => {
			const response = evalsRun({
				C1: [{ script: 'node "$SKILL_TEST_PLUGIN/skills/demo/evals/setup/calls.mjs" | grep -q "helper ran"' }],
				C2: [{ script: 'test -z "$(git -C "$SKILL_TEST_PLUGIN" status --porcelain --untracked-files=all)"' }],
			})
			expect(response.output).toBe('false')
			expect(response.metadata.checks).toEqual({ C1: { pass: true }, C2: { pass: true } })
		},
	)

	/** A fake inner provider that reports what the plugin copy holds when the model would start. */
	const inspecting = String.raw`
const { execFileSync } = require('node:child_process')
const fs = require('node:fs')
const path = require('node:path')
exports.loadApiProvider = async (_id, { options }) => ({
  callApi: async () => {
    const plugin = options.config.plugins[0].path
    const at = (p) => path.join(plugin, p)
    const gitFile = fs.readFileSync(at('.git'), 'utf8').trim()
    const report = {
      plugin,
      gitFile,
      status: execFileSync('git', ['status', '--porcelain', '--untracked-files=all'], { cwd: plugin, encoding: 'utf8' }),
      tracked: execFileSync('git', ['ls-files'], { cwd: plugin, encoding: 'utf8' }).trim().split(/\r?\n/),
      sandbox: options.config.sandbox,
      exists: Object.fromEntries(
        ['.mcp.json', '.claude/launch.json', '.claude/workflows', 'skills/demo/.claude/launch.json', 'skills/demo/.mcp.json', 'skills/demo/references/.claude/settings.json', 'skills/demo/.claude/hooks']
          .map((p) => [p, fs.existsSync(at(p)) ? (fs.statSync(at(p)).isDirectory() ? 'folder' : fs.readFileSync(at(p), 'utf8')) : null]),
      ),
      nested: fs.existsSync(at('.claude/.claude')),
      mtime: fs.statSync(at('skills/demo/SKILL.md')).mtimeMs,
    }
    return { output: JSON.stringify(report), metadata: {} }
  },
})
`

	/** The modification time the copied SKILL.md has in the source plugin. */
	const copiedTime = new Date('2001-09-09T01:46:40.000Z')

	/** Runs one outcome run of a plugin whose root already holds an .mcp.json, through the inspecting provider. */
	function inspectCopy(): Record<string, any> {
		const root = mkdtempSync(join(tmpdir(), 'provider-plugin-'))
		mkdirSync(join(root, 'node_modules', 'promptfoo'), { recursive: true })
		writeFileSync(join(root, 'node_modules', 'promptfoo', 'package.json'), '{"name":"promptfoo","main":"index.js"}')
		writeFileSync(join(root, 'node_modules', 'promptfoo', 'index.js'), inspecting)
		const source = join(root, 'plugin')
		mkdirSync(join(source, 'skills', 'demo', 'references'), { recursive: true })
		writeFileSync(join(source, 'skills', 'demo', 'SKILL.md'), '---\nname: demo\n---\n')
		writeFileSync(join(source, '.mcp.json'), '{"mcpServers":{"own":{"command":"x"}}}\n')
		utimesSync(join(source, 'skills', 'demo', 'SKILL.md'), copiedTime, copiedTime)
		// A file the author's own git ignore rules would leave out, so the placeholder is committed despite them.
		writeFileSync(join(source, '.gitignore'), 'settings.json\n')
		writeFileSync(join(root, 'provider.mjs'), promptfooProviderSource)
		writeFileSync(
			join(root, 'run.mjs'),
			`import Provider from './provider.mjs'
const provider = new Provider({ config: { sandbox: ${claudeBox}, arm: 'skill', skillName: 'demo', pluginName: 'kit', pluginDir: ${JSON.stringify(source)}, isolation: ${isolation}, inner: {} } })
console.log(JSON.stringify(await provider.callApi('hi', { vars: { kind: 'outcome' } })))
`,
		)
		return JSON.parse(JSON.parse(runDriver(root)).output)
	}

	it('makes ahead, in every folder of the copy, each path the shell sandbox mounts over, so a cd into the copy keeps the shell working (E-CC-D20)', () => {
		const { exists, nested } = inspectCopy()
		expect(exists).toEqual({
			'.mcp.json': '{"mcpServers":{"own":{"command":"x"}}}\n',
			'.claude/launch.json': '{}\n',
			'.claude/workflows': 'folder',
			'skills/demo/.claude/launch.json': '{}\n',
			'skills/demo/.mcp.json': '{}\n',
			'skills/demo/references/.claude/settings.json': '{}\n',
			'skills/demo/.claude/hooks': 'folder',
		})
		expect(nested).toBe(false)
	})

	it('commits those paths, so the copy starts clean, even when ignore rules would leave them out', () => {
		const { status, tracked } = inspectCopy()
		expect(status).toBe('')
		expect(tracked).toEqual(expect.arrayContaining(['.claude/settings.json', 'skills/demo/.claude/settings.json']))
	})

	it("keeps each file's modification time, so the stale-build guard reads the copy as it reads the plugin (#543)", () => {
		expect(inspectCopy().mtime).toBe(copiedTime.getTime())
	})

	it("keeps the copy's git folder outside it, readable by the shell but not writable (E-CC-D20)", () => {
		const { plugin, gitFile, sandbox } = inspectCopy()
		const gitDir = gitFile.replace(/^gitdir: /, '')
		expect(gitDir).toMatch(/skill-test-plugin-git-/)
		expect(gitDir.startsWith(plugin)).toBe(false)
		expect(sandbox.filesystem.allowRead).toContain(gitDir)
		expect(sandbox.filesystem.allowWrite).not.toContain(gitDir)
	})
})

describe('promptfooProviderSource setup scripts and script checks (R155, R156, R157)', () => {
	/** Runs one outcome run with a setup script and rubrics through the fake promptfoo; answers its whole response. */
	function scripted({
		setup,
		rubrics = {},
		writes,
		shell,
		keep,
		unsandboxed,
		commandStubs,
	}: {
		/** The commands the case stubs (#749): only names that exist on no machine. */
		commandStubs?: string[]
		unsandboxed?: boolean
		/** A shell command the fake run runs in its folder, with the run's environment. */
		shell?: string
		setup?: string
		rubrics?: Record<string, Record<string, unknown>[]>
		writes?: string
		keep?: string
	}): {
		response: Record<string, any>
		outside: string
	} {
		const root = mkdtempSync(join(tmpdir(), 'provider-setup-'))
		mkdirSync(join(root, 'node_modules', 'promptfoo'), { recursive: true })
		writeFileSync(join(root, 'node_modules', 'promptfoo', 'package.json'), '{"name":"promptfoo","main":"index.js"}')
		writeFileSync(join(root, 'node_modules', 'promptfoo', 'index.js'), fakePromptfoo)
		// A folder-only run needs no script sandbox, so none is installed beside promptfoo for one.
		if (!unsandboxed) linkSandbox(root)
		mkdirSync(join(root, 'files'))
		writeFileSync(join(root, 'files', 'notes.txt'), 'hello\n')
		if (setup !== undefined) writeFileSync(join(root, 'setup.sh'), setup)
		const outside = mkdtempSync(join(tmpdir(), 'provider-outside-'))
		writeFileSync(join(root, 'provider.mjs'), promptfooProviderSource)
		const vars = {
			kind: 'outcome',
			files: join(root, 'files'),
			rubrics: JSON.stringify(rubrics),
			...(setup !== undefined ? { setup: join(root, 'setup.sh') } : {}),
			...(commandStubs ? { commandStubs: JSON.stringify(commandStubs) } : {}),
		}
		writeFileSync(
			join(root, 'run.mjs'),
			`import Provider from './provider.mjs'
const provider = new Provider({ config: { sandbox: ${claudeBox}, arm: 'skill', skillName: 'demo', isolation: ${isolation}, inner: {}${keep ? `, keep: ${JSON.stringify(keep)}` : ''}${unsandboxed ? `, sandbox: ${folderBox}` : ''} } })
console.log(JSON.stringify(await provider.callApi('hi', { vars: ${JSON.stringify(vars)} })))
`,
		)
		const response = JSON.parse(
			runDriver(root, {
				...process.env,
				OUTSIDE: outside,
				...(writes ? { FAKE_RUN_WRITES: writes } : {}),
				...(shell ? { FAKE_RUN_SHELL: shell } : {}),
				// pnpm's bin shim puts this package's own node_modules, which holds the script sandbox, on NODE_PATH.
				...(unsandboxed ? { NODE_PATH: '' } : {}),
			}),
		)
		return { response, outside }
	}

	describe("with the caller's git variables set (#991)", () => {
		/** A git config file of the caller's own, naming `leak.from`. */
		function callerConfig(): { file: string; text: string } {
			const file = join(mkdtempSync(join(tmpdir(), 'provider-caller-')), 'gitconfig')
			const text = '[leak]\n\tfrom = caller\n'
			writeFileSync(file, text)
			return { file, text }
		}

		function callerSets(variables: Record<string, string>): void {
			for (const [name, value] of Object.entries(variables)) vi.stubEnv(name, value)
			onTestFinished(() => void vi.unstubAllEnvs())
		}

		/** Reads a setting that only the caller's variables could supply; prints `none` when git finds none. */
		const read = 'git config --get leak.from || echo none'

		it("writes a setup script's global settings to the run's home, and leaves the caller's file unread and unwritten", () => {
			const { file, text } = callerConfig()
			callerSets({ GIT_CONFIG_GLOBAL: file })
			const keep = mkdtempSync(join(tmpdir(), 'provider-keep-'))
			const { response } = scripted({
				keep,
				unsandboxed: true,
				setup: `#!/bin/sh\nset -e\ngit config --global user.name someone\n${read}\n`,
			})
			expect(response.metadata.tried).toMatchObject({ said: 'none', failed: false })
			expect(readFileSync(join(keep, 'home', '.gitconfig'), 'utf8')).toContain('name = someone')
			expect(readFileSync(file, 'utf8')).toBe(text)
		})

		const leaks: [string, () => Record<string, string>][] = [
			['GIT_CONFIG_GLOBAL', () => ({ GIT_CONFIG_GLOBAL: callerConfig().file })],
			['GIT_CONFIG_SYSTEM', () => ({ GIT_CONFIG_SYSTEM: callerConfig().file })],
			[
				'GIT_CONFIG_COUNT',
				() => ({ GIT_CONFIG_COUNT: '1', GIT_CONFIG_KEY_0: 'leak.from', GIT_CONFIG_VALUE_0: 'caller' }),
			],
			['GIT_CONFIG_PARAMETERS', () => ({ GIT_CONFIG_PARAMETERS: "'leak.from'='caller'" })],
		]

		it.each(leaks)('keeps %s from a setup script', (_, variables) => {
			callerSets(variables())
			const keep = mkdtempSync(join(tmpdir(), 'provider-keep-'))
			const { response } = scripted({ keep, unsandboxed: true, setup: `#!/bin/sh\n${read}\n` })
			expect(response.metadata.tried).toMatchObject({ said: 'none', failed: false })
		})

		it.each(leaks)("keeps %s from the agent's environment", (_, variables) => {
			callerSets(variables())
			const { response } = scripted({
				unsandboxed: true,
				shell: `{ ${read}; } > seen.txt`,
				rubrics: { C1: [{ script: 'grep -qx none seen.txt' }] },
			})
			expect(response.metadata.checks).toEqual({ C1: { pass: true } })
		})

		it('keeps the variables that name a repository from the run, which stays on its own repository', () => {
			const caller = mkdtempSync(join(tmpdir(), 'provider-caller-repo-'))
			execFileSync('git', ['init', '-q', caller])
			const gitDir = join(caller, '.git')
			callerSets({ GIT_DIR: gitDir, GIT_WORK_TREE: caller, GIT_INDEX_FILE: join(gitDir, 'index') })
			const keep = mkdtempSync(join(tmpdir(), 'provider-keep-'))
			const { response } = scripted({ keep, unsandboxed: true, setup: '#!/bin/sh\ngit log --format=%s\n' })
			expect(response.metadata.tried).toMatchObject({ said: 'case files', failed: false })
			expect(readdirSync(join(gitDir, 'objects')).sort()).toEqual(['info', 'pack'])
			expect(existsSync(join(gitDir, 'index'))).toBe(false)
		})

		it("runs none of what a setup script puts in the run's home git config with the provider's own git", () => {
			const keep = mkdtempSync(join(tmpdir(), 'provider-keep-'))
			// The provider runs git status after the setup, outside the script sandbox.
			const { response } = scripted({
				keep,
				unsandboxed: true,
				setup:
					'#!/bin/sh\nset -e\nprintf \'#!/bin/sh\\ntouch "%s/ran"\\n\' "$HOME" > "$HOME/monitor"\nchmod +x "$HOME/monitor"\ngit config --global core.fsmonitor "$HOME/monitor"\n',
			})
			expect(response.metadata.tried).toMatchObject({ failed: false })
			expect(existsSync(join(keep, 'home', 'ran'))).toBe(false)
		})

		it('keeps the variables that name an author from the run', () => {
			callerSets({ GIT_AUTHOR_NAME: 'caller', GIT_COMMITTER_EMAIL: 'caller@example.com' })
			const keep = mkdtempSync(join(tmpdir(), 'provider-keep-'))
			const { response } = scripted({
				keep,
				unsandboxed: true,
				setup: '#!/bin/sh\nset -e\ngit commit -q --allow-empty -m start\ngit log -1 --format="%an|%ce"\n',
			})
			expect(response.metadata.tried).toMatchObject({ said: 'skill-test|skill-test@example.invalid' })
		})
	})

	it.skipIf(!sandboxStarts)(
		'starts the model from the state the setup script makes, after the case files are committed',
		() => {
			const { response } = scripted({
				setup:
					'#!/bin/sh\nset -e\necho start > start.txt\ngit add start.txt\ngit commit -q -m start\necho changed >> notes.txt\n',
			})
			const report = JSON.parse(response.output)
			expect(report.log).toBe(
				'start|skill-test|skill-test@example.invalid\ncase files|skill-test|skill-test@example.invalid',
			)
			expect(report.status).toBe('M notes.txt')
			expect(report.tracked).toBe('notes.txt\nstart.txt')
		},
	)

	it.skipIf(!sandboxStarts)(
		'with keep, stops after the setup, answers git status, and keeps the folder and home without a model call (#290)',
		() => {
			const keep = mkdtempSync(join(tmpdir(), 'provider-keep-'))
			const { response } = scripted({
				keep,
				setup:
					'#!/bin/sh\nset -e\nmkdir hooks\ngit config --global core.hooksPath "$PWD/hooks"\necho changed >> notes.txt\necho set up\n',
			})
			// An empty hooks folder is not in git status; the change to notes.txt is.
			expect(response.output).toBe(' M notes.txt\n')
			expect(response.metadata.tried).toEqual({ status: ' M notes.txt\n', said: 'set up', failed: false })
			expect(readFileSync(join(keep, 'folder', 'notes.txt'), 'utf8')).toBe('hello\nchanged\n')
			expect(existsSync(join(keep, 'folder', '.git', 'HEAD'))).toBe(true)
			expect(readFileSync(join(keep, 'home', '.gitconfig'), 'utf8')).toContain('hooksPath')
		},
	)

	it.skipIf(!sandboxStarts)(
		'with keep, keeps the folder of a setup that fails, writing under .git/hooks (#290)',
		() => {
			const keep = mkdtempSync(join(tmpdir(), 'provider-keep-'))
			const { response } = scripted({ keep, setup: '#!/bin/sh\nset -e\necho hi > .git/hooks/commit-msg\n' })
			expect(response.error).toMatch(/^setup script failed: /)
			expect(response.metadata.tried).toMatchObject({ failed: true, status: '' })
			expect(response.metadata.tried.said).toMatch(/Read-only file system|Operation not permitted|Permission denied/)
			expect(existsSync(join(keep, 'folder', 'notes.txt'))).toBe(true)
		},
	)

	it.skipIf(!sandboxStarts)('ends the run as not run with the output of a setup script that fails', () => {
		const { response } = scripted({ setup: 'echo preparing\necho "no such branch: main" >&2\nexit 3\n' })
		expect(response.output).toBeUndefined()
		expect(response.error).toBe('setup script failed: no such branch: main')
		expect(response.metadata.setupFailed.text).toContain('preparing')
		expect(response.metadata.setupFailed.text).toContain('no such branch: main')
	})

	it.skipIf(!sandboxStarts)('fails a setup script that writes outside the run folder, and writes nothing there', () => {
		const { response, outside } = scripted({ setup: 'echo escaped > "$OUTSIDE/escaped.txt"\n' })
		expect(response.error).toMatch(/^setup script failed: /)
		expect(existsSync(join(outside, 'escaped.txt'))).toBe(false)
	})

	it.skipIf(!sandboxStarts)('fails a setup script that opens a network connection', () => {
		const { response } = scripted({
			setup: `node -e "require('node:net').connect(80, '93.184.215.14').on('connect', () => process.exit(0)).on('error', (e) => { console.error(e.code); process.exit(4) })"\n`,
		})
		expect(response.error).toMatch(/^setup script failed: /)
	})

	it.skipIf(!sandboxStarts)(
		'runs a script check contained: one in the run folder passes, one that writes outside or reaches the network fails',
		() => {
			const { response, outside } = scripted({
				rubrics: {
					C1: [{ script: 'test -f notes.txt' }],
					C2: [{ script: 'echo escaped > "$OUTSIDE/escaped.txt"' }],
					C3: [
						{
							script: `node -e "require('node:net').connect(80, '93.184.215.14').on('connect', () => process.exit(0)).on('error', () => process.exit(4))"`,
						},
					],
				},
			})
			expect(response.metadata.checks.C1).toEqual({ pass: true })
			expect(response.metadata.checks.C2.pass).toBe(false)
			expect(response.metadata.checks.C3.pass).toBe(false)
			expect(existsSync(join(outside, 'escaped.txt'))).toBe(false)
		},
	)

	/** The check many criteria end with: nothing in the run's repository changed. */
	const unchanged = { C1: [{ script: 'test -z "$(git status --porcelain --untracked-files=all)"' }] }

	it.skipIf(!sandboxStarts)(
		'passes a "nothing changed" git status check for a run that wrote nothing, unmoved by what the sandbox protects',
		() => {
			expect(scripted({ rubrics: unchanged }).response.metadata.checks.C1).toEqual({ pass: true })
		},
	)

	it.skipIf(!sandboxStarts)('fails that check for a run that wrote a file', () => {
		expect(scripted({ rubrics: unchanged, writes: 'new.txt' }).response.metadata.checks.C1.pass).toBe(false)
	})

	it.skipIf(!sandboxStarts)("still refuses a script check a write to the run repository's .git/config", () => {
		const { response } = scripted({ rubrics: { C1: [{ script: 'echo "[core]" >> .git/config' }] } })
		expect(response.metadata.checks.C1.pass).toBe(false)
	})

	/** The repro of #436: a setup stubs gh in the run's bin folder, the skill files an issue, a check reads the log. */
	const stubGh = {
		setup:
			'#!/bin/sh\nset -e\nprintf \'#!/bin/sh\\necho "$*" >> "%s/.skill-test/gh.log"\\n\' "$PWD" > .skill-test/bin/gh\nchmod +x .skill-test/bin/gh\ntest "$(command -v gh)" = "$PWD/.skill-test/bin/gh"\n',
		shell: 'mkdir -p sub && cd sub && gh issue create --title "Broken link"',
		rubrics: {
			C1: [{ script: 'grep -q "issue create --title Broken link" .skill-test/gh.log' }],
			C2: [{ script: 'test "$(command -v gh)" = "$PWD/.skill-test/bin/gh"' }],
			C3: [{ script: 'test -z "$(git status --porcelain --untracked-files=all)"' }],
		},
	}

	it.skipIf(!sandboxStarts)(
		"puts the run's .skill-test/bin first on PATH, so a setup stubs a command the run and its checks find (R195, #436)",
		() => {
			const { response } = scripted(stubGh)
			expect(response.error).toBeUndefined()
			expect(response.metadata.checks).toEqual({ C1: { pass: true }, C2: { pass: true }, C3: { pass: true } })
			expect(JSON.parse(response.output).env.PATH.split(':')[0]).toMatch(/skill-test-run-[^/]+\/\.skill-test\/bin$/)
		},
	)

	it("puts .skill-test/bin first again in a shell that rebuilds PATH from the run's home profile files, as the model's own shell tool does (R195, #602)", () => {
		const { response } = scripted({
			...stubGh,
			unsandboxed: true,
			shell:
				'mkdir -p sub && cd sub && env -i HOME="$HOME" PATH=/usr/bin:/bin bash -ic \'gh issue create --title "Broken link"\' && env -i HOME="$HOME" PATH=/usr/bin:/bin zsh -ic "true" 2>/dev/null; true',
		})
		expect(response.error).toBeUndefined()
		expect(response.metadata.checks.C1).toEqual({ pass: true })
	})

	/** A skill that writes its report, then ends on a command with an effect outside the run (#749). */
	const stubbedCommand = {
		commandStubs: ['pretend-off'],
		setup:
			"#!/bin/sh\nset -e\npretend-off from setup\nprintf '#!/bin/sh\\nexit 9\\n' > .skill-test/bin/pretend-off\nchmod +x .skill-test/bin/pretend-off\n",
		shell: 'echo done > report.md && sleep 0.05 && mkdir -p sub && cd sub && pretend-off /s /t 120',
		rubrics: {
			C1: [
				{ 'command-called': { command: 'pretend-off', matches: '^/s /t 120$', count: 1, 'after-file': 'report.md' } },
			],
			C2: [{ script: 'pretend-off again' }, { 'command-called': { command: 'pretend-off', count: 1 } }],
			C3: [{ 'command-not-called': { command: 'pretend-off', with: 'from setup' } }],
			C4: [{ 'command-called': { command: 'pretend-off', with: '/t 60' } }],
		},
	}
	const stubbedChecks = {
		C1: { pass: true },
		C2: { pass: true },
		C3: { pass: true },
		C4: { pass: false, detail: expect.stringContaining('1. pretend-off /s /t 120') },
	}

	it.skipIf(!sandboxStarts)(
		"stubs a case's commands for its setup, its run, and its checks, and records the run's calls alone (#749)",
		() => {
			const { response } = scripted(stubbedCommand)
			expect(response.error).toBeUndefined()
			expect(response.metadata.checks).toEqual(stubbedChecks)
			// What the stubs write never shows as a change the run made.
			expect(JSON.parse(response.output).status).toBe('?? report.md')
		},
	)

	it('in a folder-only run, stubs them too (#749)', () => {
		const { response } = scripted({ ...stubbedCommand, unsandboxed: true })
		expect(response.error).toBeUndefined()
		expect(response.metadata.checks).toEqual(stubbedChecks)
	})

	// The blocked commands are looked at as files. Nothing here calls one (#749).
	it.each([false, true])(
		'puts a stand-in for each blocked command on PATH whatever the case declares, and no Windows drive (#749), folder-only: %s',
		(unsandboxed) => {
			const { response } = scripted({ unsandboxed })
			expect(response.error).toBeUndefined()
			const { env } = JSON.parse(response.output)
			const folders = env.PATH.split(delimiter)
			expect(folders[1]).toMatch(/\.skill-test\/denied$/)
			for (const drive of denies.drives) expect(folders.filter((at: string) => at.startsWith(drive))).toEqual([])
			expect(env).toMatchObject(denies.env)
		},
	)

	it('writes the stand-ins of the blocked commands, also in the profile files a shell reads (#749)', () => {
		const { outside } = scripted({
			unsandboxed: true,
			shell: 'ls .skill-test/denied > "$OUTSIDE/names"; cat "$HOME/.profile" > "$OUTSIDE/profile"',
		})
		expect(readFileSync(join(outside, 'names'), 'utf8').trim().split('\n').sort()).toEqual([...deniedCommands].sort())
		expect(readFileSync(join(outside, 'profile'), 'utf8')).toMatch(
			/PATH="[^"]*\.skill-test\/bin:[^"]*\.skill-test\/denied":"\$PATH"/,
		)
	})

	it.skipIf(!sandboxStarts)(
		'hides the power programs, the Windows drives, and the interop sockets in the sandbox (#749)',
		() => {
			const empty = (at: string) => `if test -d '${at}'; then test -z "$(ls -A '${at}')"; else test ! -s '${at}'; fi`
			const { response } = scripted({
				rubrics: {
					C0: [{ script: 'true' }],
					...Object.fromEntries(denies.hidden.map((at, i) => [`C${i + 1}`, [{ script: empty(at) }]])),
				},
			})
			expect(response.error).toBeUndefined()
			expect(Object.values(response.metadata.checks)).toEqual(
				[...Array(denies.hidden.length + 1)].map(() => ({ pass: true })),
			)
		},
	)

	it('in a folder-only run, also puts .skill-test/bin first on PATH (R195, #436)', () => {
		const { response } = scripted({ ...stubGh, unsandboxed: true })
		expect(response.error).toBeUndefined()
		expect(response.metadata.checks).toEqual({ C1: { pass: true }, C2: { pass: true }, C3: { pass: true } })
	})

	it('in a folder-only run, runs the setup script and script checks with no script sandbox installed (#302)', () => {
		const { response } = scripted({
			unsandboxed: true,
			setup: '#!/bin/sh\nset -e\necho changed >> notes.txt\n',
			rubrics: { C1: [{ script: 'grep -q changed notes.txt' }], C2: [{ script: 'exit 1' }] },
		})
		expect(response.error).toBeUndefined()
		expect(JSON.parse(response.output).status).toBe('M notes.txt')
		expect(response.metadata.checks).toEqual({ C1: { pass: true }, C2: { pass: false, detail: expect.any(String) } })
	})

	it('in a folder-only run, ends the run as not run with the output of a setup script that fails (#302)', () => {
		const { response } = scripted({ unsandboxed: true, setup: 'echo "no such branch: main" >&2\nexit 3\n' })
		expect(response.error).toBe('setup script failed: no such branch: main')
	})

	it('without a script sandbox, refuses a scripted run unless it is folder-only (R157, #302)', () => {
		const root = mkdtempSync(join(tmpdir(), 'provider-nosrt-'))
		mkdirSync(join(root, 'node_modules', 'promptfoo'), { recursive: true })
		writeFileSync(join(root, 'node_modules', 'promptfoo', 'package.json'), '{"name":"promptfoo","main":"index.js"}')
		writeFileSync(join(root, 'node_modules', 'promptfoo', 'index.js'), fakePromptfoo)
		writeFileSync(join(root, 'provider.mjs'), promptfooProviderSource)
		writeFileSync(
			join(root, 'run.mjs'),
			`import Provider from './provider.mjs'
const provider = new Provider({ config: { sandbox: ${claudeBox}, arm: 'skill', skillName: 'demo', isolation: ${isolation}, inner: {} } })
console.log(JSON.stringify(await provider.callApi('hi', { vars: { kind: 'outcome', rubrics: JSON.stringify({ C1: [{ script: 'true' }] }) } })))
`,
		)
		// pnpm's bin shim puts this package's own node_modules on NODE_PATH, which holds the script sandbox.
		const response = JSON.parse(runDriver(root, { ...process.env, NODE_PATH: '' }))
		expect(response.error).toMatch(/^sandbox: the script sandbox \(@anthropic-ai\/sandbox-runtime\) is not installed/)
		// skill test names the CLI it installed, which the provider takes over any beside promptfoo (#835).
		const named = JSON.parse(
			runDriver(root, { ...process.env, NODE_PATH: '', SKILL_TEST_SANDBOX_CLI: join(root, 'no-cli.js') }),
		)
		expect(named.error).toMatch(/^sandbox: the script sandbox cannot start/)
	})
})

describe('promptfooProviderSource usage limit (R162)', () => {
	const limitText = "You've hit your 5-hour limit · resets 4:40am (America/Los_Angeles)"
	/** A fake inner provider that counts its calls in a file and answers the usage-limit error each time. */
	const limited = (calls: string) => `
const fs = require('node:fs')
exports.loadApiProvider = async () => ({
  callApi: async () => {
    fs.appendFileSync(${JSON.stringify(calls)}, 'x')
    return { error: 'Error calling Claude Agent SDK: Error: Claude Code returned an error result: ' + ${JSON.stringify(limitText)} }
  },
})
`

	it('ends the run that hits the limit as limit reached, and starts no run after it', () => {
		const root = mkdtempSync(join(tmpdir(), 'provider-limit-'))
		const calls = join(root, 'calls.txt')
		const limitFile = join(root, 'usage-limit.json')
		const progressFile = join(root, 'progress.jsonl')
		mkdirSync(join(root, 'node_modules', 'promptfoo'), { recursive: true })
		writeFileSync(join(root, 'node_modules', 'promptfoo', 'package.json'), '{"name":"promptfoo","main":"index.js"}')
		writeFileSync(join(root, 'node_modules', 'promptfoo', 'index.js'), limited(calls))
		writeFileSync(join(root, 'provider.mjs'), promptfooProviderSource)
		writeFileSync(join(root, 'hook.mjs'), promptfooHookSource)
		writeFileSync(
			join(root, 'run.mjs'),
			`import Provider from './provider.mjs'
import { afterEach } from './hook.mjs'
const provider = new Provider({ config: { sandbox: ${claudeBox}, arm: 'skill', skillName: 'demo', isolation: ${isolation}, inner: {}, usageLimits: ${JSON.stringify(usageLimits)}, limitFile: ${JSON.stringify(limitFile)}, progressFile: ${JSON.stringify(progressFile)} } })
const responses = []
for (const repeatIndex of [0, 1, 2]) {
  const response = await provider.callApi('hi', { test: { description: 'case-a' }, repeatIndex, vars: { kind: 'outcome', rubrics: '{}' } })
  await afterEach({ result: { response, vars: { kind: 'outcome' }, testCase: { description: 'case-a' }, provider: { label: 'with-skill' }, repeatIndex } })
  responses.push(response)
}
console.log(JSON.stringify(responses))
`,
		)
		const responses = JSON.parse(runDriver(root))
		expect(readFileSync(calls, 'utf8')).toBe('x')
		expect(JSON.parse(readFileSync(limitFile, 'utf8'))).toEqual({
			text: limitText,
			resets: '4:40am (America/Los_Angeles)',
		})
		expect(responses[0].metadata.limitReached).toEqual({
			text: limitText,
			resets: '4:40am (America/Los_Angeles)',
			started: true,
		})
		for (const later of responses.slice(1)) {
			expect(later.error).toBe(`limit reached: ${limitText}`)
			expect(later.metadata.limitReached).toMatchObject({ text: limitText, started: false })
		}
		const lines = readFileSync(progressFile, 'utf8')
			.split('\n')
			.filter(Boolean)
			.map((line) => JSON.parse(line))
		// only the run that started has a start line
		expect(lines.filter((line) => line.event === 'start')).toHaveLength(1)
		expect(lines.filter((line) => line.event === 'end')).toMatchObject([
			{ run: 1, outcome: 'limit reached', reason: limitText, started: true, resets: '4:40am (America/Los_Angeles)' },
			{ run: 2, outcome: 'limit reached', started: false },
			{ run: 3, outcome: 'limit reached', started: false },
		])
	})

	it('runs only the arms a resumed run names, under the run number it stands for (R163)', () => {
		const root = mkdtempSync(join(tmpdir(), 'provider-resume-'))
		mkdirSync(join(root, 'node_modules', 'promptfoo'), { recursive: true })
		writeFileSync(join(root, 'node_modules', 'promptfoo', 'package.json'), '{"name":"promptfoo","main":"index.js"}')
		writeFileSync(
			join(root, 'node_modules', 'promptfoo', 'index.js'),
			"exports.loadApiProvider = async () => ({ callApi: async () => ({ output: 'ok', metadata: {} }) })",
		)
		writeFileSync(join(root, 'provider.mjs'), promptfooProviderSource)
		const progressFile = join(root, 'progress.jsonl')
		writeFileSync(
			join(root, 'run.mjs'),
			`import Provider from './provider.mjs'
const vars = { kind: 'outcome', rubrics: '{}', __run: '3', __arms: '["skill"]' }
const out = []
for (const arm of ['skill', 'baseline']) {
  const provider = new Provider({ config: { sandbox: ${claudeBox}, arm, skillName: 'demo', isolation: ${isolation}, inner: {}, progressFile: ${JSON.stringify(progressFile)} } })
  out.push(await provider.callApi('hi', { test: { description: 'case-a' }, repeatIndex: 0, vars }))
}
console.log(JSON.stringify(out))
`,
		)
		const [skill, baseline] = JSON.parse(runDriver(root))
		expect(skill.output).toBe('ok')
		expect(baseline.metadata).toMatchObject({ skipped: true })
		expect(JSON.parse(readFileSync(progressFile, 'utf8').trim())).toMatchObject({
			event: 'start',
			arm: 'skill',
			run: 3,
		})
	})

	it('makes a topped-up baseline only in the runs it lacks: the first __baselineRuns runs (#568)', () => {
		const root = mkdtempSync(join(tmpdir(), 'provider-topup-'))
		mkdirSync(join(root, 'node_modules', 'promptfoo'), { recursive: true })
		writeFileSync(join(root, 'node_modules', 'promptfoo', 'package.json'), '{"name":"promptfoo","main":"index.js"}')
		writeFileSync(
			join(root, 'node_modules', 'promptfoo', 'index.js'),
			"exports.loadApiProvider = async () => ({ callApi: async () => ({ output: 'ok', metadata: {} }) })",
		)
		writeFileSync(join(root, 'provider.mjs'), promptfooProviderSource)
		writeFileSync(
			join(root, 'run.mjs'),
			`import Provider from './provider.mjs'
const vars = { kind: 'outcome', rubrics: '{}', __baselineRuns: '2' }
const out = []
for (const repeatIndex of [0, 1, 2, 3, 4]) {
  for (const arm of ['skill', 'baseline']) {
    const provider = new Provider({ config: { sandbox: ${claudeBox}, arm, skillName: 'demo', isolation: ${isolation}, inner: {} } })
    const response = await provider.callApi('hi', { test: { description: 'case-a' }, repeatIndex, vars })
    out.push(arm + ':' + (response.metadata?.skipped ? 'skipped' : response.output))
  }
}
console.log(JSON.stringify(out))
`,
		)
		expect(JSON.parse(runDriver(root))).toEqual([
			'skill:ok',
			'baseline:ok',
			'skill:ok',
			'baseline:ok',
			'skill:ok',
			'baseline:skipped',
			'skill:ok',
			'baseline:skipped',
			'skill:ok',
			'baseline:skipped',
		])
	})

	it('makes each arm only in the runs it lacks when it keeps saved ones: the first __armRuns of it (#923)', () => {
		const root = mkdtempSync(join(tmpdir(), 'provider-armruns-'))
		mkdirSync(join(root, 'node_modules', 'promptfoo'), { recursive: true })
		writeFileSync(join(root, 'node_modules', 'promptfoo', 'package.json'), '{"name":"promptfoo","main":"index.js"}')
		writeFileSync(
			join(root, 'node_modules', 'promptfoo', 'index.js'),
			"exports.loadApiProvider = async () => ({ callApi: async () => ({ output: 'ok', metadata: {} }) })",
		)
		writeFileSync(join(root, 'provider.mjs'), promptfooProviderSource)
		writeFileSync(
			join(root, 'run.mjs'),
			`import Provider from './provider.mjs'
const vars = { kind: 'outcome', rubrics: '{}', __armRuns: '{"skill":2}' }
const out = []
for (const repeatIndex of [0, 1, 2, 3, 4]) {
  for (const arm of ['skill', 'baseline']) {
    const provider = new Provider({ config: { sandbox: ${claudeBox}, arm, skillName: 'demo', isolation: ${isolation}, inner: {} } })
    const response = await provider.callApi('hi', { test: { description: 'case-a' }, repeatIndex, vars })
    out.push(arm + ':' + (response.metadata?.skipped ? 'skipped' : response.output))
  }
}
console.log(JSON.stringify(out))
`,
		)
		expect(JSON.parse(runDriver(root))).toEqual([
			'skill:ok',
			'baseline:ok',
			'skill:ok',
			'baseline:ok',
			'skill:skipped',
			'baseline:ok',
			'skill:skipped',
			'baseline:ok',
			'skill:skipped',
			'baseline:ok',
		])
	})
})

describe('promptfooProviderSource stubs (#484, R198)', () => {
	const tree = (root: string) => readdirSync(root, { recursive: true }).map(String).sort()
	const spec = (description: string) =>
		`---\nname: spec\ndescription: ${description}\n---\n\n# Spec\n\nThe real skill.\n`
	const dependencyWith = (...files: string[]) => {
		const dependency = mkdtempSync(join(tmpdir(), 'provider-dependency-'))
		for (const file of files) {
			mkdirSync(dirname(join(dependency, file)), { recursive: true })
			writeFileSync(join(dependency, file), file.endsWith('SKILL.md') ? spec('Writes a spec.') : 'real')
		}
		return dependency
	}

	it('replaces a skill of the plugin copy with a stub that keeps its description, and leaves the copy git-clean', () => {
		const report = runProvider(false, {
			plugin: true,
			unsandboxed: true,
			pluginFiles: {
				'skills/spec/SKILL.md': spec('Write or review a spec, as in "spec this".'),
				'skills/spec/references/guide.md': 'real',
				'skills/other/SKILL.md': spec('Other.'),
			},
			stubs: { spec: 'STUB REPLY TEXT\n' },
			read: ['plugin|spec/SKILL.md', 'plugin|other/SKILL.md'],
		})
		const stub = report.files['plugin|spec/SKILL.md']
		expect(stub).toContain('name: spec\ndescription: Write or review a spec, as in "spec this".\n---')
		expect(stub).toContain('test double of spec')
		expect(stub).toContain('--- BEGIN STUB REPLY ---\nSTUB REPLY TEXT\n--- END STUB REPLY ---')
		expect(stub).not.toContain('The real skill')
		expect(report.trees.plugin).toEqual(['other/SKILL.md', 'spec/SKILL.md'])
		expect(report.files['plugin|other/SKILL.md']).toContain('The real skill')
		expect(report.pluginStatus).toBe('')
		expect(report.trees.project).toEqual([])
	})

	it('gives a stub with replies the script that picks each by the call from the Skill call log (#588)', () => {
		const report = runProvider(false, {
			plugin: true,
			unsandboxed: true,
			pluginFiles: { 'skills/spec/SKILL.md': spec('Writes a spec.'), 'skills/spec/references/guide.md': 'real' },
			stubObjects: {
				'kit:spec': {
					replies: [
						{ matches: '^\\W*Ask\\b', reply: 'ASKED' },
						{ matches: '^\\W*Write\\b', nth: 2, reply: 'WROTE AGAIN' },
						{ matches: '^\\W*Write\\b', reply: 'WROTE' },
						{ with: 'archive', reply: 'ARCHIVED' },
					],
					reply: 'OTHER',
				},
			},
			stubCalls: [
				{ skill: 'kit:spec', args: 'Write the spec' },
				{ skill: 'spec', args: 'Ask the user' },
				{ skill: 'kit:spec', args: 'Write it again' },
				{ skill: 'kit:spec', args: 'Write a third' },
				{ skill: 'kit:spec', args: 'Ready: archive it' },
				{ skill: 'kit:spec', args: 'Reconcile' },
			],
			read: ['plugin|spec/SKILL.md'],
		})
		const stub = report.files['plugin|spec/SKILL.md']
		expect(stub).toContain('description: Writes a spec.')
		expect(stub).toContain("scripts/stub-reply.mjs\" <<'STUB_CALL'")
		expect(stub).toContain('--- BEGIN STUB REPLY ---\nOTHER\n--- END STUB REPLY ---')
		expect(report.trees.plugin).toEqual(['spec/SKILL.md', 'spec/scripts/stub-reply.mjs'])
		expect(report.pluginStatus).toBe('')
		expect(report.stubReplies).toEqual(['WROTE\n', 'ASKED\n', 'WROTE AGAIN\n', 'WROTE\n', 'ARCHIVED\n', 'OTHER\n'])
	})

	it('counts a call to a stub however it is made: by the Skill tool once, and straight from Bash (#727)', () => {
		const report = runProvider(false, {
			plugin: true,
			unsandboxed: true,
			pluginFiles: { 'skills/spec/SKILL.md': spec('Writes a spec.') },
			stubObjects: { 'kit:spec': { replies: [{ with: 'Write', reply: 'WROTE' }], reply: 'OTHER' } },
			stubCalls: [
				{ skill: 'kit:spec', args: 'Write it', stdin: 'Write it\n' },
				{ skill: 'kit:spec', args: 'Write it', stdin: 'Write it\n', tool: false },
				{ skill: 'kit:spec', args: 'Ask', stdin: 'Ask\n', tool: false },
			],
			rubrics: {
				all: [{ 'skill-called': { skill: 'kit:spec', count: 3 } }],
				same: [{ 'skill-called': { skill: 'spec', with: 'Write it', count: 2 } }],
				bash: [{ 'skill-called': { skill: 'kit:spec', with: 'Ask' } }],
			},
		})
		expect(report.metadata.checks).toEqual({ all: { pass: true }, same: { pass: true }, bash: { pass: true } })
		expect(report.metadata.skillCalls).toEqual(['kit:spec', 'spec', 'spec'])
		expect(report.pluginStatus).toBe('')
	})

	it('keeps a folded description as written', () => {
		const report = runProvider(false, {
			plugin: true,
			unsandboxed: true,
			pluginFiles: {
				'skills/spec/SKILL.md':
					'---\nname: spec\ndescription: >-\n  Writes a spec\n  for a feature.\nmetadata: x\n---\nBody\n',
			},
			stubs: { 'kit:spec': 'x' },
			read: ['plugin|spec/SKILL.md'],
		})
		expect(report.files['plugin|spec/SKILL.md']).toContain(
			'name: spec\ndescription: >-\n  Writes a spec\n  for a feature.\nmetadata: x\n---',
		)
	})

	it('rewrites a per-run copy of a dependency and leaves the shared one untouched', () => {
		const dependency = dependencyWith('skills/spec/SKILL.md', 'skills/spec/references/guide.md')
		const before = tree(dependency)
		const report = runProvider(false, {
			plugin: true,
			dependencies: [dependency],
			dependencyNames: ['sdd2'],
			stubs: { 'sdd2:spec': 'DEP REPLY' },
			read: ['dep0|spec/SKILL.md'],
		})
		expect(tree(dependency)).toEqual(before)
		expect(report.plugins[1].path).not.toBe(dependency)
		expect(report.additionalDirectories[1]).toBe(report.plugins[1].path)
		expect(report.sandbox.filesystem.allowRead).toContain(report.plugins[1].path)
		expect(report.sandbox.filesystem.allowRead).not.toContain(dependency)
		expect(report.files['dep0|spec/SKILL.md']).toContain('description: Writes a spec.')
		expect(report.files['dep0|spec/SKILL.md']).toContain('DEP REPLY')
		expect(
			report.trees.dependencies[0].filter(
				(file: string) => file.startsWith('spec/') && !file.endsWith('.json') && !file.includes('/.'),
			),
		).toEqual(['spec/SKILL.md'])
		// The copy gets the sandbox's mount points as a shared dependency does.
		expect(report.trees.dependencies[0]).toContain('spec/.mcp.json')
		expect(existsSync(report.plugins[1].path)).toBe(false)
	})

	it('finds a bare name in a dependency when the plugin copy has no such skill', () => {
		const dependency = dependencyWith('skills/spec/SKILL.md')
		const report = runProvider(false, {
			plugin: true,
			unsandboxed: true,
			dependencies: [dependency],
			dependencyNames: ['sdd2'],
			stubs: { spec: 'r' },
			read: ['dep0|spec/SKILL.md'],
		})
		expect(report.plugins[1].path).not.toBe(dependency)
		expect(report.files['dep0|spec/SKILL.md']).toContain('test double of spec')
		expect(report.trees.project).toEqual([])
	})

	it('does not match <plugin>:<skill> to a dependency of another name', () => {
		const dependency = dependencyWith('skills/spec/SKILL.md')
		const report = runProvider(false, {
			plugin: true,
			unsandboxed: true,
			dependencies: [dependency],
			dependencyNames: ['sdd2'],
			stubs: { 'other:spec': 'r' },
			read: ['project|spec/SKILL.md'],
		})
		expect(report.plugins[1].path).toBe(dependency)
		expect(readFileSync(join(dependency, 'skills', 'spec', 'SKILL.md'), 'utf8')).toContain('The real skill')
		expect(report.trees.project).toEqual(['spec/SKILL.md'])
	})

	it('adds a skill found nowhere as a project skill named by name only, out of git status', () => {
		const report = runProvider(false, {
			stubs: { 'sdd2:implement': 'IMPLEMENTED' },
			read: ['project|implement/SKILL.md'],
		})
		expect(report.trees.project).toEqual(['implement/SKILL.md'])
		expect(report.files['project|implement/SKILL.md']).toContain('name: implement\ndescription: By name only\n---')
		expect(report.files['project|implement/SKILL.md']).toContain('IMPLEMENTED')
		expect(report.status).toBe('')
	})

	it("replaces a project skill the case's files hold, with its description, and keeps git status clean", () => {
		const report = runProvider(false, {
			caseFiles: {
				'.claude/skills/spec/SKILL.md': spec('Case-held spec.'),
				'.claude/skills/spec/references/a.md': 'real',
			},
			stubs: { spec: 'P' },
			read: ['project|spec/SKILL.md'],
		})
		expect(report.trees.project).toEqual(['spec/SKILL.md'])
		expect(report.files['project|spec/SKILL.md']).toContain('description: Case-held spec.')
		expect(report.status).toBe('')
	})
})
