# cyber-agentkit instruction inject

> Run by the hook `instruction install --as hook` writes, at session start: print the instruction for the harness to add to its context, or nothing when a file the harness loads already carries it.

Run by the hook `instruction install --as hook` writes, at session start: print the instruction for the harness to add to its context, or nothing when a file the harness loads already carries it.

## Synopsis

```text
cyber-agentkit instruction inject [options]
```

## Options

| Option | Type | Required | Description |
| --- | --- | --- | --- |
| `--name` | string | no | The name of the install, lowercase with `-`. Defaults to the heading, or the source file’s name. |
| `--harness` | string | no | The harness the hook was installed for. |
| `--scope` | string | no | `project` or `user`, as installed. |
| `--source` | string | no | A source file in the project, read live. |
| `--heading` | string | no | The section of `--source` to print. |

Every command also takes the [global options](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1011/packages/cyber-agentkit/cli/).