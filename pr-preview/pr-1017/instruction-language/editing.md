# Commands and CI

> For agents, skill authors, and CI. The instruction commands that opt in, check, format, and restructure an AIL file, what each check problem means, and how to run them in CI.

This page is for agents, skill authors, and CI. To use AIL yourself, you don't need it:
[ask your agent](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1017/instruction-language/start/#3-ask-your-agent).

The commands come with the `cyber-agentkit` package and plugin, which the
[install page](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1017/packages/cyber-agentkit/install/) covers. Each one below is
`cyber-agentkit instruction <command>`. Add `--format text` for output meant for a person. The
[CLI pages](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1017/packages/cyber-agentkit/cli/instruction/) list every option.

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
| `rename` | Rewords a heading or changes an id | Yes |
| `delete` | Removes an id, or with `--with-text` a whole entry or section | Yes; with `--with-text`, only with `--yes` |
| `move`, `split`, `merge` | Restructures sections | Yes |
| `state` | Prints a state and where it came from | No |
| `seal` | Records the text a settled section covers, or one statement's state, qualifiers, and words | With `--yes` |

## Opt a file in

Start with this file:

```markdown title="AGENTS.md"
# AGENTS.md

## Commit discipline

Commit each unit of work. See [the style guide](docs/style.md).

## Releases

Follow the commit rules first.
```

`init` proposes the opt-in, and the dependencies it can read from your links. It writes nothing yet.

```text
$ cyber-agentkit instruction init AGENTS.md --format text
AGENTS.md: proposed
opt-in: comment
Commit discipline: commit-discipline; depends: docs/style.md
```

It took the dependency on `docs/style.md` from the link that the section already has. No section gets an id: its heading
anchor, such as `commit-discipline`, is already one. `init --yes` writes the proposal:

```markdown title="AGENTS.md"
<!-- ail 0.1 -->

# AGENTS.md

## Commit discipline

<!-- ail depends: docs/style.md -->

Commit each unit of work. See [the style guide](docs/style.md).
```

No wording changed. A second run changes nothing. You can also write the opt-in and the comments by hand.

"Follow the commit rules first" relies on another section, but nothing records that. `annotate` sets one key:

```sh
cyber-agentkit instruction annotate AGENTS.md releases depends '#commit-discipline'
```

Now `trace` shows who relies on the commit rules, and `rename` updates that reference:

```text
$ cyber-agentkit instruction trace AGENTS.md commit-discipline --format text
id path: agentsmd/commit-discipline
kind: section
dependents: 1
AGENTS.md:13: #commit-discipline
```

## Check

```text
$ cyber-agentkit instruction check notes.md --format text
notes.md:10: error unresolved-edge: the edge `#instal` does not resolve: it names a section or an entry its file does not declare; name a section by its heading anchor, such as `#commit-discipline`, or by a bold ID in its heading (the key `id` is no longer read)
notes.md:5: warning unknown-key: the annotation key `depnds` is not known, so it is kept and not acted on
notes.md: failed (1 failing, 1 warnings)
```

An error always fails the check. A warning fails it only with `--strict`. Use `--strict` in CI: a misspelled `depnds` is
only a warning, and without that option the dependency is lost with nothing failing.

A file that doesn't opt in isn't checked, and passes. If it has a comment that starts with `ail`, its opt-in is probably
missing or misspelled, such as `<!-- ail0.1 -->`, so you get the warning `missed-opt-in`. Examples in code blocks don't
count.

### Errors

| Problem | Means | Fix |
| --- | --- | --- |
| `duplicate-id` | A bold ID or a plugin's claim is repeated under one parent | Rename one |
| `invalid-id` | A `plugin` claim isn't `<plugin>:<name>`, or is not in an `AGENTS.md` or `CLAUDE.md` | Correct it |
| `conflicting-annotation` | Two comments on one block give different `from`, `seal`, `plugin`, or version | Keep one |
| `invalid-qualifiers` | `ail.qualifiers` names a slot that is not `<tool>.<key>`, or names one twice | Rename or remove it |
| `undeclared-qualifier` | A [qualifier](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1017/instruction-language/syntax/#qualifiers) is in a slot the file does not declare | Declare the slot, or move the words out of the parentheses |
| `section-qualifier` | A section's state has qualifiers, in a file that declares them | Write the state alone, and the qualifiers on rules |
| `state-without-id` | A [state](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1017/instruction-language/syntax/#states) is on text with no id | Write it after a bold ID, or alone under a heading |
| `missing-state` | Something with a bold ID under a section with a state has none | Give it a state |
| `missing-source` | A `derived` or `borrowed` state has no `from` | Add `from` |
| `broken-seal` | The text a settled section covers changed, or the state, qualifiers, or words of a sealed statement did | For a settled state, the owner confirms it, or the new text gets its own id and state. For any other, check the change and seal it again |
| `unresolved-edge` | A `depends` target names nothing, or more than one thing, or a key for a URL has a `#` part it doesn't take | Correct it, or use a longer address. Put the `#` part in the declared URL, with its own key. For an issue, write its URL |
| `unresolved-mention` | A mention names nothing, or more than one thing | The same |
| `duplicate-short-key` | A [short key](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1017/instruction-language/references/#short-keys) is declared twice. The first one counts | Rename or remove one |
| `repeated-declaration` | The front matter has the same `ail.` key twice, so it can't be read | Remove one |
| `invalid-short-key` | The short key is not a valid name | Start with a letter; use letters, digits, and `-` |
| `invalid-declaration` | A short key stands for something other than one whole target | Name one file, URL, reference, or asset (by its full file name), with no `#id` |
| `import-version` | An `imports` target has a version, such as `@1` | Drop it, or write `implements` |
| `missing-declared-file` | The file or asset a short key stands for is not there | Correct the path, or add the asset |
| `repeated-extends` | `extends` names a file twice, or a whole file and a section of it. The first counts | Keep one |
| `invalid-extends-call` | A bracketed item of `extends` has no known word, no file, or one merge operation around another | Correct it, such as `[combine, house]` |
| `unknown-version` | The opt-in has a version AIL doesn't have, or one without quotes in front matter | Write `<!-- ail 0.1 -->`, or `ail: "0.1"` with quotes |

### Warnings

| Problem | Means |
| --- | --- |
| `unknown-key` | A key AIL doesn't know, most often a typo |
| `removed-id-key` | The comment has the key `id`, which is no longer read. `format` takes it out |
| `multiple-comments` | One block has two `ail` comments. `format` merges them |
| `joined-state` | A state with text on the next line, so it doesn't count |
| `state-in-heading` | A state in a heading, right after its bold ID, so it doesn't count. Write it alone on the line under the heading |
| `unrecorded-source` | An `approved`, `decided`, or `accepted` state has no `from` |
| `unsealed-section` | A section with a settled state has no `seal` |
| `malformed-annotation` | Part of a comment can't be read, such as text after a stray `;`. The rest still counts |
| `unreadable-annotation` | Nothing in the comment can be read, such as `<!-- ail id -->` |
| `unplaced-annotation` | The comment follows nothing it can describe, so it is ignored |
| `unplaced-version` | A version anywhere but the top of the file |
| `trailing-text` | Text after `-->` on the same line |
| `hidden-mention` | A mention that Markdown reads as a link, so it is not checked |
| `misplaced-tool-key` | Another tool's key in the comment that opts the file in. Give it a comment of its own |
| `unplaced-key` | A key that belongs to the file or a section stands elsewhere, so it is not read |
| `unusable-override` | A `remove` or an `over` stands where it has no effect, or can't be read |
| `reserved-syntax` | Syntax kept for later, such as quotes around a path |

## Format

`format` gives every comment one layout: one comment for each section or entry, `depends` first, then `plugin`, `seal`,
`from`, then other keys. It merges two comments of one block, and refuses one that writes another tool's key in both. It takes the key `id` out of a file that still has it (see
[ids](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1017/instruction-language/ids/#files-written-with-id)). It never changes your wording, and it refuses a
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

### Delete the text too

`delete --with-text` removes the whole entry, or the section with everything under it, and the comments that belong to it.
A section named only by its heading anchor can be removed this way. Without `--yes` it prints the text and writes nothing:

```text
$ cyber-agentkit instruction delete --with-text spec.md R4 --also verdicts.md --format text
spec.md: R4: would remove this text; nothing written, run with --yes to remove it
- **R4** (approved) Each branch is kept for a week.
```

Run it again with `--yes` to write the file. It is refused, with nothing written, while a dependency, a mention, or a
cited id outside the removed text still names an id in that text, in the file or in a file named with `--also`. The error
lists every such use. Uses inside the removed text don't count. Take them out or point them elsewhere yourself; the
command never removes one. Text outside the removed part stays as written, except that where two blank lines would meet,
one is left.

A comment right above the next heading that is not an `ail` annotation, such as the opening marker of a managed block,
stays when the section before it goes. The command also refuses when the text that stays would not read as it did: a
numbered item that would become part of a paragraph, a `(approved)` line or an annotation that would move to a heading,
a link that would lose its definition, or one marker of a `<!-- name:begin -->` and `<!-- name:end -->` pair left without the other. Edit the file by hand then.

When a `move`, a `split`, or a `merge` leaves a `depends` list naming one target twice, the target is kept once, in the
place of the first. Mentions in the text are not taken out.

A command that would leave a reference broken, or pointing at another section, writes nothing and says why.

**Only the files you name are searched.** A reference in a file you don't pass to `--also` is not updated. Run `check`
on the files that refer to this one afterward.

A symlink and the file it points to count as one file. A reference that reaches the file through a symlink is updated,
with its path as written, and the symlink stays.

### Files laid over the one you change

A repository or another plugin may [change single rules](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1017/reference-system/changing-one-rule/) of the guide you edit. Name those files with `--also`, and they
follow too:

```sh
cyber-agentkit instruction rename references/release-checklist.md R3 R5 --also ../../.agents/references/release-checklist.md
```

- `rename`, `move`, `split`, and `merge` keep each such file over the same rules: its labels, its headings, what it
  removes, its `over`, and its mentions of your guide. A plain `[#R3]` counts as one when that file has no R3 of its own,
  because `reference load` reads it as your rule. `instruction check` still reports it, so write `[base#R3]`.
- When a file can't follow, such as when it already uses the new label, the command fails with `broken-override`, names the
  file, and writes nothing. Edit that file first, then run the command again.
- `trace` lists where such a file replaces, removes, or mentions the rule, and `delete` is refused while one does.
- When the command can't tell whether a named file is laid over yours, it warns `override-unclear` and does not count it as
  one. Its `extends` may lead to a file you didn't name, or it may be another plugin's guide of the same name. Name the
  missing file with `--also` too, or check the file by hand.

## Seals after a change

`rename`, `move`, `split`, and `merge` rewrite mentions, and a mention can sit in sealed text. When a seal was valid before the command and only the rewriting changed its words, the command writes the seal again and names it. A `rename` of a sealed section's own heading, and a `move` that changes the heading level of a sealed section, do the same.

A seal that was already broken stays broken, so a change you made by hand still shows. A seal also breaks when a command adds words to the text it covers, or takes words out, such as a `split` of a sealed section, or a `move` of a plain subsection out of one: what was sealed changed. `delete` rewrites no mention, so it renews no seal.

## Ids cited in `from` and other keys

A comment can name an id outside `depends` and mentions, such as `<!-- ail from: #R4 -->`, or a tool's own key such as `sdd.from`. `trace`, `rename`, `delete`, `move`, `split`, and `merge` follow ids in `from` always, and in each key you name with `--cites`. Repeat it for more keys:

```sh
cyber-agentkit instruction rename spec.md R4 R6 --cites sdd.from --also verdicts.md
```

No other key is guessed. An item of a cited key is read like a `depends` target: `#R4`, `spec.md#R4`, a [short key](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1017/instruction-language/references/#short-keys) as `spec#R4`, or a group `#{R1, R2}`. A bare id, such as `R4` or `UC1.2`, names that id in the file that holds it. An item that names no id in the file you change is left as written.

- The keys are read from the comments on the file, a section, or an entry. A key you name is also read from front matter, as `metadata.<key>`.
- A cited id is never a dependency. It adds nothing to what an eval case depends on.
- `trace` lists each cited use with its key. `delete` is refused while one is left, and `split` needs an `--edge` for one that names the section you split.
- When a change moves an id without changing it, a bare id stays bare. When the id changes, `rename` writes the new id bare, and `move`, `split`, and `merge` write `#` and the new address.

`trace` also lists the uses whose address goes through the id, such as `#a/b` for `a`, marked `through`. `delete` counts those too.

## In CI

```sh
cyber-agentkit instruction check --strict AGENTS.md docs
cyber-agentkit instruction format --check AGENTS.md docs
```

Both take files and folders, change nothing, and exit with an error code when they fail. In a folder they read each `.md`
file, and leave out hidden folders, `node_modules`, and files git ignores. To check a
hidden folder, such as `.agents`, name it yourself. A file git ignores is read only when you name the file.