# cyber-agentkit harness add

> Declare harnesses you use, so `presentHarnesses({ all: true })` and `skill doctor --all-harnesses` check them with no detection signal, such as the Cursor IDE or Copilot in VS Code. Writes the repo declaration, or the user one with `--scope user`. An ID that is not a harness ID is refused with the valid ones.

Declare harnesses you use, so `presentHarnesses({ all: true })` and `skill doctor --all-harnesses` check them with no detection signal, such as the Cursor IDE or Copilot in VS Code. Writes the repo declaration, or the user one with `--scope user`. An ID that is not a harness ID is refused with the valid ones.

## Synopsis

```text
cyber-agentkit harness add <arguments> [options]
```

## Arguments

| Argument | Type | Required | Description |
| --- | --- | --- | --- |
| `harnesses` | string[] | yes | Harness IDs: claude-code, cursor, grok, codex, copilot-cli, opencode, kilo, gemini-cli, qwen-code, vscode-copilot, cline, crush, openhands, augment. |

## Options

| Option | Type | Required | Description |
| --- | --- | --- | --- |
| `--root` | string | no | The repository root, whose `.agents/references/` holds the repo declaration. Defaults to the nearest folder at or above the current directory holding `.git`. |
| `--scope` | string | no | The declaration to change: repo (default), `.agents/references/harnesses.yaml` at the root, or user, `~/.agents/references/harnesses.yaml`. |

Every command also takes the [global options](https://cyber-uni.github.io/cyber-agentkit/packages/cyber-agentkit/cli/).