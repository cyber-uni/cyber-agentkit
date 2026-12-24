import { fromMarkdown, type Options } from 'mdast-util-from-markdown'
import { type BodyComment, readComment } from './heading-annotation-run.js'
import { boldIdentifierPattern } from './identifier.js'

/** A node of the Markdown parse. Its offsets and 1-based lines count from the start of the text parsed. */
export type MdNode = {
	type: string
	value?: string
	url?: string
	children?: MdNode[]
	position?: { start: { offset: number; line: number }; end: { offset: number; line: number } }
}

type MarkdownExtension = NonNullable<Options['extensions']>[number]
type DocumentConstruct = {
	tokenize: (
		this: {
			interrupt?: boolean
			events: [string, { type: string; _tokenizer?: { currentConstruct?: { name?: string } } }][]
		},
		effects: unknown,
		ok: unknown,
		nok: unknown,
	) => unknown
}

/**
 * Lets any list follow an indented code block. The parser keeps the block open over the blank lines after it, and so
 * takes the list for one that interrupts a paragraph, which CommonMark allows only from `1` and with text. This looks
 * first at each line that could start a list, clears that mark after indented code, and leaves the line to the parser.
 */
const listAfterCode: DocumentConstruct = {
	tokenize(_effects, _ok, nok) {
		let at = this.events.length - 1
		while (at >= 0 && !this.events[at]?.[1]._tokenizer) at--
		if (this.events[at]?.[1]._tokenizer?.currentConstruct?.name === 'codeIndented') this.interrupt = false
		return nok
	},
}
const listStarts = [...'*+-0123456789'].map((mark) => mark.charCodeAt(0))
const extensions = [
	{ document: Object.fromEntries(listStarts.map((code) => [code, listAfterCode])) } as unknown as MarkdownExtension,
]

let last: { body: string; root: MdNode } | undefined

/**
 * The CommonMark tree of a file's body, the one parse the model, the mentions, and the syntax tree read. The last tree is
 * kept, as those three mostly ask for the same body in turn; no reader changes it.
 */
export function readMarkdown(body: string): MdNode {
	if (last?.body !== body) last = { body, root: fromMarkdown(body, { extensions }) as MdNode }
	return last.root
}

/** `line` is the first line of the heading and `last` its last: a setext heading takes two or more. */
export type Heading = { line: number; last: number; level: number; text: string; plain: string }
/**
 * What a comment directly follows, and so describes (instruction-model R42): the heading `index` when only blank lines and
 * other comments stand between them, the paragraph that starts on line `line` (0-based), or the list item that starts on
 * `line` and holds the comment.
 */
export type Anchor = { kind: 'heading'; index: number } | { kind: 'paragraph' | 'list-item'; line: number }
/** A body comment, and `anchor`, what it describes, when it describes anything. */
export type Comment = BodyComment & { anchor?: Anchor }
/** A list item's bold leading label: the id it declares, and the line the item starts on (0-based). */
export type ItemLabel = { line: number; label: string }

/** What the instruction model reads of a file's Markdown, with every line a 0-based index into the file's lines. */
export type MarkdownBlocks = {
	headings: Heading[]
	comments: Comment[]
	/** The last line of each list item, by the line it starts on: its own text and what is nested in it. */
	itemEnds: Map<number, number>
	labels: ItemLabel[]
	/** The top-level paragraphs: each by the line it starts on, with its last line. */
	paragraphs: Map<number, number>
}

const atxPattern = /^ {0,3}#{1,6}(?:[ \t]+(.*?))??(?:[ \t]+#+)?[ \t]*$/
/** A list item's marker, with the indent before it and the space after it. */
export const listMarkerPattern = /^([ \t]*)([-*+]|\d{1,9}[.)])([ \t]+(?=\S)|[ \t]*$)/
const commentLine = /^[ \t]*<!--/
const tableDelimiter = /^ {0,3}\|?[ \t]*:?-+:?[ \t]*(?:\|[ \t]*:?-+:?[ \t]*)*\|?[ \t]*$/

/**
 * Reads the headings, the comments that stand on lines of their own, and the list items of the body that starts on line
 * `from` of `lines`. A heading counts at the top level only, and nothing in a quote does. A comment starts an HTML block, or
 * stands inside another tool's; the latter describes nothing.
 */
