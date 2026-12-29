import { spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { editedPaths, type GuardOptions, isGuardedHarness, refusalReason, runGuard, stateFolder } from './guard.js'
import { isOptedIn } from './opt-in.js'

const claude = { CLAUDECODE: '1', CLAUDE_CODE_CHILD_SESSION: '1' }
const copilot = { COPILOT_PLUGIN_ROOT: '/plugin' }

let root: string
let env: Record<string, string>
let loadOptIn: GuardOptions['loadOptIn'] & ReturnType<typeof vi.fn>

beforeEach(() => {
	root = mkdtempSync(join(tmpdir(), 'agentkit-guard-'))
	env = { ...claude, CLAUDE_PLUGIN_DATA: join(root, 'data') }
	loadOptIn = vi.fn(async () => isOptedIn)
	write('AGENTS.md', '<!-- ail 0.1 -->\n\n# Rules\n')
	write('skill/SKILL.md', '---\nname: x\nmetadata:\n  ail: "0.1"\n---\n\n# X\n')
	write('plain.md', '# Plain\n\nSee the ail skill.\n')
	write('code.js', '// <!-- ail 0.1 -->\n')
})

afterEach(() => {
	rmSync(root, { recursive: true, force: true })
})

function write(path: string, text: string) {
	mkdirSync(join(root, path, '..'), { recursive: true })
	writeFileSync(join(root, path), text)
}

function send(event: Record<string, unknown>) {
	return runGuard({ session_id: 's1', cwd: root, ...event }, { env, loadOptIn })
}

const tool = (tool_name: string, tool_input: unknown, more: Record<string, unknown> = {}) =>
	send({ hook_event_name: 'PreToolUse', tool_name, tool_input, ...more })
const edit = (file_path: string, more: Record<string, unknown> = {}) => tool('Edit', { file_path }, more)
const prompt = (text: string) => send({ hook_event_name: 'UserPromptSubmit', prompt: text })

const refused = {
	hookSpecificOutput: {
		hookEventName: 'PreToolUse',
		permissionDecision: 'deny',
		permissionDecisionReason: refusalReason,
	},
}

describe('refusing an edit', () => {
	it('refuses an edit of a file opted in by comment, with a reason that names the skill', async () => {
		expect(await edit('AGENTS.md')).toEqual(refused)
		expect(refusalReason).toContain('`cyber-agentkit:ail`')
	})

	it('refuses a write of a skill file opted in by front matter, given an absolute path', async () => {
		expect(await tool('Write', { file_path: join(root, 'skill/SKILL.md'), content: 'x' })).toEqual(refused)
	})

	it('refuses on Copilot CLI', async () => {
		env = { ...copilot, CLAUDE_PLUGIN_DATA: join(root, 'data') }
		expect(await edit('AGENTS.md')).toEqual(refused)
	})

	it('refuses once in a session, whether or not the skill was loaded', async () => {
		await edit('AGENTS.md')
		expect(await edit('AGENTS.md')).toBeUndefined()
		expect(await edit('skill/SKILL.md')).toBeUndefined()
	})

	it('refuses once of two calls made at the same time', async () => {
		const answers = await Promise.all([edit('AGENTS.md'), edit('AGENTS.md')])
		expect(answers.filter(Boolean)).toHaveLength(1)
	})

	it('refuses again in another session', async () => {
		await edit('AGENTS.md')
		expect(await edit('AGENTS.md', { session_id: 's2' })).toEqual(refused)
	})
})

describe('passing', () => {
	it.each(['plain.md', 'missing.md', 'code.js', '.'])('passes an edit of %s', async (path) => {
		expect(await edit(path)).toBeUndefined()
	})

	it('does not spend its one refusal on a call it passes', async () => {
		await edit('plain.md')
		expect(await edit('AGENTS.md')).toEqual(refused)
	})

	it('loads no reader for a file that is not Markdown, or a tool that does not edit', async () => {
		await edit('code.js')
		await tool('Read', { file_path: 'AGENTS.md' })
		await tool('Bash', { command: 'cat AGENTS.md' })
		expect(loadOptIn).not.toHaveBeenCalled()
	})

	it('passes a view by str_replace_editor', async () => {
		expect(await tool('str_replace_editor', { command: 'view', path: 'AGENTS.md' })).toBeUndefined()
	})

	it('passes an event with no session id, which it could not count', async () => {
		expect(await edit('AGENTS.md', { session_id: undefined })).toBeUndefined()
	})

	it('throws, so the entry allows the call, when it cannot record the refusal', async () => {
		write('blocked', '')
		env.CLAUDE_PLUGIN_DATA = join(root, 'blocked')
		await expect(edit('AGENTS.md')).rejects.toThrow()
	})
})

describe('loading the skill', () => {
	it.each(['cyber-agentkit:ail', 'ail', 'instruction', 'cyber-agentkit:instruction'])(
		'records a Skill call for %s',
		async (skill) => {
			await tool('Skill', { skill })
			expect(await edit('AGENTS.md')).toBeUndefined()
		},
	)

	it('records a call of the Copilot CLI skill tool', async () => {
		await tool('skill', { skill: 'ail' })
		expect(await edit('AGENTS.md')).toBeUndefined()
	})

	it('records no other skill', async () => {
		await tool('Skill', { skill: 'cyber-agentkit:skill' })
		expect(await edit('AGENTS.md')).toEqual(refused)
	})

	it.each([
		'/cyber-agentkit:ail',
		'/ail rename AGENTS.md#a b',
		'/instruction',
		'  /cyber-agentkit:instruction check',
		'<ide_opened_file>a.md</ide_opened_file>\n/ail',
	])('records the typed command %j', async (text) => {
		await prompt(text)
		expect(await edit('AGENTS.md')).toBeUndefined()
	})

	it.each(['/aile', 'what does /ail do?', '/other:ail', 'ail'])('records nothing for %j', async (text) => {
		await prompt(text)
		expect(await edit('AGENTS.md')).toEqual(refused)
	})
})

describe('compaction', () => {
	const compact = () => send({ hook_event_name: 'PreCompact', trigger: 'auto' })

	it('forgets a load', async () => {
		await tool('Skill', { skill: 'ail' })
		await compact()
		expect(await edit('AGENTS.md')).toEqual(refused)
	})

	it('forgets a refusal', async () => {
		await edit('AGENTS.md')
		await compact()
		expect(await edit('AGENTS.md')).toEqual(refused)
	})
})

describe('subagents', () => {
	const agent = { agent_id: 'agent-1' }

	it('gives a subagent its own one refusal after the main agent loaded the skill', async () => {
		await tool('Skill', { skill: 'ail' })
		expect(await edit('AGENTS.md', agent)).toEqual(refused)
		expect(await edit('AGENTS.md', agent)).toBeUndefined()
	})

	it('does not count a subagent load for the main agent', async () => {
		await tool('Skill', { skill: 'ail' }, agent)
		expect(await edit('AGENTS.md', agent)).toBeUndefined()
		expect(await edit('AGENTS.md')).toEqual(refused)
	})
})

describe('paths', () => {
	const patch = (...lines: string[]) => ['*** Begin Patch', ...lines, '*** End Patch'].join('\n')

	it.each([
		['a string input', patch('*** Update File: AGENTS.md', '@@', '+x')],
		['an input field', { input: patch('*** Update File: AGENTS.md') }],
		['any of several files', patch('*** Update File: code.js', '*** Add File: new.md', '*** Delete File: AGENTS.md')],
		['a move', patch('*** Update File: code.js', '*** Move to: AGENTS.md')],
		['CRLF line ends', patch('*** Update File: AGENTS.md').replaceAll('\n', '\r\n')],
	])('reads the target of a patch from %s', async (_, input) => {
		expect(await tool('apply_patch', input)).toEqual(refused)
	})

	it('reads a patch Copilot CLI reports as Edit', async () => {
		expect(await tool('Edit', patch('*** Update File: AGENTS.md'))).toEqual(refused)
	})

	it('takes the path argument over patch text in the content', () => {
		const content = patch('*** Update File: AGENTS.md')
		expect(editedPaths('Write', { file_path: 'a.md', content })).toEqual(['a.md'])
		expect(editedPaths('create', { path: 'b.md', file_text: content })).toEqual(['b.md'])
	})
})

describe('harness', () => {
	it.each([
		['Claude Code', claude, true],
		['Copilot CLI', copilot, true],
		['Copilot CLI started from a Claude Code shell', { ...claude, ...copilot }, true],
		['Codex', { PLUGIN_ROOT: '/p', CLAUDE_PLUGIN_ROOT: '/p' }, false],
		['Cursor', { CURSOR_VERSION: '1', CURSOR_PROJECT_DIR: '/p' }, false],
		['an unknown harness', {}, false],
	])('%s is guarded: %s', (_, harnessEnv, guarded) => {
		expect(isGuardedHarness(harnessEnv)).toBe(guarded)
	})

	it('does nothing on another harness', async () => {
		env = { CURSOR_VERSION: '1', CURSOR_PROJECT_DIR: root, CLAUDE_PLUGIN_DATA: join(root, 'data') }
		expect(await edit('AGENTS.md')).toBeUndefined()
	})

	it('keeps its state in the plugin data folder, else the user state folder', () => {
		expect(stateFolder({ CLAUDE_PLUGIN_DATA: '/d' })).toBe(join('/d', 'instruction-guard'))
		expect(stateFolder({ XDG_STATE_HOME: '/x' })).toBe(join('/x', 'cyber-agentkit', 'instruction-guard'))
	})

	it('keeps an id that is not a safe file name inside the state folder', async () => {
		await edit('AGENTS.md', { session_id: '../../escape', agent_id: '/etc' })
		expect(await edit('AGENTS.md', { session_id: '../../escape', agent_id: '/etc' })).toBeUndefined()
	})
})

// The committed build, run the way a harness runs it.
describe('the plugin hook', () => {
	const plugin = resolve(import.meta.dirname, '../..')
	const { hooks } = JSON.parse(readFileSync(join(plugin, 'hooks/hooks.json'), 'utf8'))
	const command: string = hooks.PreToolUse[0].hooks[0].command

	function run(input: string, pluginRoot = plugin) {
		return spawnSync('sh', ['-c', command], {
			input,
			encoding: 'utf8',
			env: { ...env, PATH: process.env.PATH, CLAUDE_PLUGIN_ROOT: pluginRoot },
		})
	}
	const event = () =>
		JSON.stringify({
			hook_event_name: 'PreToolUse',
			session_id: 's1',
			cwd: root,
			tool_name: 'Edit',
			tool_input: { file_path: 'AGENTS.md' },
		})

	it('runs one command on each event', () => {
		expect(Object.keys(hooks)).toEqual(['PreToolUse', 'UserPromptSubmit', 'PreCompact'])
		for (const rules of Object.values(hooks) as { hooks: { command: string }[] }[][])
			expect(rules[0]?.hooks[0]?.command).toBe(command)
	})

	it.skipIf(process.platform === 'win32')('refuses, then passes', () => {
		const first = run(event())
		expect(first.status).toBe(0)
		expect(JSON.parse(first.stdout)).toEqual(refused)
		expect(run(event())).toMatchObject({ status: 0, stdout: '' })
	})

	it.skipIf(process.platform === 'win32')('exits 0 and allows on bad input or a missing script', () => {
		expect(run('not json')).toMatchObject({ status: 0, stdout: '' })
		expect(run(event(), join(root, 'nowhere'))).toMatchObject({ status: 0, stdout: '' })
	})
})
