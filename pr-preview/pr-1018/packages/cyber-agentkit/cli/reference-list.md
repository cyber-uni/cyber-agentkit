# cyber-agentkit reference list

> List every reference name, one row each, with its description, and its status when not found. A pattern keeps only the names it matches exactly.

List every reference name, one row each, with its description, and its status when not found. A pattern keeps only the names it matches exactly.

## Synopsis

```text
cyber-agentkit reference list [arguments] [options]
```

## Arguments

| Argument | Type | Required | Description |
| --- | --- | --- | --- |
| `pattern` | string | no | Exact name pattern, where `*` stands for any run of characters, such as `project-tracker.capabilities.*`. |

## Options

| Option | Type | Required | Description |
| --- | --- | --- | --- |
| `--root` | string | no | The repository root: its `.agents/references/` is the repo tier, and its `package.json` names the dependency plugins. Defaults to the nearest folder at or above the current directory holding `.git`, else the current directory. |
| `--trace` | boolean | no | Add one row per name per layer holding it, with its outcome. |

Every command also takes the [global options](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1018/packages/cyber-agentkit/cli/).

## Examples

Keep only names that match a pattern.

```sh
cyber-agentkit reference list release-*
```

`*` stands for any run of characters; the rest must match exactly.

```text
references[1]{name,description}:
  release-checklist,Steps to run before cutting a release.
defaults: no harness detected, so no skill folder is read and no skill's default is listed
```