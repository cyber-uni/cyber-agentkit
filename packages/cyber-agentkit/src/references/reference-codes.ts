import type { ReferenceLayer } from './reference-layers.js'

/**
 * Every code a reference command or library function emits, and this table is its one home: one code,
 * one kind, one description (R104). Adding a code is not breaking; removing or renaming one is.
 *
 * A kind fixes the exit value of a command that ends on the code (R43): a name `status` and a
 * `notice` are answers (exit 0), a `refused` request is a state of the files (exit 1), a `usage`
 * error is a wrong invocation (exit 2), and a `warning` never changes the exit value.
 *
 * A failed `check` is an entry in its result, not a code here: its `check` is the check's name.
 */
export const referenceCodes = {
	'reference-missing': {
		kind: 'status',
		when: 'no tier holds the name, or the plugin a qualified name asks for is not installed (UC1.1)',
	},
	'reference-removed': { kind: 'status', when: 'a `missing` name a `remove` turned off (UC1.1, R49)' },
	'reference-ambiguous': {
		kind: 'status',
		when: 'contributions that cannot be put in one order, or a name two names list as an alias (UC1.2, R98)',
	},
	'reference-invalid': { kind: 'status', when: 'not a name (UC1.3, R1)' },
	'frontmatter-invalid': { kind: 'warning', when: 'malformed frontmatter (R105)' },
	'merge-unknown': { kind: 'warning', when: 'an unknown `merge` value (R7)' },
	'marker-unknown': { kind: 'warning', when: 'an unknown merge marker (R7)' },
	'marker-unmatched': { kind: 'warning', when: 'an explicit marker that matches nothing below (R7)' },
	'heading-repeated': { kind: 'warning', when: 'a document repeating a heading (R7)' },
	'remove-body-ignored': { kind: 'warning', when: 'a `remove` with a body (R49)' },
	'extends-invalid': { kind: 'warning', when: 'a malformed `extends` (R106)' },
	'extends-self': { kind: 'warning', when: 'a plugin listing itself (R54)' },
	'extends-reference-missing': {
		kind: 'warning',
		when: 'a `<plugin>/<reference>` step whose plugin is not installed or holds no such reference; `check` fails on it',
	},
	'data-not-merged': {
		kind: 'warning',
		when: 'a TOML or plain-text file that writes `extends`, which is answered whole (only YAML and JSON merge key by key)',
	},
	'data-merge-invalid': {
		kind: 'warning',
		when: 'a YAML or JSON file in a merge that does not parse or is not a mapping',
	},
	'extends-step-not-allowed': {
		kind: 'warning',
		when: "a plugin's or a default's own `extends` naming another reference, which only a managed, local, repo, or user file may pick",
	},
	'extends-step-missing': { kind: 'warning', when: 'a step that cannot be used (R55)' },
	'extends-all-missing': { kind: 'warning', when: 'every step cannot be used (R55)' },
	'extends-not-used': {
		kind: 'warning',
		when: 'a lower `extends` that builds a different stack (R53); picks written under a managed `extends` that builds it (R109)',
	},
	'section-not-held': {
		kind: 'warning',
		when: 'a `sections` entry the plugin does not hold (R52), or an item of `ail.extends` whose address names no section of its file, or more than one (statement-override R271)',
	},
	'extends-item-skipped': {
		kind: 'warning',
		when: 'an item of `ail.extends` that can never name a file a guide is laid over (statement-override R271)',
	},
	'extends-item-repeated': {
		kind: 'warning',
		when: '`ail.extends` naming a file twice, or a whole file and a section of it (statement-override R270)',
	},
	'extends-call-invalid': {
		kind: 'warning',
		when: 'a call in `ail.extends` with no known function, no target, or a merge operation around another (statement-override R291, R292)',
	},
	'extends-written-twice': {
		kind: 'warning',
		when: 'a file with both `ail.extends` and the front matter `extends` (statement-override R272)',
	},
	'extends-rest-not-used': {
		kind: 'warning',
		when: 'a file of which the `extends` or `ail.extends` building the stack takes only sections, and another step would bring in the rest (R246)',
	},
	'statement-unmatched': {
		kind: 'warning',
		when: 'a `remove` or an `over` with nothing to act on (statement-override R257)',
	},
	'statement-changed': {
		kind: 'warning',
		when: 'a statement that is not what an override was written over, or is gone (statement-override R273, R279)',
	},
	'statement-unpinned': {
		kind: 'warning',
		when: 'an override that replaces or removes a statement of the author and does not say what it was written over (statement-override R275)',
	},
	'statement-lost': {
		kind: 'warning',
		when: 'a labelled statement that goes with one an override changes, or with the whole text of a section (statement-override R253, R260)',
	},
	'section-mixed': {
		kind: 'warning',
		when: 'a section of an override with labelled statements and other text (statement-override R252)',
	},
	'citation-removed': {
		kind: 'warning',
		when: 'a citation of a statement a file of the guide removes (statement-override R265)',
	},
	'citation-unresolved': {
		kind: 'warning',
		when: 'a citation that names no place in the guide, or more than one (statement-override R266)',
	},
	'default-not-selected': {
		kind: 'warning',
		when: "a plugin answering over a standalone skill's default with no `extends` naming either, and no own `extends` of the plugin naming `default` (R56)",
	},
	'plugin-changed': {
		kind: 'warning',
		when: 'a plugin changing a reference another plugin owns, with no written `extends` choosing it',
	},
	'plugin-name-shared': {
		kind: 'warning',
		when: 'two plugins of one name holding a reference differently, of which one is read',
	},
	'reference-lock-invalid': {
		kind: 'warning',
		when: 'a `locked` value other than `true` or `false`, which locks nothing',
	},
	'reference-locked': {
		kind: 'warning',
		when: 'a plugin held back from a reference its owner locks, with no written `extends` choosing it',
	},
	'plugin-not-selected': {
		kind: 'warning',
		when: 'a plugin holding the name that the `repo`, `local`, or `user` `extends` building the stack neither places nor declines (R113)',
	},
	'default-folder-missing': { kind: 'warning', when: 'a `--default` folder that does not exist (R41)' },
	'default-in-tier': { kind: 'warning', when: 'a `<name>.default.md` in a tier folder (R51)' },
	'file-ignored': {
		kind: 'warning',
		when: "a second file for a name in one folder, one under an older name beside the new name's included (R67, R97)",
	},
	'format-mismatch': { kind: 'warning', when: 'a Markdown contribution above a non-Markdown one (R68)' },
	'unknown-version': {
		kind: 'warning',
		when: 'a file on an instruction language version this reader does not know, which is merged all the same (R300)',
	},
	'metadata-ignored': {
		kind: 'warning',
		when: 'a misplaced metadata file, or a body, `merge`, or `implements` in one (R94)',
	},
	'project-section-key-ignored': {
		kind: 'warning',
		when: '`merge`, `extends`, `implements`, or `aliases` in a project section, or dropped from one `create --in --template` writes (R27, R110)',
	},
	'interface-not-composed': {
		kind: 'warning',
		when: '`extends`, `merge`, or a higher copy on an interface document (R14)',
	},
	'interface-check': { kind: 'warning', when: 'a loaded document failing its interface check (R37)' },
	'feature-unsupported': {
		kind: 'warning',
		when: 'a blueprint section needing a feature its capability reference, as resolved here, marks `**Unsupported.**` (R147)',
	},
	'base-moved': {
		kind: 'warning',
		when: '`check` on a plugin or default file whose extended base has a newer version (R86)',
	},
	'reference-stale': {
		kind: 'warning',
		when: 'a generated document or project section with a changed or missing source (R101)',
	},
	'reference-renamed': {
		kind: 'warning',
		when: "a name or file under an older name, an interface's older id, or a name a plugin's rename table renames (R96, R97, R120)",
	},
	'rename-invalid': {
		kind: 'warning',
		when: "a plugin's rename table, or an entry of it, that is not a pair of bare reference names (R120)",
	},
	'reference-legacy-format': {
		kind: 'warning',
		when: 'a contribution in a form version 1 wrote and 2.0 retired, which `reference migrate` rewrites (R119)',
	},
	'notice-missing': {
		kind: 'warning',
		when: 'a reference file whose frontmatter has no `notice`, which tells an agent that opens the file by path to resolve the reference with the `reference` skill (#589)',
	},
	'alias-not-used': { kind: 'warning', when: 'an alias a name holds as its own (R98)' },
	'alias-invalid': { kind: 'warning', when: 'an invalid or misplaced alias (R96)' },
	'project-section-not-markdown': {
		kind: 'warning',
		when: 'a Markdown project section for a name whose main document is not Markdown, or a non-Markdown file in a project folder (R99)',
	},
	'reference-hidden': {
		kind: 'warning',
		when: 'a file hidden by a `replace` or `remove` above it: one `create` or `customize` wrote (R26), or one `check` finds (R112)',
	},
	'repo-hides-user': { kind: 'warning', when: "a `user` file this repository's `repo` contribution hides (R26, R112)" },
	'root-missing': { kind: 'refused', when: 'a `--root` that does not exist (R12)' },
	'file-unreadable': {
		kind: 'refused',
		when: 'a `--request` or `--body` file that cannot be read (R81, R82), or a report `check-report` cannot read',
	},
	'contract-not-found': {
		kind: 'refused',
		when: '`excerpt` or `check-report` on a name that is not `found`, is not a contract, or whose `contract:` block is malformed (#474)',
	},
	'party-unknown': {
		kind: 'refused',
		when: '`excerpt` of a party the contract does not list, or has no section for (#474)',
	},
	'since-invalid': {
		kind: 'refused',
		when: '`check --since` with a ref git cannot resolve, or outside a git repository (#474)',
	},
	'folder-invalid': { kind: 'refused', when: 'a `--plugin` or `--default` folder that does not qualify (R24)' },
	'link-refused': {
		kind: 'refused',
		when: 'a write, rename, or delete that links keep off its file: they lead it out of the repository or into `.git` or `node_modules`, loop, or name nothing',
	},
	'local-outside-repository': {
		kind: 'refused',
		when: 'a write with `--scope local` where the root is in no git repository, so there is no such tier (#805)',
	},
	'file-exists': {
		kind: 'refused',
		when: '`create` on a file with a body, or where the target folder holds a file answering the name in another form (R60)',
	},
	'extends-replace': {
		kind: 'refused',
		when: 'a `--plugin` or `--default` file extending a plugin with `replace` (R103)',
	},
	'interface-invalid': { kind: 'refused', when: '`--implements` with an unknown interface (R28, R111)' },
	'interface-unknown': {
		kind: 'refused',
		when: '`implementations` of an unknown interface (R35), or of a family matching none; `customize` of a family matching none (R135)',
	},
	'template-title': { kind: 'refused', when: 'a title template (R32)' },
	'template-invalid': {
		kind: 'refused',
		when: 'an unreadable template, or one whose frontmatter is not a mapping (R32)',
	},
	'extends-file-invalid': {
		kind: 'refused',
		when: 'an `--extends-file` that is unreadable or not a YAML `extends` list (R79)',
	},
	'step-invalid': { kind: 'refused', when: 'a step neither `default` nor a plugin holding the name (R79)' },
	'no-selection': { kind: 'notice', when: '`--extends none` with no `extends` there: a no-op (R80)' },
	'body-not-generated': { kind: 'refused', when: '`--request` on a body that records no request (R82)' },
	'pick-required': { kind: 'refused', when: '`--request` without `--extends` on an `ambiguous` name (R82)' },
	'name-outside-interface': {
		kind: 'refused',
		when: "`customize --implements` on a name outside the interface's namespace (R111)",
	},
	'implements-required': {
		kind: 'refused',
		when: "`--request` without `--implements` on a `missing` name under a found interface's namespace (R111)",
	},
	'in-not-markdown': {
		kind: 'refused',
		when: '`create --in` or `customize --in` for a name whose main document is not Markdown, which has no project sections (R82)',
	},
	'in-folder-missing': {
		kind: 'refused',
		when: '`--in` on `create`, `customize`, or `delete` naming a folder that does not exist (J8)',
	},
	'in-folder-ignored': {
		kind: 'refused',
		when: '`--in` on `create`, `customize`, or `delete` naming a folder git ignores (J8)',
	},
	'in-folder-unread': {
		kind: 'refused',
		when: '`--in` on `create` or `customize` naming a folder in a repository of its own, or a link out of the root (R225)',
	},
	'no-file': { kind: 'notice', when: '`delete` with no file there: a no-op (R30)' },
	'name-missing': { kind: 'usage', when: 'a command that needs a name, given none (UC1.7)' },
	'name-invalid': {
		kind: 'usage',
		when: 'a write given a string that is not a name, such as `../x` (J1, R1); `*` anywhere but the last segment of a family (R136)',
	},
	'reference-qualified': { kind: 'usage', when: 'a qualified name given to a write (R25)' },
	'docs-missing': { kind: 'refused', when: '`docs` in a copy with no bundled documentation pages' },
	'query-missing': { kind: 'usage', when: '`search` or `docs` with an empty query (UC3.2)' },
	'change-missing': { kind: 'usage', when: '`customize` with neither `--extends` nor `--request` (R82)' },
	'options-conflict': {
		kind: 'usage',
		when: 'flags that exclude each other, such as two of `--scope`, `--in`, `--plugin`, `--default` on `create` and `delete`, `--scope` with `--in` on `customize`, or `--merge` or `--extends` with `--in` (R24, R27, R82)',
	},
	'options-missing': {
		kind: 'usage',
		when: 'a flag given without the one it needs: `--request` without `--body`, or the reverse (R82)',
	},
	'path-not-found': {
		kind: 'usage',
		when: 'a path given to `advise`, `uses`, or `defaults` where no file or folder is, or a file where `defaults` needs a folder',
	},
	'path-missing': {
		kind: 'usage',
		when: '`advise` or `uses` given no path to read',
	},
	'option-invalid': {
		kind: 'usage',
		when: 'a flag given a value it does not accept, such as an unknown `--merge` operation (R27)',
	},
	'in-not-below-root': { kind: 'usage', when: '`--in` naming the root or a folder outside it (R24)' },
	'remove-with-template': { kind: 'usage', when: '`--merge remove` with `--template` (R27)' },
	'template-with-implements': { kind: 'usage', when: '`--template` with `--implements` (R28)' },
	'plugin-not-found': {
		kind: 'refused',
		when: '`defaults` on a folder with no plugin manifest at or above it, and no `--plugin` given; there is no canonical reference to copy from',
	},
	'bundle-out-of-date': {
		kind: 'refused',
		when: '`defaults --check` finds a bundled default copy missing, stale, misnamed, or no longer loaded by its folder; the details give each',
	},
} as const satisfies Record<string, { kind: ReferenceCodeKind; when: string }>

