import type { InstructionModel, InstructionRange } from './instruction-model.js'
import { type AddressMatch, addressMatcher, matchAddress } from './section-address.js'

/** Which declaration of a file: a section or an entry, by its index in the model. */
export type DeclarationIndex = { kind: 'section' | 'entry'; index: number }

/** A declaration of a model with an id: where it is, the id, its full id path, and its text. */
export type Declaration = DeclarationIndex & {
	id: string
	idPath: string
	namespace?: string
	range: InstructionRange
}

export type FoundDeclaration =
	| ({ status: 'found' } & Declaration)
	| { status: 'not-found' }
	| { status: 'ambiguous'; paths: string[] }

/** Finds the declaration an address names. */
export const findDeclaration = (model: InstructionModel, address: string): FoundDeclaration =>
	declarationOf(model, matchAddress(model, address))

/** `findDeclaration` for many addresses of one model. */
export function declarationFinder(model: InstructionModel): (address: string) => FoundDeclaration {
	const match = addressMatcher(model)
	return (address) => declarationOf(model, match(address))
}

function declarationOf(model: InstructionModel, match: AddressMatch): FoundDeclaration {
	if (match.status === 'none') return { status: 'not-found' }
	if (match.status === 'ambiguous') return match
	const section = match.kind === 'section' ? model.sections[match.index] : undefined
	const declared = section ?? model.entries?.[match.index]
	if (declared?.id === undefined || declared.idPath === undefined) return { status: 'not-found' }
	return {
		...match,
		id: declared.id,
		idPath: declared.idPath,
		range: declared.range,
		...(section?.namespace === undefined ? {} : { namespace: section.namespace }),
	}
}
