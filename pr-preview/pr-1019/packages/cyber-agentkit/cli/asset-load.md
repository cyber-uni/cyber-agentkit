# cyber-agentkit asset load

> Print one or more assets, each the file as written from the highest tier that holds it; a binary file gives its path instead.

Print one or more assets, each the file as written from the highest tier that holds it; a binary file gives its path instead.

## Synopsis

```text
cyber-agentkit asset load <arguments> [options]
```

## Arguments

| Argument | Type | Required | Description |
| --- | --- | --- | --- |
| `names` | string[] | yes | Asset names, bare or full file names; `<plugin>/<name>` takes that plugin’s file, unless a managed, project, or user file holds the name. |

## Options

| Option | Type | Required | Description |
| --- | --- | --- | --- |
| `--root` | string | no | Directory the project tier is read from, and each folder above it up to the repository root; a project write goes to its `.agents/assets/`. Defaults to the current directory. |
| `--default` | string | no | The calling skill's folder: the files in its `assets/` join as the `default` tier. |
| `--metadata` | boolean | no | Make every entry a record with its status and composed frontmatter. |
| `--trace` | boolean | no | Add the trace: every layer checked, with its outcome, and how the result was built. |

Every command also takes the [global options](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1019/packages/cyber-agentkit/cli/).