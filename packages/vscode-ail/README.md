# Agent Instruction Language for VS Code

Colors the syntax of the
[agent instruction language](https://github.com/cyber-uni/cyber-agentkit/blob/main/docs/agent-instruction-language.md)
(AIL) in Markdown files, such as `AGENTS.md` and `SKILL.md`. It uses your theme's colors and adds none of its own. It
ships grammars and no code.

This extension is not published yet. The publisher name in its manifest, `cyber-uni`, is a placeholder the owner has not
confirmed. [CONTRIBUTING.md](https://github.com/cyber-uni/cyber-agentkit/blob/main/packages/vscode-ail/CONTRIBUTING.md)
says how it is published.

## What is colored

- `ail` comments: the tag, the version, the keys, and their targets (paths, URLs, `ref:`, `asset:`, short keys, groups,
  and ranges)
- A bold ID that leads a heading, a list item, or a paragraph, such as `**R1**`
- A state after a bold ID or alone on a line, such as `(approved)`
- A mention, such as `[#R4]`
- The `ail` keys under `metadata` in front matter

## Known limits

- **A file that does not opt in is colored too.** A grammar cannot tell whether a file opts in, so a bold ID or a
  mention in any Markdown file is colored.
- A mention in a heading is colored, though the language reads none there.
- A bold ID at the start of a line inside a paragraph is colored, though it declares nothing there.
- A state alone on a line is colored wherever the line is.
- A front matter key is colored when it is indented, whether or not it sits under `metadata`.

## Build and install

From the root of the repository:

```sh
pnpm install
pnpm turbo build --filter vscode-ail
code --install-extension packages/vscode-ail/dist/vscode-ail.vsix
```
