// Which Markdown files a workspace folder holds, by Git's own rules for what it ignores.
import { execFile } from 'node:child_process'
import { existsSync, realpathSync } from 'node:fs'
import { readdir, stat } from 'node:fs/promises'
import { dirname, join, relative, resolve, sep } from 'node:path'

/** The names a Markdown file on disk has. An open document counts whatever its name, as the editor says what it is. */
export const isMarkdown = (path: string) => /\.(?:md|markdown)$/i.test(path)

export const isUnder = (path: string, folder: string) =>
	path === folder || path.startsWith(folder.endsWith(sep) ? folder : folder + sep)

const isSkipped = (path: string, folder: string) =>
	relative(folder, path)
		.split(sep)
		.some((name) => name === 'node_modules' || name === '.git')

/** More than any project holds; a folder above many of them, such as a home folder, would take minutes. */
const mostFolders = 20_000

/**
 * The Markdown files of `folder`, or only those at or under `paths`. Git lists them, so it says what is ignored. Where
 * there is no repository, the folders are walked, and each repository in them is listed by Git. A repository inside
 * another is a project of its own and is left out, as Git does.
 */
export async function markdownFiles(folder: string, paths?: readonly string[]): Promise<string[]> {
	const within = paths?.filter((path) => isUnder(path, folder) && !isSkipped(path, folder))
	if (within?.length === 0) return []
	// A long list of paths does not fit a command line.
	const some = within && within.length <= 200 ? within : undefined
	const found =
		(await gitFiles(folder, some)) ??
		(some ? (await Promise.all(some.map((path) => outsideGit(folder, path)))).flat() : await walk(folder))
	const files = [...new Set(found)].filter((path) => isMarkdown(path) && !isSkipped(path, folder))
	return within && !some ? files.filter((file) => within.some((path) => isUnder(file, path))) : files
}

async function outsideGit(folder: string, path: string): Promise<string[]> {
	for (let at = dirname(path); at !== folder && isUnder(at, folder); at = dirname(at))
		if (existsSync(join(at, '.git'))) return (await gitFiles(at, [path])) ?? []
	const found = await stat(path).catch(() => undefined)
	return found?.isDirectory() ? walk(path) : found ? [path] : []
}

async function walk(folder: string): Promise<string[]> {
	const files: string[] = []
	const folders = [folder]
	for (let count = 0; folders.length > 0 && count < mostFolders; count++) {
		const at = folders.pop() as string
		const entries = await readdir(at, { withFileTypes: true }).catch(() => [])
		const listed = entries.some(({ name }) => name === '.git') ? await gitFiles(at) : undefined
		if (listed) files.push(...listed)
		else
			for (const entry of entries) {
				const path = join(at, entry.name)
				if (entry.isFile()) files.push(path)
				else if (entry.isDirectory() && !isSkipped(path, folder)) folders.push(path)
			}
	}
	return files
}

/** What Git tracks, and what it would, at or under `paths`; `undefined` where it answers nothing, as outside a repository. */
function gitFiles(folder: string, paths: readonly string[] = [folder]): Promise<string[] | undefined> {
	// The caller's own Git variables, as in a hook, would name another repository.
	const env = Object.fromEntries(Object.entries(process.env).filter(([name]) => !/^GIT_/i.test(name)))
	const args = [
		// A repository can name a command of its own here, and the workspace may not be trusted.
		...['-c', 'core.fsmonitor=false', '--literal-pathspecs', '-C', folder],
		...['ls-files', '-z', '--cached', '--others', '--exclude-standard', '--'],
		...paths.map((path) => relative(folder, path).split(sep).join('/') || '.'),
	]
	return new Promise((done) => {
		execFile(
			'git',
			args,
			{
				// Windows looks for a program in the current folder first, which must not be the workspace.
				cwd: dirname(process.execPath),
				env: { ...env, GIT_OPTIONAL_LOCKS: '0' },
				maxBuffer: 1 << 28,
				windowsHide: true,
			},
			(error, output) =>
				done(
					error
						? undefined
						: output
								.split('\0')
								.filter((name) => name !== '')
								.map((name) => resolve(folder, name)),
				),
		)
	})
}

/**
 * The one name of a file: the path itself, or, when a link leads to another file, that file's. It stays under the
 * folder's own name when the folder is reached by a link, since that is the name the editor uses.
 */
export function fileName(path: string, folders: readonly string[]): string {
	const real = realPath(path)
	if (real === undefined || real === path) return resolve(path)
	for (const folder of folders) {
		const root = realPath(folder)
		if (root !== undefined && isUnder(real, root)) return join(folder, relative(root, real))
	}
	return real
}

function realPath(path: string): string | undefined {
	try {
		return realpathSync.native(path)
	} catch {
		return undefined
	}
}
