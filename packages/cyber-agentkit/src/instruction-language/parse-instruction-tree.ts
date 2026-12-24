import {
	annotationFrameSpans,
	annotationItemSpans,
	annotationMalformedSpans,
	annotationTagSpan,
	annotationVersionSpan,
	parseAnnotation,
	parseKey,
	parseVersion,
} from './annotations.js'
import { frontMatterAil, frontMatterBlock } from './front-matter.js'
import { type InstructionIdentifier, type InstructionLabelEnd, parseBoldIdentifier } from './identifier.js'
import type { InstructionModel, InstructionRange } from './instruction-model.js'
import { parseInstructionFile } from './parse-instruction-file.js'
import {
	type InstructionTarget,
	type InstructionTargetMember,
	type InstructionTargetOffsets,
	memberPartOffsets,
	parseTarget,
	targetMembers,
} from './parse-target.js'
import { type MdNode, readMarkdown } from './read-markdown.js'
import { isUrlKey } from './short-keys.js'

/** The AIL overlay on a Markdown node (instruction-syntax-tree R3). */
export type InstructionTreeAil = {
	annotation?: {
		/** The `ail` tag, and where that word sits. */
		tag: { text: string; range: InstructionRange }
		/** Source range of `<!--`. */
		open: InstructionRange
		/** Source range of `-->`. */
		close: InstructionRange
		/** The `;` separators between parts, in order. */
		semicolons: InstructionRange[]
		/** The bare version when this comment carries one, and where that token sits. */
		version?: { text: string; range: InstructionRange; segments: string[] }
		keys: {
			key: string
			/** Source range of the key token, such as `depends`. */
			keyRange: InstructionRange
			/** Source range of the `:` after the key. */
			colon: InstructionRange
			/** The one or two `name` parts of the key, each with its source range. */
			names: { text: string; range: InstructionRange }[]
			items: string[]
			ranges: InstructionRange[]
			/** The `,` separators between items, in order. */
			commas: InstructionRange[]
			/** What the `depends` items name, in order: one for a plain item, one for each id of a group. */
			targets?: InstructionTreeTarget[]
		}[]
		malformed?: { text: string; range: InstructionRange }[]
	}
	identifier?: string
	/** The Identifier split into the grammar's letters, number, and dotted numbers. */
	parsedIdentifier?: InstructionIdentifier
	/** Source range of the bold label `**id**` (instruction-syntax-tree R1, R3). */
	identifierRange?: InstructionRange
	/** The `**` marks and each grammar part of the Identifier inside them. */
	identifierParts?: {
		open: InstructionRange
		letters: InstructionRange
		number: InstructionRange
		dots: InstructionRange[]
		segments: InstructionRange[]
		close: InstructionRange
	}
	/** The label-end that closed the declaration. A character also keeps its source range. */
	labelEnd?: InstructionLabelEnd & { range?: InstructionRange }
	section?: number
	entry?: number
	edges?: number[]
	/** On the innermost paragraph that holds them: the indexes in the model's `mentions`. */
	mentions?: number[]
	/** The front-matter opt-in, when the file declares the version there rather than in a comment. */
	frontMatter?: {
		versionKey?: InstructionRange
		version?: { text: string; range: InstructionRange; segments?: string[] }
		dependsKey?: InstructionRange
		depends?: {
			items: string[]
			ranges: InstructionRange[]
			targets: InstructionTreeTarget[]
		}
		/** The `ail.imports.<key>` and `ail.implements.<key>` declarations, as written, each with the range of its key and value. */
		declarations?: { key: string; keyRange: InstructionRange; value?: { text: string; range: InstructionRange } }[]
	}
}

/** One target a `depends` item names. */
export type InstructionTreeTarget = {
	/** The index of the item in `items`. */
	item: number
	/** The target, whole: for the `R2` of `a.md#{R1, R2}`, `a.md#R2`. */
	target: string
	/** What it names; for a target written with a short key, what that key stands for with the address. */
	parsed: InstructionTarget
	/** The target the short key it is written with stands for, with its address; for a URL, the URL as declared. Absent when it is written with none. */
	standsFor?: string
	/** The part of a page it names through a short key for a URL, which is kept beside the URL. */
	address?: string
	/** Where it is written: the item, or, in a group, its address or the range that takes it in. */
	range: InstructionRange
	/** The grammar parts written there; none for one a range takes in. */
	parts: InstructionTargetParts
}

