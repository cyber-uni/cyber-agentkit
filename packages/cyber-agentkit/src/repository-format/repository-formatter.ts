import { spawnSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import { delimiter, dirname, join, relative } from 'node:path'

/** A code formatter a repository can configure: Biome, Prettier, or dprint. */
export type RepositoryFormatter = 'biome' | 'prettier' | 'dprint'

/** The formatter configured for a file, and the folder that holds its configuration. */
export interface FormatterConfig {
	formatter: RepositoryFormatter
	dir: string
	file: string
}

const configFiles: [RepositoryFormatter, string[]][] = [
	['biome', ['biome.json', 'biome.jsonc', '.biome.json', '.biome.jsonc']],
	[
		'prettier',
		[
			'.prettierrc',
			'.prettierrc.json',
			'.prettierrc.json5',
			'.prettierrc.yaml',
			'.prettierrc.yml',
			'.prettierrc.toml',
			'.prettierrc.js',
			'.prettierrc.cjs',
			'.prettierrc.mjs',
			'.prettierrc.ts',
			'.prettierrc.cts',
			'.prettierrc.mts',
			'prettier.config.js',
			'prettier.config.cjs',
			'prettier.config.mjs',
			'prettier.config.ts',
			'prettier.config.cts',
			'prettier.config.mts',
		],
	],
	['dprint', ['dprint.json', '.dprint.json', 'dprint.jsonc', '.dprint.jsonc']],
]

/**
 * The formatter whose configuration is nearest to `path`, searching its folder and each folder above it up to the
 * repository root (the folder that holds `.git`). In one folder, Biome comes before Prettier and Prettier before dprint.
 * A `package.json` with a `prettier` key counts as a Prettier configuration.
 */
export function findFormatterConfig(path: string): FormatterConfig | undefined {
	for (let dir = dirname(path); ; dir = dirname(dir)) {
		for (const [formatter, names] of configFiles) {
			const name = names.find((candidate) => existsSync(join(dir, candidate)))
			if (name) return { formatter, dir, file: join(dir, name) }
		}
		const pkg = join(dir, 'package.json')
		if (existsSync(pkg) && declaresPrettier(pkg)) return { formatter: 'prettier', dir, file: pkg }
		if (existsSync(join(dir, '.git')) || dirname(dir) === dir) return undefined
	}
}

function declaresPrettier(file: string): boolean {
	try {
		const value = JSON.parse(readFileSync(file, 'utf8')) as unknown
		return typeof value === 'object' && value !== null && 'prettier' in value
	} catch {
		return false
	}
}

/** The outcome of running a formatter on a file in place. */
export type FormatOutcome =
	| { status: 'formatted' }
	| { status: 'not-installed' }
	| { status: 'failed'; message: string }

/**
 * Runs the configured formatter on `path` in place, from the folder of its configuration, so it applies that
 * configuration and its exclusions: a file the configuration excludes is left as it is. The formatter is the one in a
 * `node_modules/.bin` folder at or above the configuration, else the one on `PATH`.
 */
export function formatInPlace(config: FormatterConfig, path: string): FormatOutcome {
	const command = findCommand(config.formatter, config.dir)
	if (!command) return { status: 'not-installed' }
	const target = relative(config.dir, path)
	const args =
		config.formatter === 'biome'
			? ['format', '--write', '--no-errors-on-unmatched', target]
			: config.formatter === 'prettier'
				? ['--write', target]
				: ['fmt', '--allow-no-files', target]
	const windows = process.platform === 'win32'
	const run = spawnSync(windows ? `"${command}"` : command, windows ? args.map((arg) => `"${arg}"`) : args, {
		cwd: config.dir,
		encoding: 'utf8',
		shell: windows,
		stdio: ['ignore', 'pipe', 'pipe'],
		timeout: 60_000,
	})
	if (run.error) {
		const code = (run.error as NodeJS.ErrnoException).code
		return code === 'ENOENT' ? { status: 'not-installed' } : { status: 'failed', message: run.error.message }
	}
	if (run.status === 0) return { status: 'formatted' }
	return { status: 'failed', message: firstProblem(`${run.stderr}\n${run.stdout}`) ?? `exit code ${run.status}` }
}

function findCommand(formatter: RepositoryFormatter, from: string): string | undefined {
	const names = process.platform === 'win32' ? [`${formatter}.cmd`, `${formatter}.exe`, formatter] : [formatter]
	const dirs: string[] = []
	for (let dir = from; ; dir = dirname(dir)) {
		dirs.push(join(dir, 'node_modules', '.bin'))
		if (dirname(dir) === dir) break
	}
	dirs.push(...(process.env['PATH'] ?? '').split(delimiter).filter(Boolean))
	for (const dir of dirs) {
		const found = names.map((name) => join(dir, name)).find((candidate) => existsSync(candidate))
		if (found) return found
	}
	return undefined
}

/** The first line of a formatter's output that reports an error, else its first non-blank line. */
function firstProblem(output: string): string | undefined {
	const lines = output
		.split(/\r?\n/)
		.map((line) => line.trim())
		.filter(Boolean)
	return lines.find((line) => /error|×|✖|\[error\]/i.test(line)) ?? lines[0]
}
