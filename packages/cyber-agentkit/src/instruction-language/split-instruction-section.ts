import type { InstructionModel, InstructionSection } from './instruction-model.js'
import { parseInstructionFile } from './parse-instruction-file.js'
import { annotationItemRange, type InstructionUnlocatedEdge, parseInstructionTree } from './parse-instruction-tree.js'
import { normalizePath } from './resolve-edges.js'
import { idGrammar, matchAddress, matchSection } from './section-address.js'
import { traceInstructionId } from './trace-instruction-id.js'

const headingPattern = /^ {0,3}(#{1,6})[ \t]+(.*?)(?:[ \t]+#+)?[ \t]*$/
const fencePattern = /^ {0,3}(`{3,}|~{3,})/
const sectionIdPattern = new RegExp(`^${idGrammar}$`)

/** What splitting a section in one opted-in file answers (instruction-split R1 to R8). */
export type InstructionSplit =
	| { status: 'rewritten'; text: string }
	| { status: 'not-found' }
	| InstructionUnlocatedEdge
	| { status: 'ambiguous'; paths: string[] }
	| { status: 'invalid-split-point' }
	| { status: 'invalid-id' }
	| { status: 'duplicate-id' }
	| { status: 'missing-edge' }
	| { status: 'invalid-level' }

/** How a split names the second section and where each dependent edge goes. */
export type InstructionSplitChoice = {
	at: string
	nextId: string
	edges: Readonly<Record<string, string>>
}

/** One named other file an across-files split may rewrite. */
export type InstructionSplitOther = {
	text: string
	path: string
	edges: Readonly<Record<string, string>>
}

/** One named other file whose text an across-files split rewrote. */
export type InstructionSplitFile = {
	path: string
	text: string
}

/** What splitting a section across named files answers (instruction-split-across-files R1 to R15). */
export type InstructionSplitAcross =
	| { status: 'rewritten'; text: string; others: InstructionSplitFile[] }
	| { status: 'not-found' }
	| InstructionUnlocatedEdge
	| { status: 'ambiguous'; paths: string[] }
	| { status: 'invalid-split-point' }
	| { status: 'invalid-id' }
	| { status: 'duplicate-id' }
	| { status: 'missing-edge' }
	| { status: 'invalid-level' }

/**
 * Splits a declared section at a heading inside it and rewrites every same-file `depends` edge that
 * named the original section so it names the part the author chose (instruction-split R1 to R9).
 * Answers `undefined` when the file does not opt in. The given text is not changed.
 */
export function splitInstructionSection(
	text: string,
	path: string,
	address: string,
	choice: InstructionSplitChoice,
): InstructionSplit | undefined {
	const model = parseInstructionFile(text, path)
	if (model === undefined) return undefined
	const source = text.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n')
	const found = matchSection(model.sections, address)
	if (found.status === 'none') return { status: 'not-found' }
	if (found.status === 'ambiguous') return { status: 'ambiguous', paths: found.paths }
	const section = model.sections[found.index]
	if (section?.id === undefined || section.idPath === undefined) return { status: 'not-found' }
	if (!sectionIdPattern.test(choice.nextId)) return { status: 'invalid-id' }
	const point = splitPoint(model, found.index, choice.at)
	if (point.status !== 'found') return point
	const split = model.sections[point.index] as InstructionSection
	if (split.id !== undefined && split.id !== choice.nextId) return { status: 'invalid-id' }
	if (duplicates(model, section, choice.nextId)) return { status: 'duplicate-id' }
	const traced = traceInstructionId(text, path, address)
	if (traced === undefined || traced.status !== 'found') return { status: 'not-found' }
	const nextPath = section.idPath.includes('/')
		? `${section.idPath.slice(0, section.idPath.lastIndexOf('/'))}/${choice.nextId}`
		: choice.nextId
	if (!edgesChosen(traced.dependents, choice.edges, model, section.idPath, nextPath, section.id, choice.nextId))
		return { status: 'missing-edge' }
	const bounds = subtree(model.sections, found.index, source.length)
	const second = source.slice(split.range.start, bounds.end)
	const delta = section.level - split.level
	const adjusted = adjustHeadings(second, delta)
	if (adjusted === undefined) return { status: 'invalid-level' }
	const withHeading = `${source.slice(0, split.range.start)}${adjusted}${source.slice(bounds.end)}`
	const declared = declareId(withHeading, path, split.range.startLine, choice.nextId)
	if (declared === undefined) return { status: 'not-found' }
	const rewritten = rewriteEdges(declared, path, choice.edges, section.idPath, nextPath, section.id, choice.nextId)
	if (rewritten === undefined) return { status: 'not-found' }
	if (typeof rewritten !== 'string') return rewritten
	const moved = movedPaths(model, found.index, point.index, nextPath)
	const followed = rewriteMovedEdges(rewritten, path, model, moved)
	if (followed === undefined) return { status: 'not-found' }
	if (typeof followed !== 'string') return followed
	return { status: 'rewritten', text: followed }
}

/**
 * Splits a declared section and rewrites every `depends` edge that named the original section, in that file and in
 * each named other file, so the edge names the part the author chose (instruction-split-across-files R1 to R15).
 * Answers `undefined` when the split file does not opt in. A named other file that does not opt in is left as written.
 * When the split is refused, no named file is rewritten. The given texts are not changed.
 */
export function splitInstructionSectionAcross(
	text: string,
	path: string,
	address: string,
	choice: InstructionSplitChoice,
	others: readonly InstructionSplitOther[] = [],
): InstructionSplitAcross | undefined {
	const before = parseInstructionFile(text, path)
	if (before === undefined) return undefined
	const found = matchSection(before.sections, address)
	if (found.status === 'none') return { status: 'not-found' }
	if (found.status === 'ambiguous') return { status: 'ambiguous', paths: found.paths }
	const section = before.sections[found.index]
	if (section?.id === undefined || section.idPath === undefined) return { status: 'not-found' }
	const same = splitInstructionSection(text, path, address, choice)
	if (same === undefined || same.status !== 'rewritten') return same
	const secondPath = section.idPath.includes('/')
		? `${section.idPath.slice(0, section.idPath.lastIndexOf('/'))}/${choice.nextId}`
		: choice.nextId
	const point = splitPoint(before, found.index, choice.at)
	if (point.status !== 'found') return point
	const moved = movedPaths(before, found.index, point.index, secondPath)
	const rewritten: InstructionSplitFile[] = []
	const seen = new Set<string>()
	const home = normalizePath(path)
	for (const other of others) {
		const otherPath = normalizePath(other.path)
		if (otherPath === home || seen.has(otherPath)) continue
		seen.add(otherPath)
		if (parseInstructionFile(other.text, other.path) === undefined) continue
		const next = rewriteOtherSplit(other, before, home, section.idPath, secondPath, section.id, choice.nextId, moved)
		if (next === 'missing-edge') return { status: 'missing-edge' }
		if (next === undefined) return { status: 'not-found' }
		if (typeof next !== 'string') return next
		if (next !== other.text) rewritten.push({ path: other.path, text: next })
	}
	return { status: 'rewritten', text: same.text, others: rewritten }
}

function splitPoint(
	model: InstructionModel,
	sectionIndex: number,
	at: string,
):
	| { status: 'found'; index: number }
	| { status: 'not-found' }
	| { status: 'ambiguous'; paths: string[] }
	| { status: 'invalid-split-point' } {
	const section = model.sections[sectionIndex] as InstructionSection
	const end = subtree(model.sections, sectionIndex, Number.POSITIVE_INFINITY).end
	const inside = model.sections
		.map((one, index) => ({ one, index }))
		.filter(
			({ one, index }) => index !== sectionIndex && one.range.start >= section.range.start && one.range.start < end,
		)
	const byAddress = matchSection(model.sections, at)
	if (byAddress.status === 'ambiguous') return { status: 'ambiguous', paths: byAddress.paths }
	if (byAddress.status === 'found') {
		const match = inside.find(({ index }) => index === byAddress.index)
		if (match === undefined || match.one.level <= section.level) return { status: 'invalid-split-point' }
		return { status: 'found', index: match.index }
	}
	const byHeading = inside.filter(({ one }) => one.heading === at)
	if (byHeading.length === 0) return { status: 'invalid-split-point' }
	if (byHeading.length > 1)
		return {
			status: 'ambiguous',
			paths: byHeading.map(({ one }) => one.idPath ?? one.heading),
		}
	const only = byHeading[0] as { one: InstructionSection; index: number }
	if (only.one.level <= section.level) return { status: 'invalid-split-point' }
	return { status: 'found', index: only.index }
}

function duplicates(model: InstructionModel, section: InstructionSection, nextId: string): boolean {
	const parentPath = section.idPath?.includes('/')
		? section.idPath.slice(0, section.idPath.lastIndexOf('/'))
		: undefined
	const nextPath = parentPath === undefined ? nextId : `${parentPath}/${nextId}`
	const match = matchAddress(model, nextPath)
	if (match.status === 'found' || match.status === 'ambiguous') return true
	return model.sections.some((other) => {
		if (other.id !== nextId || other.idPath === undefined) return false
		const otherParent = other.idPath.includes('/') ? other.idPath.slice(0, other.idPath.lastIndexOf('/')) : undefined
		return otherParent === parentPath
	})
}

function subtree(sections: InstructionSection[], index: number, fileEnd: number): { start: number; end: number } {
	const section = sections[index] as InstructionSection
	const next = sections.slice(index + 1).find((one) => one.level <= section.level)
	return { start: section.range.start, end: next?.range.start ?? fileEnd }
}

function adjustHeadings(block: string, delta: number): string | undefined {
	if (delta === 0) return block
	const lines = block.split('\n')
	let fence: string | undefined
	const next = lines.map((line) => {
		const fenceMark = fencePattern.exec(line)
		if (fenceMark) {
			const mark = fenceMark[1] as string
			fence = fence === undefined ? mark[0] : fence === mark[0] ? undefined : fence
			return line
		}
		if (fence !== undefined) return line
		const heading = headingPattern.exec(line)
		if (heading === null) return line
		const level = (heading[1] as string).length + delta
		if (level < 1 || level > 6) return undefined
		return `${'#'.repeat(level)}${line.slice((heading[1] as string).length)}`
	})
	if (next.some((line) => line === undefined)) return undefined
	return next.join('\n')
}

function declareId(source: string, path: string, headingLine: number, nextId: string): string | undefined {
	const model = parseInstructionFile(source, path)
	if (model === undefined) return undefined
	const section = model.sections.find((one) => one.range.startLine === headingLine)
	if (section?.id === nextId) return source
	const lines = source.split('\n')
	const heading = lines[headingLine - 1]
	if (heading === undefined) return undefined
	const insertAt = lineOffset(source, headingLine) + heading.length
	const after = source.slice(insertAt)
	const annotation = after.match(/^\n<!-- ail [^>]*-->/)
	if (annotation) {
		const body = annotation[0]
		if (/\bid:/.test(body)) return undefined
		const rewritten = body.replace('<!-- ail ', `<!-- ail id: ${nextId}; `)
		return `${source.slice(0, insertAt)}${rewritten}${source.slice(insertAt + body.length)}`
	}
	return `${source.slice(0, insertAt)}\n<!-- ail id: ${nextId} -->${after}`
}

function edgesChosen(
	dependents: { line: number; section?: number; entry?: number }[],
	edges: Readonly<Record<string, string>>,
	model: InstructionModel,
	firstPath: string,
	secondPath: string,
	firstId: string,
	secondId: string,
): boolean {
	return dependents.every((dependent) => {
		const chosen = choiceOf(dependent, edges, model)
		return chosen !== undefined && namesPart(chosen, firstPath, secondPath, firstId, secondId)
	})
}

function choiceOf(
	dependent: { line: number; section?: number; entry?: number },
	edges: Readonly<Record<string, string>>,
	model?: InstructionModel,
): string | undefined {
	if (model !== undefined) {
		const declared =
			dependent.entry !== undefined
				? model.entries?.[dependent.entry]?.idPath
				: dependent.section !== undefined
					? model.sections[dependent.section]?.idPath
					: undefined
		if (declared !== undefined && edges[declared] !== undefined) return edges[declared]
		const id =
			dependent.entry !== undefined
				? model.entries?.[dependent.entry]?.id
				: dependent.section !== undefined
					? model.sections[dependent.section]?.id
					: undefined
		if (id !== undefined && edges[id] !== undefined) return edges[id]
	}
	if (dependent.section !== undefined && edges[`section:${dependent.section}`] !== undefined)
		return edges[`section:${dependent.section}`]
	if (dependent.entry !== undefined && edges[`entry:${dependent.entry}`] !== undefined)
		return edges[`entry:${dependent.entry}`]
	return edges[`line:${dependent.line}`] ?? edges[String(dependent.line)]
}

function namesPart(chosen: string, firstPath: string, secondPath: string, firstId: string, secondId: string): boolean {
	return chosen === firstPath || chosen === secondPath || chosen === firstId || chosen === secondId
}

/** The id path a declaration in the second part has after the split. The root is the split heading's id path, or the original section's when that heading has none. */
function followedPath(old: string, root: string, secondPath: string): string | undefined {
	if (old === root) return secondPath
	if (old.startsWith(`${root}/`)) return `${secondPath}${old.slice(root.length)}`
	return undefined
}

function movedPaths(
	model: InstructionModel,
	sectionIndex: number,
	splitIndex: number,
	secondPath: string,
): Map<string, string> {
	const section = model.sections[sectionIndex]
	const split = model.sections[splitIndex]
	if (section?.idPath === undefined || split === undefined) return new Map()
	const root = split.idPath ?? section.idPath
	const end = subtree(model.sections, sectionIndex, Number.POSITIVE_INFINITY).end
	const moved = new Map<string, string>()
	const consider = (idPath: string | undefined, start: number) => {
		if (idPath === undefined || start < split.range.start || start >= end) return
		const next = followedPath(idPath, root, secondPath)
		if (next !== undefined) moved.set(idPath, next)
	}
	for (const one of model.sections) consider(one.idPath, one.range.start)
	for (const one of model.entries ?? []) consider(one.idPath, one.range.start)
	return moved
}

function declaredPath(
	model: InstructionModel,
	match: { kind: 'section' | 'entry'; index: number },
): string | undefined {
	return match.kind === 'section' ? model.sections[match.index]?.idPath : model.entries?.[match.index]?.idPath
}

function rewriteEdges(
	source: string,
	path: string,
	edges: Readonly<Record<string, string>>,
	firstPath: string,
	secondPath: string,
	firstId: string,
	secondId: string,
): string | InstructionUnlocatedEdge | undefined {
	const model = parseInstructionFile(source, path)
	if (model === undefined) return undefined
	const tree = parseInstructionTree(source, path)
	if (tree === undefined) return undefined
	const used = new Set<number>()
	const spans: { start: number; end: number; text: string }[] = []
	for (const edge of model.edges) {
		if (edge.path !== model.path || edge.id === undefined) continue
		const match = matchAddress(model, edge.id)
		if (match.status !== 'found' || match.kind !== 'section') continue
		const declared = model.sections[match.index]?.idPath
		if (declared !== firstPath) continue
		const chosen = choiceOf(edge, edges, model)
		if (chosen === undefined) return undefined
		const nextPath =
			chosen === secondPath || chosen === secondId
				? secondPath
				: chosen === firstPath || chosen === firstId
					? firstPath
					: undefined
		if (nextPath === undefined) return undefined
		const nextTarget = rewriteTarget(edge.target, nextPath)
		if (nextTarget === edge.target) continue
		const range = annotationItemRange(tree, edge.line, 'depends', edge.target, used)
		if (range === undefined || source.slice(range.start, range.end) !== edge.target)
			return { status: 'unlocated-edge', path, target: edge.target }
		spans.push({ start: range.start, end: range.end, text: nextTarget })
	}
	let next = source
	for (const span of spans.sort((a, b) => b.start - a.start))
		next = `${next.slice(0, span.start)}${span.text}${next.slice(span.end)}`
	return next
}

/** Rewrites edges that named a declaration in the second part. The address is matched on the model from before the split. */
function rewriteMovedEdges(
	source: string,
	path: string,
	before: InstructionModel,
	moved: ReadonlyMap<string, string>,
): string | InstructionUnlocatedEdge | undefined {
	if (moved.size === 0) return source
	const model = parseInstructionFile(source, path)
	if (model === undefined) return undefined
	const tree = parseInstructionTree(source, path)
	if (tree === undefined) return undefined
	const used = new Set<number>()
	const spans: { start: number; end: number; text: string }[] = []
	for (const edge of model.edges) {
		if (edge.path !== model.path || edge.id === undefined || edge.reference !== undefined) continue
		const match = matchAddress(before, edge.id)
		if (match.status !== 'found') continue
		const declared = declaredPath(before, match)
		const nextPath = declared === undefined ? undefined : moved.get(declared)
		if (nextPath === undefined) continue
		const nextTarget = rewriteTarget(edge.target, nextPath)
		if (nextTarget === edge.target) continue
		const range = annotationItemRange(tree, edge.line, 'depends', edge.target, used)
		if (range === undefined || source.slice(range.start, range.end) !== edge.target)
			return { status: 'unlocated-edge', path, target: edge.target }
		spans.push({ start: range.start, end: range.end, text: nextTarget })
	}
	let next = source
	for (const span of spans.sort((a, b) => b.start - a.start))
		next = `${next.slice(0, span.start)}${span.text}${next.slice(span.end)}`
	return next
}

function rewriteOtherSplit(
	other: InstructionSplitOther,
	home: InstructionModel,
	homePath: string,
	firstPath: string,
	secondPath: string,
	firstId: string,
	secondId: string,
	moved: ReadonlyMap<string, string>,
): string | 'missing-edge' | InstructionUnlocatedEdge | undefined {
	const model = parseInstructionFile(other.text, other.path)
	if (model === undefined) return other.text
	const source = other.text.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n')
	const tree = parseInstructionTree(source, other.path)
	if (tree === undefined) return undefined
	const used = new Set<number>()
	const spans: { start: number; end: number; text: string }[] = []
	for (const edge of model.edges) {
		if (edge.id === undefined || edge.reference !== undefined) continue
		if (normalizePath(edge.path) !== homePath) continue
		const named = matchAddress(home, edge.id)
		if (named.status !== 'found') continue
		const declared = declaredPath(home, named)
		if (declared === undefined) continue
		const followed = moved.get(declared)
		if (followed !== undefined) {
			const nextTarget = rewriteTarget(edge.target, followed)
			if (nextTarget === edge.target) continue
			const range = annotationItemRange(tree, edge.line, 'depends', edge.target, used)
			if (range === undefined || source.slice(range.start, range.end) !== edge.target)
				return { status: 'unlocated-edge', path: other.path, target: edge.target }
			spans.push({ start: range.start, end: range.end, text: nextTarget })
			continue
		}
		if (named.kind !== 'section' || declared !== firstPath) continue
		const chosen = choiceOf(edge, other.edges, model)
		if (chosen === undefined || !namesPart(chosen, firstPath, secondPath, firstId, secondId)) return 'missing-edge'
		const nextPath = chosen === secondPath || chosen === secondId ? secondPath : firstPath
		const nextTarget = rewriteTarget(edge.target, nextPath)
		if (nextTarget === edge.target) continue
		const range = annotationItemRange(tree, edge.line, 'depends', edge.target, used)
		if (range === undefined || source.slice(range.start, range.end) !== edge.target)
			return { status: 'unlocated-edge', path: other.path, target: edge.target }
		spans.push({ start: range.start, end: range.end, text: nextTarget })
	}
	if (spans.length === 0) return other.text
	let next = source
	for (const span of spans.sort((a, b) => b.start - a.start))
		next = `${next.slice(0, span.start)}${span.text}${next.slice(span.end)}`
	return next
}

function rewriteTarget(target: string, nextPath: string): string {
	const hash = target.lastIndexOf('#')
	if (hash < 0) return target
	return `${target.slice(0, hash + 1)}${nextPath}`
}

function lineOffset(source: string, line: number): number {
	let at = 0
	for (let current = 1; current < line; current += 1) {
		const next = source.indexOf('\n', at)
		if (next < 0) return source.length
		at = next + 1
	}
	return at
}
