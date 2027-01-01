# cyber-agentkit reference audit

> Deprecated: use `advise` for what the text hard-codes and `uses` for the references it loads. Runs both on the given files or folders and reports them together. Writes nothing.

Deprecated: use `advise` for what the text hard-codes and `uses` for the references it loads. Runs both on the given files or folders and reports them together. Writes nothing.

## Synopsis

```text
cyber-agentkit reference audit <arguments> [options]
```

## Arguments

| Argument | Type | Required | Description |
| --- | --- | --- | --- |
| `paths` | string[] | yes | Files or folders an agent reads, such as a skill folder, an AGENTS.md, or an agent definition. |

## Options

| Option | Type | Required | Description |
| --- | --- | --- | --- |
| `--root` | string | no | The repository root: its `.agents/references/` is the repo tier, and its `package.json` names the dependency plugins. Defaults to the nearest folder at or above the current directory holding `.git`, else the current directory. |
| `--also` | string[] | no | A term to flag as a provider lead in this run, such as a tracker name. Repeatable. |

Every command also takes the [global options](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1003/packages/cyber-agentkit/cli/).