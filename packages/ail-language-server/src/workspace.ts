import { readFile, stat } from 'node:fs/promises'
import { basename } from 'node:path'
import { setImmediate } from 'node:timers/promises'
import { type DeclaredId, readAilFile } from './ail-file.js'
import { type AilIndex, createAilIndex } from './ail-index.js'
import { fileName, isMarkdown, isUnder, markdownFiles } from './workspace-files.js'

/**
 * Keeps an index in step with the workspace's files and the editor's open documents. Files are read one at a time, with
 * a turn for the editor's requests after each, so a large workspace does not hold up typing.
 */
export type Workspace = {
	/** Indexes the files of these folders, in place of those before. */
	setFolders(folders: readonly string[]): void
	/** The text the editor holds for a file, saved or not; it stands for the file until `close`. */
	open(path: string, text: string): void
	close(path: string): void
	/** Files or folders that were added, changed, or deleted on disk. */
	changed(paths: readonly string[]): void
	/** The index, once it has taken in all it was told of so far. */
	settled(): Promise<AilIndex>
	/** The ids of one file, in the workspace or not, without waiting for the rest to be indexed. */
	idsIn(path: string): Promise<readonly DeclaredId[]>
	/** What a file holds: the editor's text, else the one on disk without its byte order mark. */
	textOf(path: string): Promise<string | undefined>
	/** The one name the index knows a file by, where a link gives it several. */
	nameOf(path: string): string
}

/**
 * `failed` is told of work that could not be done, and `updated` that the index may answer otherwise than before. It comes
 * with each key press, so what follows from it is for the caller to space out.
 */
export function createWorkspace(failed: (error: unknown) => void, updated: () => void = () => {}): Workspace {
	let folders: readonly string[] = []
	const nameOf = (path: string) => fileName(path, folders)
	let index = createAilIndex(nameOf)
	/** The Markdown files on disk, by what Git lists; most do not opt in. */
	let listed = new Set<string>()
	const open = new Map<string, string>()
	/** The open files whose text has changed since the index last read it. Typing only marks them. */
	const stale = new Set<string>()

	let work = Promise.resolve()
	const then = (task: () => Promise<void>) => {
		work = work.then(task).catch(failed).then(updated)
	}

	const read = async (files: Iterable<string>) => {
		for (const file of files) {
			// A link to another file is a second name for it, and the file itself is read where it is.
			if (nameOf(file) !== file) {
				if (index.files().includes(file)) index.drop(file)
				continue
			}
			const text = await textOf(file)
			if (text === undefined) listed.delete(file)
			// The editor's text stands, also when the file was opened while it was being read.
			if (!open.has(file)) {
				if (text === undefined) index.drop(file)
				else index.update(file, text)
			}
			await setImmediate()
		}
	}

	/** Lists the files again and reads those not listed before. */
	const list = async () => {
		const found = new Set<string>()
		for (const folder of folders) for (const file of await markdownFiles(folder)) found.add(file)
		for (const file of index.files()) if (!found.has(file) && !open.has(file)) index.drop(file)
		const added = [...found].filter((file) => !listed.has(file))
		listed = found
		await read(added)
	}

	const check = async (paths: readonly string[]) => {
		const near: string[] = []
		for (const path of new Set(paths.map(nameOf))) {
			const known = listed.has(path) || [...listed].some((file) => isUnder(file, path))
			if (known || isMarkdown(path) || (await isFolder(path))) near.push(path)
		}
		const found = new Set<string>()
		for (const folder of folders) for (const file of await markdownFiles(folder, near)) found.add(file)
		for (const file of [...listed])
			if (!found.has(file) && near.some((path) => isUnder(file, path))) {
				listed.delete(file)
				if (!open.has(file)) index.drop(file)
			}
		for (const file of found) listed.add(file)
		await read(found)
	}

	const catchUp = () => {
		for (const file of stale) index.update(file, open.get(file) as string)
		stale.clear()
	}

	return {
		setFolders(next) {
			then(async () => {
				folders = next
				index = createAilIndex(nameOf)
				listed = new Set()
				for (const file of open.keys()) stale.add(file)
				await list()
			})
		},
		open(path, text) {
			const file = nameOf(path)
			if (open.get(file) === text) return
			open.set(file, text)
			stale.add(file)
			updated()
		},
		close(path) {
			const file = nameOf(path)
			open.delete(file)
			stale.delete(file)
			then(async () => {
				if (open.has(file)) return
				index.drop(file)
				await check([file])
			})
		},
		changed(paths) {
			then(async () => {
				if (paths.some((path) => basename(path) === '.gitignore')) await list()
				await check(paths)
			})
		},
		async settled() {
			for (let seen: unknown; seen !== work; ) {
				seen = work
				await work
			}
			catchUp()
			return index
		},
		async idsIn(path) {
			const file = nameOf(path)
			const text = open.get(file) ?? (await textOf(file))
			return (text === undefined ? undefined : readAilFile(file, text, nameOf))?.ids ?? []
		},
		textOf: async (path) => open.get(nameOf(path)) ?? textOf(path),
		nameOf,
	}
}

/** A file's text as an editor shows it, without its byte order mark; `undefined` when there is no such file. */
const textOf = (file: string) =>
	readFile(file, 'utf8').then(
		(text) => text.replace(/^\uFEFF/, ''),
		() => undefined,
	)

const isFolder = (path: string) =>
	stat(path).then(
		(found) => found.isDirectory(),
		() => false,
	)
