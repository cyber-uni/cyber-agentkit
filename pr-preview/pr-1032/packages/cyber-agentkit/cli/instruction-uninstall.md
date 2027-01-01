# cyber-agentkit instruction uninstall

> Take out what `instruction install` put in under a name, and nothing else: its hooks, or its section of an instruction file, and the copy of the text once no hook uses it. Without `--as` it shows what is installed and writes nothing. A hook or section edited since it was installed is reported and left, unless `--force` is passed.

Take out what `instruction install` put in under a name, and nothing else: its hooks, or its section of an instruction file, and the copy of the text once no hook uses it. Without `--as` it shows what is installed and writes nothing. A hook or section edited since it was installed is reported and left, unless `--force` is passed.

## Synopsis

```text
cyber-agentkit instruction uninstall <arguments> [options]
```

## Arguments

| Argument | Type | Required | Description |
| --- | --- | --- | --- |
| `name` | string | yes | The name of the install. |

## Options

| Option | Type | Required | Description |
| --- | --- | --- | --- |
| `--as` | string | no | `section` or `hook`. Without it, nothing is written. |
| `--scope` | string | no | `project` (default) or `user`. |
| `--harness` | string | no | The harness to uninstall from, or `all`. Defaults to the one running. |
| `--force` | boolean | no | Also remove what was edited since it was installed. |
| `--root` | string | no | The project folder. Defaults to the nearest folder at or above this one that holds `.git`. |

Every command also takes the [global options](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1032/packages/cyber-agentkit/cli/).