// Runs `instruction check --strict` and `instruction format --check` over this repository's own Markdown files, and
// prints only what fails. A file that does not opt in to the agent instruction language is valid, so every file is given
// and the commands decide. The files are named one by one because a folder walk skips hidden folders, such as `.agents`.
// Files under an `evals` folder are left out: they are sample files, and some are broken on purpose.
import { execFileSync, spawnSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const repository = fileURLToPath(new URL('..', import.meta.url))
const command = 'node packages/cyber-agentkit/bin/cyber-agentkit.mjs'
const bin = join(repository, 'packages/cyber-agentkit/bin/cyber-agentkit.mjs')

/** The repository's Markdown files, new ones that git does not ignore included, and the eval sample files left out. */
export function instructionFiles(root) {
	const listed = execFileSync(
		'git',
		['ls-files', '-z', '--cached', '--others', '--exclude-standard', '--', '*.md', ':(exclude,glob)**/evals/**'],
		{ cwd: root, encoding: 'utf8', maxBuffer: 1024 * 1024 * 64 },
	)
	// A file deleted but not yet staged is still listed.
	return [...new Set(listed.split('\0'))].filter((file) => file !== '' && existsSync(join(root, file)))
}

function report(root, args, files) {
	const ran = spawnSync(process.execPath, [bin, 'instruction', ...args, '--format', 'json', ...files], {
		cwd: root,
		encoding: 'utf8',
		maxBuffer: 1024 * 1024 * 64,
	})
	try {
		return JSON.parse(ran.stdout)
	} catch {
		throw new Error(`instruction ${args.join(' ')} gave no report: ${ran.stderr || ran.stdout || ran.error}`)
	}
}

/**
 * A settled statement with no `from` only warns (design decision D14). The design specs here record who decided in their
 * own `sdd.decided-by` comments, so that warning does not fail this repository's check.
 */
const tolerated = new Set(['unrecorded-source'])

const problemLine = (p) => `${p.file}:${p.line}: ${p.severity} ${p.code}: ${p.message}`

/** One line per problem of the files, and none when every opted-in file passes both checks. */
export function instructionProblems(root) {
	const files = instructionFiles(root)
	// With no file there is nothing to check, and the command takes at least one.
	if (files.length === 0) return []
	// One file named alone gets a report of another shape, so it is named twice.
	const paths = files.length === 1 ? [files[0], files[0]] : files
	const checked = report(root, ['check', '--strict'], paths)
	const formatted = report(root, ['format', '--check'], paths)
	const lines = [
		...checked.failing.filter((problem) => !tolerated.has(problem.code)).map(problemLine),
		...checked.files.filter((one) => one.reason !== null).map((one) => `${one.file}: ${one.status}: ${one.reason}`),
		// A refused file is refused for its problems, and the strict check above does not report all of them.
		...formatted.problems.map(problemLine),
		...formatted.files
			.filter((one) => one.status === 'not-canonical')
			.map((one) => `${one.file}: ${one.reason}; run \`${command} instruction format ${one.file}\``),
	]
	return [...new Set(lines)]
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
	const problems = instructionProblems(repository)
	for (const line of problems) process.stderr.write(`${line}\n`)
	if (problems.length > 0) process.exitCode = 1
	else process.stdout.write('every opted-in instruction file passes the strict check and is in canonical form\n')
}
