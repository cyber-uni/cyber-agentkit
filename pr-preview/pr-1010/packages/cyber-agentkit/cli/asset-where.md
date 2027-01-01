# cyber-agentkit asset where

> Give the project and user files an override or a selection of an asset is written to, and who each reaches.

Give the project and user files an override or a selection of an asset is written to, and who each reaches.

## Synopsis

```text
cyber-agentkit asset where <arguments> [options]
```

## Arguments

| Argument | Type | Required | Description |
| --- | --- | --- | --- |
| `name` | string | yes | Asset name, bare or a full file name. |

## Options

| Option | Type | Required | Description |
| --- | --- | --- | --- |
| `--root` | string | no | Directory the project tier is read from, and each folder above it up to the repository root; a project write goes to its `.agents/assets/`. Defaults to the current directory. |
| `--default` | string | no | The calling skill's folder: the files in its `assets/` join as the `default` tier. |
| `--trace` | boolean | no | Add every layer checked, with its outcome. |

Every command also takes the [global options](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1010/packages/cyber-agentkit/cli/).