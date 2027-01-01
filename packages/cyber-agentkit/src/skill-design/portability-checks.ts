import { isScript } from './effect-calls.js'
import type { AspectCheck, CheckOutcome } from './skill-check-types.js'
import { readText, type SkillFiles } from './skill-files.js'

/** The check of the portability aspect (#749), reported only for a skill that fails it, so others are checked as before. */
export const portabilityChecks: AspectCheck[] = [
	{
		id: 'POR-1',
		how: 'script',
		severity: 'warning',
		statement:
			"No script of the skill names a path that holds on one machine only: a user's home folder, a Windows drive, or the folder a drive is mounted in.",
	},
]

/** Where a path starts in code: not in the middle of another path, a word, or a URL. */
const start = '(?<![\\w.$}~/])'
const machinePaths = [
	// A user's own folder, such as /home/ann/. One built from a variable names no user, and Homebrew's and macOS's
	// shared folder are the same on every machine.
	new RegExp(`${start}/(?:home|Users)/(?!linuxbrew\\b|Shared\\b)[A-Za-z_][\\w.-]*(?=/|["'\`\\s]|$)`, 'g'),
	// Where a drive or a disk is mounted, which each machine sets: WSL's automount root, Cygwin's, and the removable ones.
	new RegExp(`${start}/(?:mnt|media|Volumes|cygdrive)/[A-Za-z0-9_][\\w.-]*`, 'g'),
	// A Windows drive, with its separator written once or escaped.
	/(?<![\w])[A-Za-z]:\\{1,2}(?:Windows|Users|Program|[A-Z][\w-]{2,})[^\s"'`;|&)]*/g,
]

const comment = /^\s*(#|\/\/|\*|\/\*|<#|REM\b|::)/i

/** A line longer than anyone writes is a bundler's, and what it names is its packages' own. */
const written = 1000

/** The machine-specific paths in a script's text, each once per line. A comment line and a bundler's line are skipped. */
export function machinePathsIn(text: string): { line: number; path: string }[] {
	return text
		.split('\n')
		.flatMap((line, index) =>
			comment.test(line) || line.length > written
				? []
				: [...new Set(machinePaths.flatMap((pattern) => [...line.matchAll(pattern)].map((match) => match[0])))].map(
						(path) => ({ line: index + 1, path }),
					),
		)
}

/** POR-1, or undefined when no script under `scripts/` names such a path. */
export function checkPortability(skill: SkillFiles): CheckOutcome[] | undefined {
	const found = skill.files.flatMap((file) => {
		if (!file.startsWith('scripts/') || /\.(test|spec)\.[^/]+$/.test(file)) return []
		const text = readText(skill, file)
		return text !== undefined && isScript(file, text) ? machinePathsIn(text).map((at) => ({ file, ...at })) : []
	})
	const [first] = found
	if (!first) return undefined
	const shown = found.slice(0, 10).map(({ file, line, path }) => `${file}:${line} names ${path}`)
	return [
		{
			id: 'POR-1',
			status: 'fail',
			message: `${shown.join('; ')}${found.length > shown.length ? `; and ${found.length - shown.length} more` : ''}; find a program on PATH, and take a folder from a variable such as HOME or from an argument`,
			file: first.file,
		},
	]
}
