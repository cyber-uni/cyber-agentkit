import type { InstructionVersion } from './annotations.js'
import type { DeclarationKind } from './declaration-keys.js'
import type { InstructionExtendsFunction } from './laid-over.js'
import type { InstructionTarget } from './parse-target.js'
import type { InstructionSealedKey } from './seals.js'
import type { InstructionKeyRanges, InstructionRange } from './source-text.js'
import type { StatementState } from './states.js'

export type { InstructionKeyRanges, InstructionRange }

/** One heading of the file and what follows it, up to the next heading. */
export type InstructionSection = {
	/** The heading text, without its `#` marks. */
	heading: string
	/** The heading level, 1 to 6. */
	level: number
	/**
	 * The section's id: the bold Identifier its heading leads with, else the heading's Markdown anchor, else, for a
	 * section a plugin claims, the plugin's own name for it. Absent only for a heading with no letter in it.
	 */
	id?: string
	/** The plugin that claims the section with the key `plugin`; only the always-loaded profile has one. */
	namespace?: string
	/** The ids of the section's ancestors, outermost first, then its own, joined by `/`. A plugin's claim starts it anew, as `<plugin>:<its name for the section>`. */
	idPath?: string
	/** The same path by heading anchors alone, when a plugin's claim made `idPath` differ from it. */
	anchorPath?: string
	/**
	 * Whether the section is one of its own for a tool that tells sections apart, such as `skill test`: its heading leads
	 * with a bold Identifier, a plugin claims it, or a `depends` of the file names it. An anchor alone does not.
	 */
	unit?: true
	/** The name a tool records it under: the ids of the units above it, then its own, joined by `/`. */
	name?: string
	/** The state written under the heading. */
	state?: StatementState
	/** Where the state word sits, without its parentheses; present with `state`. */
	stateRange?: InstructionRange
	/** Who or what the state came from (the key `from`). */
	from?: string
	/** Where the `from` the model holds is written; present with `from`. */
	fromRanges?: InstructionKeyRanges
	/** The fingerprint of the text its settled state covers (the key `seal`). */
	seal?: string
	/** Where the `seal` the model holds is written; present with `seal`. */
	sealRanges?: InstructionKeyRanges
	/** Where the key `plugin` that claims the section is written; present with `namespace`. */
	pluginRanges?: InstructionKeyRanges
	/** The fingerprint of the text its settled state covers now; only a section with a settled state has one. */
	covered?: string
	/** The statements of the file below that the section leaves out (the key `remove`), in order; absent when there is none. */
	removes?: InstructionRemoval[]
	range: InstructionRange
}

/** One statement of the file below that a section's `remove` names (design D17). It is no edge: the file does not hold it. */
export type InstructionRemoval = {
	/** The statement's id. */
	id: string
	/** The fingerprint of the text it was removed over, from the `over` beside the `remove`. */
	over?: string
	line: number
	/** Where the item writes it: its address, or the range of a group that takes it in. */
	range: InstructionRange
	written: 'address' | 'range'
	/** Where the value of `over` for it is written; present with `over`. */
	overRange?: InstructionRange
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
	/** Its address (K13): the id path of its section, then `/` and the id; the id alone for an entry of the file root. Absent when it has no id. */
	idPath?: string
	/** The same path by heading anchors, when a plugin's claim made `idPath` differ from it. */
	anchorPath?: string
	/** The name a tool records it under: the name of the nearest unit at or above its section, then `/` and the id. */
	name?: string
	/** The state written after its bold Identifier. */
	state?: StatementState
	/** Where the state word sits, without its parentheses; present with `state`. */
	stateRange?: InstructionRange
	/**
	 * The qualifiers written beside its state, such as `beta` under `sdd.grade`, each under the name of its slot; a skipped
	 * slot and one the file does not declare are left out. Absent when there is none.
	 */
	qualifiers?: Record<string, string>
	/** Who or what the state came from (the key `from`). */
	from?: string
	/** Where the `from` the model holds is written; present with `from`. */
	fromRanges?: InstructionKeyRanges
	/**
	 * The fingerprint a statement was sealed with (the key `seal`); only an entry with an id holds one. On a settled state it
	 * says the owner confirmed the text; on any other it records the text as last written, and confirms nothing.
	 */
	seal?: string
	/** Where the `seal` the model holds is written; present with `seal`. */
	sealRanges?: InstructionKeyRanges
	/**
	 * What `seal` should hold now: the fingerprint of its state, its qualifiers, its words, and the tool keys the seal names, then those
	 * names. Only an entry that holds a `seal` has one.
	 */
	covered?: string
	/** The tool keys the `seal` names, each a tool id and a key; present when it names any. */
	sealedKeys?: InstructionSealedKey[]
	/** The fingerprint of the text of the file below it was written over (the key `over`); only an entry with an id holds one. */
	over?: string
	/** Where `over` is written; present with `over`. */
	overRanges?: InstructionKeyRanges
	/** The index in `sections` of the section it sits in; absent for an entry before the first heading. */
	section?: number
	/** The 1-based line its text starts on. */
	line: number
	/** Its source range (R57): the paragraph's lines, or the whole list item with what is nested in it. */
	range: InstructionRange
}

