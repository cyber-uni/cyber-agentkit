# cyber-agentkit reference search

> Find references by name, description, tags, headings, or body, best match first.

Find references by name, description, tags, headings, or body, best match first.

## Synopsis

```text
cyber-agentkit reference search <arguments> [options]
```

## Arguments

| Argument | Type | Required | Description |
| --- | --- | --- | --- |
| `query` | string | yes | What the reference is about. |

## Options

| Option | Type | Required | Description |
| --- | --- | --- | --- |
| `--root` | string | no | The repository root: its `.agents/references/` is the repo tier, and its `package.json` names the dependency plugins. Defaults to the nearest folder at or above the current directory holding `.git`, else the current directory. |
| `--trace` | boolean | no | Add the tier and plugin or skill of each match. |
| `--full` | boolean | no | Show every match, not only the best 10. |

Every command also takes the [global options](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1035/packages/cyber-agentkit/cli/).

## Examples

Search by topic.

```sh
cyber-agentkit reference search release
```

Matches come best first.

```text
references[1]{name,description,match}:
  release-checklist,Steps to run before cutting a release.,prefix
defaults: no harness detected, so no skill folder is read and no skill's default is listed
```