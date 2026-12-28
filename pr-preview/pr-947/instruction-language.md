# What AIL is

> AIL, the agent instruction language, adds ids and dependencies to an AGENTS.md or a SKILL.md so tools can check, find, and restructure it. What it adds, what it leaves alone, and where to read next.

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

AIL is **experimental**. The syntax, the model, and the `instruction` commands may change in a minor release. That is
why the version is `0.1`: see [what the number promises](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-947/instruction-language/syntax/#versions).

## The problem it solves

An instruction file grows, and its parts start to rely on each other. "Follow the commit rules above" works until
someone renames that heading or moves it to another file. Nothing reports the break, and the agent has to guess.

A section is named by its heading's anchor, or by a bold label such as `**S1**` that stays when the heading is reworded.
When a reference breaks, a command says so, and a command rewords a heading along with its references.

## What you get

| You want to | AIL gives you |
| --- | --- |
| Know that no reference in the file is broken | `instruction check`, which can run in CI |
| Rename, move, split, or merge a section | Commands that rewrite every reference with it |
| See who relies on a rule before you change it | `instruction trace` |
| Re-run fewer skill evals after an edit | `skill test`, which re-runs only the cases that read the text you changed |
| Change one rule of a guide a plugin ships | A [guide laid over another](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-947/reference-system/changing-one-rule/), matched rule by rule |
| Point at one exact rule in a long spec | An address, such as `spec.md#UC2/R1` |

## What it leaves alone

- **Files that don't opt in.** They are plain Markdown, and `instruction check` passes them.
- **Your wording.** `instruction check` does not judge what a paragraph says. It checks structure, such as ids,
  references, and states.
- **Other tools' comments.** AIL reads only comments that start with the word `ail`. A comment such as
  `<!-- toc: false -->` is never read as AIL.
- **The host's format.** An opted-in `SKILL.md` is still valid under the Agent Skills specification.

## When to skip it

A short `AGENTS.md` with no references between its sections gains little. AIL pays off when sections refer to each other,
when other files refer to them, or when a skill has evals.

## Where to read next

| Page | Answers |
| --- | --- |
| [Getting started](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-947/instruction-language/start/) | How to opt a file in, and what to check afterward |
| [Ids and addresses](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-947/instruction-language/ids/) | How a section gets its id, how to name a rule, and how to point at either |
| [States](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-947/instruction-language/syntax/#states) | How to say how settled a statement is |
| [Dependencies and mentions](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-947/instruction-language/references/) | When to write `depends`, and when to write `[#id]` |
| [AIL in skills and AGENTS.md](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-947/instruction-language/files/) | What changes for each kind of file |
| [Checking and editing](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-947/instruction-language/editing/) | The commands, and what each check problem means |
| [Syntax reference](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-947/instruction-language/syntax/) | Every form the language reads, in tables |

The [`instruction` skill](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-947/packages/cyber-agentkit/skills/instruction/) runs the commands for you. Ask it
to "check AGENTS.md" or "rename the Commit discipline section".