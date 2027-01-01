# Dependencies and mentions

> The two ways one part of an AIL file refers to another, when to use depends and when to use a mention, and what each one changes.

One part of a file can refer to another in two ways:

| | Dependency | Mention |
| --- | --- | --- |
| Written as | `<!-- ail depends: #commits -->` | `[#commits]` in the text |
| Says | This part can't be followed correctly without that one | This part talks about that one |
| Seen on the page | No | Yes |
| Can name a whole file | Yes | No |
| Makes a skill's eval case re-run when its target changes | Yes | No |
| Checked, traced, and updated by the tools | Yes | Yes |

**Ask one question: if the target changes, could this text be wrong or incomplete?** If so, write `depends`. If you
only point the reader there, write a mention.

## Dependencies

`depends` goes in the comment of the section or entry that relies on something. Separate several targets with commas:

```markdown
## Releases

<!-- ail depends: #commits, docs/style.md#tone, scripts/tag.sh -->
```

A target is one of these:

| Target | Example |
| --- | --- |
| A section or entry in this file | `#commits`, `#UC2/R1` |
| A section or entry in another opted-in file | `docs/style.md#tone` |
| A whole file, of any kind | `scripts/tag.sh` |
| A [reference](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1034/reference-system/) by name | `ref:commit.message` |
| One section of a reference | `ref:commit.message#tone` |
| An asset by its full file name | `asset:issue-template.md` |

Paths are relative to the file you write in.

`#commits` is the anchor of a `## Commits` heading ([ids](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1034/instruction-language/ids/)).

A dependency on a **section** covers everything under it, subsections included. A dependency on an **entry** covers that
one item or paragraph, what is nested in it, and what it depends on.

`instruction check` does not look up `ref:` targets, because what a name resolves to depends on the machine. The
[editor extension](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1034/instruction-language/start/#1-install-the-editor-extension) does look, and marks a name
it cannot find with a hint.

An asset is a file an agent loads by name. Its name is the full file name, with the extension, and it has no `#id`. The file
with exactly that name answers, from the highest tier that holds it. `instruction check`, `format`, and `explain` do look
for an asset. An asset that is missing or that two plugins hold fails the check, whether a short key stands for it or
`depends` names it. So does a `#` on an asset, in `depends` or in square brackets.

For a file in no skill, they look where `asset load` does: your project and user folders, and the plugins that are
enabled or that your project depends on. They also read the `assets/` folder of the plugin that holds the file.
For a file of a skill, `check` and `format` also read the skill's own `assets/` folder, below the other tiers.
`skill check`, `skill test`, and `explain` of a skill's file look where a test run reads, so not in your project or user
folders, or in the other plugins that are enabled or that your project depends on. A change to the asset makes the cases that depend on it stale.

### For the whole file

A dependency that every part of the file has goes in the opt-in:

```markdown
<!-- ail 0.1; depends: docs/glossary.md -->
```

In a file with front matter, it goes beside the version:

```yaml
metadata:
  ail: "0.1"
  ail.depends: "docs/glossary.md, #setup"
```

### Short keys

When a file names the same target often, give the target a short key once, and use the key in its place:

```yaml
metadata:
  ail: "0.1"
  ail.imports.style: docs/style.md
  ail.depends: "style#tone"
```

In a file without front matter, the key goes in the opt-in comment, without `ail.`:

```markdown
<!-- ail 0.1; imports.style: docs/style.md; depends: style#tone -->
```

After that, `style#tone` works in every `depends` of the file, and `[style#tone]` in its text.

- A key is letters, digits, and `-`, and starts with a letter. Pick one that resembles the target's name, so a reader who
  sees only the key can still find the file.
- It stands for one whole file, URL, reference, or asset: `docs/style.md`, `https://example.com/spec`,
  `ref:commit.message`, or `asset:issue-template.md`. Put the `#id` where you use the key.
- A key for a URL takes the name of a part of the page: `spec#Key_Terms` or `code#L10-L20`. The name starts with a letter
  and holds letters, digits, `-`, `_`, and `.`. The URL may have a `#` part of its own; the two are kept apart. AIL
  doesn't look for the part on the page.
- For a part with any other name, such as `#/guide`, put it in the URL and give that URL its own key. To depend on an
  issue, write the issue's URL. In a `depends`, `tools#123` fails the check. In square brackets it is ordinary text, so
  `[tools#123]` can still name an issue when `tools` is a key for the repository.
- A URL may hold a comma, as long as no space follows it. In the opt-in comment, a `;` ends the value, so write one in a
  URL as `%3B`, or declare the key in front matter.
- A key wins over a file of the same name. Write `./style` for the file.
- A key works only in the file that declares it.
- A key alone is not a dependency. An eval case re-runs for the target only when a `depends` uses the key.

Write `ail.implements.<key>` in place of `ail.imports.<key>` when the file does what the target asks for, such as
`ail.implements.recipe: ref:scaffold.recipe@1`. Only this form takes a version, `@1`.

## Mentions

A mention is an address in square brackets, in ordinary text:

```markdown
Follow [#commits] before you tag a release.

| Rule | Verdict |
| --- | --- |
| [spec.md#UC2/R1] | pass |
```

It works in a paragraph, a list item, a table cell, and a quote. In a heading, in code, or in a link, the same text is
only text. To write one that isn't read, escape it: `\[#commits]`.

Don't put `(` or, at the start of a line, `:` right after a mention. Markdown reads `[#R4](note)` as a link and
`[#R4]: holds` as a link definition, which doesn't show on the page. AIL reads neither as a mention, and the check warns
about both.

## See who refers to what

Ask your agent what depends on a section or a rule. It runs `trace`, which lists both kinds. `--also` names the other files
to search:

```text
$ cyber-agentkit instruction trace spec.md UC1/R1 --format text
id path: UC1/R1
kind: entry
dependents: 2
spec.md:8: #UC1/R1
spec.md:10: #UC1/R1 (mention)
```

`explain` goes the other way. It shows what a section depends on, directly and through other sections, and what a change
to it would affect.