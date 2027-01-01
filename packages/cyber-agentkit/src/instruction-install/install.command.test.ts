import { mkdirSync, mkdtempSync, readdirSync, readFileSync, realpathSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { run } from '../cli.js'

const stdout = vi.spyOn(process.stdout, 'write').mockImplementation(() => true)
const stderr = vi.spyOn(process.stderr, 'write').mockImplementation(() => true)

afterEach(() => {
	stdout.mockClear()
	stderr.mockClear()
	vi.unstubAllEnvs()
	process.exitCode = undefined
})

/** A project the process runs in, under a home of its own. */
function project() {
	const base = realpathSync(mkdtempSync(join(tmpdir(), 'install-cli-')))
	const root = join(base, 'project')
	mkdirSync(join(root, '.git'), { recursive: true })
	mkdirSync(join(base, 'home'))
	writeFileSync(join(base, 'rules.md'), '## Retros\n\nCheck.\n')
	vi.spyOn(process, 'cwd').mockReturnValue(root)
	vi.stubEnv('HOME', join(base, 'home'))
	vi.stubEnv('CLAUDECODE', '1')
	vi.stubEnv('CLAUDE_PROJECT_DIR', root)
	vi.stubEnv('CLAUDE_CONFIG_DIR', '')
	return { root, source: join(base, 'rules.md') }
}

const cli = (...args: string[]) => run(['node', 'cyber-agentkit', 'instruction', ...args])
const printed = () => stdout.mock.calls.map(([chunk]) => chunk).join('')

describe('instruction install', () => {
	it('writes a hook whose command prints the text', async () => {
		const { root, source } = project()
		expect(await cli('install', source, '--as', 'hook', '--harness', 'claude-code')).toBe(0)
		const settings = JSON.parse(readFileSync(join(root, '.claude/settings.json'), 'utf8'))
		const [, args] = settings.hooks.SessionStart[0].hooks[0].command.split(/cyber-agentkit@\S+ /)
		stdout.mockClear()

		expect(await run(['node', 'cyber-agentkit', ...args.split(' ')])).toBe(0)
		expect(printed()).toBe(
			'{"hookSpecificOutput":{"hookEventName":"SessionStart","additionalContext":"## Retros\\n\\nCheck."}}\n',
		)
	})

	it('tells a user of an unsupported harness why, and writes nothing', async () => {
		const { root, source } = project()
		expect(await cli('install', source, '--as', 'hook', '--harness', 'cursor')).toBe(1)
		expect(stderr.mock.calls.join('')).toContain('error: unsupported-harness: Cursor has an open bug')
		expect(readdirSync(root)).toEqual(['.git'])
	})
})

describe('instruction uninstall and list', () => {
	it('lists a hook, previews its removal, and removes it', async () => {
		const { root, source } = project()
		await cli('install', source, '--as', 'hook', '--harness', 'claude-code')
		stdout.mockClear()

		expect(await cli('list', '--format', 'text')).toBe(0)
		expect(printed()).toContain('retros: hook for claude-code, project scope, version ')
		stdout.mockClear()

		expect(await cli('uninstall', 'retros', '--harness', 'claude-code', '--format', 'text')).toBe(0)
		expect(printed()).toContain('retros: planned\n--as hook: removes')
		stdout.mockClear()

		expect(await cli('uninstall', 'retros', '--as', 'hook', '--harness', 'all', '--format', 'text')).toBe(0)
		expect(printed()).toContain(`removed from: ${join(root, '.claude/settings.json')}`)
		stdout.mockClear()

		expect(await cli('uninstall', 'retros', '--as', 'hook', '--format', 'text')).toBe(0)
		expect(printed()).toContain('retros: not-installed\nNothing is changed.')
	})
})
