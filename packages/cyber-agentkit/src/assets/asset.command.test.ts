import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it, vi } from 'vitest'
import { run } from '../cli.js'
import { createAssetCommand } from './asset.command.js'
import { assetSetup, put } from './asset.fixtures.js'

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
		for (const [mode, path] of [
			['create', 'new.txt'],
			['update', 'kept.txt'],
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
				join(root, 'gone'),
			])
			expect(code, mode).toBe(1)
		}
		expect(stderr.mock.calls.map(([chunk]) => String(chunk)).join('')).toMatch(/^error: from-unreadable: /)
		expect(existsSync(join(skill, 'assets/new.txt'))).toBe(false)
		expect(readFileSync(join(skill, 'assets/kept.txt'), 'utf8')).toBe('old\n')
		stderr.mockRestore()
		process.exitCode = undefined
	})
})
