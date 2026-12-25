import { execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readdirSync, rmSync, utimesSync } from 'node:fs'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
// @ts-expect-error a plain script with no types
import { removeStaleRunFolders } from '../scripts/run-folder.mjs'
// @ts-expect-error a plain script with no types
import { runInRunFolder } from '../scripts/run-tests.mjs'

const root = fileURLToPath(new URL('..', import.meta.url))
const vitest = join(dirname(createRequire(import.meta.url).resolve('vitest/package.json')), 'vitest.mjs')

describe('a run of vitest started directly', () => {
	it('leaves nothing in the temporary folder', () => {
		const temp = mkdtempSync(join(tmpdir(), 't-'))
		try {
			// A test file that makes temporary folders and removes none of them.
			execFileSync(process.execPath, [vitest, 'run', 'src/repository-format/write-json-file.test.ts'], {
				cwd: root,
				env: { ...process.env, TMPDIR: temp, TMP: temp, TEMP: temp },
				stdio: 'pipe',
			})
			expect(readdirSync(temp)).toEqual([])
		} finally {
			rmSync(temp, { recursive: true, force: true })
		}
	}, 60_000)
})

describe('the full test command', () => {
	const node = (script: string) => [process.execPath, '-e', script]
	// Writes an entry straight into the temporary folder the step was given.
	const leak = "require('node:fs').mkdirSync(require('node:path').join(process.env.TMPDIR, 'leaked'))"
	const inTemporaryFolder = async (check: (temp: string) => Promise<void>) => {
		const temp = mkdtempSync(join(tmpdir(), 't-'))
		const previous = process.env['TMPDIR']
		process.env['TMPDIR'] = temp
		try {
			await check(temp)
		} finally {
			process.env['TMPDIR'] = previous
			rmSync(temp, { recursive: true, force: true })
		}
	}

	it('fails on an entry a step leaves behind, names it, and removes it', async () => {
		await inTemporaryFolder(async (temp) => {
			expect(await runInRunFolder([node(leak)])).toEqual({ code: 1, left: ['leaked'] })
			expect(readdirSync(temp)).toEqual([])
		})
	})

	it('passes when another process writes beside its folder', async () => {
		await inTemporaryFolder(async (temp) => {
			const other = `require('node:fs').mkdirSync(${JSON.stringify(join(temp, 'other'))})`
			expect(await runInRunFolder([node(other)])).toEqual({ code: 0, left: [] })
			expect(readdirSync(temp)).toEqual(['other'])
		})
	})

	it('removes its folder when a step fails, and runs no later step', async () => {
		await inTemporaryFolder(async (temp) => {
			expect(await runInRunFolder([node('process.exit(3)'), node(leak)])).toEqual({ code: 3, left: [] })
			expect(readdirSync(temp)).toEqual([])
		})
	})
})

describe('the folders of earlier runs', () => {
	it('are removed once their run is gone and they have been left for an hour', async () => {
		const temp = mkdtempSync(join(tmpdir(), 't-'))
		try {
			const gone = execFileSync(process.execPath, ['-p', 'process.pid'], { encoding: 'utf8' }).trim()
			const old = new Date(Date.now() - 2 * 60 * 60 * 1000)
			const make = (name: string, changed?: Date) => {
				mkdirSync(join(temp, name, 'inner'), { recursive: true })
				if (changed) utimesSync(join(temp, name), changed, changed)
			}
			make(`cak-${gone}-killed`, old)
			make(`cak-${gone}-recent`)
			make(`cak-${process.pid}-living`, old)
			make('other-folder', old)

			await removeStaleRunFolders(temp)

			expect(readdirSync(temp).sort()).toEqual(
				[`cak-${gone}-recent`, `cak-${process.pid}-living`, 'other-folder'].sort(),
			)
		} finally {
			rmSync(temp, { recursive: true, force: true })
		}
	})
})
