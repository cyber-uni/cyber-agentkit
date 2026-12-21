import { deleteInstructionId } from './delete-instruction-id.js'
import type { InstructionSection } from './instruction-model.js'
import { moveInstructionSection } from './move-instruction-section.js'
import { parseInstructionFile } from './parse-instruction-file.js'
import { matchAddress, matchSection } from './section-address.js'

/** What merging two sections in one opted-in file answers (instruction-merge R1 to R7). */
export type InstructionMerge =
	| { status: 'rewritten'; text: string }
	| { status: 'not-found' }
	| { status: 'ambiguous'; paths: string[] }
	| { status: 'invalid-merge' }
	| { status: 'duplicate-id' }
	| { status: 'invalid-level' }

/**
 * Merges two declared sections of the same parent: keeps the first id, places the second section
 * under the first, drops the second id, and rewrites every same-file `depends` edge that named
 * either section or a declaration under the second (instruction-merge R1 to R8).
 * Answers `undefined` when the file does not opt in. The given text is not changed.
 */
export function mergeInstructionSection(
	text: string,
	path: string,
	keep: string,
	from: string,
): InstructionMerge | undefined {
	const model = parseInstructionFile(text, path)
	if (model === undefined) return undefined
	const kept = matchSection(model.sections, keep)
	if (kept.status === 'none') return { status: 'not-found' }
	if (kept.status === 'ambiguous') return { status: 'ambiguous', paths: kept.paths }
	const source = matchSection(model.sections, from)
	if (source.status === 'none') return { status: 'not-found' }
	if (source.status === 'ambiguous') return { status: 'ambiguous', paths: source.paths }
	if (kept.index === source.index) return { status: 'invalid-merge' }
	const keptSection = model.sections[kept.index]
	const fromSection = model.sections[source.index]
	if (keptSection?.idPath === undefined || fromSection?.idPath === undefined) return { status: 'not-found' }
	if (parentPath(keptSection) !== parentPath(fromSection)) return { status: 'invalid-merge' }
	const moved = moveInstructionSection(text, path, from, keep)
	if (moved === undefined) return undefined
	if (moved.status === 'invalid-destination') return { status: 'invalid-merge' }
	if (moved.status !== 'rewritten') return moved
	const movedPath = `${keptSection.idPath}/${fromSection.id}`
	const pointed = rewriteEdges(moved.text, path, keptSection.idPath, fromSection.idPath, movedPath, 'section')
	if (pointed === undefined) return { status: 'not-found' }
	const dropped = dropId(pointed, path, movedPath)
	if (dropped === undefined) return { status: 'not-found' }
	const rewritten = rewriteEdges(dropped, path, keptSection.idPath, fromSection.idPath, movedPath, 'nested')
	if (rewritten === undefined) return { status: 'not-found' }
	const checked = parseInstructionFile(rewritten, path)
	if (checked?.problems.some((problem) => problem.code === 'duplicate-id')) return { status: 'duplicate-id' }
	return { status: 'rewritten', text: rewritten }
}

function parentPath(section: InstructionSection): string | undefined {
	if (section.idPath === undefined) return undefined
	return section.idPath.includes('/') ? section.idPath.slice(0, section.idPath.lastIndexOf('/')) : undefined
}

function dropId(text: string, path: string, address: string): string | undefined {
	const deleted = deleteInstructionId(text, path, address)
	if (deleted === undefined || deleted.status !== 'rewritten') return undefined
	return deleted.text
}

function rewriteEdges(
	source: string,
	path: string,
	keptPath: string,
	fromPath: string,
	movedPath: string,
	scope: 'section' | 'nested',
): string | undefined {
	const model = parseInstructionFile(source, path)
	if (model === undefined) return undefined
	const spans: { start: number; end: number; text: string }[] = []
	for (const edge of model.edges) {
		if (edge.path !== model.path || edge.id === undefined) continue
		const match = matchAddress(model, edge.id)
		const declared =
			match.status === 'found'
				? match.kind === 'section'
					? model.sections[match.index]?.idPath
					: model.entries?.[match.index]?.idPath
				: undefined
		const nextPath =
			scope === 'section'
				? sectionTarget(edge.id, declared, keptPath, fromPath, movedPath)
				: nestedTarget(declared, keptPath, movedPath)
		if (nextPath === undefined) continue
		const nextTarget = rewriteTarget(edge.target, nextPath)
		if (nextTarget === edge.target) continue
		const lineStart = lineOffset(source, edge.line)
		const start = source.indexOf(edge.target, lineStart)
		if (start < 0) return undefined
		spans.push({ start, end: start + edge.target.length, text: nextTarget })
	}
	let next = source
	for (const span of spans.sort((a, b) => b.start - a.start))
		next = `${next.slice(0, span.start)}${span.text}${next.slice(span.end)}`
	return next
}

function sectionTarget(
	address: string,
	declared: string | undefined,
	keptPath: string,
	fromPath: string,
	movedPath: string,
): string | undefined {
	if (declared === movedPath || declared === fromPath) return keptPath
	if (address === fromPath || address === movedPath || address.endsWith(`/${fromPath.split('/').at(-1)}`))
		return keptPath
	return undefined
}

function nestedTarget(declared: string | undefined, keptPath: string, movedPath: string): string | undefined {
	if (declared === undefined) return undefined
	if (declared.startsWith(`${movedPath}/`)) return `${keptPath}/${declared.slice(movedPath.length + 1)}`
	if (declared.startsWith(`${keptPath}/`) && declared !== keptPath) return declared
	return undefined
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
