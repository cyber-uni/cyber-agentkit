import { execFileSync } from 'node:child_process'
import { dirname, resolve } from 'node:path'

/**
 * The paths `git ls-files -z <args> --exclude-standard` prints for the folder `root`, relative to it. Throws
 * where git is missing or `root` is not in a repository. It runs nothing the repository names, so an untrusted one is
 * safe to list: `core.fsmonitor` can name a command, and Windows looks for `git` in the current folder first.
 */
export function lsFiles(root: string, ...args: string[]): string[] {
	const safe = ['-c', 'core.fsmonitor=false', '-C', resolve(root)]
	const output = execFileSync('git', [...safe, 'ls-files', '-z', ...args, '--exclude-standard'], {
		cwd: dirname(process.execPath),
		encoding: 'utf8',
		stdio: ['ignore', 'pipe', 'ignore'],
		maxBuffer: 256 * 1024 * 1024,
	})
	return output.split('\0').filter(Boolean)
}
