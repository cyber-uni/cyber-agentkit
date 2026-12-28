import type { InstructionModel } from './instruction-model.js'
import { citedAs, type InstructionReferenceOf, overridesAmong } from './overrides.js'
import { type InstructionRepeatedDeclaration, whyNoModel } from './repeated-declaration.js'
import { normalizePath } from './resolve-edges.js'

/**
 * The real path of the file at `path`, or `path` when nothing is there. Two paths with one real path are two names of
 * one file, such as a symlink and what it points to. The library reads no file, so the caller tells it.
 */
export type InstructionRealPath = (path: string) => string

/** A home file before its declarations change. Every use is matched against it, so none is matched halfway through. */
export type InstructionHome = {
	path: string
	model: InstructionModel
	/** Its text, with `\n` line breaks and no byte order mark. */
	text: string
	/** The keys the caller names beside `from` whose items follow a change (instruction-trace K3). */
	cites: readonly string[]
	/** What two names of one file have in common. */
	fileOf: (path: string) => string
	/** The other names the file at `path` was given by. */
	otherNames: (path: string) => string[]
	/** Tells what reference a file answers; a caller that gives none has no overrides among the files. */
	referenceOf?: InstructionReferenceOf | undefined
	/** What an override cites the home file by, such as `acme/checklist`. */
	reference?: string | undefined
	/** The named files that are overrides of the home file. */
	overrides: readonly { path: string; text: string }[]
	/** The named files for which that cannot be told. */
	unclear: readonly string[]
	isOverride: (path: string) => boolean
}

/** The home file at `path`, among the other files the caller named. Without `realPath` each path is a file of its own. */
export function instructionHome(
	path: string,
	model: InstructionModel,
	others: readonly { path: string; text: string }[],
	realPath: InstructionRealPath = (path) => path,
	text = '',
	cites: readonly string[] = [],
	referenceOf?: InstructionReferenceOf,
): InstructionHome {
	const files = new Map<string, string>()
	const fileOf = (path: string) => {
		const name = normalizePath(path)
		const file = files.get(name) ?? normalizePath(realPath(name))
		files.set(name, file)
		return file
	}
	const names = [...new Set([path, ...others.map((other) => other.path)].map(normalizePath))]
	const seen = new Set([fileOf(path)])
	const once = others.filter((other) => !seen.has(fileOf(other.path)) && seen.add(fileOf(other.path)))
	const { overrides, unclear } =
		referenceOf === undefined
			? { overrides: [], unclear: [] }
			: overridesAmong({ path, text }, once, (path) => referenceOf(fileOf(path)))
	const overriding = new Set(overrides.map((one) => fileOf(one.path)))
	return {
		path,
		model,
		text,
		cites,
		referenceOf,
		...(referenceOf === undefined ? {} : { reference: citedAs(referenceOf(fileOf(path))) }),
		overrides,
		unclear,
		isOverride: (path) => overriding.has(fileOf(path)),
		fileOf,
		otherNames: (path) => names.filter((name) => name !== normalizePath(path) && fileOf(name) === fileOf(path)),
	}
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
