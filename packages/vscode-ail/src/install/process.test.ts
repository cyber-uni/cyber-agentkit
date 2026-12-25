import { chmodSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { delimiter, join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { exec, findExecutable } from './process.js'

describe('finding a harness', () => {
	it('takes it from an absolute PATH entry only', () => {
		const root = mkdtempSync(join(tmpdir(), 'ail-path-test-'))
		try {
			writeFileSync(join(root, 'codex'), '')
			chmodSync(join(root, 'codex'), 0o755)
			expect(findExecutable('codex', { PATH: ['.', root].join(delimiter) }, 'linux')).toBe(join(root, 'codex'))
			expect(findExecutable('claude', { PATH: root }, 'linux')).toBeUndefined()
		} finally {
			rmSync(root, { recursive: true, force: true })
		}
	})
})

describe('running a harness', () => {
	it('passes each argument as it is, with no shell to read it', async () => {
		const value = '$(id); `id` && echo | x > y'
		const { stdout } = await exec(process.execPath, ['-e', 'process.stdout.write(process.argv[1])', value])
		expect(stdout).toBe(value)
	})

	it('rejects with the last line of what it printed to stderr', async () => {
		await expect(exec(process.execPath, ['-e', 'console.error("a\\nnope"); process.exit(2)'])).rejects.toThrow('nope')
	})
})
