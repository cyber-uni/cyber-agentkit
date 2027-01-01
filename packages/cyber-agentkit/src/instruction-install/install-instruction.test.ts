import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, realpathSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { describe, expect, it } from 'vitest'
import type { HarnessId } from '../harness/harness-id.js'
import { injectInstruction } from './inject-instruction.js'
import { InstallError, type InstallRequest, installInstruction } from './install-instruction.js'

const rules = '# Rules\n\nIntro.\n\n## Retros\n\nCheck whether a retrospective is due.\n\n## Other\n\nUnrelated.\n'
const retros = '## Retros\n\nCheck whether a retrospective is due.'

function write(path: string, text: string): string {
	mkdirSync(dirname(path), { recursive: true })
	writeFileSync(path, text)
	return path
}

/** A project, a home, and a plugin outside both that ships the text. */
function world() {
	const base = realpathSync(mkdtempSync(join(tmpdir(), 'install-')))
	const root = join(base, 'project')
	const home = join(base, 'home')
	mkdirSync(join(root, '.git'), { recursive: true })
	mkdirSync(home)
	return { root, home, source: write(join(base, 'plugin', 'rules.md'), rules) }
}

type World = ReturnType<typeof world>

function install(at: World, harness: HarnessId | 'unknown', more: Partial<InstallRequest> = {}) {
	return installInstruction({
		source: at.source,
		heading: 'Retros',
		scope: 'project',
		harness,
		root: at.root,
		cwd: at.root,
		home: at.home,
		env: {},
		version: '9.9.9',
		...more,
	})
}

/** What the harness adds to the model's context when it runs the hook. */
function sessionStart(at: World, harness: HarnessId, more: { scope?: 'project' | 'user'; source?: string } = {}) {
	const line = injectInstruction({
		name: 'retros',
		harness,
		scope: more.scope ?? 'project',
		source: more.source,
		heading: more.source === undefined ? undefined : 'Retros',
		cwd: at.root,
		home: at.home,
		env: harness === 'claude-code' ? { CLAUDECODE: '1', CLAUDE_PROJECT_DIR: at.root } : {},
	})
	if (line === undefined) return undefined
	const output = JSON.parse(line)
	return output.hookSpecificOutput?.additionalContext ?? output.additionalContext
}

const json = (path: string) => JSON.parse(readFileSync(path, 'utf8'))
const command = 'npx -y cyber-agentkit@9.9.9 instruction inject --name retros'

const harnesses = [
	{
		harness: 'claude-code',
		file: '.claude/settings.json',
		userFile: '.claude/settings.json',
		userInstructions: '.claude/CLAUDE.md',
		loads: 'CLAUDE.md',
		config: (args: string) => ({ hooks: { SessionStart: [{ hooks: [{ type: 'command', command: args }] }] } }),
	},
	{
		harness: 'codex',
		file: '.codex/hooks.json',
		userFile: '.codex/hooks.json',
		userInstructions: '.codex/AGENTS.md',
		loads: 'AGENTS.md',
		config: (args: string) => ({ hooks: { SessionStart: [{ hooks: [{ type: 'command', command: args }] }] } }),
	},
	{
		harness: 'copilot-cli',
		file: '.github/hooks/agentkit-retros.json',
		userFile: '.copilot/hooks/agentkit-retros.json',
		userInstructions: '.copilot/copilot-instructions.md',
		loads: 'AGENTS.md',
		config: (args: string) => ({
			version: 1,
			hooks: { sessionStart: [{ type: 'command', bash: args, powershell: args, timeoutSec: 60 }] },
		}),
	},
] as const

describe.each(harnesses)('on $harness', ({ harness, file, userFile, userInstructions, loads, config }) => {
	it('installs a hook that injects one section at session start', () => {
		const at = world()
		const report = install(at, harness, { as: 'hook' })
		expect(report.status).toBe('installed')
		expect(json(join(at.root, file))).toEqual(config(`${command} --harness ${harness} --scope project`))
		expect(sessionStart(at, harness)).toBe(retros)
	})

	it('injects a whole file, installed for the user', () => {
		const at = world()
		install(at, harness, { as: 'hook', heading: undefined, name: 'retros', scope: 'user' })
		expect(json(join(at.home, userFile))).toEqual(config(`${command} --harness ${harness} --scope user`))
		expect(sessionStart(at, harness, { scope: 'user' })).toBe(rules.trim())
		expect(existsSync(join(at.root, file))).toBe(false)
	})

	it('does not load the text twice when the section is installed first', () => {
		const at = world()
		install(at, harness, { as: 'section', file: join(at.root, loads) })
		const report = install(at, harness, { as: 'hook' })
		expect(report.notes.join(' ')).toContain('already carries this text')
		expect(sessionStart(at, harness)).toBeUndefined()
	})

	it('does not load the text twice when the hook is installed first', () => {
		const at = world()
		install(at, harness, { as: 'hook' })
		const report = install(at, harness, { as: 'section', file: join(at.root, loads) })
		expect(report.notes.join(' ')).toContain('stays silent')
		expect(sessionStart(at, harness)).toBeUndefined()
	})

	it('writes a user section to the global file, which silences the user hook', () => {
		const at = world()
		install(at, harness, { as: 'hook', scope: 'user' })
		expect(install(at, harness, { as: 'section', scope: 'user' }).written).toEqual([
			join(at.home, userInstructions),
			join(at.home, '.agents/instructions/retros.sections.json'),
		])
		expect(sessionStart(at, harness, { scope: 'user' })).toBeUndefined()
	})

	it('adds the text once when the hook is installed at both scopes', () => {
		const at = world()
		install(at, harness, { as: 'hook', scope: 'user' })
		install(at, harness, { as: 'hook' })
		expect(sessionStart(at, harness, { scope: 'user' })).toBe(retros)
		expect(sessionStart(at, harness)).toBeUndefined()
	})

	it('changes nothing on a second install', () => {
		const at = world()
		install(at, harness, { as: 'hook' })
		const before = readFileSync(join(at.root, file), 'utf8')
		expect(install(at, harness, { as: 'hook' })).toMatchObject({ status: 'already-present', written: [] })
		expect(readFileSync(join(at.root, file), 'utf8')).toBe(before)
	})
})

