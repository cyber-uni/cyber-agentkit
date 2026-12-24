import { parseDocument } from 'yaml'
import { frontMatterBlock, repeatedDeclaration, writtenDeclarations } from './front-matter.js'
import type { InstructionHome } from './instruction-home.js'
import type { InstructionModel } from './instruction-model.js'
import { parseInstructionFile } from './parse-instruction-file.js'

/** The problem of a file whose front matter writes a declaration twice, on the line of the second one. */
export type RepeatedDeclaration = { code: 'repeated-declaration'; message: string; line: number }

/** A file that has no model because its front matter writes a declaration twice: which file, and where. */
export type InstructionRepeatedDeclaration = {
	status: 'repeated-declaration'
	path: string
	message: string
	line: number
}

/** Why a file has no model. */
export type InstructionNoModel = { status: 'not-opted-in' } | InstructionRepeatedDeclaration

const blockOf = (text: string) => frontMatterBlock(text.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n'))

/**
 * The problem of a file whose front matter writes one declaration of a short key twice (instruction-model/imports R5).
 * Such a file has no model, and that is not because it does not opt in, so whoever finds no model asks this first.
 */
export function findRepeatedDeclaration(text: string): RepeatedDeclaration | undefined {
	const block = blockOf(text)
	const found = block && repeatedDeclaration(block)
	return (
		found && {
			code: 'repeated-declaration',
			message: `the front matter writes \`${found.key}\` twice, so it cannot be read, and neither is anything else in the file; keep one of them`,
			line: found.line,
		}
	)
}

/** Why a file `parseInstructionFile` finds no model in has none (instruction-model/imports R5). */
export function whyNoModel(text: string, path: string): InstructionNoModel {
	const found = findRepeatedDeclaration(text)
	return found === undefined
		? { status: 'not-opted-in' }
		: { status: 'repeated-declaration', path, message: found.message, line: found.line }
}

/**
 * The first of the files beside `home` that has no model because its front matter writes a declaration twice.
 * Whether such a file uses a declaration of the home file cannot be told, so a change or a trace names it instead of
 * passing it over as one that did not opt in (instruction-model/imports R5, R15).
 */
export function repeatedAmong(
	home: InstructionHome,
	others: readonly { path: string; text: string }[],
): InstructionRepeatedDeclaration | undefined {
	for (const { path, text } of others) {
		const why = home.fileOf(path) === home.fileOf(home.path) ? undefined : whyNoModel(text, path)
		if (why?.status === 'repeated-declaration') return why
	}
	return undefined
}

/**
 * What a lookup answers for a file that is there: its model, or that it has none because its front matter writes a
 * declaration twice.
 */
export function instructionLookup(
	text: string,
	path: string,
): { model: InstructionModel | undefined; repeated?: true } {
	const model = parseInstructionFile(text, path)
	return model === undefined && findRepeatedDeclaration(text) ? { model, repeated: true } : { model }
}

/**
 * The front matter of a file `findRepeatedDeclaration` finds a problem in, read past that problem, for a hash that has to
 * change with every key in it. The reader keeps one of two equal keys, so each declaration is also given as it is
 * written. `undefined` for a file with no such problem.
 */
export function readPastRepeatedDeclaration(text: string): Record<string, unknown> | undefined {
	const block = blockOf(text)
	if (!block || repeatedDeclaration(block) === undefined) return undefined
	const value: unknown = parseDocument(block.raw).toJS()
	const front = typeof value === 'object' && value !== null && !Array.isArray(value) ? value : {}
	const declarations = writtenDeclarations(block.raw).map(({ start, end }) => block.raw.slice(start, end).trimEnd())
	return { ...front, 'declarations as written': declarations }
}
