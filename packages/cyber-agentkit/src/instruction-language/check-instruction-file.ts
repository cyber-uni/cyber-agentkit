import { coreKeys, isPrefixedKey } from './annotations.js'
import type { InstructionEdgeReason, InstructionModel, InstructionProblemCode } from './instruction-model.js'
import { deprecatedLanguageVersion, languageVersion, optInKey } from './language-version.js'
import { findMissedOptIn } from './missed-opt-in.js'
import { parseInstructionFile } from './parse-instruction-file.js'
import { findRepeatedDeclaration } from './repeated-declaration.js'
import { type InstructionAssetLookup, type InstructionFileLookup, resolveInstructionEdges } from './resolve-edges.js'

/** The problems that break an id or an edge; every other problem is a warning. */
const failingCodes: readonly InstructionProblemCode[] = [
	'duplicate-id',
	'invalid-id',
	'unresolved-edge',
	'unresolved-mention',
	'unknown-version',
	'duplicate-short-key',
	'invalid-short-key',
	'invalid-declaration',
	'import-version',
	'missing-declared-file',
	'repeated-declaration',
	'conflicting-annotation',
	'state-without-id',
	'missing-state',
	'missing-source',
	'broken-seal',
]

/** The warnings `strict` leaves as warnings: a file on the deprecated version passes until the alias is dropped (instruction-check R52). */
const neverFailingCodes: readonly InstructionCheckProblem['code'][] = ['deprecated-version']

/** A problem of the file as the check reports it: where it is, and whether it fails the check or only warns. */
export type InstructionCheckProblem = {
	severity: 'error' | 'warning' | 'info'
	/** A problem the model holds, `unknown-key` for an annotation key the reader does not know, or `unplaced-key` for a core key where it has no effect, `deprecated-version` for a file that declares the deprecated version, or `missed-opt-in` for `ail` comments in a file that does not opt in. */
	code: InstructionProblemCode | 'unknown-key' | 'unplaced-key' | 'deprecated-version' | 'missed-opt-in'
	message: string
	/** The index in the model's `sections` of the section it sits in; absent for one of the whole file. */
	section?: number
	/** For an `unresolved-edge` or an `unresolved-mention`: why it names nothing, such as `ambiguous` when it names more than one section. */
	reason?: InstructionEdgeReason
	/** The 1-based line of the file. */
	line: number
}

/** What checking a file answers. A file that does not opt in is not checked; `missed` warns when its `ail` comments show it was meant to. */
export type InstructionCheck =
	| { optedIn: false; missed?: InstructionCheckProblem }
	| { optedIn: true; failing: InstructionCheckProblem[]; warnings: InstructionCheckProblem[] }

/** `strict` makes a warning fail the check too, except one of a deprecated version; an `info` problem asks nothing of the author, and never does. */
export type InstructionCheckOptions = {
	strict?: boolean | undefined
	/** Without it an edge to an asset stays unchecked. */
	assets?: InstructionAssetLookup | undefined
}

/**
 * Checks the text of an instruction file: its problems, split into failing ones (an id declared twice, an id that is
 * not a name, an edge or a mention of nothing, a version the reader does not know) and warnings. `lookup` finds the other files its edges name; without it an edge to
 * another file stays unchecked. With `strict`, a warning, except one of a deprecated version, is among the failing ones and keeps its severity. It is pure and changes nothing.
 */
export function checkInstructionFile(
	text: string,
	path: string,
	lookup?: InstructionFileLookup,
	options?: InstructionCheckOptions,
): InstructionCheck {
	const parsed = parseInstructionFile(text, path)
	if (parsed) return checkInstructionModel(parsed, lookup, options)
	const repeated = findRepeatedDeclaration(text)
	if (repeated) return { optedIn: true, failing: [{ severity: 'error', ...repeated }], warnings: [] }
	const missed = findMissedOptIn(text)
	return missed
		? { optedIn: false, missed: { severity: 'warning', code: 'missed-opt-in', ...missed } }
		: { optedIn: false }
}

/**
 * Checks the model of an opted-in file as `checkInstructionFile` checks its text, for a caller that has read the text
 * already and so does not read it twice.
 */
export function checkInstructionModel(
	parsed: InstructionModel,
	lookup?: InstructionFileLookup,
	{ strict = false, assets }: InstructionCheckOptions = {},
): Extract<InstructionCheck, { optedIn: true }> {
	const { problems, keys } = resolveInstructionEdges(parsed, lookup, undefined, assets)
	const all: InstructionCheckProblem[] = [
		...problems.map((p) => ({
			severity: failingCodes.includes(p.code)
				? ('error' as const)
				: p.code === 'excluded-region'
					? ('info' as const)
					: ('warning' as const),
			...p,
		})),
		// A bare key the reader does not know is kept in `keys`; a prefixed key is another tool's and never warns (instruction-
		// model K14), and reserved syntax already carries a `reserved-syntax` problem. A core key that is kept sits where it has
		// no effect: an `id` outside a section or an entry.
		...keys
			.filter((one) => !isPrefixedKey(one.key))
			.map((one) => ({
				severity: 'warning' as const,
				...(coreKeys.includes(one.key)
					? {
							code: 'unplaced-key' as const,
							message: `the annotation \`${one.key}\` sits ${one.section === undefined ? 'outside a section' : 'inside a section'}, where it has no effect, so it is not read`,
						}
					: {
							code: 'unknown-key' as const,
							message: `the annotation key \`${one.key}\` is not known, so it is kept and not acted on`,
						}),
				...(one.section === undefined ? {} : { section: one.section }),
				line: one.line,
			})),
		...(parsed.version === deprecatedLanguageVersion ? [deprecatedVersion(parsed)] : []),
	]
	const fails = ({ severity, code }: InstructionCheckProblem) =>
		severity === 'error' || (strict && severity === 'warning' && !neverFailingCodes.includes(code))
	const byLine = (a: InstructionCheckProblem, b: InstructionCheckProblem) => a.line - b.line
	return {
		optedIn: true,
		failing: all.filter(fails).sort(byLine),
		warnings: all.filter((p) => !fails(p)).sort(byLine),
	}
}

/**
 * The warning of a file on the deprecated version. The check adds it, and the model holds no problem of it, so what
 * reads a file its reader cannot edit, such as `reference load`, stays quiet.
 */
function deprecatedVersion({ optIn, versionLine }: InstructionModel): InstructionCheckProblem {
	const fix =
		optIn === 'frontmatter' ? `\`${optInKey}\` (quoted, as a string)` : `\`${languageVersion}\` in the opt-in comment`
	return {
		severity: 'warning',
		code: 'deprecated-version',
		message: `the language version \`${deprecatedLanguageVersion}\` is deprecated and read as \`${languageVersion}\`, so write ${fix}`,
		line: versionLine,
	}
}