describe('the two ways', () => {
	it('shows both, the section as the default, and writes nothing until one is picked', () => {
		const at = world()
		const report = install(at, 'claude-code')
		expect(report.status).toBe('planned')
		expect(report.options?.map((one) => [one.as, one.default])).toEqual([
			['section', true],
			['hook', false],
		])
		expect(readdirSync(at.root)).toEqual(['.git'])
		expect(readdirSync(at.home)).toEqual([])
	})

	it('installs the same source text as a section, after what the file holds', () => {
		const at = world()
		write(join(at.root, 'AGENTS.md'), '# Project\n')
		install(at, 'codex', { as: 'section' })
		expect(readFileSync(join(at.root, 'AGENTS.md'), 'utf8')).toBe(`# Project\n\n${retros}\n`)
		expect(existsSync(join(at.root, '.codex'))).toBe(false)
	})

	it('leaves a section the owner edited as it is', () => {
		const at = world()
		const edited = write(join(at.root, 'AGENTS.md'), '## Retros\n\nMy own words.\n')
		expect(install(at, 'codex', { as: 'section' }).status).toBe('already-present')
		expect(readFileSync(edited, 'utf8')).toBe('## Retros\n\nMy own words.\n')
	})

	it('says when the harness does not load the file the section went to', () => {
		const at = world()
		write(join(at.root, 'CLAUDE.md'), '# Project\n')
		const report = install(at, 'claude-code', { as: 'section' })
		expect(report.notes.join(' ')).toContain('does not load')
	})

	it('finds the text through an import', () => {
		const at = world()
		write(join(at.root, 'CLAUDE.md'), '@AGENTS.md\n')
		install(at, 'claude-code', { as: 'hook' })
		install(at, 'claude-code', { as: 'section' })
		expect(sessionStart(at, 'claude-code')).toBeUndefined()
	})

	it('reads a source the project holds at each session start', () => {
		const at = world()
		const source = write(join(at.root, 'docs', 'rules.md'), rules)
		install(at, 'codex', { as: 'hook', source })
		write(source, '## Retros\n\nNewer words.\n')
		expect(sessionStart(at, 'codex', { source: 'docs/rules.md' })).toBe('## Retros\n\nNewer words.')
		expect(json(join(at.root, '.codex/hooks.json')).hooks.SessionStart[0].hooks[0].command).toContain(
			'--source docs/rules.md --heading Retros',
		)
	})

	it('keeps the other hooks of a settings file, and replaces its own on a version change', () => {
		const at = world()
		const mine = { hooks: [{ type: 'command', command: 'echo hi' }] }
		const path = write(
			join(at.root, '.claude/settings.json'),
			JSON.stringify({ model: 'x', hooks: { SessionStart: [mine] } }),
		)
		install(at, 'claude-code', { as: 'hook' })
		install(at, 'claude-code', { as: 'hook', version: '10.0.0' })
		const { model, hooks } = json(path)
		expect(model).toBe('x')
		expect(hooks.SessionStart).toHaveLength(2)
		expect(hooks.SessionStart[0]).toEqual(mine)
		expect(hooks.SessionStart[1].hooks[0].command).toContain('cyber-agentkit@10.0.0')
	})

	it('adds nothing when another harness runs the Claude Code hook', () => {
		const at = world()
		install(at, 'claude-code', { as: 'hook' })
		const line = injectInstruction({
			name: 'retros',
			harness: 'claude-code',
			scope: 'project',
			cwd: at.root,
			home: at.home,
			env: {},
		})
		expect(line).toBeUndefined()
	})

	it('leaves a settings file that is not JSON, and writes nothing else', () => {
		const at = world()
		const path = write(join(at.root, '.claude/settings.json'), '{ // mine\n}')
		expect(() => install(at, 'claude-code', { as: 'hook' })).toThrow(InstallError)
		expect(readFileSync(path, 'utf8')).toBe('{ // mine\n}')
		expect(existsSync(join(at.root, '.agents'))).toBe(false)
	})
})

describe('an unsupported harness', () => {
	it.each(['cursor', 'gemini-cli', 'unknown'] as const)(
		'gets a clear message on %s, and nothing is written',
		(harness) => {
			const at = world()
			expect(() => install(at, harness, { as: 'hook' })).toThrow(
				/A hook is installed for claude-code, codex, copilot-cli only\. Nothing is written\./,
			)
			expect(install(at, harness).options?.[1]).toMatchObject({ as: 'hook', writes: [] })
			expect(() => install(at, harness, { as: 'section', scope: 'user' })).toThrow(/Nothing is written/)
			expect(readdirSync(at.root)).toEqual(['.git'])
			expect(readdirSync(at.home)).toEqual([])
		},
	)
})
