import {
	type InstructionRange,
	type InstructionTreeNode,
	parseInstructionTree,
} from 'cyber-agentkit/instruction-language'
import { type Position, sourceText } from './source-text.js'
import { type Span, targetTokens } from './target-tokens.js'
import type { TokenType } from './token-types.js'

/** A token on one line, where the editor counts it. */
export type Token = Position & { length: number; type: TokenType; declaration?: true }

type Annotation = NonNullable<NonNullable<InstructionTreeNode['ail']>['annotation']>
type FrontMatter = NonNullable<NonNullable<InstructionTreeNode['ail']>['frontMatter']>

const declaring = ['imports', 'implements']

/**
 * The tokens of a file that opts in, in order, or `null` for one that does not: an editor takes one server's tokens for a
 * file, so an empty list would hide another's.
 */
export function semanticTokens(text: string, path: string): Token[] | null {
	const tree = parseInstructionTree(text, path)
	if (tree === undefined) return null
	const { source, positionAt } = sourceText(text)
	const spans: Span[] = []
	const add = (range: { start: number; end: number }, type: TokenType) =>
		spans.push({ start: range.start, end: range.end, type })
	const read = (range: InstructionRange) => source.slice(range.start, range.end)
	const target = (range: InstructionRange) => spans.push(...targetTokens(read(range), range.start))

	/** A dotted key, such as `ail.imports.ctl`: the name after `imports` or `implements` is the file's own short key. */
	const dottedKey = (range: InstructionRange) => {
		const parts = read(range).replace(/^["']|["']$/g, '')
		let at = range.start + read(range).indexOf(parts)
		let previous = ''
		for (const part of parts.split('.')) {
			add({ start: at, end: at + part.length }, declaring.includes(previous) ? 'variable' : 'property')
			at += part.length
			if (at < range.start + read(range).indexOf(parts) + parts.length) add({ start: at, end: ++at }, 'operator')
			previous = part
		}
	}

	const annotation = ({ tag, open, close, semicolons, version, keys, malformed }: Annotation) => {
		add(open, 'comment')
		add(tag.range, 'keyword')
		if (version) add(version.range, 'number')
		for (const mark of semicolons) add(mark, 'operator')
		for (const key of keys) {
			// A tool's key, such as `sdd.from`, is one name; `imports.<key>` holds the file's own short key.
			const declares = declaring.includes(key.names[0]?.text ?? '')
			if (declares) dottedKey(key.keyRange)
			else add(key.keyRange, 'property')
			add(key.colon, 'operator')
			for (const comma of key.commas) add(comma, 'operator')
			for (const range of key.ranges)
				if (key.key === 'depends' || declares) target(range)
				else
					for (const word of read(range).matchAll(/\S+/g))
						add({ start: range.start + word.index, end: range.start + word.index + word[0].length }, 'string')
		}
		for (const part of malformed ?? []) add(part.range, 'comment')
		add(close, 'comment')
	}

	const frontMatter = ({ versionKey, version, dependsKey, depends, declarations }: FrontMatter) => {
		if (versionKey) dottedKey(versionKey)
		if (version) {
			// The range takes in the quotes around the version.
			const number = /\d+(?:\.\d+)*/.exec(read(version.range))
			if (number) {
				const start = version.range.start + number.index
				add({ start, end: start + number[0].length }, 'number')
			}
		}
		if (dependsKey) dottedKey(dependsKey)
		for (const range of depends?.ranges ?? []) target(range)
		for (const declaration of declarations ?? []) {
			dottedKey(declaration.keyRange)
			const { value } = declaration
			if (!value) continue
			const at = read(value.range).indexOf(value.text)
			if (at >= 0) spans.push(...targetTokens(value.text, value.range.start + at))
		}
	}

	const visit = (node: InstructionTreeNode) => {
		const { ail } = node
		if (ail?.annotation) annotation(ail.annotation)
		if (ail?.frontMatter) frontMatter(ail.frontMatter)
		// The id between its `**` marks, which keep the color Markdown gives them.
		if (ail?.identifierParts)
			spans.push({
				start: ail.identifierParts.open.end,
				end: ail.identifierParts.close.start,
				type: 'type',
				declaration: true,
			})
		node.children.forEach(visit)
	}
	visit(tree.root)

	const { sections, entries = [], mentions = [] } = tree.model
	for (const { stateRange } of [...sections, ...entries]) if (stateRange) add(stateRange, 'enumMember')
	const groups = new Set<number>()
	for (const { group, range } of mentions) {
		// A member of a group, such as `#{R1, R4}`, has the range of its address alone, so the group is read whole.
		const at = group === undefined ? -1 : source.lastIndexOf(group, range.start)
		if (group === undefined || at < 0) target(range)
		else if (!groups.has(at)) {
			groups.add(at)
			spans.push(...targetTokens(group, at))
		}
	}

	const tokens: Token[] = []
	let end = 0
	for (const span of spans.sort((a, b) => a.start - b.start)) {
		if (span.start < end) continue
		end = span.end
		// A token stays on its line.
		let at = span.start
		for (const line of source.slice(span.start, span.end).split('\n')) {
			if (line.length > 0)
				tokens.push({
					...positionAt(at),
					length: line.length,
					type: span.type,
					...(span.declaration ? { declaration: true } : {}),
				})
			at += line.length + 1
		}
	}
	return tokens
}
