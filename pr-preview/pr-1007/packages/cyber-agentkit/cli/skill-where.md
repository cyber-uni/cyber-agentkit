# cyber-agentkit skill where

> Find a skill's folder from its name, among the folders each detected harness reads skills from and the repository's `skills` and `.agents/skills`. Given a folder holding a SKILL.md, gives that folder. Other commands that read a skill, such as the `reference` commands `advise`, `uses`, and `defaults`, take the folder this gives.

Find a skill's folder from its name, among the folders each detected harness reads skills from and the repository's `skills` and `.agents/skills`. Given a folder holding a SKILL.md, gives that folder. Other commands that read a skill, such as the `reference` commands `advise`, `uses`, and `defaults`, take the folder this gives.

## Synopsis

```text
cyber-agentkit skill where <arguments> [options]
```

## Arguments

| Argument | Type | Required | Description |
| --- | --- | --- | --- |
| `skill` | string | yes | The skill's name, or its folder. |

## Options

| Option | Type | Required | Description |
| --- | --- | --- | --- |
| `--root` | string | no | The repository root to search. Defaults to the nearest folder at or above the current directory holding `.git`. |

Every command also takes the [global options](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1007/packages/cyber-agentkit/cli/).