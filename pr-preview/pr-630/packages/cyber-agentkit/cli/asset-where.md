# cyber-agentkit asset where

> Give the project and user files a customization or a selection of a reference is written to, who each reaches, and the heading paths of the document below each.

Give the project and user files a customization or a selection of a reference is written to, who each reaches, and the heading paths of the document below each.

## Synopsis

```text
cyber-agentkit asset where <arguments> [options]
```

## Arguments

| Argument | Type | Required | Description |
| --- | --- | --- | --- |
| `name` | string | yes | Reference name, without the `.md` extension. |

## Options

| Option | Type | Required | Description |
| --- | --- | --- | --- |
| `--root` | string | no | Directory the project tier is read from, and each folder above it up to the repository root; a project write goes to its `.agents/references/`. Defaults to the current directory. |
| `--default` | string | no | The calling skill's folder: its `references/<name>.default.md` joins as the `default` tier. |
| `--trace` | boolean | no | Add every layer checked, with its outcome. |

Every command also takes the [global options](https://cyber-uni.github.io/cyber-agentkit/packages/cyber-agentkit/cli/).