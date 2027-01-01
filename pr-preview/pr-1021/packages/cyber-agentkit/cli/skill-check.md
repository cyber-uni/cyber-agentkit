# cyber-agentkit skill check

> Check a skill folder against every aspect without running it: the checks a script decides pass or fail, each critical or a warning, and every other check is listed as not checked. Given no folder, checks every skill under `--dir`, by default `skills` and `.agents/skills`, and adds a summary. Exits 1 when a critical check fails, or with `--fail-on any` when any check does.

Check a skill folder against every aspect without running it: the checks a script decides pass or fail, each critical or a warning, and every other check is listed as not checked. Given no folder, checks every skill under `--dir`, by default `skills` and `.agents/skills`, and adds a summary. Exits 1 when a critical check fails, or with `--fail-on any` when any check does.

## Synopsis

```text
cyber-agentkit skill check [arguments] [options]
```

## Arguments

| Argument | Type | Required | Description |
| --- | --- | --- | --- |
| `folder` | string | no | The skill folder, holding its SKILL.md. Leave it out to check every skill under `--dir`. |

## Options

| Option | Type | Required | Description |
| --- | --- | --- | --- |
| `--dir` | string[] | no | A folder to find skills in, relative to the root; a glob such as `plugins/*/skills` names several, and `**` matches any depth. Each folder that is a skill is checked, else each skill directly under it, and a skill reached twice through a symlink is checked once. Repeat it for more. Defaults to `skills` and `.agents/skills`. |
| `--root` | string | no | The repository root whose references choose each aspect. Defaults to the nearest folder at or above the current directory holding `.git`. |
| `--fail-on` | string | no | Which failures exit 1: `critical` (the default), which reports warnings and exits 0 on them, or `any`. |

Every command also takes the [global options](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1021/packages/cyber-agentkit/cli/).