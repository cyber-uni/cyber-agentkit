// Rename an id: its declaration and everything that names it, across the workspace, or nothing at all.
import { basename, dirname, relative, resolve, sep } from 'node:path'
import { referencePlace } from 'cyber-agentkit'
import {
	isIdentifier,
	parseInstructionFile,
	renameInstructionIdAcross,
	traceInstructionIdAcross,
} from 'cyber-agentkit/instruction-language'
import type { TextDocumentEdit, WorkspaceEdit } from 'vscode-languageserver'
import type { DeclaredId, TextRange } from './ail-file.js'
import type { AilIndex } from './ail-index.js'
import { idAt } from './navigation.js'
import type { Position } from './source-text.js'
import { textEdits } from './text-edits.js'

/** A document the editor has open, by the name the index knows its file by. */
export type OpenDocument = { uri: string; version: number; text: string }

/** What renaming reads beside the index. */
export type RenameFiles = {
	/** The documents open now. */
	open: () => ReadonlyMap<string, OpenDocument>
	textOf: (file: string) => Promise<string | undefined>
	nameOf: (path: string) => string
	uriOf: (file: string) => string
	/** The workspace folders, to name a file in a message as the user knows it. */
	folders: readonly string[]
	/** Whether the editor takes an edit for a version of a document. */
	versions: boolean
}

/** Why nothing is renamed, in words for the user. */
export type Refused = { refused: string }

/** The edit, and the places that name the id and are left as written, in words for the user. */
export type Renamed = { edit: WorkspaceEdit; left: string[]; resealed: string[] }

/** The id a rename at a position is of: its file, and the words that stand for it there. */
type Target = { file: string; id: DeclaredId; range: TextRange }

/** What can be renamed at a position, and the text an editor offers to change; `null` where there is no id. */
export function renameRange(
	index: AilIndex,
	path: string,
	at: Position,
): { range: TextRange; placeholder: string } | Refused | null {
	const target = targetAt(index, path, at)
	if (target === null || 'refused' in target) return target
	const { id, range } = target
	// A heading with no id of its own is renamed by its words, whatever short form of them is written here.
	return { range, placeholder: id.form === 'anchor' ? id.text : id.id }
}

function targetAt(index: AilIndex, path: string, at: Position): Target | Refused | null {
	const { declared, citations } = idAt(index, path, at)
	if (declared) return { file: path, id: declared, range: declared.position }
	const [cited] = citations
	if (!cited) return null
	const { names, address, target } = cited
	if (!address)
		return {
			refused: `\`${target}\` is not spelled out here, as in a range, so rename it where it is declared or at another place that names it.`,
		}
	const id = index.find(names.file, names.address)
	if (!id) return { refused: `\`${target}\` names no id, or more than one.` }
	// Each part of an address such as `F1/R4` is an id, and the one under the cursor is meant.
	const parts = names.address.split('/')
	let end = address.end.character
	let idPath = id.idPath
	for (let part = parts.length - 1; part > 0; part--) {
		const start = end - (parts[part] as string).length
		if (at.character >= start) break
		end = start - 1
		idPath = idPath.slice(0, idPath.lastIndexOf('/'))
	}
	const meant = index.idsIn(names.file)?.find((one) => one.idPath === idPath)
	if (!meant) return { refused: `\`${target}\` names no id, or more than one.` }
	const written = names.address.slice(0, end - address.start.character)
	const start = end - written.slice(written.lastIndexOf('/') + 1).replace(/^.*:/, '').length
	return {
		file: names.file,
		id: meant,
		range: { start: { ...address.start, character: start }, end: { ...address.end, character: end } },
	}
}

/**
 * Renames the id at a position by the library's own rules, those of `instruction rename`. It answers every edit, or why
 * there is none, and changes nothing itself. Answers `null` where there is no id.
 */
