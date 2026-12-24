import { execFileSync } from 'node:child_process'
import { mkdtempSync, readdirSync, rmSync } from 'node:fs'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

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