/** Source ranges of one target's grammar parts. Arrays are empty when that part is absent. */
type InstructionTargetParts = {
	prefix?: InstructionRange
	name?: InstructionRange
	hash?: InstructionRange
	address?: InstructionRange
	namespace?: InstructionRange
	namespaceColon?: InstructionRange
	names: InstructionRange[]
	slashes: InstructionRange[]
	id?: InstructionRange
	idDots: InstructionRange[]
	idSegments: InstructionRange[]
}

/** One node of an opted-in file's syntax tree (instruction-syntax-tree K1, R1). */
export type InstructionTreeNode = {
	kind: string
	range: InstructionRange
	children: InstructionTreeNode[]
	ail?: InstructionTreeAil
}

/** The syntax tree of an opted-in file, with the model read from the same Markdown parse beside it (instruction-syntax-tree R6). */
export type InstructionTree = {
	path: string
	root: InstructionTreeNode
	model: InstructionModel
}

/**
 * Reads an opted-in instruction file into a syntax tree of its Markdown nodes, each with its source range, and overlays
 * the AIL nodes the model knows (instruction-syntax-tree R1 to R6). Answers `undefined` when the file
 * does not opt in, and for one whose front matter writes a declaration of a short key twice, which cannot be read;
 * `checkInstructionFile` tells the two apart.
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
	const md = readMarkdown(body)
	const keys = new Map(model.declarations?.flatMap((one) => (one.key === undefined ? [] : [[one.key, one]])))
	const targetsOf: TargetsOf = (index, item, base) => treeTargets(index, item, base, (name) => isUrlKey(name, keys))
	const root = convert(md, source, bodyStart, targetsOf)
	overlay(root, model)
	const fileEdges = model.edges.flatMap((edge, index) =>
		edge.section === undefined && edge.entry === undefined ? [index] : [],
	)
	if (fileEdges.length > 0) root.ail = { ...root.ail, edges: [...(root.ail?.edges ?? []), ...fileEdges] }
	if (model.optIn === 'frontmatter') {
		const declared = frontMatterAil(source)
		if (declared !== undefined) root.ail = { ...root.ail, frontMatter: frontMatterOf(source, declared, targetsOf) }
	}
	readShortKeys(root, model)
	return { path, root, model }
}

/** Gives each target written with a short key what the key stands for in the file (instruction-model/imports R19). */
function readShortKeys(root: InstructionTreeNode, model: InstructionModel): void {
	const uses = new Map(model.edges.flatMap((edge) => (edge.standsFor === undefined ? [] : [[edge.target, edge]])))
	if (uses.size === 0) return
	const targets = [
		...collect(root).flatMap((node) => node.ail?.annotation?.keys ?? []),
		...(root.ail?.frontMatter?.depends ? [root.ail.frontMatter.depends] : []),
	].flatMap((key) => key.targets ?? [])
	for (const target of targets) {
		const use = uses.get(target.target)
		if (use?.standsFor === undefined) continue
		target.parsed = use.parsed
		target.standsFor = use.standsFor
		if (use.address !== undefined) target.address = use.address
	}
}