export async function rename(
	index: AilIndex,
	path: string,
	at: Position,
	nextId: string,
	files: RenameFiles,
): Promise<Renamed | Refused | null> {
	const target = targetAt(index, path, at)
	if (target === null || 'refused' in target) return target
	const { file, id } = target
	const held = new Set([file, ...index.files()])
	const onDisk = new Map<string, string>()
	for (const one of held) {
		if (files.open().has(one)) continue
		const text = await files.textOf(one)
		if (text !== undefined) onDisk.set(one, text)
	}
	// Nothing waits from here on, so the edits are for the text and the versions the editor holds now.
	const open = files.open()
	const textOf = (one: string) => open.get(one)?.text ?? onDisk.get(one)
	const shown = (one: string) => shownPath(one, files.folders)
	const text = textOf(file)
	if (text === undefined) return { refused: `${shown(file)} cannot be read.` }
	if (nextId === (id.form === 'anchor' ? id.text : id.id)) return { edit: {}, left: [], resealed: [] }
	const all = [...held].flatMap((one) => {
		const other = one === file ? undefined : textOf(one)
		return other === undefined ? [] : [{ path: one, text: other }]
	})
	// The library reads each file it is given more than once, so it gets only the ones that can name this one: those the
	// index says do, those that write its name, as `from` can, and the contributions that can be laid over it.
	const citing = new Set(index.filesCiting(file))
	const isReference = referencePlace(file) !== undefined
	const others = all.filter(
		(one) =>
			citing.has(one.path) ||
			one.text.includes(basename(file)) ||
			(isReference && referencePlace(one.path) !== undefined),
	)

	const renamed = renameInstructionIdAcross(text, file, id.idPath, nextId, others, files.nameOf, [], referencePlace)
	switch (renamed.status) {
		case 'rewritten':
			break
		case 'duplicate-id':
			return { refused: `${nextId} is already declared in ${shown(file)}.` }
		case 'invalid-id':
			return { refused: `\`${nextId}\` cannot be the new name: ${wanted(id, nextId)}.` }
		case 'unlocated-edge':
		case 'broken-edge': {
			const where = `${shown(renamed.path)}${lineOf(index, renamed.path, renamed.target)}`
			const key = renamed.key === undefined ? '' : ` in \`${renamed.key}\``
			return {
				refused:
					renamed.status === 'unlocated-edge'
						? `${where} names \`${renamed.target}\`${key} without spelling it out, as in a range, so it cannot follow. Write it out first.`
						: `\`${renamed.target}\`${key} in ${where} would no longer name the same id.`,
			}
		}
		case 'ambiguous':
			return { refused: `More than one id would have the same name: ${renamed.paths.join(', ')}.` }
		case 'broken-override':
			return { refused: `${shown(renamed.path)} is laid over ${shown(file)} and cannot follow.` }
		case 'repeated-declaration':
			return { refused: `${shown(renamed.path)}:${renamed.line}: ${renamed.message}.` }
		default:
			return { refused: `${shown(file)} no longer declares ${id.id}.` }
	}

	const changed = [{ path: file, text: renamed.text }, ...renamed.others]
	const edits = changed.flatMap((one) => {
		const found = textEdits(textOf(one.path) as string, one.text)
		const document = open.get(one.path)
		const uri = document?.uri ?? files.uriOf(one.path)
		return found.length === 0 ? [] : [{ uri, version: document?.version ?? null, edits: found }]
	})
	return {
		edit: files.versions
			? {
					documentChanges: edits.map(
						({ uri, version, edits }): TextDocumentEdit => ({ textDocument: { uri, version }, edits }),
					),
				}
			: { changes: Object.fromEntries(edits.map(({ uri, edits }) => [uri, edits])) },
		left: [
			...leftInToolKeys({ path: file, text }, id, others, files),
			...leftInLinks(file, id, [{ path: file, text }, ...others], files),
			...leftInReferences(index, file, id, [{ path: file, text }, ...all]),
		].map(({ path, line, by }) => `${by} in ${shown(path)}:${line}`),
		resealed: (renamed.resealed ?? []).map(({ path, address }) => `${address} in ${shown(path)}`),
	}
}

type Left = { path: string; line: number; by: string }

