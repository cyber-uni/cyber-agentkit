import { fromMarkdown } from 'mdast-util-from-markdown'
import { parseTarget, targetMembers } from './parse-target.js'

/** One target a mention names, and the offsets of its own text: the target, one address of a group, or a range. */
export type ReadMention = { target: string; group?: string; start: number; end: number }

/** A link or a link definition whose label reads as a mention, such as `[#R4](note)`: Markdown takes it over. */
export type HiddenMention = { text: string; start: number }

type MdNode = {
	type: string
	url?: string
	children?: MdNode[]
	position?: { start: { offset: number }; end: { offset: number } }
}

/** A `[target]` with a `#` in it. The target is checked after this. */
const bracketed = /\[([^[\]]*#[^[\]]*)\]/g
/** What Markdown gives another meaning, so text inside is no mention. */
const opaque = new Set(['inlineCode', 'link', 'linkReference', 'image', 'imageReference', 'html'])

/**
 * Reads the mentions in the paragraphs of `source` from `from` to `to`: a target with an address in square brackets,
 * such as `[#R4]` or `[spec.md#{R1, R4}]`. A paragraph of a list item, of a quote, and of a table row counts; a heading,
 * code, a comment, and a link do not.
 */
export function readMentions(
	source: string,
	from: number,
	to: number,
): { mentions: ReadMention[]; hidden: HiddenMention[] } {
	const body = source.slice(from, to)
	const mentions: ReadMention[] = []
	const hidden: HiddenMention[] = []
	// Most files mention nothing, and reading Markdown costs far more than this look.
	if (body.search(bracketed) < 0) return { mentions, hidden }
	const visit = (node: MdNode) => {
		const start = node.position?.start.offset ?? 0
		const end = node.position?.end.offset ?? 0
		if (node.type === 'definition' || node.type === 'link') {
			const label = /^\[([^[\]]*#[^[\]]*)\]/.exec(body.slice(start, end))
			// A real link target has one of these; `note` in `[#R4](note)` is a word of the sentence.
			if (label && !/[./#:]/.test(node.url ?? '') && membersOf(label[1] as string).length > 0)
				hidden.push({ text: label[0], start: from + start })
		}
		if (node.type === 'paragraph') {
			const text = withoutOpaque(node, body.slice(start, end), start)
			for (const match of text.matchAll(bracketed)) {
				if (/(^|[^\\])(\\\\)*\\$/.test(text.slice(0, match.index))) continue
				const item = match[1] as string
				const at = from + start + match.index + 1
				for (const { target, written, ...span } of membersOf(item))
					mentions.push({
						target,
						...(written === 'target' ? {} : { group: item }),
						start: at + span.start,
						end: at + span.end,
					})
			}
		}
		for (const child of node.children ?? []) visit(child)
	}
	visit(fromMarkdown(body) as MdNode)
	return { mentions, hidden }
}

/** The targets a bracketed text names; none when any of them is no address, so the text is plain text. */
function membersOf(item: string) {
	const members = targetMembers(item)
	const named = members.every(({ target }) => {
		const parsed = parseTarget(target)
		return parsed.kind !== 'url' && !parsed.invalid && parsed.address !== undefined && !/\s/.test(target)
	})
	return named ? members : []
}

/** The text of a paragraph with every opaque node in it blanked, its length kept. */
function withoutOpaque(node: MdNode, text: string, offset: number): string {
	return (node.children ?? []).reduce((next, child) => {
		if (!opaque.has(child.type)) return withoutOpaque(child, next, offset)
		const start = (child.position?.start.offset ?? 0) - offset
		const end = (child.position?.end.offset ?? 0) - offset
		return `${next.slice(0, start)}${' '.repeat(end - start)}${next.slice(end)}`
	}, text)
}
