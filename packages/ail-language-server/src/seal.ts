// Seal a statement or a section: what a seal would cover and write, and where an editor offers it. Nothing here writes:
// a seal can say that the owner confirmed a text, so the editor shows that text and asks first.
import {
	sealInstructionSection,
	sealInstructionStatement,
	settledStates,
	sourcedStates,
} from 'cyber-agentkit/instruction-language'
import {
	type CodeAction,
	CodeActionKind,
	type Connection,
	type Diagnostic,
	LSPErrorCodes,
	type Range,
	RequestType,
	ResponseError,
	type ServerCapabilities,
	type TextDocumentPositionParams,
	type TextEdit,
} from 'vscode-languageserver/node'
import { type DeclaredId, readAilFile } from './ail-file.js'
import { holds } from './navigation.js'
import type { Refused } from './rename.js'
import type { Position } from './source-text.js'
import { textEdits } from './text-edits.js'

/** The client's own command that shows what a seal covers and asks: `(uri, position)`, as the protocol writes them. */
export const sealCommand = 'ail.seal'

/** What sealing would do, for the client to show before it applies `edits`. */
export type SealPreview = {
	/** The id as the file gives it, or the heading's words. */
	name: string
	kind: 'section' | 'entry'
	/** The text the seal covers, as the library reads it. */
	covered: string
	/** Whether the seal says that the owner confirmed the text. On an unsettled statement it records the text only. */
	confirms: boolean
	/** What `from` holds once it is written. */
	from?: string
	/** What `from` has to be asked for: who confirmed the text, or where it came from. Absent when it needs no answer. */
	ask?: 'who' | 'source'
	/** Empty when the text is sealed as it is. */
	edits: TextEdit[]
	/** The version of the document the edits are for. */
	version: number
}

export type SealParams = TextDocumentPositionParams & {
	/** What to set as `from` in the same write. */
	from?: string
}

/** Answers what sealing at a position would write, or an error with the reason it cannot. */
export const SealRequest = new RequestType<SealParams, SealPreview | null, void>('ail/seal')

/** Answers whether an open document opts in, so that a client shows its command only there. */
export const OptsInRequest = new RequestType<{ uri: string }, boolean, void>('ail/optsIn')

const untitled = 'untitled.md'
const read = (text: string, path = untitled) => readAilFile(path, text, (file) => file)

/** What sealing the statement or the section at a position would do; `null` in a file that does not opt in. */
export function sealPreview(
	text: string,
	path: string | undefined,
	at: Position,
	from: string | undefined,
): Omit<SealPreview, 'version'> | Refused | null {
	const file = read(text, path)
	if (!file) return null
	const id = sealable(file.ids, at)
	if (!id) return { refused: 'There is no statement or section with an id at the cursor.' }
	const name = id.form === 'anchor' ? id.text : id.id
	// The same order as `instruction seal`: a section with a settled state, else a statement.
	const bySection = sealInstructionSection(text, path ?? untitled, id.idPath, from)
	const byStatement =
		bySection.status === 'not-settled' ? sealInstructionStatement(text, path ?? untitled, id.idPath, from) : undefined
	const sealed = byStatement === undefined || byStatement.status === 'not-a-statement' ? bySection : byStatement
	if (sealed.status !== 'rewritten' && sealed.status !== 'unchanged')
		return { refused: whyNot(sealed.status, name, 'key' in sealed ? sealed.key : undefined) }
	const state = byStatement !== undefined && 'state' in byStatement ? byStatement.state : undefined
	const confirms = sealed === bySection || (state !== undefined && settledStates.includes(state))
	// A source that stands for the old text is asked for again, with the old one to start from.
	const unknown = from === undefined && (sealed.from === undefined || sealed.oldFrom === true)
	const ask = confirms ? 'who' : state !== undefined && sourcedStates.includes(state) ? 'source' : undefined
	return {
		name,
		kind: id.kind,
		covered: sealed.covered,
		confirms,
		...(sealed.from === undefined ? {} : { from: sealed.from }),
		...(unknown && ask !== undefined ? { ask } : {}),
		edits: textEdits(text, sealed.text),
	}
}

/** The statement a position is in, else the innermost section. */
function sealable(ids: readonly DeclaredId[], { line }: Position): DeclaredId | undefined {
	const around = ids.filter(
		({ range: { start, end } }) => start.line <= line && (line < end.line || (line === end.line && end.character > 0)),
	)
	// The ids are in the order of the file, so the last one around the position is the innermost.
	return around.findLast(({ kind }) => kind === 'entry') ?? around.findLast(({ kind }) => kind === 'section')
}

