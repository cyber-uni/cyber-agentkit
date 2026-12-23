import type { InstructionVersion } from './annotations.js'
import type { InstructionTarget } from './parse-target.js'

/** Where a section or an entry sits in the LF-normalized text, with a leading BOM dropped: character offsets (end exclusive) and 1-based lines. */
export type InstructionRange = { start: number; end: number; startLine: number; endLine: number }

/** One heading of the file and what follows it, up to the next heading. */
export type InstructionSection = {
	/** The heading text, without its `#` marks. */
	heading: string
	/** The heading level, 1 to 6. */
	level: number
	/** The declared id, when the section declares a valid one. */
	id?: string
	/** The plugin's name written before the id as `<plugin>:<id>`; only the always-loaded profile has one, and only on a section with no ancestor that has an id. `id` is the bare id. */
	namespace?: string
	/** The ids of the section's ancestors that declare one, outermost first, then its own, joined by `/`; absent when it has no id. The first id carries its namespace as `<plugin>:<id>`. */
	idPath?: string
	range: InstructionRange
}

export type InstructionEdgeStatus = 'resolved' | 'unresolved' | 'unchecked'
export type InstructionEdgeReason =
	| 'missing-section'
	| 'ambiguous'
	| 'missing-file'
	| 'missing-reference'
	| 'not-opted-in'
	/** Its file has no model, as its front matter writes a declaration twice (instruction-model/imports R5). */
	| 'repeated-declaration'
	| 'invalid-target'
	/** Its short key is declared, and the declaration cannot be used (instruction-model/imports R6). */
	| 'unusable-short-key'
	/** Its short key names a URL, and what follows the `#` is no name of a part of a page (instruction-model/imports R7). */
	| 'invalid-url-address'

/** A paragraph or a list item (an entry, instruction-model K12) that carries an annotation. */
export type InstructionEntry = {
	/** `paragraph`, or `list-item` for an item of a list (a nested one too). */
	kind: 'paragraph' | 'list-item'
	/** The declared id, when the entry declares a valid one; it may hold `.` and takes no namespace. */
	id?: string
	/**
	 * Its address (K13): the id path of the nearest section with an id at or above it, then `/` and the id; the id alone
	 * for an entry of the file root. Absent when it has no id.
	 */
	idPath?: string
	/** The index in `sections` of the section it sits in; absent for an entry before the first heading. */
	section?: number
	/** The 1-based line its text starts on. */
	line: number
	/** Its source range (R57): the paragraph's lines, or the whole list item with what is nested in it. */
	range: InstructionRange
}

/** A `depends` item: the file or the section of a file that the source depends on. */
export type InstructionEdge = {
	/** The index in `sections` of the section that declares it, or that holds the entry that does; absent for an edge of the whole file. */
	section?: number
	/** The index in `entries` of the entry that declares it; absent for an edge of a section or of the whole file. */
	entry?: number
	/** The target as written; for a member of a group, such as `a.md#{R1, R2}`, the target it stands for, `a.md#R1`. */
	target: string
	/** The whole group as written, when the edge is one member of it. */
	group?: string
	/** The short key the target is written with (instruction-model K17). `path`, `reference`, `id`, and `parsed` are then those of the target it stands for. */
	key?: string
	/** The target a short key and the address after it stand for, such as `references/ctl.md#R4` for `ctl#R4`; for a URL, the URL as declared, with the address in `address`. Absent without a usable short key. */
	standsFor?: string
	/** The part of a page a use of a short key for a URL names, such as `Key_Terms` for `web#Key_Terms`: kept beside the URL and never looked for (instruction-model/imports R7). */
	address?: string
	/** The target read as the grammar's: a URL, a `ref:` reference, a path with an optional address, or the asset a short key names. */
	parsed: InstructionTarget
	/**
	 * The file it names, relative to the folder the files are read from; the file's own path for a `#id` target. A URL
	 * and a reference edge keep the item as written: they name no file of the folder.
	 */
	path: string
	/** The name of the reference a `ref:<name>` or `ref:<name>#<id>` item names. Such an edge names no file and is never resolved against a path. */
	reference?: string
	/** The address of the section it names (an id, an id path, or its trailing part), when it names one. */
	id?: string
	/** `unchecked` is an edge to another file that nothing has looked up yet. */
	status: InstructionEdgeStatus
	reason?: InstructionEdgeReason
	line: number
}

/**
 * A mention: a target with an address in square brackets in the text, such as `[#R4]`. It names a declaration as an edge
 * does and is found and rewritten the same way, but the text does not depend on what it names. `section` and `entry` are
 * those it sits in.
 */
export type InstructionMention = InstructionEdge & {
	/** Where its target is written, without the brackets; for a member of a group, its address or the range that takes it in. */
	range: InstructionRange
}

/** A declaration of a short key (instruction-model K18): what a file imports or implements, and the key it gives it. */
export type InstructionDeclaration = {
	/** The short key; absent for the line the reference system reads, `implements: <id>@<version>` (instruction-model/imports R14). */
	key?: string
	/** `implements` also says that the file fulfils what the target asks for. */
	kind: 'import' | 'implements'
	/** The target as written; `ref:<id>@<version>` for the reference system's own line. */
	target: string
	/** The target read as the grammar's, without a version. */
	parsed: InstructionTarget
	/** The file it names, relative to the folder the files are read from, when it names one. */
	path?: string
	/** The reference it names, without its version, when it names one. */
	reference?: string
	/** The version of the reference an implements names, when it names one. */
	version?: string
	/** `unchecked` when nothing has looked for the file, or when it names a URL, a reference, or an asset. */
	status: InstructionEdgeStatus
	reason?: InstructionEdgeReason
	line: number
}

