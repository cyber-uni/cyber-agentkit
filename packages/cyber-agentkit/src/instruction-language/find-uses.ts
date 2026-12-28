import { citationsOf, type InstructionCitation } from './cited-uses.js'
import type { InstructionHome } from './instruction-home.js'
import type { InstructionEdge, InstructionMention, InstructionModel } from './instruction-model.js'
import { parseInstructionFile } from './parse-instruction-file.js'
import { pathFrom } from './resolve-edges.js'
import { matchAddress, splitNamespace } from './section-address.js'

/** A use of a declaration of the home file, the file whose declarations change: a `depends` edge or a mention of it. */
export type InstructionUse = {
	edge: InstructionEdge | InstructionMention
	/** The address as it is written. */
	address: string
	kind: 'section' | 'entry'
	/** The full id path of the declaration it names. */
	idPath: string
	/** Set on an item of a cited key, which is no edge and no mention. */
	cite?: Pick<InstructionCitation, 'key' | 'written' | 'place'>
}

/** One file a rewrite reads or answers. */
export type InstructionFileText = { path: string; text: string }

/** Every use, in the file `model` was read from `source`, of a declaration of `home`: edges, mentions, cited items. */
export function usesOf(source: string, model: InstructionModel, home: InstructionHome): InstructionUse[] {
	const homeFile = home.fileOf(home.path)
	const names = home.otherNames(model.path)
	const isOverride = home.reference !== undefined && home.isOverride(model.path)
	// A relative path is read from each name the file was given by, as `check` reads it there.
	const reaches = ({ path, parsed }: InstructionEdge) =>
		home.fileOf(path) === homeFile ||
		(parsed.kind === 'path' &&
			parsed.file !== '' &&
			names.some((name) => home.fileOf(pathFrom(name, parsed.file)) === homeFile))
	const used = (edge: InstructionEdge | InstructionMention): InstructionUse[] => {
		if (edge.id === undefined) return []
		// A `ref:` names a reference, not a file, but in an override of the home file it is that file it names.
		if (edge.reference === undefined ? !reaches(edge) : !isOverride || edge.reference !== home.reference) return []
		return declaredIn(edge, edge.id)
	}
	// A plain `#R2` that its file does not declare names, in an override, the statement of the file below, as a load
	// reads it (instruction-model/trace-across-files R18).
	const namesBelow = ({ target, key, reference, relation, id }: InstructionEdge | InstructionMention) =>
		isOverride &&
		key === undefined &&
		reference === undefined &&
		relation === undefined &&
		id !== undefined &&
		target.startsWith('#') &&
		matchAddress(model, id).status !== 'found'
	const declaredIn = (edge: InstructionEdge | InstructionMention, id: string): InstructionUse[] => {
		const match = matchAddress(home.model, id)
		if (match.status !== 'found') return []
		const declared = match.kind === 'section' ? home.model.sections[match.index] : home.model.entries?.[match.index]
		if (declared?.idPath === undefined) return []
		return [{ edge, address: id, kind: match.kind, idPath: declared.idPath }]
	}
	return [
		...[...model.edges, ...(model.mentions ?? [])].flatMap((edge) =>
			namesBelow(edge) ? declaredIn(edge, edge.id as string) : used(edge),
		),
		...citationsOf(source, model.path, home.cites).flatMap(({ edge, ...cite }) =>
			used(edge).map((use) => ({ ...use, cite })),
		),
	]
}

/** Whether an id path is the one of a declaration, or of something in it. */
export function under(path: string, ancestor: string): boolean {
	return path === ancestor || path.startsWith(`${ancestor}/`)
}

/** Where the address of a use writes the id of the declaration at `idPath`: its place among the ids of the address. */
export function writtenAt(use: InstructionUse, idPath: string): number | undefined {
	if (!under(use.idPath, idPath)) return undefined
	const depth = (path: string) => splitNamespace(path).rest.split('/').length
	const at = depth(idPath) - 1 - (depth(use.idPath) - depth(use.address))
	return at < 0 ? undefined : at
}

/** The full id path a use has once what is at `from` is at `to`, when the use names a declaration there. */
export function followed(use: InstructionUse, from: string, to: string): string | undefined {
	return under(use.idPath, from) ? `${to}${use.idPath.slice(from.length)}` : undefined
}

/** The address of a use once the declaration at `idPath` is `nextId`, when the address writes that declaration's id. */
export function renamedAddress(use: InstructionUse, idPath: string, nextId: string): string | undefined {
	const at = writtenAt(use, idPath)
	if (at === undefined) return undefined
	const { namespace, rest } = splitNamespace(use.address)
	const ids = rest.split('/')
	ids[at] = nextId
	return `${namespace === undefined ? '' : `${namespace}:`}${ids.join('/')}`
}

/** The named files other than `home` that opt in, each once. */
export function otherFiles<File extends InstructionFileText>(home: InstructionHome, others: readonly File[]): File[] {
	const seen = new Set([home.fileOf(home.path)])
	return others.filter((other) => {
		const file = home.fileOf(other.path)
		if (seen.has(file) || parseInstructionFile(other.text, other.path) === undefined) return false
		seen.add(file)
		return true
	})
}
