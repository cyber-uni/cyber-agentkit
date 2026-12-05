// The freshness guard of `skill test` and `skill check` (issue #532). It lives in `bin/`, which is not
// built, because a stale `dist` cannot report that it is stale: the old code has no such check.
import * as fs from 'node:fs'
import * as path from 'node:path'

/** The skill subcommands that blame the evals when the build they run on is out of date. */
const GUARDED = new Set(['check', 'test'])

/** The newest modification time under a path, skipping node_modules and dot entries; 0 when it does not exist.
 *  A dot entry is no source or build file: `skill test` writes sandbox placeholders such as `.claude/` into every
 *  folder of the plugin copy a run loads, which would make its src/ look newer than its dist/ (issue #543). */
function newest(p) {
	let stat
	try {
		stat = fs.statSync(p)
	} catch {
		return 0
	}
	if (!stat.isDirectory()) return stat.mtimeMs
	let max = 0
	for (const entry of fs.readdirSync(p)) {
		if (entry !== 'node_modules' && !entry.startsWith('.')) max = Math.max(max, newest(path.join(p, entry)))
	}
	return max
}

/** Whether a `.git` entry sits at or above the folder with no `node_modules` on the way. An installed
 *  copy has mtimes from the order it was copied, so comparing them there only misleads (issue #316). */
function isDevCheckout(dir) {
	for (;;) {
		if (path.basename(dir) === 'node_modules') return false
		if (fs.existsSync(path.join(dir, '.git'))) return true
		const parent = path.dirname(dir)
		if (parent === dir) return false
		dir = parent
	}
}

/** The message to stop with when `argv` runs `skill test` or `skill check` on a development checkout
 *  whose `dist` is older than its `src`; null otherwise. Never rebuilds: a test command writes nothing. */
export function staleBuildMessage(argv, packageDir) {
	const [command, subcommand] = argv.slice(2)
	if (command !== 'skill' || !GUARDED.has(subcommand)) return null
	const src = path.join(packageDir, 'src')
	if (!isDevCheckout(packageDir) || !fs.existsSync(src)) return null
	if (newest(src) <= newest(path.join(packageDir, 'dist'))) return null
	return `cyber-agentkit: the library build (dist/) in ${packageDir} is older than its source (src/), so \`skill ${subcommand}\` may report problems that are not in the skill, such as invalid evals. Rebuild it first: pnpm --filter cyber-agentkit build`
}
