# cyber-agentkit asset names

> List every reference name, one row each, with its description, and its status when not found. A pattern keeps only the names it matches exactly.

List every reference name, one row each, with its description, and its status when not found. A pattern keeps only the names it matches exactly.

## Synopsis

```text
cyber-agentkit asset names [arguments] [options]
```

## Arguments

| Argument | Type | Required | Description |
| --- | --- | --- | --- |
| `pattern` | string | no | Exact name pattern, where `*` stands for any run of characters, such as `project-tracker.capabilities.*`. |

## Options

| Option | Type | Required | Description |
| --- | --- | --- | --- |
| `--root` | string | no | Directory the project tier is read from, and each folder above it up to the repository root; a project write goes to its `.agents/references/`. Defaults to the current directory. |
| `--trace` | boolean | no | Add one row per name per layer holding it, with its outcome. |

Every command also takes the [global options](https://cyber-uni.github.io/cyber-agentkit/packages/cyber-agentkit/cli/).