export function readBlocks(lines: string[], from: number): MarkdownBlocks {
	const headings: Heading[] = []
	const comments: Comment[] = []
	const itemEnds = new Map<number, number>()
	const labels: ItemLabel[] = []
	const paragraphs = new Map<number, number>()
	const startOf = (node: MdNode) => from + (node.position?.start.line ?? 1) - 1
	const endOf = (node: MdNode) => from + (node.position?.end.line ?? 1) - 1

	const addHtml = (node: MdNode, anchor: Anchor | undefined): boolean => {
		const start = startOf(node)
		const opens = commentLine.test(lines[start] as string)
		for (let line = start; line <= endOf(node); line++) {
			if (!commentLine.test(lines[line] as string)) continue
			const comment = readComment(lines, line)
			if (!comment) break
			comments.push({ ...comment, ...(opens && anchor ? { anchor } : {}) })
			line = comment.end
		}
		return opens
	}

	const visit = (parent: MdNode, item: number | undefined) => {
		// What the comment that comes next describes, and the line it must start on when a blank line would part them.
		let follows: { anchor: Anchor; next?: number } | undefined
		for (const node of parent.children ?? []) {
			const start = startOf(node)
			if (node.type === 'html') {
				const own = item === undefined ? undefined : ({ kind: 'list-item', line: item } as const)
				const near = follows?.next === undefined || follows.next === start ? follows?.anchor : undefined
				const anchor = own ?? near
				if (!addHtml(node, anchor) || near === undefined) follows = undefined
				else if (follows?.next !== undefined) follows = { anchor: near, next: endOf(node) + 1 }
				continue
			}
			follows = undefined
			// CommonMark has no tables: one right above a `---` line reads as a heading, and one alone as a paragraph (R58).
			const table = isTable(lines.slice(start, endOf(node) + (node.type === 'heading' ? 0 : 1)))
			if (node.type === 'heading' && item === undefined && !table) {
				headings.push(headingOf(node, lines.slice(start, endOf(node) + 1), start))
				follows = { anchor: { kind: 'heading', index: headings.length - 1 } }
			} else if (node.type === 'paragraph' && item === undefined && !table) {
				follows = { anchor: { kind: 'paragraph', line: start }, next: endOf(node) + 1 }
				paragraphs.set(start, endOf(node))
			} else if (node.type === 'list') {
				for (const one of node.children ?? []) {
					const line = startOf(one)
					itemEnds.set(line, endOf(one))
					const text = (lines[line] as string).replace(listMarkerPattern, '')
					const label = one.children?.[0]?.type === 'paragraph' ? boldIdentifierPattern.exec(text)?.[1] : undefined
					if (label !== undefined) labels.push({ line, label })
					visit(one, line)
				}
			}
		}
	}
	visit(readMarkdown(lines.slice(from).join('\n')), undefined)
	return { headings, comments, itemEnds, labels, paragraphs }
}

/** A heading with its text as written, without the marks around it. */
function headingOf(node: MdNode, written: string[], line: number): Heading {
	const level = (node as { depth?: number }).depth ?? 1
	const atx = written.length === 1 ? atxPattern.exec(written[0] as string) : undefined
	const text = atx
		? (atx[1] ?? '').trim()
		: written
				.slice(0, -1)
				.map((part) => part.trim())
				.join(' ')
	return { line, last: line + written.length - 1, level, text, plain: plainText(node) }
}

/** The text a node shows once rendered: its words and code, without marks or comments. */
function plainText(node: MdNode): string {
	if (node.type === 'text' || node.type === 'inlineCode') return node.value ?? ''
	if (node.type === 'html') return ''
	return (node.children ?? []).map(plainText).join('')
}

/** Whether a paragraph holds the delimiter row of a GFM table: a row of dashes under its header, both with a `|`. */
function isTable(written: string[]): boolean {
	return written.some(
		(line, index) =>
			index > 0 && line.includes('|') && (written[index - 1] as string).includes('|') && tableDelimiter.test(line),
	)
}

/** The links written as `[text](target)` in the body that starts on line `from`, with the 0-based line each starts on. */
export function readLinks(lines: string[], from: number): { line: number; url: string }[] {
	const linksOf = (node: MdNode): { line: number; url: string }[] => [
		...(node.type === 'link' ? [{ line: from + (node.position?.start.line ?? 1) - 1, url: node.url ?? '' }] : []),
		...(node.children ?? []).flatMap(linksOf),
	]
	return linksOf(readMarkdown(lines.slice(from).join('\n')))
}

/** The column the text of the list item starting with `line` begins at, where its own annotation line is indented to. */
export function itemColumn(line: string): number {
	const marker = listMarkerPattern.exec(line)
	if (!marker) return 0
	const [written, indent = '', mark = ''] = marker
	const at = columnAfter(`${indent}${mark}`)
	const gap = columnAfter(written) - at
	return at + (gap >= 1 && gap <= 4 ? gap : 1)
}

/** The column after a text, where a tab goes to the next multiple of four, as CommonMark counts it. */
function columnAfter(text: string): number {
	return [...text].reduce((column, char) => (char === '\t' ? column + 4 - (column % 4) : column + 1), 0)
}
