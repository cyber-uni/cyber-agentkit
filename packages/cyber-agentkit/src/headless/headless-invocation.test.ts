import { describe, expect, it } from 'vitest'

import { harnessIds } from '../harness/harness-id.js'
import { headlessCommand, headlessInvocation } from './headless-invocation.js'

describe('headlessInvocation', () => {
	it('runs Claude Code with -p and reads usage and cost from the result message', () => {
		const mode = headlessInvocation('claude-code')
		expect(mode).toMatchObject({
			supported: true,
			executable: 'claude',
			oneShot: ['-p'],
			permission: { flag: '--permission-mode', unattended: ['--permission-mode', 'bypassPermissions'] },
			transcript: { baseDirEnv: 'CLAUDE_CONFIG_DIR', disable: ['--no-session-persistence'] },
		})
		if (mode.supported !== true) throw new Error('unreachable')
		expect(mode.outputFormats.find((f) => f.name === 'stream-json')).toEqual({
			name: 'stream-json',
			args: ['--output-format', 'stream-json', '--verbose'],
			usage: { event: 'result', tokens: 'usage', costUsd: 'total_cost_usd', accumulate: 'last' },
		})
	})

	it('runs Codex with exec and sums per-turn usage, with no cost', () => {
		const mode = headlessInvocation('codex')
		expect(mode).toMatchObject({ supported: true, executable: 'codex', oneShot: ['exec'] })
		if (mode.supported !== true) throw new Error('unreachable')
		const jsonl = mode.outputFormats.find((f) => f.name === 'jsonl')
		expect(jsonl?.usage).toEqual({ event: 'turn.completed', tokens: 'usage', accumulate: 'sum' })
		expect(jsonl?.usage?.costUsd).toBeUndefined()
	})

	it('puts the default output format first, selected by no arguments', () => {
		for (const harness of harnessIds) {
			const mode = headlessInvocation(harness)
			if (mode.supported === true) expect(mode.outputFormats[0]?.args).toEqual([])
		}
	})

	it('reports Copilot in VS Code as having no headless mode', () => {
		expect(headlessInvocation('vscode-copilot')).toMatchObject({ supported: false, research: ['E-VSC-H1'] })
	})

	it.each([
		['opencode', 'opencode', ['run'], ['--auto'], ['default', 'json'], 'E-OC-H2'],
		['kilo', 'kilo', ['run'], ['--auto'], ['default', 'json'], 'E-KILO-H2'],
		['cline', 'cline', [], ['--auto-approve', 'true'], ['text', 'json'], 'E-CLINE-H2'],
		['crush', 'crush', ['run'], [], ['text'], 'E-CRUSH-H2'],
		['openhands', 'openhands', ['--headless'], [], ['text', 'json'], 'E-OH-H2'],
		['augment', 'auggie', ['--print'], [], ['text', 'json', 'stream'], 'E-AUG-H2'],
	] as const)('runs %s one-shot', (harness, executable, oneShot, unattended, formats, claim) => {
		const mode = headlessInvocation(harness)
		expect(mode).toMatchObject({ harness, supported: true, executable, oneShot, permission: { unattended } })
		if (mode.supported !== true) throw new Error('unreachable')
		expect(mode.outputFormats.map((f) => f.name)).toEqual(formats)
		expect(mode.research).toContain(claim)
		expect(mode.isolation).toBeUndefined()
	})

	it('names no model flag for OpenHands, which takes its model from the environment', () => {
		const mode = headlessInvocation('openhands')
		expect(mode.supported === true && mode.modelFlag).toBeUndefined()
	})

	it('does not list zero as a success for an OpenHands run, since a failed model call exits zero', () => {
		const mode = headlessInvocation('openhands')
		expect(mode.supported === true && mode.exitCodes[0]?.meaning).toContain('failed model call')
	})

	it('declares where a Claude Code run keeps its config, skills, plugins, and login', () => {
		const mode = headlessInvocation('claude-code')
		expect(mode.supported === true && mode.isolation).toMatchObject({
			configDir: { env: 'CLAUDE_CONFIG_DIR', default: '~/.claude' },
			projectSkills: '.claude/skills',
			projectInstructions: 'CLAUDE.md',
			pluginFlag: '--plugin-dir',
			login: {
				store: 'separate',
				env: 'CLAUDE_SECURESTORAGE_CONFIG_DIR',
				keychainOn: ['darwin'],
				status: ['auth', 'status'],
			},
			containment: { settings: 'claude-code', fileTools: { Read: 'read', Write: 'write' } },
		})
	})

	it('declares that a Codex run keeps its login in the config folder, and what still reaches it', () => {
		const mode = headlessInvocation('codex')
		expect(mode.supported === true && mode.isolation).toMatchObject({
			configDir: { env: 'CODEX_HOME', default: '~/.codex' },
			projectSkills: '.agents/skills',
			projectInstructions: 'AGENTS.md',
			login: {
				store: 'config-dir',
				args: ['--ignore-user-config', '--ignore-rules'],
				passEnv: ['CODEX_API_KEY', 'CODEX_ACCESS_TOKEN'],
			},
		})
		expect(mode.supported === true && mode.isolation?.pluginFlag).toBeUndefined()
		expect(mode.supported === true && mode.isolation?.containment).toBeUndefined()
	})

	it('declares no isolation for a harness whose run layout is not verified', () => {
		for (const id of ['cursor', 'grok'] as const) {
			const mode = headlessInvocation(id)
			expect(mode.supported === true && mode.isolation).toBeUndefined()
		}
	})

	it.each([
		['copilot-cli', 'COPILOT_HOME', 'AGENTS.md', 'GH_TOKEN'],
		['gemini-cli', 'GEMINI_CLI_HOME', 'GEMINI.md', 'GEMINI_API_KEY'],
		['qwen-code', 'QWEN_HOME', 'AGENTS.md', 'OPENAI_API_KEY'],
	] as const)(
		'declares that a %s run gets an empty config and its login from a variable',
		(id, env, projectInstructions, key) => {
			const mode = headlessInvocation(id)
			expect(mode.supported === true && mode.isolation).toMatchObject({
				configDir: { env },
				projectSkills: '.agents/skills',
				projectInstructions,
				login: { store: 'env', passEnv: expect.arrayContaining([key]) },
			})
		},
	)

	it('says why Cursor declares no isolation', () => {
		const mode = headlessInvocation('cursor')
		expect(mode.supported === true && mode.isolationGap?.research).toContain('E-CUR-H6')
	})

	it('runs Grok Build with -p and bypassPermissions', () => {
		expect(headlessInvocation('grok')).toMatchObject({
			supported: true,
			executable: 'grok',
			oneShot: ['-p'],
			permission: { flag: '--permission-mode', unattended: ['--permission-mode', 'bypassPermissions'] },
			research: ['E-GROK-H1'],
		})
	})

	it('cites research for every harness', () => {
		for (const harness of harnessIds) expect(headlessInvocation(harness).research.length).toBeGreaterThan(0)
	})
})

