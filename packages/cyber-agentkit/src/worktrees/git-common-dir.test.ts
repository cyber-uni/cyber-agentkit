import { execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, realpathSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { gitCommonDir } from './git-common-dir.js'

const calls = vi.hoisted(() => ({ count: 0 }))

vi.mock('node:child_process', async (importOriginal) => {
	const actual = await importOriginal<typeof import('node:child_process')>()
	return {
		...actual,
		execFileSync: (...args: Parameters<typeof actual.execFileSync>) => {
			calls.count++
			return actual.execFileSync(...args)
		},
	}
})

const environment = {
	...process.env,
	GIT_CONFIG_GLOBAL: '/dev/null',
	GIT_CONFIG_SYSTEM: '/dev/null',
	GIT_AUTHOR_NAME: 'test',
	GIT_AUTHOR_EMAIL: 'test@example.invalid',
	GIT_COMMITTER_NAME: 'test',
	GIT_COMMITTER_EMAIL: 'test@example.invalid',
}

function git(cwd: string, ...args: string[]): void {
	execFileSync('git', args, { cwd, env: environment, stdio: 'ignore' })
}

function tempDir(): string {
	return realpathSync(mkdtempSync(join(tmpdir(), 'git-common-dir-')))
}

function clone(): string {
	const root = join(tempDir(), 'clone')
	mkdirSync(root)
	git(root, 'init', '-q')
	git(root, 'commit', '-q', '--allow-empty', '-m', 'first')
	return root
}

afterEach(() => vi.unstubAllEnvs())

describe('gitCommonDir', () => {
	it("gives the clone's .git, from its root, a folder below it, and a linked worktree", () => {
		const root = clone()
		const linked = join(root, '..', 'linked')
		git(root, 'worktree', 'add', '-q', linked)
		mkdirSync(join(root, 'a', 'b'), { recursive: true })
		expect(gitCommonDir(root)).toBe(join(root, '.git'))
		expect(gitCommonDir(join(root, 'a', 'b'))).toBe(join(root, '.git'))
		expect(gitCommonDir(linked)).toBe(join(root, '.git'))
	})

	it('gives a bare repository for a worktree linked to it', () => {
		const root = clone()
		const bare = join(root, '..', 'bare.git')
		const linked = join(root, '..', 'linked')
		git(root, 'clone', '-q', '--bare', root, bare)
		git(bare, 'worktree', 'add', '-q', linked)
		expect(gitCommonDir(linked)).toBe(bare)
	})

	it("gives a submodule's own folder, not the repository's that holds it", () => {
		const inner = clone()
		const outer = clone()
		git(outer, '-c', 'protocol.file.allow=always', 'submodule', 'add', '-q', inner, 'sub')
		expect(gitCommonDir(join(outer, 'sub'))).toBe(join(outer, '.git', 'modules', 'sub'))
	})

	it('gives nothing outside a repository, and where .git is no repository', () => {
		const plain = tempDir()
		expect(gitCommonDir(plain)).toBeUndefined()
		mkdirSync(join(plain, '.git'))
		expect(gitCommonDir(plain)).toBeUndefined()
		const broken = tempDir()
		writeFileSync(join(broken, '.git'), 'gitdir: /nowhere\n')
		expect(gitCommonDir(broken)).toBeUndefined()
	})

	it('answers for the folder given, not the repository a git hook names', () => {
		const root = clone()
		const other = clone()
		vi.stubEnv('GIT_DIR', join(other, '.git'))
		vi.stubEnv('GIT_COMMON_DIR', join(other, '.git'))
		expect(gitCommonDir(root)).toBe(join(root, '.git'))
	})

	it('runs git once for a repository, whatever the answer, and not at all outside one', () => {
		const root = clone()
		const plain = tempDir()
		const empty = tempDir()
		mkdirSync(join(empty, '.git'))
		calls.count = 0
		for (let i = 0; i < 3; i++) gitCommonDir(plain)
		expect(calls.count).toBe(0)
		for (let i = 0; i < 3; i++) gitCommonDir(root)
		expect(calls.count).toBe(1)
		for (let i = 0; i < 3; i++) gitCommonDir(empty)
		expect(calls.count).toBe(2)
	})
})
