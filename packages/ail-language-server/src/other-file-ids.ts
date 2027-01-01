// The ids another file declares, suggested after its path and `#`. The library suggests all that one file's text can
// answer; this takes the text of two.
import { type InstructionEdge, parseInstructionFile } from 'cyber-agentkit/instruction-language'
import { type CompletionItem, CompletionItemKind, InsertTextFormat, InsertTextMode } from 'vscode-languageserver'
import type { DeclaredId } from './ail-file.js'
import { type Position, sourceText } from './source-text.js'

const probe = 'zz-probe'
/** A file or a short key, `#`, maybe a group that is open, and the part of an id that is typed. */
const typedAddress = /[^\s[\](){}#,;:"']#(\{(?:[^{}[\]]*,[ \t]*)?)?([^\s[\]{}#,;"']*)$/
/** What is left of the id the cursor is in, without the `-->` of a comment. */
const restOfId = /^(?:[\p{L}\p{M}\p{N}\p{Pc}]|-(?!-?>)|[./:](?=[\p{L}\p{N}]))*/u

/**
 * The ids at a position where a target names another file; `undefined` at any other place. As the library does, it asks the reader: the text is
 * read with a stand-in for the id, closed in one of the ways the place may need, and ids are suggested only where the
 * reader reads the stand-in, for the file it reads there.
 */
export async function otherFileIds(
	text: string,
	path: string,
	at: Position,
	idsIn: (path: string) => Promise<readonly DeclaredId[]>,
): Promise<CompletionItem[] | undefined> {
	const { source, offsetAt, positionAt } = sourceText(text)
	const offset = offsetAt(at)
	const lineEnd = source.indexOf('\n', offset) < 0 ? source.length : source.indexOf('\n', offset)
	const before = source.slice(source.lastIndexOf('\n', offset - 1) + 1, offset)
	const typed = typedAddress.exec(before)
	if (!typed) return undefined
	const [, group, partial = ''] = typed
	const start = offset - partial.length
	const end = offset + (restOfId.exec(source.slice(offset))?.[0].length ?? 0)
	const brace = group !== undefined && !/^[^{}\n]*\}/.test(source.slice(end, lineEnd)) ? '}' : ''

	for (const close of closings(source, offset)) {
		// An editor that pairs `<` with `>` leaves a `>` behind an open comment, which goes once the comment is closed.
		const through = close.endsWith('-->') && /^[ \t]*>[ \t]*$/.test(source.slice(end, lineEnd)) ? lineEnd : end
		const after = `${brace}${close}`
		const model = parseInstructionFile(`${source.slice(0, start)}${probe}${after}${source.slice(through)}`, path)
		const edges: InstructionEdge[] = [...(model?.edges ?? []), ...(model?.mentions ?? [])]
		const found = edges.find(({ id, parsed }) => id === probe && parsed.kind === 'path')
		if (!found) continue
		// A second edge from one place to one id says nothing more. A mention may be repeated.
		const taken = new Set(
			edges
				.filter(
					(one) =>
						found.kind === 'edge' &&
						one.kind === 'edge' &&
						one.path === found.path &&
						one.section === found.section &&
						one.entry === found.entry,
				)
				.map(({ id }) => id),
		)
		const range = { start: positionAt(start), end: positionAt(through) }
		return (await idsIn(found.path)).flatMap(({ address, text }, index) =>
			address === undefined || taken.has(address)
				? []
				: [
						{
							label: address,
							kind: CompletionItemKind.Reference,
							...(text ? { detail: text } : {}),
							filterText: address,
							sortText: String(index).padStart(5, '0'),
							textEdit: { range, newText: `${address}${after}` },
							insertTextFormat: InsertTextFormat.PlainText,
							insertTextMode: InsertTextMode.asIs,
						},
					],
		)
	}
	return undefined
}

/** What may have to close what the writer has left open at `offset`, the least first. */
function closings(source: string, offset: number): string[] {
	const front = /^---\n[\s\S]*?\n(?:---|\.\.\.)[ \t]*(?:\n|$)/.exec(source)?.[0].length ?? 0
	if (offset < front) return ['', '"', "'", ']', '"]', "']"]
	const commented = source.lastIndexOf('<!--', offset - 1) > source.lastIndexOf('-->', offset - 1)
	return commented ? ['', ' -->', ']', '] -->'] : ['', ']']
}
