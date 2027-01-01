# cyber-agentkit instruction check

> Check agent instruction files, such as an AGENTS.md or a SKILL.md, for structural problems: an id declared twice, an id that is not a name, an edge to nothing fail the check; other problems are warnings, which fail it too with `--strict`. A file that does not opt in is valid, with a warning when it holds an `ail` comment, as a file whose opt-in is misspelled does. Takes files and folders (a folder is walked for `.md` files, hidden folders, `node_modules`, and files git ignores skipped). A path that is missing or cannot be read fails, and the others are still checked. Changes no file.

Check agent instruction files, such as an AGENTS.md or a SKILL.md, for structural problems: an id declared twice, an id that is not a name, an edge to nothing fail the check; other problems are warnings, which fail it too with `--strict`. A file that does not opt in is valid, with a warning when it holds an `ail` comment, as a file whose opt-in is misspelled does. Takes files and folders (a folder is walked for `.md` files, hidden folders, `node_modules`, and files git ignores skipped). A path that is missing or cannot be read fails, and the others are still checked. Changes no file.

## Synopsis

```text
cyber-agentkit instruction check <arguments> [options]
```

## Arguments

| Argument | Type | Required | Description |
| --- | --- | --- | --- |
| `paths` | string[] | yes | The instruction files and folders. |

## Options

| Option | Type | Required | Description |
| --- | --- | --- | --- |
| `--strict` | boolean | no | Fail on a warning too, such as an unknown key that may be a typo. For CI. A note that asks nothing of the author still passes. |

Every command also takes the [global options](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1016/packages/cyber-agentkit/cli/).