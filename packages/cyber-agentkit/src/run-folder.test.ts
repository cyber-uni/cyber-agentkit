import { execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readdirSync, rmSync, utimesSync } from 'node:fs'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
// @ts-expect-error a plain script with no types
import { removeStaleRunFolders } from '../scripts/run-folder.mjs'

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
