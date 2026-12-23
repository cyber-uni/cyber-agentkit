import { execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { scopedSkillFiles } from './skill-design.fixtures.js'
import { backtest, commitsTouching, partFile } from './structure-backtest.js'

const options = { skill: 'pl/skills/release-notes', plugin: 'pl' }

function repoWith(edits: Record<string, string>[]): string {
	const repo = mkdtempSync(join(tmpdir(), 'backtest-repo-'))
	const git = (...args: string[]) =>
		execFileSync('git', ['-C', repo, '-c', 'user.name=t', '-c', 'user.email=t@t', ...args], { stdio: 'pipe' })
	git('init', '-q', '-b', 'main')
	const write = (files: Record<string, string>) => {
		for (const [path, text] of Object.entries(files)) {
			mkdirSync(dirname(join(repo, path)), { recursive: true })
			writeFileSync(join(repo, path), text)
		}
	}
	write({
		'pl/.claude-plugin/plugin.json': JSON.stringify({ name: 'pl' }),
		...Object.fromEntries(Object.entries(scopedSkillFiles).map(([path, text]) => [`${options.skill}/${path}`, text])),
	})
	git('add', '.')
	git('commit', '-q', '-m', 'feat: start')
	edits.forEach((files, index) => {
		write(Object.fromEntries(Object.entries(files).map(([path, text]) => [`${options.skill}/${path}`, text])))
		git('add', '.')
		git('commit', '-q', '-m', `fix: edit ${index}`)
	})
	return repo
}

describe('backtest (#537)', () => {
	it('predicts the scopes a commit made stale from the files before it', () => {
		const repo = repoWith([
			{ 'references/style.md': '# Style\n\nKeep each line very short.\n' },
			{ 'references/audit.md': '# Audit\n\n1. Read the notes.\n2. List problems.\n' },
		])
		const result = backtest({ repo, ...options, limit: 2 })
		expect(result.skipped).toEqual([])
		expect(
			result.commits.map((commit) => [commit.subject, commit.actual.scopes, commit.predicted.part.scopes]),
		).toEqual([
			['fix: edit 1', ['audit'], ['audit']],
			['fix: edit 0', ['write'], ['write']],
		])
		expect(result.score.part).toMatchObject({ precision: 1, recall: 1, exact: 2, caseError: 0 })
	})

	it('reads the sections a change touched, so a file edit that leaves a scope alone predicts less than the file', () => {
		const repo = repoWith([
			{
				'SKILL.md':
					scopedSkillFiles['SKILL.md']?.replace(
						'Each problem names the line it is on.',
						'Each problem names its line.',
					) ?? '',
			},
		])
		const [commit] = backtest({ repo, ...options, limit: 1 }).commits
		expect(commit?.actual.scopes.length).toBeGreaterThan(0)
		expect(commit?.predicted.part.scopes).toEqual(commit?.actual.scopes)
		expect(commit?.predicted.file.scopes.length).toBeGreaterThanOrEqual(commit?.predicted.part.scopes.length ?? 0)
	})

	it('takes an asset a section depends on as a part, read from its file', () => {
		const writing = scopedSkillFiles['references/write.md'] ?? ''
		const repo = repoWith([
			{
				'SKILL.md': (scopedSkillFiles['SKILL.md'] ?? '').replace('---\n', '---\nmetadata:\n  ail: "1.0"\n'),
				'assets/note.md': 'one\n',
				'references/write.md': `<!-- ail 1.0; depends: asset:note.md -->\n${writing}`,
			},
			{ 'assets/note.md': 'two\n' },
		])
		const [commit] = backtest({ repo, ...options, limit: 1 }).commits
		expect(commit?.actual.scopes).toEqual(['write'])
		expect(commit?.predicted.part.scopes).toEqual(['write'])
		expect(partFile('asset note.md', options, () => false)).toBe(`${options.skill}/assets/note.md`)
		expect(partFile('asset note.md', options, () => true)).toBe('pl/assets/note.md')
		const named = { ...options, pluginName: 'pl' }
		expect(partFile('asset pl/shared.md', named, () => false)).toBe('pl/assets/shared.md')
		expect(partFile('asset other/shared.md', named, () => true)).toBeUndefined()
		// An asset of the plugin, which a commit touches alone.
		const shared = repoWith([
			{
				'SKILL.md': (scopedSkillFiles['SKILL.md'] ?? '').replace('---\n', '---\nmetadata:\n  ail: "1.0"\n'),
				'../../assets/shared.md': 'one\n',
				'references/write.md': `<!-- ail 1.0; depends: asset:pl/shared.md -->\n${writing}`,
			},
			{ '../../assets/shared.md': 'two\n' },
		])
		const [alone] = backtest({ repo: shared, ...options, limit: 1 }).commits
		expect([alone?.subject, alone?.actual.scopes, alone?.predicted.part.scopes]).toEqual([
			'fix: edit 1',
			['write'],
			['write'],
		])
	})

	it('leaves out a commit that changed no scope input, and lists the commits that touched a file', () => {
		const repo = repoWith([{ 'notes.txt': 'unrelated\n' }])
		const result = backtest({ repo, ...options, limit: 1 })
		expect(result.commits).toEqual([])
		expect(result.quiet).toBe(1)
		expect(commitsTouching(repo, 'HEAD', [options.skill], 5).map((commit) => commit.files)).toEqual([
			[`${options.skill}/notes.txt`],
			expect.arrayContaining([`${options.skill}/SKILL.md`]),
		])
	})
})

describe('partFile (#537)', () => {
	const none = () => false
	it('names the file a part is read from', () => {
		expect(partFile('SKILL.md ## Done when', options, none)).toBe('pl/skills/release-notes/SKILL.md')
		expect(partFile('references/fix.md', options, none)).toBe('pl/skills/release-notes/references/fix.md')
		expect(partFile('description of other', options, none)).toBe('pl/skills/other/SKILL.md')
		expect(partFile('reference a.b ## Cases', options, none)).toBe('pl/skills/release-notes/references/a.b.default.md')
		expect(partFile('reference a.b', options, () => true)).toBe('pl/references/a.b.md')
		expect(partFile('something else', options, none)).toBeUndefined()
	})
})

/**
 * The measure earns its keep on this repository's own skill (#537): the commits up to the one that added the skill.build
 * reference, whose stale sets the history records. Skipped in a clone that lacks them.
 */
const pinned = '9ec66134'
const repoRoot = execFileSync('git', ['rev-parse', '--show-toplevel'], { encoding: 'utf8' }).trim()
const hasHistory = (() => {
	try {
		execFileSync('git', ['-C', repoRoot, 'cat-file', '-e', `${pinned}^{commit}`, '--'], { stdio: 'pipe' })
		execFileSync('git', ['-C', repoRoot, 'rev-parse', `${pinned}~15`], { stdio: 'pipe' })
		return true
	} catch {
		return false
	}
})()

describe.skipIf(!hasHistory)('backtest on the skill skill (#537)', () => {
	it('predicts the stale scopes of its last commits from the parts they changed', () => {
		const result = backtest({
			repo: repoRoot,
			skill: 'packages/cyber-agentkit/skills/skill',
			plugin: 'packages/cyber-agentkit',
			rev: pinned,
			limit: 12,
		})
		expect(result.skipped).toEqual([])
		expect(result.commits.length).toBeGreaterThan(5)
		expect(result.score.part.precision).toBeGreaterThanOrEqual(0.95)
		expect(result.score.part.recall).toBeGreaterThanOrEqual(0.9)
		// Reading only which file changed over-predicts: the sections a change touched are what narrow it.
		expect(result.score.part.precision).toBeGreaterThan(result.score.file.precision)
		expect(result.score.part.caseError).toBeLessThan(result.score.file.caseError)
	}, 120_000)
})