describe('headlessCommand', () => {
	it('builds an unattended Claude Code run with the prompt last', () => {
		expect(
			headlessCommand('claude-code', {
				prompt: 'fix it',
				model: 'sonnet',
				permission: 'unattended',
				outputFormat: 'stream-json',
			}),
		).toEqual({
			executable: 'claude',
			args: [
				'-p',
				'--model',
				'sonnet',
				'--permission-mode',
				'bypassPermissions',
				'--output-format',
				'stream-json',
				'--verbose',
				'fix it',
			],
		})
	})

	it('passes a named permission mode through its flag', () => {
		expect(headlessCommand('codex', { prompt: 'p', permission: 'workspace-write' })?.args).toEqual([
			'exec',
			'--sandbox',
			'workspace-write',
			'p',
		])
	})

	it('passes the prompt as the value of the prompt flag where the harness has one', () => {
		expect(headlessCommand('copilot-cli', { prompt: 'p', permission: 'unattended', outputFormat: 'json' })).toEqual({
			executable: 'copilot',
			args: ['--allow-all', '--output-format', 'json', '-p', 'p'],
		})
		expect(headlessCommand('gemini-cli', { prompt: 'p' })?.args).toEqual(['-p', 'p'])
	})

	it('returns undefined for a harness without a verified headless mode', () => {
		expect(headlessCommand('vscode-copilot', { prompt: 'p' })).toBeUndefined()
	})

	it('builds an unattended OpenCode run with the prompt last', () => {
		expect(
			headlessCommand('opencode', {
				prompt: 'p',
				model: 'anthropic/claude-sonnet-5',
				permission: 'unattended',
				outputFormat: 'json',
			}),
		).toEqual({
			executable: 'opencode',
			args: ['run', '--model', 'anthropic/claude-sonnet-5', '--auto', '--format', 'json', 'p'],
		})
	})

	it('passes the OpenHands task as the value of -t', () => {
		expect(headlessCommand('openhands', { prompt: 'p', permission: 'unattended' })?.args).toEqual([
			'--headless',
			'-t',
			'p',
		])
	})

	it('throws on a model for a harness that has no model flag', () => {
		expect(() => headlessCommand('openhands', { prompt: 'p', model: 'm' })).toThrow('openhands has no model flag')
	})

	it('throws on an output format the harness lacks', () => {
		expect(() => headlessCommand('codex', { prompt: 'p', outputFormat: 'stream-json' })).toThrow(
			'codex has no output format "stream-json"',
		)
	})

	it('throws on a permission mode the harness has no flag for', () => {
		expect(() => headlessCommand('claude-code', { prompt: 'p', permission: 'yolo' })).toThrow(
			'claude-code has no permission mode "yolo"',
		)
		expect(() => headlessCommand('cursor', { prompt: 'p', permission: 'plan' })).toThrow(
			'cursor has no permission mode "plan"',
		)
	})
})
