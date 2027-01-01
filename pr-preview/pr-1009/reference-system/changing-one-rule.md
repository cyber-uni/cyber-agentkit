# Changing one rule of a guide

> Replace, add, or remove a single labelled rule of a guide a plugin ships, keep the author's later changes to the others, and learn when the author changes the rule you replaced.

A guide can give each of its rules a label, such as `**R3**`. You can then change one rule by its label. The other rules
stay the author's, and keep getting the author's updates.

This needs [AIL](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1009/instruction-language/), the agent instruction language, in both files: the guide and
yours. A file opts in with the line `<!-- ail 0.1 -->` at its top.

## Change one rule

The plugin `acme-release` ships `release-checklist`:

```md
<!-- ail 0.1 -->

## Release

Follow these rules for every release.

- **R1** Run the tests before you tag.
- **R2** Post the release notes in the team wiki.
- **R3** Never tag on a Friday.
```

Your team may tag on a Friday, but not late in the day. Write only that rule in `.agents/references/release-checklist.md`,
under the same heading and with the same label:

```md
<!-- ail 0.1 -->

## Release

- **R3** Never tag after 3 pm.
```

Load the guide to see what the agent gets:

```sh
npx -y cyber-agentkit reference load release-checklist
```

```text
<!-- ail 0.1 -->

## Release

Follow these rules for every release.

- **R1** Run the tests before you tag.
- **R2** Post the release notes in the team wiki.
- **R3** Never tag after 3 pm.
```

The agent reads one list. The old R3 is gone, so nothing contradicts yours. When a new version of the plugin rewords R1,
the agent gets the new R1.

The same works in your own files, for you alone. [Customizing a guide](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1009/reference-system/customizing/)
shows where each file goes.

### When a file has not opted in

A file that has not opted in still merges by section, as before. If either file lacks the opt-in line, or the author's
section has no labels, your section replaces the whole section. In this example the agent would get R3 alone, and no
warning says that R1 and R2 are gone. So check the first line of both files, and load the guide after you write.

## Add or remove a rule

A label the author's section does not have adds a rule, after the last one. `remove`, in a comment under the heading,
leaves out a rule of the author's:

```md
<!-- ail 0.1 -->

## Release

<!-- ail remove: #R2 -->

- **R3** Never tag after 3 pm.
- **AC1** Post the release notes in #releases.
```

```text
<!-- ail 0.1 -->

## Release

Follow these rules for every release.

- **R1** Run the tests before you tag.
- **R3** Never tag after 3 pm.
- **AC1** Post the release notes in #releases.
```

- To remove several rules, write `remove: #{R2, R4}`.
- Give a rule you add a label the author is unlikely to use. `AC1` is safer than `R4`, which the author may use next.
- To replace the whole section instead, put `<!-- merge: replace -->` under its heading.

## When the author changes that rule

The author may later reword the rule you replaced. Your version still applies, but it may no longer fit. To be told, record
which text you wrote yours over, with `over`. `reference check` gives the value to add:

```sh
npx -y cyber-agentkit reference check release-checklist
```

```text
statement-unpinned,"repo <root>/.agents/references/release-checklist.md: it replaces R3 in \"Release\" and does not say what it was written over; add `<!-- ail over: 451ae26a -->` under R3"
```

Put it under your rule, indented:

```md
- **R3** Never tag after 3 pm.
  <!-- ail over: 451ae26a -->
```

For a rule you remove, `over` goes beside `remove`: `<!-- ail remove: #R2; over: a47a8e97 -->`. For several, give one value
for each, in the same order.

When the author changes R3 to "Never tag on a Friday or the day before a holiday.", each load warns:

```text
warning: statement-changed: repo <root>/.agents/references/release-checklist.md: it replaces R3 in "Release", which says something else now than what it was written over; check whether the change still fits, then write `over: 6a1568c2`
```

Read the author's new rule. Then keep, reword, or drop yours, and write the new value. The guide still loads, and
`reference check` passes with the same warning.

If the author drops R3, the load warns too, and your rule is added as a new one. Without `over`, nothing tells you that the
author reworded, renamed, or dropped the rule.

## Refer to one of the author's rules

Give the author's guide a [short key](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1009/instruction-language/references/#short-keys), and use it in square
brackets:

