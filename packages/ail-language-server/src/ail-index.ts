import { resolve } from 'node:path'
import { type AilFile, type Citation, type DeclaredId, readAilFile } from './ail-file.js'
import { matchAddresses } from './match-address.js'

/**
 * The ids and citations of a set of files, in memory. It reads no disk and knows no editor: it is told each file's text,
 * and told again when that changes. Only that file is then read; what its citations name is looked up when asked.
 */
export type AilIndex = {
	/** Takes `text` as what `file` holds now. A file that does not opt in is not kept. */
	update(file: string, text: string): void
	drop(file: string): void
	/** The files it holds, each one that opts in. */
	files(): string[]
	/** The ids a file declares, in order; `undefined` for a file it does not hold. */
	idsIn(file: string): readonly DeclaredId[] | undefined
	/** The id an address names in a file; `undefined` when it names none, or more than one. */
	find(file: string, address: string): DeclaredId | undefined
	/** The files that cite something in a file, itself included. */
	filesCiting(file: string): string[]
	/** What a file cites, in order, whether or not it is there. */
	citationsIn(file: string): readonly Citation[]
	/**
	 * Every citation of the id at `idPath` of a file: those in that file, then those of each other file, by name. One that
	 * only passes through it, as `#F1/R4` does for F1, is a citation of R4 alone.
	 */
	citationsOf(file: string, idPath: string): readonly Citation[]
}

/** `fileOf` gives the one name a file is known by, where it can have several, such as a link and what it leads to. */
export function createAilIndex(fileOf: (path: string) => string = (path) => resolve(path)): AilIndex {
	const held = new Map<string, AilFile>()
	/** The files with a citation of an id in each file, whether or not that file is held. */
	const citing = new Map<string, Set<string>>()
	/** The citations of each id of a file, by its path, as last asked; emptied by every change. */
	const answered = new Map<string, Map<string, Citation[]>>()

	const remove = (file: string) => {
		answered.clear()
		for (const { names } of held.get(file)?.citations ?? []) {
			const files = citing.get(names.file)
			files?.delete(file)
			if (files?.size === 0) citing.delete(names.file)
		}
		held.delete(file)
	}

	const citedIn = (file: string) => {
		const known = answered.get(file)
		if (known) return known
		const order = (one: string) => (one === file ? '' : one)
		const citations = [...(citing.get(file) ?? [])]
			.sort((a, b) => (order(a) < order(b) ? -1 : 1))
			.flatMap((one) => held.get(one)?.citations.filter(({ names }) => names.file === file) ?? [])
		const named = matchAddresses(
			held.get(file)?.ids ?? [],
			citations.map(({ names }) => names.address),
		)
		const byId = new Map<string, Citation[]>()
		for (const citation of citations) {
			const id = named.get(citation.names.address)
			if (!id) continue
			const cited = byId.get(id.idPath)
			if (cited) cited.push(citation)
			else byId.set(id.idPath, [citation])
		}
		answered.set(file, byId)
		return byId
	}

	return {
		update(path, text) {
			const file = fileOf(path)
			remove(file)
			const read = readAilFile(file, text, fileOf)
			if (!read) return
			held.set(file, read)
			for (const { names } of read.citations) {
				const files = citing.get(names.file) ?? new Set()
				citing.set(names.file, files.add(file))
			}
		},
		// The name it is held by, should the file have become a link since.
		drop: (path) => remove(held.has(path) ? path : fileOf(path)),
		files: () => [...held.keys()],
		idsIn: (path) => held.get(fileOf(path))?.ids,
		find: (path, address) => matchAddresses(held.get(fileOf(path))?.ids ?? [], [address]).get(address),
		filesCiting: (path) => [...(citing.get(fileOf(path)) ?? [])],
		citationsIn: (path) => held.get(fileOf(path))?.citations ?? [],
		citationsOf: (path, idPath) => citedIn(fileOf(path)).get(idPath) ?? [],
	}
}