/** A `depends` item: the file or the section of a file that the source depends on. */
export type InstructionEdge = {
	/** `edge` for a `depends` item, `mention` for a mention. */
	kind: 'edge' | 'mention'
	/**
	 * Set for an item of the file's `extends`: a file, or a section of one, that this one is laid over (design D17). These
	 * edges are the list, in its order, lowest first, and each is a dependency of the whole file too.
	 */
	relation?: 'extends'
	/** For an item of `extends`: the known functions of the calls it stands in, outermost first; absent when it stands in none. */
	calls?: InstructionExtendsFunction[]
	/**
	 * Where its target is written; for a member of a group, its address or the range that takes it in. Absent only where
	 * the file's text does not write it: front matter given from outside the text, or a front matter value whose YAML
	 * writing differs from what it reads to.
	 */
	range?: InstructionRange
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
	/** The target read as the grammar's: a URL, a `ref:` reference, a path with an optional address, or an `asset:` asset. */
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
	kind: 'mention'
	/** Where its target is written, without the brackets; for a member of a group, its address or the range that takes it in. */
	range: InstructionRange
}

/** A declaration of a short key (instruction-model K18): what a file imports or implements, and the key it gives it. */
export type InstructionDeclaration = {
	/** The short key; absent for the line the reference system reads, `implements: <id>@<version>` (instruction-model/imports R14). */
	key?: string
	/** `implements` also says that the file fulfils what the target asks for. */
	kind: DeclarationKind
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

/**
 * An annotation key (one `key: value` part, instruction-model K16) the reader does not act on, kept with where it sits.
 * A tool's own front matter key, `metadata.<tool>.<key>`, is one of the whole file. The ranges are absent only where the
 * file's text does not write the part (see `InstructionEdge.range`); `itemRanges` holds one for each of `values`.
 */
export type InstructionKey = {
	key: string
	values: string[]
	/** From the key's name to the end of its value. */
	range?: InstructionRange
	/** The value as written, with its commas and without the space around it. */
	valueRange?: InstructionRange
	itemRanges?: InstructionRange[]
	/** The index in `sections` of the section it sits in; absent for a key of the whole file. */
	section?: number
	/** The index in `entries` of the paragraph or list item it annotates; absent for one of a section or of the whole file. */
	entry?: number
	line: number
}

/** The problem a `remove` or an `over` with no effect is reported as. */
export const unusableOverride = 'unusable-override' as const

export type InstructionProblemCode =
	| 'duplicate-id'
	| 'invalid-id'
	| 'extra-id'
	/** A warning: the key `id`, which the language no longer reads; `instruction format` takes it out. */
	| 'removed-id-key'
	/** A warning: two comments of the language on one block; `instruction format` merges them. */
	| 'multiple-comments'
	/** An error: two comments on one block that disagree, such as on two seals. */
	| 'conflicting-annotation'
	/** An error: a state on text that has no id. */
	| 'state-without-id'
	/** An error: `ail.qualifiers` names a slot that is not `<tool>.<key>`, or names one twice. */
	| 'invalid-qualifiers'
	/** An error: a qualifier in a slot the file does not declare. */
	| 'undeclared-qualifier'
	/** An error: qualifiers on a section's state, which takes none, in a file that declares qualifiers. */
	| 'section-qualifier'
	/** An error: a bold ID under a section with a state, and no state of its own. */
	| 'missing-state'
	/** A warning: a state line with text right under it, which does not count. */
	| 'joined-state'
	/** A warning: a state right after a heading's bold ID, where none counts: it goes on its own line under the heading. */
	| 'state-in-heading'
	/** An error: a derived or borrowed state with no `from`. */
	| 'missing-source'
	/** A warning: an approved, decided, or accepted state with no `from`. */
	| 'unrecorded-source'
	/** An error: the text a seal covers, a settled section's or a statement's, no longer matches it. */
	| 'broken-seal'
	/** A warning: a section with a settled state and no seal, so a change to its text goes unseen. */
	| 'unsealed-section'
	| 'unresolved-edge'
	/** A mention that names nothing. */
	| 'unresolved-mention'
	/** A warning: text that reads as a mention and that Markdown takes as a link or a link definition, such as `[#R4](note)`. */
	| 'hidden-mention'
	| 'reserved-syntax'
	| 'trailing-text'
	/** A warning: a bare version after a heading or an entry, where the language reads none (instruction-model R51). */
	| 'unplaced-version'
	/** An error: the opt-in holds no version the reader knows, or front matter holds it as something other than a string (instruction-model R62). */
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
	/** A declared file or asset that is not there (instruction-model/imports R8, R9). */
	| 'missing-declared-file'
	/** Front matter that writes one declaration twice, so it cannot be read and the file has no model (instruction-model/imports R5). */
	| 'repeated-declaration'
	/** An error: `extends` names a file twice, or a whole file and a section of it (statement-override R270). */
	| 'repeated-extends'
	/** An error: a call in `extends` that means nothing (statement-override R291, R292). */
	| 'invalid-extends-call'
	/** A warning: a `remove` or an `over` that has no effect where it stands, or whose value cannot be read (instruction-model R68). */
	| 'unusable-override'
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
	/** The declared language version, such as `0.1`. */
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
	/** The slot names `metadata.ail.qualifiers` declares, in order; absent when the file has none. */
	qualifiers?: string[]
	/** The paragraphs and list items that carry an annotation (instruction-model K12); absent when there are none. */
	entries?: InstructionEntry[]
	/** The mentions in the text, in file order; absent when there is none. */
	mentions?: InstructionMention[]
	problems: InstructionProblem[]
	owned: InstructionOwnedRanges
	/** Where the managed regions that end the file begin (character offset and 1-based line), when the file holds any. */
	trailingRegion?: { start: number; startLine: number }
}
