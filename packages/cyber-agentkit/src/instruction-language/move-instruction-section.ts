import type { InstructionModel, InstructionSection } from './instruction-model.js'
import { parseInstructionFile } from './parse-instruction-file.js'
import { annotationItemRange, type InstructionUnlocatedEdge, parseInstructionTree } from './parse-instruction-tree.js'
import { normalizePath } from './resolve-edges.js'
import { matchAddress, matchSection } from './section-address.js'
import type { InstructionTraceFile } from './trace-instruction-id.js'

const headingPattern = /^ {0,3}(#{1,6})[ \t]+(.*?)(?:[ \t]+#+)?[ \t]*$/
const fencePattern = /^ {0,3}(`{3,}|~{3,})/

/** What moving a section in one opted-in file answers (instruction-move R1 to R7). */
export type InstructionMove =
	| { status: 'rewritten'; text: string }
	| { status: 'not-found' }
	| InstructionUnlocatedEdge
	| { status: 'ambiguous'; paths: string[] }
	| { status: 'invalid-destination' }
	| { status: 'duplicate-id' }
	| { status: 'invalid-level' }

/** One named other file whose text an across-files move rewrote. */
export type InstructionMoveFile = {
	path: string
	text: string
}

/** What moving a section across named files answers (instruction-move-across-files R1 to R13). */
export type InstructionMoveAcross =
	| { status: 'rewritten'; text: string; others: InstructionMoveFile[] }
	| { status: 'not-found' }
	| InstructionUnlocatedEdge
	| { status: 'ambiguous'; paths: string[] }
	| { status: 'invalid-destination' }
	| { status: 'duplicate-id' }
	| { status: 'invalid-level' }

/**
 * Moves a declared section and the subsections under it under another parent of the same opted-in file
 * (instruction-move R1 to R8). `destination` is a section address, or omitted for the file root.
 * Answers `undefined` when the file does not opt in. The given text is not changed.
 */
export function moveInstructionSection(
	text: string,
	path: string,
	address: string,
	destination?: string,
): InstructionMove | undefined {
	const model = parseInstructionFile(text, path)
	if (model === undefined) return undefined
	const source = text.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n')
	const moved = matchSection(model.sections, address)
	if (moved.status === 'none') return { status: 'not-found' }
	if (moved.status === 'ambiguous') return { status: 'ambiguous', paths: moved.paths }
	const section = model.sections[moved.index]
	if (section?.id === undefined || section.idPath === undefined) return { status: 'not-found' }
	const dest = destination === undefined ? undefined : matchDestination(model, destination)
	if (dest !== undefined && dest.status !== 'found') return dest
	const parent = dest?.status === 'found' ? model.sections[dest.index] : undefined
	if (parent !== undefined && (parent.idPath === undefined || under(parent.idPath, section.idPath)))
		return { status: 'invalid-destination' }
	if (duplicates(model, section, parent)) return { status: 'duplicate-id' }
	const nextPath = parent?.idPath === undefined ? section.id : `${parent.idPath}/${section.id}`
	const delta = parent === undefined ? 0 : parent.level + 1 - section.level
	const bounds = subtree(model.sections, moved.index, source.length)
	const block = source.slice(bounds.start, bounds.end)
	const adjusted = adjustHeadings(block, delta)
	if (adjusted === undefined) return { status: 'invalid-level' }
	const without = `${source.slice(0, bounds.start)}${source.slice(bounds.end)}`
	const insertAt = insertOffset(without, path, parent?.idPath)
	if (insertAt === undefined) return { status: 'not-found' }
	const placed = place(without, insertAt, adjusted)
	const rewritten = rewriteEdges(placed, path, nextPath)
	if (rewritten === undefined) return { status: 'not-found' }
	if (typeof rewritten !== 'string') return rewritten
	return { status: 'rewritten', text: rewritten }
}

/**
 * Moves a declared section in an opted-in file and rewrites every `depends` edge that named a declaration in the moved
 * text, in that file and in each named other file (instruction-move-across-files R1 to R13). Answers `undefined` when
 * the moved file does not opt in. A named other file that does not opt in is left as written. When the move is refused,
 * no named file is rewritten. The given texts are not changed.
 */
export function moveInstructionSectionAcross(
	text: string,
	path: string,
	address: string,
	destination?: string,
	others: readonly InstructionTraceFile[] = [],
): InstructionMoveAcross | undefined {
	const before = parseInstructionFile(text, path)
	if (before === undefined) return undefined
	const moved = matchSection(before.sections, address)
	if (moved.status === 'none') return { status: 'not-found' }
	if (moved.status === 'ambiguous') return { status: 'ambiguous', paths: moved.paths }
	const section = before.sections[moved.index]
	if (section?.id === undefined || section.idPath === undefined) return { status: 'not-found' }
	const same = moveInstructionSection(text, path, address, destination)
	if (same === undefined || same.status !== 'rewritten') return same
	const dest = destination === undefined ? undefined : matchDestination(before, destination)
	const parent = dest?.status === 'found' ? before.sections[dest.index] : undefined
	const nextPath = parent?.idPath === undefined ? section.id : `${parent.idPath}/${section.id}`
	const rewritten: InstructionMoveFile[] = []
	const seen = new Set<string>()
	const home = normalizePath(path)
	for (const other of others) {
		const otherPath = normalizePath(other.path)
		if (otherPath === home || seen.has(otherPath)) continue
		seen.add(otherPath)
		if (parseInstructionFile(other.text, other.path) === undefined) continue
		const next = rewriteOtherEdges(other.text, other.path, before, home, section.idPath, nextPath)
		if (next === undefined) return { status: 'not-found' }
		if (typeof next !== 'string') return next
		if (next !== other.text) rewritten.push({ path: other.path, text: next })
	}
	return { status: 'rewritten', text: same.text, others: rewritten }
}

function rewriteOtherEdges(
	text: string,
	path: string,
	home: InstructionModel,
	homePath: string,
	movedPath: string,
	nextPath: string,
): string | InstructionUnlocatedEdge | undefined {
	const model = parseInstructionFile(text, path)
	if (model === undefined) return undefined
	const source = text.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n')
	const tree = parseInstructionTree(source, path)
	if (tree === undefined) return undefined
	const used = new Set<number>()
	const spans: { start: number; end: number; text: string }[] = []
	for (const edge of model.edges) {
		if (edge.id === undefined || edge.reference !== undefined) continue
		if (normalizePath(edge.path) !== homePath) continue
		const named = matchAddress(home, edge.id)
		if (named.status !== 'found') continue
		const declared = named.kind === 'section' ? home.sections[named.index]?.idPath : home.entries?.[named.index]?.idPath
		if (declared === undefined || !under(declared, movedPath)) continue
		const nextTarget = rewriteTarget(edge.target, remap(declared, movedPath, nextPath))
		if (nextTarget === edge.target) continue
		const range = annotationItemRange(tree, edge.line, 'depends', edge.target, used)
		if (range === undefined || source.slice(range.start, range.end) !== edge.target)
			return { status: 'unlocated-edge', path, target: edge.target }
		spans.push({ start: range.start, end: range.end, text: nextTarget })
	}
	if (spans.length === 0) return text
	let next = source
	for (const span of spans.sort((a, b) => b.start - a.start))
		next = `${next.slice(0, span.start)}${span.text}${next.slice(span.end)}`
	return next
}

function remap(oldPath: string, movedPath: string, nextPath: string): string {
	if (oldPath === movedPath) return nextPath
	return `${nextPath}${oldPath.slice(movedPath.length)}`
}

function matchDestination(
	model: InstructionModel,
	destination: string,
): { status: 'found'; index: number } | { status: 'not-found' } | { status: 'ambiguous'; paths: string[] } {
	const match = matchAddress(model, destination)
	if (match.status === 'none' || (match.status === 'found' && match.kind !== 'section')) return { status: 'not-found' }
	if (match.status === 'ambiguous') return { status: 'ambiguous', paths: match.paths }
	return { status: 'found', index: match.index }
}

function under(path: string, ancestor: string): boolean {
	return path === ancestor || path.startsWith(`${ancestor}/`)
}

function duplicates(
	model: InstructionModel,
	section: InstructionSection,
	parent: InstructionSection | undefined,
): boolean {
	const parentPath = parent?.idPath
	return model.sections.some((other) => {
		if (other.id !== section.id || other.idPath === undefined || other.idPath === section.idPath) return false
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

function rewriteEdges(source: string, path: string, movedPath: string): string | InstructionUnlocatedEdge | undefined {
	const model = parseInstructionFile(source, path)
	if (model === undefined) return undefined
	const tree = parseInstructionTree(source, path)
	if (tree === undefined) return undefined
	const used = new Set<number>()
	const spans: { start: number; end: number; text: string }[] = []
	for (const edge of model.edges) {
		if (edge.path !== model.path || edge.id === undefined) continue
		const match = matchAddress(model, edge.id)
		if (match.status !== 'found') continue
		const declared =
			match.kind === 'section' ? model.sections[match.index]?.idPath : model.entries?.[match.index]?.idPath
		if (declared === undefined || !under(declared, movedPath)) continue
		const nextTarget = rewriteTarget(edge.target, declared)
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

function rewriteTarget(target: string, nextPath: string): string {
	const hash = target.lastIndexOf('#')
	if (hash < 0) return target
	return `${target.slice(0, hash + 1)}${nextPath}`
}

function insertOffset(text: string, path: string, parentPath: string | undefined): number | undefined {
	if (parentPath === undefined) return text.length
	const model = parseInstructionFile(text, path)
	if (model === undefined) return undefined
	const match = matchSection(model.sections, parentPath)
	if (match.status !== 'found') return undefined
	return subtree(model.sections, match.index, text.length).end
}

function place(text: string, at: number, block: string): string {
	const before = text.slice(0, at)
	const after = text.slice(at)
	const lead = before.length === 0 || before.endsWith('\n') ? '' : '\n'
	const tail = block.endsWith('\n') || after.length === 0 ? '' : '\n'
	return `${before}${lead}${block}${tail}${after}`
}
