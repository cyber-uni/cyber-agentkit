import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it, vi } from 'vitest'
import { run } from '../cli.js'
import { createAssetCommand } from './asset.command.js'
import { assetSetup, binaryBytes, put } from './asset.fixtures.js'

type Group = { commands: { name: string; examples?: { command: string; description: string }[] }[] }

describe('asset command', () => {
	it.each([
		['cyber-agentkit asset', undefined],
		['buddy-agent-harness asset', 'buddy-agent-harness asset'],
	])('gives every subcommand examples that start with `%s`', (expected, path) => {
		const group = createAssetCommand({ path }) as unknown as Group
		for (const command of group.commands) {
			expect(command.examples?.length, command.name).toBeGreaterThan(0)
			for (const { command: line } of command.examples ?? [])
				expect(line).toMatch(new RegExp(`^${expected} ${command.name}\\b`))
		}
	})
})

describe('asset create and update --from', () => {
	it('E1: a --from file that cannot be read is refused with a code of its own, and nothing is written', async () => {
		const { root, skill } = assetSetup()
		put(skill, 'assets/kept.txt', 'old\n')
		const stderr = vi.spyOn(process.stderr, 'write').mockImplementation(() => true)
		// A missing file, then a directory, which is there and cannot be read.
		for (const [mode, path, from] of [
			['create', 'new.txt', 'gone'],
			['update', 'kept.txt', 'gone'],
			['create', 'new.txt', 'skills'],
			['update', 'kept.txt', 'skills'],
		] as const) {
			const code = await run([
				'node',
				'cyber-agentkit',
				'asset',
				mode,
				path,
				'--skill',
				skill,
				'--root',
				root,
				'--from',
				join(root, from),
			])
			expect(code, mode).toBe(1)
			expect(stderr.mock.calls.map(([chunk]) => String(chunk)).join(''), mode).toMatch(/^error: from-unreadable: /)
			stderr.mockClear()
		}
		expect(existsSync(join(skill, 'assets/new.txt'))).toBe(false)
		expect(readFileSync(join(skill, 'assets/kept.txt'), 'utf8')).toBe('old\n')
		stderr.mockRestore()
		process.exitCode = undefined
	})
})

describe('asset create and update with a binary --from file', () => {
	it('E2: writes the bytes unchanged', async () => {
		const { root, skill } = assetSetup()
		const from = put(root, 'logo.png', binaryBytes)
		const stdout = vi.spyOn(process.stdout, 'write').mockImplementation(() => true)
		const write = (mode: string) =>
			run(['node', 'cyber-agentkit', 'asset', mode, 'logo.png', '--skill', skill, '--root', root, '--from', from])
		expect(await write('create')).toBe(0)
		expect(readFileSync(join(skill, 'assets/logo.png'))).toEqual(binaryBytes)
		writeFileSync(join(skill, 'assets/logo.png'), 'old')
		expect(await write('update')).toBe(0)
		expect(readFileSync(join(skill, 'assets/logo.png'))).toEqual(binaryBytes)
		stdout.mockRestore()
		process.exitCode = undefined
	})
})

describe('asset select under a tier file', () => {
	it("E3: says which tier's file answers, not the plugin or default", async () => {
		const { root, home, skill } = assetSetup()
		vi.stubEnv('HOME', home)
		put(skill, 'assets/z.json', 'skill\n')
		const stdout = vi.spyOn(process.stdout, 'write').mockImplementation(() => true)
		const select = async (...args: string[]) => {
			stdout.mockClear()
			const argv = ['asset', 'select', 'z', ...args, '--root', root, '--default', skill]
			expect(await run(['node', 'cyber-agentkit', ...argv])).toBe(0)
			return stdout.mock.calls.map(([chunk]) => String(chunk)).join('')
		}
		put(root, 'package.json', '{ "dependencies": { "b": "*" } }')
		put(root, 'node_modules/b/assets/z.json', 'b\n')
		put(root, 'node_modules/b/package.json', '{ "name": "b", "version": "1.0.0" }')
		put(root, 'node_modules/b/.claude-plugin/plugin.json', '{ "name": "plugin-b" }')
		expect(await select('plugin-b')).toContain('z now answers from plugin-b.')
		expect(await select('default')).toContain('z now answers from default.')
		put(home, '.agents/assets/z.json', 'user\n')
		expect(await select('default')).toContain('z now answers from the user file.')
		put(root, '.agents/assets/z.json', 'project\n')
		expect(await select('default')).toContain('z now answers from the project file.')
		expect(await select('--clear')).toContain('z now answers from the project file.')
		stdout.mockRestore()
		vi.unstubAllEnvs()
		process.exitCode = undefined
	})
})

describe('asset select answer', () => {
	async function selected(format: string) {
		const fixture = assetSetup()
		vi.stubEnv('HOME', fixture.home)
		put(fixture.skill, 'assets/l.txt', Buffer.from('café\n', 'latin1'))
		const stdout = vi.spyOn(process.stdout, 'write').mockImplementation(() => true)
		const stderr = vi.spyOn(process.stderr, 'write').mockImplementation(() => true)
		const argv = ['asset', 'select', 'l', 'default', '--root', fixture.root, '--default', fixture.skill]
		expect(await run(['node', 'cyber-agentkit', ...argv, '--format', format])).toBe(0)
		const output = {
			printed: stdout.mock.calls.map(([chunk]) => String(chunk)).join(''),
			reported: stderr.mock.calls.map(([chunk]) => String(chunk)).join(''),
		}
		stdout.mockRestore()
		stderr.mockRestore()
		vi.unstubAllEnvs()
		process.exitCode = undefined
		return output
	}

	it.each(['text', 'toon'])('E4: writes the warnings of its result to stderr in %s', async (format) => {
		const { printed, reported } = await selected(format)
		expect(printed).toContain('selected default. l now answers from default.')
		expect(reported).toContain('warning: not-utf8: ')
	})

	it('E4: gives the warnings of its result in JSON', async () => {
		expect(JSON.parse((await selected('json')).printed)).toMatchObject({
			selected: 'default',
			message: 'l now answers from default.',
			warnings: [{ code: 'not-utf8' }],
		})
	})
})
