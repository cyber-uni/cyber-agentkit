# cyber-agentkit reference create

> Start a contribution in the repo, local, or user tier, a folder's project section, or a plugin's or a skill's source folder, from a template or an interface. Never overwrites a file with a body; writes a file a contribution above hides, with a warning.

Start a contribution in the repo, local, or user tier, a folder's project section, or a plugin's or a skill's source folder, from a template or an interface. Never overwrites a file with a body; writes a file a contribution above hides, with a warning.

## Synopsis

```text
cyber-agentkit reference create <arguments> [options]
```

## Arguments

| Argument | Type | Required | Description |
| --- | --- | --- | --- |
| `name` | string | yes | Reference name, without the `.md` extension. |

## Options

| Option | Type | Required | Description |
| --- | --- | --- | --- |
| `--root` | string | no | The repository root: its `.agents/references/` is the repo tier, and its `package.json` names the dependency plugins. Defaults to the nearest folder at or above the current directory holding `.git`, else the current directory. |
| `--scope` | string | no | Tier to write: repo (default), `.agents/references/` at the root; local, only you in this repository, kept in the git folder its worktrees share and never committed; or user, `~/.agents/references/`. |
| `--in` | string | no | A folder strictly below the root, which must exist and not be ignored by git: acts on its project section, `<folder>/.agents/references/<name>.md`. |
| `--plugin` | string | no | A plugin's source folder in this repository: acts on its `references/<name>.md`. |
| `--default` | string | no | A skill's source folder in this repository: acts on its `references/<name>.default.md`. |
| `--merge` | string | no | How it applies over what is below: replace, patch (default), combine, or remove. remove writes no body. |
| `--template` | string | no | File whose text is written as it is, frontmatter included. Defaults to a built-in template of top-level `##` sections. |
| `--implements` | string | no | Interface id to implement: the interface's sections become `##` headings, each stubbed `**Unsupported.**` with what it holds, and `merge: replace`; with --in, a project section with neither. Not with --template. |
| `--dry-run` | boolean | no | Print the target path and the exact content, and write nothing. |
| `--trace` | boolean | no | After the write, add the trace, in which the new file applies. |

Every command also takes the [global options](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1032/packages/cyber-agentkit/cli/).

## Examples

Preview a new reference without writing it.

```sh
cyber-agentkit reference create deploy-notes --dry-run
```

Nothing is written. Run it again without `--dry-run` to create the file.

```text
<project>/.agents/references/deploy-notes.md

---
description: What this reference covers, and when an agent should read it.
tags: [topic]
merge: patch
notice: "One tier of the reference `deploy-notes`. Another tier may override it: resolve it with the `reference` skill (`reference load deploy-notes`), and read this file only when that cannot run."
---

## Overview

Write the guidance here. Give each topic its own top-level `##` section.
```