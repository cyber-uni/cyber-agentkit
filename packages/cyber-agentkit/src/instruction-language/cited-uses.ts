import { metadataItems } from './front-matter.js'
import { isIdentifier } from './identifier.js'
import type { InstructionEdge } from './instruction-model.js'
import { readInstructionLayout } from './parse-instruction-file.js'
import { type DependsPlace, type InstructionTreeNode, parseInstructionTree } from './parse-instruction-tree.js'
import { targetMembers } from './parse-target.js'
import { normalizePath } from './resolve-edges.js'
import { isUrlKey, namedBy } from './short-keys.js'

/**
 * An item of a cited key: AIL's own `from`, or a key the caller names. It is read as a `depends` target is, so that a
 * change can follow the id it names, and it is never a dependency: no model holds it as an edge.
 */
export type InstructionCitation = {
	edge: InstructionEdge
	/** The key it was found in. */
	key: string
	/** Its text as written, such as `spec.md#R4`, or `R4` for a bare item. */
	written: string
	place: DependsPlace
}

/** A key's items as they are written in one place, and what holds them. */
type Held = {
	key: string
	items: { text: string; start: number; end: number }[]
	line: number
	section?: number
	entry?: number
}

/**
 * Every item of a cited key in a file that opts in: `from` and each key of `cites` in the annotation comments the model
 * places, and each key of `cites` in `metadata`. `source` has `\n` line breaks and no byte order mark.
 */
export function citationsOf(source: string, path: string, cites: readonly string[]): InstructionCitation[] {
	// `from` is the language's own; `depends` is an edge already.
	const keys = new Set(['from', ...cites].filter((key) => key !== 'depends'))
	if (![...keys].some((key) => source.includes(key))) return []
	const tree = parseInstructionTree(source, path)
	if (tree === undefined) return []
	const shortKeys = new Map(
		tree.model.declarations?.flatMap((one) => (one.key === undefined ? [] : [[one.key, one] as const])),
	)
	const filePath = normalizePath(path)
	const held: Held[] = [
		...inFrontMatter(
			source,
			[...new Set(cites)].filter((key) => key !== 'depends'),
		),
		...inComments(source, path, tree.root, keys),
	]
	return held.flatMap(({ key, items, line, section, entry }) => {
		const list = items.map(({ start }) => start)
		return items.flatMap((item) => {
			const members = targetMembers(item.text, (name) => isUrlKey(name, shortKeys))
			const parts = [...new Set(members.map((member) => item.start + member.start))]
			return members.flatMap((member): InstructionCitation[] => {
				// An item with no `#` names an id of its own file when it is a bare Identifier that is no short key.
				const bare = member.written === 'target' && !member.target.includes('#')
				if (bare && (!isIdentifier(member.target) || shortKeys.has(member.target))) return []
				const named = namedBy(bare ? `#${member.target}` : member.target, filePath, shortKeys)
				const start = item.start + member.start
				const end = item.start + member.end
				return [
					{
						key,
						written: source.slice(start, end),
						edge: {
							// Only `key` of the use says it is a cited item; it is no mention.
							kind: 'edge',
							...named,
							target: member.target,
							line,
							...(section === undefined ? {} : { section }),
							...(entry === undefined ? {} : { entry }),
						},
						place: {
							written: member.written,
							start,
							end,
							item: { start: item.start, end: item.end, parts },
							list,
						},
					},
				]
			})
		})
	})
}

function inFrontMatter(source: string, keys: readonly string[]): Held[] {
	return keys.flatMap((key) => {
		const items = metadataItems(source, key)
		const [first] = items
		if (first === undefined) return []
		const line = source.slice(0, first.start).split('\n').length
		return [{ key, items, line }]
	})
}

function inComments(source: string, path: string, root: InstructionTreeNode, keys: ReadonlySet<string>): Held[] {
	const layout = readInstructionLayout(source, path)?.layout
	const collect = (node: InstructionTreeNode): InstructionTreeNode[] => [node, ...node.children.flatMap(collect)]
	return collect(root).flatMap((node) => {
		if (node.kind !== 'html' || node.ail?.annotation === undefined) return []
		const target = layout?.comments.find((comment) => comment.start + 1 === node.range.startLine)?.target
		if (target === undefined) return []
		const at = {
			...(target.kind === 'section' ? { section: target.section } : {}),
			...(target.kind === 'entry' ? { entry: target.entry } : {}),
		}
		return node.ail.annotation.keys
			.filter(({ key }) => keys.has(key))
			.map(({ key, items, ranges }) => ({
				key,
				items: items.flatMap((text, index) => {
					const range = ranges[index]
					return range === undefined ? [] : [{ text, start: range.start, end: range.end }]
				}),
				line: node.range.startLine,
				...at,
			}))
	})
}
