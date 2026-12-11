# cyber-agentkit asset load

> Print one or more references, each composed from its contributions as their extends and merge declare.

Print one or more references, each composed from its contributions as their extends and merge declare.

## Synopsis

```text
cyber-agentkit asset load <arguments> [options]
```

## Arguments

| Argument | Type | Required | Description |
| --- | --- | --- | --- |
| `names` | string[] | yes | Reference names, without the `.md` extension; `<plugin>/<name>` builds that plugin’s own stack. |

## Options

| Option | Type | Required | Description |
| --- | --- | --- | --- |
| `--root` | string | no | Directory the project tier is read from, and each folder above it up to the repository root; a project write goes to its `.agents/references/`. Defaults to the current directory. |
| `--default` | string | no | The calling skill's folder: its `references/<name>.default.md` joins as the `default` tier. |
| `--metadata` | boolean | no | Make every entry a record with its status and composed frontmatter. |
| `--trace` | boolean | no | Add the trace: every layer checked, with its outcome, and how the result was built. |

Every command also takes the [global options](https://cyber-uni.github.io/cyber-agentkit/packages/cyber-agentkit/cli/).