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
| Checked, traced, and updated by the commands | Yes | Yes |

**Ask one question: if the target changes, could this text be wrong or incomplete?** If so, write `depends`. If you
only point the reader there, write a mention.

## Dependencies

`depends` goes in the comment of the section or entry that relies on something. Separate several targets with commas:

```markdown
## Releases

<!-- ail id: releases; depends: #commits, docs/style.md#tone, scripts/tag.sh -->
```

A target is one of these:

| Target | Example |
| --- | --- |
| A section or entry in this file | `#commits`, `#UC2/R1` |
| A section or entry in another opted-in file | `docs/style.md#tone` |
| A whole file, of any kind | `scripts/tag.sh` |
| A [reference](https://cyber-uni.github.io/cyber-agentkit/reference-system/) by name | `ref:commit.message` |
| One section of a reference | `ref:commit.message#tone` |

Paths are relative to the file you write in.

A dependency on a **section** covers everything under it, subsections included. A dependency on an **entry** covers that
one item or paragraph, what is nested in it, and what it depends on.

`instruction check` does not look up `ref:` targets, because what a name resolves to depends on the machine.

### For the whole file

A dependency that every part of the file has goes in the opt-in:

```markdown
<!-- ail 1.0; depends: docs/glossary.md -->
```

In a file with front matter, it goes beside the version:

```yaml
metadata:
  ail: "1.0"
  ail.depends: "docs/glossary.md, #setup"
```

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

`trace` lists both kinds. Name the other files to search with `--also`:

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