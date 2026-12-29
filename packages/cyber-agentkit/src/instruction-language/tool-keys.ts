import { annotateInstructionId, type InstructionAnnotate } from './annotate-instruction-id.js'
import {
	type InstructionAnnotationComment,
	type InstructionAnnotationKey,
	readAnnotationComment,
	writeAnnotationComment,
} from './annotation-comment.js'
import { parseKey } from './annotations.js'

/** Keys apart by who owns them: the language's own, and each tool's under its id, without the id and the dot. */
export type InstructionKeysByTool<T> = { own: T[]; tools: Record<string, T[]> }

/** An annotation comment with the language's keys in `keys` and each tool's in `tools`, under the tool's id. */
export type InstructionToolComment = Omit<InstructionAnnotationComment, 'keys'> & {
	keys: InstructionAnnotationKey[]
	tools: Record<string, InstructionAnnotationKey[]>
}

type WrittenKey = { key: string; values: readonly string[] }

/** What a comment is written from, in the shape `readAnnotationCommentByTool` answers. */
export type InstructionToolCommentWrite = {
	version?: string
	/** The language's keys. */
	keys?: readonly WrittenKey[]
	/** Each tool's keys, under the tool's id. */
	tools?: Readonly<Record<string, readonly WrittenKey[]>>
	/** Parts that were read but not understood. A comment that has any is not written, since they would be lost. */
	unread?: readonly unknown[]
}

/** A tool id or a key that is not a name, with the message that says so. */
export type InstructionToolRefusal =
	| { status: 'invalid-tool'; tool: string; message: string }
	| { status: 'invalid-key'; key: string; tool?: string; message: string }

export type InstructionToolCommentWritten =
	| { status: 'written'; text: string }
	| InstructionToolRefusal
	| { status: 'invalid-version'; message: string }
	| { status: 'invalid-value'; key: string; tool?: string; message: string }
	| { status: 'unread'; message: string }

/** What setting or removing one key of a tool on a declaration answers. */
export type InstructionToolAnnotate = Exclude<InstructionAnnotate, { status: 'invalid-key' }> | InstructionToolRefusal

const isName = (name: string) => parseKey(name)?.names.length === 1

const nameRule = 'is a letter followed by letters, digits, or `-`, with no `.`'

function refuseTool(tool: string): InstructionToolRefusal | undefined {
	if (isName(tool)) return undefined
	return { status: 'invalid-tool', tool, message: `\`${tool}\` is not a tool id: an id ${nameRule}` }
}

function refuseKey(key: string, tool?: string): InstructionToolRefusal | undefined {
	if (isName(key)) return undefined
	const message = `\`${key}\` is not a key: a key ${nameRule}`
	return { status: 'invalid-key', key, ...(tool === undefined ? {} : { tool }), message }
}

/**
 * Parts keys, such as the `keys` of a parsed model or of a comment read, into the language's own and each tool's, so a
 * caller never splits a key at its dot. A tool's key is answered without the tool's id; all else of it is kept.
 */
export function groupKeysByTool<T extends { key: string }>(keys: readonly T[]): InstructionKeysByTool<T> {
	const own: T[] = []
	const tools = new Map<string, T[]>()
	for (const one of keys) {
		const [tool, key] = parseKey(one.key)?.names ?? []
		if (tool === undefined || key === undefined) own.push(one)
		else tools.set(tool, [...(tools.get(tool) ?? []), { ...one, key }])
	}
	return { own, tools: Object.fromEntries(tools) }
}

/** `readAnnotationComment`, with the language's keys and each tool's apart. */
export function readAnnotationCommentByTool(comment: string): InstructionToolComment | undefined {
	const read = readAnnotationComment(comment)
	if (read === undefined) return undefined
	const { own, tools } = groupKeysByTool(read.keys)
	return { ...read, keys: own, tools }
}

/**
 * Writes one annotation comment from the language's keys and each tool's: the version, then the language's keys, then
 * each tool's, in the order given. It holds to what `writeAnnotationComment` does, so nothing is dropped or merged.
 */
export function writeAnnotationCommentByTool({
	version,
	keys = [],
	tools = {},
	unread,
}: InstructionToolCommentWrite): InstructionToolCommentWritten {
	const named = new Map<string, { key: string; tool?: string }>()
	const all: WrittenKey[] = []
	for (const { key, values } of keys) {
		const refused = refuseKey(key)
		if (refused) return refused
		named.set(key, { key })
		all.push({ key, values })
	}
	for (const [tool, held] of Object.entries(tools)) {
		const refusedTool = refuseTool(tool)
		if (refusedTool) return refusedTool
		for (const { key, values } of held) {
			const refused = refuseKey(key, tool)
			if (refused) return refused
			named.set(`${tool}.${key}`, { key, tool })
			all.push({ key: `${tool}.${key}`, values })
		}
	}
	const answer = writeAnnotationComment({
		...(version === undefined ? {} : { version }),
		keys: all,
		...(unread === undefined ? {} : { unread }),
	})
	if (answer.status === 'written') return answer
	if (answer.status === 'unread')
		return { status: 'unread', message: 'the comment has parts that were not read, which writing it would lose' }
	if (answer.status === 'invalid-version')
		return { status: 'invalid-version', message: `\`${version}\` is not a version` }
	const one = named.get(answer.key) ?? { key: answer.key }
	return { status: 'invalid-value', ...one, message: `the value of \`${answer.key}\` would not read back as given` }
}

/**
 * `annotateInstructionId` for a tool's key: sets it on a declaration to `items`, or removes it when there are none. The
 * tool gives its id and the key, apart, and the key joins the block's `ail` comment.
 */
export function annotateInstructionToolKey(
	text: string,
	path: string,
	address: string,
	tool: string,
	key: string,
	items: readonly string[],
): InstructionToolAnnotate {
	const refused = refuseTool(tool) ?? refuseKey(key, tool)
	if (refused) return refused
	return annotateInstructionId(text, path, address, `${tool}.${key}`, items) as InstructionToolAnnotate
}
