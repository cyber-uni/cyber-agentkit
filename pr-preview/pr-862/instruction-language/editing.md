# Checking and editing AIL files

> The instruction commands that check, format, and restructure an AIL file, what each check problem means, and how to run them in CI.

Each command below is `cyber-agentkit instruction <command>`. Add `--format text` for output meant for a person. The
[CLI pages](https://cyber-uni.github.io/cyber-agentkit/packages/cyber-agentkit/cli/instruction/) list every option.

| Command | Does | Writes the file |
| --- | --- | --- |
| `check` | Reports broken ids and references | No |
| `find` | Prints one section or entry | No |
| `trace` | Lists what refers to one section or entry | No |
| `explain` | Shows what a section depends on, and what a change to it affects | No |
| `tree` | Prints the file as a syntax tree, for tools | No |
| `init` | Opts a file in and proposes dependencies | With `--yes` |
| `format` | Puts the comments in the standard layout | Unless `--check` |
| `annotate` | Sets or removes one key, such as `depends` | Yes |
| `rename`, `delete` | Rewords a heading or changes an id, or removes one | Yes |
| `move`, `split`, `merge` | Restructures sections | Yes |
| `state` | Prints a state and where it came from | No |
| `seal` | Records the text a settled state covers | With `--yes` |

## Check

```text
$ cyber-agentkit instruction check notes.md --format text
notes.md:10: error unresolved-edge: the edge `#instal` does not resolve: it names a section or an entry its file does not declare
notes.md:5: warning unknown-key: the annotation key `depnds` is not known, so it is kept and not acted on
notes.md: failed (1 failing, 1 warnings)
```

An error always fails the check. A warning fails it only with `--strict`. Use `--strict` in CI: a misspelled `depnds` is
only a warning, and without that option the dependency is lost with nothing failing.

A file that doesn't opt in isn't checked, and passes. If it has a comment that starts with `ail`, its opt-in is probably
missing or misspelled, such as `<!-- ail1.0 -->`, so you get the warning `missed-opt-in`. Examples in code blocks don't
count.

### Errors

| Problem | Means | Fix |
| --- | --- | --- |
| `duplicate-id` | A bold ID or a plugin's claim is repeated under one parent | Rename one |
| `invalid-id` | A `plugin` claim isn't `<plugin>:<name>`, or is not in an `AGENTS.md` or `CLAUDE.md` | Correct it |
| `conflicting-annotation` | Two comments on one block give different `from`, `seal`, `plugin`, or version | Keep one |
| `state-without-id` | A [state](https://cyber-uni.github.io/cyber-agentkit/instruction-language/syntax/#states) is on text with no id | Write it after a bold ID, or alone under a heading |
| `missing-state` | Something with a bold ID under a section with a state has none | Give it a state |
| `missing-source` | A `derived` or `borrowed` state has no `from` | Add `from` |
| `broken-seal` | The text a settled state covers changed | The owner confirms it, or the new text gets its own id and state |
| `unresolved-edge` | A `depends` target names nothing, or more than one thing, or a key for a URL has a `#` part it doesn't take | Correct it, or use a longer address. Put the `#` part in the declared URL, with its own key. For an issue, write its URL |
| `unresolved-mention` | A mention names nothing, or more than one thing | The same |
| `duplicate-short-key` | A [short key](https://cyber-uni.github.io/cyber-agentkit/instruction-language/references/#short-keys) is declared twice. The first one counts | Rename or remove one |
| `repeated-declaration` | The front matter has the same `ail.` key twice, so it can't be read | Remove one |
| `invalid-short-key` | The short key is not a valid name | Start with a letter; use letters, digits, and `-` |
| `invalid-declaration` | A short key stands for something other than one whole target | Name one file, URL, reference, or asset (by its full file name), with no `#id` |
| `import-version` | An `imports` target has a version, such as `@1` | Drop it, or write `implements` |
| `missing-declared-file` | The file or asset a short key stands for is not there | Correct the path, or add the asset |
| `unknown-version` | The opt-in has a version other than `1.0` | Write `<!-- ail 1.0 -->`, or `ail: "1.0"` with quotes |

### Warnings

| Problem | Means |
| --- | --- |
| `unknown-key` | A key AIL doesn't know, most often a typo |
| `removed-id-key` | The comment has the key `id`, which is no longer read. `format` takes it out |
| `multiple-comments` | One block has two `ail` comments. `format` merges them |
| `joined-state` | A state with text on the next line, so it doesn't count |
| `unrecorded-source` | An `approved`, `decided`, or `accepted` state has no `from` |
| `unsealed-section` | A section with a settled state has no `seal` |
| `malformed-annotation` | Part of a comment can't be read, such as text after a stray `;`. The rest still counts |
| `unreadable-annotation` | Nothing in the comment can be read, such as `<!-- ail id -->` |
| `unplaced-annotation` | The comment follows nothing it can describe, so it is ignored |
| `unplaced-version` | A version anywhere but the top of the file |
| `trailing-text` | Text after `-->` on the same line |
| `hidden-mention` | A mention that Markdown reads as a link, so it is not checked |
| `misplaced-tool-key` | Another tool's key in the comment that opts the file in. Give it a comment of its own |
| `reserved-syntax` | Syntax kept for later, such as quotes around a path |

## Format

`format` gives every comment one layout: one comment for each section or entry, `depends` first, then `plugin`, `seal`,
`from`, then other keys. It merges two comments of one block, and leaves a comment that holds only another tool's keys on
its own. It takes the key `id` out of a file that still has it (see
[ids](https://cyber-uni.github.io/cyber-agentkit/instruction-language/ids/#files-written-with-id)). It never changes your wording, and it refuses a
file with errors, apart from those about states.

```sh
cyber-agentkit instruction format AGENTS.md docs
```

A folder is searched for `.md` files. Files that don't opt in are skipped.

## Restructure

Each of these rewrites the file and every reference to what it moved, in the file and in each file you name with `--also`:

```sh
cyber-agentkit instruction rename spec.md UC2/R1 R3 --also verdicts.md
cyber-agentkit instruction move AGENTS.md references --to releases
cyber-agentkit instruction split AGENTS.md setup --at Configure --next-id configure --edge notes=configure
cyber-agentkit instruction merge AGENTS.md setup configure
```

- **`rename`** rewords a section's heading, or puts a bold ID in front of it, as in
  `rename AGENTS.md commit-discipline 'Commit rules'`. It gives a bold ID a new one.
- **`move`** puts a section, and all under it, below another section. Leave out `--to` to move it to the top level. A
  plugin's claim stays with its section.
- **`split`** cuts a section in two at a heading inside it. `--next-id` is that heading's anchor, or a bold ID to put on
  it. For each reference to the old section, `--edge` says which half it means. The command lists the ones you left out.
- **`merge`** puts the second section under the first and points its references at the first. Both headings stay.
- **`delete`** removes a bold ID or a plugin's claim, and leaves the text. A section named only by its heading anchor has
  nothing to delete. It refuses while something still refers to the id:

```text
$ cyber-agentkit instruction delete spec.md UC2/R1 --format text
error: has-dependents: UC2/R1 is still named: spec.md:9: #UC2/R1
```

When a `move`, a `split`, or a `merge` leaves a `depends` list naming one target twice, the target is kept once, in the
place of the first. Mentions in the text are not taken out.

A command that would leave a reference broken, or pointing at another section, writes nothing and says why.

**Only the files you name are searched.** A reference in a file you don't pass to `--also` is not updated. Run `check`
on the files that refer to this one afterward.

A symlink and the file it points to count as one file. A reference that reaches the file through a symlink is updated,
with its path as written, and the symlink stays.

## In CI

```sh
cyber-agentkit instruction check --strict AGENTS.md docs
cyber-agentkit instruction format --check AGENTS.md docs
```

Both take files and folders, change nothing, and exit with an error code when they fail. In a folder they read each `.md`
file, and leave out hidden folders, `node_modules`, and files git ignores. To check a
hidden folder, such as `.agents`, name it yourself. A file git ignores is read only when you name the file.