/** An annotation key (one `key: value` part, instruction-model K16) the reader does not act on, kept with where it sits. */
export type InstructionKey = {
	key: string
	values: string[]
	/** The index in `sections` of the section it sits in; absent for a key of the whole file. */
	section?: number
	/** The index in `entries` of the paragraph or list item it annotates; absent for one of a section or of the whole file. */
	entry?: number
	line: number
}

export type InstructionProblemCode =
	| 'duplicate-id'
	| 'invalid-id'
	| 'extra-id'
	| 'unresolved-edge'
	/** A mention that names nothing. */
	| 'unresolved-mention'
	/** A warning: text that reads as a mention and that Markdown takes as a link or a link definition, such as `[#R4](note)`. */
	| 'hidden-mention'
	| 'reserved-syntax'
	| 'trailing-text'
	/** A warning: a bare version after a heading or an entry, where the language reads none (instruction-model R51). */
	| 'unplaced-version'
	/** An error: `metadata.ail` is not the string `"1.0"`, the one version the reader knows (instruction-model R2). */
	| 'unknown-version'
	/** A warning: a tagged comment that follows nothing it can describe, so it is skipped (instruction-model R43). */
	| 'unplaced-annotation'
	/** A warning: a part of a tagged comment the reader could not read, such as a `;` in a value; the keys beside it are kept (instruction-model R7, D3). */
	| 'malformed-annotation'
	/** A warning: a tagged comment with no part the reader can read, so it is no annotation and is left as written (the design's Leniency). */
	| 'unreadable-annotation'
	/** A short key declared a second time in the file (instruction-model/imports R4). */
	| 'duplicate-short-key'
	/** A declaration whose name is no short key (instruction-model/imports R3). */
	| 'invalid-short-key'
	/** A declaration that names no one whole target (instruction-model/imports R6). */
	| 'invalid-declaration'
	/** An import that names a version (instruction-model/imports R13). */
	| 'import-version'
	/** A declared file that is not there (instruction-model/imports R8). */
	| 'missing-declared-file'
	/** Front matter that writes one declaration twice, so it cannot be read and the file has no model (instruction-model/imports R5). */
	| 'repeated-declaration'
	/** A warning: a declaration that names an asset, which is not supported yet (instruction-model/imports R9). */
	| 'unsupported-asset'
	/** A warning: a tool's key in the opt-in comment (instruction-model/imports R16). */
	| 'misplaced-tool-key'
	/** An `info`: a managed region at the end of the file is part of no section (instruction-model R40). */
	| 'excluded-region'

/** Something a check can report: it is in the model and does not stop the file from being read. */
export type InstructionProblem = {
	code: InstructionProblemCode
	message: string
	section?: number
	/** For an `unresolved-edge` or an `unresolved-mention`: why it names nothing. */
	reason?: InstructionEdgeReason
	line: number
}

/**
 * What one section with an id covers. `ranges` is the text it owns: its own, and that of the descendant sections that
 * declare no id. `reach` is what an edge to it reaches: its own text and every subsection under it, including those
 * with an id of their own.
 */
export type InstructionOwnership = { section: number; ranges: InstructionRange[]; reach: InstructionRange }

/**
 * Who owns the text of the file. A section with an id owns its own text and its descendants' that have no id of their
 * own; a descendant with an id is not owned (the current rule, which may change). The root owns the preamble before
 * the first heading, and the top-level sections that have no id and no ancestor with one.
 */
export type InstructionOwnedRanges = { root: InstructionRange[]; sections: InstructionOwnership[] }

/** What an opted-in instruction file is read into. */
export type InstructionModel = {
	/** The file's path, as given to the reader. */
	path: string
	/** The declared language version, such as `1.0`. */
	version: string
	/** The version read as dotted numbers. Absent when the written version is not one, such as `null`. */
	parsedVersion?: InstructionVersion
	/** Where the file declared it: the `metadata.ail` of its frontmatter, or the version of the annotation before its first heading. */
	optIn: 'frontmatter' | 'comment'
	sections: InstructionSection[]
	edges: InstructionEdge[]
	/** The declarations of short keys, in file order, that can be used; absent when there is none. */
	declarations?: InstructionDeclaration[]
	/** The annotation keys the reader does not act on (instruction-model K16), such as `toc` or another tool's `sdd.state`. */
	keys: InstructionKey[]
	/** The paragraphs and list items that carry an annotation (instruction-model K12); absent when there are none. */
	entries?: InstructionEntry[]
	/** The mentions in the text, in file order; absent when there is none. */
	mentions?: InstructionMention[]
	problems: InstructionProblem[]
	owned: InstructionOwnedRanges
	/** Where the managed regions that end the file begin (character offset and 1-based line), when the file holds any. */
	trailingRegion?: { start: number; startLine: number }
}
