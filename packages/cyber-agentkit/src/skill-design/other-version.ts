import { execFileSync } from 'node:child_process'
import { chmodSync, mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { dropCallerGitVariables } from './caller-git-variables.js'
import { readSkill, type SkillFiles } from './skill-files.js'

/** The version of a skill a test runs beside the working copy (#907). */
export type OtherVersion = {
	/** The folder holding its SKILL.md: the one named, or a temporary copy of the skill's folder at a commit. */
	folder: string
	/** What the report calls it. */
	label: string
	/** What a resume opens to get the same version again: the folder's path, or the commit. */
	pin: string
}

export type OtherVersions = {
	/** The version `spec` names, a folder or a git revision; the same one each time it is asked for. */
	open: (skill: SkillFiles, spec: string) => OtherVersion | { problem: string }
	/** Removes the temporary copies. */
	close: () => void
}

const nameOf = (skill: SkillFiles) =>
	typeof skill.frontmatter?.['name'] === 'string' ? skill.frontmatter['name'] : skill.folderName

/** Opens the versions a command compares with, and removes what it copied when it is closed. */
export function otherVersions(): OtherVersions {
	const opened = new Map<string, OtherVersion | { problem: string }>()
	const copies: string[] = []
	return {
		open(skill, spec) {
			const key = `${resolve(skill.folder)}\0${spec}`
			const found = opened.get(key) ?? openVersion(skill, spec, copies)
			opened.set(key, found)
			return found
		},
		close() {
			for (const folder of copies.splice(0)) rmSync(folder, { recursive: true, force: true })
			opened.clear()
		},
	}
}

function openVersion(skill: SkillFiles, spec: string, copies: string[]): OtherVersion | { problem: string } {
	const named = readSkill(resolve(spec))
	const found = named
		? { folder: resolve(spec), label: `the skill at ${resolve(spec)}`, pin: resolve(spec) }
		: atRevision(skill.folder, spec, copies)
	if ('problem' in found) return found
	const other = named ?? readSkill(found.folder)
	if (!other) return { problem: `${spec} holds no SKILL.md of this skill` }
	// The trigger cases and the report follow one name, so a renamed skill would read as one that never fires.
	if (nameOf(other) !== nameOf(skill))
		return { problem: `${spec} holds the skill ${nameOf(other)}, not ${nameOf(skill)}` }
	return found
}

/** A copy of the skill's folder as committed at a revision, in a temporary folder. */
function atRevision(folder: string, spec: string, copies: string[]): OtherVersion | { problem: string } {
	const git = (...args: string[]) =>
		execFileSync('git', args, {
			cwd: resolve(folder),
			env: dropCallerGitVariables({ ...process.env }),
			stdio: 'pipe',
			maxBuffer: 256 * 1024 * 1024,
		})
	let commit: string
	try {
		commit = git('rev-parse', '--verify', '--quiet', '--end-of-options', `${spec}^{commit}`).toString().trim()
	} catch {
		return { problem: `${spec} is neither a folder holding a SKILL.md nor a revision of the skill's repository` }
	}
	const label = commit.startsWith(spec) ? commit.slice(0, 9) : `${spec} (${commit.slice(0, 9)})`
	// Paths are relative to the skill's folder, which is where git runs.
	const files = git('ls-tree', '-r', '-z', commit, '--', '.')
		.toString()
		.split('\0')
		.flatMap((line) => {
			const match = /^(\d+) blob ([0-9a-f]+)\t(.+)$/s.exec(line)
			return match ? [{ mode: match[1] as string, hash: match[2] as string, path: match[3] as string }] : []
		})
	if (!files.some((file) => file.path === 'SKILL.md')) return { problem: `${spec} holds no SKILL.md of this skill` }
	const copy = mkdtempSync(join(tmpdir(), 'skill-version-'))
	copies.push(copy)
	for (const file of files) {
		// The cases come from the working copy, so the other version's own are not needed.
		if (file.path.startsWith('evals/')) continue
		const path = join(copy, file.path)
		mkdirSync(dirname(path), { recursive: true })
		const content = git('cat-file', 'blob', file.hash)
		if (file.mode === '120000') symlinkSync(content.toString(), path)
		else {
			writeFileSync(path, content)
			if (file.mode === '100755') chmodSync(path, 0o755)
		}
	}
	return { folder: copy, label: `the skill at ${label}`, pin: commit }
}
