# What AIL is

> AIL, the agent instruction language, adds ids and dependencies to an AGENTS.md or a SKILL.md. You read it in your editor and ask your agent to change it. What it adds, what it leaves alone, and where to read next.

AIL, the agent instruction language, is a small set of additions to Markdown for the files agents read, such as
`AGENTS.md` and `SKILL.md`. It lets you point at a section or a rule by name, record what each one depends on, and say how
settled it is. The file stays ordinary Markdown.

```markdown title="AGENTS.md"
<!-- ail 0.1 -->

# AGENTS.md

## Commit discipline

<!-- ail depends: docs/style.md -->

Commit each unit of work.

## Releases

Follow [#commit-discipline] before you tag a release.
```

Three things are new here:

- `<!-- ail 0.1 -->` opts the file in.
- `depends:` says what a section relies on.
- `[#commit-discipline]` mentions that section from the text, by its heading's anchor.

An agent reads this file as it reads any other. The comments don't show on a rendered page.

AIL is **experimental**. The syntax, the model, and the commands may change in a minor release. That is
why the version is `0.1`: see [what the number promises](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-958/instruction-language/syntax/#versions).

## How you use it

1. **Install the [editor extension](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-958/instruction-language/start/).** It colors AIL in your Markdown files.
   From version 0.2.0 it underlines mistakes as you type, and from 0.4.0 it completes ids, keys, states, and file paths. The stores
   still carry 0.1.0, which only colors.
2. **Ask your agent for the rest.** It adds the comments, checks the file, and renames or moves sections. For example:
   - "Opt AGENTS.md in to the instruction language."
   - "Check AGENTS.md for broken references."
   - "Rename the Commit discipline section to Commit rules."
   - "What depends on the Commit discipline section?"

You don't need to learn a command.

## Who runs the commands

`cyber-agentkit` has `instruction` and `reference` commands. Agents run them, through the
[`instruction`](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-958/packages/cyber-agentkit/skills/instruction/) and
[`reference`](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-958/packages/cyber-agentkit/skills/reference/) skills, or because a skill's own instructions say
so. CI can run them too.

For example, the `sdd` skill of [cyber-sdd](https://github.com/cyberuni/cyber-sdd) declares what its steps rely on in an
AIL comment, and tells the agent to use the `reference` skill
([source](https://github.com/cyberuni/cyber-sdd/blob/89dd0b2c94df43fb7b2c681748fff13042115a56/packages/cyber-sdd/skills/sdd/SKILL.md?plain=1#L103-L108)).
The excerpt is cut short:

```markdown wrap
## Steps

<!-- ail depends: #roles, ref:cyber-sdd.controllers, ref:cyber-sdd.delegation, ... -->

Load `cyber-sdd.controllers` and `cyber-sdd.delegation` with the `reference` skill of `cyber-agentkit` before step 2,
```

The same project also runs `instruction format --check` on its specs in a
[package script](https://github.com/cyberuni/cyber-sdd/blob/89dd0b2c94df43fb7b2c681748fff13042115a56/packages/cyber-sdd/package.json#L42).
If you write skills or set up CI, read [Commands and CI](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-958/instruction-language/editing/).

## The problem it solves

An instruction file grows, and its parts start to rely on each other. "Follow the commit rules above" works until
someone renames that heading or moves it to another file. Nothing reports the break, and the agent has to guess.

A section is named by its heading's anchor, or by a bold label such as `**S1**` that stays when the heading is reworded.
When a reference breaks, the check says so, and renaming a heading updates its references.

## What you get

| You want to | What you do |
| --- | --- |
| Know that no reference in a file is broken | Ask your agent to check it, or let CI run the check |
| Rename, move, split, or merge a section | Ask your agent. Every reference follows |
| See who relies on a rule before you change it | Ask your agent what depends on it |
| Re-run fewer skill evals after an edit | Nothing extra: `skill test` re-runs only the cases that read the text you changed |
| Change one rule of a guide a plugin ships | Lay a [guide over another](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-958/reference-system/changing-one-rule/), matched rule by rule |
| Point at one exact rule in a long spec | Use an address, such as `spec.md#UC2/R1` |

## What it leaves alone

- **Files that don't opt in.** They are plain Markdown, and the check passes them.
- **Your wording.** The check does not judge what a paragraph says. It checks structure, such as ids,
  references, and states.
- **Other tools' comments.** AIL reads only comments that start with the word `ail`. A comment such as
  `<!-- toc: false -->` is never read as AIL.
- **The host's format.** An opted-in `SKILL.md` is still valid under the Agent Skills specification.

## When to skip it

A short `AGENTS.md` with no references between its sections gains little. AIL pays off when sections refer to each other,
when other files refer to them, or when a skill has evals.

## Where to read next

To use AIL:

| Page | Answers |
| --- | --- |
| [Getting started](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-958/instruction-language/start/) | How to see AIL in your editor, and what to ask your agent |

How the language works:

| Page | Answers |
| --- | --- |
| [Ids and addresses](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-958/instruction-language/ids/) | How a section gets its id, how to name a rule, and how to point at either |
| [States](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-958/instruction-language/syntax/#states) | How to say how settled a statement is |
| [Dependencies and mentions](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-958/instruction-language/references/) | When to write `depends`, and when to write `[#id]` |
| [AIL in skills and AGENTS.md](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-958/instruction-language/files/) | What changes for each kind of file |
| [Syntax reference](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-958/instruction-language/syntax/) | Every form the language reads, in tables |

For agents, skill authors, and CI:

| Page | Answers |
| --- | --- |
| [Commands and CI](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-958/instruction-language/editing/) | The commands, and what each check problem means |