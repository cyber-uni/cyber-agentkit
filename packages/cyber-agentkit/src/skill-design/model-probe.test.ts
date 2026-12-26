import {
	chmodSync,
	existsSync,
	mkdirSync,
	mkdtempSync,
	readdirSync,
	readFileSync,
	rmSync,
	writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { delimiter, join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { modelResolver, modelsNamed, resolveModels } from './model-probe.js'
import { type SkillTestHarness, skillTestHarness } from './skill-test-harness.js'

describe('modelsNamed (#567)', () => {
	const listed = [
		{ value: 'default', resolvedModel: 'claude-opus-5-5' },
		{ value: 'sonnet', resolvedModel: 'claude-sonnet-5-5' },
		{ value: 'claude-opus-5-5', resolvedModel: 'claude-opus-5-5' },
	]

	it('maps an alias and `default` to the model ID the harness lists for them', () => {
		expect(modelsNamed(listed, ['sonnet', 'default'])).toEqual({
			sonnet: 'claude-sonnet-5-5',
			default: 'claude-opus-5-5',
		})
	})

	it('maps a model ID to itself, and leaves out a name the harness does not list', () => {
		expect(modelsNamed(listed, ['claude-opus-5-5', 'gpt-x'])).toEqual({ 'claude-opus-5-5': 'claude-opus-5-5' })
	})
})

describe('resolveModels (#567)', () => {
	it('asks a harness that reports no model nothing, so its runs key by the name passed', async () => {
		const codex = skillTestHarness('codex') as SkillTestHarness
		expect(await resolveModels(codex, ['gpt-x'])).toEqual({ models: {} })
	})
})

// The fake npx and promptfoo are shebang scripts, which Windows does not run.
describe.skipIf(process.platform === 'win32')('the model probe leaves no folder behind (#911)', () => {
	const claude = skillTestHarness('claude-code') as SkillTestHarness
	let root: string
	let temp: string
	let pidFile: string

	/** Stands in for the harness's process: once told to close, it writes its config a moment later and exits. */
	const sessionProcess = `
const fs = require('node:fs')
fs.writeFileSync(process.env.STAND_IN_PID, String(process.pid))
process.stdin.resume()
process.stdin.on('end', () => setTimeout(() => {
	fs.mkdirSync(process.env.HOME + '/.claude', { recursive: true })
	fs.writeFileSync(process.env.HOME + '/.claude/.claude.json', '{}')
}, 300))
`

	/** Stands in for the Agent SDK: starts the process as the SDK does, and `close` only ends its input. */
	const sdk = (file: string) => `
const { spawn } = require('node:child_process')
exports.query = ({ options }) => {
	const start = options.spawnClaudeCodeProcess ?? (({ command, args, cwd, env }) => spawn(command, args, { cwd, env }))
	const child = start({ command: process.execPath, args: [${JSON.stringify(file)}], cwd: options.cwd, env: options.env })
	return {
		initializationResult: async () => {
			while (!require('node:fs').existsSync(process.env.STAND_IN_PID)) await new Promise((done) => setTimeout(done, 10))
			if (process.env.STAND_IN_HANGS) await new Promise(() => {})
			return { models: [{ value: 'sonnet', resolvedModel: 'claude-sonnet-5-5' }] }
		},
		close: () => child.stdin.end(),
	}
}
`

	const script = (file: string, source: string) => {
		writeFileSync(file, `#!${process.execPath}\n${source}`)
		chmodSync(file, 0o755)
	}

	beforeEach(() => {
		root = mkdtempSync(join(tmpdir(), 'model-probe-test-'))
		temp = join(root, 'tmp')
		pidFile = join(root, 'pid')
		const bin = join(root, 'bin')
		const sdkFolder = join(root, 'node_modules', '@anthropic-ai', 'claude-agent-sdk')
		for (const folder of [temp, bin, sdkFolder]) mkdirSync(folder, { recursive: true })
		writeFileSync(join(root, 'session.cjs'), sessionProcess)
		writeFileSync(join(sdkFolder, 'index.js'), sdk(join(root, 'session.cjs')))
		script(join(bin, 'promptfoo'), '')
		script(
			join(bin, 'npx'),
			`const run = process.argv.slice(process.argv.indexOf('node') + 1)
require('node:child_process').spawnSync(process.execPath, run, { stdio: 'inherit' })`,
		)
		vi.stubEnv('PATH', `${bin}${delimiter}${process.env.PATH}`)
		vi.stubEnv('TMPDIR', temp)
		vi.stubEnv('STAND_IN_PID', pidFile)
	})

	afterEach(() => {
		vi.unstubAllEnvs()
		rmSync(root, { recursive: true, force: true })
	})

	/** Waits for the stand-in process to be gone, so anything it writes has been written. */
	const processGone = () =>
		vi.waitFor(() => expect(() => process.kill(Number(readFileSync(pidFile, 'utf8')), 0)).toThrow(), {
			timeout: 5000,
		})

	it('deletes its folder after the probe answers, though the session writes its config on close', async () => {
		expect(await modelResolver()(claude, ['sonnet'])).toEqual({ models: { sonnet: 'claude-sonnet-5-5' } })
		await processGone()
		expect(readdirSync(temp)).toEqual([])
		expect(existsSync(pidFile)).toBe(true)
	})

	it('deletes its folder when the session does not start in time', async () => {
		vi.stubEnv('STAND_IN_HANGS', '1')
		expect(await modelResolver(1000)(claude, ['sonnet'])).toEqual({
			problem: 'the session did not start in 1 seconds',
		})
		await processGone()
		expect(readdirSync(temp)).toEqual([])
	})
})
