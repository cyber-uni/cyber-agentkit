import { mkdirSync, mkdtempSync, utimesSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { staleBuildMessage } from '../bin/stale-build.mjs'

/** A package folder with a source file and a build file, the build `buildAge` seconds older than the source. */
function pkg({ buildAge, git = true }: { buildAge: number; git?: boolean }) {
	const root = mkdtempSync(join(tmpdir(), 'stale-build-'))
	if (git) writeFileSync(join(root, '.git'), 'gitdir: x')
	const dir = join(root, 'packages', 'p')
	mkdirSync(join(dir, 'src'), { recursive: true })
	mkdirSync(join(dir, 'dist'), { recursive: true })
	writeFileSync(join(dir, 'src', 'a.ts'), '')
	writeFileSync(join(dir, 'dist', 'cli.js'), '')
	const now = Date.now() / 1000
	utimesSync(join(dir, 'src', 'a.ts'), now, now)
	utimesSync(join(dir, 'dist', 'cli.js'), now - buildAge, now - buildAge)
	return dir
}

const argv = (...rest: string[]) => ['node', 'cyber-agentkit', ...rest]

describe('staleBuildMessage', () => {
	it.each(['test', 'check'])('stops `skill %s` on a build older than the source, naming the rebuild', (sub) => {
		const message = staleBuildMessage(argv('skill', sub), pkg({ buildAge: 60 }))
		expect(message).toContain('older than its source')
		expect(message).toContain('pnpm --filter cyber-agentkit build')
	})

	it('lets a fresh build run', () => {
		expect(staleBuildMessage(argv('skill', 'test'), pkg({ buildAge: -60 }))).toBeNull()
	})

	it('leaves other commands alone', () => {
		const dir = pkg({ buildAge: 60 })
		expect(staleBuildMessage(argv('skill', 'create'), dir)).toBeNull()
		expect(staleBuildMessage(argv('reference', 'load'), dir)).toBeNull()
	})

	it('ignores dot entries, such as the sandbox placeholders a test run writes into its plugin copy (#543)', () => {
		const dir = pkg({ buildAge: -60 })
		mkdirSync(join(dir, 'src', '.claude'), { recursive: true })
		writeFileSync(join(dir, 'src', '.claude', 'launch.json'), '{}')
		writeFileSync(join(dir, 'src', '.mcp.json'), '{}')
		const later = Date.now() / 1000 + 120
		utimesSync(join(dir, 'src', '.claude', 'launch.json'), later, later)
		utimesSync(join(dir, 'src', '.mcp.json'), later, later)
		expect(staleBuildMessage(argv('skill', 'check'), dir)).toBeNull()
	})

	it('skips an installed copy, where modification times mean nothing', () => {
		expect(staleBuildMessage(argv('skill', 'test'), pkg({ buildAge: 60, git: false }))).toBeNull()
	})
})
