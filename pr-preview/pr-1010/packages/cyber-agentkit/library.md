# Library API

> The functions cyber-agentkit exports to detect the running harness, query what it holds, load guides that users and repositories can customize, run a package's command from any harness's install, and lease git worktrees.

```sh
npm install cyber-agentkit
```

```ts
import { detectHarness, skillsDirectories } from 'cyber-agentkit'

const { harness } = detectHarness() // 'claude-code', 'codex', …, or 'unknown'
if (harness !== 'unknown') skillsDirectories(harness)
```

`detectHarness()` reports `unknown` rather than guess when no harness matches or more than one does.

The library depends on no other agent tool, so any of them can build on it.

## Harness queries

| Function | Answers |
| --- | --- |
| `detectHarness()` | Which harness is running |
| `installedHarnesses()` | Which harnesses are installed here, by their command on `PATH`; see [Running and installed harnesses](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1010/concepts/harness-detection/#running-and-installed-harnesses) for which ones it can find |
| `presentHarnesses()` | The harnesses to act for: the running one, or with `all: true` also every harness set in the environment, every installed one, and every declared one |
| `declaredHarnesses()` | Which harnesses the repo and the user declare; see [Declared harnesses](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1010/concepts/harness-detection/#declared-harnesses) |
| `managedPolicyLocations()` | Where managed policy lives: files, MDM domains, registry keys, servers |
| `pluginStorage()` | Where installed plugins, marketplaces, and the enabled record live |
| `enabledPlugins()` | Which plugins are enabled, resolved by scope precedence |
| `installedPlugins()` | Which plugins are installed, and the folder each one loads from |
| `skillInvocation()` | How a user types a plugin's skill, such as `/my-plugin:review` |
| `supportsPluginDependencies()` | Whether a plugin can declare other plugins it depends on |
| `checkPluginDependencies()` | Whether each plugin a plugin depends on is installed and enabled, each problem with its code, and the steps to run, as `dependency doctor` reports |
| `skillsDirectories()` | Which project and user directories the harness reads skills from |
| `subagentDefinitions()` | Which project and user folders the harness reads subagent definitions from, their file format and extensions, the fields a definition must set, and whether the `name` field or the file name names an agent; `undefined` for a harness not in `subagentDefinitionsVerified` |

## Customization

`loadReference()` composes a named document from its contributions in the managed, local, repo, user, plugin, and default
tiers.
`createReference()`, `customizeReference()`, and `deleteReference()` write and delete a contribution, as the
`create`, `customize`, and `delete` subcommands do; `customizeReference()` runs no model. `migrateReferences()`
returns the plan `reference migrate` prints, and applies it with `write: true`. `referenceImplementations()` lists the implementations
of an interface and, for a `one` interface, the one in use (`inUse`). Given a family `<prefix>.*`, it lists every
interface under the prefix, and `customizeReference()` writes the same picks for each; `isFamilyName()` tells a family
from a single name. A function that cannot
complete throws `ReferenceError`, which carries a stable `code`. `createReferenceCommand()` and
`createReferenceCommands()`, from the `cyber-agentkit/commands` subpath, build the
[`reference` command](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1010/packages/cyber-agentkit/cli/) for a host CLI. Pass `path`, the command line that reaches them in that CLI, such as
`buddy-agent-harness reference`, so each command's help examples start with it. `createAssetCommand()` takes
the same `path` for the `asset` commands. The [Customization](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1010/reference-system/) section explains the concepts behind them.

## Prose update

`classify({ found, offered, history })` compares prose a tool wrote earlier, and its owner may have edited, with the
wording the tool offers now. Text is divided into parts by heading path and compared sentence by sentence against the
retired wording the found text descends from. Each part gets one outcome: `up-to-date`, `update` (the merged text, with
the owner's sentences kept), `owners`, `conflict` (the colliding sentences), or `undetermined` (with a reason). It
returns the same answer for the same inputs and never calls a model. `parseHistory()` reads a history text of retired
wordings, newest first, and `retire()` returns that text with an outgoing wording added. The
[`prose-update` skill](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1010/packages/cyber-agentkit/skills/prose-update/) builds on them and resolves what
the facts leave open.

## Instruction language

[AIL](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1010/instruction-language/) is the language that `AGENTS.md`, `SKILL.md`, and specs can opt in to. The `cyber-agentkit/instruction-language` subpath is the parser and its model, with no other package
surface, so a bundler that only needs `parseInstructionFile` or `parseInstructionTree` can leave out the rest.

```ts
import { parseInstructionFile, parseInstructionTree } from 'cyber-agentkit/instruction-language'
```

`isIdentifier(token)` answers whether `token` is an Identifier: one to three capital ASCII letters, a number, and optional dotted numbers, the same form SDD reads as a statement id. `identifierGrammar` is that form as a regular-expression source. `parseIdentifier` reads one into its letters, its first number, and each dotted number, and `formatIdentifier` writes that back. `parseAddress` reads an address into its namespace, its name segments, and its final entry id, and when that id is an Identifier it keeps the Identifier's letters, number, and dotted numbers. `parseEntryId` reads that entry id into the parts between dots. `parseNamespace` reads a namespace the same way. `parseTarget` reads one `depends` item as a URL, a `ref:` reference, or a path with an optional address. On the syntax tree that item also keeps the source range of `ref:`, the reference name or path, `#`, and each part of the address.

## Content hash

`hashFile(path)`, `hashFolder(path)`, and `hashFileContent(bytes)`, from the `cyber-agentkit/content-hash` subpath,
give the hash of a file or a folder that is the same on any checkout of the same commit, whatever line endings git
wrote. Each returns `{ kind, hash }`: `kind` is `'file'` or `'folder'`, and `hash` is the full SHA-256. The subpath
imports only Node's own modules, so a script can bundle it. The [content hash](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1010/concepts/content-hash/)
page gives the recipe.

```ts
import { hashFile, hashFolder } from 'cyber-agentkit/content-hash'
```

## Package commands

A skill cannot rely on a package's command being on `PATH`: one harness puts a plugin's commands there, another does
not. The `cyber-agentkit/exec` subpath, and the `cyber-agentkit exec` command, run `<pkg>@<range>` from a copy this
machine already has.

```sh
npx -y cyber-agentkit exec cyberlegion@^2 --help
npx -y cyber-agentkit exec --local-only cyberlegion@^2 --help
```

```ts
import { execPackage } from 'cyber-agentkit/exec'

const ran = await execPackage('cyberlegion@^2', { args: ['--help'], onNotice: console.error })
if (ran.kind === 'exit') process.exitCode = ran.code
else console.error(ran.message)
```

The first copy whose `package.json` version satisfies the range runs. The search goes in this order:

1. `node_modules` in the current folder, then in each folder above it.
2. npm's global folder.
3. The plugins of every harness `installedPlugins()` can read, the running harness's first. So a Grok Build session
   can run a package that only Claude Code has installed.
4. `npx --yes`, which downloads the package when its own cache has no match.

With `--local-only` (`localOnly` in the library) step 4 is skipped: a miss exits 127 and nothing is downloaded. Give
the flag before the package, since everything after the package goes to its command.

- A prerelease satisfies a range only when the range names a prerelease of the same version, as in npm.
- A tag such as `@latest` always goes to `npx`, since only the registry knows what it points to.
- A package with several commands runs the one named after the package. With no such command, or none at all, `exec`
  fails with exit code 1 rather than guess.
- The command gets the arguments unchanged with no shell in between, and this process's stdin, stdout, stderr, folder,
  and environment. Its exit code is returned. `SIGINT`, `SIGQUIT`, `SIGTERM`, and `SIGHUP` are passed on to it, except on
  Windows, and a command that a signal ended gives 128 plus the signal's number.
- `exec` writes its own lines, such as a miss, to stderr. The library prints nothing and gives them to `onNotice`.

## Worktrees

The `cyber-agentkit/worktrees` subpath leases git worktrees to concurrent agent sessions, so two
sessions never share a checkout. It never fetches and never kills a process.

```ts
import { acquire, release } from 'cyber-agentkit/worktrees'

const lease = await acquire({ holder: 'my-agent', branch: 'feat/x', max: 4 })
// … work in lease.worktree …
await release(lease)
```

| Function | Does |
| --- | --- |
| `acquire(options)` | Leases a worktree. It recycles an idle one it owns, else creates one at the next free slot below `max` |
| `explain(options)` | Lists every worktree of the repository with the reason it cannot be reused, or none |
| `release(lease)` | Gives the lease back. It does not recycle the worktree; the next `acquire` does, after a probe |
| `claimLease()`, `holdsLease()` | Takes a lease on a worktree, and tells whether a lease is still held |
| `pruneWorktrees(options)` | Removes the worktrees it owns that are unleased, idle, clean, and landed. A dry run unless `apply` is set |
| `removeWorktree(options)` | Removes the one worktree you name, under the same checks. `force` waives some of them |
| `seedWorktree(source, worktree, options)` | Copies the gitignored files a `.worktreeinclude` names into a new or recycled worktree |
| `listWorktrees()`, `occupants()`, `classifyOwner()` | Lists the worktrees of a repository, the sessions working in each, and who owns each |

A lease is git's own worktree lock, so `git worktree remove` refuses a leased worktree too.

`acquire` and `explain` skip a worktree when it is the primary checkout, owned by another tool or person,
leased, prunable, busy, dirty, or not landed on the reset target. The verdict names the reason. The
checks fail closed: when git cannot say whether a worktree is clean or landed, it is left alone. When
the process probe cannot read processes, `acquire` proceeds and marks the result `verified: false`,
unless `strict` is set. `pruneWorktrees` and `removeWorktree` skip by default in that case, since
removal cannot be undone.

`acquire` throws `AcquireError` with a `code` of `pool-full`, `no-base`, or `contended`. Services left
running in a worktree with no live session behind them come back as `lingering`, for the caller to
reclaim.

## JSON files a tool writes

`writeJsonFile(path, value)` writes JSON the way the repository's own formatter would, so a file a tool writes
passes the repository's format check as written. It writes `value` with the indentation `.editorconfig` gives the
file, else tabs, ending with a newline. Then, when Biome, Prettier, or dprint is configured for the file, it runs that
formatter on the file in place. The formatter applies the repository's settings, such as the line width that decides
whether an array fits on one line, and leaves alone a file its configuration excludes.

```ts
import { writeJsonFile } from 'cyber-agentkit'

const { formatter, warnings } = writeJsonFile('evals/expected.json', expected)
// formatter: 'biome', 'prettier', 'dprint', or undefined
```

The nearest configuration to the file wins, searched up to the repository root: `biome.json`, a Prettier
configuration (including a `prettier` key in `package.json`), or `dprint.json`. The formatter is the one in a
`node_modules/.bin` folder at or above that configuration, else the one on `PATH`. A formatter that is configured but
not installed, or that fails on the file, never fails the write: the file keeps the text written before the formatter
ran, and a warning says so. Warnings go to `console.warn` unless you pass `onWarning`, and the result lists them.

## Instruction files

:::caution[Experimental]
The agent instruction language and the `instruction` commands are experimental. Their syntax, model, and commands may change in a minor release.
:::

`parseInstructionFile(text, path)` reads an agent instruction file that opted in to the
[agent instruction language](https://github.com/cyber-uni/cyber-agentkit/blob/main/docs/agent-instruction-language.md)
into a model, and returns `undefined` for a file that did not, so a tool carries on as it does today. A file opts in
with `metadata.ail: "0.1"` in its frontmatter, or with an `<!-- ail 0.1 -->` comment before its
first heading. The model keeps that version as written and, when it is dotted numbers, as those numbers. An annotation is a comment that starts with the tag `ail`; a comment without it is never read. The model holds each section (heading, level, source range, its id, which is the heading's anchor or a bold ID in the heading, and whether it is a `unit`), each paragraph or list item that carries an annotation or starts with a bold ID (an entry, in `entries`, with its source range and, when it has a bold ID, its id, found by `<section path>/<entry id>`), each `depends` edge (the item as written, and that item read as a URL, a `ref:` reference, or a path with an optional address; a group such as `spec.md#{R1, R3..R5}` is one edge per id, each with the `group` it is written in), the text each unit owns and what an edge to it reaches (its own text and every subsection under it), the annotation keys (`keys`, one `key: value` part each) that the reader
does not know (another tool's prefixed keys, such as `sdd.state`, are kept without a warning), and the problems found, including a tagged comment that follows nothing it can describe (`unplaced-annotation`). A key is a bare name or exactly one `tool.key`; a key with more than one dot is a malformed part and is not kept. `parseKey` reads a key into that one name, or into the tool name and the key name, and `formatKey` writes it back. The syntax tree keeps each of those names with its source range. The reader is lenient: it never throws on content, and a duplicate id, an
edge or a mention that names nothing, or reserved syntax is a problem in the model.

A section is a `unit` when its heading has a bold ID, a plugin claims it, or a `depends` of the same file names it. Only a
unit owns text of its own. A unit and an entry have a `name`, the ids of the units above it and its own, which is what
eval inputs are called. The key `id` is no longer read: it is a `removed-id-key` problem, and `instruction format`
takes it out.

A section or an entry may have a `state`, one of `statementStates`, with `from` and `seal`; an entry holds a `seal`
only when it has an id. `stateRange` is the source range of the state word.
`checkInstructionFile` checks them. The next two functions come from the `cyber-agentkit/instruction-language`
subpath. `findStatementState(text, path, address)` answers the state an address has and where
it came from. `sealInstructionSection(text, path, address, from?)` answers the text with the `seal` of a section whose
state is `approved`, `decided`, or `accepted`, with `from` set too when given, and the text the state covers; write it
only when the owner confirmed that text. `sealInstructionStatement(text, path, address, from?)` does the same for a
list item or paragraph with a bold ID, in any state, and answers its `state` too. The seal covers the state and the
words. On a settled state, write it only on the owner's word; on any other it records the text as last written and
confirms nothing. Neither function writes a file. The commands are `instruction state`, which only reads, and
`instruction seal`, which writes only with `--yes`.

```ts
import { parseInstructionFile, resolveInstructionEdges } from 'cyber-agentkit'

const model = parseInstructionFile(text, 'skills/my-skill/SKILL.md')
// model?.sections, model?.edges, model?.problems; undefined when the file did not opt in
```

The model also says where its parts are written, so a tool can point at one without reading the file again. Every
position is an `InstructionRange`: `start` and `end` are character offsets (UTF-16 code units, from 0, `end` exclusive),
and `startLine` and `endLine` are line numbers from 1. Both count over the text with `\n` line breaks and no byte order
mark, so before you cut a file with a range, pass the text through `normalizeInstructionText(text)`, which turns each
`\r\n` and lone `\r` into `\n` and drops the mark.

- A key in `keys` has `range` (the key with its value), `valueRange` (the value as written, commas included), and
  `itemRanges` (one for each of `values`).
- A section has `fromRanges`, `sealRanges`, and `pluginRanges`, and an entry has `fromRanges` and `sealRanges`: the same three positions,
  in an `InstructionKeyRanges`.
- A `depends` edge and a mention have `range`, where the target is written. For a member of a group, it is the member's
  own address, or the range such as `R3..R5` that takes it in.

An edge has `kind: 'edge'` and a mention `kind: 'mention'`. Tell them apart by it, since both have a `range`.

A tool writes its own frontmatter keys under `metadata`, as `<tool>.<key>`, such as `sdd.from`. The model holds each one
in `keys` as a key of the whole file, its value split at commas, or one value for each string of a list. A value that is
neither a string nor a list of strings is left out, and so are the language's `ail` keys, a `metadata` key with no dot, and
a key outside `metadata`.

A range is absent only where the file's text does not write the part: front matter passed as the third argument, such as a
reference's composed front matter, or a front matter value that YAML reads differently from how it is written (an escape),
whose `itemRanges` is empty.

`parseInstructionFile()` is pure, so it resolves only edges inside the file. An edge to another file stays `unchecked`
until `resolveInstructionEdges(model, lookup)` resolves it, where `lookup(path)` answers `{ model }` for a file that is
there (with `model` undefined when it did not opt in) and `undefined` for a file that is not. It returns a new model.
`instructionModelSchema` is the JSON Schema of the model.

A mention is a target with an address in square brackets in a paragraph, a list item, or a table row, such as `[#R4]`,
`[spec.md#auth]`, or `[spec.md#{R1, R3..R5}]`. The model holds each one in `mentions` (type `InstructionMention`): what an
edge holds, with `kind: 'mention'`. It resolves as an edge does, and one that names nothing is an
`unresolved-mention` problem, which fails `checkInstructionFile`. It is not a dependency, so it never makes an eval result
stale. A heading, code, a comment, and a Markdown link hold no mention. Text that reads as a mention and that Markdown takes
as a link, such as `[#R4](note)`, is a `hidden-mention` warning. Below, trace, delete, and the rewriting functions treat a
mention as they treat a `depends` edge, and a trace marks it with `mention: true`.

A file can give a target a short key, with `ail.imports.<key>` or `ail.implements.<key>` in its frontmatter, or `imports.<key>` or
`implements.<key>` in its opt-in comment. The model holds each one it can use in `declarations` (type `InstructionDeclaration`). An
edge or a mention written with a key keeps its `target` as written, and has the `key`, what it `standsFor`, and the same `path`,
`reference`, `id`, and `parsed` as the target written out. When the key is for a URL, `standsFor` and `path` are the URL as
declared, and the part of the page after the key is in `address`. Any other text after the `#` makes an edge unresolved, with the
reason `invalid-url-address`, and makes a bracketed text plain. `parseInstructionFile()` does not look for a declared file:
`checkInstructionFile` does.

Frontmatter that writes one declaration twice cannot be read, so `parseInstructionFile()` and `parseInstructionTree()` answer
`undefined` for the file, as they do for one that does not opt in. `checkInstructionFile` tells the two apart. The lookup you
pass to it or to `resolveInstructionEdges` may answer `{ model: undefined, repeated: true }` for such a file, and an edge to
one of its sections then has the reason `repeated-declaration`.

An `asset:<file name>` edge or declaration has `parsed.kind` `asset`. It stays unchecked unless you pass `resolveInstructionEdges` a fourth
argument, an `InstructionAssetLookup` that answers whether an asset of that file name is there, or pass the same function as
`assets` in the options of `checkInstructionFile`.
`instructionAssets(plugin, root)`, from `cyber-agentkit`, answers the lookup `instruction check` uses: give it the folder to
read assets from, the working folder by default, and call its answer with the path of the file being checked.

The functions that take an address answer `{ status }`: `found` or `rewritten`, `not-opted-in`, `repeated-declaration` with
the `path`, `line`, and `message` of a file whose frontmatter writes a declaration twice, `not-found`, `ambiguous` with
the `paths` it matches, or a refusal of their own. A rewriting function reads its result back before it answers. When an edge or a mention would name nothing, or another
declaration than it did, it answers `broken-edge` with the file and the target, or `ambiguous`, and rewrites nothing.

`parseInstructionTree(text, path)` reads the same opted-in file into a syntax tree of its Markdown nodes, each with its
source range, and overlays the annotations, Identifiers, sections, entries, edges, and mentions the model already knows. A bold
Identifier's overlay includes the source range of `**id**`, of each `**` and of the letters, number, and dotted numbers inside it, and the label-end that closed it (the end of the heading or line, or the space, period, colon, parenthesis, bar, or em dash after it, with that character's source range). Each annotation item includes the source range of its
text, `parseVersion` reads a version such as `1.0.0` into those numbers and `formatVersion` writes them back. A comment that carries a version includes that token, its dotted numbers, and its source range. The same comment keeps the source range of `<!--`, the `ail` tag, `-->`, and each `;`, `:`, and `,`, and each key token and unreadable part does too, so a later rewrite can change that label, a `depends` target, the version, or a key without searching the file. The `targets` of a `depends` key are what its items name, each with its parts: one for a plain item, one for each id of a group, which `targetMembers` reads from an item. A `depends` edge of the whole file, from the opt-in comment or from `metadata.ail.depends`, is recorded on the root. A file that opts in through front matter also keeps, on the root, the source range of `ail`, of the version scalar, of `ail.depends`, and of each depends item. It returns `undefined` when the file did not opt in. The current model is still on `tree.model`.

`traceInstructionId(text, path, address)` finds the section or entry that address names in an opted-in file and lists
every same-file `depends` edge that names that declaration.
`traceInstructionIdAcross(text, path, address, others)` adds every `depends` edge of each named other file whose path
and address name that declaration. `instruction trace <file> <id> --also <other>` does the same read.

`proposeInstructionInit(text, path)` proposes the opt-in and, when the file does not yet opt in, `depends` from the relative links each section already has. It proposes no ids, since each heading has one. It returns the written text in canonical form.
`instruction init <file>` prints that proposal and writes nothing; `instruction init --yes <file>` writes it.

`completeInstructionText(text, path, offset)` answers what to suggest at an offset of one opted-in file, for an editor:
the file's ids after `[#` and after `#` in `depends`, the keys an `ail` comment or the front matter takes there, and the
states after a bold ID. Each suggestion holds the range it replaces and the text to put there, and some a `snippet` with
tab stops and one more edit elsewhere in the file. Offsets count into the text as `normalizeInstructionText` gives it. It
reads no other file. With a fourth argument, an `InstructionFolderList` that answers what a folder holds, it also
suggests files and folders where a path goes. `completionTriggers` lists the characters after which to ask again. The
[language server](https://github.com/cyber-uni/cyber-agentkit/tree/main/packages/ail-language-server) is built on it.

`explainInstructionWord(text, path, offset)` answers what the key, the state, or the version at an offset of an opted-in
file means, as `{ start, end, text, url }`: where the word sits, a sentence or two, and the page that documents it. For a
tool's key it says only whose key it is. It answers `undefined` at any other place. `instructionProblemUrl(code)` answers
the page for a problem of the check, for the few that have one.

`renameInstructionId(text, path, address, nextId)` renames that declaration and rewrites every same-file `depends` edge
that named it. For a section named by its heading anchor, `nextId` is the new heading text, or a bold ID to put in front
of it. Every other character stays as written.
`renameInstructionIdAcross(text, path, address, nextId, others)` also rewrites every `depends` edge of each named other
file whose path and address name that declaration. A named other file that does not opt in is left as written, and one whose
frontmatter writes a declaration twice refuses the rename with `repeated-declaration`. When the
rename is refused, no named file is rewritten.
After `others` come `realPath`, which tells two names of one file apart from two files, `cites`, the keys beside `from` to
follow, and `referenceOf`, which tells what reference a file contributes to, so that its overrides follow. Pass
`referencePlace` from `cyber-agentkit` as the last one to do as the command does.
When the answer holds `resealed`, the change rewrote words that a valid seal covers and wrote that seal again: each item
is `{ path, address, line }`. The `move`, `split`, and `merge` functions answer it too. A seal that was already broken is
left as written.
`instruction rename <file> <id> <nextId>` does the same-file rewrite in place. `instruction rename <file> <id> <nextId> --also <other>` also rewrites that other file.

`annotateInstructionId(text, path, address, key, items)` sets one key of a declaration's annotation, such as `sdd.state` or
`depends`, to `items`, or removes the key when `items` is empty. It adds an annotation when the declaration has none, and
leaves all other text as written. It answers `invalid-key` for an id or an unknown bare key, `invalid-value` for a value that
would not read back, and `unplaceable` when no place for the annotation keeps the rest of the file meaning what it did. `instruction annotate <file> <id> <key> <value>`, or `--remove`, does the same in place.

A block has one `ail` comment, which holds the language's keys and every tool's. A tool need not write or read the dot in
`sdd.why`: `annotateInstructionToolKey(text, path, address, tool, key, items)` takes its id and its key apart. It answers
what `annotateInstructionId` does, and `invalid-tool` or `invalid-key`, each with a `message`, for a name that is not
one. `groupKeysByTool(model.keys)` answers `{ own, tools }`, each tool's keys under its id and without it.

`deleteInstructionId(text, path, address)` removes that declaration's bold ID or plugin's claim so the address no longer
names a section or an entry. A section named only by its heading anchor answers `invalid-id`. Every other character
stays as written. When a same-file
`depends` edge still names the declaration, or goes through its id as `#a/b` goes through `a`, it writes nothing.
`deleteInstructionIdAcross(text, path, address, others)` also refuses when a `depends` edge of a named other file still
names that declaration. A named other file that does not opt in adds no dependent. When the delete is refused, no named
file is rewritten.
`instruction delete <file> <id>` does the same-file rewrite in place. `instruction delete <file> <id> --also <other>` also
checks that other file before writing.

`moveInstructionSection(text, path, address, destination?)` moves that section and the subsections under it under
`destination`, or to the file root when `destination` is omitted. Same-file `depends` edges that named a moved
declaration are rewritten to the new full id path.
`moveInstructionSectionAcross(text, path, address, destination, others)` takes `undefined` as `destination` for the file root. It also rewrites every `depends` edge of each
named other file whose path names the moved file and whose address named a declaration in the moved text. A named
other file that does not opt in is left as written. When the move is refused, no named file is rewritten.
`instruction move <file> <id> [--to <destination>]` does the same-file rewrite in place. `instruction move <file> <id> [--to <destination>] --also <other>` also rewrites that other file.

`splitInstructionSection(text, path, address, { at, nextId, edges })` splits that section at a heading inside it, names the second part `nextId` (that heading's anchor, or a bold ID to put on it), and rewrites every same-file `depends` edge that named the original section to the part `edges` chooses. A `depends` edge that named a declaration in the second part follows that declaration's new id path, with no chosen part.
`splitInstructionSectionAcross(text, path, address, { at, nextId, edges }, others)` also rewrites every `depends` edge of each named other file whose path names the split file and whose address named the original section, or a declaration in the second part. The keys of `edges` are the id of the entry or of the section that holds the edge or mention, or its line, as `line:12`. When one has no part, the answer is `missing-edge` with every such edge and mention in `uses`. A named other file that does not opt in is left as written. When the split is refused, no named file is rewritten.
`instruction split <file> <id> --at <heading> --next-id <nextId> [--edge <dependent>=<part>]` does the same-file rewrite in place. `instruction split <file> <id> --at <heading> --next-id <nextId> --also <other> --edge <other>#<dependent>=<part>` also rewrites that other file.

`mergeInstructionSection(text, path, keep, from)` merges the section `from` into the section `keep` of the same parent, keeps both headings, and rewrites every same-file `depends` edge that named `from` so it names `keep`.
`mergeInstructionSectionAcross(text, path, keep, from, others)` also rewrites every `depends` edge of each named other file whose path names the merged file and whose address named the dropped section, or a declaration under it. An edge that named the dropped section names the kept section. An edge that named a declaration under the dropped section names that declaration at its new id path. A named other file that does not opt in is left as written. When the merge is refused, no named file is rewritten.
`instruction merge <file> <keep> <from>` does the same-file rewrite in place. `instruction merge <file> <keep> <from> --also <other>` also rewrites that other file.

When a move, a split, or a merge makes two items of one `depends` list name the same declaration, the first stays and
the others are taken out, in the changed file and in each named other file. A mention is never taken out.

Each of the `…Across` functions takes two optional arguments after `others`: `realPath`, then `cites`, the keys beside
`from`, such as `sdd.from`, whose items name ids. `realPath` is a function that gives a path with its
symlinks followed. Two paths with the same real path are then one file, answered once, and a reference that reaches the
changed file through a symlink counts. The library reads no file, so without `realPath` each path is a file of its own.

Only an `AGENTS.md` or `CLAUDE.md` that opts in, with the comment form or with the `ail` key in its frontmatter, takes a plugin's claim:
`<!-- ail plugin: buddy-agent-harness:delegation -->` under a heading. A claim in any other
file, such as a skill or a reference file, is an
invalid id. In such a file a section ends before a managed region at the end of the file, a `<!-- name:begin -->` comment and a later `<!-- name:end -->` comment of the same name after the last heading, so the last section keeps the text it has without the region; the model reports each such region as an `excluded-region` problem, which `checkInstructionFile` gives as an `info` that fails nothing. The claim is unique with its namespace, so two plugins can each keep a `delegation` section. The section takes the
claim's last part as `id`, gains a `namespace`, and its id path is the claim. An address may leave the namespace out, and then
it names a section when only one matches. An address that equals a section's full id path names that section even when others
match with the namespace left out. Otherwise it is ambiguous, with each full id
path, when more than one matches. Namespaces are part of the experimental language.

`findInstructionSection(text, path, address)` and `instruction find` name an entry as they name a section, and answer its source range (the paragraph's lines, or the whole list item) and its text. An edge and a lookup match an address the same way, so an address that is ambiguous for one is ambiguous for the other. The model names an annotated paragraph or list item an entry (`entries`, type `InstructionEntry`) and one `key: value` part of an annotation a key (`keys`, type `InstructionKey`); the published `entries` field of earlier versions, which held the keys, is now `keys`.

### Canonical form in CI

`cyber-agentkit instruction format <paths...>` rewrites each opted-in file in canonical form, in place, so a diff after
an agent's edit holds only the real change. A section's or an entry's annotations become one `ail` comment right after
it, `depends` first, then `plugin`, `seal`, `from`, then the other keys as written (the key `id` is taken out); the file's own opt-in comment, such as `<!-- ail 0.1 -->`, goes before
the first heading with the version it declares; and the blank lines around annotations and the newline at the end are fixed. Wording, front matter, criterion
markers, and comments that are not annotations are left as written. A folder is walked for `.md` files, and a file that
does not opt in is skipped. A file with a duplicate id, an edge to nothing, a misplaced annotation, or the same key in
two annotations of one element (other than `depends`, `plugin`, `seal`, and `from`, which are merged) is left as it is,
with its problems, and fails the run. A problem about a state does not stop `format`.

In CI, `--check` writes nothing, lists each opted-in file that is not in canonical form, and fails when there is one.
`instruction check --strict` takes the same files and folders, and fails on a broken reference or a likely typo:

```yaml
- run: npx cyber-agentkit instruction format --check AGENTS.md skills
- run: npx cyber-agentkit instruction check --strict AGENTS.md skills
```

### Section wording history in CI

A plugin that ships `AGENTS.md` sections keeps each section's retired wordings, so tools can still recognise a section
a user adopted from an older wording. Before rewording a section, run `cyber-agentkit instruction history retire <id>
--reason <text>`. In CI, `cyber-agentkit instruction history check --base <ref>` fails when a section's wording changed
and its history's newest entry is not the wording it replaced. The check compares at the merge base of `HEAD` and the
ref, so the CI checkout must hold the base ref's history. A shallow checkout fails `baseline-unreadable`:

```yaml
- uses: actions/checkout@v4
  with:
    fetch-depth: 0
- run: npx cyber-agentkit instruction history check --base origin/${{ github.base_ref }}
```

### Judging a plugin's sections

`judgeInstructionFile({ file, roots })` reads an `AGENTS.md` and each plugin's sections and histories from the folder
its manifest declares, and returns one verdict per plugin section: `current`, `outdated`, `edited` (with the colliding
sentences when the owner's change collides with the plugin's), `owner's own`, `can't tell`, or `missing`. A section
with no history is judged against its current wording. `judgeSections({ text, path, plugins })` does the same from
text already read. Neither writes a file. A file that does not opt in comes back `not-opted-in` with no verdicts, one
whose frontmatter writes a declaration of a short key twice comes back `repeated-declaration` with its `line` and `message`, and a
plugin section held twice or where a plugin section is not accepted, a history with entries that do not parse, and a
section file that is no well-formed section are listed apart from the verdicts. A file or plugin that cannot be read
throws `JudgeInputError`, which carries a stable `code`. `cyber-agentkit instruction judge <file> --root <plugin root>`
prints the same result as data; it exits 0 whenever judging ran, so a `doctor` or a CI job reads the verdicts itself.

### Enhancing a plugin's sections

`planEnhance({ repository, global, plugins })` decides, for each plugin section of an `AGENTS.md` and, when given, the
global agent instructions file, one action: `offer` (the plugin's newer wording merged with the owner's own sentences),
`add` (a section the file lacks, for the file its front matter says it belongs in, with the plugin's coverage test beside
it), `ask` (the owner chooses what to keep when the edits collide), `leave` (the owner's own section), `already-global`,
`nothing`, `tell-where` (the file it belongs in does not opt in, cannot be read, or was not given), `tag` (the file holds
the section without an id, recognised by its text), or `unresolved`. It reads and writes
nothing. A file whose frontmatter writes a declaration of a short key twice has the status `repeated-declaration` in the plan, and is
offered nothing. A section file names where it belongs with `destination: global` or `destination: repository` in its front
matter, optionally followed by the reason in prose (`destination: global, it is personal`), which the item carries as
`destinationReason` for the skill to show the owner; any other value is `unresolved` for a missing section and fails
`history check` as `section-destination-invalid`, so a misspelt destination is never read as the repository. When a
section belongs in a global file that does not opt in, the `tell-where` item names the repository's `AGENTS.md` as its
`alternative`, and nothing is written there unless the owner picks it (`to`, or `--to <key>=repository`). The section
file also keeps the plugin's coverage test and staleness guidance as `covered-when` and `stale-when`; none of them is
part of the wording. `applyEnhancement({ text, path, change })` writes one approved change to a file's text, found by
the section's claim, so a reworded heading does not hide it, and refuses a file that does not opt in, or whose frontmatter writes a declaration twice.
`enhanceInstructionFiles({ file, global, roots, approve, resolve, to })` reads the files and plugins, plans, and writes only
the sections named in `approve`, or given the owner's chosen text in `resolve`, or whose alternative file the owner
picked in `to`. A section the file holds carries the plugin's current wording as `text`, and `resolve` also writes a
chosen text for a plugin-written section left as it is (`nothing`, `already-global`), so the skill's agent can offer the newer
wording when the plugin's `stale-when` test is met; the owner's own section (`leave`) never takes one, and an approval alone
writes nothing there. A global file that does not opt in gives no verdicts, so the plan reads it only for the section's claim: a
section it claims is `already-global`, and one it holds without a claim is for the skill's agent to find with the
coverage test, which it applies to the repository file and the global file, opted in or not. A repository file and a global file that are
the same file (a symlink) are written once. `cyber-agentkit instruction enhance
<file> --root <plugin root>` prints the plan as data and changes no file until `--approve <key>` or
`--resolve <key>=<file>`, `--to <key>=repository`, or `--adopt <repository|global>` names what the owner approved.
`--adopt` opts that file in and gives an id to each section recognised by its text. The `enhance` skill runs it as a
dialogue, one section at a time. It always passes the global agent instructions file it has loaded, applies the plugin's
coverage test before it offers a section the owner may already cover, and applies a present section's staleness test.

### Annotation comments on their own

A tool that reads or writes one annotation comment, without a file, imports these from
`cyber-agentkit/instruction-language`:

```ts
import { readAnnotationComment, writeAnnotationComment } from 'cyber-agentkit/instruction-language'

const read = readAnnotationComment('<!-- ail from: interview; sdd.from: #R2 -->')
// read?.keys[1] is { key: 'sdd.from', values: ['#R2'], range, valueRange, itemRanges }
const written = writeAnnotationComment({ keys: [{ key: 'sdd.from', values: ['#R2', '#R3'] }] })
// { status: 'written', text: '<!-- ail sdd.from: #R2, #R3 -->' }
```

`readAnnotationComment(comment)` answers the `version` and `versionRange` when written, each key with its `values`,
`range`, `valueRange`, and `itemRanges`, and `unread`, each part it could not read with its `range`. It answers a tagged
comment that holds nothing, or only unreadable parts, and `undefined` for a string that is not one tagged comment.
Positions count from the start of the string you give it, not from the start of a file: add where the comment starts.

`readAnnotationCommentByTool(comment)` answers the same with the language's keys in `keys` and each tool's in `tools`,
under the tool's id. `writeAnnotationCommentByTool({ version, keys, tools })` writes from that shape, and each refusal
carries a `message`:

```ts
writeAnnotationCommentByTool({ keys: [{ key: 'from', values: ['owner'] }], tools: { sdd: [{ key: 'why', values: ['cost'] }] } })
// { status: 'written', text: '<!-- ail from: owner; sdd.why: cost -->' }
```
Lines are split at `\n`, so normalize the file first.

`writeAnnotationComment({ version?, keys })` writes the version and then the keys in the order given, and answers the
text only when reading it back gives the same version, keys, and values. Otherwise it writes nothing and answers
`invalid-version`, `invalid-key` or `invalid-value` with the `key`, or `unread` when the input carries unread parts,
which writing would lose. A value that holds `-->` or `--!>`, a line break, a `;`, a comma outside braces, or space at either end
is refused. It writes one comment; `annotateInstructionId` sets a key in a file.

`statementStates` lists every state. `settledStates` lists the ones only the owner changes (`approved`, `decided`,
`accepted`), and `sourcedStates` the ones that need a source in `from` (`derived`, `borrowed`).

## Full signatures

The [package readme](https://github.com/cyber-uni/cyber-agentkit/tree/main/packages/cyber-agentkit#readme)
documents most harness and reference functions with their options, return shapes, and the research claim behind each answer.