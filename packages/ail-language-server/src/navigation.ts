// Go to definition and find references: from the place a cursor is at, to where its id is declared and cited.
import type { Location, LocationLink } from 'vscode-languageserver'
import type { Citation, DeclaredId, TextRange } from './ail-file.js'
import type { AilIndex } from './ail-index.js'
import { placesOf } from './code-lens.js'
import { matchAddresses } from './match-address.js'
import type { Position } from './source-text.js'

type UriOf = (file: string) => string

/** Whether a position is in a range, its end included, since a cursor after the last character is still on the word. */
export const holds = ({ start, end }: TextRange, { line, character }: Position): boolean =>
	(line > start.line || (line === start.line && character >= start.character)) &&
	(line < end.line || (line === end.line && character <= end.character))

/** The id declared at a position, by its own words alone, and what the citations there name: several in a range. */
export function idAt(
	index: AilIndex,
	path: string,
	at: Position,
): { declared?: DeclaredId; citations: readonly Citation[] } {
	const declared = index.idsIn(path)?.find(({ position }) => holds(position, at))
	if (declared) return { declared, citations: [] }
	return { citations: index.citationsIn(path).filter(({ range }) => holds(range, at)) }
}

/**
 * Where the id at a position is declared, in this file or another one; `null` where there is none. `idsIn` reads a file
 * the index may not hold, such as one outside the workspace. On a declaration it answers the declaration itself.
 */
export async function definition(
	index: AilIndex,
	path: string,
	at: Position,
	idsIn: (path: string) => Promise<readonly DeclaredId[]>,
	links: boolean,
	uriOf: UriOf,
): Promise<Location[] | LocationLink[] | null> {
	const { declared, citations } = idAt(index, path, at)
	const found: { file: string; id: DeclaredId; from: TextRange }[] = []
	if (declared) found.push({ file: path, id: declared, from: declared.position })
	for (const { names, range } of citations) {
		const id = matchAddresses(await idsIn(names.file), [names.address]).get(names.address)
		if (id) found.push({ file: names.file, id, from: range })
	}
	if (found.length === 0) return null
	return links
		? found.map(({ file, id, from }) => ({
				originSelectionRange: from,
				targetUri: uriOf(file),
				targetRange: id.range,
				targetSelectionRange: id.position,
			}))
		: found.map(({ file, id }) => ({ uri: uriOf(file), range: id.position }))
}

/** Every place that cites the id at a position, and where it is declared when `declaration` asks for it. */
export function references(
	index: AilIndex,
	path: string,
	at: Position,
	declaration: boolean,
	uriOf: UriOf,
): Location[] | null {
	const { declared, citations } = idAt(index, path, at)
	const named = declared
		? [{ file: path, id: declared }]
		: citations.flatMap(({ names: { file, address } }) => {
				const id = index.find(file, address)
				return id ? [{ file, id }] : []
			})
	if (named.length === 0) return null
	const declarations = declaration ? named.map(({ file, id }) => ({ uri: uriOf(file), range: id.position })) : []
	const cited = named.flatMap(({ file, id }) => index.citationsOf(file, id.idPath))
	return [...declarations, ...placesOf(cited, uriOf)]
}
