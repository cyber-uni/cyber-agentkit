import { execFileSync } from 'node:child_process'

/**
 * The paths `git ls-files -z <args> --exclude-standard` prints for the folder `root`, relative to it. Throws
 * where git is missing or `root` is not in a repository.
 */
export function lsFiles(root: string, ...args: string[]): string[] {
	const output = execFileSync('git', ['ls-files', '-z', ...args, '--exclude-standard'], {
		cwd: root,
		encoding: 'utf8',
		stdio: ['ignore', 'pipe', 'ignore'],
		maxBuffer: 256 * 1024 * 1024,
	})
	return output.split('\0').filter(Boolean)
}