export type ReferenceCodeKind = 'status' | 'warning' | 'refused' | 'notice' | 'usage'

export type ReferenceCode = keyof typeof referenceCodes

type CodesOf<K extends ReferenceCodeKind> = {
	[C in ReferenceCode]: (typeof referenceCodes)[C]['kind'] extends K ? C : never
}[ReferenceCode]

/** The code of a name that is not `found`. */
export type ReferenceStatusCode = CodesOf<'status'>
export type ReferenceWarningCode = CodesOf<'warning'>
/** The code of a no-op's answer, carried in the result. */
export type ReferenceNoticeCode = CodesOf<'notice'>
/** The code of a request that cannot complete (exit 1) or was called wrongly (exit 2). */
export type ReferenceErrorCode = CodesOf<'refused' | 'usage'>

const exitByKind = { status: 0, notice: 0, refused: 1, usage: 2, warning: undefined } as const

/** The exit value of a command that ends on `code`; `undefined` for a warning, which leaves it alone. */
export function referenceCodeExit(code: ReferenceCode): 0 | 1 | 2 | undefined {
	return exitByKind[referenceCodes[code].kind]
}

/**
 * A fault that never stops a name from resolving. The `code` is stable; the `message` is for a
 * person and is not a contract.
 */
export type ReferenceWarning = { code: ReferenceWarningCode; message: string }

/** What `check` asks of a warning about an override (statement-override R281): whose file is wrong, and whether it is so whatever the files below hold. */
export type WarningOrigin = {
	layer?: ReferenceLayer | undefined
	own?: boolean
	/** For a citation of a removed statement: whose file removed it (statement-override R265, R298). */
	removedBy?: ReferenceLayer | undefined
}

export type WarnFn = (code: ReferenceWarningCode, message: string, origin?: WarningOrigin) => void