function frontMatterOf(
	source: string,
	declared: NonNullable<ReturnType<typeof frontMatterAil>>,
	targetsOf: TargetsOf,
): NonNullable<InstructionTreeAil['frontMatter']> {
	const span = (start: number, end: number): InstructionRange => ({
		start,
		end,
		startLine: lineOf(source, start),
		endLine: lineOf(source, Math.max(start, end - (end > start ? 1 : 0))),
	})
	const parsed = declared.version === undefined ? undefined : parseVersion(declared.version.plain)
	const depends = declared.depends.map((item) => ({ ...item, range: span(item.start, item.end) }))
	return {
		...(declared.versionKey === undefined
			? {}
			: { versionKey: span(declared.versionKey.start, declared.versionKey.end) }),
		...(declared.version === undefined
			? {}
			: {
					version: {
						text: declared.version.text,
						range: span(declared.version.start, declared.version.end),
						...(parsed === undefined ? {} : { segments: parsed.segments }),
					},
				}),
		...(declared.dependsKey === undefined
			? {}
			: { dependsKey: span(declared.dependsKey.start, declared.dependsKey.end) }),
		...(depends.length === 0
			? {}
			: {
					depends: {
						items: depends.map((item) => item.text),
						ranges: depends.map((item) => item.range),
						targets: depends.flatMap((item, index) => targetsOf(index, item.text, item.range)),
					},
				}),
		...(declared.declarations === undefined
			? {}
			: {
					declarations: declared.declarations.map(({ key, keySpan, value }) => ({
						key,
						keyRange: span(keySpan.start, keySpan.end),
						...(value === undefined ? {} : { value: { text: value.plain, range: span(value.start, value.end) } }),
					})),
				}),
	}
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

function convert(
	node: MdNode,
	source: string,
	bodyStart: number,
	targetsOf: TargetsOf,
	top = false,
): InstructionTreeNode {
	const range = rangeOf(node, source, bodyStart)
	// A fenced code block is one node: its contents are not Markdown or AIL (instruction-syntax-tree R5).
	const children =
		node.type === 'code'
			? []
			: (node.children ?? []).map((child) => convert(child, source, bodyStart, targetsOf, node.type === 'root'))
	const converted: InstructionTreeNode = { kind: node.type, range, children }
	const ail = ailOf(node, children, range, targetsOf, top)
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

function ailOf(
	node: MdNode,
	children: InstructionTreeNode[],
	range: InstructionRange,
	targetsOf: TargetsOf,
	top: boolean,
): InstructionTreeAil | undefined {
	const ail: InstructionTreeAil = {}
	if (node.type === 'html' && node.value !== undefined) {
		const comment = node.value
		const annotation = parseAnnotation(comment)
		const spans = annotationItemSpans(comment)
		const tag = annotationTagSpan(comment)
		const frame = annotationFrameSpans(comment)
		const version = annotationVersionSpan(comment)
		const malformed = annotationMalformedSpans(comment)
		if (annotation !== undefined && spans !== undefined && tag !== undefined && frame !== undefined)
			ail.annotation = {
				tag: { text: tag.text, range: itemRange(comment, range, tag) },
				open: itemRange(comment, range, frame.open),
				close: itemRange(comment, range, frame.close),
				semicolons: frame.semicolons.map((mark) => itemRange(comment, range, mark)),
				...(version === undefined
					? {}
					: {
							version: {
								text: version.text,
								range: itemRange(comment, range, version),
								segments: parseVersion(version.text)?.segments ?? [version.text],
							},
						}),
				keys: annotation.keys.map((key, index) => {
					const span = spans[index]
					const keyRange = itemRange(comment, range, span?.keySpan ?? { start: 0, end: 0 })
					return {
						key: key.key,
						keyRange,
						colon: itemRange(comment, range, span?.colon ?? { start: 0, end: 0 }),
						names: keyNameRanges(key.key, keyRange),
						items: key.items,
						ranges: (span?.items ?? []).map((item) => itemRange(comment, range, item)),
						commas: (span?.commas ?? []).map((mark) => itemRange(comment, range, mark)),
						...(key.key === 'depends'
							? {
									targets: key.items.flatMap((item, itemIndex) =>
										targetsOf(
											itemIndex,
											item,
											itemRange(comment, range, span?.items[itemIndex] ?? { start: 0, end: 0 }),
										),
									),
								}
							: {}),
					}
				}),
				...(malformed === undefined
					? {}
					: { malformed: malformed.map((part) => ({ text: part.text, range: itemRange(comment, range, part) })) }),
			}
	}
	if (node.type === 'heading' || node.type === 'listItem' || (top && node.type === 'paragraph')) {
		const identifier = identifierOf(node, children, top)
		if (identifier !== undefined) {
			ail.identifier = identifier.id
			ail.parsedIdentifier = identifier.parsed
			ail.identifierRange = identifier.range
			ail.identifierParts = identifierParts(identifier.range, identifier.parsed)
			ail.labelEnd = identifier.labelEnd
		}
	}
	return Object.keys(ail).length === 0 ? undefined : ail
}

/** The `name` parts of a key token. A prefixed key's dot sits between the two ranges. */
function keyNameRanges(key: string, keyRange: InstructionRange): { text: string; range: InstructionRange }[] {
	const names = parseKey(key)?.names ?? [key]
	if (names.length === 1) return [{ text: names[0] ?? key, range: keyRange }]
	const first = names[0] ?? ''
	const second = names[1] ?? ''
	const split = keyRange.start + first.length
	return [
		{ text: first, range: { ...keyRange, end: split } },
		{ text: second, range: { ...keyRange, start: split + 1 } },
	]
}

/** Reads the targets of one item, by its index and where it is written, as the short keys of the file make them. */
type TargetsOf = (index: number, item: string, base: InstructionRange) => InstructionTreeTarget[]

function treeTargets(
	index: number,
	item: string,
	base: InstructionRange,
	urlKey: (name: string) => boolean,
): InstructionTreeTarget[] {
	return targetMembers(item, urlKey).map((member) => ({
		item: index,
		target: member.target,
		parsed: parseTarget(member.target),
		range: shiftRange(base, item, member),
		parts: targetPartsOf(item, base, memberPartOffsets(member)),
	}))
}

function targetPartsOf(
	item: string,
	base: InstructionRange,
	offsets: InstructionTargetOffsets,
): InstructionTargetParts {
	const span = (part: { start: number; end: number }) => shiftRange(base, item, part)
	return {
		...(offsets.prefix === undefined ? {} : { prefix: span(offsets.prefix) }),
		...(offsets.name === undefined ? {} : { name: span(offsets.name) }),
		...(offsets.hash === undefined ? {} : { hash: span(offsets.hash) }),
		...(offsets.address === undefined ? {} : { address: span(offsets.address) }),
		...(offsets.namespace === undefined ? {} : { namespace: span(offsets.namespace) }),
		...(offsets.namespaceColon === undefined ? {} : { namespaceColon: span(offsets.namespaceColon) }),
		names: offsets.names.map(span),
		slashes: offsets.slashes.map(span),
		...(offsets.id === undefined ? {} : { id: span(offsets.id) }),
		idDots: offsets.idDots.map(span),
		idSegments: offsets.idSegments.map(span),
	}
}

function shiftRange(base: InstructionRange, item: string, part: { start: number; end: number }): InstructionRange {
	const linesBefore = item.slice(0, part.start).split('\n').length - 1
	const linesInside = item.slice(part.start, part.end).split('\n').length - 1
	return {
		start: base.start + part.start,
		end: base.start + part.end,
		startLine: base.startLine + linesBefore,
		endLine: base.startLine + linesBefore + linesInside,
	}
}

function itemRange(comment: string, node: InstructionRange, item: { start: number; end: number }): InstructionRange {
	const start = node.start + item.start
	const end = node.start + item.end
	const linesBefore = comment.slice(0, item.start).split('\n').length - 1
	const linesInside = comment.slice(item.start, item.end).split('\n').length - 1
	return { start, end, startLine: node.startLine + linesBefore, endLine: node.startLine + linesBefore + linesInside }
}

/** A `depends` edge that names a rewritten declaration, but whose text could not be found as written in its file. */
export type InstructionUnlocatedEdge = {
	status: 'unlocated-edge'
	path: string
	target: string
	/** The cited key that holds it, for a cited use. */
	key?: string
}

/** The source range of one annotation item on `line`, such as an `id`. */
export function annotationItemRange(
	tree: InstructionTree,
	line: number,
	keyName: string,
	item: string,
): { start: number; end: number } | undefined {
	return itemsOf(tree, line, keyName).find((one) => one.item === item)?.range
}

/** Where the target of an edge is written, and as what: itself, an address of a group, or a range. */
export type DependsPlace = Pick<InstructionTargetMember, 'written'> & {
	start: number
	end: number
	/** The item it is, or, in a group, is a part of. `parts` is where each part of the item starts. */
	item: { start: number; end: number; parts: number[] }
	/** Where each item of its list starts. */
	list: number[]
}

/** The place of the `depends` target of an edge on `line`. Each call takes the next place not in `used`. */
export function dependsTargetRange(
	tree: InstructionTree,
	line: number,
	target: string,
	used: Set<string>,
): DependsPlace | undefined {
	for (const { item, range, list } of itemsOf(tree, line, 'depends')) {
		const members = targetMembers(item)
		for (const member of members) {
			const start = range.start + member.start
			const place = `${start} ${member.target}`
			if (member.target !== target || used.has(place)) continue
			used.add(place)
			const parts = [...new Set(members.map((one) => range.start + one.start))]
			return {
				start,
				end: range.start + member.end,
				written: member.written,
				item: { start: range.start, end: range.end, parts },
				list,
			}
		}
	}
	return undefined
}

/** The items of a key in the comments that start on `line`, or, for `depends`, of the front matter that holds it. */
function itemsOf(
	tree: InstructionTree,
	line: number,
	keyName: string,
): { item: string; range: InstructionRange; list: number[] }[] {
	const keys = collect(tree.root)
		.filter((node) => node.kind === 'html' && node.range.startLine === line)
		.flatMap((node) => node.ail?.annotation?.keys ?? [])
		.filter((key) => key.key === keyName)
	const front = keyName === 'depends' ? tree.root.ail?.frontMatter?.depends : undefined
	// An edge of the front matter has the line of its key, which is above the end of its items.
	if (front !== undefined && line <= (front.ranges.at(-1)?.endLine ?? 0))
		keys.push({ ...front } as (typeof keys)[number])
	return keys.flatMap((key) => {
		const list = key.ranges.map(({ start }) => start)
		return key.items.flatMap((item, index) => {
			const range = key.ranges[index]
			return range === undefined ? [] : [{ item, range, list }]
		})
	})
}

function collect(node: InstructionTreeNode): InstructionTreeNode[] {
	return [node, ...node.children.flatMap(collect)]
}

function identifierParts(
	range: InstructionRange,
	parsed: InstructionIdentifier,
): NonNullable<InstructionTreeAil['identifierParts']> {
	const piece = (start: number, end: number): InstructionRange => ({
		start,
		end,
		startLine: range.startLine,
		endLine: range.endLine,
	})
	let at = range.start + 2
	const letters = piece(at, (at += parsed.letters.length))
	const number = piece(at, (at += parsed.number.length))
	const dots: InstructionRange[] = []
	const segments = parsed.segments.map((segment) => {
		dots.push(piece(at, (at += 1)))
		return piece(at, (at += segment.length))
	})
	return {
		open: piece(range.start, range.start + 2),
		letters,
		number,
		dots,
		segments,
		close: piece(range.end - 2, range.end),
	}
}

function identifierOf(
	node: MdNode,
	children: InstructionTreeNode[],
	/** Whether the node stands at the top of the body, where a paragraph declares by its bold ID. */
	top: boolean,
):
	| {
			id: string
			parsed: InstructionIdentifier
			range: InstructionRange
			labelEnd: InstructionLabelEnd & { range?: InstructionRange }
	  }
	| undefined {
	const phrasing = node.type === 'listItem' ? children.find((child) => child.kind === 'paragraph') : undefined
	const own = node.type === 'heading' || (top && node.type === 'paragraph')
	const host = own ? node : phrasing === undefined ? undefined : firstParagraph(node)
	const hostChildren = own ? children : phrasing?.children
	if (host === undefined || hostChildren === undefined) return undefined
	const strong = host.children?.[0]
	const strongNode = hostChildren[0]
	if (strong?.type !== 'strong' || strongNode?.kind !== 'strong') return undefined
	const label = strong.children?.map((child) => child.value ?? '').join('') ?? ''
	const rest = (host.children ?? [])
		.slice(1)
		.map((child) => child.value ?? '')
		.join('')
	const declared = parseBoldIdentifier(`**${label}**${rest}`)
	if (declared === undefined) return undefined
	const text = declared.labelEnd.text
	const end = strongNode.range.end
	return {
		id: declared.id,
		parsed: declared.parsed,
		range: strongNode.range,
		labelEnd:
			text === undefined
				? { kind: 'end' }
				: {
						kind: declared.labelEnd.kind,
						text,
						range: {
							start: end,
							end: end + text.length,
							startLine: strongNode.range.endLine,
							endLine: strongNode.range.endLine,
						},
					},
	}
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
	if (node.kind === 'paragraph') {
		const mentions = (model.mentions ?? []).flatMap(({ range }, index) =>
			node.range.start <= range.start && range.end <= node.range.end ? [index] : [],
		)
		if (mentions.length > 0) node.ail = { ...node.ail, mentions }
	}
	for (const child of node.children) overlay(child, model)
}