```md
<!-- ail 0.1; imports.base: ref:acme-release/release-checklist -->

## Release

- **AC1** Post the result of [base#R1] with the release notes.
```

The agent reads `[#R1]`, the rule in the guide it has in front of it. A short key only names a file. It does not choose what
your file builds on.

## Choose what to build on

When several plugins ship the guide, `extends` lists the ones to use, lowest first. The last one wins:

```md
---
metadata:
  ail: "0.1"
  ail.imports.base: ref:acme-release/release-checklist
  ail.imports.house: ref:house-style/release-checklist
  ail.extends: "base, house#announce"
---

## Release

- **R3** Never tag after 3 pm.
  <!-- ail over: 451ae26a -->
```

This takes all of `acme-release`, then only the Announce section of `house-style`, then your R3. A plugin the list leaves out
does not apply, unless a listed one builds on it.

| Item | Takes |
| --- | --- |
| `base` | The whole file a short key names |
| `ref:house-style/release-checklist` | The same, without a short key |
| `ref:default/release-checklist` | The loading skill's own default |
| `house#announce` | One section of the file |
| `[combine, house]` | The file, with a [merge operation](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1009/reference-system/resolution/#merge-operations): `patch`, `combine`, `replace`, or `remove` |
| `[no-base, house]` | The file, without what its plugin builds on |

Without front matter, the list goes in the opt-in line: `<!-- ail 0.1; extends: base, [combine, house] -->`.

You need not write the list by hand. This writes it in your file, when that file has opted in, or when it is new and the
guide has:

```sh
npx -y cyber-agentkit reference customize release-checklist --extends acme-release house-style:combine
```

The older [`extends:` line](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1009/reference-system/resolution/#what-a-contribution-builds-on-extends) at the top
level of the front matter keeps working, in any file. Write one or the other: when a file has both, `ail.extends` counts,
the load warns, and `reference check` fails.

## Write and check it with commands

| Command | Does |
| --- | --- |
| `reference where <name>` | Lists the files a change can go in |
| `reference customize <name> --request <file> --body <file>` | Writes your rules, and adds `over` for each rule they replace or remove |
| `reference customize <name> --extends <plugin>...` | Writes the list of what to build on |
| `reference load <name> --trace` | Shows which file each rule came from, and which rules were removed |
| `reference check <name>` | Reports a missing `over`, a rule that changed, and mistakes in your file |

For `customize`, begin the body with `<!-- ail 0.1 -->`, or it replaces the whole section. The file it writes also records
the plugin's version, so a load warns `reference-stale` after each new version, whether or not your rule changed.

For the example with R2 removed, the trace has these lines:

```text
  Release: plugin acme-release (patch), repo <root>/.agents/references/release-checklist.md (patch)
    R1: plugin acme-release
    R3, AC1: repo <root>/.agents/references/release-checklist.md
removed statements:
  Release: R2 removed by repo <root>/.agents/references/release-checklist.md
```

`reference check` fails on a mistake in your own file, such as a rule you both write and remove. It only warns about what a
plugin update can cause, so an update alone does not fail your CI.

The [`reference` skill](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1009/packages/cyber-agentkit/skills/reference/) does this for you: ask it to change one
rule of a guide.

If you maintain the guide,
[name the files laid over it](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1009/instruction-language/editing/#files-laid-over-the-one-you-change) when you
rename or move a rule, and they follow.

## Limits

- **A list cannot name a file twice.** A whole file plus one of its sections, such as `house, house#announce`, is a repeat,
  also when the section has its own merge operation. The first counts, the load warns `extends-item-repeated`, and
  `reference check` fails. To take a whole file and give one section another operation, use `sections` in the
  [older `extends:` line](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1009/reference-system/resolution/#steps-with-their-own-keys).
- **Rules match only under the same heading.** If your heading differs from the author's, your rule is added in a section of
  its own, and the author's stays.
- **Text without a label replaces the section.** When your section holds no labelled rule, the author's rules there are
  lost, and the load warns. When it mixes both, the author's rules stay, your other text goes last, and the load warns.
- **A nested rule goes with the one that holds it.** The load warns of each labelled rule lost this way.
- **Rules merge by label only under `patch`,** the default. Under `combine`, a rule both files hold appears twice.
- **A folder's project section does not change single rules.** It follows the guide as text of its own, and its `remove`,
  `over`, and `extends` do nothing, with a warning.