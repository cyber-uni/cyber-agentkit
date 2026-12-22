# What AIL is

> AIL, the agent instruction language, adds ids and dependencies to an AGENTS.md or a SKILL.md so tools can check, find, and restructure it. What it adds, what it leaves alone, and where to read next.

AIL, the agent instruction language, is a small set of additions to Markdown for the files agents read, such as
`AGENTS.md` and `SKILL.md`. It gives a section or a rule a name, and it records what each one depends on. The file stays
ordinary Markdown.

```markdown title="AGENTS.md"
<!-- ail 1.0 -->

# AGENTS.md

## Commit discipline

<!-- ail id: commits; depends: docs/style.md -->

Commit each unit of work.

## Releases

<!-- ail id: releases -->

Follow [#commits] before you tag a release.
```

Three things are new here:

- `<!-- ail 1.0 -->` opts the file in.
- `id: commits` names a section, and `depends:` says what it relies on.
- `[#commits]` mentions that section from the text.

An agent reads this file as it reads any other. The comments don't show on a rendered page.

AIL is **experimental**. The syntax, the model, and the `instruction` commands may change in a minor release.

## The problem it solves

An instruction file grows, and its parts start to rely on each other. "Follow the commit rules above" works until
someone renames that heading or moves it to another file. Nothing reports the break, and the agent has to guess.

A heading is a poor name for a section, because people reword headings. An AIL id is declared apart from the heading, so
the heading can change and every reference still holds. When a reference does break, a command says so.

## What you get

| You want to | AIL gives you |
| --- | --- |
| Know that no reference in the file is broken | `instruction check`, which can run in CI |
| Rename, move, split, or merge a section | Commands that rewrite every reference with it |
| See who relies on a rule before you change it | `instruction trace` |
| Re-run fewer skill evals after an edit | `skill test`, which re-runs only the cases that read the text you changed |
| Point at one exact rule in a long spec | An address, such as `spec.md#UC2/R1` |

## What it leaves alone

- **Files that don't opt in.** They are plain Markdown, and `instruction check` passes them.
- **Your wording.** No command judges a paragraph. The checks cover ids and references only.
- **Other tools' comments.** AIL reads only comments that start with the word `ail`. A comment such as
  `<!-- toc: false -->` is never read as AIL.
- **The host's format.** An opted-in `SKILL.md` is still valid under the Agent Skills specification.

## When to skip it

A short `AGENTS.md` with no references between its sections gains little. AIL pays off when sections refer to each other,
when other files refer to them, or when a skill has evals.

## Where to read next

| Page | Answers |
| --- | --- |
| [Getting started](https://cyber-uni.github.io/cyber-agentkit/instruction-language/start/) | How to opt a file in, and what to check afterward |
| [Ids and addresses](https://cyber-uni.github.io/cyber-agentkit/instruction-language/ids/) | How to name a section or a rule, and how to point at it |
| [Dependencies and mentions](https://cyber-uni.github.io/cyber-agentkit/instruction-language/references/) | When to write `depends`, and when to write `[#id]` |
| [AIL in skills and AGENTS.md](https://cyber-uni.github.io/cyber-agentkit/instruction-language/files/) | What changes for each kind of file |
| [Checking and editing](https://cyber-uni.github.io/cyber-agentkit/instruction-language/editing/) | The commands, and what each check problem means |
| [Syntax reference](https://cyber-uni.github.io/cyber-agentkit/instruction-language/syntax/) | Every form the language reads, in tables |

The [`instruction` skill](https://cyber-uni.github.io/cyber-agentkit/packages/cyber-agentkit/skills/instruction/) runs the commands for you. Ask it
to "check AGENTS.md" or "rename the section with id commits".