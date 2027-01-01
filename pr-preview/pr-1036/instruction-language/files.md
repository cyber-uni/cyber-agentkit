# AIL in skills and AGENTS.md

> What AIL adds for a SKILL.md, its reference files, and an AGENTS.md or CLAUDE.md, including which skill evals re-run after an edit.

The syntax is the same in every file. What differs is where the opt-in goes and what the tools do with the result.

| File | Opts in with | Adds |
| --- | --- | --- |
| `SKILL.md` | `ail` under `metadata` | Two section ids the tools know, extra `skill check` checks, and narrower eval re-runs |
| A file under a skill's `references/` | The comment, or `metadata` when it has front matter | The same narrowing, one section at a time |
| `AGENTS.md`, `CLAUDE.md` | The comment, or `metadata` when it has front matter | A plugin's claim on the sections it owns |
| Any other Markdown file, such as a spec | The comment, or `metadata` when it has front matter | Nothing more |

The comment doesn't count in a file with front matter. There, only `metadata` opts the file in. The one exception is
a [reference](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1036/reference-system/) whose front matter holds only the keys of its record, such as `merge`
or `extends`: the comment still works.

A reference that opts in can also [change one rule](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1036/reference-system/changing-one-rule/) of the plugin's guide it is laid over.

## Skills

A skill's front matter already has a place for this:

```yaml
---
name: release-notes
description: Draft release notes from the pull requests merged since the last tag.
metadata:
  ail: "0.1"
---
```

Quote the version. Without quotes, YAML reads a number, and the check fails.

### Two ids with a meaning

| Id | Goes on the section that holds | Needed when |
| --- | --- | --- |
| `commands` | The list of the skill's commands and the file each one follows | The skill routes to command files |
| `done-when` | The skill's criteria | The skill has evals |

The id is the heading's anchor, so write the headings `## Commands` and `## Done when`.

### Fewer evals re-run

Without AIL, `skill test` can't tell which sections a case relies on beyond matching heading names. With it, a case
re-runs only when something it reads has changed: its own sections, all they depend on, and the text every run loads,
such as the front matter and what comes before the first `##`.

Take a skill with this section:

```markdown
## Draft the notes

<!-- ail depends: references/style.md#T1 -->
```

A case that reads this section re-runs when the section `## **T1** Tone` of `references/style.md` changes. It doesn't
re-run when another section of that file changes. This needs the reference file to opt in too: a file that doesn't
counts as a whole. The section needs no bold label, since the `depends` names it. A heading that no `depends` names
narrows nothing, and a `depends` on the file alone, without `#`, counts all its plain headings.

Changing only a [state](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1036/instruction-language/syntax/#states) or a
[qualifier](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1036/instruction-language/syntax/#qualifiers) keeps a passing result current, and the report
lists what changed. A failing result goes stale.

So a missing `depends` is worth avoiding: the case keeps its old result though the text it relies on has changed.
`skill check` warns when a section links to a file that its `depends` doesn't list.

To see everything one case reads, ask your agent, or run:

```sh
cyber-agentkit instruction explain skills/release-notes/SKILL.md --case write-two
```

A dependency in `metadata.ail.depends` applies to every command of the skill, so a change to its target re-runs every
case. Keep that list short.

### Extra checks

For a skill that opts in, `skill check` reports these under ids that start with `INL`:

| Check | Fails or warns when |
| --- | --- |
| `INL-1` to `INL-4` | An id or a short key is not valid or is declared twice, or a dependency or a short key names nothing, or a dependency names more than one thing |
| `INL-5` | The skill routes to command files and no section has the id `commands` |
| `INL-6` | The skill has evals and no section has the id `done-when` |
| `INL-7` (warning) | A file is not in the standard layout |
| `INL-8` (warning) | A section links to a file its `depends` doesn't list |

## AGENTS.md and CLAUDE.md

Several plugins may each keep a section in one `AGENTS.md`. A plugin claims its section with the key `plugin`: its name,
and its own name for the section.

```markdown
## Delegation

<!-- ail plugin: buddy-agent-harness:delegation -->
```

`#buddy-agent-harness:delegation` names the section even after its heading is reworded. Your own sections carry no
claim. Only an `AGENTS.md` or a `CLAUDE.md` takes this key.

You can leave the plugin's name out of an address when only one section matches. If you also have a `## Delegation`
section of your own, `#delegation` names yours, and `#buddy-agent-harness:delegation` names the plugin's.

The [`enhance` skill](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1036/packages/cyber-agentkit/skills/enhance/) uses these names to offer you a plugin's
newer wording of a section it owns, without touching yours.