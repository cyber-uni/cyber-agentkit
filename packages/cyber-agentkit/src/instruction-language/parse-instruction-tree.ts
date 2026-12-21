import { fromMarkdown } from 'mdast-util-from-markdown'
import { parseAnnotation } from './annotations.js'
import { frontMatterBlock } from './front-matter.js'
import { boldIdentifierPattern } from './identifier.js'
import type { InstructionModel, InstructionRange } from './instruction-model.js'
import { parseInstructionFile } from './parse-instruction-file.js'

/** The AIL overlay on a Markdown node (instruction-syntax-tree R3). */
export type InstructionTreeAil = {
	annotation?: { keys: { key: string; items: string[] }[]; malformed?: string[] }
	identifier?: string
	/** Source range of the bold label `**id**` (instruction-syntax-tree R1, R3). */
	identifierRange?: InstructionRange
	section?: number
	entry?: number
	edges?: number[]
}

/** One node of an opted-in file's syntax tree (instruction-syntax-tree K1, R1). */
export type InstructionTreeNode = {
	kind: string
	range: InstructionRange
	children: InstructionTreeNode[]
	ail?: InstructionTreeAil
}

/** The syntax tree of an opted-in file, with the current model beside it (instruction-syntax-tree R6). */
export type InstructionTree = {
	path: string
	root: InstructionTreeNode
	model: InstructionModel
}

type MdNode = {
	type: string
	value?: string
	children?: MdNode[]
	position?: { start: { offset: number; line: number }; end: { offset: number; line: number } }
}

/**
 * Reads an opted-in instruction file into a syntax tree of its Markdown nodes, each with its source range, and overlays
 * the AIL nodes the current model already knows (instruction-syntax-tree R1 to R6). Answers `undefined` when the file
 * does not opt in.
 */
export function parseInstructionTree(
	text: string,
	path: string,
	given?: Record<string, unknown>,
): InstructionTree | undefined {
	const model = parseInstructionFile(text, path, given)
	if (model === undefined) return undefined
	const source = text.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n')
	const bodyStart = bodyOffset(source)
	const body = source.slice(bodyStart)
	const md = fromMarkdown(body) as MdNode
	const root = convert(md, source, bodyStart)
	overlay(root, model)
	return { path, root, model }
}

/** The character offset where the body starts: after a front matter block, or 0. */
function bodyOffset(source: string): number {
	const block = frontMatterBlock(source)
	if (block === undefined) return 0
	const lines = source.split('\n')
	let at = 0
	for (let i = 0; i < block.lines; i++) at += (lines[i]?.length ?? 0) + 1
	return Math.min(at, source.length)
}

function convert(node: MdNode, source: string, bodyStart: number): InstructionTreeNode {
	const range = rangeOf(node, source, bodyStart)
	// A fenced code block is one node: its contents are not Markdown or AIL (instruction-syntax-tree R5).
	const children = node.type === 'code' ? [] : (node.children ?? []).map((child) => convert(child, source, bodyStart))
	const converted: InstructionTreeNode = { kind: node.type, range, children }
	const ail = ailOf(node, children)
	if (ail !== undefined) converted.ail = ail
	return converted
}

function rangeOf(node: MdNode, source: string, bodyStart: number): InstructionRange {
	const start = bodyStart + (node.position?.start.offset ?? 0)
	const end = bodyStart + (node.position?.end.offset ?? source.length - bodyStart)
	return {
		start,
		end,
		startLine: lineOf(source, start),
		endLine: lineOf(source, Math.max(start, end - (end > start ? 1 : 0))),
	}
}

function lineOf(source: string, offset: number): number {
	let line = 1
	const limit = Math.min(offset, source.length)
	for (let i = 0; i < limit; i++) if (source[i] === '\n') line++
	return line
}

function ailOf(node: MdNode, children: InstructionTreeNode[]): InstructionTreeAil | undefined {
	const ail: InstructionTreeAil = {}
	if (node.type === 'html' && node.value !== undefined) {
		const annotation = parseAnnotation(node.value)
		if (annotation !== undefined)
			ail.annotation = {
				keys: annotation.keys,
				...(annotation.malformed === undefined ? {} : { malformed: annotation.malformed }),
			}
	}
	if (node.type === 'heading' || node.type === 'listItem') {
		const identifier = identifierOf(node, children)
		if (identifier !== undefined) {
			ail.identifier = identifier.id
			ail.identifierRange = identifier.range
		}
	}
	return Object.keys(ail).length === 0 ? undefined : ail
}

function identifierOf(
	node: MdNode,
	children: InstructionTreeNode[],
): { id: string; range: InstructionRange } | undefined {
	const phrasing = node.type === 'listItem' ? children.find((child) => child.kind === 'paragraph') : undefined
	const host = node.type === 'heading' ? node : phrasing === undefined ? undefined : firstParagraph(node)
	const hostChildren = node.type === 'heading' ? children : phrasing?.children
	if (host === undefined || hostChildren === undefined) return undefined
	const strong = host.children?.[0]
	const strongNode = hostChildren[0]
	if (strong?.type !== 'strong' || strongNode?.kind !== 'strong') return undefined
	const label = strong.children?.map((child) => child.value ?? '').join('') ?? ''
	const rest = (host.children ?? [])
		.slice(1)
		.map((child) => child.value ?? '')
		.join('')
	const written = `**${label}**${rest}`
	const id = boldIdentifierPattern.exec(written)?.[1]
	return id === undefined ? undefined : { id, range: strongNode.range }
}

function firstParagraph(node: MdNode): MdNode | undefined {
	return node.children?.find((child) => child.type === 'paragraph')
}

function overlay(node: InstructionTreeNode, model: InstructionModel): void {
	if (node.kind === 'heading') {
		const section = model.sections.findIndex((one) => one.range.startLine === node.range.startLine)
		if (section >= 0) {
			node.ail = { ...node.ail, section }
			const edges = model.edges.flatMap((edge, index) =>
				edge.section === section && edge.entry === undefined ? [index] : [],
			)
			if (edges.length > 0) node.ail.edges = edges
		}
	}
	if (node.kind === 'listItem' || node.kind === 'paragraph') {
		const entry = model.entries?.findIndex((one) => one.line === node.range.startLine) ?? -1
		if (entry >= 0) {
			node.ail = { ...node.ail, entry }
			const edges = model.edges.flatMap((edge, index) => (edge.entry === entry ? [index] : []))
			if (edges.length > 0) node.ail = { ...node.ail, edges: [...(node.ail.edges ?? []), ...edges] }
		}
	}
	for (const child of node.children) overlay(child, model)
}
