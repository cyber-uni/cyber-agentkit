import { execFileSync } from 'node:child_process'
import { existsSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, it } from 'vitest'
import { lsFiles } from './ls-files.js'

it.skipIf(process.platform === 'win32')('runs no command the repository names as its file watcher', () => {
	const root = mkdtempSync(join(tmpdir(), 'ls-files-'))
	try {
		const ran = join(root, 'ran')
		const hook = join(root, 'hook.sh')
		writeFileSync(hook, `#!/bin/sh\ntouch '${ran}'\n`, { mode: 0o755 })
		writeFileSync(join(root, '.gitignore'), 'ran\n')
		const git = (...args: string[]) => execFileSync('git', args, { cwd: root, stdio: 'pipe' })
		git('init', '-q')
		git('add', '.')
		git('config', 'core.fsmonitor', hook)
		git('status')
		expect(existsSync(ran)).toBe(true)
		rmSync(ran)

		expect(lsFiles(root, '-co')).toEqual(['.gitignore', 'hook.sh'])
		expect(existsSync(ran)).toBe(false)
	} finally {
		rmSync(root, { recursive: true, force: true })
	}
})
