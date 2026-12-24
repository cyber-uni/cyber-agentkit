# AIL syntax reference

> Every form AIL version 1.0 reads, in tables, covering the opt-in, comments, keys, ids, addresses, and mentions, and how a program reads the same model.

This page lists what AIL 1.0 reads. The
[language design](https://github.com/cyber-uni/cyber-agentkit/blob/main/docs/agent-instruction-language.md#grammar) holds
the formal grammar and the reason for each decision.

## Opt-in

| File | Form |
| --- | --- |
| No front matter | `<!-- ail 1.0 -->` before the first heading |
| Front matter | `ail: "1.0"` under `metadata`, as a quoted string |

`1.0` is the only version. Any other fails the check.

## Comments

```text
<!-- ail key: item, item; key: item -->
```

- The comment starts with the lowercase word `ail` and a space.
- `;` separates keys. `,` separates the items of one key.
- An item can't hold `;`, and can hold `,` only inside `{ }`. Quoting is reserved for later.
- A comment may run over several lines.

### Where a comment goes

| Position | Describes | Takes |
| --- | --- | --- |
| Before the first heading | The file, when it has no front matter | The version, `depends` |
| Under a heading, blank lines allowed | The section | `id`, `depends` |
| On the line right after a paragraph | The paragraph | `id`, `depends` |
| Indented, at the end of a list item | The list item | `depends` |

Other comments may sit between a heading and its `ail` comment. The first line that is neither blank nor a comment ends
the group. Several `ail` comments under one heading add up.

### Keys

| Key | Holds |
| --- | --- |
| `id` | One id |
| `depends` | One or more targets |
| `<tool>.<key>`, such as `sdd.state` | Another tool's data. AIL keeps it and doesn't read it |

Any other key without a `.` belongs to AIL, so the check warns about it. A tool that stores its own data puts its name
in front.

## Ids

| Form | Written | Example |
| --- | --- | --- |
| Section id | In a comment | `commit-discipline` |
| Section id with a plugin's name | In a comment, in `AGENTS.md` or `CLAUDE.md` only | `buddy-agent-harness:delegation` |
| Identifier | As a bold label starting a heading or a list item | `**R4**`, `**UC3.2**` |
| Paragraph id | In a comment after the paragraph | `no-push`, `UC7.1` |

An Identifier is one to three capital letters, a number, and optional dotted numbers. After the bold label comes a
space, one of `.` `:` `)` `|`, a long dash, or the end of the line.

## Targets

| Form | Names |
| --- | --- |
| `#R4` | A section or entry in this file |
| `#UC2/R4` | The same, by a longer part of its id path |
| `docs/spec.md#R4` | One in another opted-in file |
| `docs/spec.md#{R1, R3..R5}` | Several in one file. A range works on Identifiers that differ in their last number |
| `docs/spec.md` | A whole file. Only in `depends` |
| `ref:style` | A reference by name. Only in `depends` |
| `ref:style#tone` | One section of a reference |
| `asset:issue-template.md` | An asset by its full file name. It has no `#id`, so one in square brackets fails the check. Only in `depends` |

## Mentions

A mention is a target with a `#`, in square brackets: `[#R4]`, `[docs/spec.md#R4]`. The path can't hold a space.

| Read in | Not read in |
| --- | --- |
| Paragraphs, list items, table cells, quotes | Headings, code, comments, links, and after `\` |

## Read it from a program

The parser is a library, so a tool never needs its own regular expressions:

```ts
import { parseInstructionFile, parseInstructionTree } from 'cyber-agentkit/instruction-language'

const model = parseInstructionFile(text, 'AGENTS.md')
```

`parseInstructionFile` returns the sections, entries, dependencies, and mentions, with their positions. It returns
`undefined` for a file that doesn't opt in. `parseInstructionTree` returns the syntax tree, for a tool that rewrites
files. The [library page](https://cyber-uni.github.io/cyber-agentkit/packages/cyber-agentkit/library/) describes both.