function whyNot(status: string, name: string, key: string | undefined): string {
	switch (status) {
		case 'not-settled':
			return `The section ${name} has no state of its own that is approved, decided, or accepted, so there is nothing to seal.`
		case 'ambiguous':
			return `More than one id is ${name}, so none of them can be sealed.`
		case 'repeated-key':
			return `${name} has \`seal\` or \`from\` more than once. Keep one of them first.`
		case 'invalid-value':
			return 'That text cannot be written as `from`.'
		case 'key-not-held':
			return `The seal of ${name} covers \`${key}\`, which it no longer has. Write the key again, or remove the seal.`
		default:
			return `The seal of ${name} cannot be written.`
	}
}

/** The problems a seal fixes, and what the action for each says it does. */
const fixes: Record<string, (name: string) => string> = {
	'unsealed-section': (name) => `Seal ${name}…`,
	'unrecorded-source': (name) => `Record who gave ${name}, and seal it…`,
}

/**
 * The actions that start sealing: for each problem a seal fixes, and for the id the cursor is on unless it is sealed as
 * it is. Each only runs the client's command. None is marked as preferred or as a fix for the whole file, so that no
 * "fix all" seals a text that nobody read.
 */
export function sealActions(
	text: string,
	path: string | undefined,
	uri: string,
	range: Range,
	diagnostics: readonly Diagnostic[],
	wants: (kind: string) => boolean,
): CodeAction[] {
	const fixed = wants(CodeActionKind.QuickFix)
		? diagnostics.filter(({ source, code }) => source === 'ail' && Object.hasOwn(fixes, String(code)))
		: []
	const file = fixed.length > 0 || wants(CodeActionKind.RefactorRewrite) ? read(text, path) : undefined
	if (!file) return []
	const command = (title: string, { start }: DeclaredId['range']) => ({
		title,
		command: { title, command: sealCommand, arguments: [uri, start] },
	})
	const nameOf = (id: DeclaredId) => (id.form === 'anchor' ? `“${id.text}”` : id.id)
	const byProblem = fixed.flatMap((diagnostic): CodeAction[] => {
		const id = file.ids.find((one) => one.range.start.line === diagnostic.range.start.line)
		if (!id) return []
		const title = (fixes[String(diagnostic.code)] as (name: string) => string)(nameOf(id))
		return [{ ...command(title, id.range), kind: CodeActionKind.QuickFix, diagnostics: [diagnostic] }]
	})
	const own = file.ids.find(({ position }) => holds(position, range.start))
	if (!own || byProblem.length > 0 || !wants(CodeActionKind.RefactorRewrite)) return byProblem
	const preview = sealPreview(text, path, own.range.start, undefined)
	if (preview === null || 'refused' in preview || preview.edits.length === 0) return []
	return [{ ...command(`Seal ${nameOf(own)}…`, own.range), kind: CodeActionKind.RefactorRewrite }]
}

/** Serves them, and answers what to tell a client, which gets the actions only when it has the command they run. */
export function serveSeal(
	connection: Connection,
	{
		open,
		versions,
		pathOf,
	}: {
		open: ReadonlyMap<string, string>
		versions: ReadonlyMap<string, number>
		pathOf: (uri: string) => string | undefined
	},
): (hasCommand: boolean) => ServerCapabilities {
	connection.onRequest(SealRequest, ({ textDocument: { uri }, position, from }) => {
		const text = open.get(uri)
		const preview = text === undefined ? null : sealPreview(text, pathOf(uri), position, from)
		if (preview !== null && 'refused' in preview)
			return new ResponseError<void>(LSPErrorCodes.RequestFailed, preview.refused)
		return preview && { ...preview, version: versions.get(uri) ?? 0 }
	})
	connection.onRequest(OptsInRequest, ({ uri }) => read(open.get(uri) ?? '', pathOf(uri)) !== undefined)
	connection.onCodeAction(({ textDocument: { uri }, range, context: { diagnostics, only } }) => {
		const text = open.get(uri)
		if (text === undefined) return null
		const wants = (kind: string) =>
			!only || only.some((one) => one === '' || kind === one || kind.startsWith(`${one}.`))
		return sealActions(text, pathOf(uri), uri, range, diagnostics, wants)
	})
	return (hasCommand) =>
		hasCommand
			? { codeActionProvider: { codeActionKinds: [CodeActionKind.QuickFix, CodeActionKind.RefactorRewrite] } }
			: {}
}
