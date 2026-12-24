# Agent Instruction Language (AIL) for VS Code

Syntax highlighter for the
[Agent Instruction Language](https://cyber-uni.github.io/cyber-agentkit/instruction-language/) in Markdown files,
such as `AGENTS.md` and `SKILL.md`.

![An AIL file in VS Code, with its comments, IDs, states, and mentions colored](https://raw.githubusercontent.com/cyber-uni/cyber-agentkit/main/packages/vscode-ail/images/example.png)

## What is AIL?

AIL is a small set of additions to Markdown for the files AI agents read. It lets you name a rule, record what it depends
on, and say how settled it is. The file stays ordinary Markdown. AIL is experimental, so its syntax may change.

New to it? [Get started with AIL](https://cyber-uni.github.io/cyber-agentkit/instruction-language/start/).

## Install

Search for **Agent Instruction Language (AIL)** in the Extensions view, or run:

```sh
code --install-extension unional.vscode-ail
```

There is nothing to set up. Open a Markdown file that uses AIL, and your theme colors it.

## What it highlights

| Syntax | Example |
| --- | --- |
| Comments, with their keys and targets | `<!-- ail depends: docs/style.md -->` |
| IDs | `**R1**` |
| States | `(approved)` |
| Mentions | `[#R1]` |
| Front matter keys | `ail.depends: docs/style.md` |

It only adds color. To find broken references or rename a section, use the
[`cyber-agentkit` commands](https://cyber-uni.github.io/cyber-agentkit/instruction-language/editing/).

## Known limits

VS Code colors a file by matching text patterns, without parsing it. So this extension sometimes colors text that AIL
does not read. The `cyber-agentkit` commands use a real parser and are not affected.

These are colored although AIL does not read them:

- IDs, states, and mentions in Markdown files that do not use AIL
- Mentions in headings
- A bold ID that starts a line in the middle of a paragraph
- Any state alone on a line
- Indented `ail` keys in front matter that are not under `metadata`

## Build from source

From the root of the repository:

```sh
pnpm install
pnpm turbo build --filter vscode-ail
code --install-extension packages/vscode-ail/dist/vscode-ail.vsix
```
