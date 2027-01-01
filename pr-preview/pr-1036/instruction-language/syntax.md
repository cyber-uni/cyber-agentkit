# AIL syntax reference

> Every form AIL version 0.1 reads, in tables, covering the opt-in, comments, keys, ids, addresses, and mentions, and how a program reads the same model.

This page lists what AIL 0.1 reads. The
[language design](https://github.com/cyber-uni/cyber-agentkit/blob/main/docs/agent-instruction-language.md#grammar) holds
the formal grammar and the reason for each decision.

## Opt-in

| File | Form |
| --- | --- |
| No front matter | `<!-- ail 0.1 -->` before the first heading |
| Front matter | `ail: "0.1"` under `metadata`, as a quoted string |

### Versions

`0.1` is the only version. Any other fails the check.

- While the version is `0.x`, a syntax change that breaks existing files raises the minor number, such as `0.1` to `0.2`.
- `1.0` will mean we stop making changes that break existing files.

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
| Before the first heading | The file, when it has no front matter | The version, `depends`, `extends` |
| Under a heading, blank lines allowed | The section | `depends`, `plugin`, `seal`, `from`, `remove` with its `over` |
| On the line right after a paragraph | The paragraph | `depends`, `from`, `seal`, `over` |
| Indented, at the end of a list item | The list item | `depends`, `from`, `seal`, `over` |

Other comments may sit between a heading and its `ail` comment. The first line that is neither blank nor a comment ends
the group. Give each file, section, list item, and paragraph one `ail` comment, which holds AIL's keys and other tools'
keys together: a second one is read, with a warning, and `format` merges them. The comment that opts the file in
is the exception: it takes only AIL's keys.

### Keys

| Key | Holds |
| --- | --- |
| `depends` | One or more targets |
| `plugin` | A plugin's claim, `<plugin>:<name>`, on a section of an `AGENTS.md` or `CLAUDE.md` |
| `from` | Who or what a [state](#states) came from |
| `seal` | A fingerprint of the text a settled state covers, or of one statement's state, qualifiers, and words, then any [tool keys it covers](#states) |
| `extends` | The files this one is laid over, lowest first. In front matter, `ail.extends` under `metadata` |
| `remove` | Rules of the file below that this section leaves out: `#R2`, or `#{R2, R4}` |
| `over` | A fingerprint of the rule below that this one replaces. Beside `remove`, one for each rule it names |
| `<tool>.<key>`, such as `sdd.state` | Another tool's data. AIL keeps it and doesn't read it |

Any other key without a `.` belongs to AIL, so the check warns about it. A tool that stores its own data puts its name
in front.

`extends`, `remove`, and `over` are for a guide laid over another one.
[Changing one rule of a guide](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1036/reference-system/changing-one-rule/) shows them at work.

## Ids

| Form | Written | Example |
| --- | --- | --- |
| Section id | The heading's Markdown anchor | `commit-discipline` |
| Identifier | As a bold label starting a heading, a list item, or a paragraph | `**R4**`, `**UC3.2**` |
| Plugin's claim | In the key `plugin`, in `AGENTS.md` or `CLAUDE.md` only | `buddy-agent-harness:delegation` |

An Identifier is one to three capital letters, a number, and optional dotted numbers. After the bold label comes a
space, one of `.` `:` `)` `|`, a long dash, or the end of the line. The key `id` is no longer read.

## States

A state says how settled a section or a rule is: who or what it came from. It is visible text. Every rule binds, whatever
its state.

| State | Means | Heaviest first |
| --- | --- | --- |
| `(approved)` | The owner wrote the text or approved its wording | Settled |
| `(decided)` | The owner said it firmly in their own words | Settled |
| `(accepted)` | The owner said ok to a proposal | Settled, open to challenge |
| `(tentative)` | The owner hedged | |
| `(derived)` | Worked out from the project | Needs `from` |
| `(borrowed)` | Comes from outside the project | Needs `from` |
| `(assumed)` | Nothing is behind it | |

```markdown
## Testing

<!-- ail seal: 4a857fc7; from: owner 2026-12-23 -->

(approved)

Keep every test small.

- **R2** (derived) Name files `*.test.js`.
  <!-- ail from: package.json -->
```

- On a rule, write the state right after its bold ID.
- On a section, write it alone on the line under the heading, after the comment, with a blank line after it.
  A state in the heading itself doesn't count, and the check warns of one right after the heading's bold ID.
- Under a section with a state, everything with a bold ID needs a state of its own. Other text is covered by the state
  above it.
- A `seal` records the text a settled section covers. When that text changes, the check fails until the owner confirms
  it. `instruction seal` shows that text and writes nothing until you add `--yes`; add `--from` to record who confirmed
  it and when. Write it on the owner's answer only.
- A rule with a bold ID can hold a `seal` of its own, in any state. It covers the state, the qualifiers with their names, and the words, so changing
  any of them fails the check. It leaves out the list marker, the bold ID, the comment, and a nested rule that has its own ID,
  so renumbering a rule keeps the seal, and so does wrapping its lines anew, except inside a fenced code block. On a settled state it says the owner confirmed the text. On any other state it
  records the text as it was last written, and confirms nothing. A section's seal does not cover its state.
- A statement's seal can also cover tools' keys, which it names after the fingerprint: `seal: 4a857fc7 sdd.grade`. Then a
  change to that key's value, its removal, or dropping its name fails the check. A seal that names no key leaves every
  tool key out. `instruction seal --cover sdd.grade` writes the names; separate several with commas. Without `--cover`, a
  renewed seal keeps the names it has, and `--cover ""` drops them. A section's seal names no key. An `over` records the
  state, its qualifiers, and the words only.
- `instruction state` prints a state and where it came from, with a rule's [qualifiers](#qualifiers). It only reads.

## Qualifiers

A qualifier is a tool's value written beside a rule's state, where a reader sees it. The front matter declares what each
slot holds, as `<tool>.<key>` names under `metadata`:

```markdown
---
metadata:
  ail: "0.1"
  ail.qualifiers: sdd.grade, sdd.class
---

- **R1** (decided, beta, must) Never delete an unmerged branch.
- **R2** (assumed, beta) Print a summary line.
- **R3** (assumed, -, must) Ask before overwriting a file.
- **R4** (-, beta) Exit with a code.
```

`R1` is `decided`, its `sdd.grade` is `beta`, and its `sdd.class` is `must`.

- The state comes first. The qualifiers follow in the order of the declaration.
- `-` skips a slot, and you can leave off empty slots at the end. `-` in place of the state gives a qualifier and no
  state.
- A tool that is new to a file adds its slot at the end, so the slots before it keep their meaning.
- AIL does not judge a value. The check fails a qualifier that has no declared slot, in a file that declares none too.
- A rule's `seal` covers its qualifiers, with no `--cover`, so adding, changing, or removing one breaks the seal.
- The seal covers each value under its slot's name, not under its place. Swapping or renaming slots in the declaration
  breaks the seals whose values change meaning. Reordering the names and each rule's values together keeps them, and so
  does adding a slot at the end.
- Changing only a qualifier keeps a passing eval result current, as changing a state does.
- A section's state takes no qualifiers.
- Only the front matter declares slots. A file that opts in with a comment has none.
- A program reads each value by its name, from the `qualifiers` of an entry in the model.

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
files. The [library page](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1036/packages/cyber-agentkit/library/) describes both.