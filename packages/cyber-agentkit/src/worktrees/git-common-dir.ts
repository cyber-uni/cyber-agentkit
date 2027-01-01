import { execFileSync } from 'node:child_process'
import { statSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { linkLocation } from '../assets/link-location.js'
import { gitFolder } from '../assets/project-location.js'

/** What git answered for each `.git`, so a command that asks more than once runs git once. */
const answers = new Map<string, string | undefined>()

/** Set for a git hook, these name the repository the hook runs in, whatever folder git is started in. */
const repositoryVariables = ['GIT_DIR', 'GIT_WORK_TREE', 'GIT_COMMON_DIR']

/**
 * The git folder every worktree of the repository holding `folder` shares, absolute, as git answers it: the
 * clone's own `.git`, a bare repository, or a submodule's folder under `modules/`. `undefined` where no `.git` is
 * at or above the folder, or git is missing or knows no repository there.
 */
export function gitCommonDir(folder: string): string | undefined {
	const start = linkLocation(folder)
	const top = start && gitFolder(start.real)
	if (top === undefined) return undefined
	const { ino, mtimeMs } = statSync(join(top, '.git'))
	// A `.git` made or replaced since the last answer is asked about again.
	const key = `${top}\0${ino}\0${mtimeMs}`
	if (!answers.has(key)) answers.set(key, askGit(top))
	return answers.get(key)
}

function askGit(top: string): string | undefined {
	const env = { ...process.env }
	for (const name of repositoryVariables) delete env[name]
	try {
		const answer = execFileSync('git', ['-C', top, 'rev-parse', '--git-common-dir'], {
			// Windows looks for a program in the current folder first, which must not be a repository nobody vouches for.
			cwd: dirname(process.execPath),
			env,
			encoding: 'utf8',
			stdio: ['ignore', 'pipe', 'ignore'],
		})
		// An older git answers a path relative to the folder it runs in.
		return resolve(top, answer.replace(/\r?\n$/, ''))
	} catch {
		return undefined
	}
}
