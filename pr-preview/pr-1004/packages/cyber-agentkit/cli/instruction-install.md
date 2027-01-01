# cyber-agentkit instruction install

> Install one always-on instruction, from a Markdown file or one of its sections, as a section of an instruction file (`--as section`, the default choice) or as a SessionStart hook (`--as hook`, on Claude Code, Codex, and Copilot CLI). Without `--as` it shows both and writes nothing, so the user picks first. A hook stays silent when a file the harness loads already carries the text, so installing both ways loads it once.

Install one always-on instruction, from a Markdown file or one of its sections, as a section of an instruction file (`--as section`, the default choice) or as a SessionStart hook (`--as hook`, on Claude Code, Codex, and Copilot CLI). Without `--as` it shows both and writes nothing, so the user picks first. A hook stays silent when a file the harness loads already carries the text, so installing both ways loads it once.

## Synopsis

```text
cyber-agentkit instruction install <arguments> [options]
```

## Arguments

| Argument | Type | Required | Description |
| --- | --- | --- | --- |
| `source` | string | yes | The file that holds the instruction. |

## Options

| Option | Type | Required | Description |
| --- | --- | --- | --- |
| `--heading` | string | no | Install only the section under this heading. |
| `--as` | string | no | `section` or `hook`. Without it, nothing is written. |
| `--scope` | string | no | `project` (default) or `user`, for every project of this user. |
| `--harness` | string | no | The harness to install for. Defaults to the one running. |
| `--file` | string | no | The instruction file for `--as section`. Defaults to the project’s `AGENTS.md`, or for `--scope user` the harness’s global file. |
| `--name` | string | no | The name of the install, lowercase with `-`. Defaults to the heading, or the source file’s name. |
| `--root` | string | no | The project folder. Defaults to the nearest folder at or above this one that holds `.git`. |

Every command also takes the [global options](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1004/packages/cyber-agentkit/cli/).