/** The places where a tool's own key, such as `sdd.from`, names the id. Only the tool knows what it means, so it stays. */
function leftInToolKeys(
	home: { path: string; text: string },
	{ idPath }: DeclaredId,
	others: readonly { path: string; text: string }[],
	{ nameOf }: RenameFiles,
): Left[] {
	const keys = new Set([home, ...others].flatMap(({ text }) => toolKeys(text)))
	if (keys.size === 0) return []
	const traced = traceInstructionIdAcross(home.text, home.path, idPath, others, nameOf, [...keys], referencePlace)
	return (traced.status === 'found' ? traced.dependents : []).flatMap(({ key, file, line }) =>
		key === undefined || !keys.has(key) ? [] : [{ path: file ?? home.path, line, by: `\`${key}\`` }],
	)
}

/** The ordinary Markdown links to a heading, whose anchor comes from its words. The language does not read them, so they stay. */
function leftInLinks(
	home: string,
	id: DeclaredId,
	files: readonly { path: string; text: string }[],
	{ nameOf }: RenameFiles,
): Left[] {
	if (id.kind !== 'section') return []
	const anchor = id.text
		.toLowerCase()
		.replace(/[^\p{L}\p{M}\p{N}\p{Pc}\- ]/gu, '')
		.replaceAll(' ', '-')
	return files.flatMap(({ path, text }) =>
		[...text.matchAll(/\]\(<?([^()<>#\s]*)#([^()<>\s]+)>?(?:\s[^()]*)?\)/g)].flatMap((link) => {
			const [, to = '', fragment] = link
			if (fragment !== anchor || (to === '' ? path : nameOf(resolve(dirname(path), to))) !== home) return []
			const line = text.slice(0, link.index).split(/\r\n|\r|\n/).length
			return [{ path, line, by: `the link \`${to}#${fragment}\`` }]
		}),
	)
}

/** The `ref:` targets that name the id where the file is a reference. They name the reference and not the file, so they stay. */
function leftInReferences(
	index: AilIndex,
	home: string,
	{ idPath }: DeclaredId,
	files: readonly { path: string; text: string }[],
): Left[] {
	const place = referencePlace(home)
	if (place === undefined) return []
	const names = new Set([place.name, ...(place.plugin === undefined ? [] : [`${place.plugin}/${place.name}`])])
	return files.flatMap(({ path, text }) => {
		if (!text.includes('ref:') || !text.includes(place.name)) return []
		const model = parseInstructionFile(text, path)
		return [...(model?.edges ?? []), ...(model?.mentions ?? [])].flatMap(
			({ reference, relation, id, target, line }) => {
				if (relation !== undefined || reference === undefined || !names.has(reference) || id === undefined) return []
				const named = index.find(home, id)?.idPath
				return named === idPath || named?.startsWith(`${idPath}/`) ? [{ path, line, by: `\`${target}\`` }] : []
			},
		)
	})
}

/** The keys in a text that look like a tool's, `<tool>.<key>`: in a comment, or on a line of front matter. */
function toolKeys(text: string): string[] {
	return [...text.matchAll(/(?:<!--[ \t]*ail[ \t\r\n]|;|^)\s*["']?([a-z][\w-]*(?:\.[\w-]+)+)["']?[ \t]*:/gim)].flatMap(
		([, key]) => (key === undefined || /^(?:ail|imports|implements)\./.test(key) ? [] : [key]),
	)
}

function wanted({ form }: DeclaredId, nextId: string): string {
	if (form === 'bold') return 'an id is one to three capital letters and a number, such as R9'
	if (form === 'plugin') return "the name of a plugin's section is letters, digits, `-`, and `_`"
	return isIdentifier(nextId)
		? 'that id cannot be written here'
		: 'it has to be the text of a heading, or an id such as F9 to put in front of it'
}

/** `:<line>` of the citation with that target, where the index has it. */
function lineOf(index: AilIndex, file: string, target: string): string {
	const found = index.citationsIn(file).find((one) => one.target === target)
	return found ? `:${found.range.start.line + 1}` : ''
}

function shownPath(file: string, folders: readonly string[]): string {
	const folder = folders.find((one) => file.startsWith(one + sep))
	return folder === undefined ? file : relative(folder, file).split(sep).join('/')
}
